<template>
  <div class="view-stack admin-dashboard-page">
    <section class="dashboard-welcome admin-welcome">
      <div class="dashboard-welcome-copy">
        <span class="eyebrow">{{ $t('RAYLER CONTROL CENTER') }}</span>
        <h1>{{ $t('کنترل کامل، از یک نقطه.') }}</h1>
        <p>{{ $t('نمایی زنده از فروشگاه، کاربران، لایسنس‌ها و پشتیبانی؛ برای مدیریت سریع‌تر و دقیق‌تر.') }}</p>
      </div>
      <div class="dashboard-welcome-side">
        <div class="dashboard-welcome-emblem"><ShieldCheck :size="30"/></div>
        <span class="dashboard-live"><i></i>{{ $t('کنسول مدیریت') }}</span>
      </div>
    </section>
    <LoadingState v-if="loading"/>
    <template v-else>
      <section class="content-panel live-products-panel">
        <div class="panel-heading"><div><span class="eyebrow">LIVE PRESENCE</span><h2>{{ $t('کاربران فعال محصولات') }}</h2><p>{{ $t('پردازه‌های آنلاین در ۴۵ ثانیه اخیر؛ شمارش کاربران یکتا به تفکیک محصول و نسخه') }}</p></div><Activity :size="20"/></div>
        <div v-if="onlineProducts.length" class="live-product-grid">
          <article v-for="item in onlineProducts" :key="item.product_id" class="live-product-card">
            <div class="live-product-top"><div><b>{{ item.display_name || item.product_id }}</b><small dir="ltr">{{ item.product_id }}</small></div><strong dir="ltr">{{ Number(item.online_users || 0) }}</strong></div>
            <div v-if="item.versions?.length" class="live-version-list">
              <span v-for="version in item.versions" :key="version.version" class="live-version-chip"><code>v{{ version.version }}</code><b dir="ltr">{{ version.online_users }}</b></span>
            </div>
            <small v-else class="table-sub">{{ $t('در حال حاضر نسخه‌ای آنلاین نیست.') }}</small>
          </article>
        </div>
        <div v-else class="empty-inline">{{ $t('هنوز heartbeat معتبری در بازه آنلاین دریافت نشده است.') }}</div>
        <div class="live-products-foot"><span>{{ $t('محصولات آنلاین') }}: <b dir="ltr">{{ stats.product_presence?.active_products ?? 0 }}</b></span><span>{{ $t('پنجره محاسبه') }}: <b dir="ltr">{{ stats.product_presence?.window_seconds ?? 45 }}s</b></span><button class="btn btn-quiet btn-xs" :disabled="refreshing" @click="refreshStats()">{{ refreshing ? $t('در حال بروزرسانی...') : $t('بروزرسانی آمار') }} <RefreshCw :size="12"/></button></div>
      </section>

      <div class="dashboard-section-label"><span>{{ $t('آمار فروش') }}</span><small>SALES &amp; REVENUE</small></div>
      <div class="admin-stat-grid">
        <StatCard :label="$t('درآمد کل پرداخت‌شده')" :value="money(stats.orders?.paidRevenueTotal)" :icon="Banknote" tone="green"/>
        <StatCard :label="$t('درآمد امروز')" :value="money(stats.orders?.paidRevenueToday)" :icon="CalendarDays" tone="blue"/>
        <StatCard :label="$t('درآمد ۷ روز اخیر')" :value="money(stats.orders?.paidRevenue7d)" :icon="CalendarRange" tone="blue"/>
        <StatCard :label="$t('درآمد ۳۰ روز اخیر')" :value="money(stats.orders?.paidRevenue30d)" :icon="History" tone="violet"/>
        <StatCard :label="$t('میانگین ارزش سفارش')" :value="money(stats.orders?.averageOrderValue)" :icon="Receipt" tone="amber"/>
        <StatCard :label="$t('سفارش‌های پرداخت‌شده')" :value="num(stats.orders?.paid)" :icon="CreditCard" tone="green"/>
        <StatCard :label="$t('سفارش‌های ناموفق')" :value="num(stats.orders?.failed)" :icon="XCircle" tone="amber"/>
        <StatCard :label="$t('سفارش‌های در انتظار پرداخت')" :value="num(stats.orders?.pending)" :icon="Clock" tone="blue"/>
      </div>

      <div class="dashboard-section-label"><span>{{ $t('آمار کاربران') }}</span><small>ACCOUNTS &amp; GROWTH</small></div>
      <div class="admin-stat-grid">
        <StatCard :label="$t('کل حساب‌های کاربری')" :value="num(stats.accounts_detail?.total)" :icon="Users" tone="blue"/>
        <StatCard :label="$t('حساب‌های فعال')" :value="num(stats.accounts_detail?.active)" :icon="UserCheck" tone="green"/>
        <StatCard :label="$t('حساب‌های بن‌شده')" :value="num(stats.accounts_detail?.banned)" :icon="Ban" tone="amber"/>
        <StatCard :label="$t('حساب‌های تعلیق‌شده')" :value="num(stats.accounts_detail?.suspended)" :icon="PauseCircle" tone="amber"/>
        <StatCard :label="$t('عضویت‌های امروز')" :value="num(stats.accounts_detail?.newToday)" :icon="UserPlus" tone="violet"/>
        <StatCard :label="$t('عضویت‌های ۷ روز اخیر')" :value="num(stats.accounts_detail?.new7d)" :icon="TrendingUp" tone="violet"/>
        <StatCard :label="$t('عضویت‌های ۳۰ روز اخیر')" :value="num(stats.accounts_detail?.new30d)" :icon="TrendingUp" tone="blue"/>
        <StatCard :label="$t('مدیران سیستم')" :value="num(stats.accounts_detail?.admins)" :icon="ShieldCheck" tone="green"/>
        <StatCard :label="$t('کاربران با ورود دومرحله‌ای')" :value="num(stats.accounts_detail?.twoFactorUsers)" :icon="Lock" tone="green"/>
      </div>

      <div class="dashboard-section-label"><span>{{ $t('محتوا و محصولات') }}</span><small>CONTENT &amp; MODERATION</small></div>
      <div class="admin-stat-grid">
        <StatCard :label="$t('محصولات فعال')" :value="num(stats.products_detail?.total)" :icon="Package" tone="violet"/>
        <StatCard :label="$t('محصولات آرشیوشده')" :value="num(stats.products_detail?.archived)" :icon="Archive" tone="blue"/>
        <StatCard :label="$t('Intel منتشرشده')" :value="num(stats.products_detail?.publishedIntel)" :icon="Newspaper" tone="green"/>
        <StatCard :label="$t('Intel پیش‌نویس')" :value="num(stats.products_detail?.draftIntel)" :icon="PenLine" tone="amber"/>
        <StatCard :label="$t('نظرات در انتظار تایید')" :value="num(stats.reviews?.pending)" :icon="MessageSquare" tone="amber"/>
        <StatCard :label="$t('دیدگاه‌های Intel در انتظار')" :value="num(stats.intel_comments?.pending)" :icon="MessageCircle" tone="amber"/>
        <StatCard :label="$t('گفتگوهای در انتظار تایید')" :value="num(stats.community?.pendingThreads)" :icon="MessagesSquare" tone="blue"/>
        <StatCard :label="$t('پاسخ‌های در انتظار تایید')" :value="num(stats.community?.pendingReplies)" :icon="Reply" tone="blue"/>
      </div>

      <div class="dashboard-section-label"><span>{{ $t('لایسنس و تخفیف') }}</span><small>LICENSES &amp; DISCOUNTS</small></div>
      <div class="admin-stat-grid">
        <StatCard :label="$t('لایسنس‌های فعال')" :value="num(stats.licenses_detail?.active)" :icon="KeyRound" tone="green"/>
        <StatCard :label="$t('لایسنس‌های معلق')" :value="num(stats.licenses_detail?.suspended)" :icon="PauseCircle" tone="amber"/>
        <StatCard :label="$t('لایسنس‌های لغوشده')" :value="num(stats.licenses_detail?.revoked)" :icon="XCircle" tone="amber"/>
        <StatCard :label="$t('منقضی‌شونده در ۷ روز')" :value="num(stats.licenses_detail?.expiringWithin7d)" :icon="AlarmClock" tone="amber" :hint="$t('نیازمند پیگیری تمدید')"/>
        <StatCard :label="$t('کل کدهای تخفیف')" :value="num(stats.discounts?.totalCodes)" :icon="TicketPercent" tone="violet"/>
        <StatCard :label="$t('کدهای تخفیف فعال')" :value="num(stats.discounts?.activeCodes)" :icon="TicketCheck" tone="green"/>
        <StatCard :label="$t('مجموع استفاده از کدها')" :value="num(stats.discounts?.totalRedemptions)" :icon="Tag" tone="blue"/>
      </div>

      <div class="dashboard-section-label"><span>{{ $t('پشتیبانی') }}</span><small>SUPPORT DESK</small></div>
      <div class="admin-stat-grid">
        <StatCard :label="$t('تیکت‌های باز')" :value="num(stats.support?.open)" :icon="LifeBuoy" tone="blue"/>
        <StatCard :label="$t('در حال بررسی')" :value="num(stats.support?.inProgress)" :icon="Timer" tone="amber"/>
        <StatCard :label="$t('منتظر پاسخ کاربر')" :value="num(stats.support?.waitingUser)" :icon="Clock" tone="violet"/>
        <StatCard :label="$t('تیکت‌های حل‌شده')" :value="num(stats.support?.resolved)" :icon="CheckCircle2" tone="green"/>
        <StatCard :label="$t('تیکت‌های بسته')" :value="num(stats.support?.closed)" :icon="Archive" tone="blue"/>
      </div>

      <section class="content-panel admin-top-products">
        <div class="panel-heading"><div><span class="eyebrow">TOP PRODUCTS</span><h2>{{ $t('محصولات پرفروش') }}</h2><p>{{ $t('پرفروش‌ترین محصولات بر اساس تعداد سفارش‌های پرداخت‌شده') }}</p></div><RouterLink to="/admin/orders" class="text-link">{{ $t('همه سفارش‌ها') }} <ArrowLeft :size="13"/></RouterLink></div>
        <div v-if="topProducts.length" class="table-wrap">
          <table class="data-table">
            <thead><tr><th>{{ $t('رتبه') }}</th><th>{{ $t('محصول') }}</th><th>{{ $t('سفارش‌ها') }}</th><th>{{ $t('درآمد') }}</th></tr></thead>
            <tbody>
              <tr v-for="(product, index) in topProducts" :key="String(product.code || product.name)">
                <td><b class="top-rank" dir="ltr">{{ index + 1 }}</b></td>
                <td><div class="top-product-cell"><b>{{ product.name || product.code }}</b><small class="table-sub mono" dir="ltr">{{ product.code }}</small></div></td>
                <td><span class="chip chip-accent" dir="ltr">{{ num(product.orders) }}</span></td>
                <td><b class="top-revenue">{{ money(product.revenue) }}</b></td>
              </tr>
            </tbody>
          </table>
        </div>
        <div v-else class="empty-inline">{{ $t('هنوز فروشی برای محصولات ثبت نشده است.') }}</div>
      </section>

      <section class="admin-quick-section">
        <div class="dashboard-section-label"><span>{{ $t('دسترسی سریع') }}</span><small>QUICK ACCESS</small></div>
        <div class="quick-actions">
          <RouterLink to="/admin/products" class="quick-action"><span class="quick-action-icon"><PackagePlus/></span><span><b>{{ $t('مدیریت محصولات') }}</b><small>{{ $t('محصول و انتشار جدید') }}</small></span><ArrowLeft/></RouterLink>
          <RouterLink to="/admin/licenses" class="quick-action"><span class="quick-action-icon"><KeyRound/></span><span><b>{{ $t('صدور لایسنس') }}</b><small>{{ $t('ساخت و مدیریت کلیدها') }}</small></span><ArrowLeft/></RouterLink>
          <RouterLink to="/admin/accounts" class="quick-action"><span class="quick-action-icon"><Users/></span><span><b>{{ $t('حساب‌های کاربری') }}</b><small>{{ $t('جستجو و مدیریت اعضا') }}</small></span><ArrowLeft/></RouterLink>
          <RouterLink to="/admin/discounts" class="quick-action"><span class="quick-action-icon"><TicketPercent/></span><span><b>{{ $t('کدهای تخفیف') }}</b><small>{{ $t('کمپین‌های تخفیف') }}</small></span><ArrowLeft/></RouterLink>
          <RouterLink to="/admin/audit" class="quick-action"><span class="quick-action-icon"><ScrollText/></span><span><b>{{ $t('گزارش فعالیت‌ها') }}</b><small>{{ $t('رویدادهای ممیزی') }}</small></span><ArrowLeft/></RouterLink>
          <RouterLink to="/admin/support" class="quick-action"><span class="quick-action-icon"><LifeBuoy/></span><span><b>{{ $t('پشتیبانی کاربران') }}</b><small>{{ $t('رسیدگی به درخواست‌ها') }}</small></span><ArrowLeft/></RouterLink>
        </div>
      </section>

      <section class="content-panel admin-recent-panel">
        <div class="panel-heading"><div><span class="eyebrow">RECENT ORDERS</span><h2>{{ $t('سفارش‌های اخیر') }}</h2><p>{{ $t('آخرین سفارش‌های ثبت‌شده در فروشگاه') }}</p></div><RouterLink to="/admin/orders" class="text-link">{{ $t('همه سفارش‌ها') }} <ArrowLeft :size="13"/></RouterLink></div>
        <div v-if="recentOrders.length" class="table-wrap recent-orders-wrap">
          <table class="data-table">
            <thead><tr><th>{{ $t('سفارش') }}</th><th>{{ $t('حساب') }}</th><th>{{ $t('مبلغ') }}</th><th>{{ $t('وضعیت') }}</th></tr></thead>
            <tbody>
              <tr v-for="o in recentOrders" :key="String(o.id)">
                <td><b class="mono order-code">{{ o.id }}</b></td>
                <td><span class="order-account">{{ o.account_email || o.account_phone || o.account_id || '—' }}</span></td>
                <td><b>{{ formatMoney(o.total_amount ?? o.totalAmount, o.currency) }}</b></td>
                <td><span class="status-pill" :class="orderPillClass(o.status)"><i />{{ statusLabel(o.status) }}</span></td>
              </tr>
            </tbody>
          </table>
        </div>
        <div v-else class="empty-inline">{{ $t('هنوز سفارشی ثبت نشده است.') }}</div>
      </section>
    </template>
  </div>
</template>
<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import {
  Activity, AlarmClock, Archive, ArrowLeft, Ban, Banknote, CalendarDays, CalendarRange,
  CheckCircle2, Clock, CreditCard, History, KeyRound, LifeBuoy, Lock, MessageCircle,
  MessageSquare, MessagesSquare, Newspaper, Package, PackagePlus, PauseCircle, PenLine,
  Receipt, RefreshCw, Reply, ScrollText, ShieldCheck, Tag, TicketCheck, TicketPercent,
  Timer, TrendingUp, UserCheck, UserPlus, Users, XCircle
} from 'lucide-vue-next'
import { api, formatMoney, notify } from '../api/client'
import { locale, t } from '../i18n'
import StatCard from '../components/StatCard.vue'
import LoadingState from '../components/LoadingState.vue'

const loading = ref(true)
const stats = ref<any>({})
const recentOrders = ref<any[]>([])

/** Locale-aware plain counter; renders an em-dash while a field is missing. */
function num(value: unknown) {
  if (value == null || value === '') return '—'
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) return '—'
  return new Intl.NumberFormat(locale.value === 'fa' ? 'fa-IR' : 'en-US').format(parsed)
}

/** Money values always flow through formatMoney (Rial formatting). */
function money(value: unknown) {
  if (value == null || value === '') return '—'
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) return '—'
  return formatMoney(parsed)
}

function statusLabel(s: string) {
  return (
    (
      {
        pending: t('در انتظار پرداخت'),
        paid: t('پرداخت‌شده'),
        failed: t('ناموفق'),
        cancelled: t('لغوشده'),
        refunded: t('بازپرداخت')
      } as any
    )[s] || s || '—'
  )
}

function orderPillClass(s: string) {
  if (s === 'cancelled' || s === 'refunded') return 'status-withdrawn'
  return `status-${s}`
}

const refreshing = ref(false)
const onlineProducts = computed(() => Array.isArray(stats.value.product_presence?.items) ? stats.value.product_presence.items : [])
const topProducts = computed(() => Array.isArray(stats.value.top_products) ? stats.value.top_products : [])
let statsTimer: ReturnType<typeof setInterval> | null = null
async function refreshStats(silent = false) {
  if (refreshing.value) return
  refreshing.value = true
  try { stats.value = await api.get('/v1/admin/stats') }
  catch (e: any) { if (!silent) notify(e.message, 'error') }
  finally { refreshing.value = false; loading.value = false }
}
onMounted(async () => {
  await refreshStats()
  try {
    const data = await api.get<any>('/v1/admin/orders?limit=6&offset=0')
    recentOrders.value = data?.items || []
  } catch { /* preview list is decorative */ }
  statsTimer = setInterval(() => refreshStats(true), 15000)
})
onBeforeUnmount(() => { if (statsTimer) clearInterval(statsTimer) })
</script>

<style scoped>
.recent-orders-wrap { border: 1px solid var(--line); border-radius: 13px }
.data-table thead th { position: sticky; top: 0; z-index: 2; background: #131a26 }
.data-table tbody tr:nth-child(even) { background: rgba(255, 255, 255, .012) }
.data-table tbody tr:hover { background: rgba(200, 241, 105, .055) }
.live-products-panel{grid-column:1/-1}.live-products-panel .panel-heading>svg{color:var(--accent)}.live-product-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px}.live-product-card{padding:13px;border:1px solid var(--line);border-radius:13px;background:var(--panel-2)}.live-product-top{display:flex;align-items:center;justify-content:space-between;gap:10px}.live-product-top>div{display:grid;gap:3px;min-width:0}.live-product-top b{font-size:12px}.live-product-top small{color:var(--muted);font:9px ui-monospace,monospace}.live-product-top>strong{color:var(--accent);font-size:23px}.live-version-list{display:flex;gap:7px;flex-wrap:wrap;margin-top:10px}.live-version-chip{display:inline-flex;align-items:center;gap:8px;padding:5px 8px;border:1px solid var(--line);border-radius:8px;background:rgba(255,255,255,.02)}.live-version-chip code{color:var(--muted);font-size:9px}.live-version-chip b{color:var(--accent);font-size:10px}.live-products-foot{display:flex;align-items:center;gap:17px;flex-wrap:wrap;margin-top:13px;padding-top:11px;border-top:1px solid var(--line);color:var(--muted);font-size:10px}.live-products-foot b{color:var(--text)}@media(max-width:580px){.live-products-foot{gap:9px}.live-products-foot>*{flex:1 1 auto}}
.order-code { direction: ltr; unicode-bidi: embed; font-family: ui-monospace, monospace; color: #a9c5e8; font-size: 10px }
.order-account { color: #c9d2df; font-size: 10.5px; direction: ltr; unicode-bidi: embed; display: inline-block }
/* Responsive auto-fill card grid shared by every stat group. */
.admin-stat-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(196px,1fr));gap:12px}
.admin-stat-grid :deep(.stat-card){min-width:0}
.admin-stat-grid :deep(.stat-copy){min-width:0}
.admin-stat-grid :deep(.stat-copy strong){font-size:clamp(15px,1.3vw,20px);letter-spacing:-.02em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.admin-top-products .top-rank{display:inline-grid;place-items:center;min-width:26px;height:26px;border:1px solid rgba(200,241,105,.22);border-radius:9px;background:rgba(200,241,105,.07);color:#d5f58d;font-size:10px}
.top-product-cell{display:grid;gap:3px;min-width:0}
.top-product-cell b{color:#e6eaf2;font-size:11.5px}
.top-revenue{color:#eef3e2;white-space:nowrap}
@media(max-width:560px){.admin-stat-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}}
@media(max-width:380px){.admin-stat-grid{grid-template-columns:1fr}}
</style>
