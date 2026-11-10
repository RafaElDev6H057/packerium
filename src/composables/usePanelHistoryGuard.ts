import { onBeforeUnmount, onMounted } from 'vue'

import { useUiStore } from '@/stores/ui'

/**
 * Escucha el botón Atrás de Android para cerrar el panel abierto en lugar de
 * salir de la app. La entrada de historial la maneja `stores/ui.ts`, que evita
 * duplicarla y la retira al cerrar con el botón o el scrim.
 */
export function usePanelHistoryGuard(): void {
  const ui = useUiStore()

  function handlePopState(): void {
    ui.closeFromHistory()
  }

  onMounted(() => {
    if (typeof window !== 'undefined') {
      window.addEventListener('popstate', handlePopState)
    }
  })

  onBeforeUnmount(() => {
    if (typeof window !== 'undefined') {
      window.removeEventListener('popstate', handlePopState)
    }
  })
}
