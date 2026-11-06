<script setup lang="ts">
import { useClientsStore } from '@/stores/clients'

const store = useClientsStore()

function documentSummary(count: number): string {
  return count === 1 ? '1 documento' : `${count} documentos`
}
</script>

<template>
  <div class="app">
    <header class="app__header">
      <p class="app__eyebrow">Empaquetador</p>
      <h1 class="app__title">Entregas listas para enviar</h1>
      <p class="app__subtitle">Hito 1 · Configuración de clientes</p>
    </header>

    <main class="app__main">
      <section
        v-if="!store.isValid"
        class="card card--error"
        role="alert"
        aria-labelledby="config-error-title"
      >
        <h2 id="config-error-title" class="card__title">No se pudo cargar la configuración</h2>
        <p class="card__text">
          Revisa <code>src/data/clients.json</code> y corrige lo siguiente:
        </p>
        <ul class="issue-list">
          <li v-for="error in store.errors" :key="error">{{ error }}</li>
        </ul>
      </section>

      <template v-else>
        <section class="card" aria-labelledby="config-ok-title">
          <div class="status">
            <span class="status__dot" aria-hidden="true"></span>
            <h2 id="config-ok-title" class="card__title">Configuración válida</h2>
          </div>
          <p class="card__text">
            {{ store.clients.length }} perfiles cargados desde <code>clients.json</code>.
          </p>

          <ul class="client-list">
            <li v-for="client in store.clients" :key="client.id" class="client">
              <div class="client__head">
                <span class="client__name">{{ client.name }}</span>
                <span class="client__id">{{ client.id }}</span>
              </div>
              <p class="client__meta">
                {{ documentSummary(client.documents.length) }} ·
                {{ client.to.length }} destinatario(s)
              </p>
              <span v-if="client.showSatHelper" class="badge">Ayuda SAT</span>
            </li>
          </ul>
        </section>

        <section
          v-if="store.warnings.length"
          class="card card--warning"
          aria-labelledby="warnings-title"
        >
          <h2 id="warnings-title" class="card__title">Avisos</h2>
          <ul class="issue-list">
            <li v-for="warning in store.warnings" :key="warning">{{ warning }}</li>
          </ul>
        </section>

        <section class="card card--muted" aria-labelledby="next-title">
          <h2 id="next-title" class="card__title">Siguiente hito</h2>
          <p class="card__text">
            Hito 2: seleccionar el cliente y mostrar su checklist de documentos.
          </p>
        </section>
      </template>
    </main>

    <footer class="app__footer">
      <p>Todo se procesa en tu teléfono. Nada se sube a un servidor.</p>
    </footer>
  </div>
</template>
