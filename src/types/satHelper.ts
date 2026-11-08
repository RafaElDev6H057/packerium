/**
 * Tipos de la ayuda para la consulta del SAT (Hito 10).
 *
 * La ayuda solo muestra datos que el usuario ya tiene en el XML y un enlace al
 * portal. No automatiza el captcha ni envía documentos a ningún servidor.
 */

/** Datos del CFDI que se copian al portal del SAT. */
export type SatHelperFieldKey = 'uuid' | 'rfcEmisor' | 'rfcReceptor'

/** Un campo copiable de la ayuda. `value` es `null` si no se pudo leer. */
export interface SatHelperField {
  key: SatHelperFieldKey
  /** Texto visible del campo. */
  label: string
  /** Texto del botón de copiar. */
  copyLabel: string
  /** Valor extraído del XML, o `null` si no está disponible. */
  value: string | null
}

/** Configuración mínima que necesita la ayuda (subconjunto de `clients.json`). */
export interface SatHelperConfig {
  satVerifyUrl: string
}

/** Estado completo que consume el componente `SatHelper.vue`. */
export interface SatHelperState {
  /** Solo es `true` cuando el perfil activo declara `showSatHelper`. */
  visible: boolean
  /** URL https válida del portal, o `null` si la configuración no sirve. */
  url: string | null
  /** Aviso claro cuando `url` es `null`. */
  urlError: string | null
  /** Folio fiscal, RFC emisor y RFC receptor, con su valor o `null`. */
  fields: SatHelperField[]
  /** `true` cuando hay datos de un XML válido asignado. */
  hasCfdi: boolean
  /** Aviso para cargar el XML cuando `hasCfdi` es `false`. */
  emptyMessage: string | null
  /** Guía breve en pasos para completar la consulta. */
  steps: string[]
}
