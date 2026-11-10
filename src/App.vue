<script setup lang="ts">
import { computed } from 'vue'

import AppMenu from '@/components/AppMenu.vue'
import AppNotice from '@/components/AppNotice.vue'
import BottomSheet from '@/components/BottomSheet.vue'
import CfdiInfoPanel from '@/components/CfdiInfoPanel.vue'
import ClientSelect from '@/components/ClientSelect.vue'
import EmailForm from '@/components/EmailForm.vue'
import EmptyState from '@/components/EmptyState.vue'
import GlobalErrorNotice from '@/components/GlobalErrorNotice.vue'
import PairingPanel from '@/components/PairingPanel.vue'
import ProgressStrip from '@/components/ProgressStrip.vue'
import PwaUpdateNotice from '@/components/PwaUpdateNotice.vue'
import SatHelper from '@/components/SatHelper.vue'
import SlotChecklist from '@/components/SlotChecklist.vue'
import ToolChips from '@/components/ToolChips.vue'
import WorkspacePanel from '@/components/WorkspacePanel.vue'
import ZipActions from '@/components/ZipActions.vue'
import ZipSummary from '@/components/ZipSummary.vue'
import { providePwaUpdate } from '@/composables/usePwaUpdateContext'
import { usePanelHistoryGuard } from '@/composables/usePanelHistoryGuard'
import { useWorkGuard } from '@/composables/useWorkGuard'
import {
  buildCriticalNotice,
  buildProgressSummary,
  buildToolChips,
  type ToolChipId,
} from '@/services/uiSummary'
import { useCfdiStore } from '@/stores/cfdi'
import { useClientsStore } from '@/stores/clients'
import { useEmailStore } from '@/stores/email'
import { usePairingStore } from '@/stores/pairing'
import { useSessionStore } from '@/stores/session'
import { useUiStore, type PanelId } from '@/stores/ui'
import { useWorkspaceStore } from '@/stores/workspace'
import { useZipStore } from '@/stores/zip'

const clientsStore = useClientsStore()
const session = useSessionStore()
const workspace = useWorkspaceStore()
const cfdi = useCfdiStore()
const email = useEmailStore()
const pairing = usePairingStore()
const zip = useZipStore()
const ui = useUiStore()

// Avisa antes de recargar o cerrar si hay archivos cargados.
useWorkGuard()
// El botón Atrás de Android cierra el panel abierto.
usePanelHistoryGuard()
// Una sola instancia de la lógica PWA para el aviso y el menú.
const pwa = providePwaUpdate()

const progressSummary = computed(() =>
  buildProgressSummary(session.progress, workspace.totalBytes),
)

const chips = computed(() =>
  buildToolChips({
    hasSatHelper: session.currentClient?.showSatHelper === true,
    usesPairing: pairing.enabled,
    cfdiMissing: session.currentClient !== null && cfdi.data === null,
    zipBlockers: zip.plan.blockers.length,
    zipWarnings: zip.plan.warnings.length,
    toCount: email.to.length,
    ccCount: email.cc.length,
    readyDocuments: session.progress?.ready ?? 0,
    totalDocuments: session.progress?.total ?? 0,
  }),
)

const criticalNotice = computed(() =>
  buildCriticalNotice(zip.plan.blockers),
)

const configurationWarningCount = computed(() => clientsStore.warnings.length)

const activeToolChip = computed<string | null>(() => {
  if (ui.activePanel === 'xmlSat') {
    return 'xml-sat'
  }
  if (ui.activePanel === null || ui.activePanel === 'menu') {
    return null
  }
  return ui.activePanel
})

const usesSatHelper = computed(
  () => session.currentClient?.showSatHelper === true,
)

const panelForChip: Record<ToolChipId, PanelId> = {
  email: 'email',
  xml: 'xml',
  'xml-sat': 'xmlSat',
  zip: 'zip',
  documents: 'documents',
  pairing: 'pairing',
}

function openChip(id: ToolChipId): void {
  ui.openPanel(panelForChip[id])
}

function openDocuments(): void {
  ui.openPanel('documents')
}

function openZipPanel(): void {
  ui.openPanel('zip')
}
</script>

<template>
  <div
    class="app"
    :class="{ 'app--with-action-bar': session.currentClient }"
  >
    <header class="app__header">
      <p class="app__brand">Empaquetador</p>

      <ClientSelect v-if="clientsStore.isValid" />

      <button
        type="button"
        class="menu-button"
        aria-haspopup="dialog"
        :aria-expanded="ui.activePanel === 'menu'"
        @click="ui.togglePanel('menu')"
      >
        <span class="menu-button__icon" aria-hidden="true">☰</span>
        <span>Menú</span>
        <span
          v-if="configurationWarningCount"
          class="menu-button__badge"
          :aria-label="`${configurationWarningCount} avisos de configuración`"
        >
          {{ configurationWarningCount }}
        </span>
      </button>
    </header>

    <div class="app-notices" aria-label="Avisos de la aplicación">
      <GlobalErrorNotice />
      <AppNotice />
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
        <template v-if="session.currentClient">
          <ProgressStrip
            :label="progressSummary.label"
            :missing-label="progressSummary.missingLabel"
            @open="openDocuments"
          />

          <WorkspacePanel />

          <ToolChips
            :chips="chips"
            :active-panel="activeToolChip"
            @open="openChip"
          />

          <div
            v-if="criticalNotice"
            class="critical-notice"
            role="alert"
          >
            <p class="critical-notice__text">{{ criticalNotice.text }}</p>
            <button
              type="button"
              class="button button--ghost critical-notice__action"
              @click="openZipPanel"
            >
              Revisar
            </button>
          </div>
        </template>

        <section
          v-else
          class="card card--muted"
          aria-label="Elige un cliente para empezar"
        >
          <EmptyState
            kind="client"
            title="Elige un cliente para empezar"
            text="Verás sus documentos, correos y asunto; después agrega los archivos."
          />
        </section>
      </template>
    </main>

    <ZipActions v-if="session.currentClient" />

    <BottomSheet
      :open="ui.activePanel === 'menu'"
      title="Menú"
      @close="ui.closePanel()"
    >
      <AppMenu :check-for-update="pwa.checkForUpdate" />
    </BottomSheet>

    <template v-if="session.currentClient">
      <BottomSheet
        :open="ui.activePanel === 'documents'"
        title="Documentos"
        @close="ui.closePanel()"
      >
        <SlotChecklist />
      </BottomSheet>

      <BottomSheet
        :open="ui.activePanel === 'email'"
        title="Correo"
        @close="ui.closePanel()"
      >
        <EmailForm />
      </BottomSheet>

      <BottomSheet
        v-if="!usesSatHelper"
        :open="ui.activePanel === 'xml'"
        title="Datos del XML"
        @close="ui.closePanel()"
      >
        <CfdiInfoPanel />
        <p v-if="!cfdi.hasSourceFile" class="card__text">
          Asigna el XML de la factura en su documento para ver aquí el sufijo
          del UUID y los RFC.
        </p>
      </BottomSheet>

      <BottomSheet
        v-else
        :open="ui.activePanel === 'xmlSat'"
        title="XML y SAT"
        @close="ui.closePanel()"
      >
        <CfdiInfoPanel />
        <SatHelper :show-fields="false" />
      </BottomSheet>

      <BottomSheet
        :open="ui.activePanel === 'zip'"
        title="Resumen del ZIP"
        @close="ui.closePanel()"
      >
        <ZipSummary />
      </BottomSheet>

      <BottomSheet
        :open="ui.activePanel === 'pairing'"
        title="Emparejar"
        @close="ui.closePanel()"
      >
        <PairingPanel />
      </BottomSheet>
    </template>
  </div>
</template>
