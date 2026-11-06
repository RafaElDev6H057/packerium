// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'

import { parseCfdi } from './cfdi'
import {
  FICTIONAL_RFC_EMISOR,
  FICTIONAL_RFC_RECEPTOR,
  FICTIONAL_UUID,
  FICTIONAL_UUID_SUFFIX,
  buildCfdiXml,
} from '@/test/fixtures/cfdi'

describe('parseCfdi', () => {
  it('extrae UUID, sufijo y RFC de un CFDI 4.0', () => {
    const result = parseCfdi(buildCfdiXml({ version: '4.0' }))

    expect(result.ok).toBe(true)
    if (!result.ok) return

    expect(result.data).toEqual({
      uuid: FICTIONAL_UUID,
      uuidSuffix: FICTIONAL_UUID_SUFFIX,
      rfcEmisor: FICTIONAL_RFC_EMISOR,
      rfcReceptor: FICTIONAL_RFC_RECEPTOR,
    })
    expect(result.warnings).toEqual([])
  })

  it('extrae los mismos datos de un CFDI 3.3', () => {
    const result = parseCfdi(buildCfdiXml({ version: '3.3' }))

    expect(result.ok).toBe(true)
    if (!result.ok) return

    expect(result.data.uuid).toBe(FICTIONAL_UUID)
    expect(result.data.uuidSuffix).toBe(FICTIONAL_UUID_SUFFIX)
    expect(result.data.rfcEmisor).toBe(FICTIONAL_RFC_EMISOR)
    expect(result.data.rfcReceptor).toBe(FICTIONAL_RFC_RECEPTOR)
  })

  it('resuelve nodos por namespace aunque los prefijos cambien', () => {
    const result = parseCfdi(
      buildCfdiXml({ comprobantePrefix: 'x', timbrePrefix: 'y' }),
    )

    expect(result.ok).toBe(true)
    if (!result.ok) return

    expect(result.data).toMatchObject({
      uuid: FICTIONAL_UUID,
      uuidSuffix: FICTIONAL_UUID_SUFFIX,
      rfcEmisor: FICTIONAL_RFC_EMISOR,
      rfcReceptor: FICTIONAL_RFC_RECEPTOR,
    })
  })

  it('tolera el BOM y los espacios sobrantes', () => {
    const result = parseCfdi(`\uFEFF\n  ${buildCfdiXml()}\n  `)

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.data.uuid).toBe(FICTIONAL_UUID)
  })

  it('conserva mayúsculas y minúsculas tal como vienen', () => {
    const result = parseCfdi(
      buildCfdiXml({
        uuid: 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',
        emisorRfc: 'aaa010101aaa',
      }),
    )

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.data.uuid).toBe('aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee')
    expect(result.data.uuidSuffix).toBe('eeeeeeeeeeee')
    expect(result.data.rfcEmisor).toBe('aaa010101aaa')
  })

  it('rechaza un XML vacío', () => {
    const result = parseCfdi('   \n  ')

    expect(result).toEqual({
      ok: false,
      error: 'El archivo XML está vacío.',
    })
  })

  it('rechaza un XML mal formado sin lanzar excepciones', () => {
    const result = parseCfdi('<Comprobante><Emisor Rfc="AAA010101AAA">')

    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.error).toContain('mal formado')
  })

  it('rechaza un XML sin Comprobante', () => {
    const result = parseCfdi('<?xml version="1.0"?><Otro>hola</Otro>')

    expect(result).toEqual({
      ok: false,
      error: 'El XML no contiene un Comprobante (CFDI).',
    })
  })

  it('rechaza un XML sin Timbre Fiscal Digital', () => {
    const result = parseCfdi(buildCfdiXml({ includeComplemento: false }))

    expect(result).toEqual({
      ok: false,
      error:
        'El XML no contiene un Timbre Fiscal Digital dentro de Complemento.',
    })
  })

  it('rechaza un timbre con UUID vacío', () => {
    const result = parseCfdi(buildCfdiXml({ timbres: [''] }))

    expect(result).toEqual({
      ok: false,
      error: 'El Timbre Fiscal Digital no tiene UUID.',
    })
  })

  it('usa el UUID completo y advierte cuando no tiene guiones', () => {
    const result = parseCfdi(buildCfdiXml({ uuid: 'ABCDEF123456' }))

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.data.uuidSuffix).toBe('ABCDEF123456')
    expect(result.warnings).toEqual([
      'El UUID no tiene un sufijo después del último guion; se usó el UUID completo como sufijo.',
    ])
  })

  it('devuelve ok con RFC nulo y advertencia si falta el Emisor', () => {
    const result = parseCfdi(buildCfdiXml({ includeEmisor: false }))

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.data.rfcEmisor).toBeNull()
    expect(result.data.rfcReceptor).toBe(FICTIONAL_RFC_RECEPTOR)
    expect(result.warnings).toHaveLength(1)
    expect(result.warnings[0]).toContain('Emisor')
  })

  it('devuelve ok con RFC nulo y advertencia si falta el atributo Rfc', () => {
    const result = parseCfdi(buildCfdiXml({ receptorRfc: null }))

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.data.rfcReceptor).toBeNull()
    expect(result.data.rfcEmisor).toBe(FICTIONAL_RFC_EMISOR)
    expect(result.warnings).toHaveLength(1)
    expect(result.warnings[0]).toContain('Receptor')
  })

  it('toma el primer timbre y advierte si hay varios', () => {
    const secondUuid = '11111111-2222-3333-4444-555555555555'
    const result = parseCfdi(
      buildCfdiXml({ timbres: [FICTIONAL_UUID, secondUuid] }),
    )

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.data.uuid).toBe(FICTIONAL_UUID)
    expect(result.data.uuidSuffix).toBe(FICTIONAL_UUID_SUFFIX)
    expect(result.warnings).toEqual([
      'El XML contiene 2 timbres fiscales; se usó el primero.',
    ])
  })
})
