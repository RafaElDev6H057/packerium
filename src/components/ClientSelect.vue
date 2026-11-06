<script setup lang="ts">
import { useSessionStore } from '@/stores/session'

const session = useSessionStore()

function handleChange(event: Event): void {
  const select = event.target
  if (!(select instanceof HTMLSelectElement)) {
    return
  }

  const nextId = select.value === '' ? null : select.value
  if (nextId === session.currentClientId) {
    return
  }

  if (session.hasMarks) {
    const confirmed = window.confirm(
      'Si cambias de cliente se reinicia el checklist marcado. ¿Quieres continuar?',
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
  <section class="card" aria-labelledby="client-select-title">
    <h2 id="client-select-title" class="card__title">Cliente</h2>
    <p class="card__text">Elige para quién es esta entrega.</p>

    <div class="field">
      <label class="field__label" for="client-select">Perfil de cliente</label>
      <select
        id="client-select"
        class="select"
        :value="session.currentClientId ?? ''"
        @change="handleChange"
      >
        <option value="">Selecciona un cliente</option>
        <option v-for="client in session.clients" :key="client.id" :value="client.id">
          {{ client.name }}
        </option>
      </select>
    </div>
  </section>
</template>
