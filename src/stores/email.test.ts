// @vitest-environment happy-dom
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { buildCfdiXml, FICTIONAL_UUID_SUFFIX } from '@/test/fixtures/cfdi'
import type { WorkFile } from '@/types/workspace'

import { useCfdiStore } from './cfdi'
import { useEmailStore } from './email'
import { useSessionStore } from './session'
import { useWorkspaceStore } from './workspace'

const SECOND_UUID = '11111111-2222-3333-4444-FFFFFFFFFFFF'
const SECOND_UUID_SUFFIX = 'FFFFFFFFFFFF'
const EXTRA_TO = 'extra@ejemplo.com'
const EXTRA_CC = 'copia@ejemplo.com'

function makeXmlFile(name: string, content: string, lastModified = 1000): File {
  return new File([content], name, {
    type: 'text/xml',
    lastModified,
  })
}

function addXml(
  workspace: ReturnType<typeof useWorkspaceStore>,
  name: string,
  content: string,
): WorkFile {
  const result = workspace.addFiles([makeXmlFile(name, content)])
  const file = result.added[0]
  if (!file) {
    throw new Error('El XML de prueba no se agregó')
  }
  return file
}

beforeEach(() => {
  setActivePinia(createPinia())
})

describe('useEmailStore', () => {
  it('inicia vacío y sin persistencia', () => {
    const email = useEmailStore()

    expect(email.to).toEqual([])
    expect(email.cc).toEqual([])
    expect(email.subject).toBe('')
    expect(email.automaticSubject).toBe('')
    expect(email.subjectEdited).toBe(false)
    expect(email.toEdited).toBe(false)
    expect(email.ccEdited).toBe(false)
    expect(email.mailto.url).toBe('mailto:')
  })

  it('carga Para, CC y la plantilla del asunto al elegir cliente', () => {
    const session = useSessionStore()
    const email = useEmailStore()

    session.selectClient('pipas-ledesma')

    const client = session.currentClient
    expect(client).not.toBeNull()
    expect(email.to).toEqual(client?.to)
    expect(email.cc).toEqual(client?.cc)
    expect(email.subject).toBe(client?.subjectTemplate)
    expect(email.subjectUnresolved).toEqual(['uuidSuffix'])
    expect(email.subjectEdited).toBe(false)
  })

  it('renderiza el asunto automático cuando llega el XML', async () => {
    const session = useSessionStore()
    const workspace = useWorkspaceStore()
    const cfdi = useCfdiStore()
    const email = useEmailStore()
    session.selectClient('pipas-ledesma')

    const first = addXml(workspace, 'factura-1.xml', buildCfdiXml())
    workspace.assignFile(first.id, 'xml')
    await vi.waitFor(() => expect(cfdi.data).not.toBeNull())

    expect(email.subject).toBe(`BARLET - ${FICTIONAL_UUID_SUFFIX}`)
    expect(email.subjectUnresolved).toEqual([])

    workspace.removeFile(first.id)
    await vi.waitFor(() => expect(cfdi.data).toBeNull())
    expect(email.subject).toBe('BARLET - {uuidSuffix}')

    const second = addXml(
      workspace,
      'factura-2.xml',
      buildCfdiXml({ uuid: SECOND_UUID }),
    )
    workspace.assignFile(second.id, 'xml')
    await vi.waitFor(() => expect(cfdi.data?.uuid).toBe(SECOND_UUID))

    expect(email.subject).toBe(`BARLET - ${SECOND_UUID_SUFFIX}`)
  })

  it('no sobrescribe un asunto editado aunque cambie el XML', async () => {
    const session = useSessionStore()
    const workspace = useWorkspaceStore()
    const cfdi = useCfdiStore()
    const email = useEmailStore()
    session.selectClient('pipas-ledesma')

    const first = addXml(workspace, 'factura-1.xml', buildCfdiXml())
    workspace.assignFile(first.id, 'xml')
    await vi.waitFor(() => expect(cfdi.data).not.toBeNull())

    email.setSubject('BARLET - ASUNTO MANUAL')
    expect(email.subjectEdited).toBe(true)
    expect(email.subject).toBe('BARLET - ASUNTO MANUAL')

    workspace.removeFile(first.id)
    await vi.waitFor(() => expect(cfdi.data).toBeNull())

    const second = addXml(
      workspace,
      'factura-2.xml',
      buildCfdiXml({ uuid: SECOND_UUID }),
    )
    workspace.assignFile(second.id, 'xml')
    await vi.waitFor(() => expect(cfdi.data?.uuid).toBe(SECOND_UUID))

    expect(email.subject).toBe('BARLET - ASUNTO MANUAL')
    expect(email.automaticSubject).toBe(`BARLET - ${SECOND_UUID_SUFFIX}`)

    email.restoreAutomaticSubject()

    expect(email.subjectEdited).toBe(false)
    expect(email.subject).toBe(`BARLET - ${SECOND_UUID_SUFFIX}`)
  })

  it('agrega destinatarios válidos y reporta inválidos y duplicados', () => {
    const session = useSessionStore()
    const email = useEmailStore()
    session.selectClient('pipas-ledesma')

    const profileTo = [...email.to]
    const result = email.addRecipients(
      'to',
      `${EXTRA_TO}, no-es-correo, ${EXTRA_TO.toUpperCase()}`,
    )

    expect(result.added).toEqual([EXTRA_TO])
    expect(result.invalid).toEqual(['no-es-correo'])
    expect(result.duplicates).toEqual([EXTRA_TO.toUpperCase()])
    expect(email.to).toEqual([...profileTo, EXTRA_TO])
    expect(email.toEdited).toBe(true)

    const repeated = email.addRecipients(
      'to',
      profileTo[0]?.toUpperCase() ?? '',
    )
    expect(repeated.added).toEqual([])
    expect(repeated.duplicates).toHaveLength(1)
    expect(email.to).toHaveLength(profileTo.length + 1)
  })

  it('quita destinatarios y restaura los del perfil', () => {
    const session = useSessionStore()
    const email = useEmailStore()
    session.selectClient('pipas-ledesma')

    const profileTo = [...email.to]
    const profileCc = [...email.cc]

    email.addRecipients('to', EXTRA_TO)
    email.addRecipients('cc', EXTRA_CC)
    expect(email.toEdited).toBe(true)
    expect(email.ccEdited).toBe(true)

    email.removeRecipient('to', EXTRA_TO.toUpperCase())
    expect(email.to).toEqual(profileTo)

    email.restoreProfileRecipients()

    expect(email.to).toEqual(profileTo)
    expect(email.cc).toEqual(profileCc)
    expect(email.toEdited).toBe(false)
    expect(email.ccEdited).toBe(false)
  })

  it('reinicia correo y banderas al cambiar de cliente', () => {
    const session = useSessionStore()
    const email = useEmailStore()
    session.selectClient('pipas-ledesma')

    email.addRecipients('to', EXTRA_TO)
    email.addRecipients('cc', EXTRA_CC)
    email.setSubject('Asunto manual')

    session.selectClient('ossa')

    expect(email.to).toEqual(session.currentClient?.to ?? [])
    expect(email.cc).toEqual(session.currentClient?.cc ?? [])
    expect(email.subject).toBe(session.currentClient?.subjectTemplate ?? '')
    expect(email.subjectEdited).toBe(false)
    expect(email.toEdited).toBe(false)
    expect(email.ccEdited).toBe(false)
    expect(email.mailto.url).toContain(
      `subject=${encodeURIComponent(session.currentClient?.subjectTemplate ?? '')}`,
    )
  })

  it('conserva las ediciones al asignar, renombrar y convertir archivos', async () => {
    const session = useSessionStore()
    const workspace = useWorkspaceStore()
    const email = useEmailStore()
    session.selectClient('pipas-ledesma')

    email.addRecipients('to', EXTRA_TO)
    email.addRecipients('cc', EXTRA_CC)
    email.setSubject('Asunto manual')
    const toAfterEdits = [...email.to]
    const ccAfterEdits = [...email.cc]

    const files = workspace.addFiles([
      new File([new Uint8Array(10)], 'factura.pdf', {
        type: 'application/pdf',
        lastModified: 1000,
      }),
      new File([new Uint8Array(10)], 'remision.jpg', {
        type: 'image/jpeg',
        lastModified: 2000,
      }),
    ])
    const pdf = files.added[0]!
    const image = files.added[1]!

    workspace.assignFile(pdf.id, 'factura')
    workspace.renameFile(pdf.id, 'FACTURA RENOMBRADA')
    await workspace.convertImageToPdf(
      image.id,
      async () => new Blob([new Uint8Array(5)], { type: 'application/pdf' }),
    )

    expect(email.to).toEqual(toAfterEdits)
    expect(email.cc).toEqual(ccAfterEdits)
    expect(email.subject).toBe('Asunto manual')
    expect(email.subjectEdited).toBe(true)
    expect(email.toEdited).toBe(true)
    expect(email.ccEdited).toBe(true)
  })
})
