<script setup lang="ts">
import { computed, nextTick, onMounted, ref, useId, watch } from 'vue'

import {
  INVALID_FILE_NAME_CHARACTERS,
  MAX_BASE_NAME_LENGTH,
  sanitizeBaseName,
  validateBaseName,
} from '@/services/naming'

const props = defineProps<{
  baseName: string
  nameExtension: string
  originalName: string
  suggestions: readonly string[]
}>()

const emit = defineEmits<{
  save: [baseName: string]
  restore: []
  cancel: []
}>()

const uid = useId()
const inputId = `rename-input-${uid}`
const hintId = `rename-hint-${uid}`
const errorId = `rename-error-${uid}`

const rootElement = ref<HTMLElement | null>(null)
const inputElement = ref<HTMLInputElement | null>(null)
const draft = ref(props.baseName)
const error = ref('')

const invalidCharactersLabel = INVALID_FILE_NAME_CHARACTERS.join(' ')

const sanitizedDraft = computed(() => sanitizeBaseName(draft.value))
const previewName = computed(() =>
  sanitizedDraft.value
    ? `${sanitizedDraft.value}${props.nameExtension}`
    : `(escribe un nombre)${props.nameExtension}`,
)
const extensionLabel = computed(
  () => props.nameExtension || 'sin extensión',
)

watch(
  () => props.baseName,
  (value) => {
    draft.value = value
    error.value = ''
  },
)

function scrollIntoView(): void {
  window.requestAnimationFrame(() => {
    rootElement.value?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  })
}

function focusInput(): void {
  inputElement.value?.focus({ preventScroll: true })
  scrollIntoView()
}

function applySuggestion(suggestion: string): void {
  draft.value = suggestion
  error.value = ''
}

function submit(): void {
  const result = validateBaseName(draft.value)
  if (!result.ok) {
    error.value = result.error
    focusInput()
    return
  }

  error.value = ''
  emit('save', result.base)
}

function restore(): void {
  emit('restore')
}

onMounted(() => {
  // En el teléfono el teclado abre al enfocar; desplazar el campo al centro
  // deja visibles los chips y el botón Aceptar.
  nextTick(() => {
    focusInput()
  })
})
</script>

<template>
  <form
    ref="rootElement"
    class="rename"
    novalidate
    @submit.prevent="submit"
  >
    <p class="rename__title">Renombrar archivo</p>
    <p class="rename__current">
      Original: <span>{{ originalName }}</span>
    </p>

    <label class="field__label" :for="inputId">
      Nombre (sin extensión)
    </label>
    <div class="rename__name-row">
      <input
        :id="inputId"
        ref="inputElement"
        v-model="draft"
        class="text-input"
        type="text"
        inputmode="text"
        autocomplete="off"
        autocapitalize="off"
        spellcheck="false"
        :aria-invalid="error ? 'true' : 'false'"
        :aria-describedby="error ? `${hintId} ${errorId}` : hintId"
        @focus="scrollIntoView"
      />
      <span class="rename__extension">{{ extensionLabel }}</span>
    </div>

    <p :id="hintId" class="hint hint--compact">
      La extensión no se edita. Máximo {{ MAX_BASE_NAME_LENGTH }} caracteres.
      No uses: {{ invalidCharactersLabel }}.
    </p>

    <p v-if="error" :id="errorId" class="rename__error" role="alert">
      {{ error }}
    </p>

    <p class="rename__preview">
      Nombre final: <strong>{{ previewName }}</strong>
    </p>

    <div v-if="suggestions.length" class="rename__suggestions">
      <p class="field__label">Sugerencias</p>
      <div class="chips">
        <button
          v-for="suggestion in suggestions"
          :key="suggestion"
          type="button"
          class="chip"
          :class="{ 'chip--active': suggestion === sanitizedDraft }"
          @click="applySuggestion(suggestion)"
        >
          {{ suggestion }}
        </button>
      </div>
    </div>

    <div class="rename__actions">
      <button type="submit" class="button button--primary">Aceptar</button>
      <button
        type="button"
        class="button button--ghost"
        @click="emit('cancel')"
      >
        Cancelar
      </button>
      <button type="button" class="button button--ghost" @click="restore">
        Restaurar nombre original
      </button>
    </div>
  </form>
</template>
