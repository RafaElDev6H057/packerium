import { defineStore } from 'pinia'
import { computed } from 'vue'

import { loadClientsConfig } from '@/services/clients'

/** Estado de la configuración de clientes. En el Hito 2 se añadirá el cliente activo. */
export const useClientsStore = defineStore('clients', () => {
  const loadResult = loadClientsConfig()

  const isValid = computed(() => loadResult.ok)
  const errors = computed(() => (loadResult.ok ? [] : loadResult.errors))
  const warnings = computed(() => loadResult.warnings)
  const clients = computed(() => (loadResult.ok ? loadResult.data.clients : []))
  const config = computed(() => (loadResult.ok ? loadResult.data.config : null))

  return { loadResult, isValid, errors, warnings, clients, config }
})
