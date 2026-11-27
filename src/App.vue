<template>
  <RouterView />
  <!-- Tiny salted XP toasts (Arena progression feedback) -->
  <XpToaster />
  <div v-if="maintenance.active" class="maintenance-screen" role="status">
    <div class="maintenance-card"><div class="maintenance-mark"><Wrench :size="25"/></div><span class="eyebrow">RAYLER PLATFORM</span><h1>{{ $t('در حال تعمیر و به‌روزرسانی') }}</h1><p>{{ maintenance.message }}</p><small>{{ $t('لطفاً بعداً دوباره مراجعه کنید.') }}</small></div>
  </div>
  <div v-if="notice.message" class="toast" :class="`toast-${notice.type}`" role="status">
    <component :is="notice.type === 'error' ? AlertCircle : CheckCircle2" :size="18" />
    <span>{{ notice.message }}</span>
    <button class="icon-button toast-close" :aria-label="$t('بستن')" @click="clearNotice"><X :size="16" /></button>
  </div>
  <div v-if="confirmation.open" class="modal-backdrop confirm-backdrop" @click.self="settleConfirmation(false)">
    <section class="modal-card confirm-card" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
      <div class="confirm-symbol"><ShieldAlert :size="22" /></div>
      <div class="modal-head confirm-head"><div><span class="eyebrow">{{ $t('ACTION CONFIRMATION') }}</span><h2 id="confirm-title">{{ confirmation.title }}</h2></div></div>
      <p class="confirm-message">{{ confirmation.message }}</p>
      <div class="confirm-actions"><button class="btn btn-quiet" @click="settleConfirmation(false)">{{ $t('انصراف') }}</button><button class="btn btn-primary" @click="settleConfirmation(true)">{{ confirmation.confirmLabel }}</button></div>
    </section>
  </div>
</template>
<script setup lang="ts">
import { getCurrentInstance, onMounted, onUnmounted, reactive } from 'vue'
import { AlertCircle, CheckCircle2, ShieldAlert, Wrench, X } from 'lucide-vue-next'
import { RouterView } from 'vue-router'
import { setNoticeHandler, setConfirmHandler } from './api/client'
import { useParallax } from './composables/useParallax'
import { vReveal } from './composables/useReveal'
import { t } from './i18n'
import { api } from './api/client'
import { useAuthStore } from './stores/auth'
import XpToaster from './components/gamification/XpToaster.vue'

// Register the reveal directive globally + start the parallax engine.
const app = getCurrentInstance()?.appContext.app
if (app) app.directive('reveal', vReveal)
useParallax(null, { mouse: false })

const notice = reactive({ message: '', type: 'success' as 'success' | 'error' })
const maintenance = reactive({active:false,message:'در حال انجام به‌روزرسانی برنامه‌ریزی‌شده هستیم. لطفاً کمی بعد مراجعه کنید.'})
const auth = useAuthStore()
const confirmation = reactive({ open: false, title: '', message: '', confirmLabel: t('ادامه') })
let timer: ReturnType<typeof setTimeout> | undefined
let confirmationResolver: ((accepted: boolean) => void) | null = null
function showNotice(message: string, type: 'success' | 'error' = 'success') {
  notice.message = message; notice.type = type
  if (timer) clearTimeout(timer)
  timer = setTimeout(() => { notice.message = '' }, 4200)
}
function clearNotice() { notice.message = '' }
function requestConfirmation(message: string, title = t('تأیید عملیات'), confirmLabel = t('ادامه')) {
  if (confirmationResolver) confirmationResolver(false)
  confirmation.open = true; confirmation.title = title; confirmation.message = message; confirmation.confirmLabel = confirmLabel
  return new Promise<boolean>((resolve) => { confirmationResolver = resolve })
}
function settleConfirmation(accepted: boolean) {
  confirmation.open = false; const resolve = confirmationResolver; confirmationResolver = null; resolve?.(accepted)
}
onMounted(async () => { setNoticeHandler(showNotice); setConfirmHandler(requestConfirmation); try { await auth.restore(); const config=await api.get<any>('/v1/public/config'); const privileged=auth.isOwner||auth.isSuperuser; maintenance.active=!privileged&&(config?.maintenance_mode==='website'||config?.maintenance_mode==='platform'); maintenance.message=config?.maintenance_message||maintenance.message } catch { /* public config can be unavailable while backend is restarting */ } })
onUnmounted(() => { if (timer) clearTimeout(timer); setNoticeHandler(null); setConfirmHandler(null); settleConfirmation(false) })
</script>
<style scoped>
.maintenance-screen{position:fixed;inset:0;z-index:10000;display:grid;place-items:center;padding:24px;background:rgba(8,10,12,.96);backdrop-filter:blur(18px)}.maintenance-card{width:min(520px,100%);padding:clamp(26px,5vw,42px);border:1px solid var(--line);border-radius:22px;background:linear-gradient(145deg,#14171d,#0e1014);text-align:center;box-shadow:0 30px 100px rgba(0,0,0,.45)}.maintenance-mark{width:58px;height:58px;margin:0 auto 20px;display:grid;place-items:center;border:1px solid rgba(200,241,105,.25);border-radius:17px;background:rgba(200,241,105,.1);color:#c8f169}.maintenance-card h1{margin:12px 0;font-size:clamp(22px,4vw,31px);color:#f0f3f7}.maintenance-card p{margin:0 auto 18px;color:#c3cbd6;line-height:2;font-size:13px;white-space:pre-wrap}.maintenance-card small{color:var(--muted);font-size:10px}
</style>
