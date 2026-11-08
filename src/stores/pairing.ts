import { defineStore } from 'pinia'
import { computed } from 'vue'

import { finalNameOf, splitFileName } from '@/services/naming'
import {
  buildPairingPlan,
  canPairWith,
  planPairByOrder,
  type PairByOrderResult,
  type PairingSection,
} from '@/services/pairing'
import { useSessionStore } from '@/stores/session'
import { useWorkspaceStore } from '@/stores/workspace'
import type { DocumentDefinition } from '@/types/client'
import type { PairingOption } from '@/types/pairing'
import type { WorkFile } from '@/types/workspace'

export interface PairingActionResult {
  ok: boolean
  error: string | null
}

/**
 * Emparejamiento entre documentos del perfil activo (Hito 9).
 *
 * Este store une el área de trabajo con el perfil: conoce qué documento se
 * empareja con cuál y delega los cambios al store `workspace`. La lógica de
 * nombres y conteos vive en `services/pairing.ts` (pura).
 */
export const usePairingStore = defineStore('pairing', () => {
  const session = useSessionStore()
  const workspace = useWorkspaceStore()

  const documents = computed(() => session.currentClient?.documents ?? [])

  /** Plan reactivo con nombres finales, grupos y avisos. */
  const plan = computed(() =>
    buildPairingPlan(workspace.files, documents.value),
  )

  const enabled = computed(() => plan.value.enabled)
  const warnings = computed(() => plan.value.warnings)

  /** Nombre final de un archivo, ya sea automático o el suyo propio. */
  function displayName(file: WorkFile): string {
    return plan.value.files[file.id]?.finalName ?? finalNameOf(file)
  }

  /** Sección de emparejamiento a la que pertenece un archivo origen. */
  function sectionForSource(file: WorkFile): PairingSection | null {
    if (file.slotKey === null) {
      return null
    }
    return (
      plan.value.sections.find(
        (section) => section.source.key === file.slotKey,
      ) ?? null
    )
  }

  /** Documento destino (por ejemplo, OC) del documento origen del archivo. */
  function targetDocumentOf(file: WorkFile): DocumentDefinition | null {
    if (file.slotKey === null) {
      return null
    }
    const sourceDocument = documents.value.find(
      (document) => document.key === file.slotKey,
    )
    if (!sourceDocument?.pairsWith) {
      return null
    }
    return (
      documents.value.find(
        (document) => document.key === sourceDocument.pairsWith,
      ) ?? null
    )
  }

  /** Archivos disponibles como pareja, con su nombre final. */
  function optionsFor(file: WorkFile): PairingOption[] {
    const targetDocument = targetDocumentOf(file)
    if (!targetDocument) {
      return []
    }
    return workspace.files
      .filter((candidate) => candidate.slotKey === targetDocument.key)
      .map((candidate) => ({
        id: candidate.id,
        name: displayName(candidate),
        kind: candidate.kind,
        objectUrl: candidate.objectUrl,
        isHeic: candidate.isHeic,
      }))
  }

  /** Empareja o desempareja un archivo origen; valida el documento destino. */
  function setPairing(
    sourceId: string,
    targetId: string | null,
  ): PairingActionResult {
    const source = workspace.files.find((file) => file.id === sourceId)
    if (!source || source.slotKey === null) {
      return {
        ok: false,
        error: 'Asigna primero el archivo al documento que corresponda.',
      }
    }

    const sourceDocument = documents.value.find(
      (document) => document.key === source.slotKey,
    )
    if (!sourceDocument?.pairsWith) {
      return {
        ok: false,
        error: 'Este documento no usa emparejamiento.',
      }
    }

    if (targetId === null) {
      workspace.unpairFile(sourceId)
      return { ok: true, error: null }
    }

    const target = workspace.files.find((file) => file.id === targetId)
    if (!target) {
      return {
        ok: false,
        error: 'El archivo con el que quieres emparejar no está disponible.',
      }
    }

    const validation = canPairWith(source, target, documents.value)
    if (!validation.ok) {
      return { ok: false, error: validation.error }
    }

    return workspace.setPairing(
      sourceId,
      targetId,
      sourceDocument.pairsWith,
    )
  }

  function unpair(sourceId: string): void {
    workspace.unpairFile(sourceId)
  }

  function useAutomaticName(sourceId: string): boolean {
    return workspace.useAutomaticName(sourceId)
  }

  /**
   * Agrega el siguiente sufijo visible al archivo, usando el nombre final que
   * se muestra (incluido el automático) como punto de partida.
   */
  function addSuffixToName(id: string): void {
    const file = workspace.files.find((candidate) => candidate.id === id)
    if (!file) {
      return
    }

    const currentBase = splitFileName(displayName(file)).base
    const taken = workspace.files
      .filter((candidate) => candidate.id !== id)
      .map((candidate) => displayName(candidate))

    workspace.addSuffixToName(id, {
      baseName: currentBase,
      takenFinalNames: taken,
    })
  }

  /**
   * Empareja solo los archivos sin pareja con los destinos sin pareja, en el
   * orden en que se agregaron. Nunca sobrescribe emparejamientos existentes.
   */
  function pairByOrder(): PairByOrderResult {
    const result = planPairByOrder(workspace.files, documents.value)

    for (const pair of result.pairs) {
      workspace.setPairing(pair.sourceId, pair.targetId, pair.targetSlotKey)
    }

    return result
  }

  return {
    plan,
    enabled,
    warnings,
    displayName,
    sectionForSource,
    targetDocumentOf,
    optionsFor,
    setPairing,
    unpair,
    useAutomaticName,
    addSuffixToName,
    pairByOrder,
  }
})
