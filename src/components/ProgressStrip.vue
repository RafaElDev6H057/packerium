<script setup lang="ts">
defineProps<{
  label: string
  missingLabel: string | null
}>()

const emit = defineEmits<{
  open: []
}>()
</script>

<template>
  <button
    type="button"
    class="progress-strip"
    :aria-label="`Abrir documentos. ${label}${missingLabel ? `. ${missingLabel}` : ''}`"
    @click="emit('open')"
  >
    <span class="progress-strip__text">{{ label }}</span>
    <span v-if="missingLabel" class="progress-strip__missing">
      · {{ missingLabel }}
    </span>
  </button>
</template>
