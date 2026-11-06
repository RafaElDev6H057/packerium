import { describe, expect, it } from 'vitest'

import type { DocumentDefinition } from '@/types/client'
import type { SlotEntry } from '@/types/checklist'

import {
  addEntry,
  calculateProgress,
  countEntries,
  emptyChecklist,
  entriesFor,
  removeLastEntry,
  toggleSingle,
} from './checklist'

/** Documento ficticio con valores por defecto (sin datos reales). */
function createDocument(
  key: string,
  label: string,
  overrides: Partial<DocumentDefinition> = {},
): DocumentDefinition {
  return {
    key,
    label,
    kind: 'other',
    required: true,
    multiple: false,
    isCfdiSource: false,
    ...overrides,
  }
}

function createEntry(id: string): SlotEntry {
  return { id, fileId: null }
}

const documents: DocumentDefinition[] = [
  createDocument('factura', 'Factura'),
  createDocument('xml', 'XML'),
  createDocument('oc', 'Órdenes de compra', { multiple: true }),
  createDocument('remision', 'Remisiones', {
    multiple: true,
    required: false,
  }),
]

describe('emptyChecklist', () => {
  it('crea un arreglo vacío por cada documento del perfil', () => {
    const state = emptyChecklist(documents)

    expect(Object.keys(state)).toEqual(['factura', 'xml', 'oc', 'remision'])
    expect(state.factura).toEqual([])
    expect(countEntries(state)).toBe(0)
  })
})

describe('marcado manual', () => {
  it('alterna un documento simple entre marcado y sin marcar', () => {
    let state = emptyChecklist(documents)

    state = toggleSingle(state, 'factura', createEntry('e1'))
    expect(entriesFor(state, 'factura')).toHaveLength(1)

    state = toggleSingle(state, 'factura', createEntry('e2'))
    expect(entriesFor(state, 'factura')).toHaveLength(0)
  })

  it('acumula varios elementos en un slot múltiple sin límite', () => {
    let state = emptyChecklist(documents)

    for (let index = 1; index <= 8; index += 1) {
      state = addEntry(state, 'oc', createEntry(`e${index}`))
    }

    expect(entriesFor(state, 'oc')).toHaveLength(8)
    expect(countEntries(state)).toBe(8)
  })

  it('quita el último elemento de un slot múltiple y nunca baja de cero', () => {
    let state = emptyChecklist(documents)
    state = addEntry(state, 'remision', createEntry('e1'))
    state = addEntry(state, 'remision', createEntry('e2'))

    state = removeLastEntry(state, 'remision')
    expect(entriesFor(state, 'remision')).toHaveLength(1)

    state = removeLastEntry(state, 'remision')
    expect(entriesFor(state, 'remision')).toHaveLength(0)

    const emptyState = removeLastEntry(state, 'remision')
    expect(entriesFor(emptyState, 'remision')).toHaveLength(0)
  })

  it('no modifica el estado original al agregar elementos', () => {
    const state = emptyChecklist(documents)
    addEntry(state, 'oc', createEntry('e1'))

    expect(entriesFor(state, 'oc')).toHaveLength(0)
  })
})

describe('calculateProgress', () => {
  it('inicia en cero con todos los documentos pendientes', () => {
    const progress = calculateProgress(documents, emptyChecklist(documents))

    expect(progress).toMatchObject({
      total: 4,
      ready: 0,
      requiredTotal: 3,
      requiredReady: 0,
      percent: 0,
      complete: false,
    })
    expect(progress.pending.map((slot) => slot.key)).toEqual([
      'factura',
      'xml',
      'oc',
      'remision',
    ])
  })

  it('cuenta un slot múltiple como listo desde el primer elemento', () => {
    let state = emptyChecklist(documents)
    state = addEntry(state, 'oc', createEntry('e1'))

    const progress = calculateProgress(documents, state)
    const oc = progress.slots.find((slot) => slot.key === 'oc')

    expect(oc).toMatchObject({ count: 1, ready: true, multiple: true })
    expect(progress.ready).toBe(1)
    expect(progress.percent).toBe(25)
    expect(progress.complete).toBe(false)
  })

  it('marca el checklist completo cuando todos los documentos tienen algo', () => {
    let state = emptyChecklist(documents)
    state = toggleSingle(state, 'factura', createEntry('e1'))
    state = toggleSingle(state, 'xml', createEntry('e2'))
    state = addEntry(state, 'oc', createEntry('e3'))
    state = addEntry(state, 'oc', createEntry('e4'))
    state = addEntry(state, 'remision', createEntry('e5'))

    const progress = calculateProgress(documents, state)

    expect(progress).toMatchObject({
      ready: 4,
      requiredReady: 3,
      percent: 100,
      complete: true,
    })
    expect(progress.pending).toEqual([])
  })

  it('ordena los pendientes con los requeridos primero y conserva el orden del perfil', () => {
    let state = emptyChecklist(documents)
    state = toggleSingle(state, 'factura', createEntry('e1'))
    state = toggleSingle(state, 'xml', createEntry('e2'))

    const progress = calculateProgress(documents, state)

    expect(progress.pending.map((slot) => slot.key)).toEqual(['oc', 'remision'])
    expect(progress.pending.map((slot) => slot.required)).toEqual([true, false])
  })

  it('está listo solo con archivos asignados, sin marcas manuales', () => {
    const state = emptyChecklist(documents)
    const progress = calculateProgress(documents, state, { factura: 1 })

    const factura = progress.slots.find((slot) => slot.key === 'factura')

    expect(factura).toMatchObject({
      count: 1,
      assignedCount: 1,
      manualCount: 0,
      ready: true,
    })
    expect(progress.ready).toBe(1)
    expect(progress.requiredReady).toBe(1)
  })

  it('combina archivos asignados y marcas manuales en el mismo slot', () => {
    let state = emptyChecklist(documents)
    state = toggleSingle(state, 'factura', createEntry('e1'))

    const progress = calculateProgress(documents, state, { factura: 2, oc: 8 })

    const factura = progress.slots.find((slot) => slot.key === 'factura')
    const oc = progress.slots.find((slot) => slot.key === 'oc')

    expect(factura).toMatchObject({
      count: 3,
      assignedCount: 2,
      manualCount: 1,
      ready: true,
    })
    expect(oc).toMatchObject({
      count: 8,
      assignedCount: 8,
      manualCount: 0,
      ready: true,
    })
  })

  it('ignora conteos negativos y claves que no pertenecen al perfil', () => {
    const progress = calculateProgress(documents, emptyChecklist(documents), {
      factura: -1,
      desconocido: 3,
    })

    expect(progress.ready).toBe(0)
    expect(progress.slots.find((slot) => slot.key === 'factura')?.count).toBe(0)
  })
})
