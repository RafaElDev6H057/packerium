import type { DocumentDefinition } from '@/types/client'
import type {
  ChecklistProgress,
  ChecklistState,
  SlotEntry,
  SlotProgress,
} from '@/types/checklist'

/**
 * Lógica pura del checklist (sin Vue ni Pinia).
 *
 * Todas las funciones que modifican el estado devuelven una copia nueva para
 * que el store pueda asignarla directamente.
 */

/** Crea un checklist vacío con una entrada por documento del perfil. */
export function emptyChecklist(
  documents: readonly DocumentDefinition[],
): ChecklistState {
  const state: ChecklistState = {}
  for (const document of documents) {
    state[document.key] = []
  }
  return state
}

/** Elementos marcados de un slot (arreglo vacío si la clave no existe). */
export function entriesFor(state: ChecklistState, key: string): SlotEntry[] {
  return state[key] ?? []
}

/**
 * Alterna un slot simple: lo marca si está vacío y lo desmarca si ya tenía
 * un elemento. Los slots múltiples se manejan con `addEntry`/`removeLastEntry`.
 */
export function toggleSingle(
  state: ChecklistState,
  key: string,
  entry: SlotEntry,
): ChecklistState {
  const current = entriesFor(state, key)
  return { ...state, [key]: current.length > 0 ? [] : [entry] }
}

/** Agrega un elemento a un slot. No hay límite de elementos. */
export function addEntry(
  state: ChecklistState,
  key: string,
  entry: SlotEntry,
): ChecklistState {
  return { ...state, [key]: [...entriesFor(state, key), entry] }
}

/** Quita el último elemento de un slot; con cero elementos no hace nada. */
export function removeLastEntry(
  state: ChecklistState,
  key: string,
): ChecklistState {
  const current = entriesFor(state, key)
  if (current.length === 0) {
    return state
  }
  return { ...state, [key]: current.slice(0, -1) }
}

/** Total de elementos marcados en todos los slots. */
export function countEntries(state: ChecklistState): number {
  return Object.values(state).reduce(
    (total, entries) => total + entries.length,
    0,
  )
}

/** Calcula el avance del checklist para un perfil. */
export function calculateProgress(
  documents: readonly DocumentDefinition[],
  state: ChecklistState,
  assignedCounts: Readonly<Record<string, number>> = {},
): ChecklistProgress {
  const slots: SlotProgress[] = documents.map((document) => {
    const manualCount = entriesFor(state, document.key).length
    const assignedCount = Math.max(0, assignedCounts[document.key] ?? 0)
    const count = manualCount + assignedCount

    return {
      key: document.key,
      label: document.label,
      required: document.required,
      multiple: document.multiple,
      count,
      assignedCount,
      manualCount,
      ready: count > 0,
    }
  })

  const total = slots.length
  const ready = slots.filter((slot) => slot.ready).length
  const requiredSlots = slots.filter((slot) => slot.required)

  return {
    total,
    ready,
    requiredTotal: requiredSlots.length,
    requiredReady: requiredSlots.filter((slot) => slot.ready).length,
    percent: total === 0 ? 100 : Math.round((ready / total) * 100),
    complete: total > 0 && ready === total,
    // `sort` es estable: conserva el orden del perfil dentro de cada grupo.
    pending: slots
      .filter((slot) => !slot.ready)
      .sort((a, b) => Number(b.required) - Number(a.required)),
    slots,
  }
}
