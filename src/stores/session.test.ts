import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'

import { useSessionStore } from './session'

beforeEach(() => {
  setActivePinia(createPinia())
})

describe('useSessionStore', () => {
  it('inicia sin cliente, sin marcas y sin persistencia', () => {
    const session = useSessionStore()

    expect(session.currentClientId).toBeNull()
    expect(session.currentClient).toBeNull()
    expect(session.progress).toBeNull()
    expect(session.hasMarks).toBe(false)
    expect(session.clients).toHaveLength(4)
  })

  it('inicializa el checklist con los documentos del perfil elegido', () => {
    const session = useSessionStore()
    session.selectClient('jrc')

    expect(session.currentClient?.name).toBe('JRC')
    expect(session.progress?.total).toBe(7)
    expect(session.progress?.ready).toBe(0)
    expect(session.hasMarks).toBe(false)
    expect(session.checklist.remision).toEqual([])
  })

  it('marca y desmarca un documento de un solo archivo', () => {
    const session = useSessionStore()
    session.selectClient('pipas-ledesma')

    session.toggleDocument('factura')
    expect(session.progress?.ready).toBe(1)
    expect(session.hasMarks).toBe(true)
    expect(session.checklist.factura).toHaveLength(1)

    session.toggleDocument('factura')
    expect(session.progress?.ready).toBe(0)
    expect(session.hasMarks).toBe(false)
  })

  it('suma y resta elementos en slots múltiples sin límite', () => {
    const session = useSessionStore()
    session.selectClient('ossa')

    for (let index = 0; index < 8; index += 1) {
      session.incrementDocument('oc')
    }

    const oc = session.progress?.slots.find((slot) => slot.key === 'oc')
    expect(oc).toMatchObject({ count: 8, ready: true, multiple: true })

    for (let index = 0; index < 10; index += 1) {
      session.decrementDocument('oc')
    }

    expect(session.progress?.slots.find((slot) => slot.key === 'oc')?.count).toBe(0)
  })

  it('ignora claves inexistentes o acciones no válidas para el slot', () => {
    const session = useSessionStore()
    session.selectClient('ossa')

    session.incrementDocument('factura')
    session.toggleDocument('oc')
    session.toggleDocument('no-existe')

    expect(session.hasMarks).toBe(false)
  })

  it('reinicia el checklist al cambiar de cliente', () => {
    const session = useSessionStore()
    session.selectClient('ossa')
    session.incrementDocument('oc')
    session.incrementDocument('remision')
    expect(session.hasMarks).toBe(true)

    session.selectClient('dicom')

    expect(session.currentClient?.id).toBe('dicom')
    expect(session.hasMarks).toBe(false)
    expect(session.progress?.ready).toBe(0)
    expect(session.checklist.oc).toEqual([])
  })

  it('deja la sesión vacía si el id no existe', () => {
    const session = useSessionStore()
    session.selectClient('no-existe')

    expect(session.currentClient).toBeNull()
    expect(session.progress).toBeNull()
  })
})
