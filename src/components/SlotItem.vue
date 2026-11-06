<script setup lang="ts">
import { computed } from 'vue'

import type { DocumentDefinition } from '@/types/client'

const { document, count } = defineProps<{
  document: DocumentDefinition
  count: number
}>()

const emit = defineEmits<{
  toggle: [key: string]
  increment: [key: string]
  decrement: [key: string]
}>()

const statusLabel = computed(() => {
  if (count > 0) return 'Listo'
  return document.required ? 'Falta' : 'Sin marcar'
})

const statusClass = computed(() =>
  count > 0 ? 'badge--ready' : 'badge--pending',
)

const requiredLabel = computed(() =>
  document.required ? 'Requerido' : 'Opcional',
)

const countLabel = computed(() => `${count} marcado${count === 1 ? '' : 's'}`)
</script>

<template>
  <li class="slot" :class="count > 0 ? 'slot--ready' : 'slot--pending'">
    <div v-if="document.multiple" class="slot__body">
      <div class="slot__info">
        <span class="slot__label">{{ document.label }}</span>
        <span class="slot__badges">
          <span
            class="badge"
            :class="document.required ? 'badge--required' : 'badge--optional'"
          >
            {{ requiredLabel }}
          </span>
          <span class="badge">Múltiple</span>
          <span class="badge" :class="statusClass">{{ statusLabel }}</span>
        </span>
      </div>

      <div class="slot__counter">
        <button
          type="button"
          class="counter-button"
          :disabled="count === 0"
          :aria-label="`Quitar un archivo de ${document.label}`"
          @click="emit('decrement', document.key)"
        >
          −
        </button>
        <span class="slot__count" aria-live="polite">{{ countLabel }}</span>
        <button
          type="button"
          class="counter-button"
          :aria-label="`Agregar un archivo a ${document.label}`"
          @click="emit('increment', document.key)"
        >
          +
        </button>
      </div>
    </div>

    <label v-else class="slot__toggle">
      <input
        type="checkbox"
        class="slot__checkbox"
        :checked="count > 0"
        @change="emit('toggle', document.key)"
      />
      <span class="slot__info">
        <span class="slot__label">{{ document.label }}</span>
        <span class="slot__badges">
          <span
            class="badge"
            :class="document.required ? 'badge--required' : 'badge--optional'"
          >
            {{ requiredLabel }}
          </span>
          <span class="badge" :class="statusClass">{{ statusLabel }}</span>
        </span>
      </span>
    </label>
  </li>
</template>
