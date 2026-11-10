import { describe, expect, it } from 'vitest'

import { createWorkFile } from '@/services/workspace'
import type { DocumentDefinition } from '@/types/client'
import type { WorkFile } from '@/types/workspace'

import {
  AUTO_ASSIGN_NOTICES,
  isPdfWorkFile,
  isXmlWorkFile,
  normalizeMatchName,
  originalMatchName,
  planInvoiceAutoAssign,
  planXmlAutoAssign,
} from './autoAssign'

/** UUID y nombres inventados: no hay datos fiscales reales. */
const FICTIONAL_UUID = 'AAAAAAAA-BBBB-CCCC-DDDD-EEEEEEEEEEEE'

function makeWorkFile(
  id: string,
  name: string,
  options: { type?: string; overrides?: Partial<WorkFile> } = {},
): WorkFile {
  const { type = '', overrides = {} } = options
  const file = new File([new Uint8Array(8)], name, {
    type,
    lastModified: 1_700_000_000_000,
  })
  return {
    ...createWorkFile(file, id, `blob:${id}`),
    ...overrides,
  }
}

function xmlDocument(
  overrides: Partial<DocumentDefinition> = {},
): DocumentDefinition {
  return {
    key: 'xml',
    label: 'XML de la factura',
    kind: 'xml',
    required: true,
    multiple: false,
    isCfdiSource: true,
    ...overrides,
  }
}

function invoiceDocument(
  overrides: Partial<DocumentDefinition> = {},
): DocumentDefinition {
  return {
    key: 'factura',
    label: 'Factura',
    kind: 'pdf',
    required: true,
    multiple: false,
    isCfdiSource: false,
    matchCfdiUuid: true,
    ...overrides,
  }
}

const client = {
  documents: [invoiceDocument(), xmlDocument()],
}

describe('detección y normalización', () => {
  it('detecta XML por extensión sin distinguir mayúsculas', () => {
    expect(isXmlWorkFile(makeWorkFile('1', 'CFDI.XML'))).toBe(true)
    expect(isXmlWorkFile(makeWorkFile('2', 'CFDI.Xml'))).toBe(true)
    expect(isXmlWorkFile(makeWorkFile('3', 'factura.pdf'))).toBe(false)
  })

  it('detecta XML por MIME application/xml o text/xml en mayúsculas', () => {
    expect(
      isXmlWorkFile(makeWorkFile('1', 'cfdi', { type: 'APPLICATION/XML' })),
    ).toBe(true)
    expect(
      isXmlWorkFile(makeWorkFile('2', 'cfdi', { type: 'Text/XML' })),
    ).toBe(true)
  })

  it('detecta PDF por extensión, tipo lógico o MIME', () => {
    expect(
      isPdfWorkFile(makeWorkFile('1', 'FACTURA.PDF')),
    ).toBe(true)
    expect(
      isPdfWorkFile(makeWorkFile('2', 'factura', { type: 'application/pdf' })),
    ).toBe(true)
    expect(isPdfWorkFile(makeWorkFile('3', 'factura.xml'))).toBe(false)
  })

  it('normaliza el UUID y el nombre original quitando espacios y mayúsculas', () => {
    expect(normalizeMatchName('  AAAA-bbbb  ')).toBe('aaaa-bbbb')
    expect(
      originalMatchName(
        makeWorkFile('1', `  ${FICTIONAL_UUID.toLowerCase()}  .PDF`),
      ),
    ).toBe(FICTIONAL_UUID.toLowerCase())
  })
})

describe('planXmlAutoAssign', () => {
  it('asigna el primer XML sin asignar al documento isCfdiSource', () => {
    const xml = makeWorkFile('xml-1', 'CFDI.XML')
    const plan = planXmlAutoAssign([xml], client)

    expect(plan.destination?.key).toBe('xml')
    expect(plan.assignment).toEqual({ fileId: 'xml-1', slotKey: 'xml' })
    expect(plan.extraFileIds).toEqual([])
    expect(plan.warnings).toEqual([])
  })

  it('no asigna un segundo XML y lo deja como extra con aviso', () => {
    const first = makeWorkFile('xml-1', 'cfdi-1.xml')
    const second = makeWorkFile('xml-2', 'cfdi-2.xml')
    const plan = planXmlAutoAssign([first, second], client)

    expect(plan.assignment).toEqual({ fileId: 'xml-1', slotKey: 'xml' })
    expect(plan.extraFileIds).toEqual(['xml-2'])
    expect(plan.warnings).toEqual([AUTO_ASSIGN_NOTICES.secondXml])
  })

  it('no sobrescribe un documento XML ya ocupado', () => {
    const assigned = makeWorkFile('xml-1', 'cfdi-1.xml', {
      overrides: { slotKey: 'xml' },
    })
    const extra = makeWorkFile('xml-2', 'cfdi-2.xml')
    const plan = planXmlAutoAssign([assigned, extra], client)

    expect(plan.assignment).toBeNull()
    expect(plan.extraFileIds).toEqual(['xml-2'])
    expect(plan.warnings).toEqual([AUTO_ASSIGN_NOTICES.secondXml])
  })

  it('respeta el opt-out del archivo', () => {
    const optedOut = makeWorkFile('xml-1', 'cfdi.xml', {
      overrides: { autoAssignOptOut: true },
    })
    const plan = planXmlAutoAssign([optedOut], client)

    expect(plan.assignment).toBeNull()
    expect(plan.extraFileIds).toEqual([])
  })

  it('no asigna XML si el perfil no tiene documento isCfdiSource', () => {
    const plan = planXmlAutoAssign([makeWorkFile('xml-1', 'cfdi.xml')], {
      documents: [invoiceDocument()],
    })

    expect(plan.destination).toBeNull()
    expect(plan.assignment).toBeNull()
  })
})

describe('planInvoiceAutoAssign', () => {
  it('asigna el PDF cuyo nombre original coincide con el UUID', () => {
    const pdf = makeWorkFile('pdf-1', `${FICTIONAL_UUID}.pdf`, {
      type: 'application/pdf',
    })
    const plan = planInvoiceAutoAssign([pdf], client, FICTIONAL_UUID)

    expect(plan.destination?.key).toBe('factura')
    expect(plan.assignment).toEqual({ fileId: 'pdf-1', slotKey: 'factura' })
    expect(plan.matchingFileIds).toEqual(['pdf-1'])
    expect(plan.notFound).toBe(false)
  })

  it('ignora mayúsculas y espacios al comparar el nombre original', () => {
    const pdf = makeWorkFile(
      'pdf-1',
      `  ${FICTIONAL_UUID.toLowerCase()}  .PDF`,
    )
    const plan = planInvoiceAutoAssign(
      [pdf],
      client,
      `  ${FICTIONAL_UUID}  `,
    )

    expect(plan.assignment?.fileId).toBe('pdf-1')
  })

  it('usa originalName, no la base editada', () => {
    const pdf = makeWorkFile('pdf-1', `${FICTIONAL_UUID}.pdf`, {
      overrides: { baseName: 'FACTURA EDITADA', nameOrigin: 'manual' },
    })
    const plan = planInvoiceAutoAssign([pdf], client, FICTIONAL_UUID)

    expect(plan.assignment?.fileId).toBe('pdf-1')
  })

  it('no asigna ni avisa si no hay coincidencia', () => {
    const pdf = makeWorkFile('pdf-1', 'factura.pdf')
    const plan = planInvoiceAutoAssign([pdf], client, FICTIONAL_UUID)

    expect(plan.assignment).toBeNull()
    expect(plan.notFound).toBe(true)
    expect(plan.matchingFileIds).toEqual([])
  })

  it('asigna el primero por orden de carga cuando hay varios', () => {
    const first = makeWorkFile('pdf-1', `${FICTIONAL_UUID}.pdf`)
    const second = makeWorkFile('pdf-2', `${FICTIONAL_UUID}.PDF`)
    const plan = planInvoiceAutoAssign([first, second], client, FICTIONAL_UUID)

    expect(plan.assignment).toEqual({ fileId: 'pdf-1', slotKey: 'factura' })
    expect(plan.matchingFileIds).toEqual(['pdf-1', 'pdf-2'])
    expect(plan.warnings).toEqual([AUTO_ASSIGN_NOTICES.multipleInvoices])
  })

  it('no toca un PDF ya asignado aunque coincida', () => {
    const pdf = makeWorkFile('pdf-1', `${FICTIONAL_UUID}.pdf`, {
      overrides: { slotKey: 'oc' },
    })
    const plan = planInvoiceAutoAssign([pdf], client, FICTIONAL_UUID)

    expect(plan.assignment).toBeNull()
    expect(plan.matchingFileIds).toEqual([])
  })

  it('respeta el opt-out de la factura', () => {
    const pdf = makeWorkFile('pdf-1', `${FICTIONAL_UUID}.pdf`, {
      overrides: { autoAssignOptOut: true },
    })
    const plan = planInvoiceAutoAssign([pdf], client, FICTIONAL_UUID)

    expect(plan.assignment).toBeNull()
    expect(plan.notFound).toBe(true)
  })

  it('no sobrescribe un documento de factura ya ocupado', () => {
    const assigned = makeWorkFile('pdf-1', 'anterior.pdf', {
      overrides: { slotKey: 'factura' },
    })
    const matching = makeWorkFile('pdf-2', `${FICTIONAL_UUID}.pdf`)
    const plan = planInvoiceAutoAssign(
      [assigned, matching],
      client,
      FICTIONAL_UUID,
    )

    expect(plan.assignment).toBeNull()
    expect(plan.destinationOccupied).toBe(true)
    expect(plan.notFound).toBe(false)
  })

  it('no asigna factura si el perfil no declara matchCfdiUuid', () => {
    const pdf = makeWorkFile('pdf-1', `${FICTIONAL_UUID}.pdf`)
    const plan = planInvoiceAutoAssign(
      [pdf],
      { documents: [xmlDocument()] },
      FICTIONAL_UUID,
    )

    expect(plan.destination).toBeNull()
    expect(plan.assignment).toBeNull()
    expect(plan.notFound).toBe(false)
  })

  it('no hace nada sin UUID', () => {
    const pdf = makeWorkFile('pdf-1', `${FICTIONAL_UUID}.pdf`)
    const plan = planInvoiceAutoAssign([pdf], client, null)

    expect(plan.assignment).toBeNull()
    expect(plan.notFound).toBe(false)
  })
})
