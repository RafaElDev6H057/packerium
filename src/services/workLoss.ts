/**
 * Decisiones puras para proteger el trabajo en curso (Hito 11).
 *
 * La app no persiste nada: recargar, cerrar la pestaña o actualizar la PWA
 * borra archivos, nombres, emparejamientos y marcas. Estas funciones deciden
 * cuándo hay que advertir, sin depender de Vue ni del navegador.
 */

/** Texto para el diálogo nativo de `beforeunload`. */
export const BEFORE_UNLOAD_MESSAGE =
  'Tienes archivos sin enviar. Si recargas o cierras la pestaña, se perderán.'

/** Texto de confirmación antes de aplicar una actualización de la PWA. */
export const UPDATE_CONFIRMATION_MESSAGE =
  'Hay una versión nueva. Si actualizas ahora se perderá el trabajo en curso (archivos, nombres, emparejamientos y marcas). ¿Quieres actualizar de todos modos?'

/** Hay trabajo que se perdería al recargar: archivos o marcas manuales. */
export function hasWorkInProgress(
  fileCount: number,
  manualMarkCount = 0,
): boolean {
  return fileCount > 0 || manualMarkCount > 0
}

/**
 * El aviso de cierre solo se activa con archivos cargados. Las marcas manuales
 * no cuentan para `beforeunload` porque la app no puede impedir que el
 * navegador móvil ignore el diálogo; se prioriza no molestar sin archivos.
 */
export function shouldGuardBeforeUnload(fileCount: number): boolean {
  return fileCount > 0
}

/** Mensaje de `beforeunload`, o `null` si no hay nada que proteger. */
export function beforeUnloadMessage(fileCount: number): string | null {
  return shouldGuardBeforeUnload(fileCount) ? BEFORE_UNLOAD_MESSAGE : null
}

/** Antes de actualizar la PWA se confirma si hay archivos o marcas. */
export function shouldConfirmBeforeUpdate(
  fileCount: number,
  manualMarkCount = 0,
): boolean {
  return hasWorkInProgress(fileCount, manualMarkCount)
}

/** Mensaje de confirmación de actualización, o `null` si no hace falta. */
export function updateConfirmationMessage(
  fileCount: number,
  manualMarkCount = 0,
): string | null {
  return shouldConfirmBeforeUpdate(fileCount, manualMarkCount)
    ? UPDATE_CONFIRMATION_MESSAGE
    : null
}
