<script setup lang="ts">
import { computed, ref } from 'vue'

import CopyButton from '@/components/CopyButton.vue'
import { useCfdiStore } from '@/stores/cfdi'
import { useEmailStore } from '@/stores/email'
import { useSessionStore } from '@/stores/session'
import { useZipStore } from '@/stores/zip'

const session = useSessionStore()
const cfdi = useCfdiStore()
const email = useEmailStore()
const zip = useZipStore()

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

const generateDisabled = computed(
  () => zip.isGenerating || !zip.canGenerate,
)

function setMessage(text: string, tone: 'info' | 'error' = 'info'): void {
  message.value = text
  messageTone.value = tone
}

async function generateZip(): Promise<void> {
  setMessage('')
  const ok = await zip.generate()
  if (ok) {
    setMessage('ZIP listo. Puedes descargarlo y adjuntarlo en Gmail.')
  }
}

async function downloadZip(): Promise<void> {
  setMessage('')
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
  setMessage('ZIP descargado. Adjúntalo en Gmail con el clip.')
}

async function generateAndGet(): Promise<File | null> {
  const ok = await zip.generate()
  return ok ? zip.zipFile : null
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
      Genera el paquete, descárgalo y adjúntalo en Gmail desde el teléfono.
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
        class="button"
        :class="zip.isReady ? 'button--secondary' : 'button--primary'"
        :disabled="zip.isGenerating || !zip.canGenerate"
        @click="generateZip"
      >
        {{ zip.isGenerating ? 'Generando ZIP…' : 'Generar ZIP' }}
      </button>

      <button
        type="button"
        class="button"
        :class="zip.isReady ? 'button--primary' : 'button--secondary'"
        :disabled="zip.isGenerating"
        @click="downloadZip"
      >
        Descargar ZIP
      </button>

      <a class="button button--secondary" :href="email.mailto.url">
        Abrir Gmail con el correo listo
      </a>

      <button
        type="button"
        class="button button--danger-ghost"
        :disabled="zip.isGenerating"
        @click="startOver"
      >
        Empezar de nuevo
      </button>
    </div>

    <p class="hint">
      Después de descargar el ZIP, adjúntalo en Gmail con el clip (Adjuntar
      archivo) desde Descargas.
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
      Si Gmail no toma el asunto o los destinatarios, usa los botones Copiar y
      pégalos a mano.
    </p>
  </section>

  <div class="action-bar" role="region" aria-label="Acciones del ZIP y el correo">
    <button
      type="button"
      class="button action-bar__button"
      :class="!zip.isReady ? 'button--primary' : 'button--secondary'"
      :disabled="generateDisabled"
      @click="generateZip"
    >
      {{ zip.isGenerating ? 'Generando ZIP…' : 'Generar ZIP' }}
    </button>

    <button
      type="button"
      class="button action-bar__button"
      :class="zip.isReady ? 'button--primary' : 'button--secondary'"
      :disabled="zip.isGenerating"
      @click="downloadZip"
    >
      Descargar ZIP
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
