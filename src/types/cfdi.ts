/**
 * Tipos de la lectura de CFDI (Hito 5).
 *
 * El parseo vive en `services/cfdi.ts` y no depende de Vue ni de Pinia. Los
 * datos solo contienen lo necesario para armar el asunto, el nombre del ZIP y
 * la ayuda del SAT; nunca se persisten ni se envían a un servidor.
 */

/** Datos extraídos de un CFDI. El UUID es obligatorio; los RFC pueden faltar. */
export interface CfdiData {
  /** UUID completo tal como viene en el timbre fiscal. */
  uuid: string
  /** Parte del UUID después del último guion. */
  uuidSuffix: string
  /** RFC del emisor, o `null` si no se pudo leer. */
  rfcEmisor: string | null
  /** RFC del receptor, o `null` si no se pudo leer. */
  rfcReceptor: string | null
}

/** Resultado del parseo: nunca lanza excepciones. */
export type CfdiParseResult =
  | {
      ok: true
      data: CfdiData
      warnings: string[]
    }
  | {
      ok: false
      error: string
    }
