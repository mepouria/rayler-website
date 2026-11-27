<template>
  <!--
    Rayler gaming loader: a rotating hex-core with a pulsing center.
    Sizes: xs (inline) / sm / md (default) / lg (full-page).
  -->
  <div class="rl-loader" :class="`rl-loader-${size}`" role="status" :aria-label="label || t('در حال بارگذاری')">
    <svg class="rl-loader-hex" viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <path class="rl-loader-ring" d="M32 4 56 18v28L32 60 8 46V18Z" />
      <path class="rl-loader-ring rl-loader-ring-b" d="M32 12 49 22v20L32 52 15 42V22Z" />
      <path class="rl-loader-core" d="M32 24l8 5v6l-8 5-8-5v-6Z" />
    </svg>
    <span v-if="label" class="rl-loader-label">{{ label }}</span>
  </div>
</template>

<script setup lang="ts">
import { t } from '../../i18n'

withDefaults(defineProps<{ size?: 'xs' | 'sm' | 'md' | 'lg'; label?: string }>(), { size: 'md' })
</script>

<style scoped>
.rl-loader{display:inline-flex;align-items:center;gap:10px;justify-content:center}
.rl-loader-hex{width:34px;height:34px;overflow:visible}
.rl-loader-xs .rl-loader-hex{width:16px;height:16px}
.rl-loader-sm .rl-loader-hex{width:22px;height:22px}
.rl-loader-lg .rl-loader-hex{width:64px;height:64px}
.rl-loader-ring{stroke:rgba(200,241,105,.9);stroke-width:3;fill:none;stroke-linejoin:round;transform-origin:center;animation:rlx-spin 1.6s linear infinite}
.rl-loader-ring-b{stroke:rgba(142,214,231,.65);stroke-width:2;animation-duration:2.4s;animation-direction:reverse}
.rl-loader-core{fill:#c8f169;transform-origin:center;animation:rlx-pulse 1.2s ease-in-out infinite}
.rl-loader-label{color:#8fa0b3;font-size:11px;font-weight:600;letter-spacing:.3px}
.rl-loader-lg .rl-loader-label{font-size:12px}
@keyframes rlx-spin{to{transform:rotate(360deg)}}
@keyframes rlx-pulse{0%,100%{transform:scale(.6);opacity:.65}50%{transform:scale(1);opacity:1}}
@media (prefers-reduced-motion:reduce){.rl-loader-ring,.rl-loader-core{animation-duration:3s}}
</style>
