import { defineStore } from 'pinia'
import { ref } from 'vue'

import { GLOBAL_ERROR_MESSAGE } from '@/services/globalErrors'

/** Tiempo que un aviso informativo permanece en pantalla. */
export const INFO_NOTICE_DURATION_MS = 8000

/**
 * Avisos globales de la sesión (Hito 11 y Hito 13).
 *
 * El error se muestra una sola vez y se puede cerrar a mano. Los avisos
 * informativos (por ejemplo, la auto-asignación) son uno por evento, se pueden
 * descartar y se limpian solos después de unos segundos.
 */
export const useNoticesStore = defineStore('notices', () => {
  const globalError = ref<string | null>(null)
  const notice = ref<string | null>(null)

  let errorTimer: ReturnType<typeof setTimeout> | null = null
  let noticeTimer: ReturnType<typeof setTimeout> | null = null

  function clearErrorTimer(): void {
    if (errorTimer !== null) {
      clearTimeout(errorTimer)
      errorTimer = null
    }
  }

  function clearNoticeTimer(): void {
    if (noticeTimer !== null) {
      clearTimeout(noticeTimer)
      noticeTimer = null
    }
  }

  function reportGlobalError(message = GLOBAL_ERROR_MESSAGE): void {
    globalError.value = message
    clearErrorTimer()
    errorTimer = setTimeout(() => {
      globalError.value = null
      errorTimer = null
    }, 12000)
  }

  function dismissGlobalError(): void {
    clearErrorTimer()
    globalError.value = null
  }

  /** Muestra un aviso informativo no bloqueante y lo oculta solo. */
  function notify(message: string): void {
    notice.value = message
    clearNoticeTimer()
    noticeTimer = setTimeout(() => {
      notice.value = null
      noticeTimer = null
    }, INFO_NOTICE_DURATION_MS)
  }

  function dismissNotice(): void {
    clearNoticeTimer()
    notice.value = null
  }

  return {
    globalError,
    notice,
    reportGlobalError,
    dismissGlobalError,
    notify,
    dismissNotice,
  }
})
