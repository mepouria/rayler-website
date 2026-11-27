<template>
  <!--
    Animated avatar frames (unlocked at high Arena levels).
    Wrap an avatar element; the frame renders as a glowing animated ring.
    Keys: lime-pulse | cyber-ring | star-crown | legend-aura
  -->
  <div class="arena-frame" :class="key ? `arena-frame-${key}` : ''" aria-hidden="true">
    <span class="arena-frame-ring ring-a" />
    <span class="arena-frame-ring ring-b" />
    <span v-if="key === 'star-crown'" class="arena-frame-crown">
      <svg viewBox="0 0 24 10" fill="none"><path d="M2 9 L4.5 2 L8 6 L12 1 L16 6 L19.5 2 L22 9 Z" fill="#d7a84c"/></svg>
    </span>
    <span v-if="key === 'legend-aura'" class="arena-frame-aura" />
    <span v-if="key === 'cyber-ring'" class="arena-frame-dashes" />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ frameKey?: string | null }>()

const key = computed(() => {
  const value = String(props.frameKey || '').trim()
  return ['lime-pulse', 'cyber-ring', 'star-crown', 'legend-aura'].includes(value) ? value : ''
})
</script>

<style scoped>
.arena-frame{position:absolute;inset:-4px;border-radius:inherit;pointer-events:none;z-index:1}
.arena-frame-ring{position:absolute;inset:0;border-radius:inherit;opacity:0;transition:opacity .2s}

/* lime-pulse: breathing lime glow */
.arena-frame-lime-pulse .ring-a{opacity:1;border:2px solid rgba(200,241,105,.75);animation:af-pulse 2.4s ease-in-out infinite}
.arena-frame-lime-pulse .ring-b{opacity:1;inset:3px;border:1px dashed rgba(200,241,105,.4);animation:af-spin 14s linear infinite}
@keyframes af-pulse{0%,100%{box-shadow:0 0 8px rgba(200,241,105,.25)}50%{box-shadow:0 0 22px rgba(200,241,105,.55)}}

/* cyber-ring: rotating cyan dashes */
.arena-frame-cyber-ring .ring-a{opacity:1;border:2px solid rgba(142,214,231,.5)}
.arena-frame-cyber-ring .ring-b{opacity:1;inset:2px;border:2px dashed rgba(142,214,231,.8);animation:af-spin 9s linear infinite}
.arena-frame-dashes{position:absolute;inset:-7px;border-radius:inherit;border:1px dotted rgba(142,214,231,.35);animation:af-spin 22s linear infinite reverse}
@keyframes af-spin{to{transform:rotate(360deg)}}

/* star-crown: gold crown above the avatar */
.arena-frame-star-crown .ring-a{opacity:1;border:2px solid rgba(215,168,76,.8);box-shadow:0 0 14px rgba(215,168,76,.3)}
.arena-frame-crown{position:absolute;top:-12px;inset-inline-start:50%;transform:translateX(50%);width:26px;filter:drop-shadow(0 0 6px rgba(215,168,76,.6));animation:af-crown 3s ease-in-out infinite}
[dir="rtl"] .arena-frame-crown{transform:translateX(50%)}
.arena-frame-crown svg{display:block;width:100%}
@keyframes af-crown{0%,100%{transform:translateX(50%) translateY(0)}50%{transform:translateX(50%) translateY(-2px)}}

/* legend-aura: refined spectral aura (restrained two-tone, no rainbow) */
.arena-frame-legend-aura .ring-a{opacity:1;border:2px solid transparent;background:linear-gradient(135deg,#c8f169,#af8bfa 55%,#8ed6e7) border-box;-webkit-mask:linear-gradient(#000 0 0) padding-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude;animation:af-spin 9s linear infinite;box-shadow:0 0 16px rgba(175,139,250,.25)}
.arena-frame-legend-aura .ring-b{opacity:1;inset:4px;border:1px solid rgba(255,255,255,.22);animation:af-aura 3.6s ease-in-out infinite}
.arena-frame-aura{position:absolute;inset:-10px;border-radius:inherit;background:radial-gradient(closest-side,rgba(175,139,250,.12),transparent);animation:af-aura 3.4s ease-in-out infinite}
@keyframes af-aura{0%,100%{opacity:.4;transform:scale(.96)}50%{opacity:1;transform:scale(1.04)}}

@media (prefers-reduced-motion:reduce){
  .arena-frame *{animation:none!important}
}
</style>
