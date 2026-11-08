<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import RenameField from '@/components/RenameField.vue'
import {
  conversionUnavailableReason,
  isConvertibleImage,
} from '@/services/imageToPdf'
import { MAX_BASE_NAME_LENGTH, finalNameOf } from '@/services/naming'
import { formatFileSize } from '@/services/workspace'
import type { DocumentDefinition } from '@/types/client'
import type { PairingCardContext, PairingOption } from '@/types/pairing'
import type { WorkFile } from '@/types/workspace'

const {
  file,
  documents,
  renameSuggestions,
  hasNameCollision,
  isConverting = false,
  conversionBusy = false,
  conversionError = '',
  included = true,
  displayName,
  pairingContext = null,
} = defineProps<{
  file: WorkFile
  documents: readonly DocumentDefinition[]
  renameSuggestions: readonly string[]
  hasNameCollision: boolean
  isConverting?: boolean
  conversionBusy?: boolean
  conversionError?: string
  included?: boolean
  /** Nombre final ya resuelto (puede venir del emparejamiento). */
  displayName?: string
  /** Datos de emparejamiento; `null` si el documento no lo usa. */
  pairingContext?: PairingCardContext | null
}>()

const emit = defineEmits<{
  assign: [id: string, slotKey: string | null]
  remove: [id: string]
  preview: [file: WorkFile]
  rename: [id: string, baseName: string]
  restoreName: [id: string]
  addSuffix: [id: string]
  convert: [id: string]
  undoConversion: [id: string]
  toggleIncluded: [id: string, included: boolean]
  pair: [sourceId: string, targetId: string | null]
  useAutoName: [id: string]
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

const finalName = computed(() => displayName ?? finalNameOf(file))
const nameChanged = computed(() => finalName.value !== file.originalName)

/** Al renombrar, se parte del nombre automático visible si está activo. */
const renameBaseName = computed(() =>
  pairingContext?.isAuto && pairingContext.autoBaseName
    ? pairingContext.autoBaseName
    : file.baseName,
)

const selectedPairingOption = computed<PairingOption | null>(() => {
  const targetId = pairingContext?.pairedWithFileId
  if (!targetId) {
    return null
  }
  return (
    pairingContext?.options.find((option) => option.id === targetId) ?? null
  )
})

function pairingIcon(option: PairingOption): string {
  if (option.kind === 'pdf') return 'PDF'
  if (option.kind === 'xml') return 'XML'
  if (option.kind === 'image') return 'IMG'
  return 'FILE'
}

function hasPairingThumbnail(option: PairingOption): boolean {
  return (
    option.kind === 'image' && !option.isHeic && option.objectUrl !== null
  )
}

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

const canConvert = computed(() => isConvertibleImage(file))
const conversionNotice = computed(() => conversionUnavailableReason(file))
const converted = computed(() => file.convertedFrom !== null)
const originalSize = computed(() => file.convertedFrom?.size ?? 0)
const conversionSizeLabel = computed(() =>
  converted.value
    ? `${formatFileSize(originalSize.value)} → ${formatFileSize(file.size)}`
    : '',
)
const pdfIsLarger = computed(
  () => converted.value && file.size > originalSize.value,
)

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

function handleConvert(): void {
  if (isConverting || conversionBusy) {
    return
  }
  emit('convert', file.id)
}

function handleInclude(event: Event): void {
  const target = event.target
  if (!(target instanceof HTMLInputElement)) {
    return
  }
  emit('toggleIncluded', file.id, target.checked)
}

function handlePair(event: Event): void {
  const select = event.target
  if (!(select instanceof HTMLSelectElement)) {
    return
  }
  emit('pair', file.id, select.value === '' ? null : select.value)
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
        <p v-if="converted" class="file-card__conversion">
          <span class="badge badge--ready">Convertido a PDF</span>
          <span class="file-card__sizes">{{ conversionSizeLabel }}</span>
        </p>
        <p v-if="nameChanged" class="file-card__renamed">
          Original: <span>{{ file.originalName }}</span> → Final:
          <strong>{{ finalName }}</strong>
        </p>
        <span v-if="selectedSlot" class="badge badge--ready">Asignado</span>
        <span v-else class="badge badge--pending">Sin asignar</span>
        <span v-if="pairingContext?.isAuto" class="badge">Nombre automático</span>
        <span v-if="!included" class="badge badge--pending">Fuera del ZIP</span>
      </div>
    </div>

    <p v-if="previewNotice" class="file-card__notice">
      {{ previewNotice }}
    </p>

    <p v-if="conversionNotice" class="file-card__notice">
      {{ conversionNotice }}
    </p>

    <p v-if="pdfIsLarger" class="file-card__notice">
      El PDF pesa más que la imagen original. Aun así se enviará solo el PDF.
    </p>

    <p v-if="conversionError" class="file-card__conversion-error" role="alert">
      {{ conversionError }}
    </p>

    <p
      v-if="pairingContext?.invalidPairing"
      class="file-card__notice"
      role="status"
    >
      La pareja guardada ya no está disponible. El nombre volvió a su base
      original.
    </p>

    <p
      v-if="pairingContext?.isAuto && pairingContext.autoSuffix"
      class="file-card__notice"
      role="status"
    >
      El sufijo se agregó automáticamente porque hay varios archivos
      emparejados con el mismo elemento de «{{ pairingContext.targetLabel }}».
    </p>

    <p
      v-if="pairingContext?.isAuto && pairingContext.truncated"
      class="file-card__notice"
      role="status"
    >
      El nombre automático se acortó para respetar el límite de
      {{ MAX_BASE_NAME_LENGTH }} caracteres.
    </p>

    <div
      v-if="
        pairingContext &&
        pairingContext.pairedWithFileId &&
        !pairingContext.invalidPairing &&
        !pairingContext.isAuto
      "
      class="file-card__pairing-note"
      role="status"
    >
      <p v-if="file.nameOrigin === 'manual'">
        Nombre editado a mano; ya no sigue a «{{ pairingContext.targetLabel }}».
      </p>
      <p v-else>
        Nombre restaurado; no sigue a «{{ pairingContext.targetLabel }}».
      </p>
      <button
        type="button"
        class="button button--ghost"
        @click="emit('useAutoName', file.id)"
      >
        Usar nombre automático
      </button>
    </div>

    <div v-if="isConverting" class="file-card__progress" role="status">
      <span class="file-card__spinner" aria-hidden="true"></span>
      Convirtiendo a PDF…
    </div>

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
      :base-name="renameBaseName"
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
        :disabled="isConverting"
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

    <div v-if="pairingContext" class="field field--compact">
      <label class="field__label" :for="`pair-${file.id}`">
        Emparejar con: {{ pairingContext.targetLabel }}
      </label>
      <select
        :id="`pair-${file.id}`"
        class="select"
        :value="pairingContext.pairedWithFileId ?? ''"
        :disabled="isConverting"
        @change="handlePair"
      >
        <option value="">Sin emparejar</option>
        <option
          v-for="option in pairingContext.options"
          :key="option.id"
          :value="option.id"
        >
          {{ pairingIcon(option) }} · {{ option.name }}
        </option>
      </select>

      <div v-if="selectedPairingOption" class="pairing-preview">
        <img
          v-if="hasPairingThumbnail(selectedPairingOption)"
          class="pairing-preview__thumb"
          :src="selectedPairingOption.objectUrl ?? ''"
          alt=""
          loading="lazy"
          decoding="async"
        />
        <span v-else class="pairing-preview__icon" aria-hidden="true">
          {{ pairingIcon(selectedPairingOption) }}
        </span>
        <span class="pairing-preview__name">
          {{ selectedPairingOption.name }}
        </span>
      </div>
    </div>

    <label class="file-card__include">
      <input
        type="checkbox"
        :checked="included"
        :disabled="isConverting"
        @change="handleInclude"
      />
      <span>Incluir en el ZIP</span>
    </label>

    <div class="file-card__actions">
      <button
        v-if="showThumbnail"
        type="button"
        class="button button--ghost"
        :disabled="isConverting"
        @click="requestPreview"
      >
        Ver
      </button>
      <button
        v-if="file.kind !== 'image' && file.objectUrl"
        type="button"
        class="button button--ghost"
        :disabled="isConverting"
        @click="openFile"
      >
        Abrir
      </button>
      <button
        v-if="canConvert"
        type="button"
        class="button button--ghost"
        :disabled="isConverting || conversionBusy"
        @click="handleConvert"
      >
        {{ isConverting ? 'Convirtiendo…' : 'Convertir a PDF' }}
      </button>
      <button
        v-if="converted"
        type="button"
        class="button button--ghost"
        :disabled="isConverting"
        @click="emit('undoConversion', file.id)"
      >
        Deshacer conversión
      </button>
      <button
        type="button"
        class="button button--ghost"
        :aria-expanded="renameOpen"
        :disabled="isConverting"
        @click="renameOpen = !renameOpen"
      >
        {{ renameOpen ? 'Cerrar renombrado' : 'Renombrar' }}
      </button>
      <button
        type="button"
        class="button button--danger-ghost"
        :disabled="isConverting"
        @click="emit('remove', file.id)"
      >
        Quitar
      </button>
    </div>
  </article>
</template>
