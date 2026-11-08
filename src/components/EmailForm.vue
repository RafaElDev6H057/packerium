<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'

import CopyButton from '@/components/CopyButton.vue'
import {
  buildTemplateValues,
  renderZipFileName,
  unresolvedTemplateVariables,
} from '@/services/templates'
import { useCfdiStore } from '@/stores/cfdi'
import { useEmailStore, type RecipientField } from '@/stores/email'
import { useSessionStore } from '@/stores/session'

const session = useSessionStore()
const cfdi = useCfdiStore()
const email = useEmailStore()

const client = computed(() => session.currentClient)

const toDraft = ref('')
const ccDraft = ref('')
const invalid = reactive<Record<RecipientField, string[]>>({ to: [], cc: [] })
const duplicates = reactive<Record<RecipientField, string[]>>({
  to: [],
  cc: [],
})

const values = computed(() =>
  buildTemplateValues(client.value?.name ?? '', cfdi.data),
)

const zipName = computed(() => {
  if (!client.value || !cfdi.data) {
    return null
  }
  return renderZipFileName(client.value.zipNameTemplate, values.value)
})

const zipUnresolved = computed(() =>
  zipName.value ? unresolvedTemplateVariables(zipName.value) : [],
)

const subjectUnresolvedLabel = computed(() =>
  email.subjectUnresolved.map((variable) => `{${variable}}`).join(', '),
)

const zipUnresolvedLabel = computed(() =>
  zipUnresolved.value.map((variable) => `{${variable}}`).join(', '),
)

function draftOf(field: RecipientField) {
  return field === 'to' ? toDraft : ccDraft
}

function invalidMessage(field: RecipientField): string {
  const rejected = invalid[field]
  if (rejected.length === 0) {
    return ''
  }
  return `No se agregaron porque no parecen correos válidos: ${rejected.join(', ')}. Corrígelos en el campo.`
}

function duplicateMessage(field: RecipientField): string {
  const repeated = duplicates[field]
  if (repeated.length === 0) {
    return ''
  }
  return `Ya estaban en la lista y se omitieron: ${repeated.join(', ')}.`
}

/**
 * Agrega lo escrito y deja en el campo solo lo rechazado, para que el usuario
 * pueda corregirlo sin volver a escribirlo.
 */
function commit(field: RecipientField): void {
  const draft = draftOf(field)
  const raw = draft.value
  if (raw.trim() === '') {
    invalid[field] = []
    duplicates[field] = []
    return
  }

  const result = email.addRecipients(field, raw)
  invalid[field] = result.invalid
  duplicates[field] = result.duplicates
  draft.value = result.invalid.join(', ')
}

function handleKeydown(field: RecipientField, event: KeyboardEvent): void {
  if (
    event.key === 'Enter' ||
    event.key === ',' ||
    event.key === ';' ||
    event.key === ' '
  ) {
    event.preventDefault()
    commit(field)
  }
}

/** Al pegar varios correos se agregan en ese momento. */
function handlePaste(field: RecipientField, event: ClipboardEvent): void {
  const pasted = event.clipboardData?.getData('text') ?? ''
  if (!/[;,\s]/.test(pasted.trim())) {
    return
  }

  event.preventDefault()
  const draft = draftOf(field)
  const current = draft.value.trim()
  draft.value = current === '' ? pasted : `${current} ${pasted}`
  commit(field)
}

function handleBlur(field: RecipientField): void {
  commit(field)
}

function handleSubjectInput(event: Event): void {
  const target = event.target
  if (target instanceof HTMLInputElement) {
    email.setSubject(target.value)
  }
}

/** En el teléfono, desplaza el campo al centro para que el teclado no lo tape. */
function scrollFieldIntoView(event: FocusEvent): void {
  const target = event.target
  if (!(target instanceof HTMLElement)) {
    return
  }
  window.requestAnimationFrame(() => {
    target.scrollIntoView({ block: 'center', behavior: 'smooth' })
  })
}

watch(
  () => session.currentClientId,
  () => {
    toDraft.value = ''
    ccDraft.value = ''
    invalid.to = []
    invalid.cc = []
    duplicates.to = []
    duplicates.cc = []
  },
  { flush: 'sync' },
)
</script>

<template>
  <section v-if="client" class="card email-form" aria-labelledby="email-title">
    <h2 id="email-title" class="card__title">Correo</h2>
    <p class="card__text">
      Datos precargados de <strong>{{ client.name }}</strong>. Puedes editar
      Para, CC y Asunto antes de enviar.
    </p>

    <div class="email-field">
      <div class="email-field__header">
        <label class="field__label" for="email-to">
          Para ({{ email.to.length }})
        </label>
        <CopyButton
          :value="email.toText"
          label="Copiar Para"
          copied-label="Para copiado"
          aria-label="Copiar los destinatarios Para"
          :disabled="email.to.length === 0"
        />
      </div>

      <ul v-if="email.to.length" class="recipient-chips" aria-label="Destinatarios Para">
        <li v-for="address in email.to" :key="address" class="recipient-chip">
          <span class="recipient-chip__address">{{ address }}</span>
          <button
            type="button"
            class="recipient-chip__remove"
            :aria-label="`Quitar ${address} de Para`"
            @click="email.removeRecipient('to', address)"
          >
            ×
          </button>
        </li>
      </ul>
      <p v-else class="checklist-note checklist-note--warning" role="status">
        Agrega al menos un destinatario.
      </p>

      <form class="recipient-add" novalidate @submit.prevent="commit('to')">
        <input
          id="email-to"
          v-model="toDraft"
          class="text-input"
          type="email"
          inputmode="email"
          autocomplete="off"
          autocapitalize="none"
          autocorrect="off"
          spellcheck="false"
          placeholder="persona@ejemplo.com"
          @keydown="handleKeydown('to', $event)"
          @paste="handlePaste('to', $event)"
          @blur="handleBlur('to')"
          @focus="scrollFieldIntoView"
        />
        <button type="submit" class="button button--secondary">Agregar</button>
      </form>

      <p v-if="invalid.to.length" class="email-error" role="alert">
        {{ invalidMessage('to') }}
      </p>
      <p v-if="duplicates.to.length" class="hint" role="status">
        {{ duplicateMessage('to') }}
      </p>
    </div>

    <div class="email-field">
      <div class="email-field__header">
        <label class="field__label" for="email-cc">
          CC ({{ email.cc.length }})
        </label>
        <CopyButton
          :value="email.ccText"
          label="Copiar CC"
          copied-label="CC copiado"
          aria-label="Copiar los destinatarios en CC"
          :disabled="email.cc.length === 0"
        />
      </div>

      <ul v-if="email.cc.length" class="recipient-chips" aria-label="Destinatarios en CC">
        <li v-for="address in email.cc" :key="address" class="recipient-chip">
          <span class="recipient-chip__address">{{ address }}</span>
          <button
            type="button"
            class="recipient-chip__remove"
            :aria-label="`Quitar ${address} de CC`"
            @click="email.removeRecipient('cc', address)"
          >
            ×
          </button>
        </li>
      </ul>
      <p v-else class="hint">
        Normalmente la entrega siempre lleva CC. Puedes agregar uno o varios.
      </p>

      <form class="recipient-add" novalidate @submit.prevent="commit('cc')">
        <input
          id="email-cc"
          v-model="ccDraft"
          class="text-input"
          type="email"
          inputmode="email"
          autocomplete="off"
          autocapitalize="none"
          autocorrect="off"
          spellcheck="false"
          placeholder="persona@ejemplo.com"
          @keydown="handleKeydown('cc', $event)"
          @paste="handlePaste('cc', $event)"
          @blur="handleBlur('cc')"
          @focus="scrollFieldIntoView"
        />
        <button type="submit" class="button button--secondary">Agregar</button>
      </form>

      <p v-if="invalid.cc.length" class="email-error" role="alert">
        {{ invalidMessage('cc') }}
      </p>
      <p v-if="duplicates.cc.length" class="hint" role="status">
        {{ duplicateMessage('cc') }}
      </p>

      <div class="email-field__actions">
        <button
          type="button"
          class="button button--ghost"
          :disabled="!email.toEdited && !email.ccEdited"
          @click="email.restoreProfileRecipients()"
        >
          Restaurar destinatarios del perfil
        </button>
      </div>
    </div>

    <div class="email-field">
      <div class="email-field__header">
        <label class="field__label" for="email-subject">Asunto</label>
        <CopyButton
          :value="email.subject"
          label="Copiar asunto"
          copied-label="Asunto copiado"
          aria-label="Copiar el asunto"
          :disabled="email.subject === ''"
        />
      </div>

      <input
        id="email-subject"
        class="text-input"
        type="text"
        inputmode="text"
        autocomplete="off"
        autocapitalize="sentences"
        :value="email.subject"
        @input="handleSubjectInput"
        @focus="scrollFieldIntoView"
      />

      <p class="hint">
        <template v-if="email.subjectEdited">
          Asunto editado a mano; no se cambiará al modificar el XML.
        </template>
        <template v-else>
          Asunto automático desde la plantilla del perfil.
        </template>
      </p>

      <p
        v-if="email.subjectUnresolved.length"
        class="checklist-note checklist-note--warning"
        role="status"
      >
        Faltan datos para completar el asunto. Estas variables se muestran tal
        cual: {{ subjectUnresolvedLabel }}.
      </p>

      <div class="email-field__actions">
        <button
          type="button"
          class="button button--ghost"
          :disabled="!email.subjectEdited"
          @click="email.restoreAutomaticSubject()"
        >
          Restaurar asunto automático
        </button>
      </div>
    </div>

    <p class="email-body-note">Cuerpo: solo el ZIP adjunto.</p>

    <div class="email-actions">
      <a class="button button--primary" :href="email.mailto.url">
        Abrir Gmail con el correo listo
      </a>
      <p class="hint">
        Descarga el ZIP y adjúntalo manualmente con el clip de Gmail.
      </p>
      <p v-if="email.mailto.warning" class="email-error" role="status">
        {{ email.mailto.warning }}
      </p>
    </div>

    <dl class="email-summary">
      <div class="email-summary__row">
        <dt>Nombre del ZIP</dt>
        <dd>
          <code v-if="zipName">{{ zipName }}</code>
          <span v-else class="text-muted">
            Sin XML se usará paquete.zip
          </span>
        </dd>
      </div>
    </dl>

    <p v-if="zipUnresolved.length" class="hint text-warning" role="status">
      El nombre del ZIP aún tiene variables sin sustituir:
      {{ zipUnresolvedLabel }}.
    </p>
    <p v-else-if="cfdi.data" class="hint">
      El nombre del ZIP usa los datos del XML cargado. El archivo se genera en
      el resumen del ZIP.
    </p>
  </section>
</template>
