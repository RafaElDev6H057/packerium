<script setup lang="ts">
import { useNoticesStore } from '@/stores/notices'

const notices = useNoticesStore()
</script>

<template>
  <div
    v-if="notices.notice"
    class="app-notice app-notice--info"
    role="status"
    aria-live="polite"
  >
    <p class="app-notice__text">{{ notices.notice }}</p>
    <div class="app-notice__actions">
      <button
        type="button"
        class="button button--ghost"
        @click="notices.dismissNotice()"
      >
        Cerrar
      </button>
    </div>
  </div>
</template>
