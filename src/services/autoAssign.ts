import { splitFileName } from '@/services/naming'
import type { DocumentDefinition } from '@/types/client'
import type { WorkFile } from '@/types/workspace'

/**
 * Auto-asignación determinista de XML y factura (Hito 13).
 *
 * Servicio puro (sin Vue ni Pinia). Solo propone asignaciones para archivos
 * SIN asignar; nunca sobrescribe una asignación del usuario ni toca archivos
 * con opt-out. Los stores aplican el plan con las acciones existentes de
 * `workspace`.
 */

export const AUTO_ASSIGN_NOTICES = {
  xmlAndInvoice: 'XML y factura asignados automáticamente.',
  xmlOnly:
    'XML asignado. No se encontró la factura con el nombre del UUID; asígnala manualmente.',
  secondXml: 'Ya hay un XML asignado; el otro quedó sin asignar.',
  multipleInvoices:
    'Hay varios PDF con el nombre del UUID; se asignó el primero.',
  invoice: 'Factura asignada automáticamente.',
} as const

/** Perfil mínimo que necesita el plan: sus documentos. */
export interface AutoAssignClient {
  documents: readonly DocumentDefinition[]
}

export interface AutoAssignTarget {
  fileId: string
  /** `key` del documento destino. */
  slotKey: string
}

export interface XmlAutoAssignPlan {
  /** Documento con `isCfdiSource`; `null` si el perfil no tiene. */
  destination: DocumentDefinition | null
  assignment: AutoAssignTarget | null
  /** XML sin asignar que quedaron fuera (segundo XML o destino ocupado). */
  extraFileIds: string[]
  warnings: string[]
}

export interface InvoiceAutoAssignPlan {
  /** Documento con `matchCfdiUuid: true`; `null` si el perfil no tiene. */
  destination: DocumentDefinition | null
  assignment: AutoAssignTarget | null
  /** PDF sin asignar cuyo nombre original coincide, en orden de carga. */
  matchingFileIds: string[]
  destinationOccupied: boolean
  /** Hay UUID y destino libre, pero ningún PDF coincide. */
  notFound: boolean
  warnings: string[]
}

type FileTypeLike = Pick<WorkFile, 'extension' | 'mimeType' | 'kind'>

/** Normaliza el UUID o el nombre original para compararlos sin ambigüedad. */
export function normalizeMatchName(value: string): string {
  return value.trim().toLowerCase()
}

/** Detecta XML por extensión (sin distinguir mayúsculas) o MIME explícito. */
export function isXmlWorkFile(
  file: Pick<WorkFile, 'extension' | 'mimeType'>,
): boolean {
  const extension = file.extension.trim().toLowerCase()
  const mime = file.mimeType.trim().toLowerCase()
  return (
    extension === 'xml' || mime === 'application/xml' || mime === 'text/xml'
  )
}

/** Detecta un PDF por extensión, tipo lógico o MIME. */
export function isPdfWorkFile(file: FileTypeLike): boolean {
  const extension = file.extension.trim().toLowerCase()
  const mime = file.mimeType.trim().toLowerCase()
  return extension === 'pdf' || file.kind === 'pdf' || mime === 'application/pdf'
}

/** Nombre original sin extensión, normalizado para comparar con el UUID. */
export function originalMatchName(
  file: Pick<WorkFile, 'originalName'>,
): string {
  return normalizeMatchName(splitFileName(file.originalName).base)
}

function isAutoAssignCandidate(file: WorkFile): boolean {
  return file.slotKey === null && !file.autoAssignOptOut
}

export function planXmlAutoAssign(
  files: readonly WorkFile[],
  client: AutoAssignClient,
): XmlAutoAssignPlan {
  const destination =
    client.documents.find((document) => document.isCfdiSource) ?? null

  if (!destination) {
    return {
      destination: null,
      assignment: null,
      extraFileIds: [],
      warnings: [],
    }
  }

  const candidates = files.filter(
    (file) => isXmlWorkFile(file) && isAutoAssignCandidate(file),
  )
  const destinationOccupied = files.some(
    (file) => file.slotKey === destination.key,
  )

  if (destinationOccupied) {
    return {
      destination,
      assignment: null,
      extraFileIds: candidates.map((file) => file.id),
      warnings:
        candidates.length > 0 ? [AUTO_ASSIGN_NOTICES.secondXml] : [],
    }
  }

  const first = candidates[0] ?? null
  const extraFileIds = candidates.slice(1).map((file) => file.id)

  return {
    destination,
    assignment: first
      ? { fileId: first.id, slotKey: destination.key }
      : null,
    extraFileIds,
    warnings:
      extraFileIds.length > 0 ? [AUTO_ASSIGN_NOTICES.secondXml] : [],
  }
}

export function planInvoiceAutoAssign(
  files: readonly WorkFile[],
  client: AutoAssignClient,
  uuid: string | null | undefined,
): InvoiceAutoAssignPlan {
  const destination =
    client.documents.find((document) => document.matchCfdiUuid === true) ??
    null

  const normalizedUuid = normalizeMatchName(uuid ?? '')
  const emptyPlan: InvoiceAutoAssignPlan = {
    destination,
    assignment: null,
    matchingFileIds: [],
    destinationOccupied: false,
    notFound: false,
    warnings: [],
  }

  if (!destination || normalizedUuid.length === 0) {
    return emptyPlan
  }

  const destinationOccupied = files.some(
    (file) => file.slotKey === destination.key,
  )
  const candidates = files.filter(
    (file) =>
      isPdfWorkFile(file) &&
      isAutoAssignCandidate(file) &&
      originalMatchName(file) === normalizedUuid,
  )
  const matchingFileIds = candidates.map((file) => file.id)

  if (destinationOccupied) {
    return {
      destination,
      assignment: null,
      matchingFileIds,
      destinationOccupied: true,
      notFound: false,
      warnings: [],
    }
  }

  const first = candidates[0] ?? null

  return {
    destination,
    assignment: first
      ? { fileId: first.id, slotKey: destination.key }
      : null,
    matchingFileIds,
    destinationOccupied: false,
    notFound: candidates.length === 0,
    warnings:
      candidates.length > 1
        ? [AUTO_ASSIGN_NOTICES.multipleInvoices]
        : [],
  }
}
