/**
 * Tipos del checklist de documentos (Hito 2).
 *
 * El estado se guarda por clave de documento (`DocumentDefinition.key`). Cada
 * elemento marcado es una entrada independiente: hoy representa un marcado
 * manual; en el Hito 3 apuntará al archivo real del área de trabajo mediante
 * `fileId`.
 */

/** Elemento marcado dentro de un slot. */
export interface SlotEntry {
  /** Identificador estable del elemento dentro de la sesión. */
  id: string
  /** Archivo real asignado (Hito 3). `null` mientras sea un marcado manual. */
  fileId: string | null
}

/** Estado del checklist: clave del documento → elementos marcados. */
export type ChecklistState = Record<string, SlotEntry[]>

/** Avance de un documento concreto. */
export interface SlotProgress {
  key: string
  label: string
  required: boolean
  multiple: boolean
  /** Cuántos elementos hay marcados (0 o 1 en slots simples, N en múltiples). */
  count: number
  /** Un slot está listo cuando tiene al menos un elemento. */
  ready: boolean
}

/** Avance completo del checklist de un cliente. */
export interface ChecklistProgress {
  /** Total de documentos del perfil (requeridos y opcionales). */
  total: number
  /** Documentos con al menos un elemento marcado. */
  ready: number
  requiredTotal: number
  requiredReady: number
  /** Porcentaje entero de 0 a 100. */
  percent: number
  complete: boolean
  /** Documentos sin marcar; los requeridos van primero. */
  pending: SlotProgress[]
  /** Todos los documentos en el orden del perfil. */
  slots: SlotProgress[]
}
