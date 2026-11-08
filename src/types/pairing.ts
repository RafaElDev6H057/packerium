import type { WorkFileKind } from '@/types/workspace'

/** Opción del desplegable de emparejamiento (un archivo del documento destino). */
export interface PairingOption {
  id: string
  /** Nombre final ya derivado del archivo destino. */
  name: string
  kind: WorkFileKind
  objectUrl: string | null
  isHeic: boolean
}

/** Datos que la tarjeta necesita para mostrar el emparejamiento (Hito 9). */
export interface PairingCardContext {
  /** Etiqueta del documento destino, por ejemplo «Órdenes de compra». */
  targetLabel: string
  options: readonly PairingOption[]
  pairedWithFileId: string | null
  /** El nombre actual se deriva automáticamente de la pareja. */
  isAuto: boolean
  /** Base automática calculada (sin extensión); útil para el renombrado. */
  autoBaseName: string | null
  /** Se agregó un sufijo `(2)`, `(3)`… por compartir pareja. */
  autoSuffix: boolean
  /** El nombre automático se acortó por longitud. */
  truncated: boolean
  /** La pareja guardada ya no es válida. */
  invalidPairing: boolean
}
