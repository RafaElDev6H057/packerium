import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'

import { usePairingStore } from './pairing'
import { useSessionStore } from './session'
import { useWorkspaceStore } from './workspace'

/** Archivo ficticio (sin documentos reales). */
function makeFile(
  name: string,
  options: { type?: string; lastModified?: number } = {},
): File {
  const { type = 'application/pdf', lastModified = 1_700_000_000_000 } =
    options
  return new File(['contenido'], name, { type, lastModified })
}

function setupOssa() {
  const session = useSessionStore()
  const workspace = useWorkspaceStore()
  const pairing = usePairingStore()
  session.selectClient('ossa')
  return { session, workspace, pairing }
}

function addOc(
  store: ReturnType<typeof useWorkspaceStore>,
  name: string,
  slotKey = 'oc',
) {
  const file = store.addFiles([makeFile(name)]).added[0]!
  store.assignFile(file.id, slotKey)
  return file
}

function addRemision(
  store: ReturnType<typeof useWorkspaceStore>,
  name: string,
  slotKey = 'remision',
) {
  const file = store.addFiles([makeFile(name)]).added[0]!
  store.assignFile(file.id, slotKey)
  return file
}

beforeEach(() => {
  setActivePinia(createPinia())
})

describe('usePairingStore', () => {
  it('empareja una remisión con una OC y deriva el nombre automático', () => {
    const { workspace, pairing } = setupOssa()
    const oc = addOc(workspace, 'OC-123.pdf')
    const rem = addRemision(workspace, 'remision.pdf')

    const result = pairing.setPairing(rem.id, oc.id)

    expect(result).toEqual({ ok: true, error: null })
    expect(pairing.enabled).toBe(true)
    expect(pairing.displayName(rem)).toBe('Remision OC-123.pdf')
    expect(workspace.files.find((file) => file.id === rem.id)).toMatchObject({
      pairedWithFileId: oc.id,
      nameOrigin: 'auto',
      baseName: 'remision',
    })
  })

  it('propaga el nuevo nombre de la OC a las remisiones emparejadas', () => {
    const { workspace, pairing } = setupOssa()
    const oc = addOc(workspace, 'OC-123.pdf')
    const rem = addRemision(workspace, 'remision.pdf')
    pairing.setPairing(rem.id, oc.id)

    workspace.renameFile(oc.id, 'OC-999')

    expect(pairing.displayName(rem)).toBe('Remision OC-999.pdf')
  })

  it('sufija por orden de emparejamiento y recalcula al desemparejar', () => {
    const { workspace, pairing } = setupOssa()
    const oc = addOc(workspace, 'OC-123.pdf')
    const first = addRemision(workspace, 'remision-a.pdf')
    const second = addRemision(workspace, 'remision-b.pdf')
    const third = addRemision(workspace, 'remision-c.pdf')

    pairing.setPairing(second.id, oc.id)
    pairing.setPairing(first.id, oc.id)
    pairing.setPairing(third.id, oc.id)

    expect(pairing.displayName(second)).toBe('Remision OC-123.pdf')
    expect(pairing.displayName(first)).toBe('Remision OC-123 (2).pdf')
    expect(pairing.displayName(third)).toBe('Remision OC-123 (3).pdf')

    pairing.unpair(first.id)
    expect(pairing.displayName(third)).toBe('Remision OC-123 (2).pdf')
  })

  it('al editar el nombre se conserva la pareja y se puede volver al automático', () => {
    const { workspace, pairing } = setupOssa()
    const oc = addOc(workspace, 'OC-123.pdf')
    const rem = addRemision(workspace, 'remision.pdf')
    pairing.setPairing(rem.id, oc.id)

    workspace.renameFile(rem.id, 'FIRMA REM')

    expect(pairing.displayName(rem)).toBe('FIRMA REM.pdf')
    expect(
      workspace.files.find((file) => file.id === rem.id)?.pairedWithFileId,
    ).toBe(oc.id)
    expect(
      pairing.plan.files[rem.id]?.autoBaseName,
    ).toBe('Remision OC-123')

    expect(pairing.useAutomaticName(rem.id)).toBe(true)
    expect(pairing.displayName(rem)).toBe('Remision OC-123.pdf')
  })

  it('restaurar el nombre original conserva la pareja', () => {
    const { workspace, pairing } = setupOssa()
    const oc = addOc(workspace, 'OC-123.pdf')
    const rem = addRemision(workspace, 'remision.pdf')
    pairing.setPairing(rem.id, oc.id)

    workspace.restoreOriginalName(rem.id)

    expect(pairing.displayName(rem)).toBe('remision.pdf')
    expect(
      workspace.files.find((file) => file.id === rem.id)?.pairedWithFileId,
    ).toBe(oc.id)
  })

  it('desemparejar vuelve a la base original', () => {
    const { workspace, pairing } = setupOssa()
    const oc = addOc(workspace, 'OC-123.pdf')
    const rem = addRemision(workspace, 'remision.pdf')
    pairing.setPairing(rem.id, oc.id)

    pairing.unpair(rem.id)

    expect(pairing.displayName(rem)).toBe('remision.pdf')
    expect(workspace.files.find((file) => file.id === rem.id)).toMatchObject({
      pairedWithFileId: null,
      pairingOrder: null,
      nameOrigin: 'original',
    })
  })

  it('desasignar, reasignar o quitar la OC limpia el emparejamiento', () => {
    const { workspace, pairing } = setupOssa()
    const oc = addOc(workspace, 'OC-123.pdf')
    const rem = addRemision(workspace, 'remision.pdf')
    pairing.setPairing(rem.id, oc.id)

    workspace.unassignFile(oc.id)
    expect(workspace.files.find((file) => file.id === rem.id)).toMatchObject({
      pairedWithFileId: null,
      nameOrigin: 'original',
    })

    workspace.assignFile(oc.id, 'oc')
    pairing.setPairing(rem.id, oc.id)
    workspace.assignFile(oc.id, 'factura')
    expect(workspace.files.find((file) => file.id === rem.id)).toMatchObject({
      pairedWithFileId: null,
      nameOrigin: 'original',
    })

    workspace.assignFile(oc.id, 'oc')
    pairing.setPairing(rem.id, oc.id)
    workspace.removeFile(oc.id)
    expect(workspace.files.find((file) => file.id === rem.id)).toMatchObject({
      pairedWithFileId: null,
      nameOrigin: 'original',
    })
  })

  it('rechaza emparejar con un archivo fuera del documento destino', () => {
    const { workspace, pairing } = setupOssa()
    const wrong = addOc(workspace, 'Factura.pdf', 'factura')
    const rem = addRemision(workspace, 'remision.pdf')

    const result = pairing.setPairing(rem.id, wrong.id)

    expect(result.ok).toBe(false)
    expect(result.error).toContain('Órdenes de compra')
    expect(pairing.displayName(rem)).toBe('remision.pdf')
  })

  it('resuelve colisiones usando el nombre automático visible', () => {
    const { workspace, pairing } = setupOssa()
    const oc1 = addOc(workspace, 'OC-1.pdf')
    const oc2 = addOc(workspace, 'OC-2.pdf')
    workspace.renameFile(oc1.id, 'OC-1')
    workspace.renameFile(oc2.id, 'OC-1')
    const rem1 = addRemision(workspace, 'remision-1.pdf')
    const rem2 = addRemision(workspace, 'remision-2.pdf')
    pairing.setPairing(rem1.id, oc1.id)
    pairing.setPairing(rem2.id, oc2.id)

    expect(pairing.displayName(rem1)).toBe('Remision OC-1.pdf')
    expect(pairing.displayName(rem2)).toBe('Remision OC-1.pdf')

    pairing.addSuffixToName(rem2.id)

    expect(pairing.displayName(rem2)).toBe('Remision OC-1 (2).pdf')
    expect(
      workspace.files.find((file) => file.id === rem2.id)?.pairedWithFileId,
    ).toBe(oc2.id)
  })

  it('empareja por orden de carga sin sobrescribir parejas existentes', () => {
    const { workspace, pairing } = setupOssa()
    const oc1 = addOc(workspace, 'OC-1.pdf')
    const oc2 = addOc(workspace, 'OC-2.pdf')
    const oc3 = addOc(workspace, 'OC-3.pdf')
    const rem1 = addRemision(workspace, 'remision-1.pdf')
    const rem2 = addRemision(workspace, 'remision-2.pdf')
    const rem3 = addRemision(workspace, 'remision-3.pdf')

    pairing.setPairing(rem1.id, oc2.id)
    const result = pairing.pairByOrder()

    expect(result.pairs).toHaveLength(2)
    expect(
      workspace.files.find((file) => file.id === rem1.id)?.pairedWithFileId,
    ).toBe(oc2.id)
    expect(
      workspace.files.find((file) => file.id === rem2.id)?.pairedWithFileId,
    ).toBe(oc1.id)
    expect(
      workspace.files.find((file) => file.id === rem3.id)?.pairedWithFileId,
    ).toBe(oc3.id)
  })

  it('un perfil sin pairsWith queda deshabilitado y no cambia nombres', () => {
    const session = useSessionStore()
    const workspace = useWorkspaceStore()
    const pairing = usePairingStore()
    session.selectClient('pipas-ledesma')

    const oc = workspace.addFiles([makeFile('OC-123.pdf')]).added[0]!
    const rem = workspace.addFiles([makeFile('remision.pdf')]).added[0]!
    workspace.assignFile(oc.id, 'oc')
    workspace.assignFile(rem.id, 'remision')

    expect(pairing.enabled).toBe(false)
    expect(pairing.warnings).toEqual([])
    expect(pairing.displayName(rem)).toBe('remision.pdf')
    expect(pairing.setPairing(rem.id, oc.id).ok).toBe(false)
  })
})
