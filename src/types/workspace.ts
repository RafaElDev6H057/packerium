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

/**
 * Datos del archivo original que se conservan al convertir una imagen a PDF
 * (Hito 6). Permiten deshacer la conversión sin volver a cargar el archivo.
 */
export interface WorkFileOriginalSnapshot {
  /** Archivo original del sistema. */
  file: File
  /** Extensión en minúsculas y sin punto (`"jpg"`, `"png"`). */
  extension: string
  /** Tipo MIME original. */
  mimeType: string
  /** Tamaño original en bytes. */
  size: number
  /** Tipo lógico original. */
  kind: WorkFileKind
  /** Extensión del nombre final original, con punto. */
  nameExtension: string
  /** `true` si el original era HEIC/HEIF (no convertible en este hito). */
  isHeic: boolean
}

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
   * Indica si la asignación actual la hizo la app (Hito 13), no el usuario.
   * Sirve para mostrar la insignia «Auto» y para recordar el opt-out.
   */
  autoAssigned: boolean
  /**
   * El usuario desasignó o reasignó a mano un archivo que había sido
   * auto-asignado. La app ya no vuelve a tocarlo. Se limpia al quitar el
   * archivo o reiniciar el área de trabajo.
   */
  autoAssignOptOut: boolean
  /**
   * Indica si el archivo entra al ZIP (Hito 8). Por defecto `true`, esté
   * asignado o no. Vive solo en memoria.
   */
  includedInZip: boolean
  /**
   * Orden de asignación durante la sesión. Se usa para elegir el primer archivo
   * asignado cuando un documento recibe varios (por ejemplo, dos XML).
   */
  assignmentOrder: number | null
  /**
   * Id del archivo con el que está emparejado (Hito 9), o `null` si no tiene
   * pareja. Para OSSA es la orden de compra de una remisión.
   */
  pairedWithFileId: string | null
  /**
   * Secuencia de sesión que registra cuándo se hizo el emparejamiento. Se usa
   * para asignar los sufijos `(2)`, `(3)`… de forma determinista.
   */
  pairingOrder: number | null
  /** Fecha de modificación del archivo original (se usa para duplicados). */
  lastModified: number
  /** `true` para HEIC/HEIF, que no todos los navegadores pueden mostrar. */
  isHeic: boolean
  /** Momento en que se agregó al área de trabajo. */
  addedAt: number
  /**
   * Datos del archivo original cuando este `WorkFile` representa un PDF
   * convertido (Hito 6). `null` mientras no se haya convertido.
   *
   * Mientras exista, el tamaño y el contenido que cuentan para el ZIP son los
   * del PDF; el original solo se conserva para poder deshacer.
   */
  convertedFrom: WorkFileOriginalSnapshot | null
}

/** Resultado de convertir una imagen a PDF. */
export type ImageConversionResult =
  | {
      ok: true
      fileId: string
      /** Tamaño de la imagen antes de convertir. */
      sizeBefore: number
      /** Tamaño del PDF resultante. */
      sizeAfter: number
      /** El PDF pesa más que la imagen original (aviso suave). */
      pdfIsLarger: boolean
    }
  | { ok: false; fileId: string; error: string }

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
