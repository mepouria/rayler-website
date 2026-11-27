<template>
  <!-- Tiny inline spinner for buttons and small elements (no layout shift). -->
  <span class="rl-inline-loader" :style="{ width: `${px}px`, height: `${px}px` }" role="status" :aria-label="t('در حال انجام')" />
</template>

<script setup lang="ts">
import { t } from '../../i18n'

withDefaults(defineProps<{ px?: number }>(), { px: 14 })
</script>

<style scoped>
.rl-inline-loader{display:inline-block;flex:none;border-radius:50%;border:2px solid currentColor;border-inline-end-color:transparent;opacity:.9;animation:rlil-spin .7s linear infinite;vertical-align:-2px}
@keyframes rlil-spin{to{transform:rotate(360deg)}}
</style>
