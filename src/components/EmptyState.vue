<script setup lang="ts">
/**
 * Estado vacío breve y reutilizable (Hito 12B).
 *
 * Solo texto e ícono SVG en línea: sin librerías ni imágenes pesadas.
 * Se usa cuando no hay cliente y cuando la entrega todavía no tiene archivos.
 */
withDefaults(
  defineProps<{
    title: string
    text?: string
    /** Ícono: una carpeta de archivos o una persona/cliente. */
    kind?: 'files' | 'client'
  }>(),
  { text: '', kind: 'files' },
)
</script>

<template>
  <div class="empty-state">
    <svg
      class="empty-state__icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <template v-if="kind === 'client'">
        <circle cx="12" cy="8" r="3.25" />
        <path d="M5.5 19a6.5 6.5 0 0 1 13 0" />
      </template>
      <template v-else>
        <path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H10l2 2h5.5A2.5 2.5 0 0 1 20 9.5v8A2.5 2.5 0 0 1 17.5 20h-11A2.5 2.5 0 0 1 4 17.5z" />
        <path d="M8 13.5h8" />
      </template>
    </svg>
    <p class="empty-state__title">{{ title }}</p>
    <p v-if="text" class="empty-state__text">{{ text }}</p>
  </div>
</template>
