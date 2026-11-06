import { computed, getCurrentInstance, onBeforeUnmount, ref } from 'vue'

/**
 * Copiado al portapapeles con respaldo para contextos no seguros (Hito 5).
 *
 * `navigator.clipboard` solo existe en HTTPS/localhost. Si falla o no está
 * disponible, se usa un `textarea` temporal con `document.execCommand('copy')`.
 * El composable evita confirmaciones eternas: la marca «Copiado» se limpia
 * sola después de unos segundos.
 */

/** Copia con la API moderna y, si falla, con el respaldo del DOM. */
export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (
      typeof navigator !== 'undefined' &&
      typeof navigator.clipboard?.writeText === 'function'
    ) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // Se intenta el respaldo aunque la API exista pero falle.
  }

  return copyWithTextarea(text)
}

function copyWithTextarea(text: string): boolean {
  if (typeof document === 'undefined' || !document.body) {
    return false
  }

  let textarea: HTMLTextAreaElement | null = null
  try {
    textarea = document.createElement('textarea')
    textarea.value = text
    textarea.setAttribute('readonly', '')
    textarea.style.position = 'fixed'
    textarea.style.top = '0'
    textarea.style.left = '0'
    textarea.style.width = '1px'
    textarea.style.height = '1px'
    textarea.style.opacity = '0'
    textarea.style.pointerEvents = 'none'
    document.body.appendChild(textarea)
    textarea.focus()
    textarea.select()
    textarea.setSelectionRange(0, textarea.value.length)

    return (
      typeof document.execCommand === 'function' &&
      document.execCommand('copy')
    )
  } catch {
    return false
  } finally {
    textarea?.remove()
  }
}

export interface UseClipboardOptions {
  /** Milisegundos que dura la confirmación «Copiado». */
  resetDelay?: number
}

/**
 * Estado de copiado reutilizable por varios botones.
 *
 * `copiedKey` identifica la última copia exitosa; cada botón puede comparar su
 * propia clave para mostrar «Copiado».
 */
export function useClipboard(options: UseClipboardOptions = {}) {
  const { resetDelay = 2000 } = options

  const copiedKey = ref<string | null>(null)
  const error = ref<string | null>(null)
  const copied = computed(() => copiedKey.value !== null)

  let timer: ReturnType<typeof setTimeout> | null = null
  let disposed = false

  function clearTimer(): void {
    if (timer !== null) {
      clearTimeout(timer)
      timer = null
    }
  }

  function clear(): void {
    clearTimer()
    copiedKey.value = null
    error.value = null
  }

  function scheduleReset(): void {
    clearTimer()
    timer = setTimeout(() => {
      timer = null
      copiedKey.value = null
      error.value = null
    }, resetDelay)
  }

  async function copy(text: string, key = 'default'): Promise<boolean> {
    clearTimer()
    error.value = null

    const success = await copyTextToClipboard(text)
    if (disposed) {
      return success
    }

    if (success) {
      copiedKey.value = key
      error.value = null
    } else {
      copiedKey.value = null
      error.value =
        'No se pudo copiar. Mantén presionado el dato para copiarlo a mano.'
    }

    scheduleReset()
    return success
  }

  if (getCurrentInstance()) {
    onBeforeUnmount(() => {
      disposed = true
      clearTimer()
    })
  }

  return { copiedKey, copied, error, copy, clear }
}
