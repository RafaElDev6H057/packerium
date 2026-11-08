import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { ImagePdfConverter } from '@/services/imageToPdf'
import { finalNameOf } from '@/services/naming'

import { useWorkspaceStore } from './workspace'

/** Archivo ficticio (sin documentos reales). */
function makeFile(
  name: string,
  options: { size?: number; type?: string; lastModified?: number } = {},
): File {
  const { size = 10, type = '', lastModified = 1_700_000_000_000 } = options
  return new File([new Uint8Array(size)], name, { type, lastModified })
}

beforeEach(() => {
  setActivePinia(createPinia())
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('useWorkspaceStore', () => {
  it('inicia vacío y sin archivos asignados', () => {
    const store = useWorkspaceStore()

    expect(store.files).toEqual([])
    expect(store.hasFiles).toBe(false)
    expect(store.totalBytes).toBe(0)
    expect(store.overAttachmentLimit).toBe(false)
    expect(store.unassigned).toEqual([])
    expect(store.assignedCounts).toEqual({})
  })

  it('agrega archivos con object URL y sin asignación', () => {
    const store = useWorkspaceStore()

    const result = store.addFiles([
      makeFile('factura.pdf', { type: 'application/pdf' }),
    ])

    expect(result.duplicates).toEqual([])
    expect(result.added).toHaveLength(1)
    expect(store.files).toHaveLength(1)
    expect(store.files[0]).toMatchObject({
      originalName: 'factura.pdf',
      kind: 'pdf',
      slotKey: null,
    })
    expect(store.files[0]?.objectUrl).toMatch(/^blob:/)
    expect(store.totalBytes).toBe(10)
  })

  it('omite duplicados dentro del mismo lote', () => {
    const store = useWorkspaceStore()
    const first = makeFile('remision.jpg', { size: 5, lastModified: 1000 })
    const same = makeFile('remision.jpg', { size: 5, lastModified: 1000 })

    const result = store.addFiles([first, same])

    expect(result.added).toHaveLength(1)
    expect(result.duplicates).toEqual(['remision.jpg'])
    expect(store.files).toHaveLength(1)
  })

  it('omite un archivo que ya estaba en el área de trabajo', () => {
    const store = useWorkspaceStore()

    store.addFiles([makeFile('oc.pdf', { size: 7, lastModified: 2000 })])
    const result = store.addFiles([
      makeFile('oc.pdf', { size: 7, lastModified: 2000 }),
      makeFile('otra.pdf', { size: 7, lastModified: 2000 }),
    ])

    expect(result.added).toHaveLength(1)
    expect(result.duplicates).toEqual(['oc.pdf'])
    expect(store.files.map((file) => file.originalName)).toEqual([
      'oc.pdf',
      'otra.pdf',
    ])
  })

  it('quita un archivo y libera su object URL', () => {
    const revoke = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
    const store = useWorkspaceStore()
    store.addFiles([makeFile('factura.pdf')])
    const file = store.files[0]

    expect(file).toBeDefined()
    store.removeFile(file!.id)

    expect(store.files).toHaveLength(0)
    expect(revoke).toHaveBeenCalledWith(file!.objectUrl)
  })

  it('asigna, desasigna y cuenta archivos por documento', () => {
    const store = useWorkspaceStore()
    store.addFiles([makeFile('factura.pdf'), makeFile('oc.pdf')])
    const [factura, oc] = store.files

    store.assignFile(factura!.id, 'factura')
    store.assignFile(oc!.id, 'oc')

    expect(store.assignedCounts).toEqual({ factura: 1, oc: 1 })
    expect(store.unassigned).toEqual([])
    expect(store.files.every((file) => file.slotKey !== null)).toBe(true)

    store.unassignFile(factura!.id)

    expect(store.assignedCounts).toEqual({ oc: 1 })
    expect(store.unassigned.map((file) => file.originalName)).toEqual([
      'factura.pdf',
    ])
  })

  it('reinicia el área y libera todos los object URLs', () => {
    const revoke = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
    const store = useWorkspaceStore()
    store.addFiles([makeFile('a.pdf'), makeFile('b.xml', { type: 'text/xml' })])
    const urls = store.files.map((file) => file.objectUrl)

    store.reset()

    expect(store.files).toEqual([])
    expect(store.hasFiles).toBe(false)
    expect(revoke).toHaveBeenCalledTimes(2)
    for (const url of urls) {
      expect(revoke).toHaveBeenCalledWith(url)
    }
  })

  it('incluye los archivos en el ZIP por defecto y permite excluirlos', () => {
    const store = useWorkspaceStore()
    const added = store.addFiles([
      makeFile('factura.pdf', { size: 10 }),
      makeFile('suelto.pdf', { size: 20 }),
    ])
    const [factura, suelto] = added.added

    expect(store.files.every((file) => file.includedInZip)).toBe(true)
    expect(store.includedFiles).toHaveLength(2)
    expect(store.includedBytes).toBe(30)

    store.setFileIncluded(suelto!.id, false)

    expect(store.files.find((file) => file.id === suelto!.id)?.includedInZip).toBe(
      false,
    )
    expect(store.includedFiles.map((file) => file.id)).toEqual([factura!.id])
    expect(store.includedBytes).toBe(10)
  })
})

describe('conversión de imagen a PDF', () => {
  function pdfBlob(size = 5): Blob {
    return new Blob([new Uint8Array(size)], { type: 'application/pdf' })
  }

  function fakeConverter(size = 5): ImagePdfConverter {
    return vi.fn(async () => pdfBlob(size))
  }

  function addImage(
    store: ReturnType<typeof useWorkspaceStore>,
    name: string,
    options: { size?: number; type?: string } = {},
  ) {
    const { size = 100, type = 'image/jpeg' } = options
    const result = store.addFiles([makeFile(name, { size, type })])
    return result.added[0]!
  }

  it('reemplaza la imagen por el PDF y conserva asignación, base y origen', async () => {
    const revoke = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
    const store = useWorkspaceStore()
    const image = addImage(store, 'remision.jpg', { size: 100 })

    store.assignFile(image.id, 'remision')
    store.renameFile(image.id, 'FIRMA REM')

    const before = store.files[0]!
    const oldUrl = before.objectUrl
    const originalFile = before.file
    const converter = fakeConverter(5)

    const result = await store.convertImageToPdf(image.id, converter)

    expect(result).toEqual({
      ok: true,
      fileId: image.id,
      sizeBefore: 100,
      sizeAfter: 5,
      pdfIsLarger: false,
    })
    expect(converter).toHaveBeenCalledWith([originalFile])

    const converted = store.files[0]!
    expect(converted).toMatchObject({
      originalName: 'remision.jpg',
      baseName: 'FIRMA REM',
      nameExtension: '.pdf',
      nameOrigin: 'manual',
      mimeType: 'application/pdf',
      size: 5,
      extension: 'pdf',
      kind: 'pdf',
      slotKey: 'remision',
      isHeic: false,
    })
    expect(converted.convertedFrom).toMatchObject({
      file: originalFile,
      extension: 'jpg',
      mimeType: 'image/jpeg',
      size: 100,
      kind: 'image',
      nameExtension: '.jpg',
    })
    expect(converted.objectUrl).not.toBe(oldUrl)
    expect(converted.objectUrl).toMatch(/^blob:/)
    expect(revoke).toHaveBeenCalledWith(oldUrl)
    expect(finalNameOf(converted)).toBe('FIRMA REM.pdf')
    expect(store.assignedCounts).toEqual({ remision: 1 })
    expect(store.isConversionBusy).toBe(false)
  })

  it('no cuenta el tamaño del original mientras está convertido', async () => {
    const store = useWorkspaceStore()
    const image = addImage(store, 'remision.jpg', { size: 100 })

    await store.convertImageToPdf(image.id, fakeConverter(5))

    expect(store.totalBytes).toBe(5)
    expect(store.files[0]!.convertedFrom?.size).toBe(100)
  })

  it('avisa cuando el PDF pesa más que la imagen original', async () => {
    const store = useWorkspaceStore()
    const image = addImage(store, 'foto.png', { size: 50, type: 'image/png' })

    const result = await store.convertImageToPdf(image.id, fakeConverter(500))

    expect(result).toMatchObject({ ok: true, pdfIsLarger: true })
  })

  it('deshace la conversión y restaura los datos del original', async () => {
    const revoke = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
    const store = useWorkspaceStore()
    const image = addImage(store, 'remision.jpg', { size: 100 })
    store.assignFile(image.id, 'remision')

    await store.convertImageToPdf(image.id, fakeConverter(5))
    const convertedUrl = store.files[0]!.objectUrl

    expect(store.undoConversion(image.id)).toBe(true)

    const restored = store.files[0]!
    expect(restored).toMatchObject({
      originalName: 'remision.jpg',
      baseName: 'remision',
      nameExtension: '.jpg',
      nameOrigin: 'original',
      mimeType: 'image/jpeg',
      size: 100,
      extension: 'jpg',
      kind: 'image',
      slotKey: 'remision',
      convertedFrom: null,
    })
    expect(restored.objectUrl).not.toBe(convertedUrl)
    expect(revoke).toHaveBeenCalledWith(convertedUrl)
    expect(store.totalBytes).toBe(100)
    expect(finalNameOf(restored)).toBe('remision.jpg')
  })

  it('deja el archivo intacto y guarda el error si el convertidor falla', async () => {
    const store = useWorkspaceStore()
    const image = addImage(store, 'remision.jpg', { size: 100 })
    const before = store.files[0]!
    const converter: ImagePdfConverter = vi.fn(async () => {
      throw new Error('falló el canvas')
    })

    const result = await store.convertImageToPdf(image.id, converter)

    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.error).toContain('No se pudo convertir')
    }

    const after = store.files[0]!
    expect(after).toMatchObject({
      kind: 'image',
      size: 100,
      extension: 'jpg',
      mimeType: 'image/jpeg',
      nameExtension: '.jpg',
      convertedFrom: null,
    })
    expect(after.objectUrl).toBe(before.objectUrl)
    expect(store.conversionErrors[image.id]).toContain('No se pudo convertir')
    expect(store.isConversionBusy).toBe(false)
  })

  it('solo permite una conversión a la vez', async () => {
    const store = useWorkspaceStore()
    const first = addImage(store, 'a.jpg')
    const second = addImage(store, 'b.jpg')

    let resolvePdf!: (blob: Blob) => void
    const pdfPromise = new Promise<Blob>((resolve) => {
      resolvePdf = resolve
    })
    const pending: ImagePdfConverter = () => pdfPromise

    const firstPromise = store.convertImageToPdf(first.id, pending)
    expect(store.isConversionBusy).toBe(true)

    const secondResult = await store.convertImageToPdf(
      second.id,
      fakeConverter(),
    )
    expect(secondResult).toMatchObject({
      ok: false,
      error: 'Ya hay una conversión en curso. Espera a que termine.',
    })
    expect(store.files[1]!.kind).toBe('image')

    resolvePdf(pdfBlob())
    await expect(firstPromise).resolves.toMatchObject({ ok: true })
    expect(store.isConversionBusy).toBe(false)
  })

  it('rechaza imágenes HEIC con un mensaje claro', async () => {
    const store = useWorkspaceStore()
    const image = addImage(store, 'foto.heic', { type: 'image/heic' })

    const result = await store.convertImageToPdf(image.id, fakeConverter())

    expect(result).toMatchObject({ ok: false })
    if (!result.ok) {
      expect(result.error).toContain('HEIC')
    }
    expect(store.files[0]!.kind).toBe('image')
  })

  it('quitar un archivo convertido libera el object URL del PDF', async () => {
    const revoke = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
    const store = useWorkspaceStore()
    const image = addImage(store, 'remision.jpg')

    await store.convertImageToPdf(image.id, fakeConverter())
    const pdfUrl = store.files[0]!.objectUrl

    store.removeFile(image.id)

    expect(store.files).toHaveLength(0)
    expect(store.conversionErrors).toEqual({})
    expect(revoke).toHaveBeenCalledWith(pdfUrl)
  })

  it('reiniciar el área libera el PDF y olvida los originales guardados', async () => {
    const revoke = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
    const store = useWorkspaceStore()
    const image = addImage(store, 'remision.jpg')

    await store.convertImageToPdf(image.id, fakeConverter())
    const pdfUrl = store.files[0]!.objectUrl

    store.reset()

    expect(store.files).toEqual([])
    expect(store.conversionErrors).toEqual({})
    expect(revoke).toHaveBeenCalledWith(pdfUrl)
  })

  it('detecta colisiones con el nuevo nombre .pdf', async () => {
    const store = useWorkspaceStore()
    const jpg = addImage(store, 'remision.jpg', {
      size: 10,
      type: 'image/jpeg',
    })
    const png = addImage(store, 'remision.png', { size: 20, type: 'image/png' })

    await store.convertImageToPdf(jpg.id, fakeConverter())
    await store.convertImageToPdf(png.id, fakeConverter())

    expect(store.nameCollisions).toHaveLength(1)
    expect(store.nameCollisions[0]?.names).toEqual(['remision.pdf'])
    expect(store.collidingFileIds.has(jpg.id)).toBe(true)
    expect(store.collidingFileIds.has(png.id)).toBe(true)
  })

  it('restaurar el nombre original no revierte la extensión .pdf', async () => {
    const store = useWorkspaceStore()
    const image = addImage(store, 'remision.jpg')

    await store.convertImageToPdf(image.id, fakeConverter())
    store.renameFile(image.id, 'FIRMA REM')
    store.restoreOriginalName(image.id)

    expect(store.files[0]).toMatchObject({
      baseName: 'remision',
      nameExtension: '.pdf',
      nameOrigin: 'original',
    })
    expect(finalNameOf(store.files[0]!)).toBe('remision.pdf')
  })
})

describe('renombrado en el área de trabajo', () => {
  it('inicia con el nombre original como base y extensión separada', () => {
    const store = useWorkspaceStore()
    store.addFiles([makeFile('remision.final.JPG', { type: 'image/jpeg' })])

    const file = store.files[0]

    expect(file).toMatchObject({
      originalName: 'remision.final.JPG',
      baseName: 'remision.final',
      nameExtension: '.JPG',
      nameOrigin: 'original',
    })
    expect(finalNameOf(file!)).toBe('remision.final.JPG')
  })

  it('renombra la base sin tocar la extensión ni el nombre original', () => {
    const store = useWorkspaceStore()
    store.addFiles([makeFile('foto.jpg', { type: 'image/jpeg' })])
    const file = store.files[0]!

    const result = store.renameFile(file.id, '  FIRMA   REM  ')

    expect(result).toEqual({ ok: true, base: 'FIRMA REM', error: null })
    expect(store.files[0]).toMatchObject({
      originalName: 'foto.jpg',
      baseName: 'FIRMA REM',
      nameExtension: '.jpg',
      nameOrigin: 'manual',
    })
    expect(finalNameOf(store.files[0]!)).toBe('FIRMA REM.jpg')
    expect(store.files[0]!.originalName).toBe('foto.jpg')
  })

  it('ignora un renombrado inválido y conserva el nombre anterior', () => {
    const store = useWorkspaceStore()
    store.addFiles([makeFile('foto.jpg', { type: 'image/jpeg' })])
    const file = store.files[0]!

    const result = store.renameFile(file.id, 'foto/invalida')

    expect(result.ok).toBe(false)
    expect(store.files[0]).toMatchObject({
      baseName: 'foto',
      nameOrigin: 'original',
    })
  })

  it('restaura la base original sin modificar originalName', () => {
    const store = useWorkspaceStore()
    store.addFiles([makeFile('OC-123.pdf', { type: 'application/pdf' })])
    const file = store.files[0]!
    store.renameFile(file.id, 'FIRMA OC')

    store.restoreOriginalName(file.id)

    expect(store.files[0]).toMatchObject({
      originalName: 'OC-123.pdf',
      baseName: 'OC-123',
      nameExtension: '.pdf',
      nameOrigin: 'original',
    })
  })

  it('detecta colisiones sin distinguir mayúsculas y aplica el sufijo libre', () => {
    const store = useWorkspaceStore()
    store.addFiles([
      makeFile('foto.jpg', { type: 'image/jpeg', size: 1 }),
      makeFile('copia.jpg', { type: 'image/jpeg', size: 2 }),
    ])
    const [first, second] = store.files

    store.renameFile(first!.id, 'FIRMA REM')
    store.renameFile(second!.id, 'firma rem')

    expect(store.nameCollisions).toHaveLength(1)
    expect(store.collidingFileIds.has(first!.id)).toBe(true)
    expect(store.collidingFileIds.has(second!.id)).toBe(true)

    store.addSuffixToName(second!.id)

    expect(finalNameOf(store.files[1]!)).toBe('firma rem (2).jpg')
    expect(store.nameCollisions).toEqual([])
    expect(store.collidingFileIds.size).toBe(0)
  })
})
