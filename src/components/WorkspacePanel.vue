<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import FileCard from '@/components/FileCard.vue'
import FilePicker from '@/components/FilePicker.vue'
import ImagePreview from '@/components/ImagePreview.vue'
import { finalNameOf } from '@/services/naming'
import { formatFileSize } from '@/services/workspace'
import { useClientsStore } from '@/stores/clients'
import { useSessionStore } from '@/stores/session'
import { useWorkspaceStore } from '@/stores/workspace'
import type { WorkFile } from '@/types/workspace'

const clientsStore = useClientsStore()
const session = useSessionStore()
const workspace = useWorkspaceStore()

const documents = computed(() => session.currentClient?.documents ?? [])
const documentKeys = computed(
  () => new Set(documents.value.map((document) => document.key)),
)

const assignedFiles = computed(() =>
  workspace.files.filter(
    (file) => file.slotKey !== null && documentKeys.value.has(file.slotKey),
  ),
)

const pendingFiles = computed(() =>
  workspace.files.filter(
    (file) => file.slotKey === null || !documentKeys.value.has(file.slotKey),
  ),
)

const renameSuggestions = computed(
  () => clientsStore.config?.renameSuggestions ?? [],
)

const collisionSummary = computed(() =>
  workspace.nameCollisions
    .map((group) => {
      const count = group.fileIds.length
      const label = group.names[0] ?? group.key
      return `«${label}» (${count} ${count === 1 ? 'archivo' : 'archivos'})`
    })
    .join(', '),
)

const collisionFileIds = computed(() => workspace.collidingFileIds)

const duplicates = ref<string[]>([])
const previewFile = ref<WorkFile | null>(null)

// Al cambiar de cliente se reinicia el área de trabajo: limpia avisos locales
// y cierra la vista ampliada para no mostrar archivos que ya no existen.
watch(
  () => session.currentClientId,
  () => {
    duplicates.value = []
    previewFile.value = null
  },
)

const fileCountLabel = computed(() => {
  const count = workspace.files.length
  return `${count} ${count === 1 ? 'archivo' : 'archivos'}`
})

const totalSizeLabel = computed(() => formatFileSize(workspace.totalBytes))

const duplicateNames = computed(() => duplicates.value.join(', '))

function handleFiles(files: File[]): void {
  const result = workspace.addFiles(files)
  duplicates.value = result.duplicates
}

function handleAssign(id: string, slotKey: string | null): void {
  workspace.assignFile(id, slotKey)
}

function handleRename(id: string, baseName: string): void {
  workspace.renameFile(id, baseName)
}

function handleRestoreName(id: string): void {
  workspace.restoreOriginalName(id)
}

function handleAddSuffix(id: string): void {
  workspace.addSuffixToName(id)
}

async function handleConvert(id: string): Promise<void> {
  await workspace.convertImageToPdf(id)
}

function handleUndoConversion(id: string): void {
  workspace.undoConversion(id)
}

function handleToggleIncluded(id: string, included: boolean): void {
  workspace.setFileIncluded(id, included)
}

function handleRemove(id: string): void {
  const file = workspace.files.find((candidate) => candidate.id === id)
  if (!file) {
    return
  }

  const confirmed = window.confirm(
    `¿Quitar "${finalNameOf(file)}" del área de trabajo?`,
  )
  if (!confirmed) {
    return
  }

  workspace.removeFile(id)
  if (previewFile.value?.id === id) {
    previewFile.value = null
  }
}

function dismissDuplicates(): void {
  duplicates.value = []
}
</script>

<template>
  <section class="card" aria-labelledby="workspace-title">
    <h2 id="workspace-title" class="card__title">Archivos de la entrega</h2>
    <p class="card__text">
      Agrega los archivos y asígnalos al documento que corresponda. La app no
      adivina qué es cada archivo: tú lo eliges. Si una imagen es una remisión
      sellada, puedes convertirla a PDF desde su tarjeta.
    </p>

    <FilePicker @files="handleFiles" />

    <p class="workspace-summary" aria-live="polite">
      <strong>{{ fileCountLabel }}</strong> · {{ totalSizeLabel }}
    </p>

    <p v-if="workspace.overAttachmentLimit" class="workspace-warning" role="status">
      El total ({{ totalSizeLabel }}) supera los 25 MB habituales de un adjunto
      de Gmail. Puedes continuar, pero tal vez tengas que quitar archivos antes
      de enviarlo.
    </p>

    <div
      v-if="workspace.nameCollisions.length"
      class="workspace-warning"
      role="status"
    >
      <p>
        <strong>Hay nombres finales repetidos:</strong> {{ collisionSummary }}.
        El ZIP no se puede generar mientras haya nombres repetidos. Ajusta los
        nombres o usa «Agregar sufijo (2)» en cada tarjeta.
      </p>
    </div>

    <div
      v-if="duplicates.length"
      class="workspace-warning workspace-warning--dismissable"
      role="status"
    >
      <p>
        No se agregaron {{ duplicates.length }}
        {{ duplicates.length === 1 ? 'archivo' : 'archivos' }} porque ya estaban
        en la lista:
        <span class="workspace-warning__names">{{ duplicateNames }}</span>
      </p>
      <button type="button" class="button button--ghost" @click="dismissDuplicates">
        Entendido
      </button>
    </div>

    <template v-if="workspace.hasFiles">
      <h3 class="workspace-heading">
        Sin asignar ({{ pendingFiles.length }})
      </h3>
      <p v-if="pendingFiles.length === 0" class="hint">
        Todos los archivos tienen un documento asignado.
      </p>
      <div v-else class="file-list">
        <FileCard
          v-for="file in pendingFiles"
          :key="file.id"
          :file="file"
          :documents="documents"
          :rename-suggestions="renameSuggestions"
          :has-name-collision="collisionFileIds.has(file.id)"
          :is-converting="workspace.convertingFileId === file.id"
          :conversion-busy="workspace.isConversionBusy"
          :conversion-error="workspace.conversionErrors[file.id] ?? ''"
          :included="file.includedInZip"
          @assign="handleAssign"
          @remove="handleRemove"
          @preview="previewFile = $event"
          @rename="handleRename"
          @restore-name="handleRestoreName"
          @add-suffix="handleAddSuffix"
          @convert="handleConvert"
          @undo-conversion="handleUndoConversion"
          @toggle-included="handleToggleIncluded"
        />
      </div>

      <template v-if="assignedFiles.length">
        <h3 class="workspace-heading">
          Asignados ({{ assignedFiles.length }})
        </h3>
        <div class="file-list">
          <FileCard
            v-for="file in assignedFiles"
            :key="file.id"
            :file="file"
            :documents="documents"
            :rename-suggestions="renameSuggestions"
            :has-name-collision="collisionFileIds.has(file.id)"
            :is-converting="workspace.convertingFileId === file.id"
            :conversion-busy="workspace.isConversionBusy"
            :conversion-error="workspace.conversionErrors[file.id] ?? ''"
            :included="file.includedInZip"
            @assign="handleAssign"
            @remove="handleRemove"
            @preview="previewFile = $event"
            @rename="handleRename"
            @restore-name="handleRestoreName"
            @add-suffix="handleAddSuffix"
            @convert="handleConvert"
            @undo-conversion="handleUndoConversion"
            @toggle-included="handleToggleIncluded"
          />
        </div>
      </template>
    </template>

    <p v-else class="workspace-empty">
      Aún no has agregado archivos.
    </p>

    <ImagePreview
      v-if="previewFile"
      :file="previewFile"
      @close="previewFile = null"
    />
  </section>
</template>
