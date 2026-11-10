import { splitFileName } from '@/services/naming'
import type {
  FileIdentity,
  WorkFile,
  WorkFileKind,
} from '@/types/workspace'

/**
 * Lógica pura del área de trabajo (sin Vue ni Pinia).
 *
 * La creación/revocación de object URLs se aísla aquí para poder probarla y
 * para que el store no dependa directamente de APIs del navegador.
 */

/** Límite habitual de adjuntos de Gmail, en bytes (25 MB). */
export const ATTACHMENT_WARNING_BYTES = 25 * 1024 * 1024

const IMAGE_EXTENSIONS = new Set([
  'jpg',
  'jpeg',
  'png',
  'webp',
  'gif',
  'bmp',
  'avif',
  'heic',
  'heif',
])

const HEIC_EXTENSIONS = new Set(['heic', 'heif'])
const HEIC_MIME_TYPES = new Set(['image/heic', 'image/heif'])

/** Extensión en minúsculas y sin punto. Un nombre oculto no tiene extensión. */
export function fileExtension(name: string): string {
  const dot = name.lastIndexOf('.')
  if (dot <= 0 || dot === name.length - 1) {
    return ''
  }
  return name.slice(dot + 1).toLowerCase()
}

/** Indica si el archivo es HEIC/HEIF (puede no previsualizarse). */
export function isHeicFile(mimeType: string, name: string): boolean {
  const mime = mimeType.toLowerCase()
  return HEIC_EXTENSIONS.has(fileExtension(name)) || HEIC_MIME_TYPES.has(mime)
}

/** Detecta el tipo lógico usando primero el MIME y luego la extensión. */
export function detectFileKind(mimeType: string, name: string): WorkFileKind {
  const mime = mimeType.toLowerCase()
  const extension = fileExtension(name)

  if (mime === 'application/pdf' || extension === 'pdf') {
    return 'pdf'
  }
  if (mime.includes('xml') || extension === 'xml') {
    return 'xml'
  }
  if (mime.startsWith('image/') || IMAGE_EXTENSIONS.has(extension)) {
    return 'image'
  }
  return 'other'
}

/**
 * Construye un `WorkFile` a partir de un archivo del sistema.
 *
 * El nombre original no se modifica. La base y la extensión se guardan por
 * separado para que el renombrado conserve siempre la extensión.
 */
export function createWorkFile(
  file: File,
  id: string,
  objectUrl: string | null = null,
  addedAt: number = Date.now(),
): WorkFile {
  const parts = splitFileName(file.name)

  return {
    id,
    file,
    originalName: file.name,
    baseName: parts.base,
    nameExtension: parts.extension,
    nameOrigin: 'original',
    mimeType: file.type,
    size: file.size,
    extension: fileExtension(file.name),
    kind: detectFileKind(file.type, file.name),
    objectUrl,
    slotKey: null,
    autoAssigned: false,
    autoAssignOptOut: false,
    includedInZip: true,
    assignmentOrder: null,
    pairedWithFileId: null,
    pairingOrder: null,
    lastModified: file.lastModified,
    isHeic: isHeicFile(file.type, file.name),
    addedAt,
    convertedFrom: null,
  }
}

/** Identificador único para un archivo de la sesión. */
let fileIdSequence = 0

export function createFileId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  fileIdSequence += 1
  return `file-${Date.now()}-${fileIdSequence}`
}

/** Crea el object URL de vista previa; devuelve `null` si no es posible. */
export function createObjectUrl(file: Blob): string | null {
  if (typeof URL.createObjectURL !== 'function') {
    return null
  }
  try {
    return URL.createObjectURL(file)
  } catch {
    return null
  }
}

/** Libera un object URL; tolera valores `null` y entornos sin soporte. */
export function revokeObjectUrl(url: string | null): void {
  if (!url || typeof URL.revokeObjectURL !== 'function') {
    return
  }
  try {
    URL.revokeObjectURL(url)
  } catch {
    // El object URL ya no existe: no hay nada que liberar.
  }
}

/**
 * Busca un duplicado exacto: mismo nombre, tamaño y fecha de modificación.
 * Se compara contra archivos que ya están en el área de trabajo o que se
 * acaban de agregar en el mismo lote.
 */
export function findDuplicateFile<
  T extends Pick<WorkFile, 'originalName' | 'size' | 'lastModified'>,
>(files: readonly T[], candidate: FileIdentity): T | null {
  return (
    files.find(
      (file) =>
        file.originalName === candidate.name &&
        file.size === candidate.size &&
        file.lastModified === candidate.lastModified,
    ) ?? null
  )
}

/** Cantidad de archivos asignados por `key` de documento. */
export function assignedCountsBySlot(
  files: readonly WorkFile[],
): Record<string, number> {
  const counts: Record<string, number> = {}
  for (const file of files) {
    if (file.slotKey === null) {
      continue
    }
    counts[file.slotKey] = (counts[file.slotKey] ?? 0) + 1
  }
  return counts
}

/** Archivos asignados a un documento concreto. */
export function filesForSlot(
  files: readonly WorkFile[],
  slotKey: string,
): WorkFile[] {
  return files.filter((file) => file.slotKey === slotKey)
}

/** Archivos que todavía no tienen documento asignado. */
export function unassignedWorkFiles(files: readonly WorkFile[]): WorkFile[] {
  return files.filter((file) => file.slotKey === null)
}

/** Suma de tamaños en bytes. */
export function totalFileSize(files: readonly WorkFile[]): number {
  return files.reduce((total, file) => total + file.size, 0)
}

/** Un slot está listo con archivos asignados o con una marca manual. */
export function isSlotReady(manualCount: number, assignedCount: number): boolean {
  return manualCount + assignedCount > 0
}

/** Aviso suave cuando el paquete supera el límite habitual de Gmail. */
export function isOverAttachmentLimit(totalBytes: number): boolean {
  return totalBytes > ATTACHMENT_WARNING_BYTES
}

/**
 * Tamaño legible en español. Usa 1024 como base y muestra como máximo un
 * decimal, sin ceros innecesarios: `512 B`, `1 KB`, `1.5 MB`, `25 MB`.
 */
export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return '0 B'
  }

  const units = ['B', 'KB', 'MB', 'GB'] as const
  let value = bytes
  let unitIndex = 0

  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024
    unitIndex += 1
  }

  const rounded =
    unitIndex === 0 ? Math.round(value) : Math.round(value * 10) / 10
  const text = Number.isInteger(rounded)
    ? String(rounded)
    : rounded.toFixed(1)

  return `${text} ${units[unitIndex]}`
}
