<script setup lang="ts">
import { computed } from 'vue'

import { formatFileSize } from '@/services/workspace'
import { useWorkspaceStore } from '@/stores/workspace'
import { useZipStore } from '@/stores/zip'

const workspace = useWorkspaceStore()
const zip = useZipStore()

const plan = computed(() => zip.plan)
const entries = computed(() => plan.value.entries)
const collisions = computed(() => plan.value.collisions)

const countLabel = computed(() => {
  const count = entries.value.length
  return `${count} ${count === 1 ? 'archivo' : 'archivos'}`
})

const totalSizeLabel = computed(() => formatFileSize(plan.value.totalSize))

function entryName(fileId: string): string {
  return entries.value.find((entry) => entry.fileId === fileId)?.name ?? 'archivo'
}

function addSuffix(fileId: string): void {
  workspace.addSuffixToName(fileId)
}
</script>

<template>
  <section class="card zip-summary" aria-labelledby="zip-summary-title">
    <h2 id="zip-summary-title" class="card__title">Resumen del ZIP</h2>
    <p class="card__text">
      Revisa qué se va a empaquetar antes de generarlo. Los archivos sin asignar
      también entran si los dejas incluidos.
    </p>

    <dl class="email-summary">
      <div class="email-summary__row">
        <dt>Nombre del ZIP</dt>
        <dd><code>{{ plan.zipName }}</code></dd>
      </div>
      <div class="email-summary__row">
        <dt>Total</dt>
        <dd>{{ countLabel }} · {{ totalSizeLabel }}</dd>
      </div>
    </dl>

    <h3 class="workspace-heading">Archivos incluidos ({{ entries.length }})</h3>

    <ul v-if="entries.length" class="zip-entries">
      <li v-for="entry in entries" :key="entry.fileId" class="zip-entry">
        <div class="zip-entry__info">
          <p class="zip-entry__name">{{ entry.name }}</p>
          <p class="zip-entry__meta">
            {{ entry.documentLabel ?? 'Sin asignar' }} ·
            {{ formatFileSize(entry.size) }}
          </p>
        </div>
        <span v-if="!entry.documentLabel" class="badge badge--pending">
          Sin asignar
        </span>
      </li>
    </ul>
    <p v-else class="hint">No hay archivos incluidos en el ZIP.</p>

    <div v-if="plan.blockers.length" class="zip-blockers" role="alert">
      <p><strong>No se puede generar el ZIP todavía:</strong></p>
      <ul>
        <li v-for="(blocker, index) in plan.blockers" :key="index">
          {{ blocker }}
        </li>
      </ul>

      <div v-if="collisions.length" class="zip-collisions">
        <p>Resuelve los nombres repetidos con un sufijo:</p>
        <div
          v-for="group in collisions"
          :key="group.key"
          class="zip-collision"
        >
          <p class="zip-collision__names">
            «{{ group.names.join('» / «') }}»
          </p>
          <div class="zip-collision__actions">
            <button
              v-for="fileId in group.fileIds"
              :key="fileId"
              type="button"
              class="button button--ghost"
              @click="addSuffix(fileId)"
            >
              Agregar sufijo a {{ entryName(fileId) }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <div v-if="plan.warnings.length" class="zip-warnings" role="status">
      <p><strong>Advertencias (no bloquean):</strong></p>
      <ul>
        <li v-for="(warning, index) in plan.warnings" :key="index">
          {{ warning }}
        </li>
      </ul>
    </div>
  </section>
</template>
