import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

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
