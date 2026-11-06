import { describe, expect, it } from 'vitest'

import type { WorkFile } from '@/types/workspace'

import {
  ATTACHMENT_WARNING_BYTES,
  assignedCountsBySlot,
  createWorkFile,
  detectFileKind,
  fileExtension,
  filesForSlot,
  findDuplicateFile,
  formatFileSize,
  isHeicFile,
  isOverAttachmentLimit,
  isSlotReady,
  totalFileSize,
  unassignedWorkFiles,
} from './workspace'

/** Archivo ficticio (sin documentos reales). */
function makeFile(
  name: string,
  options: { size?: number; type?: string; lastModified?: number } = {},
): File {
  const { size = 10, type = '', lastModified = 1_700_000_000_000 } = options
  return new File([new Uint8Array(size)], name, { type, lastModified })
}

function makeWorkFile(
  id: string,
  name: string,
  overrides: Partial<WorkFile> = {},
): WorkFile {
  return {
    ...createWorkFile(makeFile(name), id, `blob:${id}`),
    ...overrides,
  }
}

describe('fileExtension', () => {
  it('devuelve la extensión en minúsculas sin el punto', () => {
    expect(fileExtension('OC-123.PDF')).toBe('pdf')
    expect(fileExtension('remision.final.JPG')).toBe('jpg')
    expect(fileExtension('sin-extension')).toBe('')
    expect(fileExtension('.gitignore')).toBe('')
    expect(fileExtension('termina-en-punto.')).toBe('')
  })
})

describe('detectFileKind', () => {
  it('detecta PDF por MIME o por extensión', () => {
    expect(detectFileKind('application/pdf', 'factura')).toBe('pdf')
    expect(detectFileKind('', 'factura.PDF')).toBe('pdf')
  })

  it('detecta XML por MIME o por extensión', () => {
    expect(detectFileKind('text/xml', 'cfdi')).toBe('xml')
    expect(detectFileKind('application/xml', 'cfdi')).toBe('xml')
    expect(detectFileKind('', 'cfdi.xml')).toBe('xml')
  })

  it('detecta imágenes por MIME o por extensión', () => {
    expect(detectFileKind('image/jpeg', 'foto')).toBe('image')
    expect(detectFileKind('', 'foto.HEIC')).toBe('image')
  })

  it('deja como other lo que no reconoce', () => {
    expect(detectFileKind('application/zip', 'paquete.zip')).toBe('other')
    expect(detectFileKind('', 'notas.txt')).toBe('other')
  })
})

describe('isHeicFile', () => {
  it('reconoce HEIC/HEIF por extensión y por MIME', () => {
    expect(isHeicFile('', 'foto.heic')).toBe(true)
    expect(isHeicFile('image/heif', 'foto')).toBe(true)
    expect(isHeicFile('image/jpeg', 'foto.jpg')).toBe(false)
  })
})

describe('formatFileSize', () => {
  it('formatea bytes de forma legible', () => {
    expect(formatFileSize(0)).toBe('0 B')
    expect(formatFileSize(512)).toBe('512 B')
    expect(formatFileSize(1024)).toBe('1 KB')
    expect(formatFileSize(1536)).toBe('1.5 KB')
    expect(formatFileSize(1024 * 1024)).toBe('1 MB')
    expect(formatFileSize(ATTACHMENT_WARNING_BYTES)).toBe('25 MB')
  })

  it('tolera valores inválidos', () => {
    expect(formatFileSize(-5)).toBe('0 B')
    expect(formatFileSize(Number.NaN)).toBe('0 B')
  })
})

describe('createWorkFile', () => {
  it('conserva el archivo original y deriva nombre, extensión y tipo', () => {
    const original = makeFile('OC-123.pdf', {
      size: 2048,
      type: 'application/pdf',
    })
    const workFile = createWorkFile(original, 'file-1', 'blob:file-1', 123)

    expect(workFile).toMatchObject({
      id: 'file-1',
      file: original,
      originalName: 'OC-123.pdf',
      mimeType: 'application/pdf',
      size: 2048,
      extension: 'pdf',
      kind: 'pdf',
      objectUrl: 'blob:file-1',
      slotKey: null,
      isHeic: false,
      addedAt: 123,
    })
  })

  it('marca las fotos HEIC sin forzar una vista previa', () => {
    const workFile = createWorkFile(makeFile('foto.heic'), 'file-2', null)

    expect(workFile.kind).toBe('image')
    expect(workFile.isHeic).toBe(true)
    expect(workFile.objectUrl).toBeNull()
  })
})

describe('findDuplicateFile', () => {
  const existing = makeWorkFile('1', 'factura.pdf', {
    size: 10,
    lastModified: 1000,
  })

  it('detecta mismo nombre, tamaño y fecha de modificación', () => {
    expect(
      findDuplicateFile([existing], {
        name: 'factura.pdf',
        size: 10,
        lastModified: 1000,
      }),
    ).toBe(existing)
  })

  it('no considera duplicados si cambia el tamaño o la fecha', () => {
    expect(
      findDuplicateFile([existing], {
        name: 'factura.pdf',
        size: 11,
        lastModified: 1000,
      }),
    ).toBeNull()
    expect(
      findDuplicateFile([existing], {
        name: 'factura.pdf',
        size: 10,
        lastModified: 2000,
      }),
    ).toBeNull()
    expect(
      findDuplicateFile([existing], {
        name: 'otra.pdf',
        size: 10,
        lastModified: 1000,
      }),
    ).toBeNull()
  })
})

describe('asignaciones y totales', () => {
  const files: WorkFile[] = [
    makeWorkFile('1', 'factura.pdf', { slotKey: 'factura', size: 100 }),
    makeWorkFile('2', 'oc.pdf', { slotKey: 'oc', size: 200 }),
    makeWorkFile('3', 'oc-2.pdf', { slotKey: 'oc', size: 300 }),
    makeWorkFile('4', 'suelto.jpg', { slotKey: null, size: 400 }),
  ]

  it('cuenta archivos asignados por documento e ignora los pendientes', () => {
    expect(assignedCountsBySlot(files)).toEqual({ factura: 1, oc: 2 })
  })

  it('separa archivos asignados y sin asignar', () => {
    expect(filesForSlot(files, 'oc').map((file) => file.originalName)).toEqual([
      'oc.pdf',
      'oc-2.pdf',
    ])
    expect(unassignedWorkFiles(files).map((file) => file.originalName)).toEqual([
      'suelto.jpg',
    ])
  })

  it('suma tamaños y avisa cuando supera el límite de Gmail', () => {
    expect(totalFileSize(files)).toBe(1000)
    expect(isOverAttachmentLimit(ATTACHMENT_WARNING_BYTES)).toBe(false)
    expect(isOverAttachmentLimit(ATTACHMENT_WARNING_BYTES + 1)).toBe(true)
  })
})

describe('isSlotReady', () => {
  it('está listo con archivo asignado o con marca manual', () => {
    expect(isSlotReady(0, 0)).toBe(false)
    expect(isSlotReady(1, 0)).toBe(true)
    expect(isSlotReady(0, 1)).toBe(true)
    expect(isSlotReady(1, 2)).toBe(true)
  })
})
