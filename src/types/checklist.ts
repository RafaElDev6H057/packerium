/**
 * Tipos del checklist de documentos.
 *
 * El estado se guarda por clave de documento (`DocumentDefinition.key`). Cada
 * elemento marcado manualmente es una entrada independiente; los archivos
 * reales asignados viven en el área de trabajo (`WorkFile.slotKey`) y se
 * combinan con las marcas manuales al calcular el avance.
 */

/** Elemento marcado dentro de un slot. */
export interface SlotEntry {
  /** Identificador estable del elemento dentro de la sesión. */
  id: string
  /**
   * Reservado para enlaces directos a un archivo. En el Hito 3 la asignación
   * real vive en `WorkFile.slotKey`; las entradas del checklist siguen siendo
   * marcas manuales y este campo permanece en `null`.
   */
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
  /** Total de elementos: archivos asignados + marcas manuales. */
  count: number
  /** Archivos del área de trabajo asignados a este documento. */
  assignedCount: number
  /** Marcas manuales (documentos sin archivo). */
  manualCount: number
  /** Un slot está listo con archivos asignados o con una marca manual. */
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
