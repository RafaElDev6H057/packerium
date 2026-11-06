<script setup lang="ts">
import ClientSelect from '@/components/ClientSelect.vue'
import EmailPreview from '@/components/EmailPreview.vue'
import SlotChecklist from '@/components/SlotChecklist.vue'
import { useClientsStore } from '@/stores/clients'
import { useSessionStore } from '@/stores/session'

const clientsStore = useClientsStore()
const session = useSessionStore()
</script>

<template>
  <div class="app">
    <header class="app__header">
      <p class="app__eyebrow">Empaquetador</p>
      <h1 class="app__title">Entregas listas para enviar</h1>
      <p class="app__subtitle">Hito 2 · Cliente y checklist</p>
    </header>

    <main class="app__main">
      <section
        v-if="!clientsStore.isValid"
        class="card card--error"
        role="alert"
        aria-labelledby="config-error-title"
      >
        <h2 id="config-error-title" class="card__title">
          No se pudo cargar la configuración
        </h2>
        <p class="card__text">
          Revisa <code>src/data/clients.json</code> y corrige lo siguiente:
        </p>
        <ul class="issue-list">
          <li v-for="error in clientsStore.errors" :key="error">{{ error }}</li>
        </ul>
      </section>

      <template v-else>
        <ClientSelect />

        <template v-if="session.currentClient">
          <SlotChecklist />
          <EmailPreview />
        </template>

        <section v-else class="card card--muted" aria-labelledby="no-client-title">
          <h2 id="no-client-title" class="card__title">Elige un cliente</h2>
          <p class="card__text">
            Al seleccionarlo verás su checklist de documentos y los datos del
            correo.
          </p>
        </section>

        <section
          v-if="clientsStore.warnings.length"
          class="card card--warning"
          aria-labelledby="warnings-title"
        >
          <h2 id="warnings-title" class="card__title">Avisos de configuración</h2>
          <ul class="issue-list">
            <li v-for="warning in clientsStore.warnings" :key="warning">
              {{ warning }}
            </li>
          </ul>
        </section>

        <section class="card card--muted" aria-labelledby="next-title">
          <h2 id="next-title" class="card__title">Siguiente paso</h2>
          <p class="card__text">
            En el Hito 3 podrás cargar los archivos y asignarlos a cada documento
            del checklist.
          </p>
        </section>
      </template>
    </main>

    <footer class="app__footer">
      <p>Todo se procesa en tu teléfono. Nada se sube a un servidor.</p>
    </footer>
  </div>
</template>
