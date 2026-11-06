import { defineStore } from 'pinia'
import { computed } from 'vue'

import { loadClientsConfig } from '@/services/clients'

/** Configuración de clientes. El cliente activo y el checklist viven en `stores/session.ts`. */
export const useClientsStore = defineStore('clients', () => {
  const loadResult = loadClientsConfig()

  const isValid = computed(() => loadResult.ok)
  const errors = computed(() => (loadResult.ok ? [] : loadResult.errors))
  const warnings = computed(() => loadResult.warnings)
  const clients = computed(() => (loadResult.ok ? loadResult.data.clients : []))
  const config = computed(() => (loadResult.ok ? loadResult.data.config : null))

  return { loadResult, isValid, errors, warnings, clients, config }
})
