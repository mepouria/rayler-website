<template>
  <!--
    XpToaster: tiny, salted XP toasts ("+۲۵ XP - لایک روی دیدگاهت").
    Listens to the notification SSE stream for "xp" events and shows a small
    non-blocking toast that fades away. Mounted once in App.vue.
  -->
  <Teleport to="body">
    <TransitionGroup name="rl-xp">
      <div v-for="toast in toasts" :key="toast.key" class="rl-xp-toast" role="status">
        <Zap :size="14" />
        <b>+{{ toast.label }}</b>
        <span v-if="toast.reason">{{ toast.reason }}</span>
      </div>
    </TransitionGroup>
  </Teleport>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, reactive } from 'vue'
import { Zap } from 'lucide-vue-next'
import { openSse, endpoints, type SseHandle } from '../../api/client'
import { useAuthStore } from '../../stores/auth'

interface Toast { key: number; label: string; reason: string }

const toasts = reactive<Toast[]>([])
let stopSse: SseHandle | null = null
let counter = 0

const faDigits = (value: number | string): string =>
  String(value).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])

function push(xp: number, rp: number, reason?: string) {
  const parts: string[] = []
  if (xp > 0) parts.push(`${faDigits(xp)} XP`)
  if (rp > 0) parts.push(`${faDigits(rp)} RP`)
  if (parts.length === 0) return
  const key = ++counter
  toasts.push({ key, label: parts.join(' + '), reason: reason || '' })
  // Keep the stack short: never more than 3 toasts at once.
  while (toasts.length > 3) toasts.shift()
  window.setTimeout(() => {
    const index = toasts.findIndex((item) => item.key === key)
    if (index >= 0) toasts.splice(index, 1)
  }, 3400)
}

onMounted(() => {
  const auth = useAuthStore()
  if (!auth.isAuthenticated) return
  stopSse = openSse(endpoints.notificationsStream, (eventName: string, raw: string) => {
    if (eventName !== 'xp' || !raw) return
    try {
      const data = JSON.parse(raw)
      push(Number(data?.xp || 0), Number(data?.rp || 0), data?.reason)
    } catch { /* malformed payload — ignore */ }
  })
})

onBeforeUnmount(() => {
  stopSse?.close()
})
</script>

<style scoped>
.rl-xp-enter-active { transition: all .3s cubic-bezier(.2, .9, .3, 1.2); }
.rl-xp-leave-active { transition: all .3s ease; }
.rl-xp-enter-from { opacity: 0; transform: translateY(14px) scale(.94); }
.rl-xp-leave-to { opacity: 0; transform: translateY(10px) scale(.96); }
</style>
