import { createPinia } from 'pinia'
import { createApp } from 'vue'

import App from './App.vue'
import './assets/styles/main.css'
import { describeGlobalError } from '@/services/globalErrors'
import { useNoticesStore } from '@/stores/notices'

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)

const notices = useNoticesStore(pinia)

/** Muestra un aviso breve y conserva el error real en la consola. */
function reportGlobalError(error: unknown, context: string): void {
  const { message, detail } = describeGlobalError(error)
  console.error(`[Empaquetador] ${context}`, detail ?? error)
  notices.reportGlobalError(message)
}

app.config.errorHandler = (error, _instance, info) => {
  reportGlobalError(error, `Error de Vue (${info})`)
}

if (typeof window !== 'undefined') {
  window.addEventListener('error', (event) => {
    reportGlobalError(event.error ?? event.message, 'Error no controlado')
  })

  window.addEventListener('unhandledrejection', (event) => {
    reportGlobalError(event.reason, 'Promesa rechazada sin manejar')
  })
}

app.mount('#app')
