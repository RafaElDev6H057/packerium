<script setup lang="ts">
import { computed, ref } from 'vue'

import { buildZipStatusLine } from '@/services/uiSummary'
import { formatFileSize } from '@/services/workspace'
import { useEmailStore } from '@/stores/email'
import { useZipStore } from '@/stores/zip'

/**
 * Barra fija inferior del Hito 12A.
 *
 * Solo conserva las acciones del ZIP y una línea de estado; el resumen y las
 * advertencias viven en el panel «Resumen del ZIP». La lógica de generación y
 * descarga es la misma del Hito 8.
 */

const email = useEmailStore()
const zip = useZipStore()

const message = ref('')

const progressLabel = computed(() => {
  const current = zip.progress
  if (!current) {
    return ''
  }
  const name = current.currentName ? ` · ${current.currentName}` : ''
  return `Generando ZIP… ${current.done} de ${current.total}${name}`
})

const statusLine = computed(() =>
  buildZipStatusLine({
    status: zip.status,
    progress: zip.isGenerating ? progressLabel.value : null,
    sizeLabel: zip.zipFile ? formatFileSize(zip.zipFile.size) : null,
    message: message.value || null,
    error: zip.error,
  }),
)

const generateDisabled = computed(
  () => zip.isGenerating || !zip.canGenerate,
)

async function generateZip(): Promise<void> {
  message.value = ''
  await zip.generate()
}

async function downloadZip(): Promise<void> {
  message.value = ''
  const file = zip.isReady && zip.zipFile ? zip.zipFile : await generateAndGet()
  if (!file) {
    return
  }

  const url = URL.createObjectURL(file)
  const anchor = document.createElement('a')
  try {
    anchor.href = url
    anchor.download = file.name
    anchor.rel = 'noopener'
    document.body.append(anchor)
    anchor.click()
  } finally {
    anchor.remove()
    // Se libera después de que el navegador haya iniciado la descarga.
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  message.value = 'ZIP descargado. Adjúntalo en Gmail con el clip.'
}

async function generateAndGet(): Promise<File | null> {
  const ok = await zip.generate()
  return ok ? zip.zipFile : null
}
</script>

<template>
  <div class="action-bar" role="region" aria-label="Acciones del ZIP y el correo">
    <p
      class="action-bar__status"
      :class="`action-bar__status--${statusLine.tone}`"
      role="status"
      aria-live="polite"
    >
      {{ statusLine.text }}
    </p>

    <button
      v-if="zip.isReady"
      type="button"
      class="button button--primary action-bar__button"
      :disabled="zip.isGenerating"
      @click="downloadZip"
    >
      Descargar ZIP
    </button>
    <button
      v-else
      type="button"
      class="button button--primary action-bar__button"
      :disabled="generateDisabled"
      @click="generateZip"
    >
      {{ zip.isGenerating ? 'Generando ZIP…' : 'Generar ZIP' }}
    </button>

    <a
      class="button button--secondary action-bar__mail"
      :href="email.mailto.url"
      aria-label="Abrir Gmail con el correo listo"
    >
      Abrir Gmail con el correo listo
    </a>
  </div>
</template>
