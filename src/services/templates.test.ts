import { describe, expect, it } from 'vitest'

import {
  ZIP_FALLBACK_BASE_NAME,
  buildTemplateValues,
  renderTemplate,
  renderZipFileName,
  sanitizeZipBaseName,
  unresolvedTemplateVariables,
} from './templates'
import type { CfdiData } from '@/types/cfdi'

const cfdiData: CfdiData = {
  uuid: 'AAAAAAAA-BBBB-CCCC-DDDD-EEEEEEEEEEEE',
  uuidSuffix: 'EEEEEEEEEEEE',
  rfcEmisor: 'AAA010101AAA',
  rfcReceptor: 'BBB020202BBB',
}

describe('renderTemplate', () => {
  it('reemplaza todas las variables admitidas', () => {
    const rendered = renderTemplate(
      '{clientName} | {uuidSuffix} | {uuid} | {rfcEmisor} | {rfcReceptor}',
      {
        clientName: 'Cliente de prueba',
        uuidSuffix: 'ZZZZZZ',
        uuid: 'AAAA-ZZZZZZ',
        rfcEmisor: 'AAA010101AAA',
        rfcReceptor: 'BBB020202BBB',
      },
    )

    expect(rendered).toBe(
      'Cliente de prueba | ZZZZZZ | AAAA-ZZZZZZ | AAA010101AAA | BBB020202BBB',
    )
  })

  it('deja la variable literal cuando no hay valor y nunca escribe undefined', () => {
    const rendered = renderTemplate('BARLET - {uuidSuffix} ({rfcEmisor})', {
      rfcEmisor: null,
    })

    expect(rendered).toBe('BARLET - {uuidSuffix} ({rfcEmisor})')
    expect(rendered).not.toContain('undefined')
  })

  it('trata los valores vacíos o con solo espacios como ausentes', () => {
    expect(renderTemplate('X-{uuidSuffix}', { uuidSuffix: '   ' })).toBe(
      'X-{uuidSuffix}',
    )
  })

  it('conserva variables desconocidas sin intentar resolverlas', () => {
    expect(renderTemplate('{otra} - {uuidSuffix}', { uuidSuffix: 'ZZZZZZ' })).toBe(
      '{otra} - ZZZZZZ',
    )
  })
})

describe('buildTemplateValues', () => {
  it('incluye el nombre del cliente y los datos del CFDI', () => {
    expect(buildTemplateValues('OSSA', cfdiData)).toEqual({
      uuidSuffix: 'EEEEEEEEEEEE',
      uuid: 'AAAAAAAA-BBBB-CCCC-DDDD-EEEEEEEEEEEE',
      rfcEmisor: 'AAA010101AAA',
      rfcReceptor: 'BBB020202BBB',
      clientName: 'OSSA',
    })
  })

  it('deja los datos del CFDI en null cuando todavía no hay XML', () => {
    expect(buildTemplateValues('Dicom', null)).toEqual({
      uuidSuffix: null,
      uuid: null,
      rfcEmisor: null,
      rfcReceptor: null,
      clientName: 'Dicom',
    })
  })
})

describe('renderZipFileName', () => {
  it('renderiza la plantilla y agrega la extensión .zip', () => {
    expect(renderZipFileName('{uuidSuffix}', buildTemplateValues('OSSA', cfdiData))).toBe(
      'EEEEEEEEEEEE.zip',
    )
  })

  it('sanea los caracteres inválidos para nombres de archivo', () => {
    expect(
      renderZipFileName(
        'entrega/{clientName}:{uuidSuffix}?',
        buildTemplateValues('Cliente: A/B', cfdiData),
      ),
    ).toBe('entrega-Cliente- A-B-EEEEEEEEEEEE-.zip')
  })

  it('usa un nombre de respaldo si la plantilla queda vacía', () => {
    expect(renderZipFileName('   ', {})).toBe(
      `${ZIP_FALLBACK_BASE_NAME}.zip`,
    )
    expect(sanitizeZipBaseName('   ')).toBe(ZIP_FALLBACK_BASE_NAME)
  })

  it('quita puntos finales y recorta nombres demasiado largos', () => {
    expect(sanitizeZipBaseName('paquete...')).toBe('paquete')
    expect(sanitizeZipBaseName('a'.repeat(200))).toHaveLength(120)
  })

  it('deja visibles las variables sin valor también en el nombre del ZIP', () => {
    expect(renderZipFileName('{uuidSuffix}-{rfcEmisor}', { uuidSuffix: 'ZZZZZZ' })).toBe(
      'ZZZZZZ-{rfcEmisor}.zip',
    )
  })
})

describe('unresolvedTemplateVariables', () => {
  it('detecta variables sin sustituir sin repetirlas', () => {
    expect(
      unresolvedTemplateVariables('{uuidSuffix} {rfcEmisor} {uuidSuffix}'),
    ).toEqual(['uuidSuffix', 'rfcEmisor'])
  })

  it('devuelve una lista vacía cuando todo se sustituyó', () => {
    expect(unresolvedTemplateVariables('BARLET - ZZZZZZ')).toEqual([])
  })
})
