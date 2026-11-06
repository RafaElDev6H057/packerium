<script setup lang="ts">
import { computed } from 'vue'

import SlotItem from '@/components/SlotItem.vue'
import { useSessionStore } from '@/stores/session'
import { useWorkspaceStore } from '@/stores/workspace'
import type { WorkFile } from '@/types/workspace'

const session = useSessionStore()
const workspace = useWorkspaceStore()

const documents = computed(() => session.currentClient?.documents ?? [])
const progress = computed(() => session.progress)

const manualCounts = computed<Record<string, number>>(() => {
  const result: Record<string, number> = {}
  for (const document of documents.value) {
    result[document.key] = session.checklist[document.key]?.length ?? 0
  }
  return result
})

const slotFiles = computed<Record<string, WorkFile[]>>(() => {
  const result: Record<string, WorkFile[]> = {}
  for (const document of documents.value) {
    result[document.key] = []
  }
  for (const file of workspace.files) {
    if (file.slotKey === null) {
      continue
    }
    const slot = result[file.slotKey]
    if (slot) {
      slot.push(file)
    }
  }
  return result
})

const progressText = computed(() => {
  if (!progress.value) return ''
  return `${progress.value.ready} de ${progress.value.total} documentos listos`
})

const missingRequired = computed(
  () => progress.value?.pending.filter((slot) => slot.required) ?? [],
)
const missingOptional = computed(
  () => progress.value?.pending.filter((slot) => !slot.required) ?? [],
)

function joinLabels(labels: string[]): string {
  return labels.join(', ')
}

const missingRequiredText = computed(() =>
  joinLabels(missingRequired.value.map((slot) => slot.label)),
)
const missingOptionalText = computed(() =>
  joinLabels(missingOptional.value.map((slot) => slot.label)),
)
</script>

<template>
  <section v-if="progress" class="card" aria-labelledby="checklist-title">
    <h2 id="checklist-title" class="card__title">Documentos de la entrega</h2>
    <p class="card__text">
      Un documento queda listo cuando le asignas un archivo o cuando lo marcas
      manualmente. Esta lista solo advierte: no bloquea nada.
    </p>

    <div class="progress">
      <div
        class="progress__track"
        role="progressbar"
        :aria-valuenow="progress.ready"
        aria-valuemin="0"
        :aria-valuemax="progress.total"
        :aria-valuetext="progressText"
      >
        <div class="progress__fill" :style="{ width: `${progress.percent}%` }"></div>
      </div>
      <p class="progress__text">{{ progressText }}</p>
      <p
        v-if="progress.requiredReady < progress.requiredTotal"
        class="progress__sub"
      >
        Requeridos: {{ progress.requiredReady }} de {{ progress.requiredTotal }}.
      </p>
    </div>

    <ul class="checklist">
      <SlotItem
        v-for="document in documents"
        :key="document.key"
        :document="document"
        :manual-count="manualCounts[document.key] ?? 0"
        :assigned-count="(slotFiles[document.key] ?? []).length"
        :files="slotFiles[document.key] ?? []"
        @toggle="session.toggleDocument"
        @increment="session.incrementDocument"
        @decrement="session.decrementDocument"
      />
    </ul>

    <p
      v-if="missingRequired.length"
      class="checklist-note checklist-note--warning"
    >
      <strong>Falta marcar:</strong> {{ missingRequiredText }}
    </p>
    <p
      v-else-if="missingOptional.length"
      class="checklist-note checklist-note--muted"
    >
      <strong>Opcionales sin marcar:</strong> {{ missingOptionalText }}
    </p>
    <p v-else class="checklist-note checklist-note--done">
      <strong>Checklist completo.</strong> Tienes todos los documentos del perfil.
    </p>
  </section>
</template>
