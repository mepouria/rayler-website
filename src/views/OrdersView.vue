<template>
  <div class="view-stack">
    <SectionHeading :eyebrow="$t('ORDER HISTORY')" :title="$t('سفارش‌ها و پرداخت‌ها')" :description="$t('وضعیت سفارش‌ها و کلیدهای لایسنس تحویل‌شده را مشاهده کنید.')"/>
    <LoadingState v-if="loading"/>
    <template v-else-if="orders.length">
      <!-- Order stats -->
      <div class="orders-stats">
        <StatCard :label="$t('کل سفارش‌ها')" :value="total" :icon="ReceiptText" tone="amber" :hint="$t('سفارش ثبت‌شده')"/>
        <StatCard :label="$t('پرداخت‌شده')" :value="paidCount" :icon="CheckCircle2" tone="green" :hint="$t('پرداخت موفق')"/>
        <StatCard :label="$t('در انتظار پرداخت')" :value="pendingCount" :icon="Clock3" tone="blue" :hint="$t('در انتظار تسویه')"/>
      </div>

      <!-- Orders table -->
      <section v-reveal class="table-panel liquid-glass orders-panel">
        <div class="panel-heading">
          <div>
            <span class="eyebrow">RAYLER / ORDERS</span>
            <h2>{{ $t('فهرست سفارش‌ها') }}</h2>
            <p>{{ $t('تاریخچه خریدها، وضعیت پرداخت و کلیدهای تحویل‌شده.') }}</p>
          </div>
          <span class="chip chip-accent"><ReceiptText :size="12"/> {{ $t('{count} سفارش', {count: total}) }}</span>
        </div>
        <div class="table-wrap">
          <table class="data-table orders-table">
            <thead>
              <tr>
                <th>{{ $t('شناسه سفارش') }}</th>
                <th>{{ $t('تاریخ ثبت') }}</th>
                <th>{{ $t('مبلغ') }}</th>
                <th>{{ $t('وضعیت') }}</th>
                <th>{{ $t('اقلام و کلیدها') }}</th>
              </tr>
            </thead>
            <tbody>
              <template v-for="o in orders" :key="o.id">
                <tr>
                  <td class="mono" :data-label="$t('شناسه سفارش')">{{ o.id }}</td>
                  <td class="hide-sm" :data-label="$t('تاریخ ثبت')">{{ formatDate(o.created_at || o.createdAt) }}</td>
                  <td :data-label="$t('مبلغ')"><b>{{ formatMoney(o.total_amount ?? o.totalAmount, o.currency) }}</b></td>
                  <td :data-label="$t('وضعیت')"><span class="status-badge" :class="o.status">{{ statusLabel(o.status) }}</span></td>
                  <td :data-label="$t('اقلام و کلیدها')">
                    <div class="orders-actions">
                      <button v-if="itemsOf(o).length" class="btn btn-quiet btn-xs" @click="toggleExpand(o)">
                        <ChevronDown :size="13" :class="{ rotated: isExpanded(o) }"/> {{ $t('اقلام سفارش') }}
                      </button>
                      <button v-if="o.status === 'paid'" class="btn btn-outline btn-xs" @click="showKeys(o)">
                        <KeyRound :size="13"/> {{ $t('کلیدهای لایسنس') }}
                      </button>
                      <span v-if="!itemsOf(o).length && o.status !== 'paid'" class="muted">—</span>
                    </div>
                  </td>
                </tr>
                <tr v-if="isExpanded(o)" class="order-expand">
                  <td colspan="5">
                    <div v-if="itemsOf(o).length" class="order-items">
                      <div v-for="(item, i) in itemsOf(o)" :key="i" class="order-item">
                        <div class="order-item-copy">
                          <b>{{ itemName(item) }}</b>
                          <small v-if="itemPrice(item) != null">{{ formatMoney(itemPrice(item) as number, o.currency) }}</small>
                        </div>
                        <span class="chip">× {{ itemQty(item) }}</span>
                      </div>
                    </div>
                    <div v-else class="empty-inline">{{ $t('برای این سفارش قلمی ثبت نشده است.') }}</div>
                  </td>
                </tr>
              </template>
            </tbody>
          </table>
        </div>
        <div class="pagination-note">{{ total }} {{ $t('سفارش ثبت‌شده') }}</div>
      </section>
    </template>
    <EmptyState v-else :title="$t('سفارشی ثبت نشده')" :description="$t('پس از ثبت خرید، سفارش‌های شما در این صفحه نمایش داده می‌شوند.')" :icon="ReceiptText">
      <RouterLink to="/products" class="btn btn-primary">{{ $t('مشاهده محصولات') }}</RouterLink>
    </EmptyState>

    <!-- Delivered license keys modal -->
    <AppModal :open="keysModal" :width="560" :title="$t('کلیدهای لایسنس')" :subtitle="keysSubtitle" @close="keysModal = false">
      <div v-if="selectedKeys.length" class="delivered-keys">
        <div v-for="k in selectedKeys" :key="k.license_id" class="delivered-key liquid-glass">
          <div class="delivered-key-copy">
            <small>{{ $t('شناسه لایسنس {id}', { id: k.license_id }) }}</small>
            <b class="mono" dir="ltr">{{ k.license_key }}</b>
          </div>
          <button class="btn btn-outline btn-xs" :title="$t('کپی کلید')" @click="copy(k.license_key)"><Copy :size="13"/> {{ $t('کپی') }}</button>
        </div>
      </div>
      <div v-else class="empty-inline">{{ $t('کلیدی برای این سفارش موجود نیست.') }}</div>
      <template #footer>
        <button type="button" class="btn btn-quiet" @click="keysModal = false">{{ $t('بستن') }}</button>
      </template>
    </AppModal>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { CheckCircle2, ChevronDown, Clock3, Copy, KeyRound, ReceiptText } from 'lucide-vue-next'
import { api, formatDate, formatMoney, notify } from '../api/client'
import { t } from '../i18n'
import { copyText } from '../utils/clipboard'
import { vReveal } from '../composables/useReveal'
import SectionHeading from '../components/SectionHeading.vue'
import LoadingState from '../components/LoadingState.vue'
import EmptyState from '../components/EmptyState.vue'
import StatCard from '../components/StatCard.vue'
import AppModal from '../components/ui/AppModal.vue'

const loading = ref(true)
const orders = ref<any[]>([])
const total = ref(0)
const selectedKeys = ref<any[]>([])
const keysModal = ref(false)
const activeOrderId = ref<string | number | null>(null)
const expandedId = ref<string | number | null>(null)

const paidCount = computed(() => orders.value.filter((o) => o.status === 'paid').length)
const pendingCount = computed(() => orders.value.filter((o) => o.status === 'pending').length)
const keysSubtitle = computed(() =>
  activeOrderId.value != null
    ? t('کلیدهای تحویل‌شده برای سفارش {id}', { id: String(activeOrderId.value) })
    : t('کلیدهای تحویل‌شده'))

function statusLabel(s: string) {
  return ({ paid: t('پرداخت‌شده'), pending: t('در انتظار پرداخت'), failed: t('ناموفق'), cancelled: t('لغوشده'), refunded: t('بازپرداخت‌شده') } as any)[s] || s || '—'
}

function isExpanded(o: any): boolean {
  return expandedId.value != null && String(expandedId.value) === String(o.id)
}

function toggleExpand(o: any) {
  expandedId.value = isExpanded(o) ? null : o.id
}

/** Order line items (summary shown when expanding a row). */
function itemsOf(o: any): any[] {
  return Array.isArray(o?.items) ? o.items : []
}
function itemName(item: any): string {
  return String(item?.plan_name || item?.planName || item?.product_name || item?.productName || item?.title || item?.name || t('قلم سفارش'))
}
function itemQty(item: any): number {
  return Number(item?.quantity ?? item?.qty ?? item?.count ?? 1) || 1
}
function itemPrice(item: any): number | null {
  const price = item?.unit_amount ?? item?.unitAmount ?? item?.total_amount ?? item?.amount ?? item?.price ?? item?.total
  if (price == null) return null
  const n = Number(price)
  return Number.isFinite(n) ? n : null
}

async function showKeys(o: any) {
  try {
    const data = await api.get<any>(`/v1/payment/orders/${encodeURIComponent(String(o.id))}/license-keys`)
    selectedKeys.value = data?.licenses || []
    activeOrderId.value = o.id
    keysModal.value = true
    if (!selectedKeys.value.length) notify(t('کلیدی برای این سفارش موجود نیست.'), 'error')
  } catch (e: any) {
    notify(e.message, 'error')
  }
}

async function copy(v: string) {
  const ok = await copyText(v)
  if (ok) notify(t('کلید کپی شد.'))
  else notify(t('کپی در دسترس نیست. از انتخاب دستی متن استفاده کنید.'), 'error')
}

onMounted(async () => {
  try {
    const data = await api.get<any>('/v1/orders/mine?limit=50&offset=0')
    orders.value = data?.items || []
    total.value = data?.total ?? orders.value.length
  } catch (e: any) {
    notify(e.message, 'error')
  } finally {
    loading.value = false
  }
})
</script>

<style scoped>
.orders-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:13px}
.orders-panel{padding:18px}
.panel-heading{display:flex;align-items:center;justify-content:space-between;gap:14px;margin-bottom:14px;flex-wrap:wrap}
.panel-heading h2{margin:5px 0 0;color:#eef1f6;font-size:15.5px;font-weight:900}
.panel-heading p{margin:4px 0 0;color:#8b98a9;font-size:10px}
.orders-actions{display:flex;align-items:center;gap:6px;flex-wrap:wrap;justify-content:flex-end}
.rotated{transform:rotate(180deg);transition:.2s}
.order-expand td{background:rgba(255,255,255,.015)}
.order-items{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:8px;padding:4px 2px}
.order-item{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:9px 12px;border:1px solid var(--line);border-radius:11px;background:rgba(255,255,255,.02)}
.order-item-copy{display:flex;flex-direction:column;gap:2px;min-width:0}
.order-item-copy b{color:#dfe5ee;font-size:10.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.order-item-copy small{color:#7c8899;font-size:9px}
.pagination-note{margin-top:12px;padding-top:11px;border-top:1px solid var(--line);color:#7c8899;font-size:9.5px;font-weight:700;text-align:end}
.delivered-keys{display:flex;flex-direction:column;gap:9px}
.delivered-key{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 14px;border-radius:12px}
.delivered-key-copy{display:flex;flex-direction:column;gap:3px;min-width:0}
.delivered-key-copy small{color:#8b98a9;font-size:9px}
.delivered-key-copy b{color:#a7dfc6;font-size:12px;letter-spacing:.6px;word-break:break-all}
/* Mobile: convert the table into stacked order cards */
@media (max-width:700px){
  .orders-table thead{display:none}
  .orders-table tbody{display:block}
  .orders-table tr{display:block;margin-bottom:10px;padding:6px 12px;border:1px solid var(--line);border-radius:14px;background:rgba(255,255,255,.02)}
  .orders-table td{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:9px 2px;border-bottom:1px dashed var(--line);text-align:end}
  .orders-table td:last-of-type{border-bottom:0}
  .orders-table td::before{content:attr(data-label);color:#8b98a9;font-size:9px;font-weight:800;text-align:start;flex:none}
  .orders-table td.hide-sm{display:none}
  .orders-actions{justify-content:flex-end}
  .order-expand td{display:block;border:0;padding:4px 0 8px}
  .order-expand td::before{content:none}
}
</style>
