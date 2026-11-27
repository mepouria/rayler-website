<template>
  <!--
    CompanionCameo: the user's Arena companion occasionally strolls onto the
    screen from a corner, plays its idle animation and leaves again. Random
    schedule, throttled per session, fully reduced-motion aware - pure flavor.
  -->
  <Transition name="cameo">
    <div v-if="visible && activeKey" class="companion-cameo" :class="corner" role="presentation" @click="dismiss">
      <div class="cameo-bubble">{{ t('همراه آرنا تو!') }}</div>
      <ArenaCharacter :character-key="activeKey" />
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import ArenaCharacter from './ArenaCharacter.vue'
import { t } from '../../i18n'
import { useAuthStore } from '../../stores/auth'

const auth = useAuthStore()
const visible = ref(false)
const corner = ref<'tl' | 'tr' | 'bl' | 'br'>('br')
let timer: number | null = null
let hideTimer: number | null = null
const STORAGE_KEY = 'rayler.cameo.suppressed'

const activeKey = computed(() => String((auth.user as any)?.characterKey || '').trim())

function schedule() {
  // First appearance after 30-90s, then every 3-8 minutes with ~45% chance.
  const firstDelay = 30_000 + Math.random() * 60_000
  timer = window.setTimeout(() => {
    if (Math.random() < 0.45) show()
    schedule()
  }, firstDelay)
}

function show() {
  if (visible.value) return
  const corners: Array<'tl' | 'tr' | 'bl' | 'br'> = ['tl', 'tr', 'bl', 'br']
  corner.value = corners[Math.floor(Math.random() * corners.length)] || 'br'
  visible.value = true
  hideTimer = window.setTimeout(() => { visible.value = false }, 7000 + Math.random() * 3000)
}

function dismiss() {
  visible.value = false
  if (hideTimer) window.clearTimeout(hideTimer)
  try { window.localStorage.setItem(STORAGE_KEY, String(Date.now())) } catch { /* ignore */ }
}

onMounted(() => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  try {
    const suppressed = Number(window.localStorage.getItem(STORAGE_KEY) || 0)
    // If the user dismissed recently (1h), stay hidden for a while.
    if (suppressed && Date.now() - suppressed < 60 * 60 * 1000) {
      timer = window.setTimeout(schedule, 55 * 60 * 1000)
      return
    }
  } catch { /* ignore */ }
  schedule()
})

onBeforeUnmount(() => {
  if (timer) window.clearTimeout(timer)
  if (hideTimer) window.clearTimeout(hideTimer)
})
</script>

<style scoped>
.companion-cameo{position:fixed;z-index:60;display:flex;align-items:flex-end;gap:8px;cursor:pointer;pointer-events:auto}
.companion-cameo.br{bottom:14px;right:14px}
.companion-cameo.bl{bottom:14px;left:14px;flex-direction:row-reverse}
.companion-cameo.tr{top:84px;right:14px}
.companion-cameo.tl{top:84px;left:14px;flex-direction:row-reverse}
.companion-cameo :deep(.arena-character){width:58px;height:58px;filter:drop-shadow(0 10px 18px #000a)}
.cameo-bubble{padding:6px 11px;border-radius:12px;border:1px solid rgba(177,199,220,.2);background:rgba(13,19,28,.92);color:#dfe9f3;font-size:10px;font-weight:700;box-shadow:0 10px 26px #0008;margin-bottom:26px;white-space:nowrap}
.companion-cameo.tr .cameo-bubble,.companion-cameo.br .cameo-bubble{margin-bottom:0;align-self:center}
.cameo-enter-active,.cameo-leave-active{transition:transform .7s cubic-bezier(.2,.8,.2,1),opacity .5s}
.cameo-enter-from,.cameo-leave-to{opacity:0;transform:translateY(18px) scale(.86)}
.companion-cameo.tl.cameo-enter-from,.companion-cameo.bl.cameo-enter-from{transform:translateX(-30px) scale(.86)}
.companion-cameo.tl.cameo-leave-to,.companion-cameo.bl.cameo-leave-to{transform:translateX(-30px) scale(.86)}
@media (max-width:640px){
  .companion-cameo :deep(.arena-character){width:44px;height:44px}
  .cameo-bubble{font-size:9px;padding:5px 9px}
}
@media (prefers-reduced-motion:reduce){.companion-cameo{display:none}}
</style>
