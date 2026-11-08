<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, useId, watch } from 'vue'

/**
 * Panel reutilizable que sube desde abajo (Hito 12A).
 *
 * - Máximo ~92dvh con scroll interno y área segura.
 * - `role="dialog"`, cierre con Escape, scrim y botón Cerrar.
 * - Foco al abrir y devolución al elemento que lo abrió.
 * - Bloquea el scroll del fondo mientras está abierto.
 *
 * El botón Atrás de Android lo maneja `stores/ui.ts` mediante una entrada de
 * historial propia; este componente no toca el historial.
 */
const props = defineProps<{
  open: boolean
  title: string
}>()

const emit = defineEmits<{
  close: []
}>()

const uid = useId()
const titleId = `sheet-title-${uid}`
const panel = ref<HTMLElement | null>(null)

let previousFocus: HTMLElement | null = null

function handleKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape') {
    event.stopPropagation()
    emit('close')
  }
}

function activate(): void {
  if (typeof document === 'undefined') {
    return
  }

  previousFocus =
    document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null
  window.addEventListener('keydown', handleKeydown)
  void nextTick(() => {
    panel.value?.focus({ preventScroll: true })
  })
}

function deactivate(): void {
  if (typeof document === 'undefined') {
    return
  }

  window.removeEventListener('keydown', handleKeydown)

  const focusTarget = previousFocus
  previousFocus = null
  // Si otro panel tomó el relevo, no se devuelve el foco al chip anterior.
  void nextTick(() => {
    if (document.querySelector('.sheet--open')) {
      return
    }
    if (focusTarget && document.contains(focusTarget)) {
      focusTarget.focus({ preventScroll: true })
    }
  })
}

watch(
  () => props.open,
  (open) => {
    if (open) {
      activate()
    } else {
      deactivate()
    }
  },
  { immediate: true },
)

onBeforeUnmount(() => {
  if (props.open) {
    deactivate()
    return
  }
  // Aunque no estuviera abierto, se retira cualquier listener residual.
  if (typeof window !== 'undefined') {
    window.removeEventListener('keydown', handleKeydown)
  }
})
</script>

<template>
  <Teleport to="body">
    <div
      v-show="open"
      class="sheet"
      :class="{ 'sheet--open': open }"
      @click.self="emit('close')"
    >
      <section
        ref="panel"
        class="sheet__panel"
        role="dialog"
        aria-modal="true"
        :aria-labelledby="titleId"
        tabindex="-1"
      >
        <header class="sheet__header">
          <h2 :id="titleId" class="sheet__title">{{ title }}</h2>
          <button
            type="button"
            class="button button--ghost sheet__close"
            @click="emit('close')"
          >
            Cerrar
          </button>
        </header>

        <div class="sheet__body">
          <slot />
        </div>
      </section>
    </div>
  </Teleport>
</template>
