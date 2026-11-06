<script setup lang="ts">
import { computed } from 'vue'

import {
  buildTemplateValues,
  renderTemplate,
  renderZipFileName,
  unresolvedTemplateVariables,
} from '@/services/templates'
import { useCfdiStore } from '@/stores/cfdi'
import { useSessionStore } from '@/stores/session'

const session = useSessionStore()
const cfdi = useCfdiStore()
const client = computed(() => session.currentClient)

const values = computed(() =>
  buildTemplateValues(client.value?.name ?? '', cfdi.data),
)

const subject = computed(() => {
  if (!client.value) {
    return ''
  }
  if (!cfdi.data) {
    return client.value.subjectTemplate
  }
  return renderTemplate(client.value.subjectTemplate, values.value)
})

const zipName = computed(() => {
  if (!client.value || !cfdi.data) {
    return null
  }
  return renderZipFileName(client.value.zipNameTemplate, values.value)
})

const unresolved = computed(() => {
  if (!client.value || !cfdi.data) {
    return []
  }
  const found = [
    ...unresolvedTemplateVariables(subject.value),
    ...unresolvedTemplateVariables(zipName.value ?? ''),
  ]
  return [...new Set(found)]
})

const unresolvedLabel = computed(() =>
  unresolved.value.map((variable) => `{${variable}}`).join(', '),
)
</script>

<template>
  <section v-if="client" class="card" aria-labelledby="email-title">
    <h2 id="email-title" class="card__title">Correo</h2>
    <p class="card__text">
      Datos del perfil. Por ahora son de solo lectura; podrás editarlos antes de
      enviar.
    </p>

    <dl class="email-summary">
      <div class="email-summary__row">
        <dt>Para</dt>
        <dd>
          <span v-if="client.to.length === 0" class="text-warning">
            Sin correos configurados (edita clients.json)
          </span>
          <span v-else>{{ client.to.join(', ') }}</span>
        </dd>
      </div>

      <div class="email-summary__row">
        <dt>CC</dt>
        <dd>
          <span v-if="client.cc.length === 0" class="text-muted">
            Sin copia oculta
          </span>
          <span v-else>{{ client.cc.join(', ') }}</span>
        </dd>
      </div>

      <div class="email-summary__row">
        <dt>Asunto</dt>
        <dd>
          <code>{{ subject }}</code>
        </dd>
      </div>

      <div class="email-summary__row">
        <dt>Nombre del ZIP</dt>
        <dd>
          <code v-if="zipName">{{ zipName }}</code>
          <span v-else class="text-muted">
            Se calculará al cargar el XML
          </span>
        </dd>
      </div>
    </dl>

    <p v-if="unresolved.length" class="hint text-warning" role="status">
      Faltan datos para completar la plantilla. Estas variables se muestran tal
      cual: {{ unresolvedLabel }}.
    </p>

    <p v-else-if="cfdi.data" class="hint">
      El asunto y el nombre del ZIP usan los datos del XML cargado. El ZIP se
      generará en un paso posterior.
    </p>
    <p v-else class="hint">
      El asunto se completará con el sufijo del UUID cuando cargues el XML.
    </p>
  </section>
</template>
