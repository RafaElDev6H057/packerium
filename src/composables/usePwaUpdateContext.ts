import { inject, provide, type InjectionKey } from 'vue'

import { usePwaUpdate } from '@/composables/usePwaUpdate'

/**
 * Comparte una sola instancia de `usePwaUpdate` entre el aviso de la PWA y el
 * panel «Menú» (Hito 12A). Así «Buscar actualización» reutiliza la misma
 * comprobación y no se registra dos veces el service worker.
 */
type PwaUpdateContext = ReturnType<typeof usePwaUpdate>

const pwaUpdateKey: InjectionKey<PwaUpdateContext> = Symbol('pwaUpdate')

export function providePwaUpdate(): PwaUpdateContext {
  const pwa = usePwaUpdate()
  provide(pwaUpdateKey, pwa)
  return pwa
}

export function usePwaUpdateContext(): PwaUpdateContext {
  const pwa = inject(pwaUpdateKey, null)
  if (!pwa) {
    throw new Error(
      'usePwaUpdateContext() debe usarse dentro de un componente que llame a providePwaUpdate().',
    )
  }
  return pwa
}
