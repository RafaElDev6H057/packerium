import { strFromU8, unzipSync } from 'fflate'
import { describe, expect, it } from 'vitest'

import {
  buildZip,
  compressionLevelFor,
  ZipBuildError,
  type ZipEntryInput,
} from './zip'

function makeEntry(
  name: string,
  content: string,
  options: Partial<Pick<ZipEntryInput, 'kind' | 'mimeType' | 'lastModified'>> = {},
): ZipEntryInput {
  const {
    kind = 'pdf',
    mimeType = 'application/pdf',
    lastModified = 1_700_000_000_000,
  } = options

  return {
    name,
    file: new File([content], name, { type: mimeType, lastModified }),
    kind,
    mimeType,
    lastModified,
  }
}

async function readZip(file: File): Promise<Record<string, string>> {
  const bytes = new Uint8Array(await file.arrayBuffer())
  const entries = unzipSync(bytes)
  const result: Record<string, string> = {}
  for (const [name, content] of Object.entries(entries)) {
    result[name] = strFromU8(content)
  }
  return result
}

describe('compressionLevelFor', () => {
  it('guarda sin compresión los formatos ya comprimidos', () => {
    expect(
      compressionLevelFor({
        kind: 'pdf',
        mimeType: 'application/pdf',
        name: 'factura.pdf',
      }),
    ).toBe(0)
    expect(
      compressionLevelFor({
        kind: 'image',
        mimeType: 'image/jpeg',
        name: 'remision.jpg',
      }),
    ).toBe(0)
    expect(
      compressionLevelFor({
        kind: 'other',
        mimeType: 'application/octet-stream',
        name: 'archivo.bin',
      }),
    ).toBe(0)
  })

  it('comprime XML y texto', () => {
    expect(
      compressionLevelFor({
        kind: 'xml',
        mimeType: 'application/xml',
        name: 'factura.xml',
      }),
    ).toBe(6)
    expect(
      compressionLevelFor({
        kind: 'other',
        mimeType: 'text/plain',
        name: 'nota.txt',
      }),
    ).toBe(6)
  })
})

describe('buildZip', () => {
  it('genera un ZIP con nombre, tipo y nombres UTF-8 correctos', async () => {
    const file = await buildZip({
      zipName: 'ZZZZZZ.zip',
      entries: [
        makeEntry('Remisión ñandú.pdf', 'contenido pdf'),
        makeEntry('factura.xml', '<cfdi>áéíóú</cfdi>', {
          kind: 'xml',
          mimeType: 'application/xml',
        }),
      ],
    })

    expect(file.name).toBe('ZZZZZZ.zip')
    expect(file.type).toBe('application/zip')

    const contents = await readZip(file)
    expect(Object.keys(contents).sort()).toEqual(
      ['Remisión ñandú.pdf', 'factura.xml'].sort(),
    )
    expect(contents['Remisión ñandú.pdf']).toBe('contenido pdf')
    expect(contents['factura.xml']).toBe('<cfdi>áéíóú</cfdi>')
  })

  it('reporta el progreso archivo por archivo', async () => {
    const seen: Array<{ done: number; total: number; currentName: string }> = []

    await buildZip({
      zipName: 'paquete.zip',
      entries: [
        makeEntry('a.pdf', 'a'),
        makeEntry('b.pdf', 'b'),
      ],
      onProgress: (progress) => {
        seen.push({ ...progress })
      },
    })

    expect(seen.at(-1)).toEqual({
      done: 2,
      total: 2,
      currentName: 'b.pdf',
    })
    expect(seen.some((progress) => progress.done === 1)).toBe(true)
  })

  it('falla con un mensaje en español que indica el archivo ilegible', async () => {
    const entry = makeEntry('roto.pdf', 'x')
    Object.defineProperty(entry.file, 'arrayBuffer', {
      value: () => Promise.reject(new Error('boom')),
    })

    await expect(
      buildZip({ zipName: 'paquete.zip', entries: [entry] }),
    ).rejects.toMatchObject({
      name: 'ZipBuildError',
      code: 'read',
      message: expect.stringContaining('«roto.pdf»'),
    })
  })

  it('rechaza una lista vacía', async () => {
    await expect(
      buildZip({ zipName: 'paquete.zip', entries: [] }),
    ).rejects.toBeInstanceOf(ZipBuildError)
  })

  it('no incluye la imagen original de una entrada convertida (solo el PDF)', async () => {
    // El store reemplaza `WorkFile.file` por el PDF; el ZIP solo recibe esa
    // entrada. Este caso comprueba que el servicio no añade nada extra.
    const file = await buildZip({
      zipName: 'ZZZZZZ.zip',
      entries: [
        makeEntry('Remisión.pdf', '%PDF-1.7', {
          kind: 'pdf',
          mimeType: 'application/pdf',
        }),
      ],
    })

    const contents = await readZip(file)
    expect(Object.keys(contents)).toEqual(['Remisión.pdf'])
    expect(Object.keys(contents).some((name) => name.endsWith('.jpg'))).toBe(false)
  })
})
