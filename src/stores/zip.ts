import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'

import { finalNameOf } from '@/services/naming'
import { buildTemplateValues } from '@/services/templates'
import { buildZip, ZipBuildError, type ZipEntryInput } from '@/services/zip'
import { buildZipPlan, zipPlanSignature } from '@/services/zipPlan'
import { useCfdiStore } from '@/stores/cfdi'
import { useEmailStore } from '@/stores/email'
import { usePairingStore } from '@/stores/pairing'
import { useSessionStore } from '@/stores/session'
import { useWorkspaceStore } from '@/stores/workspace'
import type { ZipProgress } from '@/services/zip'

/**
 * Estado del ZIP de la sesión (Hito 8).
 *
 * Sin persistencia. Guarda el `File` generado y la firma de lo que se
 * empaquetó. Si cambia cualquier cosa que afecte al ZIP (archivos, nombres
 * finales, tamaños, inclusión o nombre del ZIP), el estado pasa a
 * «desactualizado» y hay que volver a generarlo.
 */
export type ZipStatus = 'idle' | 'generating' | 'ready' | 'stale' | 'error'

type BaseZipStatus = Exclude<ZipStatus, 'stale'>

export const useZipStore = defineStore('zip', () => {
  const session = useSessionStore()
  const workspace = useWorkspaceStore()
  const cfdi = useCfdiStore()
  const email = useEmailStore()
  const pairing = usePairingStore()

  const baseStatus = ref<BaseZipStatus>('idle')
  const zipFile = ref<File | null>(null)
  const signature = ref<string | null>(null)
  const error = ref<string | null>(null)
  const progress = ref<ZipProgress | null>(null)

  const plan = computed(() => {
    const client = session.currentClient
    const manualCounts: Record<string, number> = {}
    for (const document of client?.documents ?? []) {
      manualCounts[document.key] =
        session.checklist[document.key]?.length ?? 0
    }

    return buildZipPlan({
      files: workspace.files.map((file) => ({
        id: file.id,
        name: pairing.plan.files[file.id]?.finalName ?? finalNameOf(file),
        size: file.size,
        slotKey: file.slotKey,
        included: file.includedInZip,
        lastModified: file.lastModified,
        mimeType: file.mimeType,
        kind: file.kind,
      })),
      documents: client?.documents ?? [],
      manualCounts,
      zipNameTemplate: client?.zipNameTemplate ?? '',
      templateValues: buildTemplateValues(client?.name ?? '', cfdi.data),
      cfdiLoaded: cfdi.data !== null,
      to: email.to,
      cc: email.cc,
      subject: email.subject,
      subjectUnresolved: email.subjectUnresolved,
      pairingWarnings: pairing.plan.warnings,
    })
  })

  const currentSignature = computed(() =>
    zipPlanSignature(plan.value.entries, plan.value.zipName),
  )

  const isStale = computed(
    () =>
      baseStatus.value === 'ready' &&
      signature.value !== null &&
      signature.value !== currentSignature.value,
  )

  const status = computed<ZipStatus>(() =>
    isStale.value ? 'stale' : baseStatus.value,
  )

  const isGenerating = computed(() => baseStatus.value === 'generating')
  const isReady = computed(
    () => baseStatus.value === 'ready' && !isStale.value,
  )
  const hasZip = computed(() => zipFile.value !== null)
  const canGenerate = computed(
    () => plan.value.blockers.length === 0 && !isGenerating.value,
  )

  function reset(): void {
    baseStatus.value = 'idle'
    zipFile.value = null
    signature.value = null
    error.value = null
    progress.value = null
  }

  // Al cambiar de cliente se libera el ZIP y su firma.
  watch(() => session.currentClientId, reset, { flush: 'sync' })

  /**
   * Genera el ZIP con el plan vigente.
   *
   * Devuelve `true` si quedó listo. Si hay bloqueos o falla la generación,
   * deja el error en español y devuelve `false`.
   */
  async function generate(): Promise<boolean> {
    if (isGenerating.value) {
      return false
    }

    if (plan.value.blockers.length > 0) {
      baseStatus.value = 'error'
      error.value = plan.value.blockers.join(' ')
      return false
    }

    // Se captura el plan al iniciar: si algo cambia mientras se genera, la
    // firma guardada quedará distinta y el ZIP aparecerá desactualizado.
    const snapshot = plan.value
    const snapshotSignature = currentSignature.value
    const entries: ZipEntryInput[] = []

    for (const entry of snapshot.entries) {
      const workFile = workspace.files.find((file) => file.id === entry.fileId)
      if (!workFile) {
        baseStatus.value = 'error'
        error.value = `El archivo «${entry.name}» ya no está en el área de trabajo. Vuelve a generar el ZIP.`
        return false
      }
      entries.push({
        name: entry.name,
        file: workFile.file,
        kind: workFile.kind,
        mimeType: workFile.mimeType,
        lastModified: workFile.lastModified,
      })
    }

    baseStatus.value = 'generating'
    error.value = null
    progress.value = {
      done: 0,
      total: entries.length,
      currentName: '',
    }

    try {
      const file = await buildZip({
        zipName: snapshot.zipName,
        entries,
        onProgress: (next) => {
          progress.value = next
        },
      })

      zipFile.value = file
      signature.value = snapshotSignature
      baseStatus.value = 'ready'
      return true
    } catch (caught) {
      baseStatus.value = 'error'
      error.value =
        caught instanceof ZipBuildError
          ? caught.message
          : 'No se pudo generar el ZIP. Inténtalo de nuevo; si el problema continúa, reinicia la app.'
      zipFile.value = null
      signature.value = null
      return false
    } finally {
      progress.value = null
    }
  }

  return {
    plan,
    status,
    isStale,
    isGenerating,
    isReady,
    hasZip,
    canGenerate,
    zipFile,
    error,
    progress,
    currentSignature,
    signature,
    generate,
    reset,
  }
})
