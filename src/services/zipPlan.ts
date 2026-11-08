import { findNameCollisions, type NameCollision } from '@/services/naming'
import {
  renderZipFileName,
  unresolvedTemplateVariables,
  ZIP_FALLBACK_BASE_NAME,
  type TemplateValues,
} from '@/services/templates'
import { ATTACHMENT_WARNING_BYTES, formatFileSize } from '@/services/workspace'
import type { DocumentDefinition, TemplateVariable } from '@/types/client'
import type { WorkFileKind } from '@/types/workspace'

/**
 * Resumen previo del ZIP (Hito 8).
 *
 * Servicio puro: recibe el estado actual del área de trabajo, el checklist, el
 * perfil y el correo; devuelve las entradas finales, el nombre del ZIP, las
 * advertencias y los bloqueos. No depende de Vue ni de Pinia.
 */

/** Archivo del área de trabajo reducido a lo que necesita el resumen. */
export interface ZipPlanFile {
  id: string
  /** Nombre final ya derivado (`baseName + nameExtension`). */
  name: string
  size: number
  slotKey: string | null
  included: boolean
  lastModified: number
  mimeType: string
  kind: WorkFileKind
}

/** Entrada final que se empaquetará en el ZIP. */
export interface ZipPlanEntry {
  fileId: string
  /** Nombre definitivo dentro del ZIP. */
  name: string
  size: number
  slotKey: string | null
  /** Etiqueta del documento asignado, o `null` si está «sin asignar». */
  documentLabel: string | null
  lastModified: number
  mimeType: string
  kind: WorkFileKind
}

export interface ZipPlanInput {
  files: readonly ZipPlanFile[]
  documents: readonly DocumentDefinition[]
  /** Marcas manuales del checklist por `key` de documento. */
  manualCounts: Readonly<Record<string, number>>
  zipNameTemplate: string
  templateValues: TemplateValues
  /** `true` cuando el XML del CFDI ya se leyó correctamente. */
  cfdiLoaded: boolean
  to: readonly string[]
  cc: readonly string[]
  subject: string
  subjectUnresolved: readonly TemplateVariable[]
  /** Avisos de emparejamiento (Hito 9). Nunca bloquean. */
  pairingWarnings?: readonly string[]
}

export interface ZipPlan {
  entries: ZipPlanEntry[]
  totalSize: number
  zipName: string
  /** Advertencias: nunca impiden generar el ZIP. */
  warnings: string[]
  /** Bloqueos: deshabilitan la generación. */
  blockers: string[]
  /** Grupos de nombres finales repetidos entre los archivos incluidos. */
  collisions: NameCollision[]
}

const NAME_SEPARATOR = '\u0000'
const GROUP_SEPARATOR = '\u0001'

function buildDocumentMap(
  documents: readonly DocumentDefinition[],
): Map<string, DocumentDefinition> {
  return new Map(documents.map((document) => [document.key, document]))
}

function assignedCounts(entries: readonly ZipPlanEntry[]): Record<string, number> {
  const counts: Record<string, number> = {}
  for (const entry of entries) {
    if (entry.slotKey === null) {
      continue
    }
    counts[entry.slotKey] = (counts[entry.slotKey] ?? 0) + 1
  }
  return counts
}

function collisionMessage(collisions: readonly NameCollision[]): string {
  const groups = collisions
    .map((group) => `«${group.names[0] ?? group.key}» (${group.fileIds.length})`)
    .join(', ')
  return `Hay nombres de archivo repetidos: ${groups}. Agrega un sufijo a uno de ellos antes de generar el ZIP.`
}

/**
 * Construye el resumen del ZIP.
 *
 * Solo entran los archivos con `included: true`. Las colisiones de nombres y la
 * ausencia de archivos bloquean; todo lo demás (checklist incompleto, correo
 * vacío, tamaño grande, etc.) solo advierte.
 */
export function buildZipPlan(input: ZipPlanInput): ZipPlan {
  const documentMap = buildDocumentMap(input.documents)
  const included = input.files.filter((file) => file.included)

  const entries: ZipPlanEntry[] = included.map((file) => ({
    fileId: file.id,
    name: file.name,
    size: file.size,
    slotKey: file.slotKey,
    documentLabel:
      file.slotKey === null
        ? null
        : (documentMap.get(file.slotKey)?.label ?? null),
    lastModified: file.lastModified,
    mimeType: file.mimeType,
    kind: file.kind,
  }))

  const totalSize = entries.reduce((total, entry) => total + entry.size, 0)

  const zipName = input.cfdiLoaded
    ? renderZipFileName(input.zipNameTemplate, input.templateValues)
    : `${ZIP_FALLBACK_BASE_NAME}.zip`

  // `findNameCollisions` trabaja con base + extensión; aquí el nombre final ya
  // viene completo, así que la extensión va vacía.
  const collisions = findNameCollisions(
    entries.map((entry) => ({
      id: entry.fileId,
      baseName: entry.name,
      nameExtension: '',
    })),
  )

  const warnings: string[] = []

  const counts = assignedCounts(entries)
  const missingRequired = input.documents
    .filter((document) => {
      const manual = input.manualCounts[document.key] ?? 0
      const assigned = counts[document.key] ?? 0
      return document.required && manual + assigned === 0
    })
    .map((document) => document.label)

  if (missingRequired.length > 0) {
    warnings.push(
      `Faltan documentos requeridos del checklist: ${missingRequired.join(', ')}.`,
    )
  }

  if (!input.cfdiLoaded) {
    warnings.push(
      `No hay XML cargado: el ZIP se llamará ${ZIP_FALLBACK_BASE_NAME}.zip.`,
    )
  } else {
    const unresolvedZip = unresolvedTemplateVariables(zipName)
    if (unresolvedZip.length > 0) {
      warnings.push(
        `El nombre del ZIP tiene variables sin sustituir: ${unresolvedZip
          .map((variable) => `{${variable}}`)
          .join(', ')}.`,
      )
    }
  }

  if (input.to.length === 0) {
    warnings.push('No hay destinatarios en Para.')
  }
  if (input.cc.length === 0) {
    warnings.push('No hay destinatarios en CC.')
  }
  if (input.subjectUnresolved.length > 0) {
    warnings.push(
      `El asunto tiene variables sin sustituir: ${input.subjectUnresolved
        .map((variable) => `{${variable}}`)
        .join(', ')}.`,
    )
  }

  if (totalSize > ATTACHMENT_WARNING_BYTES) {
    warnings.push(
      `El total incluido (${formatFileSize(totalSize)}) supera los 25 MB habituales de un adjunto de Gmail.`,
    )
  }

  if (input.pairingWarnings) {
    warnings.push(...input.pairingWarnings)
  }

  for (const document of input.documents) {
    if (document.multiple) {
      continue
    }
    const count = counts[document.key] ?? 0
    if (count > 1) {
      warnings.push(
        `El documento «${document.label}» es de un solo archivo, pero tiene ${count} archivos incluidos.`,
      )
    }
  }

  const blockers: string[] = []
  if (entries.length === 0) {
    blockers.push('No hay archivos incluidos en el ZIP.')
  }
  if (collisions.length > 0) {
    blockers.push(collisionMessage(collisions))
  }

  return {
    entries,
    totalSize,
    zipName,
    warnings,
    blockers,
    collisions,
  }
}

/**
 * Firma simple (FNV-1a de 32 bits) de lo que se empaquetó: nombre final, tamaño
 * y nombre del ZIP. Al cambiar la inclusión, los nombres, los tamaños o los
 * archivos, la firma cambia y el ZIP generado queda desactualizado.
 */
export function zipPlanSignature(
  entries: readonly ZipPlanEntry[],
  zipName: string,
): string {
  const lines = entries
    .map((entry) => `${entry.name}${NAME_SEPARATOR}${entry.size}`)
    .sort()
  const payload = `${zipName}${GROUP_SEPARATOR}${lines.join(GROUP_SEPARATOR)}`

  let hash = 0x811c9dc5
  for (let index = 0; index < payload.length; index += 1) {
    hash ^= payload.charCodeAt(index)
    hash = Math.imul(hash, 0x01000193)
  }

  return (hash >>> 0).toString(16).padStart(8, '0')
}
