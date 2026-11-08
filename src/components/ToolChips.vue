<script setup lang="ts">
import type { ToolChip, ToolChipId } from '@/services/uiSummary'

defineProps<{
  chips: readonly ToolChip[]
  activePanel: string | null
}>()

const emit = defineEmits<{
  open: [id: ToolChipId]
}>()

function accessibleLabel(chip: ToolChip): string {
  if (chip.badgeLabel) {
    return `${chip.label}. ${chip.badgeLabel}`
  }
  if (chip.hint) {
    return `${chip.label}. ${chip.hint}`
  }
  return chip.label
}
</script>

<template>
  <nav class="tool-chips" aria-label="Herramientas de la entrega">
    <button
      v-for="chip in chips"
      :key="chip.id"
      type="button"
      class="tool-chip"
      :class="{
        'tool-chip--active': activePanel === chip.id,
        'tool-chip--danger': chip.badge === 'danger',
        'tool-chip--warning': chip.badge === 'warning',
      }"
      :aria-expanded="activePanel === chip.id"
      :aria-label="accessibleLabel(chip)"
      @click="emit('open', chip.id)"
    >
      <span class="tool-chip__label">
        {{ chip.label }}
        <span
          v-if="chip.badge"
          class="tool-chip__badge"
          :class="`tool-chip__badge--${chip.badge}`"
          aria-hidden="true"
        ></span>
      </span>
      <span v-if="chip.hint" class="tool-chip__hint">{{ chip.hint }}</span>
    </button>
  </nav>
</template>
