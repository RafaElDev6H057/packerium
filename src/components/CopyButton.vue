<script setup lang="ts">
import { computed } from 'vue'

import { useClipboard } from '@/composables/useClipboard'

const props = withDefaults(
  defineProps<{
    value: string
    label?: string
    copiedLabel?: string
    ariaLabel?: string
    variant?: 'primary' | 'ghost'
    disabled?: boolean
  }>(),
  {
    label: 'Copiar',
    copiedLabel: 'Copiado',
    ariaLabel: '',
    variant: 'ghost',
    disabled: false,
  },
)

const { copiedKey, error, copy } = useClipboard()

const isCopied = computed(() => copiedKey.value === 'value')
const buttonClass = computed(() =>
  props.variant === 'primary'
    ? 'button button--primary copy-button__action copy-button__action--primary'
    : 'button button--ghost copy-button__action',
)
const accessibleLabel = computed(
  () => props.ariaLabel || `${props.label}: ${props.value}`,
)

function handleCopy(): void {
  void copy(props.value, 'value')
}
</script>

<template>
  <span class="copy-button">
    <button
      type="button"
      :class="buttonClass"
      :aria-label="accessibleLabel"
      :disabled="disabled"
      @click="handleCopy"
    >
      {{ isCopied ? copiedLabel : label }}
    </button>
    <span v-if="error" class="copy-button__error" role="status">
      {{ error }}
    </span>
  </span>
</template>
