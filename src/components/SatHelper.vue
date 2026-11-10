<script setup lang="ts">
import { computed } from 'vue'

import CopyButton from '@/components/CopyButton.vue'
import { buildSatHelperState } from '@/services/satHelper'
import { useCfdiStore } from '@/stores/cfdi'
import { useClientsStore } from '@/stores/clients'
import { useSessionStore } from '@/stores/session'

/**
 * Ayuda para la consulta de verificación del SAT (Hito 10).
 *
 * Solo se muestra cuando el perfil activo declara `showSatHelper`. La lógica
 * vive en `services/satHelper.ts`; este componente solo pinta el estado y
 * reutiliza `CopyButton`/`useClipboard`. No usa iframe, no automatiza el
 * captcha y no prellena el formulario del portal.
 *
 * Se coloca justo después de «Datos del XML» porque el usuario primero carga
 * el XML, copia los datos y después asigna el PDF del SAT en el checklist.
 *
 * En el Hito 12A, cuando se muestra junto a `CfdiInfoPanel` dentro del panel
 * combinado «XML y SAT», `showFields` se desactiva para no repetir los mismos
 * UUID/RFC dos veces.
 */

withDefaults(
  defineProps<{
    /** Muestra los campos copiables (UUID/RFC). En modo combinado se ocultan. */
    showFields?: boolean
  }>(),
  { showFields: true },
)

const session = useSessionStore()
const clientsStore = useClientsStore()
const cfdi = useCfdiStore()

const state = computed(() =>
  buildSatHelperState(
    session.currentClient,
    clientsStore.config,
    cfdi.data,
  ),
)
</script>

<template>
  <section
    v-if="state.visible"
    class="card sat-helper"
    aria-labelledby="sat-helper-title"
  >
    <h2 id="sat-helper-title" class="card__title">
      Ayuda para la consulta del SAT
    </h2>
    <p class="card__text">
      La consulta se hace en el portal del SAT. La app no resuelve el captcha ni
      envía tus datos: solo te ayuda a copiarlos.
    </p>

    <p v-if="state.urlError" class="sat-helper__warning" role="alert">
      {{ state.urlError }}
    </p>
    <a
      v-else-if="state.url"
      class="button button--primary sat-helper__portal"
      :href="state.url"
      target="_blank"
      rel="noopener noreferrer"
    >
      Abrir portal del SAT
    </a>

    <p
      v-if="!state.hasCfdi"
      class="checklist-note checklist-note--warning"
      role="status"
    >
      {{ state.emptyMessage }}
    </p>

    <!-- Reutiliza los estilos de campos del panel CFDI para no duplicarlos.
         En el panel combinado «XML y SAT» se ocultan: CfdiInfoPanel ya muestra
         los mismos UUID y RFC con sus botones Copiar. -->
    <dl v-if="showFields" class="cfdi-fields sat-helper__fields">
      <div v-for="field in state.fields" :key="field.key" class="cfdi-field">
        <dt>{{ field.label }}</dt>
        <dd v-if="field.value" class="cfdi-field__value">
          {{ field.value }}
        </dd>
        <dd v-else class="cfdi-field__value text-muted">No disponible</dd>

        <CopyButton
          v-if="field.value"
          :value="field.value"
          :label="field.copyLabel"
          copied-label="Copiado"
          :aria-label="field.copyLabel"
        />
        <!-- Sin XML se muestran deshabilitados; con XML y RFC ausente no hay botón. -->
        <CopyButton
          v-else-if="!state.hasCfdi"
          value=""
          :label="field.copyLabel"
          copied-label="Copiado"
          :aria-label="field.copyLabel"
          :disabled="true"
        />
      </div>
    </dl>

    <ol class="sat-helper__steps">
      <li v-for="step in state.steps" :key="step">{{ step }}</li>
    </ol>
  </section>
</template>
