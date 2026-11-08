<script setup lang="ts">
import { computed, ref } from 'vue'

import CopyButton from '@/components/CopyButton.vue'
import {
  canShareZip,
  createShareProbeFile,
  shareZipFile,
} from '@/services/share'
import { useCfdiStore } from '@/stores/cfdi'
import { useEmailStore } from '@/stores/email'
import { useSessionStore } from '@/stores/session'
import { useZipStore } from '@/stores/zip'

const session = useSessionStore()
const cfdi = useCfdiStore()
const email = useEmailStore()
const zip = useZipStore()

const probeFile = createShareProbeFile()

const shareSupported = computed(() =>
  canShareZip(zip.zipFile ?? probeFile),
)

const message = ref('')
const messageTone = ref<'info' | 'error'>('info')

const progressLabel = computed(() => {
  const current = zip.progress
  if (!current) {
    return ''
  }
  const name = current.currentName ? ` · ${current.currentName}` : ''
  return `Generando ZIP… ${current.done} de ${current.total}${name}`
})

const primaryLabel = computed(() => {
  if (zip.isGenerating) {
    return 'Generando ZIP…'
  }
  if (!zip.isReady) {
    return 'Generar ZIP'
  }
  return shareSupported.value ? 'Compartir ZIP' : 'Descargar ZIP'
})

const primaryDisabled = computed(
  () => zip.isGenerating || (!zip.isReady && !zip.canGenerate),
)

function setMessage(text: string, tone: 'info' | 'error' = 'info'): void {
  message.value = text
  messageTone.value = tone
}

async function ensureZip(): Promise<File | null> {
  if (zip.isReady && zip.zipFile) {
    return zip.zipFile
  }
  const ok = await zip.generate()
  return ok ? zip.zipFile : null
}

async function generateZip(): Promise<void> {
  setMessage('')
  const ok = await zip.generate()
  if (ok) {
    setMessage('ZIP listo. Puedes descargarlo o compartirlo.')
  }
}

async function downloadZip(): Promise<void> {
  setMessage('')
  const file = await ensureZip()
  if (!file) {
    return
  }

  const url = URL.createObjectURL(file)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = file.name
  anchor.rel = 'noopener'
  document.body.append(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

async function shareZip(): Promise<void> {
  setMessage('')
  const file = await ensureZip()
  if (!file) {
    return
  }

  if (!canShareZip(file)) {
    setMessage(
      'Este navegador no puede compartir archivos. Descarga el ZIP y adjúntalo manualmente en Gmail.',
    )
    return
  }

  const outcome = await shareZipFile(file, email.subject)
  if (outcome === 'not-allowed') {
    setMessage(
      'ZIP listo. El navegador necesita otro toque: vuelve a tocar Compartir.',
    )
    return
  }
  if (outcome === 'unsupported') {
    setMessage(
      'Este navegador no puede compartir archivos. Descarga el ZIP y adjúntalo manualmente en Gmail.',
    )
    return
  }
  if (outcome === 'error') {
    setMessage(
      'No se pudo abrir el menú para compartir. Descarga el ZIP y adjúntalo manualmente.',
      'error',
    )
    return
  }
  if (outcome === 'shared') {
    setMessage('ZIP compartido.')
  }
  // `cancelled`: el usuario cerró el menú; no se muestra error.
}

function handlePrimary(): void {
  if (!zip.isReady) {
    void generateZip()
    return
  }
  if (shareSupported.value) {
    void shareZip()
    return
  }
  void downloadZip()
}

function startOver(): void {
  const confirmed = window.confirm(
    '¿Empezar de nuevo? Se quitarán los archivos, el checklist, los datos del XML, el correo editado y el ZIP. Se conserva el cliente seleccionado.',
  )
  if (!confirmed) {
    return
  }

  session.resetDelivery()
  cfdi.reset()
  email.resetFromClient()
  zip.reset()
  setMessage('')
  window.scrollTo({ top: 0, behavior: 'smooth' })
}
</script>

<template>
  <section class="card zip-actions" aria-labelledby="zip-actions-title">
    <h2 id="zip-actions-title" class="card__title">ZIP y envío</h2>
    <p class="card__text">
      Genera el paquete, descárgalo o compártelo con Gmail desde el menú del
      sistema.
    </p>

    <p
      v-if="zip.status === 'stale'"
      class="checklist-note checklist-note--warning"
      role="status"
    >
      <strong>El ZIP quedó desactualizado.</strong> Vuelve a generarlo para
      incluir los cambios.
    </p>

    <p v-if="zip.isGenerating" class="zip-progress" role="status">
      <span class="file-card__spinner" aria-hidden="true"></span>
      {{ progressLabel }}
    </p>

    <p v-if="zip.error" class="email-error" role="alert">
      {{ zip.error }}
    </p>

    <p
      v-if="message"
      class="zip-message"
      :class="messageTone === 'error' ? 'zip-message--error' : 'zip-message--info'"
      role="status"
    >
      {{ message }}
    </p>

    <div class="zip-buttons">
      <button
        type="button"
        class="button button--primary"
        :disabled="zip.isGenerating || !zip.canGenerate"
        @click="generateZip"
      >
        {{ zip.isGenerating ? 'Generando ZIP…' : 'Generar ZIP' }}
      </button>

      <button
        type="button"
        class="button button--secondary"
        :disabled="zip.isGenerating"
        @click="downloadZip"
      >
        Descargar ZIP
      </button>

      <button
        type="button"
        class="button button--secondary"
        :disabled="zip.isGenerating || !shareSupported"
        @click="shareZip"
      >
        Compartir
      </button>

      <button
        type="button"
        class="button button--danger-ghost"
        :disabled="zip.isGenerating"
        @click="startOver"
      >
        Empezar de nuevo
      </button>
    </div>

    <p v-if="!shareSupported" class="hint">
      Compartir archivos no está disponible en este navegador. Usa
      <strong>Descargar ZIP</strong> y adjúntalo a mano en Gmail; también puedes
      abrir el correo sin adjunto.
    </p>

    <p v-if="!zip.canGenerate && !zip.isGenerating" class="hint">
      El botón Generar se habilita cuando el resumen no tiene bloqueos.
    </p>

    <div class="zip-email-data" aria-label="Datos del correo para copiar">
      <div class="zip-email-row">
        <span class="field__label">Para</span>
        <span class="zip-email-value">
          {{ email.toText || 'Sin destinatarios' }}
        </span>
        <CopyButton
          :value="email.toText"
          label="Copiar Para"
          copied-label="Para copiado"
          aria-label="Copiar los destinatarios Para"
          :disabled="email.to.length === 0"
        />
      </div>
      <div class="zip-email-row">
        <span class="field__label">CC</span>
        <span class="zip-email-value">
          {{ email.ccText || 'Sin destinatarios' }}
        </span>
        <CopyButton
          :value="email.ccText"
          label="Copiar CC"
          copied-label="CC copiado"
          aria-label="Copiar los destinatarios en CC"
          :disabled="email.cc.length === 0"
        />
      </div>
      <div class="zip-email-row">
        <span class="field__label">Asunto</span>
        <span class="zip-email-value">
          {{ email.subject || 'Sin asunto' }}
        </span>
        <CopyButton
          :value="email.subject"
          label="Copiar asunto"
          copied-label="Asunto copiado"
          aria-label="Copiar el asunto"
          :disabled="email.subject === ''"
        />
      </div>
    </div>

    <p class="hint">
      No se sabe de antemano si Gmail rellenará el asunto al compartir. Para, CC
      y Asunto quedan copiables por si el menú del sistema no los lleva.
    </p>
  </section>

  <div class="action-bar" role="region" aria-label="Acción principal del ZIP">
    <button
      type="button"
      class="button button--primary action-bar__primary"
      :disabled="primaryDisabled"
      @click="handlePrimary"
    >
      {{ primaryLabel }}
    </button>
  </div>
</template>
