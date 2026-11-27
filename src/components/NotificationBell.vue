<template>
  <div class="notification-root" :class="{ 'is-open': open }">
    <button
      ref="triggerRef"
      class="notification-trigger"
      type="button"
      :aria-label="$t('اعلانات')"
      :title="$t('اعلانات')"
      :aria-expanded="open"
      aria-haspopup="dialog"
      :aria-controls="open ? 'notification-popover' : undefined"
      @click.stop="toggle"
    >
      <Bell :size="17" />
      <span v-if="unread" class="notification-count">{{ unread > 99 ? '99+' : unread }}</span>
    </button>

    <!-- Teleport avoids clipping by header/nav containers and fixed-position ancestors. -->
    <Teleport to="body">
      <div
        v-if="open"
        id="notification-popover"
        class="notification-popover"
        :style="popoverStyle"
        role="dialog"
        :aria-label="$t('اعلانات')"
        @click.stop
      >
        <header class="notification-hero">
          <div class="signal-heading">
            <span class="notification-hero-mark"><BellRing :size="18"/></span>
            <div><b>{{ $t('اعلان‌ها') }}</b><small class="notification-subtitle">{{ unread ? `${$t('{n} اعلان خوانده‌نشده')}`.replace('{n}', String(unread)) : $t('همه اعلان‌ها خوانده شده') }}</small></div>
          </div>
          <div class="signal-header-actions">
            <button class="signal-icon-action" type="button" :aria-label="$t('بروزرسانی')" :title="$t('بروزرسانی')" @click="load"><RefreshCw :size="15" :class="{ 'spin': loading }"/></button>
            <button v-if="unread" type="button" class="notification-read-all" @click="markAll"><CheckCheck :size="14"/>{{ $t('خواندن همه') }}</button>
          </div>
        </header>
        <div class="notification-tabs">
          <button type="button" :class="{ active: filterMode === 'all' }" @click="filterMode = 'all'">{{ $t('همه') }}<span>{{ items.length }}</span></button>
          <button type="button" :class="{ active: filterMode === 'unread' }" @click="filterMode = 'unread'">{{ $t('جدیدها') }}<span>{{ unread }}</span></button>
        </div>
        <div v-if="loading && !items.length" class="notification-state"><span class="notification-loader"/><b>{{ $t('در حال دریافت اعلان‌ها...') }}</b></div>
        <div v-else-if="!visibleItems.length" class="notification-empty">
          <span><Bell :size="25"/></span><b>{{ filterMode === 'unread' ? $t('صندوق شما به‌روز است') : $t('هنوز اعلانی ندارید') }}</b>
          <small>{{ $t('رویدادهای خرید، لایسنس، Intel و کامیونیتی در اینجا نمایش داده می‌شوند.') }}</small>
        </div>
        <div v-else class="notification-items">
          <button v-for="item in visibleItems" :key="item.id" type="button" class="notification-item" :class="[{ unread: !item.read }, `kind-${item.category || 'general'}`]" @click="readItem(item)">
            <span class="notification-item-icon"><component :is="item.category === 'purchase' ? ShoppingBag : item.category === 'license' ? KeyRound : item.category === 'intel' ? Newspaper : item.category === 'community' ? MessagesSquare : Bell" :size="17"/></span>
            <span class="notification-item-body"><span class="notification-item-top"><b>{{ item.title }}</b><i v-if="!item.read"/></span><small>{{ relativeTime(item.created_at) }}</small></span>
            <span class="notification-item-arrow"><ArrowUpLeft :size="15"/></span>
          </button>
        </div>
        <footer class="notification-footer">
          <button type="button" class="notification-center-link" @click="goToCenter">{{ $t('مشاهده همه اعلان‌ها') }} <ChevronLeft :size="12"/></button>
          <span><i/>{{ $t('اعلان‌های مهم در حساب شما نگهداری می‌شوند.') }}</span>
        </footer>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ChevronLeft, ArrowUpLeft, Bell, BellRing, CheckCheck, KeyRound, MessagesSquare, Newspaper, RefreshCw, ShoppingBag } from 'lucide-vue-next'
import { api, notify } from '../api/client'
import { t } from '../i18n'

type NotificationItem = {
  id: string | number
  title: string
  body: string
  category?: string
  action_url?: string | null
  read: boolean
  created_at: string
}

const open = ref(false)
const router = useRouter()
const loading = ref(false)
const items = ref<NotificationItem[]>([])
const unread = ref(0)
const filterMode = ref<'all'|'unread'>('all')
const visibleItems = computed(() => filterMode.value === 'unread' ? items.value.filter(item => !item.read) : items.value)
const triggerRef = ref<HTMLButtonElement | null>(null)
const popoverStyle = ref<Record<string, string>>({})
let timer: number | undefined

async function load() {
  loading.value = items.value.length === 0
  try {
    const data = await api.get<any>('/v1/notifications?size=12')
    items.value = Array.isArray(data?.items) ? data.items : []
    unread.value = Number(data?.unread || 0)
  } catch {
    // Keep the last successfully loaded notifications visible.
  } finally {
    loading.value = false
  }
}

function updatePopoverPosition() {
  const trigger = triggerRef.value
  if (!trigger || !open.value) return

  const rect = trigger.getBoundingClientRect()
  const viewportWidth = document.documentElement.clientWidth || window.innerWidth
  const viewportHeight = window.visualViewport?.height || window.innerHeight
  const gutter = 12
  const gap = 9
  const width = Math.max(0, Math.min(430, viewportWidth - gutter * 2))
  const direction = window.getComputedStyle(trigger).direction
  const roomOnRight = viewportWidth - rect.left - gutter
  const roomOnLeft = rect.right - gutter

  // RTL menus align their right edge with the bell. LTR menus open toward
  // the side with enough room, so they never spill outside the viewport.
  let left: number
  if (direction === 'rtl') {
    left = rect.right - width
  } else if (roomOnRight >= width || roomOnRight >= roomOnLeft) {
    left = rect.left
  } else {
    left = rect.right - width
  }
  left = Math.min(Math.max(left, gutter), Math.max(gutter, viewportWidth - width - gutter))

  const roomBelow = Math.max(0, viewportHeight - rect.bottom - gap - gutter)
  const roomAbove = Math.max(0, rect.top - gap - gutter)
  const openAbove = roomBelow < 240 && roomAbove > roomBelow
  const maxHeight = Math.max(120, Math.min(540, openAbove ? roomAbove : roomBelow))

  popoverStyle.value = {
    left: `${left}px`,
    width: `${width}px`,
    maxHeight: `${maxHeight}px`,
    top: openAbove ? 'auto' : `${rect.bottom + gap}px`,
    bottom: openAbove ? `${Math.max(gutter, viewportHeight - rect.top + gap)}px` : 'auto'
  }
}

function toggle() {
  open.value = !open.value
}

watch(open, async (isOpen) => {
  if (!isOpen) return
  await nextTick()
  updatePopoverPosition()
})

async function readItem(item: NotificationItem) {
  // Mark as read (fire and forget when already read) and open the related page.
  if (!item.read) {
    try {
      await api.post(`/v1/notifications/${item.id}/read`, {})
      item.read = true
      unread.value = Math.max(0, unread.value - 1)
    } catch (error: any) {
      notify(error?.message || t('خطا در به‌روزرسانی اعلان'), 'error')
      return
    }
  }
  const target = notificationTarget(item)
  if (!target) return
  open.value = false
  if (/^https:\/\//i.test(target)) {
    window.open(target, '_blank', 'noopener')
  } else {
    void router.push(target)
  }
}

/** Where a notification click should navigate: explicit server action URL first,
 *  then a sensible fallback per category so every notification opens something. */
function notificationTarget(item: NotificationItem): string | null {
  const url = (item.action_url || '').trim()
  if (url && (url.startsWith('/') || url.startsWith('https://'))) return url
  switch (item.category) {
    case 'purchase':
      return '/account/orders'
    case 'license':
    case 'license_expiry_1d':
    case 'license_expiry_3d':
      return '/account/licenses'
    case 'intel':
      return '/intel'
    case 'community':
      return '/community'
    case 'arena':
      return '/account/arena'
    case 'wallet':
      return '/account/wallet'
    case 'discount':
      return '/cart'
    case 'moderation':
      return '/account/arena'
    default:
      return '/account/notifications'
  }
}

function goToCenter() {
  open.value = false
  void router.push('/account/notifications')
}

async function markAll() {
  try {
    await api.post('/v1/notifications/read-all', {})
    items.value = items.value.map((item) => ({ ...item, read: true }))
    unread.value = 0
  } catch (error: any) {
    notify(error?.message || t('خطا در به‌روزرسانی اعلان‌ها'), 'error')
  }
}

function relativeTime(value: string) {
  if (!value) return ''
  const timestamp = new Date(value).getTime()
  if (!Number.isFinite(timestamp)) return ''

  const elapsed = Math.max(0, Date.now() - timestamp)
  if (elapsed < 60_000) return t('همین حالا')
  if (elapsed < 3_600_000) return t('{n} دقیقه پیش', { n: Math.floor(elapsed / 60_000) })
  if (elapsed < 86_400_000) return t('{n} ساعت پیش', { n: Math.floor(elapsed / 3_600_000) })
  return new Date(value).toLocaleDateString()
}

function outside(event: MouseEvent) {
  const target = event.target as Node | null
  if (target && (triggerRef.value?.contains(target) || document.getElementById('notification-popover')?.contains(target))) {
    return
  }
  open.value = false
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') open.value = false
}

function onViewportChange() {
  if (open.value) updatePopoverPosition()
}

onMounted(() => {
  void load()
  timer = window.setInterval(() => void load(), 20_000)
  window.addEventListener('click', outside)
  window.addEventListener('keydown', onKeydown)
  window.addEventListener('resize', onViewportChange)
  window.addEventListener('scroll', onViewportChange, true)
  window.visualViewport?.addEventListener('resize', onViewportChange)
  window.visualViewport?.addEventListener('scroll', onViewportChange)
})

onBeforeUnmount(() => {
  if (timer !== undefined) window.clearInterval(timer)
  window.removeEventListener('click', outside)
  window.removeEventListener('keydown', onKeydown)
  window.removeEventListener('resize', onViewportChange)
  window.removeEventListener('scroll', onViewportChange, true)
  window.visualViewport?.removeEventListener('resize', onViewportChange)
  window.visualViewport?.removeEventListener('scroll', onViewportChange)
})
</script>
<style scoped>
.notification-root{position:relative;display:inline-flex;align-items:center}
.notification-trigger{position:relative;display:grid;place-items:center;width:42px;height:42px;border:1px solid #b7c8d72b;border-radius:13px;background:linear-gradient(145deg,#1b2b3c,#0b131e);color:#c7d5e2;box-shadow:inset 0 1px #ffffff12,0 7px 20px #0004;cursor:pointer;transition:transform .22s,border-color .22s,background .22s,color .22s,box-shadow .22s}
.notification-trigger:hover,.notification-root.is-open .notification-trigger{transform:translateY(-2px);border-color:#c8f16980;background:linear-gradient(145deg,#c8f16920,#75cfe116);color:#edffca;box-shadow:0 10px 28px #0006,0 0 22px #c8f16912}
.notification-trigger>svg{width:18px;height:18px;stroke-width:1.9}.notification-count{position:absolute;top:-6px;inset-inline-end:-6px;display:grid;place-items:center;min-width:18px;height:18px;padding:0 4px;border:2px solid #0b121b;border-radius:99px;background:linear-gradient(145deg,#f7d28a,#eaa85d);color:#24180b;font:950 8px ui-monospace,monospace;box-shadow:0 3px 10px #0007}
.notification-popover{position:fixed;z-index:var(--z-popover,300);display:flex;flex-direction:column;width:min(430px,calc(100vw - 24px));max-height:min(620px,calc(100vh - 90px));overflow:hidden;border:1px solid #b9cce32e;border-radius:21px;background:radial-gradient(ellipse at 8% 0,#c8f16916,transparent 36%),radial-gradient(ellipse at 100% 90%,#6bb8e610,transparent 34%),linear-gradient(155deg,#182839 0%,#101a27 52%,#09121d 100%);box-shadow:0 35px 110px #000c,inset 0 1px #ffffff12;backdrop-filter:blur(26px) saturate(135%);transform-origin:top right;animation:inbox-arrive .26s cubic-bezier(.2,.8,.2,1)}
.notification-hero{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:15px 16px 13px;border-bottom:1px solid #ffffff10}.signal-heading{display:flex;align-items:center;gap:11px;min-width:0}.notification-hero-mark{display:grid;place-items:center;flex:none;width:38px;height:38px;border:1px solid #c8f16948;border-radius:12px;background:linear-gradient(145deg,#c8f16927,#7bd4e31a);color:#dcf6a8;box-shadow:0 8px 25px #0005,inset 0 1px #ffffff24}.signal-heading>div{display:grid;gap:3px;min-width:0}.signal-heading>div>b{color:#f2f6fa;font-size:13.5px;font-weight:950}.notification-subtitle{color:#8ea0b3;font-size:9px}.signal-header-actions{display:flex;align-items:center;gap:6px;flex:none}.signal-icon-action{display:grid;place-items:center;width:32px;height:32px;border:1px solid #d4e3f01c;border-radius:10px;background:#ffffff06;color:#a8b8c8;cursor:pointer;transition:.2s}.signal-icon-action:hover{border-color:#c8f16955;color:#e6f6c4;background:#c8f16912}.notification-read-all{display:inline-flex;align-items:center;gap:6px;min-height:32px;padding:0 10px;border:1px solid #c8f16942;border-radius:10px;background:#c8f16912;color:#def3b0;font:800 9px inherit;white-space:nowrap;cursor:pointer}
.signal-summary{display:grid;grid-template-columns:1fr 1fr auto;align-items:center;gap:12px;margin:13px 15px 12px;padding:12px 14px;border:1px solid #d7e8f018;border-radius:14px;background:linear-gradient(100deg,#c8f1690c,#72c9e809);box-shadow:inset 0 1px #ffffff09}.signal-summary>div{display:grid;gap:3px}.signal-summary>div small{color:#8194a8;font-size:8px}.signal-summary>div b{color:#f0f5f8;font:950 17px ui-monospace,monospace}.signal-summary-primary b{color:#d9f49f}.signal-summary-primary{position:relative}.signal-summary-primary>i{position:absolute;top:2px;inset-inline-start:45px;width:6px;height:6px;border-radius:50%;background:#c8f169;box-shadow:0 0 12px #c8f169}.signal-summary-status{display:flex;align-items:center;gap:6px;color:#91c9a9;font-size:8px;white-space:nowrap}.signal-summary-status i{width:6px;height:6px;border-radius:50%;background:#66d5a1;box-shadow:0 0 10px #66d5a1}
.notification-tabs{display:flex;gap:6px;margin:0 16px;padding-bottom:10px;border-bottom:1px solid #ffffff10}.notification-tabs button{display:inline-flex;align-items:center;gap:8px;min-height:33px;padding:0 12px;border:1px solid transparent;border-radius:9px;background:transparent;color:#94a6b9;font:800 9px inherit;cursor:pointer;transition:.18s}.notification-tabs button span{min-width:18px;padding:2px 5px;border-radius:6px;background:#ffffff0c;color:#aebdcb;font:800 8px ui-monospace,monospace}.notification-tabs button:hover,.notification-tabs button.active{border-color:#c8f16939;background:#c8f16911;color:#e4f6bd}.notification-tabs button.active span{background:#c8f16922;color:#e7f7c7}
.notification-items{display:grid;gap:7px;max-height:380px;padding:10px 11px 12px;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#50677b transparent}.notification-item{display:grid;grid-template-columns:36px minmax(0,1fr) 25px;align-items:center;gap:11px;min-height:56px;padding:9px 11px;border:1px solid #d5e3f014;border-radius:12px;background:#ffffff04;text-align:start;cursor:pointer;transition:transform .2s,border-color .2s,background .2s}.notification-item:hover{transform:translateY(-2px);border-color:#c8f16945;background:#c8f16909}.notification-item.unread{border-color:#c8f16935;background:linear-gradient(100deg,#c8f1690d,#ffffff03)}.notification-item-icon{display:grid;place-items:center;width:36px;height:36px;border:1px solid #c8f16935;border-radius:11px;background:#c8f16910;color:#d8f29d}.notification-item.kind-purchase .notification-item-icon{border-color:#80d7d454;background:#80d7d41a;color:#83ddd8}.notification-item.kind-license .notification-item-icon{border-color:#b3a0ff54;background:#b3a0ff19;color:#c2b4ff}.notification-item.kind-intel .notification-item-icon{border-color:#e7b97854;background:#e7b97819;color:#f1c78a}.notification-item.kind-community .notification-item-icon{border-color:#88b8ef54;background:#88b8ef19;color:#9fc6f5}.notification-item-body{display:grid;gap:4px;min-width:0}.notification-item-top{display:flex;align-items:center;gap:7px}.notification-item-top b{overflow:hidden;color:#eff4f8;font-size:10.5px;font-weight:900;text-overflow:ellipsis;white-space:nowrap}.notification-item-top i{width:6px;height:6px;flex:none;border-radius:50%;background:#c8f169;box-shadow:0 0 9px #c8f169}.notification-item-body small{color:#71869a;font-size:8.5px}.notification-item-arrow{display:grid;place-items:center;width:25px;height:25px;border-radius:8px;background:#ffffff06;color:#8396aa;transition:.2s}.notification-item:hover .notification-item-arrow{background:#c8f16915;color:#e3f7b2}
.notification-empty,.notification-state{display:grid;justify-items:center;align-content:center;gap:9px;min-height:180px;padding:26px;text-align:center;color:#8fa1b4}.notification-empty>span{display:grid;place-items:center;width:55px;height:55px;border:1px solid #c8f16936;border-radius:17px;background:#c8f16910;color:#d6f29a}.notification-empty>b,.notification-state>b{color:#edf3f7;font-size:12px;font-weight:900}.notification-empty>small{max-width:250px;color:#899caf;font-size:9px;line-height:1.9}.notification-loader{width:22px;height:22px;border:2px solid #ffffff1b;border-top-color:#c8f169;border-radius:50%;animation:notification-spin .8s linear infinite}.notification-footer{display:flex;flex-direction:column;align-items:center;gap:7px;padding:10px 15px;border-top:1px solid #ffffff10;color:#74899e;font-size:8px}.notification-footer>span:last-child{display:flex;align-items:center;gap:7px}.notification-center-link{display:inline-flex;align-items:center;gap:5px;padding:6px 14px;border:1px solid #c8f16940;border-radius:9px;background:#c8f16910;color:#d6f29a;font-size:9.5px;font-weight:800;font-family:inherit;cursor:pointer;transition:background .16s,border-color .16s}.notification-center-link:hover{background:#c8f16922;border-color:#c8f16970}.notification-footer i{width:6px;height:6px;border-radius:50%;background:#c8f169;box-shadow:0 0 9px #c8f169}
@keyframes notification-spin{to{transform:rotate(360deg)}}@keyframes inbox-arrive{from{opacity:0;transform:translateY(-9px) scale(.97)}to{opacity:1;transform:translateY(0) scale(1)}}
@media(max-width:520px){.notification-trigger{width:39px;height:39px}.notification-popover{border-radius:17px;max-height:calc(100vh - 78px)}.notification-hero{padding:14px}.notification-hero-mark{width:39px;height:39px}.signal-heading>div>b{font-size:13px}.notification-subtitle{font-size:8px}.signal-summary{margin:10px 11px;padding:9px 10px;grid-template-columns:1fr 1fr}.signal-summary-status{display:none}.notification-tabs{margin-inline:11px}.notification-items{padding-inline:7px}.notification-item{grid-template-columns:35px minmax(0,1fr) 21px;gap:8px;padding:9px}.notification-item-icon{width:35px;height:35px}.notification-footer{font-size:7px}}
@media(prefers-reduced-motion:reduce){.notification-trigger,.notification-item,.notification-popover{animation:none!important;transition:none!important}.notification-loader{animation:none}}
</style>
