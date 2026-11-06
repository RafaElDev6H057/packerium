// @vitest-environment happy-dom
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { buildCfdiXml, FICTIONAL_UUID } from '@/test/fixtures/cfdi'
import { useCfdiStore } from './cfdi'
import { useSessionStore } from './session'
import { useWorkspaceStore } from './workspace'

/** Archivo XML ficticio creado en memoria. */
function makeXmlFile(name: string, content: string, lastModified = 1000): File {
  return new File([content], name, {
    type: 'text/xml',
    lastModified,
  })
}

function addFile(
  workspace: ReturnType<typeof useWorkspaceStore>,
  name: string,
  content: string,
  lastModified = 1000,
) {
  const result = workspace.addFiles([makeXmlFile(name, content, lastModified)])
  const file = result.added[0]
  if (!file) {
    throw new Error('El archivo de prueba no se agregó')
  }
  return file
}

beforeEach(() => {
  setActivePinia(createPinia())
})

describe('useCfdiStore', () => {
  it('lee el XML asignado al documento CFDI y calcula los datos', async () => {
    const session = useSessionStore()
    const workspace = useWorkspaceStore()
    const cfdi = useCfdiStore()
    session.selectClient('pipas-ledesma')

    const file = addFile(workspace, 'factura.xml', buildCfdiXml())
    workspace.assignFile(file.id, 'xml')

    await vi.waitFor(() => expect(cfdi.data).not.toBeNull())

    expect(cfdi.hasSourceFile).toBe(true)
    expect(cfdi.sourceFileName).toBe('factura.xml')
    expect(cfdi.data).toEqual({
      uuid: FICTIONAL_UUID,
      uuidSuffix: 'EEEEEEEEEEEE',
      rfcEmisor: 'AAA010101AAA',
      rfcReceptor: 'BBB020202BBB',
    })
    expect(cfdi.entry?.status).toBe('ok')
    expect(cfdi.isLoading).toBe(false)
    expect(cfdi.error).toBeNull()
    expect(cfdi.extraSourceCount).toBe(0)
  })

  it('no lee archivos sin asignar ni asignados a otros documentos', async () => {
    const session = useSessionStore()
    const workspace = useWorkspaceStore()
    const cfdi = useCfdiStore()
    session.selectClient('pipas-ledesma')

    const file = addFile(workspace, 'factura.xml', buildCfdiXml())
    await nextTick()
    expect(cfdi.entries).toEqual({})

    workspace.assignFile(file.id, 'factura')
    await nextTick()
    expect(cfdi.entries).toEqual({})
    expect(cfdi.hasSourceFile).toBe(false)
    expect(cfdi.data).toBeNull()
  })

  it('limpia los datos al desasignar el XML', async () => {
    const session = useSessionStore()
    const workspace = useWorkspaceStore()
    const cfdi = useCfdiStore()
    session.selectClient('pipas-ledesma')
    const file = addFile(workspace, 'factura.xml', buildCfdiXml())
    workspace.assignFile(file.id, 'xml')
    await vi.waitFor(() => expect(cfdi.data).not.toBeNull())

    workspace.unassignFile(file.id)

    await vi.waitFor(() => expect(cfdi.entries).toEqual({}))
    expect(cfdi.hasSourceFile).toBe(false)
    expect(cfdi.data).toBeNull()
    expect(cfdi.entry).toBeNull()
  })

  it('limpia los datos al quitar el XML del área de trabajo', async () => {
    const session = useSessionStore()
    const workspace = useWorkspaceStore()
    const cfdi = useCfdiStore()
    session.selectClient('pipas-ledesma')
    const file = addFile(workspace, 'factura.xml', buildCfdiXml())
    workspace.assignFile(file.id, 'xml')
    await vi.waitFor(() => expect(cfdi.data).not.toBeNull())

    workspace.removeFile(file.id)

    await vi.waitFor(() => expect(cfdi.entries).toEqual({}))
    expect(cfdi.hasSourceFile).toBe(false)
  })

  it('no vuelve a leer el XML cuando solo cambia el nombre', async () => {
    const session = useSessionStore()
    const workspace = useWorkspaceStore()
    const cfdi = useCfdiStore()
    session.selectClient('pipas-ledesma')
    const file = addFile(workspace, 'factura.xml', buildCfdiXml())
    workspace.assignFile(file.id, 'xml')
    await vi.waitFor(() => expect(cfdi.data).not.toBeNull())

    const textSpy = vi.spyOn(file.file, 'text')
    workspace.renameFile(file.id, 'XML RENOMBRADO')
    await nextTick()

    expect(textSpy).not.toHaveBeenCalled()
    expect(cfdi.data?.uuid).toBe(FICTIONAL_UUID)
    expect(cfdi.sourceFileName).toBe('XML RENOMBRADO.xml')
  })

  it('usa el primer XML y avisa cuando hay varios asignados', async () => {
    const session = useSessionStore()
    const workspace = useWorkspaceStore()
    const cfdi = useCfdiStore()
    session.selectClient('pipas-ledesma')

    const first = addFile(workspace, 'factura-1.xml', buildCfdiXml(), 1000)
    const secondUuid = '11111111-2222-3333-4444-555555555555'
    const second = addFile(
      workspace,
      'factura-2.xml',
      buildCfdiXml({ uuid: secondUuid }),
      2000,
    )
    workspace.assignFile(first.id, 'xml')
    workspace.assignFile(second.id, 'xml')

    await vi.waitFor(() => expect(cfdi.data).not.toBeNull())

    expect(cfdi.data?.uuid).toBe(FICTIONAL_UUID)
    expect(cfdi.extraSourceCount).toBe(1)
    expect(cfdi.warnings[0]).toContain('2 archivos asignados')
    expect(cfdi.warnings[0]).toContain('factura-1.xml')
  })

  it('usa el primero asignado aunque se haya agregado después', async () => {
    const session = useSessionStore()
    const workspace = useWorkspaceStore()
    const cfdi = useCfdiStore()
    session.selectClient('pipas-ledesma')

    const firstAdded = addFile(
      workspace,
      'factura-1.xml',
      buildCfdiXml({ uuid: '11111111-2222-3333-4444-555555555555' }),
      1000,
    )
    const secondAdded = addFile(
      workspace,
      'factura-2.xml',
      buildCfdiXml({ uuid: FICTIONAL_UUID }),
      2000,
    )

    workspace.assignFile(secondAdded.id, 'xml')
    workspace.assignFile(firstAdded.id, 'xml')

    await vi.waitFor(() => expect(cfdi.data).not.toBeNull())

    expect(cfdi.data?.uuid).toBe(FICTIONAL_UUID)
    expect(cfdi.entry?.fileName).toBe('factura-2.xml')
    expect(cfdi.warnings[0]).toContain('factura-2.xml')
  })

  it('actualiza los datos si se quita el primer XML y queda otro', async () => {
    const session = useSessionStore()
    const workspace = useWorkspaceStore()
    const cfdi = useCfdiStore()
    session.selectClient('pipas-ledesma')

    const first = addFile(workspace, 'factura-1.xml', buildCfdiXml(), 1000)
    const secondUuid = '11111111-2222-3333-4444-555555555555'
    const second = addFile(
      workspace,
      'factura-2.xml',
      buildCfdiXml({ uuid: secondUuid }),
      2000,
    )
    workspace.assignFile(first.id, 'xml')
    workspace.assignFile(second.id, 'xml')
    await vi.waitFor(() => expect(cfdi.data?.uuid).toBe(FICTIONAL_UUID))

    workspace.removeFile(first.id)

    await vi.waitFor(() => expect(cfdi.data?.uuid).toBe(secondUuid))
    expect(cfdi.extraSourceCount).toBe(0)
    expect(cfdi.entry?.fileName).toBe('factura-2.xml')
  })

  it('muestra un error si el archivo asignado no es XML', async () => {
    const session = useSessionStore()
    const workspace = useWorkspaceStore()
    const cfdi = useCfdiStore()
    session.selectClient('pipas-ledesma')
    const result = workspace.addFiles([
      new File([new Uint8Array(4)], 'factura.pdf', {
        type: 'application/pdf',
        lastModified: 1000,
      }),
    ])
    const file = result.added[0]!

    workspace.assignFile(file.id, 'xml')

    await vi.waitFor(() => expect(cfdi.error).not.toBeNull())
    expect(cfdi.data).toBeNull()
    expect(cfdi.entry?.status).toBe('error')
    expect(cfdi.error).toContain('no parece ser un XML')
  })

  it('muestra en español el error de un XML mal formado', async () => {
    const session = useSessionStore()
    const workspace = useWorkspaceStore()
    const cfdi = useCfdiStore()
    session.selectClient('pipas-ledesma')
    const file = addFile(workspace, 'roto.xml', '<Comprobante><Emisor>')
    workspace.assignFile(file.id, 'xml')

    await vi.waitFor(() => expect(cfdi.error).not.toBeNull())
    expect(cfdi.error).toContain('mal formado')
    expect(cfdi.data).toBeNull()
  })

  it('limpia el CFDI al cambiar de cliente', async () => {
    const session = useSessionStore()
    const workspace = useWorkspaceStore()
    const cfdi = useCfdiStore()
    session.selectClient('pipas-ledesma')
    const file = addFile(workspace, 'factura.xml', buildCfdiXml())
    workspace.assignFile(file.id, 'xml')
    await vi.waitFor(() => expect(cfdi.data).not.toBeNull())

    session.selectClient('ossa')

    await vi.waitFor(() => expect(cfdi.entries).toEqual({}))
    expect(cfdi.hasSourceFile).toBe(false)
  })
})
