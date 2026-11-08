import { defineStore } from 'pinia'
import { ref } from 'vue'

import { GLOBAL_ERROR_MESSAGE } from '@/services/globalErrors'

/**
 * Avisos globales de la sesión (Hito 11).
 *
 * El error se muestra una sola vez y se puede cerrar a mano. Se limpia solo
 * después de unos segundos para no tapar la pantalla indefinidamente.
 */
export const useNoticesStore = defineStore('notices', () => {
  const globalError = ref<string | null>(null)

  let timer: ReturnType<typeof setTimeout> | null = null

  function clearTimer(): void {
    if (timer !== null) {
      clearTimeout(timer)
      timer = null
    }
  }

  function reportGlobalError(message = GLOBAL_ERROR_MESSAGE): void {
    globalError.value = message
    clearTimer()
    timer = setTimeout(() => {
      globalError.value = null
      timer = null
    }, 12000)
  }

  function dismissGlobalError(): void {
    clearTimer()
    globalError.value = null
  }

  return { globalError, reportGlobalError, dismissGlobalError }
})
