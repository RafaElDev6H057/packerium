<script setup lang="ts">
import { ref } from 'vue'

import { usePwaUpdateContext } from '@/composables/usePwaUpdateContext'
import { OFFLINE_READY_MESSAGE, UPDATE_AVAILABLE_MESSAGE } from '@/services/pwa'
import { updateConfirmationMessage } from '@/services/workLoss'
import { useSessionStore } from '@/stores/session'
import { useWorkspaceStore } from '@/stores/workspace'

/**
 * Aviso discreto de actualización de la PWA (Hito 11).
 *
 * No es bloqueante: se puede posponer. Si hay archivos o marcas, «Actualizar
 * ahora» pide confirmación porque no hay persistencia y se perdería el trabajo.
 */

const workspace = useWorkspaceStore()
const session = useSessionStore()
const { needRefresh, offlineReady, updateServiceWorker } = usePwaUpdateContext()

const updating = ref(false)

async function applyUpdate(): Promise<void> {
  const confirmation = updateConfirmationMessage(
    workspace.files.length,
    session.hasMarks ? 1 : 0,
  )

  if (confirmation !== null && !window.confirm(confirmation)) {
    return
  }

  updating.value = true
  try {
    await updateServiceWorker(true)
  } finally {
    // Si la recarga no ocurre (por ejemplo, el navegador cancela), se permite
    // volver a intentarlo.
    updating.value = false
  }
}

function dismissUpdate(): void {
  needRefresh.value = false
}

function dismissOfflineReady(): void {
  offlineReady.value = false
}
</script>

<template>
  <div
    v-if="needRefresh"
    class="app-notice app-notice--info"
    role="status"
    aria-live="polite"
  >
    <p class="app-notice__text">{{ UPDATE_AVAILABLE_MESSAGE }}</p>
    <div class="app-notice__actions">
      <button
        type="button"
        class="button button--primary"
        :disabled="updating"
        @click="applyUpdate"
      >
        {{ updating ? 'Actualizando…' : 'Actualizar ahora' }}
      </button>
      <button
        type="button"
        class="button button--ghost"
        :disabled="updating"
        @click="dismissUpdate"
      >
        Después
      </button>
    </div>
  </div>

  <div
    v-else-if="offlineReady"
    class="app-notice app-notice--info"
    role="status"
    aria-live="polite"
  >
    <p class="app-notice__text">{{ OFFLINE_READY_MESSAGE }}</p>
    <div class="app-notice__actions">
      <button
        type="button"
        class="button button--ghost"
        @click="dismissOfflineReady"
      >
        Cerrar
      </button>
    </div>
  </div>
</template>
