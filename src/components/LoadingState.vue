<!--
  Global loading state panel - gaming hex loader with an optional label.
  Use for content areas while data loads (NOT a full-screen blocker).
-->
<template>
  <div class="loading-state rl-loading-panel" role="status">
    <AppLoader size="md" :label="label || t('در حال دریافت اطلاعات...')" />
  </div>
</template>

<script setup lang="ts">
import AppLoader from './ui/AppLoader.vue'
import { t } from '../i18n'

defineProps<{ label?: string }>()
</script>

<style scoped>
.rl-loading-panel{display:grid;place-items:center;padding:44px 18px}
</style>
