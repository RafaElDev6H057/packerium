<script setup lang="ts">
import { useSessionStore } from '@/stores/session'
import { useWorkspaceStore } from '@/stores/workspace'

/**
 * Selector compacto del encabezado (Hito 12A). Conserva la confirmación
 * nativa al cambiar de cliente con trabajo en curso.
 */
const session = useSessionStore()
const workspace = useWorkspaceStore()

function handleChange(event: Event): void {
  const select = event.target
  if (!(select instanceof HTMLSelectElement)) {
    return
  }

  const nextId = select.value === '' ? null : select.value
  if (nextId === session.currentClientId) {
    return
  }

  if (session.hasMarks || workspace.hasFiles) {
    const confirmed = window.confirm(
      'Si cambias de cliente se reinician el checklist y los archivos cargados. ¿Quieres continuar?',
    )
    if (!confirmed) {
      select.value = session.currentClientId ?? ''
      return
    }
  }

  session.selectClient(nextId)
  // Mantiene el control sincronizado si el store rechaza el id.
  select.value = session.currentClientId ?? ''
}
</script>

<template>
  <div class="client-select">
    <label class="visually-hidden" for="client-select">Perfil de cliente</label>
    <select
      id="client-select"
      class="select client-select__select"
      :value="session.currentClientId ?? ''"
      @change="handleChange"
    >
      <option value="">Selecciona un cliente</option>
      <option v-for="client in session.clients" :key="client.id" :value="client.id">
        {{ client.name }}
      </option>
    </select>
  </div>
</template>
