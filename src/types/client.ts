/**
 * Tipos de la configuración de clientes (`src/data/clients.json`).
 *
 * El JSON puede omitir campos: la validación normaliza los documentos
 * (`kind`, `required`, `multiple`, `isCfdiSource`) y los campos de cliente
 * que heredan de `defaults` se resuelven con `resolveClient`.
 */

/** Tipo de archivo esperado en un documento. */
export type DocumentKind = 'pdf' | 'xml' | 'image' | 'other'

/** Variables disponibles en asunto, nombre del ZIP y nombres automáticos. */
export const TEMPLATE_VARIABLES = [
  'uuidSuffix',
  'uuid',
  'rfcEmisor',
  'rfcReceptor',
  'clientName',
] as const

export type TemplateVariable = (typeof TEMPLATE_VARIABLES)[number]

/** Valores globales que heredan los clientes que no los definen. */
export interface ClientDefaults {
  /** Copia oculta. Se aplica a todos los clientes salvo que el cliente defina la suya. */
  cc: string[]
  /** Plantilla del asunto, por ejemplo `BARLET - {uuidSuffix}`. */
  subjectTemplate: string
  /** Cuerpo del correo. Vacío = solo el ZIP adjunto. */
  body: string
  /** Plantilla del nombre del ZIP, sin la extensión `.zip`. */
  zipNameTemplate: string
}

/**
 * Documento (slot) de un perfil, ya normalizado.
 *
 * `multiple` indica que el slot admite varios archivos.
 * `pairsWith` + `autoRenameTemplate` habilitan el emparejamiento
 * (por ejemplo, remisiones que se renombran a partir de una orden de compra).
 */
export interface DocumentDefinition {
  /** Identificador estable dentro del cliente (kebab-case). */
  key: string
  /** Texto visible en la interfaz. */
  label: string
  kind: DocumentKind
  required: boolean
  multiple: boolean
  /** Si es `true`, este documento es la fuente de datos del CFDI. */
  isCfdiSource: boolean
  /**
   * Si es `true`, este documento recibe el PDF cuyo nombre original coincide
   * con el UUID del CFDI (Hito 13). Debe ser de tipo `pdf` y no múltiple.
   */
  matchCfdiUuid?: boolean
  /** `key` del documento con el que se empareja (por ejemplo, `oc`). */
  pairsWith?: string
  /** Plantilla del nombre automático, por ejemplo `Remision {pairedBaseName}`. */
  autoRenameTemplate?: string
}

/** Perfil tal como se define en el JSON (con herencia pendiente de resolver). */
export interface ClientConfig {
  id: string
  name: string
  to: string[]
  cc?: string[]
  subjectTemplate?: string
  body?: string
  zipNameTemplate?: string
  showSatHelper?: boolean
  documents: DocumentDefinition[]
}

/** Perfil con los valores heredados de `defaults` ya aplicados. */
export interface ResolvedClient
  extends Omit<
    ClientConfig,
    'cc' | 'subjectTemplate' | 'body' | 'zipNameTemplate' | 'showSatHelper'
  > {
  cc: string[]
  subjectTemplate: string
  body: string
  zipNameTemplate: string
  showSatHelper: boolean
}

/** Contenido completo de `clients.json` (normalizado). */
export interface ClientsConfig {
  version: 1
  defaults: ClientDefaults
  renameSuggestions: string[]
  satVerifyUrl: string
  clients: ClientConfig[]
}
