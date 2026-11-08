/**
 * Textos de los avisos de la PWA (Hito 11).
 *
 * No dependen de Vue para poder probarlos y reutilizarlos. El service worker
 * se registra en modo `prompt`: la app nunca recarga por su cuenta.
 */

export const UPDATE_AVAILABLE_MESSAGE =
  'Hay una versión nueva. Actualiza cuando termines tu envío.'

export const OFFLINE_READY_MESSAGE = 'Lista para funcionar sin conexión.'

/** Cada cuánto se busca una versión nueva mientras la app sigue abierta. */
export const UPDATE_CHECK_INTERVAL_MS = 60 * 60 * 1000

/** Evita consultar el servidor demasiadas veces al volver a primer plano. */
export const MIN_UPDATE_CHECK_GAP_MS = 5 * 60 * 1000
