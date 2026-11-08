<script setup lang="ts">
import CfdiInfoPanel from '@/components/CfdiInfoPanel.vue'
import ClientSelect from '@/components/ClientSelect.vue'
import EmailForm from '@/components/EmailForm.vue'
import GlobalErrorNotice from '@/components/GlobalErrorNotice.vue'
import PairingPanel from '@/components/PairingPanel.vue'
import PwaUpdateNotice from '@/components/PwaUpdateNotice.vue'
import SatHelper from '@/components/SatHelper.vue'
import SlotChecklist from '@/components/SlotChecklist.vue'
import WorkspacePanel from '@/components/WorkspacePanel.vue'
import ZipActions from '@/components/ZipActions.vue'
import ZipSummary from '@/components/ZipSummary.vue'
import { useWorkGuard } from '@/composables/useWorkGuard'
import { useClientsStore } from '@/stores/clients'
import { useSessionStore } from '@/stores/session'

const clientsStore = useClientsStore()
const session = useSessionStore()

// Avisa antes de recargar o cerrar si hay archivos cargados.
useWorkGuard()
</script>

<template>
  <div
    class="app"
    :class="{ 'app--with-action-bar': session.currentClient }"
  >
    <header class="app__header">
      <p class="app__eyebrow">Empaquetador</p>
      <h1 class="app__title">Entregas listas para enviar</h1>
      <p class="app__subtitle">Hito 11 · PWA, robustez móvil y documentación</p>
    </header>

    <div class="app-notices" aria-label="Avisos de la aplicación">
      <GlobalErrorNotice />
      <PwaUpdateNotice />
    </div>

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
          <WorkspacePanel />
          <PairingPanel />
          <CfdiInfoPanel />
          <SatHelper />
          <SlotChecklist />
          <EmailForm />
          <ZipSummary />
          <ZipActions />
        </template>

        <section v-else class="card card--muted" aria-labelledby="no-client-title">
          <h2 id="no-client-title" class="card__title">Elige un cliente</h2>
          <p class="card__text">
            Al seleccionarlo verás su checklist de documentos, podrás agregar
            archivos y asignarlos.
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
      </template>
    </main>

    <footer class="app__footer">
      <p>Todo se procesa en tu teléfono. Nada se sube a un servidor.</p>
    </footer>
  </div>
</template>
