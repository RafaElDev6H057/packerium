import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'

import { parseCfdi } from '@/services/cfdi'
import { finalNameOf } from '@/services/naming'
import { useSessionStore } from '@/stores/session'
import { useWorkspaceStore } from '@/stores/workspace'
import type { CfdiData } from '@/types/cfdi'
import type { WorkFile } from '@/types/workspace'

/** Estado de lectura del XML asignado al documento CFDI. */
export type CfdiEntryStatus = 'loading' | 'ok' | 'error'

export interface CfdiEntry {
  fileId: string
  fileName: string
  status: CfdiEntryStatus
  data: CfdiData | null
  warnings: string[]
  error: string | null
}

/**
 * Datos del CFDI de la sesión (Hito 5).
 *
 * Solo se lee el archivo asignado a un documento con `isCfdiSource`; el
 * resultado se guarda en memoria y se liga al id del `WorkFile` de origen.
 * Al desasignar, quitar o reemplazar el XML, el estado se limpia. Renombrar el
 * archivo no vuelve a leerlo: los datos dependen del contenido, no del nombre.
 */
export const useCfdiStore = defineStore('cfdi', () => {
  const session = useSessionStore()
  const workspace = useWorkspaceStore()

  const entries = ref<Record<string, CfdiEntry>>({})

  const cfdiSlotKeys = computed(
    () =>
      new Set(
        (session.currentClient?.documents ?? [])
          .filter((document) => document.isCfdiSource)
          .map((document) => document.key),
      ),
  )

  /** Archivos asignados a algún documento marcado como fuente del CFDI. */
  const sourceFiles = computed(() =>
    workspace.files.filter(
      (file) => file.slotKey !== null && cfdiSlotKeys.value.has(file.slotKey),
    ),
  )

  /** Se usa el primero asignado, aunque haya más de uno. */
  const sourceFile = computed<WorkFile | null>(() => {
    const candidates = sourceFiles.value
    if (candidates.length === 0) {
      return null
    }

    return candidates.reduce((first, candidate) => {
      const firstOrder = first.assignmentOrder ?? Number.MAX_SAFE_INTEGER
      const candidateOrder =
        candidate.assignmentOrder ?? Number.MAX_SAFE_INTEGER
      return candidateOrder < firstOrder ? candidate : first
    })
  })

  const extraSourceCount = computed(() =>
    Math.max(0, sourceFiles.value.length - 1),
  )

  const entry = computed(() => {
    const file = sourceFile.value
    return file ? (entries.value[file.id] ?? null) : null
  })

  const data = computed<CfdiData | null>(() =>
    entry.value?.status === 'ok' ? entry.value.data : null,
  )

  const isLoading = computed(() => entry.value?.status === 'loading')

  const error = computed(() =>
    entry.value?.status === 'error' ? entry.value.error : null,
  )

  const hasSourceFile = computed(() => sourceFile.value !== null)

  const sourceFileName = computed(() =>
    sourceFile.value ? finalNameOf(sourceFile.value) : null,
  )

  const warnings = computed(() => {
    const list = [...(entry.value?.warnings ?? [])]
    if (extraSourceCount.value > 0 && sourceFile.value) {
      list.unshift(
        `Hay ${sourceFiles.value.length} archivos asignados al documento XML; se usa el primero (${finalNameOf(sourceFile.value)}).`,
      )
    }
    return list
  })

  let loadSequence = 0

  function setEntry(next: CfdiEntry): void {
    entries.value = { [next.fileId]: next }
  }

  /** Limpia los datos del CFDI conservando el cliente (Hito 8). */
  function reset(): void {
    loadSequence += 1
    entries.value = {}
  }

  async function readFile(file: WorkFile, requestId: number): Promise<void> {
    if (file.kind !== 'xml') {
      if (requestId !== loadSequence) {
        return
      }
      setEntry({
        fileId: file.id,
        fileName: finalNameOf(file),
        status: 'error',
        data: null,
        warnings: [],
        error:
          'El archivo asignado al documento XML no parece ser un XML. Revisa la asignación.',
      })
      return
    }

    try {
      const text = await file.file.text()
      if (requestId !== loadSequence) {
        return
      }

      const result = parseCfdi(text)
      if (result.ok) {
        setEntry({
          fileId: file.id,
          fileName: finalNameOf(file),
          status: 'ok',
          data: result.data,
          warnings: result.warnings,
          error: null,
        })
      } else {
        setEntry({
          fileId: file.id,
          fileName: finalNameOf(file),
          status: 'error',
          data: null,
          warnings: [],
          error: result.error,
        })
      }
    } catch {
      if (requestId !== loadSequence) {
        return
      }
      setEntry({
        fileId: file.id,
        fileName: finalNameOf(file),
        status: 'error',
        data: null,
        warnings: [],
        error:
          'No se pudo leer el archivo XML. Vuelve a agregarlo e inténtalo de nuevo.',
      })
    }
  }

  watch(
    () => sourceFile.value?.id ?? null,
    (fileId) => {
      loadSequence += 1
      const requestId = loadSequence

      if (fileId === null) {
        entries.value = {}
        return
      }

      // Renombrar cambia el objeto pero no el id: no hay que releer.
      if (entries.value[fileId]) {
        return
      }

      const file = workspace.files.find((candidate) => candidate.id === fileId)
      if (!file) {
        entries.value = {}
        return
      }

      setEntry({
        fileId,
        fileName: finalNameOf(file),
        status: 'loading',
        data: null,
        warnings: [],
        error: null,
      })
      void readFile(file, requestId)
    },
    { immediate: true },
  )

  return {
    entries,
    entry,
    data,
    error,
    warnings,
    isLoading,
    hasSourceFile,
    sourceFile,
    sourceFileName,
    extraSourceCount,
    cfdiSlotKeys,
    reset,
  }
})
