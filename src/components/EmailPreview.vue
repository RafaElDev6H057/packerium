<script setup lang="ts">
import { computed } from 'vue'

import { useSessionStore } from '@/stores/session'

const session = useSessionStore()
const client = computed(() => session.currentClient)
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
        <dd><code>{{ client.subjectTemplate }}</code></dd>
      </div>
    </dl>

    <p class="hint">
      El asunto se completará con el sufijo del UUID cuando cargues el XML.
    </p>
  </section>
</template>
