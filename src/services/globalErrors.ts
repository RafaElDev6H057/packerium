/**
 * Mensajes de error globales (Hito 11).
 *
 * La app muestra un aviso breve y sigue funcionando; el error real se conserva
 * en la consola. No se envía nada a ningún servidor.
 */

export const GLOBAL_ERROR_MESSAGE =
  'Algo falló. Tu trabajo sigue en pantalla si puedes continuar.'

export interface GlobalErrorDetails {
  /** Mensaje breve para la interfaz. */
  message: string
  /** Detalle técnico para la consola; `null` si no se puede extraer. */
  detail: string | null
}

/** Normaliza cualquier error a un mensaje visible y un detalle para consola. */
export function describeGlobalError(error: unknown): GlobalErrorDetails {
  let detail: string | null = null

  if (error instanceof Error) {
    detail = error.message
  } else if (typeof error === 'string') {
    detail = error
  }

  return { message: GLOBAL_ERROR_MESSAGE, detail }
}
