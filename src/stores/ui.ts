import { defineStore } from 'pinia'
import { ref, watch } from 'vue'

import { useSessionStore } from '@/stores/session'

/**
 * Estado **visual** de los paneles del Hito 12A.
 *
 * No se persiste y no contiene datos de negocio: solo qué panel está abierto.
 * Se reinicia con «Empezar de nuevo» y se cierra al cambiar de cliente.
 */
export type PanelId =
  | 'menu'
  | 'documents'
  | 'email'
  | 'xml'
  | 'xmlSat'
  | 'zip'
  | 'pairing'

/** Marca propia en `history.state` para el botón Atrás de Android. */
const HISTORY_KEY = '__packeriumPanel'
const HISTORY_TOKEN = `${Date.now()}-${Math.random().toString(36).slice(2)}`

function historyAvailable(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.history !== 'undefined' &&
    typeof window.history.pushState === 'function'
  )
}

function isOurHistoryEntry(): boolean {
  if (!historyAvailable()) {
    return false
  }
  try {
    const state = window.history.state as Record<string, unknown> | null
    return state?.[HISTORY_KEY] === HISTORY_TOKEN
  } catch {
    return false
  }
}

let scrollLocked = false
let previousBodyOverflow = ''

function lockBodyScroll(): void {
  if (typeof document === 'undefined' || scrollLocked) {
    return
  }
  previousBodyOverflow = document.body.style.overflow
  document.body.style.overflow = 'hidden'
  scrollLocked = true
}

function unlockBodyScroll(): void {
  if (typeof document === 'undefined' || !scrollLocked) {
    return
  }
  document.body.style.overflow = previousBodyOverflow
  scrollLocked = false
}

export const useUiStore = defineStore('ui', () => {
  const session = useSessionStore()

  const activePanel = ref<PanelId | null>(null)

  function pushHistoryEntry(): void {
    if (!historyAvailable() || isOurHistoryEntry()) {
      return
    }
    try {
      const current = window.history.state
      const base =
        current && typeof current === 'object'
          ? (current as Record<string, unknown>)
          : {}
      window.history.pushState({ ...base, [HISTORY_KEY]: HISTORY_TOKEN }, '')
    } catch {
      // Sin historial disponible el panel sigue funcionando con el botón Cerrar.
    }
  }

  function removeHistoryEntry(): void {
    if (!isOurHistoryEntry()) {
      return
    }
    try {
      window.history.back()
    } catch {
      // Si el navegador no lo permite, no se bloquea el cierre del panel.
    }
  }

  function openPanel(panel: PanelId): void {
    if (activePanel.value === panel) {
      return
    }
    // Solo se agrega una entrada al pasar de «ningún panel» a «panel abierto».
    if (activePanel.value === null) {
      pushHistoryEntry()
      lockBodyScroll()
    }
    activePanel.value = panel
  }

  function closePanel(): void {
    if (activePanel.value === null) {
      return
    }
    activePanel.value = null
    unlockBodyScroll()
    removeHistoryEntry()
  }

  function togglePanel(panel: PanelId): void {
    if (activePanel.value === panel) {
      closePanel()
      return
    }
    openPanel(panel)
  }

  /** Cierra el panel abierto sin tocar el historial (lo usa el popstate). */
  function closeFromHistory(): void {
    if (activePanel.value === null) {
      return
    }
    activePanel.value = null
    unlockBodyScroll()
  }

  /** Reinicio visual: cierra el panel y limpia su entrada del historial. */
  function reset(): void {
    closePanel()
  }

  // Cambiar de cliente cierra el panel abierto; el estado visual no se mezcla
  // entre perfiles.
  watch(
    () => session.currentClientId,
    () => {
      closePanel()
    },
  )

  return {
    activePanel,
    openPanel,
    closePanel,
    togglePanel,
    closeFromHistory,
    reset,
  }
})
