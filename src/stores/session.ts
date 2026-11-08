import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

import {
  addEntry,
  calculateProgress,
  countEntries,
  emptyChecklist,
  removeLastEntry,
  toggleSingle,
} from '@/services/checklist'
import { useClientsStore } from '@/stores/clients'
import { useWorkspaceStore } from '@/stores/workspace'
import type { DocumentDefinition } from '@/types/client'
import type { ChecklistState, SlotEntry } from '@/types/checklist'

/**
 * Sesión actual: cliente elegido y checklist.
 *
 * Sin persistencia a propósito: al recargar la app se empieza de cero.
 * Las marcas manuales viven aquí; los archivos asignados viven en el store
 * `workspace` y se combinan al calcular el avance.
 */
export const useSessionStore = defineStore('session', () => {
  const clientsStore = useClientsStore()
  const workspace = useWorkspaceStore()

  const currentClientId = ref<string | null>(null)
  const checklist = ref<ChecklistState>(emptyChecklist([]))

  /** Secuencia para ids de elementos manuales (Hito 3 los reemplaza por archivos). */
  let entrySequence = 0

  const clients = computed(() => clientsStore.clients)

  const currentClient = computed(
    () => clients.value.find((client) => client.id === currentClientId.value) ?? null,
  )

  const hasMarks = computed(() => countEntries(checklist.value) > 0)

  const progress = computed(() =>
    currentClient.value
      ? calculateProgress(
          currentClient.value.documents,
          checklist.value,
          workspace.assignedCounts,
        )
      : null,
  )

  function createEntry(): SlotEntry {
    entrySequence += 1
    return { id: `entry-${entrySequence}`, fileId: null }
  }

  function findDocument(key: string): DocumentDefinition | null {
    return (
      currentClient.value?.documents.find((document) => document.key === key) ?? null
    )
  }

  function resetChecklist(): void {
    checklist.value = emptyChecklist(currentClient.value?.documents ?? [])
  }

  /**
   * Cambia de cliente y reinicia el checklist y el área de trabajo.
   * Un id desconocido deja la sesión vacía.
   */
  function selectClient(id: string | null): void {
    const exists = id !== null && clients.value.some((client) => client.id === id)
    currentClientId.value = exists ? id : null
    resetChecklist()
    workspace.reset()
  }

  /**
   * Reinicia el checklist y el área de trabajo conservando el cliente elegido.
   * Se usa en «Empezar de nuevo» (Hito 8), un paquete tras otro.
   */
  function resetDelivery(): void {
    resetChecklist()
    workspace.reset()
  }

  /** Marca o desmarca un documento de un solo archivo. */
  function toggleDocument(key: string): void {
    const document = findDocument(key)
    if (!document || document.multiple) {
      return
    }
    checklist.value = toggleSingle(checklist.value, key, createEntry())
  }

  /** Suma un elemento a un slot múltiple (sin límite). */
  function incrementDocument(key: string): void {
    const document = findDocument(key)
    if (!document || !document.multiple) {
      return
    }
    checklist.value = addEntry(checklist.value, key, createEntry())
  }

  /** Resta un elemento a un slot múltiple; nunca baja de cero. */
  function decrementDocument(key: string): void {
    const document = findDocument(key)
    if (!document || !document.multiple) {
      return
    }
    checklist.value = removeLastEntry(checklist.value, key)
  }

  return {
    currentClientId,
    currentClient,
    clients,
    checklist,
    hasMarks,
    progress,
    selectClient,
    resetDelivery,
    toggleDocument,
    incrementDocument,
    decrementDocument,
  }
})
