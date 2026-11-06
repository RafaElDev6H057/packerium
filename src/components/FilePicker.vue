<script setup lang="ts">
import { ref } from 'vue'

const emit = defineEmits<{
  files: [files: File[]]
}>()

const galleryInput = ref<HTMLInputElement | null>(null)
const cameraInput = ref<HTMLInputElement | null>(null)

function openPicker(input: HTMLInputElement | null): void {
  input?.click()
}

function handleChange(event: Event): void {
  const input = event.target
  if (!(input instanceof HTMLInputElement)) {
    return
  }

  const selected = input.files ? Array.from(input.files) : []
  // Permite volver a elegir el mismo archivo después (y detectar duplicados).
  input.value = ''

  if (selected.length > 0) {
    emit('files', selected)
  }
}
</script>

<template>
  <div class="file-picker">
    <input
      ref="galleryInput"
      class="visually-hidden"
      type="file"
      multiple
      accept=".pdf,.xml,application/pdf,text/xml,application/xml,image/*"
      aria-hidden="true"
      tabindex="-1"
      @change="handleChange"
    />
    <input
      ref="cameraInput"
      class="visually-hidden"
      type="file"
      accept="image/*"
      capture="environment"
      aria-hidden="true"
      tabindex="-1"
      @change="handleChange"
    />

    <button
      type="button"
      class="button button--primary"
      @click="openPicker(galleryInput)"
    >
      Agregar archivos
    </button>
    <button
      type="button"
      class="button button--secondary"
      @click="openPicker(cameraInput)"
    >
      Tomar foto
    </button>

    <p class="hint">
      PDF, XML o imágenes. Puedes agregar archivos varias veces; nada se sube a
      internet.
    </p>
  </div>
</template>
