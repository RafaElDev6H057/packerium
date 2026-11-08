import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useRegisterSW } from 'virtual:pwa-register/vue'

import {
  MIN_UPDATE_CHECK_GAP_MS,
  UPDATE_CHECK_INTERVAL_MS,
} from '@/services/pwa'

/**
 * Registro del service worker en modo `prompt` (Hito 11).
 *
 * `useRegisterSW` avisa cuando hay una versión esperando (`needRefresh`) y
 * cuando la app quedó lista para usarse sin conexión (`offlineReady`). La app
 * nunca recarga por su cuenta: el usuario decide con «Actualizar ahora».
 *
 * Además se busca una versión nueva al volver a primer plano y cada hora, sin
 * interrumpir ni recargar nada.
 */
export function usePwaUpdate() {
  const registration = ref<ServiceWorkerRegistration | null>(null)

  const { needRefresh, offlineReady, updateServiceWorker } = useRegisterSW({
    immediate: true,
    onRegisteredSW(_swUrl, swRegistration) {
      registration.value = swRegistration ?? null
      // Primera comprobación en cuanto el service worker queda registrado.
      checkForUpdate(true)
    },
  })

  let intervalId: number | null = null
  let lastCheckAt = 0

  /**
   * Pide al navegador que revise si hay un service worker nuevo. No activa ni
   * recarga nada: si hay versión nueva, Workbox dispara `needRefresh`.
   */
  function checkForUpdate(force = false): void {
    const current = registration.value
    if (!current) {
      return
    }
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      return
    }

    const now = Date.now()
    if (!force && now - lastCheckAt < MIN_UPDATE_CHECK_GAP_MS) {
      return
    }
    lastCheckAt = now

    void current.update().catch(() => {
      // Sin conexión o servidor no disponible: se reintenta en la próxima vuelta.
    })
  }

  function handleVisibilityChange(): void {
    if (document.visibilityState === 'visible') {
      checkForUpdate()
    }
  }

  onMounted(() => {
    document.addEventListener('visibilitychange', handleVisibilityChange)
    intervalId = window.setInterval(
      () => checkForUpdate(),
      UPDATE_CHECK_INTERVAL_MS,
    )
  })

  onBeforeUnmount(() => {
    document.removeEventListener('visibilitychange', handleVisibilityChange)
    if (intervalId !== null) {
      window.clearInterval(intervalId)
      intervalId = null
    }
  })

  return {
    needRefresh,
    offlineReady,
    updateServiceWorker,
    checkForUpdate,
  }
}
