<template>
  <div class="view-stack account-overview-page">

    <!-- ================= 1 · WELCOME HERO ================= -->
    <section class="content-panel ov-hero">
      <span class="ov-hero-grid" aria-hidden="true"></span>
      <div class="ov-hero-main">
        <span class="ov-avatar">
          <img v-if="avatarUrl" :src="avatarUrl" :alt="$t('آواتار')"/>
          <UserRound v-else :size="30"/>
          <i class="ov-status-dot" :class="auth.isSecure ? 'is-secure' : 'is-low'"></i>
        </span>
        <div class="ov-hero-copy">
          <span class="eyebrow">{{ $t('YOUR RAYLER SPACE') }}</span>
          <h1>{{ $t('خوش برگشتی، {name}', { name: auth.user?.username || $t('دوست رایِلر') }) }}</h1>
          <div class="ov-chips">
            <span class="ov-chip" :class="auth.isSecure ? 'is-secure' : 'is-low'">
              <ShieldCheck v-if="auth.isSecure" :size="12"/>
              <ShieldAlert v-else :size="12"/>
              {{ auth.isSecure ? $t('امن') : $t('نیاز به تقویت') }}
            </span>
            <span v-if="auth.isVerified" class="ov-chip is-verified"><BadgeCheck :size="12"/> {{ $t('تأییدشده') }}</span>
            <span v-if="loading" class="rl-skeleton ov-chip-skel"></span>
            <span v-else-if="arena.level" class="ov-chip is-level"><Zap :size="12"/> {{ $t('لول {n}', { n: faNum(arena.level) }) }}</span>
          </div>
        </div>
      </div>
      <div class="ov-hero-stats">
        <RouterLink to="/account/wallet" class="ov-stat is-wallet">
          <span class="ov-stat-icon tint-green"><Wallet :size="15"/></span>
          <span class="ov-stat-copy">
            <b>{{ formatMoney(auth.walletBalance) }}</b>
            <small>{{ $t('موجودی کیف پول') }}</small>
          </span>
        </RouterLink>
        <div class="ov-stat">
          <span class="ov-stat-icon tint-amber"><Flame :size="15"/></span>
          <span class="ov-stat-copy">
            <b v-if="loading" class="rl-skeleton ov-skel-value"></b>
            <b v-else>{{ $t('{n} روز', { n: faNum(arena.login_streak) }) }}</b>
            <small>{{ $t('ورود پیاپی') }}</small>
          </span>
        </div>
        <div class="ov-stat" :style="{ '--tint': loading ? '#c8f169' : rankColor }">
          <span class="ov-stat-icon tint-rank"><Trophy :size="15"/></span>
          <span class="ov-stat-copy">
            <b v-if="loading" class="rl-skeleton ov-skel-value"></b>
            <b v-else :style="{ color: rankColor }">{{ rankName }}</b>
            <small>{{ $t('رنک آرنا') }}</small>
          </span>
        </div>
      </div>
    </section>

    <!-- ================= 2 · ARENA PROGRESSION (compact) ================= -->
    <section v-if="loading" class="content-panel ov-arena is-loading">
      <span class="rl-skeleton ov-crest-skel"></span>
      <div class="ov-arena-mid">
        <span class="rl-skeleton ov-skel-title"></span>
        <span class="rl-skeleton ov-skel-bar"></span>
        <span class="rl-skeleton ov-skel-bar"></span>
      </div>
      <span class="rl-skeleton ov-cta-skel"></span>
    </section>
    <section v-else-if="arenaReady" class="content-panel ov-arena" :style="{ '--rank-color': rankColor }">
      <span class="ov-crest" aria-hidden="true">
        <RankCrest :index="rankIndex" :rank="rankName" :level="arena.level" />
        <span class="ov-crest-level"><small>LVL</small>{{ faNum(arena.level) }}</span>
      </span>
      <div class="ov-arena-mid">
        <div class="ov-arena-head">
          <b>{{ rankName }}</b>
          <span class="ov-arena-level-text">{{ $t('لول {n}', { n: faNum(arena.level) }) }}</span>
        </div>
      </div>
      <RouterLink to="/account/arena" class="btn btn-primary ov-arena-cta">{{ $t('ورود به آرنا') }} <ArrowLeft :size="14"/></RouterLink>
    </section>
    <section v-else class="content-panel ov-arena is-slim">
      <span class="ov-arena-hint"><Trophy :size="15"/> {{ $t('در آرنا پیشرفت کن، لول بگیر و جایزه باز کن.') }}</span>
      <RouterLink to="/account/arena" class="btn btn-primary">{{ $t('ورود به آرنا') }} <ArrowLeft :size="14"/></RouterLink>
    </section>

    <!-- ================= 3 · STAT CARDS ================= -->
    <div v-if="loading" class="stats-grid">
      <div v-for="i in 4" :key="i" class="stat-card ov-stat-card-skel">
        <span class="rl-skeleton ov-skel-icon"></span>
        <div class="ov-skel-stat-copy">
          <span class="rl-skeleton ov-skel-label"></span>
          <span class="rl-skeleton ov-skel-value"></span>
        </div>
      </div>
    </div>
    <div v-else class="stats-grid">
      <StatCard
        :label="$t('لایسنس‌های من')"
        :value="faNum(licenseTotal)"
        :icon="KeyRound"
        tone="violet"
        :hint="$t('{n} لایسنس فعال', { n: faNum(activeLicenses) })"/>
      <StatCard
        :label="$t('سفارش‌ها')"
        :value="faNum(orderTotal)"
        :icon="ReceiptText"
        tone="amber"
        :hint="$t('کل سفارش‌های ثبت‌شده')"/>
      <StatCard
        class="ov-stat-money"
        :label="$t('مجموع خریدها')"
        :value="formatMoney(totalSpent)"
        :icon="CircleDollarSign"
        tone="green"
        :hint="$t('مجموع پرداخت‌های انجام‌شده')"/>
      <StatCard
        v-if="ticketTotal !== null"
        :label="$t('تیکت‌های پشتیبانی')"
        :value="faNum(ticketTotal)"
        :icon="Headset"
        tone="blue"
        :hint="$t('درخواست‌های ثبت‌شده شما')"/>
    </div>

    <!-- ================= 4 · LICENSES + RECENT ORDERS ================= -->
    <div class="dashboard-grid ov-panels">
      <section class="content-panel ov-panel">
        <div class="ov-panel-head">
          <div>
            <span class="eyebrow">YOUR PRODUCTS</span>
            <h2>{{ $t('محصولات شما') }}</h2>
          </div>
          <RouterLink to="/account/licenses" class="text-link">{{ $t('همه لایسنس‌ها') }} <ArrowLeft :size="12"/></RouterLink>
        </div>
        <div v-if="loading" class="ov-skel-rows">
          <span v-for="i in 4" :key="i" class="rl-skeleton ov-skel-row"></span>
        </div>
        <ul v-else-if="licenses.length" class="ov-license-list">
          <li v-for="license in licenses.slice(0, 5)" :key="license?.id" class="ov-license">
            <span class="ov-license-icon"><KeyRound :size="15"/></span>
            <div class="ov-license-copy">
              <b>{{ productName(license) }}</b>
              <small>{{ license.expires_at || license.expiresAt ? $t('انقضا: {date}', { date: formatDateOnly(license.expires_at || license.expiresAt) }) : $t('دائمی') }}</small>
            </div>
            <span class="status-badge" :class="license.status">{{ statusLabel(license.status) }}</span>
          </li>
        </ul>
        <EmptyState
          v-else
          :title="$t('هنوز لایسنسی ندارید')"
          :description="$t('پس از خرید یا فعال‌سازی، محصولات شما اینجا نمایش داده می‌شوند.')"
          :icon="KeyRound">
          <RouterLink to="/products" class="btn btn-outline btn-sm">{{ $t('مشاهده محصولات') }}</RouterLink>
        </EmptyState>
      </section>

      <section class="content-panel ov-panel">
        <div class="ov-panel-head">
          <div>
            <span class="eyebrow">RECENT ORDERS</span>
            <h2>{{ $t('سفارش‌های اخیر') }}</h2>
          </div>
          <RouterLink to="/account/orders" class="text-link">{{ $t('همه سفارش‌ها') }} <ArrowLeft :size="12"/></RouterLink>
        </div>
        <div v-if="loading" class="ov-skel-rows">
          <span v-for="i in 4" :key="i" class="rl-skeleton ov-skel-row"></span>
        </div>
        <div v-else-if="orders.length" class="ov-order-list">
          <RouterLink
            v-for="order in orders.slice(0, 5)"
            :key="order?.id"
            to="/account/orders"
            class="ov-order">
            <b class="mono ov-order-id">{{ order.id }}</b>
            <small class="ov-order-date">{{ formatDateOnly(order.created_at || order.createdAt) }}</small>
            <b class="ov-order-amount">{{ formatMoney(order.total_amount ?? order.totalAmount, order.currency) }}</b>
            <span class="status-badge" :class="order.status">{{ statusLabel(order.status) }}</span>
          </RouterLink>
        </div>
        <EmptyState
          v-else
          :title="$t('سفارشی ثبت نشده')"
          :description="$t('پس از خرید، سفارش‌های اخیر شما در این بخش دیده می‌شوند.')"
          :icon="ReceiptText">
          <RouterLink to="/products" class="btn btn-outline btn-sm">{{ $t('مشاهده محصولات') }}</RouterLink>
        </EmptyState>
      </section>
    </div>

    <!-- ================= 5 · QUICK ACTIONS ================= -->
    <section class="content-panel ov-actions" v-reveal>
      <span class="ov-actions-label">{{ $t('دسترسی سریع') }}</span>
      <div class="ov-actions-grid">
        <RouterLink to="/account/wallet" class="ov-action">
          <span class="ov-action-icon tint-green"><Wallet :size="16"/></span>
          <span class="ov-action-copy">{{ $t('خرید شارژ کیف پول') }}</span>
          <ArrowLeft :size="13" class="ov-action-arrow"/>
        </RouterLink>
        <RouterLink to="/account/learning" class="ov-action">
          <span class="ov-action-icon tint-cyan"><GraduationCap :size="16"/></span>
          <span class="ov-action-copy">{{ $t('آموزش‌ها') }}</span>
          <ArrowLeft :size="13" class="ov-action-arrow"/>
        </RouterLink>
        <RouterLink to="/account/support" class="ov-action">
          <span class="ov-action-icon tint-amber"><Headset :size="16"/></span>
          <span class="ov-action-copy">{{ $t('پشتیبانی') }}</span>
          <ArrowLeft :size="13" class="ov-action-arrow"/>
        </RouterLink>
        <RouterLink v-if="publicProfilePath" :to="publicProfilePath" class="ov-action">
          <span class="ov-action-icon tint-violet"><UserRound :size="16"/></span>
          <span class="ov-action-copy">{{ $t('پروفایل عمومی') }}</span>
          <ArrowLeft :size="13" class="ov-action-arrow"/>
        </RouterLink>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import {
  ArrowLeft, BadgeCheck, CircleDollarSign, Flame, GraduationCap, Headset,
  KeyRound, ReceiptText, ShieldAlert, ShieldCheck, Trophy, UserRound, Wallet, Zap
} from 'lucide-vue-next'
import { api, apiBase, endpoints, formatDateOnly, formatMoney } from '../api/client'
import { locale, t } from '../i18n'
import { useAuthStore } from '../stores/auth'
import EmptyState from '../components/EmptyState.vue'
import StatCard from '../components/StatCard.vue'
import RankCrest from '../components/RankCrest.vue'

const auth = useAuthStore()
const loading = ref(true)
const arena = ref<any>({})
const licenses = ref<any[]>([])
const orders = ref<any[]>([])
const orderTotal = ref(0)
const licenseTotal = ref(0)
const products = ref<any[]>([])
const ticketTotal = ref<number | null>(null)

const avatarUrl = computed(() => {
  const raw = (auth.user as any)?.avatarUrl || (auth.user as any)?.avatar_url
  if (!raw) return ''
  return /^https?:/i.test(raw) ? raw : `${apiBase}${raw}`
})

const arenaReady = computed(() => Boolean(arena.value?.rank || arena.value?.level))
const rankColor = computed(() => String(arena.value?.rank?.color || '#c8f169'))
const rankIndex = computed(() => {
  const index = Number(arena.value?.rank_index ?? arena.value?.rank?.index ?? 1)
  return Number.isFinite(index) && index >= 1 && index <= 7 ? index : 1
})
const rankName = computed(() => {
  const rank = arena.value?.rank
  if (locale.value === 'fa') return String(rank?.name_fa || t('تازه‌کار'))
  return String(rank?.name_en || rank?.name_fa || 'Rookie')
})
const hasNextRank = computed(() => Number(arena.value?.rank?.next_rp || 0) > 0)
const levelPercent = computed(() => {
  const span = Number(arena.value?.xp_level_span || 0)
  if (span <= 0) return 0
  return Math.max(2, Math.min(100, Math.round((Number(arena.value?.xp_progress || 0) / span) * 100)))
})
const rpPercent = computed(() => {
  const rank = arena.value?.rank
  const span = Number(rank?.rp_span || 0)
  if (span <= 0) return rank ? 100 : 0
  return Math.max(2, Math.min(100, Math.round((Number(rank?.rp_progress || 0) / span) * 100)))
})
const activeLicenses = computed(() => licenses.value.filter((license) => license?.status === 'active').length)
const totalSpent = computed(() => Number(arena.value?.total_spent_rials || 0))
const publicProfilePath = computed(() => {
  const username = String(auth.user?.username || '').trim()
  return username ? `/u/${encodeURIComponent(username)}` : ''
})

const productNames = computed(() => {
  const map = new Map<string, string>()
  products.value.forEach((product) => {
    const code = String(product?.code || product?.id || '')
    const name = String(product?.display_name || product?.displayName || '').trim()
    if (code && name) map.set(code, name)
  })
  return map
})

function productName(license: any): string {
  const id = String(license?.product_id || license?.productId || '')
  return productNames.value.get(id) || id || t('محصول رایِلر')
}

function statusLabel(status: string): string {
  const map: Record<string, string> = {
    active: t('فعال'), paid: t('پرداخت‌شده'), pending: t('در انتظار'), failed: t('ناموفق'),
    suspended: t('تعلیق‌شده'), revoked: t('لغوشده'), expired: t('منقضی'), open: t('باز'),
    waiting_user: t('در انتظار کاربر'), closed: t('بسته‌شده'), in_progress: t('در حال بررسی')
  }
  return map[status] || status || '—'
}

function faNum(value: any): string {
  const n = Number(value ?? 0)
  if (!Number.isFinite(n)) return locale.value === 'fa' ? '۰' : '0'
  return new Intl.NumberFormat(locale.value === 'fa' ? 'fa-IR' : 'en-US').format(n)
}

onMounted(async () => {
  const [licenseRes, orderRes, productRes, arenaRes, ticketRes] = await Promise.all([
    api.get<any>('/v1/licenses/mine').catch(() => null),
    api.get<any>('/v1/orders/mine?limit=5&offset=0').catch(() => null),
    api.get<any>('/v1/products/mine').catch(() => null),
    api.get<any>(endpoints.arenaMe).catch(() => null),
    api.get<any>(`${endpoints.supportTickets}?page=0&size=1`).catch(() => null)
  ])
  arena.value = arenaRes || {}
  licenses.value = Array.isArray(licenseRes) ? licenseRes : (licenseRes?.items || [])
  licenseTotal.value = Array.isArray(licenseRes) ? licenseRes.length : Number(licenseRes?.total ?? licenses.value.length)
  orders.value = orderRes?.items || []
  orderTotal.value = Number(orderRes?.total ?? orders.value.length)
  products.value = Array.isArray(productRes) ? productRes : (productRes?.items || [])
  ticketTotal.value = ticketRes ? Number(ticketRes?.total ?? 0) : null
  loading.value = false
})
</script>

<style scoped>
/* ============ 1 · welcome hero ============ */
.ov-hero{position:relative;display:flex;align-items:center;justify-content:space-between;gap:22px;padding:24px 26px;overflow:hidden;border-color:rgba(200,241,105,.16);background:radial-gradient(circle at 88% -12%,rgba(200,241,105,.17),transparent 44%),linear-gradient(120deg,#151c2a,#101620)}
.ov-hero-grid{position:absolute;inset:0;background:repeating-linear-gradient(90deg,rgba(255,255,255,.02) 0 1px,transparent 1px 44px),repeating-linear-gradient(0deg,rgba(255,255,255,.016) 0 1px,transparent 1px 44px);pointer-events:none}
.ov-hero-main{position:relative;z-index:1;display:flex;align-items:center;gap:17px;min-width:0}
.ov-avatar{position:relative;display:grid;place-items:center;width:72px;height:72px;border:1px solid rgba(200,241,105,.32);border-radius:22px;background:rgba(200,241,105,.08);color:#c8f169;overflow:hidden;flex:none}
.ov-avatar img{width:100%;height:100%;object-fit:cover}
.ov-status-dot{position:absolute;bottom:-1px;inset-inline-end:-1px;width:15px;height:15px;border-radius:50%;border:3px solid #101720}
.ov-status-dot.is-secure{background:#7ed4b0;box-shadow:0 0 9px rgba(126,212,176,.55)}
.ov-status-dot.is-low{background:#e7bd7a;box-shadow:0 0 9px rgba(231,189,122,.5)}
.ov-hero-copy{min-width:0}
.ov-hero-copy h1{margin:7px 0 0;font-size:clamp(19px,2.6vw,26px);font-weight:900;letter-spacing:-.4px;color:#f2f5f9}
.ov-chips{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:12px}
.ov-chip{display:inline-flex;align-items:center;gap:6px;padding:6px 11px;border-radius:9px;border:1px solid transparent;font-size:9.5px;font-weight:800;white-space:nowrap}
.ov-chip.is-secure{border-color:rgba(126,212,176,.32);background:rgba(126,212,176,.1);color:#9ce0c3}
.ov-chip.is-low{border-color:rgba(231,189,122,.32);background:rgba(231,189,122,.1);color:#e8c58f}
.ov-chip.is-verified{border-color:rgba(142,214,231,.32);background:rgba(142,214,231,.1);color:#8ed6e7}
.ov-chip.is-level{border-color:rgba(200,241,105,.32);background:rgba(200,241,105,.1);color:#d8f5a4}
.ov-chip-skel{width:86px;height:27px;border-radius:9px}
.ov-hero-stats{position:relative;z-index:1;display:flex;gap:10px;flex:none}
.ov-stat{display:flex;align-items:center;gap:11px;min-width:138px;padding:12px 15px;border:1px solid rgba(177,199,220,.13);border-radius:14px;background:rgba(13,19,29,.55);backdrop-filter:blur(8px);text-decoration:none;transition:border-color .2s}
a.ov-stat:hover{border-color:rgba(126,212,176,.42)}
.ov-stat-icon{display:grid;place-items:center;width:34px;height:34px;border-radius:11px;flex:none;border:1px solid rgba(200,241,105,.22);background:rgba(200,241,105,.09);color:#c8f169}
.ov-stat-icon.tint-green{border-color:rgba(126,212,176,.24);background:rgba(126,212,176,.09);color:#91d8b7}
.ov-stat-icon.tint-amber{border-color:rgba(231,189,122,.24);background:rgba(231,189,122,.09);color:#e8c58f}
.ov-stat-icon.tint-rank{border-color:color-mix(in srgb,var(--tint,#c8f169) 32%,transparent);background:color-mix(in srgb,var(--tint,#c8f169) 10%,transparent);color:var(--tint,#c8f169)}
.ov-stat-copy{display:grid;gap:3px;min-width:0}
.ov-stat-copy b{font-size:12.5px;font-weight:900;color:#eef3f8;white-space:nowrap}
.ov-stat-copy small{font-size:8.5px;font-weight:700;color:#8fa0b3;white-space:nowrap}
.ov-skel-value{display:block;width:70px;height:13px}

/* ============ 2 · arena progression ============ */
.ov-arena{--rank-color:#c8f169;display:flex;align-items:center;gap:22px;padding:20px 24px}
.ov-crest{position:relative;width:82px;height:88px;display:grid;place-items:center;flex:none;filter:drop-shadow(0 10px 16px rgba(0,0,0,.4)) drop-shadow(0 0 14px color-mix(in srgb,var(--rank-color) 20%,transparent))}
.ov-crest :deep(.rank-insignia){width:82px;height:82px}
.ov-arena-level-text{display:inline-flex;align-items:center;padding:5px 10px;border:1px solid rgba(177,199,220,.14);border-radius:99px;background:rgba(255,255,255,.035);color:#c1ccd9;font-size:10px;font-weight:800}
.ov-crest svg{width:100%;height:100%;overflow:visible}
.ov-crest-wing{fill:none;stroke:var(--rank-color);stroke-width:5;stroke-linecap:round;stroke-linejoin:round;opacity:.9}
.ov-crest-shell{fill:color-mix(in srgb,var(--rank-color) 20%,#0d1520);stroke:var(--rank-color);stroke-width:2}
.ov-crest-face{fill:color-mix(in srgb,var(--rank-color) 6%,#0a1119);stroke:color-mix(in srgb,var(--rank-color) 38%,transparent);stroke-width:1.2}
.ov-crest-gem{fill:var(--rank-color);stroke:rgba(255,255,255,.55);stroke-width:1}
.ov-crest-base{fill:color-mix(in srgb,var(--rank-color) 42%,#0d1520);stroke:var(--rank-color);stroke-width:1}
.ov-crest-level{position:absolute;bottom:2px;left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:4px;padding:3px 9px;border:1px solid rgba(255,255,255,.28);border-radius:99px;background:#07111de8;color:#fff;font-size:9px;font-weight:900;white-space:nowrap;box-shadow:0 4px 12px rgba(0,0,0,.5)}
.ov-crest-level small{font-size:6px;letter-spacing:.12em;color:rgba(255,255,255,.62)}
.ov-arena-mid{flex:1;display:grid;gap:8px;min-width:0}
.ov-arena .ov-arena-head{align-items:center;justify-content:flex-start;gap:12px}
.ov-arena-head{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}
.ov-arena-head>b{font-size:15px;font-weight:900;color:var(--rank-color);letter-spacing:-.2px}
.ov-arena-rp{display:inline-flex;align-items:baseline;gap:4px;color:#c7d2e0;font-size:11px;font-weight:900}
.ov-arena-rp small{font-size:8px;font-weight:800;color:#8fa0b3;letter-spacing:.08em}
.ov-bar-row{display:grid;gap:6px}
.ov-bar-label{display:flex;align-items:center;justify-content:space-between;gap:10px}
.ov-bar-label span{color:#a9b6c6;font-size:9px;font-weight:800}
.ov-bar-label small{color:#77879b;font-size:8.5px;font-weight:700}
.ov-bar{height:7px;border-radius:99px;background:rgba(177,199,220,.09);overflow:hidden}
.ov-bar i{display:block;height:100%;border-radius:inherit;background:linear-gradient(90deg,color-mix(in srgb,var(--rank-color) 40%,#2a3444),var(--rank-color));box-shadow:0 0 10px color-mix(in srgb,var(--rank-color) 35%,transparent)}
.ov-arena-cta{flex:none}
.ov-arena.is-slim{justify-content:space-between;gap:16px;flex-wrap:wrap}
.ov-arena-hint{display:inline-flex;align-items:center;gap:9px;color:#aeb9c8;font-size:11px;font-weight:700}
.ov-arena-hint svg{color:#c8f169;flex:none}
.ov-arena.is-loading{--rank-color:#8fa0b3}
.ov-crest-skel{width:80px;height:88px;border-radius:22px;flex:none}
.ov-skel-title{height:16px;width:140px;border-radius:6px}
.ov-skel-bar{height:7px;border-radius:99px}
.ov-cta-skel{width:120px;height:36px;border-radius:11px;flex:none}

/* ============ 3 · stat cards ============ */
.ov-stat-card-skel{display:flex;align-items:center;gap:13px;padding:16px}
.ov-skel-icon{width:43px;height:43px;border-radius:13px;flex:none}
.ov-skel-stat-copy{display:grid;gap:8px}
.ov-skel-label{height:9px;width:74px}
.ov-stat-money :deep(strong){font-size:13.5px;white-space:nowrap;letter-spacing:0}

/* ============ 4 · panels ============ */
.ov-panel{padding:18px 20px}
.ov-panel-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:14px;flex-wrap:wrap}
.ov-panel-head h2{margin:6px 0 0;font-size:15px;font-weight:900;color:#eef3f8}
.ov-panel-head .eyebrow{color:#c8f169;font-size:9px;font-weight:900;letter-spacing:.18em}
.ov-skel-rows{display:grid;gap:8px}
.ov-skel-row{height:55px;border-radius:12px}
.ov-license-list{display:grid;gap:8px;margin:0;padding:0;list-style:none}
.ov-license{display:flex;align-items:center;gap:12px;padding:10px 12px;border:1px solid rgba(177,199,220,.1);border-radius:12px;background:rgba(255,255,255,.02)}
.ov-license-icon{display:grid;place-items:center;width:34px;height:34px;border-radius:10px;border:1px solid rgba(175,139,250,.22);background:rgba(175,139,250,.1);color:#af8bfa;flex:none}
.ov-license-copy{display:grid;gap:3px;flex:1;min-width:0}
.ov-license-copy b{font-size:11.5px;font-weight:800;color:#e7edf5;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ov-license-copy small{font-size:9px;font-weight:700;color:#8fa0b3}
.ov-order-list{display:grid;gap:8px}
.ov-order{display:grid;grid-template-columns:auto 1fr auto auto;align-items:center;gap:10px;padding:10px 12px;border:1px solid rgba(177,199,220,.1);border-radius:12px;background:rgba(255,255,255,.02);text-decoration:none;transition:border-color .2s,background .2s}
.ov-order:hover{border-color:rgba(200,241,105,.32);background:rgba(200,241,105,.03)}
.ov-order-id{font-size:10px;color:#dfe6ef;font-weight:800}
.ov-order-date{font-size:9px;font-weight:700;color:#8fa0b3;text-align:start;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ov-order-amount{font-size:10.5px;font-weight:900;color:#eef3f8;white-space:nowrap}

/* ============ 5 · quick actions ============ */
.ov-actions{display:flex;flex-direction:column;gap:11px;padding:15px 18px}
.ov-actions-label{color:#8fa0b3;font-size:9px;font-weight:900;letter-spacing:.14em}
.ov-actions-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
.ov-action{display:flex;align-items:center;gap:10px;padding:12px 14px;border:1px solid rgba(177,199,220,.13);border-radius:13px;background:rgba(255,255,255,.02);color:#dfe6ef;text-decoration:none;transition:border-color .2s,background .2s,transform .2s,color .2s}
.ov-action:hover{border-color:rgba(200,241,105,.38);background:rgba(200,241,105,.04);color:#fff;transform:translateY(-1px)}
.ov-action-icon{display:grid;place-items:center;width:32px;height:32px;border-radius:10px;flex:none;border:1px solid rgba(200,241,105,.22);background:rgba(200,241,105,.09);color:#c8f169}
.ov-action-icon.tint-green{border-color:rgba(126,212,176,.24);background:rgba(126,212,176,.09);color:#91d8b7}
.ov-action-icon.tint-cyan{border-color:rgba(142,214,231,.24);background:rgba(142,214,231,.09);color:#8ed6e7}
.ov-action-icon.tint-amber{border-color:rgba(231,189,122,.24);background:rgba(231,189,122,.09);color:#e8c58f}
.ov-action-icon.tint-violet{border-color:rgba(175,139,250,.24);background:rgba(175,139,250,.09);color:#af8bfa}
.ov-action-copy{font-size:10.5px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ov-action-arrow{margin-inline-start:auto;color:#77879b;flex:none;transition:color .2s,transform .2s}
.ov-action:hover .ov-action-arrow{color:#c8f169;transform:translateX(-2px)}

/* ============ responsive ============ */
@media (max-width:960px){
  .ov-hero{flex-direction:column;align-items:stretch}
  .ov-hero-stats{flex-wrap:wrap}
  .ov-stat{flex:1 1 calc(50% - 5px);min-width:150px}
}
@media (max-width:760px){
  .ov-arena{flex-wrap:wrap;gap:16px}
  .ov-arena-cta{width:100%;justify-content:center}
  .ov-actions-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
}
@media (max-width:560px){
  .ov-hero{padding:20px}
  .ov-hero-stats{flex-direction:column}
  .ov-stat{width:100%}
  .ov-order{grid-template-columns:1fr auto auto}
  .ov-order-date{display:none}
}
</style>
