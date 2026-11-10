import { formatFileSize } from '@/services/workspace'
import type { ChecklistProgress } from '@/types/checklist'
import type { WorkFileNameOrigin } from '@/types/workspace'

/**
 * Resúmenes visuales del Hito 12A.
 *
 * Servicio puro (sin Vue ni Pinia): decide qué textos e insignias muestra la
 * pantalla principal. No conoce clientes concretos ni cambia reglas de
 * negocio; solo resume el estado que ya calculan los stores.
 */

export type ToolChipId =
  | 'email'
  | 'xml'
  | 'xml-sat'
  | 'zip'
  | 'documents'
  | 'pairing'

export type ChipBadgeTone = 'info' | 'warning' | 'danger'

export interface ProgressSummary {
  /** Línea principal: `3 de 4 documentos · 2.3 MB`. */
  label: string
  /** Nombres de documentos requeridos que faltan (todos). */
  missingLabels: string[]
  /** Resumen corto: `Faltan: Remisión, OC +2` o `null`. */
  missingLabel: string | null
}

export interface ToolChipInput {
  hasSatHelper: boolean
  usesPairing: boolean
  /** No hay XML asignado o no se pudo leer. */
  cfdiMissing: boolean
  zipBlockers: number
  zipWarnings: number
  toCount: number
  ccCount: number
  readyDocuments: number
  totalDocuments: number
}

export interface ToolChip {
  id: ToolChipId
  label: string
  /** Texto corto bajo el título del chip, si aporta contexto. */
  hint: string | null
  badge: ChipBadgeTone | null
  /** Texto accesible de la insignia. */
  badgeLabel: string | null
}

/** Cantidad de nombres que se muestran antes de resumir con `+N`. */
export const MAX_MISSING_NAMES = 2

function plural(count: number, singular: string, pluralForm: string): string {
  return count === 1 ? singular : pluralForm
}

/**
 * Franja de progreso de una línea. Los requeridos faltantes se muestran en el
 * orden del perfil; el resto se resume con `+N`.
 */
export function buildProgressSummary(
  progress: ChecklistProgress | null,
  totalBytes: number,
): ProgressSummary {
  const sizeLabel = formatFileSize(totalBytes)

  if (!progress) {
    return {
      label: sizeLabel,
      missingLabels: [],
      missingLabel: null,
    }
  }

  const label = `${progress.ready} de ${progress.total} ${plural(
    progress.total,
    'documento',
    'documentos',
  )} · ${sizeLabel}`

  const missingLabels = progress.slots
    .filter((slot) => slot.required && !slot.ready)
    .map((slot) => slot.label)

  if (missingLabels.length === 0) {
    return { label, missingLabels, missingLabel: null }
  }

  const visible = missingLabels.slice(0, MAX_MISSING_NAMES)
  const remaining = missingLabels.length - visible.length
  const names = visible.join(', ')
  const suffix = remaining > 0 ? ` +${remaining}` : ''
  const verb = missingLabels.length === 1 ? 'Falta' : 'Faltan'

  return {
    label,
    missingLabels,
    missingLabel: `${verb}: ${names}${suffix}`,
  }
}

function zipBadge(blockers: number, warnings: number): ChipBadgeTone | null {
  if (blockers > 0) {
    return 'danger'
  }
  if (warnings > 0) {
    return 'warning'
  }
  return null
}

function zipBadgeLabel(blockers: number, warnings: number): string | null {
  if (blockers > 0) {
    return `${blockers} ${plural(blockers, 'bloqueo', 'bloqueos')}`
  }
  if (warnings > 0) {
    return `${warnings} ${plural(warnings, 'advertencia', 'advertencias')}`
  }
  return null
}

/**
 * Chips de herramientas según el perfil activo.
 *
 * - Con `showSatHelper` se usa un solo chip «XML y SAT»; sin él, «Datos del XML».
 * - «Emparejar» solo aparece cuando el perfil declara `pairsWith`.
 */
export function buildToolChips(input: ToolChipInput): ToolChip[] {
  const chips: ToolChip[] = []

  chips.push({
    id: 'email',
    label: 'Correo',
    hint: `Para ${input.toCount} · CC ${input.ccCount}`,
    badge: null,
    badgeLabel: null,
  })

  if (input.hasSatHelper) {
    chips.push({
      id: 'xml-sat',
      label: 'XML y SAT',
      hint: input.cfdiMissing ? 'Falta el XML' : 'Listo',
      badge: input.cfdiMissing ? 'info' : null,
      badgeLabel: input.cfdiMissing ? 'Falta cargar el XML' : null,
    })
  } else {
    chips.push({
      id: 'xml',
      label: 'Datos del XML',
      hint: input.cfdiMissing ? 'Falta el XML' : 'Listo',
      badge: input.cfdiMissing ? 'info' : null,
      badgeLabel: input.cfdiMissing ? 'Falta cargar el XML' : null,
    })
  }

  chips.push({
    id: 'zip',
    label: 'Resumen del ZIP',
    hint: null,
    badge: zipBadge(input.zipBlockers, input.zipWarnings),
    badgeLabel: zipBadgeLabel(input.zipBlockers, input.zipWarnings),
  })

  chips.push({
    id: 'documents',
    label: 'Documentos',
    // El progreso vive en la franja y en el panel; el chip solo abre el panel.
    hint: null,
    badge: null,
    badgeLabel: null,
  })

  if (input.usesPairing) {
    chips.push({
      id: 'pairing',
      label: 'Emparejar',
      hint: null,
      badge: null,
      badgeLabel: null,
    })
  }

  return chips
}

export interface CriticalNotice {
  text: string
  count: number
}

/**
 * Aviso crítico de una línea. Devuelve el primer bloqueo; la interfaz lo
 * recorta visualmente y ofrece «Revisar».
 */
export function buildCriticalNotice(
  blockers: readonly string[],
): CriticalNotice | null {
  const first = blockers[0]
  if (!first) {
    return null
  }

  return {
    text:
      blockers.length === 1
        ? first
        : `${first} (y ${blockers.length - 1} más)`,
    count: blockers.length,
  }
}

export type ZipStatusKind = 'idle' | 'generating' | 'ready' | 'stale' | 'error'

export interface ZipStatusLineInput {
  status: ZipStatusKind
  progress: string | null
  sizeLabel: string | null
  message: string | null
  error: string | null
}

export interface ZipStatusLine {
  text: string
  tone: 'muted' | 'info' | 'warning' | 'error'
}

/** Línea de estado de la barra fija inferior. */
export function buildZipStatusLine(
  input: ZipStatusLineInput,
): ZipStatusLine {
  if (input.status === 'generating') {
    return {
      text: input.progress ?? 'Generando ZIP…',
      tone: 'info',
    }
  }

  if (input.status === 'error') {
    return {
      text: input.error ?? 'No se pudo generar el ZIP.',
      tone: 'error',
    }
  }

  if (input.status === 'stale') {
    return {
      text: 'Desactualizado · Vuelve a generarlo.',
      tone: 'warning',
    }
  }

  if (input.message) {
    return { text: input.message, tone: 'info' }
  }

  if (input.status === 'ready') {
    return {
      text: input.sizeLabel ? `ZIP listo · ${input.sizeLabel}` : 'ZIP listo.',
      tone: 'info',
    }
  }

  return {
    text: 'Sin generar · Revisa el resumen.',
    tone: 'muted',
  }
}

/* --- Tarjeta de archivo compacta (Hito 12B) --- */

export type FileBadgeId =
  | 'unassigned'
  | 'collision'
  | 'heic'
  | 'converted'
  | 'auto-assigned'
  | 'auto-name'
  | 'excluded'

export type FileBadgeTone = 'pending' | 'ready' | 'warning' | 'info'

export interface FileBadge {
  id: FileBadgeId
  /** Texto corto de una línea; el detalle vive en el Resumen del ZIP. */
  label: string
  tone: FileBadgeTone
}

export interface FileBadgeInput {
  /** El archivo tiene un documento asignado. */
  assigned: boolean
  /** El archivo actual es un PDF generado desde una imagen. */
  converted: boolean
  /** La asignación la hizo la app (XML o factura por UUID, Hito 13). */
  autoAssigned?: boolean
  /** El nombre final coincide con el de otro archivo del paquete. */
  hasNameCollision: boolean
  /** El nombre se deriva del emparejamiento (Hito 9). */
  autoName: boolean
  /** El nombre automático lleva sufijo `(2)`, `(3)`… */
  autoSuffix: boolean
  /** El archivo es HEIC/HEIF y no se previsualiza. */
  isHeic: boolean
  /** El archivo entra al ZIP. */
  included: boolean
}

/**
 * Insignias breves de la tarjeta de archivo.
 *
 * Solo devuelve lo que aporta información en el vistazo diario. Los textos
 * completos de advertencias y bloqueos se muestran en el panel «Resumen del
 * ZIP», no como párrafos dentro de la tarjeta.
 */
export function buildFileBadges(input: FileBadgeInput): FileBadge[] {
  const badges: FileBadge[] = []

  if (!input.assigned) {
    badges.push({ id: 'unassigned', label: 'Sin asignar', tone: 'pending' })
  }
  if (input.hasNameCollision) {
    badges.push({ id: 'collision', label: 'Nombre repetido', tone: 'warning' })
  }
  if (input.isHeic) {
    badges.push({ id: 'heic', label: 'HEIC: sin vista previa', tone: 'warning' })
  }
  if (input.converted) {
    badges.push({ id: 'converted', label: 'Convertido a PDF', tone: 'ready' })
  }
  if (input.autoAssigned) {
    badges.push({ id: 'auto-assigned', label: 'Auto', tone: 'info' })
  }
  if (input.autoName) {
    badges.push({
      id: 'auto-name',
      label: input.autoSuffix ? 'Nombre automático (2)' : 'Nombre automático',
      tone: 'info',
    })
  }
  if (!input.included) {
    badges.push({ id: 'excluded', label: 'Fuera del ZIP', tone: 'pending' })
  }

  return badges
}

export interface PairingNameNoteInput {
  /** Hay una pareja guardada. */
  paired: boolean
  /** El nombre actual sigue automáticamente al archivo emparejado. */
  isAuto: boolean
  /** La pareja guardada apunta a un archivo que ya no sirve. */
  invalidPairing: boolean
  nameOrigin: WorkFileNameOrigin
  /** Etiqueta del documento destino, por ejemplo «Órdenes de compra». */
  targetLabel: string
}

/**
 * Nota de una línea sobre el nombre cuando el archivo está emparejado.
 *
 * Devuelve `null` si no hay nada que aclarar. La acción «Usar nombre
 * automático» vive en el bloque «Más opciones» de la tarjeta.
 */
export function buildPairingNameNote(
  input: PairingNameNoteInput,
): string | null {
  if (input.invalidPairing) {
    return 'La pareja guardada ya no está disponible.'
  }
  if (!input.paired) {
    return null
  }
  if (input.isAuto) {
    return `Nombre automático según «${input.targetLabel}».`
  }
  if (input.nameOrigin === 'manual') {
    return `Nombre manual; no sigue a «${input.targetLabel}».`
  }
  return `Nombre restaurado; no sigue a «${input.targetLabel}».`
}
