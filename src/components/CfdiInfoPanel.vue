<script setup lang="ts">
import { computed } from 'vue'

import CopyButton from '@/components/CopyButton.vue'
import { useCfdiStore } from '@/stores/cfdi'

const cfdi = useCfdiStore()
const data = computed(() => cfdi.data)
</script>

<template>
  <section
    v-if="cfdi.hasSourceFile"
    class="card cfdi-panel"
    aria-labelledby="cfdi-title"
  >
    <h2 id="cfdi-title" class="card__title">Datos del XML</h2>
    <p v-if="cfdi.sourceFileName" class="card__text">
      Archivo: <strong class="cfdi-panel__file">{{ cfdi.sourceFileName }}</strong>
    </p>

    <p v-if="cfdi.isLoading" class="cfdi-panel__loading" role="status">
      Leyendo el XML…
    </p>

    <div v-else-if="cfdi.error" class="cfdi-panel__error" role="alert">
      <p>{{ cfdi.error }}</p>
      <p class="hint">
        Revisa que sea el XML original de la factura o vuelve a asignarlo.
      </p>
    </div>

    <template v-else-if="data">
      <div class="cfdi-suffix">
        <p class="cfdi-suffix__label">Sufijo del UUID (para el asunto)</p>
        <p class="cfdi-suffix__value">{{ data.uuidSuffix }}</p>
        <CopyButton
          :value="data.uuidSuffix"
          label="Copiar sufijo"
          copied-label="Sufijo copiado"
          aria-label="Copiar el sufijo del UUID"
          variant="primary"
        />
      </div>

      <dl class="cfdi-fields">
        <div class="cfdi-field">
          <dt>UUID completo</dt>
          <dd class="cfdi-field__value">{{ data.uuid }}</dd>
          <CopyButton
            :value="data.uuid"
            label="Copiar UUID"
            copied-label="UUID copiado"
            aria-label="Copiar el UUID completo"
          />
        </div>

        <div class="cfdi-field">
          <dt>RFC Emisor</dt>
          <dd v-if="data.rfcEmisor" class="cfdi-field__value">
            {{ data.rfcEmisor }}
          </dd>
          <dd v-else class="cfdi-field__value text-muted">No disponible</dd>
          <CopyButton
            v-if="data.rfcEmisor"
            :value="data.rfcEmisor"
            label="Copiar RFC Emisor"
            copied-label="RFC copiado"
            aria-label="Copiar el RFC del emisor"
          />
        </div>

        <div class="cfdi-field">
          <dt>RFC Receptor</dt>
          <dd v-if="data.rfcReceptor" class="cfdi-field__value">
            {{ data.rfcReceptor }}
          </dd>
          <dd v-else class="cfdi-field__value text-muted">No disponible</dd>
          <CopyButton
            v-if="data.rfcReceptor"
            :value="data.rfcReceptor"
            label="Copiar RFC Receptor"
            copied-label="RFC copiado"
            aria-label="Copiar el RFC del receptor"
          />
        </div>
      </dl>
    </template>

    <ul
      v-if="cfdi.warnings.length"
      class="cfdi-warnings"
      aria-label="Advertencias del XML"
    >
      <li v-for="warning in cfdi.warnings" :key="warning">{{ warning }}</li>
    </ul>
  </section>
</template>
