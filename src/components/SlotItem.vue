<script setup lang="ts">
import { computed } from 'vue'

import { isSlotReady } from '@/services/workspace'
import { usePairingStore } from '@/stores/pairing'
import type { DocumentDefinition } from '@/types/client'
import type { WorkFile } from '@/types/workspace'

const pairing = usePairingStore()

const { document, manualCount, assignedCount, files } = defineProps<{
  document: DocumentDefinition
  manualCount: number
  assignedCount: number
  files: readonly WorkFile[]
}>()

const emit = defineEmits<{
  toggle: [key: string]
  increment: [key: string]
  decrement: [key: string]
}>()

const ready = computed(() => isSlotReady(manualCount, assignedCount))

const statusLabel = computed(() => {
  if (ready.value) {
    return 'Listo'
  }
  return document.required ? 'Falta' : 'Sin archivo'
})

const statusClass = computed(() =>
  ready.value ? 'badge--ready' : 'badge--pending',
)

const requiredLabel = computed(() =>
  document.required ? 'Requerido' : 'Opcional',
)

const assignedLabel = computed(() => {
  const count = assignedCount
  return `${count} ${count === 1 ? 'archivo' : 'archivos'}`
})

const manualLabel = computed(() => {
  const count = manualCount
  return `${count} ${count === 1 ? 'marca manual' : 'marcas manuales'}`
})

const countLabel = computed(() => {
  if (assignedCount === 0 && manualCount === 0) {
    return 'Sin archivos'
  }
  if (manualCount === 0) {
    return assignedLabel.value
  }
  if (assignedCount === 0) {
    return manualLabel.value
  }
  return `${assignedLabel.value} · ${manualLabel.value}`
})

const duplicateWarning = computed(() => {
  if (document.multiple || assignedCount <= 1) {
    return ''
  }
  return `Este documento espera un solo archivo y tiene ${assignedCount} asignados. Puedes continuar, pero revisa el paquete.`
})

function fileIcon(file: WorkFile): string {
  if (file.kind === 'pdf') return 'PDF'
  if (file.kind === 'xml') return 'XML'
  if (file.kind === 'image') return 'IMG'
  return 'FILE'
}

function fileDisplayName(file: WorkFile): string {
  return pairing.displayName(file)
}
</script>

<template>
  <li class="slot" :class="ready ? 'slot--ready' : 'slot--pending'">
    <div class="slot__body">
      <div class="slot__info">
        <span class="slot__label">{{ document.label }}</span>
        <span class="slot__badges">
          <span
            class="badge"
            :class="document.required ? 'badge--required' : 'badge--optional'"
          >
            {{ requiredLabel }}
          </span>
          <span v-if="document.multiple" class="badge">Múltiple</span>
          <span class="badge" :class="statusClass">{{ statusLabel }}</span>
        </span>
      </div>

      <ul v-if="files.length" class="slot__files">
        <li v-for="file in files" :key="file.id" class="slot__file">
          <span class="slot__file-icon" aria-hidden="true">{{ fileIcon(file) }}</span>
          <span class="slot__file-name">{{ fileDisplayName(file) }}</span>
        </li>
      </ul>
      <p v-else class="slot__no-files">Sin archivos asignados.</p>

      <p v-if="duplicateWarning" class="slot__warning">
        {{ duplicateWarning }}
      </p>

      <div v-if="document.multiple" class="slot__counter">
        <div class="slot__counter-buttons">
          <button
            type="button"
            class="counter-button"
            :disabled="manualCount === 0"
            :aria-label="`Quitar una marca manual de ${document.label}`"
            @click="emit('decrement', document.key)"
          >
            −
          </button>
          <button
            type="button"
            class="counter-button"
            :aria-label="`Agregar una marca manual a ${document.label}`"
            @click="emit('increment', document.key)"
          >
            +
          </button>
        </div>
        <div class="slot__count">
          <span aria-live="polite">{{ countLabel }}</span>
          <span class="slot__count-sub">Las marcas manuales son para documentos sin archivo.</span>
        </div>
      </div>

      <label v-else class="slot__manual">
        <input
          type="checkbox"
          class="slot__checkbox"
          :checked="manualCount > 0"
          @change="emit('toggle', document.key)"
        />
        <span>Marcar como listo sin archivo</span>
      </label>
    </div>
  </li>
</template>
