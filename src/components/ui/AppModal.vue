<script setup lang="ts">
/** Unified modal shell — consistent head, size variants, esc/outside close. */
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch, type Component } from 'vue'
import { Award, Bell, CirclePlus, CreditCard, FileText, Gift, KeyRound, LifeBuoy, Newspaper, Package, Settings2, ShieldCheck, Sparkles, Users, X } from 'lucide-vue-next'
import { t } from '../../i18n'

const props = withDefaults(defineProps<{
  open: boolean
  title?: string
  subtitle?: string
  icon?: string
  width?: number
}>(), { title: '', subtitle: '', width: 620 })

const emit = defineEmits<{ (e: 'close'): void }>()
const dialogRef = ref<HTMLElement | null>(null)
let previousFocus: HTMLElement | null = null
const iconMap: Record<string, Component> = {
  award: Award, bell: Bell, create: CirclePlus, credit: CreditCard, document: FileText,
  gift: Gift, key: KeyRound, support: LifeBuoy, intel: Newspaper, product: Package,
  settings: Settings2, shield: ShieldCheck, community: Users, sparkles: Sparkles
}
const modalIcon = computed(() => iconMap[String(props.icon || '').toLowerCase()] || Sparkles)

function focusableElements(): HTMLElement[] {
  if (!dialogRef.value) return []
  return Array.from(dialogRef.value.querySelectorAll<HTMLElement>(
    'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'
  )).filter((element) => !element.hasAttribute('hidden') && element.offsetParent !== null)
}

function onKeydown(event: KeyboardEvent) {
  if (!props.open) return
  if (event.key === 'Escape') {
    event.preventDefault()
    emit('close')
    return
  }
  if (event.key !== 'Tab') return
  const elements = focusableElements()
  if (!elements.length) {
    event.preventDefault()
    dialogRef.value?.focus()
    return
  }
  const first = elements[0]
  const last = elements[elements.length - 1]
  if (event.shiftKey && (document.activeElement === first || document.activeElement === dialogRef.value)) {
    event.preventDefault(); last.focus()
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault(); first.focus()
  }
}

watch(() => props.open, async (isOpen) => {
  if (isOpen) {
    previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    await nextTick()
    const [first] = focusableElements()
    ;(first || dialogRef.value)?.focus()
  } else {
    await nextTick()
    previousFocus?.focus()
    previousFocus = null
  }
})
onMounted(() => document.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => document.removeEventListener('keydown', onKeydown))
</script>

<template>
  <transition name="app-modal">
    <div v-if="open" class="modal-backdrop" @mousedown.self="emit('close')">
      <section ref="dialogRef" class="app-modal-card" :style="{ maxWidth: `${width}px` }" role="dialog" aria-modal="true" aria-labelledby="rayler-modal-title" tabindex="-1">
        <header class="app-modal-head">
          <div class="app-modal-head-main"><span class="app-modal-emblem"><component :is="modalIcon" :size="19"/></span><div class="app-modal-titles"><span class="app-modal-kicker">RAYLER / WORKSPACE</span><h3 id="rayler-modal-title">{{ title }}</h3><p v-if="subtitle">{{ subtitle }}</p></div></div>
          <button type="button" class="app-modal-close" :title="t('بستن')" @click="emit('close')"><X :size="16" /></button>
        </header>
        <div class="app-modal-body">
          <slot />
        </div>
        <footer v-if="$slots.footer" class="app-modal-foot">
          <slot name="footer" />
        </footer>
      </section>
    </div>
  </transition>
</template>

<style scoped>
.app-modal-card{position:relative;isolation:isolate;overflow:hidden;display:flex;flex-direction:column;max-height:calc(100dvh - 44px);border:1px solid rgba(183,207,229,.22);border-radius:22px;background:radial-gradient(ellipse at 0 0,rgba(200,241,105,.10),transparent 38%),linear-gradient(145deg,#182332 0%,#101923 46%,#0c131c 100%);box-shadow:0 34px 110px #000b,inset 0 1px #ffffff18;outline:none;backdrop-filter:blur(22px)}
.app-modal-card:before{content:"";position:absolute;inset:0 0 auto;height:1px;background:linear-gradient(90deg,transparent,#d8f5a4aa,#77d4eb77,transparent);pointer-events:none}
.app-modal-head{position:relative;display:flex;align-items:flex-start;justify-content:space-between;gap:18px;padding:23px 25px 19px;border-bottom:1px solid rgba(255,255,255,.08);background:linear-gradient(110deg,rgba(255,255,255,.035),transparent)}
.app-modal-head-main{display:flex;align-items:center;gap:14px;min-width:0}.app-modal-emblem{display:grid;place-items:center;flex:none;width:47px;height:47px;border:1px solid rgba(200,241,105,.3);border-radius:15px;background:linear-gradient(145deg,rgba(200,241,105,.18),rgba(88,184,223,.07));color:#d7f4a0;box-shadow:0 8px 23px #0004,inset 0 1px #ffffff24}
.app-modal-titles{min-width:0}.app-modal-kicker{display:block;margin-bottom:5px;color:#a5c96a;font:800 8px ui-monospace,monospace;letter-spacing:.16em}.app-modal-titles h3{margin:0;color:#f2f6fa;font-size:16px;font-weight:900;letter-spacing:-.02em}.app-modal-titles p{margin:6px 0 0;max-width:750px;color:#9baabc;font-size:10px;line-height:1.9}
.app-modal-close{display:grid;place-items:center;flex:none;width:36px;height:36px;border:1px solid rgba(255,255,255,.1);border-radius:11px;background:rgba(255,255,255,.045);color:#aab8c8;transition:all .18s}.app-modal-close:hover{transform:rotate(90deg);border-color:rgba(200,241,105,.38);background:rgba(200,241,105,.11);color:#e9f8ce}
.app-modal-body{position:relative;flex:1;min-height:0;max-height:min(72vh,780px);overflow-y:auto;padding:22px 25px;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#506174 transparent}
.app-modal-foot{position:relative;display:flex;justify-content:flex-end;gap:9px;flex-wrap:wrap;padding:15px 25px 19px;border-top:1px solid rgba(255,255,255,.08);background:rgba(4,9,15,.3)}
.app-modal-enter-active,.app-modal-leave-active{transition:opacity .2s ease}.app-modal-enter-active .app-modal-card,.app-modal-leave-active .app-modal-card{transition:transform .28s cubic-bezier(.2,.8,.2,1),opacity .22s ease}.app-modal-enter-from,.app-modal-leave-to{opacity:0}.app-modal-enter-from .app-modal-card,.app-modal-leave-to .app-modal-card{transform:translateY(16px) scale(.975);opacity:0}
@media(max-width:620px){.app-modal-card{border-radius:17px}.app-modal-head{padding:17px 16px 15px}.app-modal-body{padding:16px;max-height:72vh}.app-modal-foot{padding:12px 16px 15px}.app-modal-emblem{width:40px;height:40px;border-radius:12px}}
@media(prefers-reduced-motion:reduce){.app-modal-enter-active,.app-modal-leave-active,.app-modal-enter-active .app-modal-card,.app-modal-leave-active .app-modal-card{transition:none}.app-modal-close:hover{transform:none}}
</style>
