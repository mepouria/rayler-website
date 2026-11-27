<template>
  <!-- Bad sport mark: a party-horn icon shown on restricted profiles. -->
  <span class="bad-sport-mark" :title="titleText">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M5.5 21 14 12.5" />
      <path d="M14 8.5c1.5-3.5 5-5 8-4.5-.5 3-2.5 6-6 6.5" />
      <path d="M11 11.5 7 7.5c-.5-1 -.3-2.3.5-3.1.8-.8 2.1-1 3.1-.5l4 4" />
      <path d="m14.5 12.5 4 4" />
      <path d="M16.5 14.5 19 12" />
      <path d="m18.5 16.5 2.5-2.5" />
    </svg>
    <span v-if="label" class="bad-sport-label">{{ label }}</span>
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { t } from '../../i18n'

const props = defineProps<{ label?: string; until?: string | null }>()

const titleText = computed(() => {
  if (!props.until) return t('محدودیت دائمی به دلیل رفتار نامناسب')
  const date = new Date(props.until)
  return t('محدودیت موقت به دلیل رفتار نامناسب') + ' · ' +
    new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium' }).format(date)
})
</script>

<style scoped>
.bad-sport-mark{display:inline-flex;align-items:center;gap:5px;padding:3px 9px;border-radius:999px;border:1px solid rgba(231,189,122,.45);background:rgba(231,189,122,.1);color:#e7bd7a}
.bad-sport-mark svg{width:13px;height:13px;flex:none;animation:bs-wiggle 3.5s ease-in-out infinite}
.bad-sport-label{font-size:9px;font-weight:800;letter-spacing:.03em}
@keyframes bs-wiggle{0%,88%,100%{transform:rotate(0)}90%{transform:rotate(-14deg)}94%{transform:rotate(10deg)}97%{transform:rotate(-5deg)}}
@media (prefers-reduced-motion:reduce){.bad-sport-mark svg{animation:none}}
</style>
