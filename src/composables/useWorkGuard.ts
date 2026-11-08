import { onBeforeUnmount, watch } from 'vue'

import { beforeUnloadMessage } from '@/services/workLoss'
import { useWorkspaceStore } from '@/stores/workspace'

/**
 * Pide confirmación al recargar o cerrar si hay archivos cargados (Hito 11).
 *
 * El listener se registra solo mientras hay archivos y se retira al quitar el
 * último o al usar «Empezar de nuevo». Algunos navegadores móviles (Chrome en
 * Android entre ellos) ignoran el texto y a veces el diálogo; es una red de
 * seguridad, no una garantía.
 */
export function useWorkGuard() {
  const workspace = useWorkspaceStore()

  function handleBeforeUnload(event: BeforeUnloadEvent): void {
    const message = beforeUnloadMessage(workspace.files.length)
    if (message === null) {
      return
    }

    event.preventDefault()
    // Chrome moderno muestra su propio texto genérico; el valor se conserva
    // para navegadores que todavía lo usan.
    event.returnValue = message
  }

  function syncListener(): void {
    window.removeEventListener('beforeunload', handleBeforeUnload)
    if (workspace.files.length > 0) {
      window.addEventListener('beforeunload', handleBeforeUnload)
    }
  }

  watch(() => workspace.files.length, syncListener, { immediate: true })

  onBeforeUnmount(() => {
    window.removeEventListener('beforeunload', handleBeforeUnload)
  })
}
