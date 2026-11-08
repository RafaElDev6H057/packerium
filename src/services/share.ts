/**
 * Compartir el ZIP con la Web Share API (Hito 8).
 *
 * Servicio sin dependencias de Vue. El `navigator` se puede inyectar para
 * probar las decisiones sin un navegador real. El cuerpo del correo es solo el
 * ZIP: se comparte el archivo y el asunto, sin `text`.
 */

export type ShareOutcome =
  | 'shared'
  | 'cancelled'
  | 'not-allowed'
  | 'unsupported'
  | 'error'

/** Subconjunto de `Navigator` que usa la app. */
export interface ShareNavigator {
  canShare?: (data?: ShareData) => boolean
  share?: (data?: ShareData) => Promise<void>
}

/** Archivo ficticio para comprobar `canShare` antes de generar el ZIP. */
export function createShareProbeFile(): File {
  return new File([new Uint8Array([0])], 'paquete.zip', {
    type: 'application/zip',
  })
}

function resolveNavigator(nav?: ShareNavigator): ShareNavigator | null {
  if (nav) {
    return nav
  }
  if (typeof navigator === 'undefined') {
    return null
  }
  return navigator as unknown as ShareNavigator
}

function canShareWith(target: ShareNavigator, file: File): boolean {
  try {
    return target.canShare?.({ files: [file] }) ?? false
  } catch {
    return false
  }
}

/**
 * Comprueba si el navegador puede compartir el archivo.
 *
 * Devuelve `false` si faltan `share`/`canShare` o si `canShare` lanza o niega
 * el archivo.
 */
export function canShareZip(file: File, nav?: ShareNavigator): boolean {
  const target = resolveNavigator(nav)
  if (
    !target ||
    typeof target.share !== 'function' ||
    typeof target.canShare !== 'function'
  ) {
    return false
  }

  return canShareWith(target, file)
}

/**
 * Abre el menú del sistema con el ZIP adjunto.
 *
 * - `AbortError` (el usuario cancela) no es un error visible.
 * - `NotAllowedError` (falta activación del usuario, p. ej. porque hubo que
 *   generar el ZIP primero) se informa como «vuelve a tocar Compartir».
 */
export async function shareZipFile(
  file: File,
  title: string,
  nav?: ShareNavigator,
): Promise<ShareOutcome> {
  const target = resolveNavigator(nav)
  if (
    !target ||
    typeof target.share !== 'function' ||
    typeof target.canShare !== 'function'
  ) {
    return 'unsupported'
  }

  if (!canShareWith(target, file)) {
    return 'unsupported'
  }

  try {
    await target.share({ files: [file], title })
    return 'shared'
  } catch (error) {
    const name = error instanceof Error ? error.name : ''
    if (name === 'AbortError') {
      return 'cancelled'
    }
    if (name === 'NotAllowedError') {
      return 'not-allowed'
    }
    return 'error'
  }
}
