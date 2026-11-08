import { describe, expect, it } from 'vitest'

import type { ResolvedClient } from '@/types/client'
import type { CfdiData } from '@/types/cfdi'
import type { SatHelperConfig } from '@/types/satHelper'

import { EMPTY_CFDI_MESSAGE, buildSatHelperState } from './satHelper'

/**
 * Pruebas de la ayuda del SAT con datos ficticios.
 *
 * Los RFC, el UUID y el nombre del cliente son inventados; no hay documentos
 * fiscales reales en el repositorio.
 */

const SAT_URL = 'https://verificacfdi.facturaelectronica.sat.gob.mx/'
const VERIFICATION_LABEL =
  'Consulta de verificación de comprobantes fiscales (SAT)'

const CFDI: CfdiData = {
  uuid: 'AAAAAAAA-BBBB-CCCC-DDDD-EEEEEEEEEEEE',
  uuidSuffix: 'EEEEEEEEEEEE',
  rfcEmisor: 'AAA010101AAA',
  rfcReceptor: 'BBB020202BBB',
}

function makeClient(overrides: Partial<ResolvedClient> = {}): ResolvedClient {
  return {
    id: 'cliente-ficticio',
    name: 'Cliente Ficticio',
    to: [],
    cc: ['cc@ejemplo.com'],
    subjectTemplate: 'BARLET - {uuidSuffix}',
    body: '',
    zipNameTemplate: '{uuidSuffix}',
    showSatHelper: true,
    documents: [
      {
        key: 'xml',
        label: 'XML de la factura',
        kind: 'xml',
        required: true,
        multiple: false,
        isCfdiSource: true,
      },
      {
        key: 'verificacion',
        label: VERIFICATION_LABEL,
        kind: 'other',
        required: true,
        multiple: false,
        isCfdiSource: false,
      },
    ],
    ...overrides,
  }
}

function makeConfig(satVerifyUrl = SAT_URL): SatHelperConfig {
  return { satVerifyUrl }
}

describe('buildSatHelperState — visibilidad', () => {
  it('solo es visible cuando el perfil activa showSatHelper', () => {
    expect(
      buildSatHelperState(makeClient(), makeConfig(), CFDI).visible,
    ).toBe(true)
    expect(
      buildSatHelperState(
        makeClient({ showSatHelper: false }),
        makeConfig(),
        CFDI,
      ).visible,
    ).toBe(false)
  })

  it('no es visible sin cliente seleccionado', () => {
    expect(buildSatHelperState(null, makeConfig(), CFDI).visible).toBe(false)
  })
})

describe('buildSatHelperState — URL del portal', () => {
  it('acepta una URL https válida y la devuelve tal cual', () => {
    const state = buildSatHelperState(makeClient(), makeConfig(), CFDI)

    expect(state.url).toBe(SAT_URL)
    expect(state.urlError).toBeNull()
  })

  it('rechaza una URL que no usa https', () => {
    const state = buildSatHelperState(
      makeClient(),
      makeConfig('http://verificacfdi.facturaelectronica.sat.gob.mx/'),
      CFDI,
    )

    expect(state.url).toBeNull()
    expect(state.urlError).toContain('https')
  })

  it('rechaza un texto que no es una URL', () => {
    const state = buildSatHelperState(
      makeClient(),
      makeConfig('esto no es una url'),
      CFDI,
    )

    expect(state.url).toBeNull()
    expect(state.urlError).toContain('no es válida')
  })

  it('rechaza una URL vacía o una configuración ausente', () => {
    const empty = buildSatHelperState(makeClient(), makeConfig(''), CFDI)
    const missing = buildSatHelperState(makeClient(), null, CFDI)

    expect(empty.url).toBeNull()
    expect(empty.urlError).toContain('URL')
    expect(missing.url).toBeNull()
    expect(missing.urlError).toContain('URL')
  })
})

describe('buildSatHelperState — datos copiables', () => {
  it('expone folio fiscal, RFC emisor y RFC receptor de un XML completo', () => {
    const state = buildSatHelperState(makeClient(), makeConfig(), CFDI)

    expect(state.hasCfdi).toBe(true)
    expect(state.emptyMessage).toBeNull()
    expect(state.fields).toEqual([
      {
        key: 'uuid',
        label: 'Folio fiscal (UUID)',
        copyLabel: 'Copiar folio fiscal',
        value: CFDI.uuid,
      },
      {
        key: 'rfcEmisor',
        label: 'RFC Emisor',
        copyLabel: 'Copiar RFC Emisor',
        value: CFDI.rfcEmisor,
      },
      {
        key: 'rfcReceptor',
        label: 'RFC Receptor',
        copyLabel: 'Copiar RFC Receptor',
        value: CFDI.rfcReceptor,
      },
    ])
  })

  it('deja en null un RFC ausente sin perder los demás datos', () => {
    const state = buildSatHelperState(makeClient(), makeConfig(), {
      ...CFDI,
      rfcEmisor: null,
    })

    expect(state.fields.find((field) => field.key === 'uuid')?.value).toBe(
      CFDI.uuid,
    )
    expect(
      state.fields.find((field) => field.key === 'rfcEmisor')?.value,
    ).toBeNull()
    expect(
      state.fields.find((field) => field.key === 'rfcReceptor')?.value,
    ).toBe(CFDI.rfcReceptor)
  })

  it('sin XML devuelve campos vacíos y el aviso para cargarlo', () => {
    const state = buildSatHelperState(makeClient(), makeConfig(), null)

    expect(state.hasCfdi).toBe(false)
    expect(state.emptyMessage).toBe(EMPTY_CFDI_MESSAGE)
    expect(state.fields.every((field) => field.value === null)).toBe(true)
  })
})

describe('buildSatHelperState — guía', () => {
  it('incluye cuatro pasos y menciona el documento de verificación del perfil', () => {
    const state = buildSatHelperState(makeClient(), makeConfig(), CFDI)

    expect(state.steps).toHaveLength(4)
    expect(state.steps[0]).toContain('Consulta por archivo XML')
    expect(state.steps[2]).toContain('Guardar como PDF')
    expect(state.steps[3]).toContain(VERIFICATION_LABEL)
  })

  it('usa un texto genérico si el perfil no tiene un documento de verificación', () => {
    const state = buildSatHelperState(
      makeClient({
        documents: [
          {
            key: 'xml',
            label: 'XML de la factura',
            kind: 'xml',
            required: true,
            multiple: false,
            isCfdiSource: true,
          },
        ],
      }),
      makeConfig(),
      CFDI,
    )

    expect(state.steps[3]).toContain('documento de verificación')
  })
})
