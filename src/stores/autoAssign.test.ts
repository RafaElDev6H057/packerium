// @vitest-environment happy-dom
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { AUTO_ASSIGN_NOTICES } from '@/services/autoAssign'
import { buildCfdiXml, FICTIONAL_UUID } from '@/test/fixtures/cfdi'
import { useAutoAssignStore } from './autoAssign'
import { useCfdiStore } from './cfdi'
import { useNoticesStore } from './notices'
import { useSessionStore } from './session'
import { useWorkspaceStore } from './workspace'

function makePdf(name: string, lastModified = 1000): File {
  return new File([new Uint8Array(8)], name, {
    type: 'application/pdf',
    lastModified,
  })
}

function makeXml(
  name = 'cfdi.xml',
  content = buildCfdiXml(),
  lastModified = 2000,
): File {
  return new File([content], name, { type: 'text/xml', lastModified })
}

function addFiles(
  workspace: ReturnType<typeof useWorkspaceStore>,
  auto: ReturnType<typeof useAutoAssignStore>,
  files: File[],
) {
  const result = workspace.addFiles(files)
  auto.handleAddedFiles(result.added)
  return result.added
}

function setup(clientId = 'pipas-ledesma') {
  const session = useSessionStore()
  const workspace = useWorkspaceStore()
  const cfdi = useCfdiStore()
  const notices = useNoticesStore()
  const auto = useAutoAssignStore()

  session.selectClient(clientId)

  return { session, workspace, cfdi, notices, auto }
}

beforeEach(() => {
  setActivePinia(createPinia())
})

describe('useAutoAssignStore', () => {
  it('asigna la factura cuando el PDF llegó antes que el XML', async () => {
    const { workspace, cfdi, notices, auto } = setup()
    const pdf = addFiles(workspace, auto, [
      makePdf(`${FICTIONAL_UUID}.pdf`),
    ])[0]!

    expect(pdf.slotKey).toBeNull()

    const xml = addFiles(workspace, auto, [makeXml()])[0]!

    await vi.waitFor(() => expect(cfdi.data?.uuid).toBe(FICTIONAL_UUID))
    await vi.waitFor(() =>
      expect(
        workspace.files.find((file) => file.id === pdf.id)?.slotKey,
      ).toBe('factura'),
    )

    expect(workspace.files.find((file) => file.id === xml.id)?.slotKey).toBe(
      'xml',
    )
    expect(notices.notice).toBe(AUTO_ASSIGN_NOTICES.xmlAndInvoice)
  })

  it('avisa que no encontró la factura cuando el XML llegó antes', async () => {
    const { workspace, cfdi, notices, auto } = setup()
    const xml = addFiles(workspace, auto, [makeXml()])[0]!

    await vi.waitFor(() => expect(cfdi.data?.uuid).toBe(FICTIONAL_UUID))
    await vi.waitFor(() =>
      expect(notices.notice).toBe(AUTO_ASSIGN_NOTICES.xmlOnly),
    )

    expect(
      workspace.files.find((file) => file.id === xml.id)?.slotKey,
    ).toBe('xml')

    const pdf = addFiles(workspace, auto, [
      makePdf(`${FICTIONAL_UUID}.pdf`),
    ])[0]!

    expect(
      workspace.files.find((file) => file.id === pdf.id)?.slotKey,
    ).toBe('factura')
    expect(notices.notice).toBe(AUTO_ASSIGN_NOTICES.invoice)
  })

  it('asigna XML y factura cuando llegan en el mismo lote', async () => {
    const { workspace, cfdi, notices, auto } = setup()
    const [pdf, xml] = addFiles(workspace, auto, [
      makePdf(`${FICTIONAL_UUID}.pdf`),
      makeXml(),
    ])

    await vi.waitFor(() => expect(cfdi.data?.uuid).toBe(FICTIONAL_UUID))
    await vi.waitFor(() =>
      expect(notices.notice).toBe(AUTO_ASSIGN_NOTICES.xmlAndInvoice),
    )

    expect(
      workspace.files.find((file) => file.id === xml?.id)?.slotKey,
    ).toBe('xml')
    expect(
      workspace.files.find((file) => file.id === pdf?.id)?.slotKey,
    ).toBe('factura')
  })

  it('no vuelve a asignar un archivo que el usuario desasignó', async () => {
    const { workspace, cfdi, auto } = setup()
    const [pdf, xml] = addFiles(workspace, auto, [
      makePdf(`${FICTIONAL_UUID}.pdf`),
      makeXml(),
    ])
    await vi.waitFor(() => expect(cfdi.data?.uuid).toBe(FICTIONAL_UUID))
    await vi.waitFor(() =>
      expect(
        workspace.files.find((file) => file.id === pdf?.id)?.slotKey,
      ).toBe('factura'),
    )

    workspace.unassignFile(xml!.id)
    workspace.unassignFile(pdf!.id)

    const xmlAfter = workspace.files.find((file) => file.id === xml!.id)
    const pdfAfter = workspace.files.find((file) => file.id === pdf!.id)
    expect(xmlAfter).toMatchObject({
      slotKey: null,
      autoAssignOptOut: true,
      autoAssigned: false,
    })
    expect(pdfAfter).toMatchObject({
      slotKey: null,
      autoAssignOptOut: true,
      autoAssigned: false,
    })

    addFiles(workspace, auto, [makePdf('otro.pdf', 3000)])

    expect(
      workspace.files.find((file) => file.id === xml!.id)?.slotKey,
    ).toBeNull()
    expect(
      workspace.files.find((file) => file.id === pdf!.id)?.slotKey,
    ).toBeNull()
  })

  it('quitar el XML limpia el CFDI sin desasignar la factura', async () => {
    const { workspace, cfdi, auto } = setup()
    const [pdf, xml] = addFiles(workspace, auto, [
      makePdf(`${FICTIONAL_UUID}.pdf`),
      makeXml(),
    ])
    await vi.waitFor(() => expect(cfdi.data?.uuid).toBe(FICTIONAL_UUID))

    workspace.removeFile(xml!.id)

    await vi.waitFor(() => expect(cfdi.hasSourceFile).toBe(false))
    expect(cfdi.data).toBeNull()
    expect(
      workspace.files.find((file) => file.id === pdf!.id)?.slotKey,
    ).toBe('factura')
  })

  it('avisa cuando llega un segundo XML', async () => {
    const { workspace, notices, auto } = setup()
    addFiles(workspace, auto, [makeXml('cfdi-1.xml')])
    addFiles(workspace, auto, [makeXml('cfdi-2.xml', buildCfdiXml(), 3000)])

    expect(notices.notice).toBe(AUTO_ASSIGN_NOTICES.secondXml)
    expect(
      workspace.files.filter((file) => file.slotKey === 'xml'),
    ).toHaveLength(1)
    expect(
      workspace.files.filter(
        (file) => file.kind === 'xml' && file.slotKey === null,
      ),
    ).toHaveLength(1)
  })

  it('es idempotente y no repite asignaciones ni avisos', async () => {
    const { workspace, cfdi, auto } = setup()
    addFiles(workspace, auto, [
      makePdf(`${FICTIONAL_UUID}.pdf`),
      makeXml(),
    ])
    await vi.waitFor(() => expect(cfdi.data?.uuid).toBe(FICTIONAL_UUID))

    const snapshot = workspace.files.map((file) => ({
      id: file.id,
      slotKey: file.slotKey,
      autoAssigned: file.autoAssigned,
      autoAssignOptOut: file.autoAssignOptOut,
    }))

    auto.handleAddedFiles([])
    auto.handleAddedFiles(workspace.files)
    await vi.waitFor(() =>
      expect(
        workspace.files.map((file) => ({
          id: file.id,
          slotKey: file.slotKey,
          autoAssigned: file.autoAssigned,
          autoAssignOptOut: file.autoAssignOptOut,
        })),
      ).toEqual(snapshot),
    )
  })

  it('cambiar de cliente o reiniciar limpia las marcas de auto-asignación', async () => {
    const { session, workspace, cfdi, auto } = setup()
    addFiles(workspace, auto, [
      makePdf(`${FICTIONAL_UUID}.pdf`),
      makeXml(),
    ])
    await vi.waitFor(() => expect(cfdi.data?.uuid).toBe(FICTIONAL_UUID))

    session.resetDelivery()
    expect(workspace.files).toEqual([])

    const [pdf, xml] = addFiles(workspace, auto, [
      makePdf(`${FICTIONAL_UUID}.pdf`, 4000),
      makeXml('cfdi-nuevo.xml', buildCfdiXml(), 5000),
    ])
    await vi.waitFor(() => expect(cfdi.data?.uuid).toBe(FICTIONAL_UUID))

    const xmlNow = workspace.files.find((file) => file.id === xml?.id)
    const pdfNow = workspace.files.find((file) => file.id === pdf?.id)
    expect(xmlNow?.slotKey).toBe('xml')
    expect(pdfNow?.slotKey).toBe('factura')
    expect(xmlNow?.autoAssigned).toBe(true)
    expect(pdfNow?.autoAssigned).toBe(true)
    expect(xmlNow?.autoAssignOptOut).toBe(false)
    expect(pdfNow?.autoAssignOptOut).toBe(false)

    session.selectClient('ossa')
    expect(workspace.files).toEqual([])
  })
})
