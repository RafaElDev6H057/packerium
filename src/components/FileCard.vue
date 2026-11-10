<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import RenameField from '@/components/RenameField.vue'
import { isConvertibleImage } from '@/services/imageToPdf'
import { finalNameOf } from '@/services/naming'
import {
  buildFileBadges,
  buildPairingNameNote,
  type FileBadgeTone,
} from '@/services/uiSummary'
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
const moreOpen = ref(false)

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
    moreOpen.value = false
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

const iconText = computed(() => {
  if (file.kind === 'pdf') return 'PDF'
  if (file.kind === 'xml') return 'XML'
  if (file.kind === 'image') return 'IMG'
  return file.extension ? file.extension.slice(0, 4).toUpperCase() : 'FILE'
})

const sizeLabel = computed(() => formatFileSize(file.size))

const canConvert = computed(() => isConvertibleImage(file))
const converted = computed(() => file.convertedFrom !== null)
const showConvertAction = computed(() => canConvert.value || converted.value)

const badges = computed(() =>
  buildFileBadges({
    assigned: selectedSlot.value !== '',
    converted: converted.value,
    autoAssigned: file.autoAssigned,
    hasNameCollision,
    autoName: pairingContext?.isAuto ?? false,
    autoSuffix: pairingContext?.autoSuffix ?? false,
    isHeic: file.isHeic,
    included,
  }),
)

const pairingNote = computed(() =>
  buildPairingNameNote({
    paired: Boolean(pairingContext?.pairedWithFileId),
    isAuto: pairingContext?.isAuto ?? false,
    invalidPairing: pairingContext?.invalidPairing ?? false,
    nameOrigin: file.nameOrigin,
    targetLabel: pairingContext?.targetLabel ?? '',
  }),
)

function badgeClass(tone: FileBadgeTone): string {
  if (tone === 'pending') return 'badge--pending'
  if (tone === 'ready') return 'badge--ready'
  if (tone === 'warning') return 'badge--warning'
  return 'badge--info'
}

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

function toggleRename(): void {
  renameOpen.value = !renameOpen.value
  if (renameOpen.value) {
    moreOpen.value = false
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
      <button
        v-else-if="file.kind !== 'image' && file.objectUrl"
        type="button"
        class="file-card__thumb file-card__thumb--icon"
        :aria-label="`Abrir ${finalName}`"
        @click="openFile"
      >
        {{ iconText }}
      </button>
      <div
        v-else
        class="file-card__thumb file-card__thumb--icon"
        aria-hidden="true"
      >
        {{ iconText }}
      </div>

      <div class="file-card__info">
        <p class="file-card__name" :title="finalName">{{ finalName }}</p>
        <p class="file-card__meta">{{ sizeLabel }}</p>
        <ul
          v-if="badges.length"
          class="file-card__badges"
          aria-label="Estado del archivo"
        >
          <li
            v-for="badge in badges"
            :key="badge.id"
            class="badge"
            :class="badgeClass(badge.tone)"
          >
            {{ badge.label }}
          </li>
        </ul>
      </div>
    </div>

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

      <div
        v-if="selectedPairingOption"
        class="pairing-preview"
        aria-hidden="true"
      >
        <img
          v-if="hasPairingThumbnail(selectedPairingOption)"
          class="pairing-preview__thumb"
          :src="selectedPairingOption.objectUrl ?? ''"
          alt=""
          loading="lazy"
          decoding="async"
        />
        <span v-else class="pairing-preview__icon">
          {{ pairingIcon(selectedPairingOption) }}
        </span>
      </div>

      <p
        v-if="pairingNote"
        class="file-card__pairing-hint"
        :class="{
          'file-card__pairing-hint--warning': pairingContext.invalidPairing,
        }"
      >
        {{ pairingNote }}
      </p>
    </div>

    <div v-if="isConverting" class="file-card__progress" role="status">
      <span class="file-card__spinner" aria-hidden="true"></span>
      Convirtiendo a PDF…
    </div>

    <p v-if="conversionError" class="file-card__error" role="alert">
      {{ conversionError }}
    </p>

    <div class="file-card__actions">
      <button
        type="button"
        class="button button--ghost"
        :aria-expanded="renameOpen"
        :disabled="isConverting"
        @click="toggleRename"
      >
        {{ renameOpen ? 'Cerrar renombrado' : 'Renombrar' }}
      </button>
      <button
        v-if="showConvertAction"
        type="button"
        class="button button--ghost"
        :disabled="isConverting || conversionBusy"
        @click="converted ? emit('undoConversion', file.id) : handleConvert()"
      >
        <template v-if="converted">Deshacer conversión</template>
        <template v-else>
          {{ isConverting ? 'Convirtiendo…' : 'Convertir a PDF' }}
        </template>
      </button>
      <button
        type="button"
        class="button button--ghost file-card__more-toggle"
        :aria-expanded="moreOpen"
        :aria-controls="`file-more-${file.id}`"
        :aria-label="moreOpen ? 'Cerrar más opciones' : 'Más opciones'"
        @click="moreOpen = !moreOpen"
      >
        <span aria-hidden="true">⋯</span>
        {{ moreOpen ? 'Cerrar' : 'Más' }}
      </button>
    </div>

    <div
      v-if="renameOpen"
      class="file-card__inline"
    >
      <RenameField
        :base-name="renameBaseName"
        :name-extension="file.nameExtension"
        :original-name="file.originalName"
        :suggestions="renameSuggestions"
        @save="handleRenameSave"
        @restore="handleRestoreName"
        @cancel="renameOpen = false"
      />
    </div>

    <div
      v-if="moreOpen"
      :id="`file-more-${file.id}`"
      class="file-card__more"
    >
      <label class="file-card__include">
        <input
          type="checkbox"
          :checked="included"
          :disabled="isConverting"
          @change="handleInclude"
        />
        <span>Incluir en el ZIP</span>
      </label>

      <div class="file-card__more-actions">
        <button
          v-if="file.kind !== 'image' && file.objectUrl"
          type="button"
          class="button button--ghost"
          :disabled="isConverting"
          @click="openFile"
        >
          Abrir archivo
        </button>
        <button
          v-if="nameChanged"
          type="button"
          class="button button--ghost"
          :disabled="isConverting"
          @click="handleRestoreName"
        >
          Restaurar nombre original
        </button>
        <button
          v-if="
            pairingContext?.pairedWithFileId &&
            !pairingContext.invalidPairing &&
            !pairingContext.isAuto
          "
          type="button"
          class="button button--ghost"
          :disabled="isConverting"
          @click="emit('useAutoName', file.id)"
        >
          Usar nombre automático
        </button>
        <button
          v-if="hasNameCollision"
          type="button"
          class="button button--ghost"
          :disabled="isConverting"
          @click="emit('addSuffix', file.id)"
        >
          Agregar sufijo (2)
        </button>
        <button
          type="button"
          class="button button--danger-ghost"
          :disabled="isConverting"
          @click="emit('remove', file.id)"
        >
          Quitar archivo
        </button>
      </div>
    </div>
  </article>
</template>
