<script setup lang="ts">
import { computed, ref } from 'vue'

import { version } from '../../package.json'
import { useCfdiStore } from '@/stores/cfdi'
import { useClientsStore } from '@/stores/clients'
import { useEmailStore } from '@/stores/email'
import { useSessionStore } from '@/stores/session'
import { useUiStore } from '@/stores/ui'
import { useZipStore } from '@/stores/zip'

/**
 * Contenido del panel «Menú» (Hito 12A).
 *
 * Aquí vive lo poco frecuente: empezar de nuevo, avisos de configuración,
 * búsqueda de actualización y la guía de uso. La lógica de negocio se reutiliza
 * tal cual; este componente solo la orquesta.
 */
const props = defineProps<{
  /** Comprueba si hay una versión nueva del service worker. */
  checkForUpdate: (force?: boolean) => void
}>()

const clientsStore = useClientsStore()
const session = useSessionStore()
const cfdi = useCfdiStore()
const email = useEmailStore()
const zip = useZipStore()
const ui = useUiStore()

const checking = ref(false)
const checkMessage = ref('')

const warningCount = computed(() => clientsStore.warnings.length)

const warningCountLabel = computed(() => {
  if (warningCount.value === 0) {
    return 'Sin avisos'
  }
  return `${warningCount.value} ${warningCount.value === 1 ? 'aviso' : 'avisos'}`
})

async function checkUpdate(): Promise<void> {
  if (checking.value) {
    return
  }
  checking.value = true
  checkMessage.value = ''
  try {
    await Promise.resolve(props.checkForUpdate(true))
    checkMessage.value =
      'Revisado. Si hay una versión nueva, verás el aviso arriba.'
  } finally {
    checking.value = false
  }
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
  ui.reset()
  window.scrollTo({ top: 0, behavior: 'smooth' })
}
</script>

<template>
  <div class="app-menu">
    <section class="app-menu__section" aria-labelledby="menu-start-title">
      <h3 id="menu-start-title" class="app-menu__title">Entrega actual</h3>
      <button
        type="button"
        class="button button--danger-ghost"
        :disabled="zip.isGenerating"
        @click="startOver"
      >
        Empezar de nuevo
      </button>
      <p class="hint">
        Vacía archivos, checklist, XML, correo y ZIP. Se conserva el cliente
        seleccionado.
      </p>
    </section>

    <section class="app-menu__section" aria-labelledby="menu-warnings-title">
      <div class="app-menu__heading">
        <h3 id="menu-warnings-title" class="app-menu__title">
          Avisos de configuración
        </h3>
        <span class="badge" :class="warningCount ? 'badge--pending' : ''">
          {{ warningCountLabel }}
        </span>
      </div>

      <ul v-if="warningCount" class="issue-list">
        <li v-for="warning in clientsStore.warnings" :key="warning">
          {{ warning }}
        </li>
      </ul>
      <p v-else class="hint">
        La configuración de clientes no tiene avisos.
      </p>
    </section>

    <section class="app-menu__section" aria-labelledby="menu-update-title">
      <h3 id="menu-update-title" class="app-menu__title">
        Actualización de la app
      </h3>
      <p class="hint">Versión {{ version }}</p>
      <button
        type="button"
        class="button button--secondary"
        :disabled="checking"
        @click="checkUpdate"
      >
        {{ checking ? 'Revisando…' : 'Buscar actualización' }}
      </button>
      <p v-if="checkMessage" class="hint" role="status">{{ checkMessage }}</p>
    </section>

    <section class="app-menu__section" aria-labelledby="menu-help-title">
      <h3 id="menu-help-title" class="app-menu__title">Cómo se usa</h3>
      <ol class="app-menu__steps">
        <li>Elige el cliente de la entrega en el encabezado.</li>
        <li>
          Agrega los archivos y asigna cada uno al documento que corresponda;
          la app no adivina qué es cada archivo.
        </li>
        <li>
          Si hace falta, convierte imágenes a PDF, renombra archivos y empareja
          órdenes con remisiones.
        </li>
        <li>
          Revisa el resumen del ZIP y genera el paquete. Puedes descargarlo
          siempre.
        </li>
        <li>
          Abre Gmail con el correo listo y adjunta el ZIP descargado con el
          clip, desde Descargas.
        </li>
      </ol>
      <p class="hint">
        Todo se procesa en tu teléfono. Nada se sube a un servidor.
      </p>
    </section>
  </div>
</template>
