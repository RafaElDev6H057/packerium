/**
 * Tipos del área de trabajo (Hito 3).
 *
 * El área de trabajo contiene los archivos que el usuario carga desde el
 * teléfono. Vive solo en memoria: no se persiste ni se sube a ningún servidor.
 * Cada archivo puede asignarse manualmente a un documento (slot) del cliente
 * activo; la lógica de asignación está en `services/workspace.ts` y
 * `stores/workspace.ts`.
 */

/** Tipo lógico detectado a partir del MIME y de la extensión. */
export type WorkFileKind = 'image' | 'pdf' | 'xml' | 'other'

/**
 * Origen del nombre final.
 *
 * - `original`: se conserva el nombre con el que llegó el archivo.
 * - `manual`: el usuario editó la base desde la tarjeta.
 * - `auto`: reservado para nombres derivados automáticamente (Hito 9).
 */
export type WorkFileNameOrigin = 'original' | 'manual' | 'auto'

/** Archivo cargado en el área de trabajo. */
export interface WorkFile {
  /** Identificador estable durante la sesión. */
  id: string
  /** Archivo original del sistema. Se conserva intacto. */
  file: File
  /** Nombre original tal como llegó. Nunca se modifica. */
  originalName: string
  /** Base editable del nombre final (sin extensión). */
  baseName: string
  /** Extensión fija del nombre final, con punto incluido (`".pdf"`). */
  nameExtension: string
  /** Indica si el nombre final viene del original, de una edición manual o de una regla automática. */
  nameOrigin: WorkFileNameOrigin
  /** Tipo MIME reportado por el navegador; puede venir vacío. */
  mimeType: string
  /** Tamaño en bytes. */
  size: number
  /** Extensión en minúsculas y sin punto; cadena vacía si no tiene. */
  extension: string
  /** Tipo lógico detectado. */
  kind: WorkFileKind
  /** Object URL para vista previa; `null` si no se pudo crear. */
  objectUrl: string | null
  /** `key` del documento asignado; `null` significa «sin asignar». */
  slotKey: string | null
  /**
   * Orden de asignación durante la sesión. Se usa para elegir el primer archivo
   * asignado cuando un documento recibe varios (por ejemplo, dos XML).
   */
  assignmentOrder: number | null
  /** Fecha de modificación del archivo original (se usa para duplicados). */
  lastModified: number
  /** `true` para HEIC/HEIF, que no todos los navegadores pueden mostrar. */
  isHeic: boolean
  /** Momento en que se agregó al área de trabajo. */
  addedAt: number
}

/** Datos mínimos para detectar duplicados (sin depender de `File`). */
export interface FileIdentity {
  name: string
  size: number
  lastModified: number
}

/** Resultado de agregar archivos al área de trabajo. */
export interface AddFilesResult {
  /** Archivos que sí se agregaron. */
  added: WorkFile[]
  /** Nombres que se omitieron por ser duplicados. */
  duplicates: string[]
}
