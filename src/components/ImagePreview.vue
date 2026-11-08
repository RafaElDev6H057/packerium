<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue'

import { finalNameOf } from '@/services/naming'
import type { WorkFile } from '@/types/workspace'

const { file, displayName } = defineProps<{
  file: WorkFile
  /** Nombre final ya resuelto (puede venir del emparejamiento). */
  displayName?: string
}>()

const emit = defineEmits<{
  close: []
}>()

let previousOverflow = ''

function handleKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape') {
    emit('close')
  }
}

onMounted(() => {
  previousOverflow = document.body.style.overflow
  document.body.style.overflow = 'hidden'
  window.addEventListener('keydown', handleKeydown)
})

onBeforeUnmount(() => {
  document.body.style.overflow = previousOverflow
  window.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
  <Teleport to="body">
    <div
      class="image-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="image-modal-title"
      @click.self="emit('close')"
    >
      <div class="image-modal__panel">
        <p id="image-modal-title" class="image-modal__title">
          {{ displayName ?? finalNameOf(file) }}
        </p>
        <img
          v-if="file.objectUrl"
          class="image-modal__image"
          :src="file.objectUrl"
          :alt="displayName ?? finalNameOf(file)"
        />
        <button
          type="button"
          class="button button--primary image-modal__close"
          @click="emit('close')"
        >
          Cerrar
        </button>
      </div>
    </div>
  </Teleport>
</template>
