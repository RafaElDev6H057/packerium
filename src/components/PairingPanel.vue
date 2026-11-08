<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import ImagePreview from '@/components/ImagePreview.vue'
import { finalNameOf } from '@/services/naming'
import { usePairingStore } from '@/stores/pairing'
import { useSessionStore } from '@/stores/session'
import { useWorkspaceStore } from '@/stores/workspace'
import type { PairingGroup } from '@/services/pairing'
import type { WorkFile } from '@/types/workspace'

/**
 * Panel de emparejamiento OC ↔ remisión (Hito 9).
 *
 * Solo aparece cuando el perfil activo declara `pairsWith`. Es informativo y
 * permisivo: los conteos distintos nunca bloquean el ZIP.
 */

const pairing = usePairingStore()
const workspace = useWorkspaceStore()
const session = useSessionStore()

interface PairingRow {
  id: string
  name: string
  file: WorkFile | null
}

const resultMessage = ref('')
const previewRow = ref<PairingRow | null>(null)

// Al quitar el archivo o cambiar de cliente, cierra la vista previa para no
// mostrar un object URL que ya fue revocado.
watch(
  () => workspace.files.map((file) => file.id).join('|'),
  () => {
    if (
      previewRow.value &&
      !workspace.files.some((file) => file.id === previewRow.value?.id)
    ) {
      previewRow.value = null
    }
  },
)

watch(
  () => session.currentClientId,
  () => {
    previewRow.value = null
    resultMessage.value = ''
  },
)

const sections = computed(() => pairing.plan.sections)
const filePlans = computed(() => pairing.plan.files)

const pairCandidates = computed(() =>
  sections.value.reduce(
    (total, section) =>
      total +
      Math.min(
        section.unpairedSourceIds.length,
        section.unpairedTargetIds.length,
      ),
    0,
  ),
)

function rowOf(id: string): PairingRow {
  const file = workspace.files.find((candidate) => candidate.id === id) ?? null
  return {
    id,
    name: filePlans.value[id]?.finalName ?? (file ? finalNameOf(file) : 'Archivo'),
    file,
  }
}

function rowsFor(ids: readonly string[]): PairingRow[] {
  return ids.map(rowOf)
}

function targetRow(group: PairingGroup): PairingRow {
  return { ...rowOf(group.targetId), name: group.targetName }
}

function iconOf(row: PairingRow): string {
  if (!row.file) return 'FILE'
  if (row.file.kind === 'pdf') return 'PDF'
  if (row.file.kind === 'xml') return 'XML'
  if (row.file.kind === 'image') return 'IMG'
  return 'FILE'
}

function canPreview(row: PairingRow): boolean {
  return (
    row.file !== null &&
    row.file.kind === 'image' &&
    !row.file.isHeic &&
    row.file.objectUrl !== null
  )
}

function requestPreview(row: PairingRow): void {
  if (row.file) {
    previewRow.value = row
  }
}

function handlePairByOrder(): void {
  if (pairCandidates.value === 0) {
    return
  }

  const confirmed = window.confirm(
    `¿Emparejar ${pairCandidates.value} archivo(s) en el orden en que se agregaron? Solo se emparejan los que no tienen pareja; no se cambiarán los emparejamientos existentes.`,
  )
  if (!confirmed) {
    return
  }

  const result = pairing.pairByOrder()
  const remaining =
    result.unpairedSourceIds.length + result.unpairedTargetIds.length

  if (result.pairs.length === 0) {
    resultMessage.value = 'No había archivos disponibles para emparejar.'
    return
  }

  resultMessage.value =
    `Se emparejaron ${result.pairs.length} archivo(s). Revisa el resultado y corrige lo que haga falta.` +
    (remaining > 0 ? ` Todavía quedan ${remaining} sin pareja.` : '')
}
</script>

<template>
  <section
    v-if="pairing.enabled"
    class="card pairing-panel"
    aria-labelledby="pairing-title"
  >
    <h2 id="pairing-title" class="card__title">Emparejamiento de documentos</h2>
    <p class="card__text">
      Empareja cada archivo con el documento que le corresponde. Puedes dejar
      archivos sin pareja o usar la misma pareja varias veces: solo se avisa,
      nunca se bloquea el ZIP.
    </p>

    <div
      v-for="section in sections"
      :key="`${section.source.key}-${section.target.key}`"
      class="pairing-section"
    >
      <h3 class="workspace-heading">
        {{ section.target.label }} ↔ {{ section.source.label }}
      </h3>

      <ul v-if="section.warnings.length" class="pairing-warnings">
        <li v-for="warning in section.warnings" :key="warning">
          {{ warning }}
        </li>
      </ul>

      <div v-if="section.groups.length" class="pairing-groups">
        <div
          v-for="group in section.groups"
          :key="group.targetId"
          class="pairing-group"
        >
          <div class="pairing-file pairing-file--target">
            <button
              v-if="canPreview(targetRow(group))"
              type="button"
              class="pairing-file__thumb-button"
              :aria-label="`Ampliar ${group.targetName}`"
              @click="requestPreview(targetRow(group))"
            >
              <img
                class="pairing-file__thumb"
                :src="targetRow(group).file?.objectUrl ?? ''"
                alt=""
                loading="lazy"
                decoding="async"
              />
            </button>
            <span v-else class="pairing-file__icon" aria-hidden="true">
              {{ iconOf(targetRow(group)) }}
            </span>
            <span class="pairing-file__name">{{ group.targetName }}</span>
          </div>

          <ul class="pairing-group__sources">
            <li
              v-for="row in rowsFor(group.sourceIds)"
              :key="row.id"
              class="pairing-file"
            >
              <button
                v-if="canPreview(row)"
                type="button"
                class="pairing-file__thumb-button"
                :aria-label="`Ampliar ${row.name}`"
                @click="requestPreview(row)"
              >
                <img
                  class="pairing-file__thumb"
                  :src="row.file?.objectUrl ?? ''"
                  alt=""
                  loading="lazy"
                  decoding="async"
                />
              </button>
              <span v-else class="pairing-file__icon" aria-hidden="true">
                {{ iconOf(row) }}
              </span>
              <span class="pairing-file__name">{{ row.name }}</span>
            </li>
          </ul>
        </div>
      </div>
      <p v-else class="hint">Todavía no hay archivos emparejados.</p>

      <div
        v-if="section.unpairedSourceIds.length"
        class="pairing-unpaired"
      >
        <h4 class="pairing-unpaired__title">
          {{ section.source.label }} sin emparejar
          ({{ section.unpairedSourceIds.length }})
        </h4>
        <ul class="pairing-list">
          <li
            v-for="row in rowsFor(section.unpairedSourceIds)"
            :key="row.id"
            class="pairing-file"
          >
            <button
              v-if="canPreview(row)"
              type="button"
              class="pairing-file__thumb-button"
              :aria-label="`Ampliar ${row.name}`"
              @click="requestPreview(row)"
            >
              <img
                class="pairing-file__thumb"
                :src="row.file?.objectUrl ?? ''"
                alt=""
                loading="lazy"
                decoding="async"
              />
            </button>
            <span v-else class="pairing-file__icon" aria-hidden="true">
              {{ iconOf(row) }}
            </span>
            <span class="pairing-file__name">{{ row.name }}</span>
          </li>
        </ul>
      </div>

      <div
        v-if="section.unpairedTargetIds.length"
        class="pairing-unpaired"
      >
        <h4 class="pairing-unpaired__title">
          {{ section.target.label }} sin pareja
          ({{ section.unpairedTargetIds.length }})
        </h4>
        <ul class="pairing-list">
          <li
            v-for="row in rowsFor(section.unpairedTargetIds)"
            :key="row.id"
            class="pairing-file"
          >
            <button
              v-if="canPreview(row)"
              type="button"
              class="pairing-file__thumb-button"
              :aria-label="`Ampliar ${row.name}`"
              @click="requestPreview(row)"
            >
              <img
                class="pairing-file__thumb"
                :src="row.file?.objectUrl ?? ''"
                alt=""
                loading="lazy"
                decoding="async"
              />
            </button>
            <span v-else class="pairing-file__icon" aria-hidden="true">
              {{ iconOf(row) }}
            </span>
            <span class="pairing-file__name">{{ row.name }}</span>
          </li>
        </ul>
      </div>
    </div>

    <button
      type="button"
      class="button button--secondary"
      :disabled="pairCandidates === 0"
      @click="handlePairByOrder"
    >
      Emparejar por orden de carga
    </button>
    <p class="hint">
      Empareja solo los archivos que no tienen pareja, en el orden en que se
      agregaron. Nunca cambia un emparejamiento existente.
    </p>

    <p v-if="resultMessage" class="workspace-warning" role="status">
      {{ resultMessage }}
    </p>

    <ImagePreview
      v-if="previewRow?.file"
      :file="previewRow.file"
      :display-name="previewRow.name"
      @close="previewRow = null"
    />
  </section>
</template>
