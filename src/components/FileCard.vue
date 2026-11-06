<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import RenameField from '@/components/RenameField.vue'
import { finalNameOf } from '@/services/naming'
import { formatFileSize } from '@/services/workspace'
import type { DocumentDefinition } from '@/types/client'
import type { WorkFile } from '@/types/workspace'

const { file, documents, renameSuggestions, hasNameCollision } = defineProps<{
  file: WorkFile
  documents: readonly DocumentDefinition[]
  renameSuggestions: readonly string[]
  hasNameCollision: boolean
}>()

const emit = defineEmits<{
  assign: [id: string, slotKey: string | null]
  remove: [id: string]
  preview: [file: WorkFile]
  rename: [id: string, baseName: string]
  restoreName: [id: string]
  addSuffix: [id: string]
}>()

const previewFailed = ref(false)
const renameOpen = ref(false)

watch(
  () => `${file.id}:${file.objectUrl ?? ''}`,
  () => {
    previewFailed.value = false
  },
)

watch(
  () => file.id,
  () => {
    renameOpen.value = false
  },
)

const finalName = computed(() => finalNameOf(file))
const nameChanged = computed(() => finalName.value !== file.originalName)

const selectedSlot = computed(() => {
  if (file.slotKey === null) {
    return ''
  }
  return documents.some((document) => document.key === file.slotKey)
    ? file.slotKey
    : ''
})

const showThumbnail = computed(
  () =>
    file.kind === 'image' &&
    !file.isHeic &&
    !previewFailed.value &&
    file.objectUrl !== null,
)

const previewNotice = computed(() => {
  if (file.kind !== 'image') {
    return ''
  }
  if (file.isHeic) {
    return 'Las fotos HEIC/HEIF pueden no verse en este navegador. El archivo se conserva tal cual.'
  }
  if (!file.objectUrl || previewFailed.value) {
    return 'No se pudo mostrar la vista previa, pero el archivo se conserva.'
  }
  return ''
})

const iconText = computed(() => {
  if (file.kind === 'pdf') return 'PDF'
  if (file.kind === 'xml') return 'XML'
  if (file.kind === 'image') return 'IMG'
  return file.extension ? file.extension.slice(0, 4).toUpperCase() : 'FILE'
})

const typeLabel = computed(() => {
  if (file.mimeType) {
    return file.mimeType
  }
  return file.extension ? file.extension.toUpperCase() : 'Archivo'
})

const sizeLabel = computed(() => formatFileSize(file.size))

function handleAssign(event: Event): void {
  const select = event.target
  if (!(select instanceof HTMLSelectElement)) {
    return
  }
  emit('assign', file.id, select.value === '' ? null : select.value)
}

function openFile(): void {
  if (!file.objectUrl) {
    return
  }
  window.open(file.objectUrl, '_blank', 'noopener,noreferrer')
}

function requestPreview(): void {
  if (showThumbnail.value) {
    emit('preview', file)
  }
}

function handleRenameSave(baseName: string): void {
  emit('rename', file.id, baseName)
  renameOpen.value = false
}

function handleRestoreName(): void {
  emit('restoreName', file.id)
  renameOpen.value = false
}
</script>

<template>
  <article class="file-card" :class="file.slotKey ? 'file-card--assigned' : ''">
    <div class="file-card__top">
      <button
        v-if="showThumbnail"
        type="button"
        class="file-card__thumb"
        :aria-label="`Ampliar ${finalName}`"
        @click="requestPreview"
      >
        <img
          :src="file.objectUrl ?? ''"
          :alt="''"
          loading="lazy"
          decoding="async"
          @error="previewFailed = true"
        />
      </button>
      <div v-else class="file-card__thumb file-card__thumb--icon" aria-hidden="true">
        {{ iconText }}
      </div>

      <div class="file-card__info">
        <p class="file-card__name">{{ finalName }}</p>
        <p class="file-card__meta">{{ typeLabel }} · {{ sizeLabel }}</p>
        <p v-if="nameChanged" class="file-card__renamed">
          Original: <span>{{ file.originalName }}</span> → Final:
          <strong>{{ finalName }}</strong>
        </p>
        <span v-if="selectedSlot" class="badge badge--ready">Asignado</span>
      </div>
    </div>

    <p v-if="previewNotice" class="file-card__notice">
      {{ previewNotice }}
    </p>

    <div v-if="hasNameCollision" class="file-card__collision" role="status">
      <p>
        El nombre final «{{ finalName }}» coincide con otro archivo del paquete.
        Ajusta el nombre o agrega un sufijo.
      </p>
      <button
        type="button"
        class="button button--ghost"
        @click="emit('addSuffix', file.id)"
      >
        Agregar sufijo (2)
      </button>
    </div>

    <RenameField
      v-if="renameOpen"
      :base-name="file.baseName"
      :name-extension="file.nameExtension"
      :original-name="file.originalName"
      :suggestions="renameSuggestions"
      @save="handleRenameSave"
      @restore="handleRestoreName"
      @cancel="renameOpen = false"
    />

    <div class="field field--compact">
      <label class="field__label" :for="`assign-${file.id}`">
        ¿Qué documento es?
      </label>
      <select
        :id="`assign-${file.id}`"
        class="select"
        :value="selectedSlot"
        @change="handleAssign"
      >
        <option value="">Sin asignar</option>
        <option
          v-for="document in documents"
          :key="document.key"
          :value="document.key"
        >
          {{ document.label }}
        </option>
      </select>
    </div>

    <div class="file-card__actions">
      <button
        v-if="showThumbnail"
        type="button"
        class="button button--ghost"
        @click="requestPreview"
      >
        Ver
      </button>
      <button
        v-if="file.kind !== 'image' && file.objectUrl"
        type="button"
        class="button button--ghost"
        @click="openFile"
      >
        Abrir
      </button>
      <button
        type="button"
        class="button button--ghost"
        :aria-expanded="renameOpen"
        @click="renameOpen = !renameOpen"
      >
        {{ renameOpen ? 'Cerrar renombrado' : 'Renombrar' }}
      </button>
      <button
        type="button"
        class="button button--danger-ghost"
        @click="emit('remove', file.id)"
      >
        Quitar
      </button>
    </div>
  </article>
</template>
