<script setup lang="ts">
import { useNoticesStore } from '@/stores/notices'

const notices = useNoticesStore()
</script>

<template>
  <div
    v-if="notices.globalError"
    class="app-notice app-notice--error"
    role="alert"
  >
    <p class="app-notice__text">{{ notices.globalError }}</p>
    <div class="app-notice__actions">
      <button
        type="button"
        class="button button--ghost"
        @click="notices.dismissGlobalError()"
      >
        Cerrar
      </button>
    </div>
  </div>
</template>
