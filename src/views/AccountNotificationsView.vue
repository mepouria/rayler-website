<template>
  <div class="account-notifications">
    <div class="content-panel an-head">
      <div>
        <span class="eyebrow">RAYLER INBOX</span>
        <h1>{{ $t('اعلان‌ها') }}</h1>
        <p>{{ $t('همه رویدادهای حساب شما؛ خریدها، جوایز آرنا، تیکت‌ها و پیام‌های مدیریت.') }}</p>
      </div>
      <div class="an-head-actions">
        <div class="segmented">
          <button type="button" :class="{ active: filter === 'all' }" @click="setFilter('all')">{{ $t('همه') }}</button>
          <button type="button" :class="{ active: filter === 'unread' }" @click="setFilter('unread')">{{ $t('خوانده‌نشده') }}<i v-if="unreadCount" class="an-tab-count">{{ faDigits(unreadCount) }}</i></button>
        </div>
        <button type="button" class="btn btn-quiet" :disabled="!unreadCount || markingAll" @click="markAll">
          <InlineLoader v-if="markingAll" :px="13" />
          {{ $t('خواندن همه') }}
        </button>
      </div>
    </div>

    <div v-if="loading && !items.length" class="an-list">
      <div v-for="i in 6" :key="i" class="rl-skeleton an-skeleton" />
    </div>

    <div v-else-if="!filtered.length" class="content-panel an-empty">
      <EmptyState icon="bell" :title="$t('اعلانی نیست')" :description="$t('هر وقت رویداد جدیدی برای حساب شما رخ بدهد، همین‌جا نمایش داده می‌شود.')" />
    </div>

    <div v-else class="an-list">
      <component
        :is="'div'"
        v-for="item in filtered"
        :key="item.id"
        class="rl-notification-row"
        :class="{ 'is-unread': !item.read }"
        role="button"
        tabindex="0"
        @click="openItem(item)"
        @keydown.enter="openItem(item)"
      >
        <span class="an-icon" :class="`an-icon-${iconKind(item)}`">
          <ShoppingBag v-if="iconKind(item) === 'purchase'" :size="16" />
          <KeyRound v-else-if="iconKind(item) === 'license'" :size="16" />
          <Newspaper v-else-if="iconKind(item) === 'intel'" :size="16" />
          <MessagesSquare v-else-if="iconKind(item) === 'community'" :size="16" />
          <Swords v-else-if="iconKind(item) === 'arena'" :size="16" />
          <WalletIcon v-else-if="iconKind(item) === 'wallet'" :size="16" />
          <TicketPercent v-else-if="iconKind(item) === 'discount'" :size="16" />
          <ShieldAlert v-else-if="iconKind(item) === 'moderation'" :size="16" />
          <Bell v-else :size="16" />
        </span>
        <div class="an-body">
          <div class="an-title-row">
            <b>{{ item.title }}</b>
            <i v-if="!item.read" class="an-dot" />
          </div>
          <p>{{ item.body }}</p>
          <small>{{ relative(item.created_at) }}</small>
        </div>
        <ChevronLeft v-if="item.action_url" class="an-go" :size="16" />
      </component>

      <button v-if="hasMore && !loading" type="button" class="btn btn-quiet an-more" @click="loadMore">
        {{ $t('نمایش بیشتر') }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { Bell, ChevronLeft, KeyRound, MessagesSquare, Newspaper, ShieldAlert, ShoppingBag, Swords, TicketPercent, Wallet as WalletIcon } from 'lucide-vue-next'
import { api, endpoints } from '../api/client'
import { t } from '../i18n'
import EmptyState from '../components/EmptyState.vue'
import InlineLoader from '../components/ui/InlineLoader.vue'

interface NotificationItem {
  id: string
  category: string
  title: string
  body: string
  action_url?: string | null
  read: boolean
  created_at?: string | null
}

const router = useRouter()
const items = ref<NotificationItem[]>([])
const unreadCount = ref(0)
const loading = ref(false)
const markingAll = ref(false)
const filter = ref<'all' | 'unread'>('all')
const offset = ref(0)
const hasMore = ref(false)
const PAGE = 20

const filtered = computed(() =>
  filter.value === 'unread' ? items.value.filter((item) => !item.read) : items.value
)

const faDigits = (value: number | string): string =>
  String(value).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])

function iconKind(item: NotificationItem): string {
  const category = (item.category || '').toLowerCase()
  if (category.includes('purchase')) return 'purchase'
  if (category.includes('license')) return 'license'
  if (category.includes('intel') || category.includes('news')) return 'intel'
  if (category.includes('community')) return 'community'
  if (category.includes('arena')) return 'arena'
  if (category.includes('wallet')) return 'wallet'
  if (category.includes('discount')) return 'discount'
  if (category.includes('moderation')) return 'moderation'
  return 'system'
}

async function load(reset = false) {
  if (reset) {
    offset.value = 0
    items.value = []
  }
  loading.value = true
  try {
    const data = await api.get<any>(endpoints.notifications({ limit: PAGE, offset: offset.value }))
    const rows: NotificationItem[] = Array.isArray(data?.items) ? data.items : []
    items.value = reset ? rows : [...items.value, ...rows.filter((row) => !items.value.some((existing) => existing.id === row.id))]
    unreadCount.value = Number(data?.unread_count ?? 0)
    hasMore.value = Boolean(data?.has_more)
  } catch { /* keep current list */ } finally {
    loading.value = false
  }
}

function loadMore() {
  offset.value += PAGE
  void load(false)
}

function setFilter(value: 'all' | 'unread') {
  filter.value = value
}

async function markAll() {
  markingAll.value = true
  try {
    await api.post('/v1/notifications/read-all', {})
    items.value = items.value.map((item) => ({ ...item, read: true }))
    unreadCount.value = 0
  } catch { /* ignore */ } finally {
    markingAll.value = false
  }
}

async function openItem(item: NotificationItem) {
  if (!item.read) {
    try {
      await api.post(`/v1/notifications/${item.id}/read`, {})
      item.read = true
      unreadCount.value = Math.max(0, unreadCount.value - 1)
    } catch { /* navigation continues anyway */ }
  }
  const url = (item.action_url || '').trim()
  if (!url) return
  if (/^https:\/\//i.test(url)) window.open(url, '_blank', 'noopener')
  else if (url.startsWith('/') && !url.startsWith('//')) void router.push(url)
}

function relative(iso?: string | null): string {
  if (!iso) return ''
  const date = new Date(iso)
  const diff = Date.now() - date.getTime()
  const minutes = Math.floor(diff / 60000)
  if (minutes < 1) return t('همین حالا')
  if (minutes < 60) return `${faDigits(minutes)} ${t('دقیقه پیش')}`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${faDigits(hours)} ${t('ساعت پیش')}`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${faDigits(days)} ${t('روز پیش')}`
  return new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium' }).format(date)
}

onMounted(() => void load(true))
</script>

<style scoped>
.account-notifications{display:grid;gap:18px}
.an-head{display:flex;align-items:flex-end;justify-content:space-between;gap:18px;padding:clamp(18px,3vw,26px);flex-wrap:wrap}
.an-head h1{margin:10px 0 6px;font-size:clamp(20px,3vw,27px)}
.an-head p{margin:0;color:#8fa0b3;font-size:11.5px;max-width:520px}
.an-head-actions{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.an-tab-count{display:inline-grid;place-items:center;min-width:18px;height:18px;margin-inline-start:6px;padding:0 5px;border-radius:999px;background:#e7bd7a;color:#141414;font-style:normal;font-size:9px;font-weight:900}
.an-list{display:grid;gap:9px}
.an-skeleton{height:76px}
.an-empty{padding:30px}
.an-list{cursor:default}
.rl-notification-row{cursor:pointer}
.an-icon{display:grid;place-items:center;width:40px;height:40px;flex:none;border-radius:13px;border:1px solid rgba(177,199,220,.16);background:rgba(13,20,29,.8);color:#aebcc9}
.an-icon-purchase{color:#7ed4b0;border-color:rgba(126,212,176,.35)}
.an-icon-license{color:#8ed6e7;border-color:rgba(142,214,231,.35)}
.an-icon-intel{color:#af8bfa;border-color:rgba(175,139,250,.35)}
.an-icon-community{color:#55b7df;border-color:rgba(85,183,223,.35)}
.an-icon-arena{color:#c8f169;border-color:rgba(200,241,105,.4)}
.an-icon-wallet{color:#e7bd7a;border-color:rgba(231,189,122,.35)}
.an-icon-discount{color:#d7a84c;border-color:rgba(215,168,76,.35)}
.an-icon-moderation{color:#ed929d;border-color:rgba(237,146,157,.4)}
.an-body{flex:1;min-width:0;display:grid;gap:4px}
.an-title-row{display:flex;align-items:center;gap:8px}
.an-title-row b{font-size:12px;color:#eef3f8}
.an-dot{width:7px;height:7px;flex:none;border-radius:50%;background:#e7bd7a;box-shadow:0 0 9px rgba(231,189,122,.8)}
.an-body p{margin:0;color:#8fa0b3;font-size:11px;line-height:1.9;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.an-body small{color:#63728a;font-size:9px}
.an-go{color:#63728a;flex:none;align-self:center}
.an-more{justify-self:center;min-width:180px}
</style>
