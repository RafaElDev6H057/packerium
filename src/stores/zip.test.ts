// @vitest-environment happy-dom
import { unzipSync } from 'fflate'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { buildCfdiXml, FICTIONAL_UUID_SUFFIX } from '@/test/fixtures/cfdi'

import { useCfdiStore } from './cfdi'
import { useEmailStore } from './email'
import { usePairingStore } from './pairing'
import { useSessionStore } from './session'
import { useWorkspaceStore } from './workspace'
import { useZipStore } from './zip'

function makeFile(
  name: string,
  content = 'contenido',
  options: { type?: string; lastModified?: number } = {},
): File {
  const { type = 'application/pdf', lastModified = 1_700_000_000_000 } =
    options
  return new File([content], name, { type, lastModified })
}

async function zipEntryNames(file: File): Promise<string[]> {
  const bytes = new Uint8Array(await file.arrayBuffer())
  return Object.keys(unzipSync(bytes)).sort()
}

beforeEach(() => {
  setActivePinia(createPinia())
})

describe('useZipStore', () => {
  it('inicia sin ZIP y con el plan vacío', () => {
    const zip = useZipStore()

    expect(zip.status).toBe('idle')
    expect(zip.isReady).toBe(false)
    expect(zip.hasZip).toBe(false)
    expect(zip.zipFile).toBeNull()
    expect(zip.error).toBeNull()
    expect(zip.plan.entries).toEqual([])
  })

  it('genera el ZIP, guarda la firma y queda listo', async () => {
    const session = useSessionStore()
    const workspace = useWorkspaceStore()
    const zip = useZipStore()
    session.selectClient('pipas-ledesma')

    workspace.addFiles([
      makeFile('factura.pdf'),
      makeFile('oc.pdf'),
    ])

    const ok = await zip.generate()

    expect(ok).toBe(true)
    expect(zip.status).toBe('ready')
    expect(zip.isReady).toBe(true)
    expect(zip.zipFile?.name).toBe('paquete.zip')
    expect(zip.zipFile?.type).toBe('application/zip')
    expect(zip.signature).toBe(zip.currentSignature)
    expect(await zipEntryNames(zip.zipFile!)).toEqual([
      'factura.pdf',
      'oc.pdf',
    ])
  })

  it('usa el sufijo del XML en el nombre del ZIP', async () => {
    const session = useSessionStore()
    const workspace = useWorkspaceStore()
    const cfdi = useCfdiStore()
    const zip = useZipStore()
    session.selectClient('pipas-ledesma')

    const xml = workspace.addFiles([
      makeFile('factura.xml', buildCfdiXml(), { type: 'text/xml' }),
    ]).added[0]!
    workspace.assignFile(xml.id, 'xml')
    await vi.waitFor(() => expect(cfdi.data).not.toBeNull())

    await zip.generate()

    expect(zip.zipFile?.name).toBe(`${FICTIONAL_UUID_SUFFIX}.zip`)
  })

  it('queda desactualizado al renombrar, incluir/excluir, agregar o quitar', async () => {
    const session = useSessionStore()
    const workspace = useWorkspaceStore()
    const zip = useZipStore()
    session.selectClient('pipas-ledesma')

    const first = workspace.addFiles([makeFile('factura.pdf')]).added[0]!
    await zip.generate()
    expect(zip.status).toBe('ready')

    workspace.renameFile(first.id, 'FACTURA')
    expect(zip.status).toBe('stale')
    expect(zip.isReady).toBe(false)

    await zip.generate()
    workspace.setFileIncluded(first.id, false)
    expect(zip.status).toBe('stale')

    workspace.setFileIncluded(first.id, true)
    expect(zip.status).toBe('ready')

    workspace.addFiles([makeFile('oc.pdf')])
    expect(zip.status).toBe('stale')

    await zip.generate()
    workspace.removeFile(first.id)
    expect(zip.status).toBe('stale')
  })

  it('vuelve a quedar listo si se regenera después de un cambio', async () => {
    const session = useSessionStore()
    const workspace = useWorkspaceStore()
    const zip = useZipStore()
    session.selectClient('pipas-ledesma')

    const file = workspace.addFiles([makeFile('factura.pdf')]).added[0]!
    await zip.generate()
    workspace.renameFile(file.id, 'FACTURA')
    expect(zip.status).toBe('stale')

    const ok = await zip.generate()
    expect(ok).toBe(true)
    expect(zip.status).toBe('ready')
    expect(zip.signature).toBe(zip.currentSignature)
  })

  it('incluye solo el PDF cuando la imagen se convirtió', async () => {
    const session = useSessionStore()
    const workspace = useWorkspaceStore()
    const zip = useZipStore()
    session.selectClient('pipas-ledesma')

    const image = workspace.addFiles([
      makeFile('remision.jpg', 'imagen', { type: 'image/jpeg' }),
    ]).added[0]!
    workspace.assignFile(image.id, 'remision')
    await workspace.convertImageToPdf(
      image.id,
      async () =>
        new Blob([new Uint8Array([1, 2, 3])], { type: 'application/pdf' }),
    )

    await zip.generate()

    const names = await zipEntryNames(zip.zipFile!)
    expect(names).toEqual(['remision.pdf'])
    expect(names.some((name) => name.endsWith('.jpg'))).toBe(false)
  })

  it('mantiene «Deshacer conversión» disponible tras generar y marca stale', async () => {
    const session = useSessionStore()
    const workspace = useWorkspaceStore()
    const zip = useZipStore()
    session.selectClient('pipas-ledesma')

    const image = workspace.addFiles([
      makeFile('remision.jpg', 'imagen', { type: 'image/jpeg' }),
    ]).added[0]!
    await workspace.convertImageToPdf(
      image.id,
      async () =>
        new Blob([new Uint8Array([1, 2, 3])], { type: 'application/pdf' }),
    )
    await zip.generate()
    expect(zip.status).toBe('ready')

    expect(workspace.undoConversion(image.id)).toBe(true)
    expect(workspace.files[0]?.kind).toBe('image')
    expect(zip.status).toBe('stale')
  })

  it('deja error en español si un archivo no se puede leer', async () => {
    const session = useSessionStore()
    const workspace = useWorkspaceStore()
    const zip = useZipStore()
    session.selectClient('pipas-ledesma')

    const file = workspace.addFiles([makeFile('roto.pdf')]).added[0]!
    Object.defineProperty(file.file, 'arrayBuffer', {
      value: () => Promise.reject(new Error('boom')),
    })

    const ok = await zip.generate()

    expect(ok).toBe(false)
    expect(zip.status).toBe('error')
    expect(zip.error).toContain('«roto.pdf»')
    expect(zip.zipFile).toBeNull()
  })

  it('usa nombres automáticos y queda stale al cambiar el emparejamiento o la OC', async () => {
    const session = useSessionStore()
    const workspace = useWorkspaceStore()
    const pairing = usePairingStore()
    const zip = useZipStore()
    session.selectClient('ossa')

    const oc = workspace.addFiles([makeFile('OC-123.pdf')]).added[0]!
    const rem = workspace.addFiles([makeFile('remision.pdf')]).added[0]!
    workspace.assignFile(oc.id, 'oc')
    workspace.assignFile(rem.id, 'remision')

    await zip.generate()
    expect(zip.status).toBe('ready')
    expect(
      zip.plan.entries.find((entry) => entry.fileId === rem.id)?.name,
    ).toBe('remision.pdf')

    pairing.setPairing(rem.id, oc.id)
    expect(zip.status).toBe('stale')
    expect(
      zip.plan.entries.find((entry) => entry.fileId === rem.id)?.name,
    ).toBe('Remision OC-123.pdf')

    await zip.generate()
    expect(zip.status).toBe('ready')
    expect(await zipEntryNames(zip.zipFile!)).toContain('Remision OC-123.pdf')

    workspace.renameFile(oc.id, 'OC-999')
    expect(zip.status).toBe('stale')

    await zip.generate()
    expect(await zipEntryNames(zip.zipFile!)).toContain('Remision OC-999.pdf')
  })

  it('incluye solo el PDF de una remisión convertida y emparejada', async () => {
    const session = useSessionStore()
    const workspace = useWorkspaceStore()
    const pairing = usePairingStore()
    const zip = useZipStore()
    session.selectClient('ossa')

    const oc = workspace.addFiles([makeFile('OC-123.pdf')]).added[0]!
    const image = workspace.addFiles([
      makeFile('remision.jpg', 'imagen', { type: 'image/jpeg' }),
    ]).added[0]!
    workspace.assignFile(oc.id, 'oc')
    workspace.assignFile(image.id, 'remision')
    pairing.setPairing(image.id, oc.id)

    await workspace.convertImageToPdf(
      image.id,
      async () =>
        new Blob([new Uint8Array([1, 2, 3])], { type: 'application/pdf' }),
    )

    await zip.generate()

    const names = await zipEntryNames(zip.zipFile!)
    expect(names).toContain('Remision OC-123.pdf')
    expect(names.some((name) => name.endsWith('.jpg'))).toBe(false)
  })

  it('libera el ZIP al cambiar de cliente', async () => {
    const session = useSessionStore()
    const workspace = useWorkspaceStore()
    const zip = useZipStore()
    session.selectClient('pipas-ledesma')
    workspace.addFiles([makeFile('factura.pdf')])
    await zip.generate()
    expect(zip.hasZip).toBe(true)

    session.selectClient('ossa')

    expect(zip.status).toBe('idle')
    expect(zip.zipFile).toBeNull()
    expect(zip.signature).toBeNull()
  })

  it('«Empezar de nuevo» conserva el cliente y limpia archivos, CFDI, correo y ZIP', async () => {
    const session = useSessionStore()
    const workspace = useWorkspaceStore()
    const cfdi = useCfdiStore()
    const email = useEmailStore()
    const zip = useZipStore()
    session.selectClient('pipas-ledesma')

    const xml = workspace.addFiles([
      makeFile('factura.xml', buildCfdiXml(), { type: 'text/xml' }),
    ]).added[0]!
    workspace.assignFile(xml.id, 'xml')
    await vi.waitFor(() => expect(cfdi.data).not.toBeNull())
    email.addRecipients('to', 'extra@ejemplo.com')
    email.setSubject('Asunto manual')
    await zip.generate()
    expect(zip.hasZip).toBe(true)

    session.resetDelivery()
    cfdi.reset()
    email.resetFromClient()
    zip.reset()

    expect(session.currentClientId).toBe('pipas-ledesma')
    expect(workspace.files).toEqual([])
    expect(cfdi.data).toBeNull()
    expect(email.subjectEdited).toBe(false)
    expect(email.subject).toBe(session.currentClient?.subjectTemplate)
    expect(zip.status).toBe('idle')
    expect(zip.zipFile).toBeNull()
  })
})
