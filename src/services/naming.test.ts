import { describe, expect, it } from 'vitest'

import {
  MAX_BASE_NAME_LENGTH,
  finalNameOf,
  findNameCollisions,
  nextAvailableBaseName,
  sanitizeBaseName,
  splitFileName,
  validateBaseName,
} from './naming'

/** Archivo ficticio con nombre final derivado. */
function namedFile(id: string, baseName: string, nameExtension: string) {
  return { id, baseName, nameExtension }
}

describe('splitFileName', () => {
  it('separa la base y la extensión conservando el punto y las mayúsculas', () => {
    expect(splitFileName('OC-123.pdf')).toEqual({
      base: 'OC-123',
      extension: '.pdf',
    })
    expect(splitFileName('remision.final.JPG')).toEqual({
      base: 'remision.final',
      extension: '.JPG',
    })
    expect(splitFileName('archivo.tar.gz')).toEqual({
      base: 'archivo.tar',
      extension: '.gz',
    })
  })

  it('no inventa extensión para nombres sin punto, ocultos o con punto final', () => {
    expect(splitFileName('sin-extension')).toEqual({
      base: 'sin-extension',
      extension: '',
    })
    expect(splitFileName('.gitignore')).toEqual({
      base: '.gitignore',
      extension: '',
    })
    expect(splitFileName('termina-en-punto.')).toEqual({
      base: 'termina-en-punto.',
      extension: '',
    })
    expect(splitFileName('')).toEqual({ base: '', extension: '' })
  })
})

describe('finalNameOf', () => {
  it('deriva el nombre final de la base y la extensión fija', () => {
    expect(namedFile('1', 'FIRMA REM', '.jpg')).toEqual({
      id: '1',
      baseName: 'FIRMA REM',
      nameExtension: '.jpg',
    })
    expect(finalNameOf({ baseName: 'FIRMA REM', nameExtension: '.jpg' })).toBe(
      'FIRMA REM.jpg',
    )
    expect(finalNameOf({ baseName: 'LEEME', nameExtension: '' })).toBe('LEEME')
  })
})

describe('sanitizeBaseName', () => {
  it('quita espacios de los extremos y colapsa los repetidos', () => {
    expect(sanitizeBaseName('  FIRMA   REM  ')).toBe('FIRMA REM')
    expect(sanitizeBaseName('OC\t123\nfinal')).toBe('OC 123 final')
    expect(sanitizeBaseName('   ')).toBe('')
  })
})

describe('validateBaseName', () => {
  it('acepta un nombre válido y lo sanea', () => {
    expect(validateBaseName('  FIRMA   REM  ')).toEqual({
      ok: true,
      base: 'FIRMA REM',
      error: null,
    })
  })

  it('rechaza un nombre vacío', () => {
    const result = validateBaseName('   ')
    expect(result.ok).toBe(false)
    expect(result.base).toBe('')
    expect(result.error).toMatch(/vacío/i)
  })

  it('rechaza caracteres inválidos e indica cuáles', () => {
    for (const invalid of ['/', '\\', ':', '*', '?', '"', '<', '>', '|']) {
      const result = validateBaseName(`archivo${invalid}final`)
      expect(result.ok).toBe(false)
      expect(result.error).toContain(invalid)
    }
  })

  it('rechaza caracteres de control', () => {
    const result = validateBaseName('archivo\u0001final')
    expect(result.ok).toBe(false)
    expect(result.error).toMatch(/control/i)
  })

  it('rechaza nombres terminados en punto', () => {
    const result = validateBaseName('FIRMA REM.')
    expect(result.ok).toBe(false)
    expect(result.error).toMatch(/terminar en punto/i)
  })

  it('acepta hasta el límite de longitud y rechaza uno más', () => {
    expect(validateBaseName('a'.repeat(MAX_BASE_NAME_LENGTH)).ok).toBe(true)

    const tooLong = validateBaseName('a'.repeat(MAX_BASE_NAME_LENGTH + 1))
    expect(tooLong.ok).toBe(false)
    expect(tooLong.error).toMatch(/demasiado largo/i)
  })
})

describe('findNameCollisions', () => {
  it('detecta nombres finales repetidos sin distinguir mayúsculas', () => {
    const collisions = findNameCollisions([
      namedFile('1', 'FIRMA REM', '.jpg'),
      namedFile('2', 'firma rem', '.JPG'),
      namedFile('3', 'factura', '.pdf'),
    ])

    expect(collisions).toHaveLength(1)
    expect(collisions[0]).toEqual({
      key: 'firma rem.jpg',
      names: ['FIRMA REM.jpg', 'firma rem.JPG'],
      fileIds: ['1', '2'],
    })
  })

  it('no marca como colisión nombres distintos ni extensiones distintas', () => {
    expect(
      findNameCollisions([
        namedFile('1', 'factura', '.pdf'),
        namedFile('2', 'factura', '.xml'),
        namedFile('3', 'remision', '.pdf'),
      ]),
    ).toEqual([])
  })

  it('agrupa tres o más archivos con el mismo nombre', () => {
    const collisions = findNameCollisions([
      namedFile('1', 'remision', '.pdf'),
      namedFile('2', 'Remision', '.pdf'),
      namedFile('3', 'REMISION', '.PDF'),
    ])

    expect(collisions).toHaveLength(1)
    expect(collisions[0]?.fileIds).toEqual(['1', '2', '3'])
  })
})

describe('nextAvailableBaseName', () => {
  it('usa el siguiente sufijo libre empezando en (2)', () => {
    expect(
      nextAvailableBaseName('FIRMA REM', '.jpg', ['FIRMA REM.jpg']),
    ).toBe('FIRMA REM (2)')
  })

  it('salta los sufijos ya tomados y compara sin distinguir mayúsculas', () => {
    expect(
      nextAvailableBaseName('FIRMA REM', '.jpg', [
        'firma rem.JPG',
        'Firma Rem (2).jpg',
      ]),
    ).toBe('FIRMA REM (3)')
  })

  it('continúa la numeración si la base ya trae un sufijo', () => {
    expect(
      nextAvailableBaseName('FIRMA REM (2)', '.jpg', [
        'FIRMA REM (2).jpg',
        'FIRMA REM (3).jpg',
      ]),
    ).toBe('FIRMA REM (4)')
  })

  it('respeta nombres sin extensión y el límite de longitud', () => {
    expect(nextAvailableBaseName('nota', '', ['nota'])).toBe('nota (2)')

    const base = 'a'.repeat(MAX_BASE_NAME_LENGTH)
    const result = nextAvailableBaseName(base, '.pdf', [])
    expect(result.length).toBeLessThanOrEqual(MAX_BASE_NAME_LENGTH)
    expect(result.endsWith(' (2)')).toBe(true)
  })
})
