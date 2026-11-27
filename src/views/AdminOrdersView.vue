<template>
  <div class="view-stack">
    <SectionHeading
      :eyebrow="$t('PAYMENT OPERATIONS')"
      :title="$t('سفارش\u200cها و پرداخت\u200cها')"
      :description="$t('سفارش\u200cهای ثبت\u200cشده و وضعیت پرداخت\u200cهای کاربران را مشاهده کنید.')"
    />

    <div class="search-toolbar">
      <div class="search-field">
        <Search :size="15" />
        <input
          v-model.trim="q"
          :placeholder="$t('جستجوی سفارش، حساب یا کد تخفیف')"
          @keyup.enter="page = 0; load()"
        >
      </div>
      <span class="toolbar-divider" />
      <AppSelect
        v-model="status"
        :options="statusOptions"
        :placeholder="$t('همه وضعیت\u200cها')"
        :searchable="false"
        :clearable="true"
        @update:model-value="page = 0; load()"
      />
      <button class="btn btn-outline" @click="load">
        <RefreshCw :size="15" /> {{ $t('بروزرسانی') }}
      </button>
    </div>

    <div v-if="loading" class="empty-inline">{{ $t('در حال دریافت اطلاعات...') }}</div>

    <div v-else class="table-panel">
      <table v-if="orders.length" class="data-table">
        <thead>
          <tr>
            <th>{{ $t('سفارش') }}</th>
            <th>{{ $t('حساب') }}</th>
            <th class="col-secondary">{{ $t('اقلام') }}</th>
            <th>{{ $t('مبلغ') }}</th>
            <th class="col-secondary">{{ $t('تخفیف') }}</th>
            <th>{{ $t('وضعیت') }}</th>
            <th class="col-secondary">{{ $t('ثبت / پرداخت') }}</th>
            <th>{{ $t('عملیات') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="o in orders" :key="String(o.id)">
            <td>
              <b class="mono">{{ o.id }}</b>
              <small v-if="o.database_id" class="table-sub">DB #{{ o.database_id }}</small>
            </td>
            <td>
              <span class="mono">{{ o.account_id || '—' }}</span>
              <small v-if="o.account_email || o.account_phone" class="table-sub">{{ o.account_email || o.account_phone }}</small>
            </td>
            <td class="col-secondary">
              <span>{{ itemCount(o) }} {{ $t('قلم') }}</span>
              <small class="table-sub">{{ planSummary(o) }}</small>
            </td>
            <td><b>{{ formatMoney(o.total_amount ?? o.totalAmount, o.currency) }}</b></td>
            <td class="col-secondary">
              <span v-if="discountCode(o)" class="chip chip-amber">
                <Tag :size="11" />{{ discountCode(o) }} −{{ formatMoney(discountAmount(o), o.currency) }}
              </span>
              <span v-else>—</span>
            </td>
            <td>
              <span class="status-badge" :class="orderPillClass(o.status)">{{ statusLabel(o.status) }}</span>
            </td>
            <td class="col-secondary">
              <span>{{ formatDate(o.created_at || o.createdAt) }}</span>
              <small v-if="paidAt(o)" class="table-sub">{{ $t('پرداخت: {date}', { date: formatDate(paidAt(o)) }) }}</small>
            </td>
            <td>
              <button class="btn btn-quiet btn-xs" @click="openOrder(o)">
                <Eye :size="13" /> {{ $t('جزئیات') }}
              </button>
            </td>
          </tr>
        </tbody>
      </table>
      <div v-else class="empty-inline">{{ $t('سفارشی وجود ندارد. با تغییر فیلترها می\u200cتوانید سفارش\u200cهای دیگر را بررسی کنید.') }}</div>
      <AppPagination
        :page="page"
        :size="size"
        :total="total"
        :sizes="[12, 24, 48, 96]"
        @update:page="page = $event; load()"
        @update:size="size = $event; page = 0; load()"
      />
    </div>

    <AppModal
      :open="detailOpen"
      :title="$t('جزئیات سفارش')"
      :subtitle="selected ? String(selected.id || '') : ''"
      :width="560"
      @close="detailOpen = false"
    >
      <template v-if="selected">
        <div class="chip-row">
          <span class="status-badge" :class="orderPillClass(selected.status)">{{ statusLabel(selected.status) }}</span>
          <span class="chip chip-accent">{{ itemCount(selected) }} {{ $t('قلم') }}</span>
          <span v-if="discountCode(selected)" class="chip chip-amber">
            <Tag :size="11" />{{ discountCode(selected) }} −{{ formatMoney(discountAmount(selected), selected.currency) }}
          </span>
        </div>
        <div class="detail-meta">
          <div class="meta-box"><small>{{ $t('شناسه سفارش') }}</small><b class="mono">{{ selected.id || '—' }}</b></div>
          <div class="meta-box"><small>{{ $t('حساب') }}</small><b dir="ltr">{{ selected.account_email || selected.account_phone || selected.account_id || '—' }}</b></div>
          <div class="meta-box"><small>{{ $t('ثبت') }}</small><b>{{ formatDate(selected.created_at || selected.createdAt) }}</b></div>
          <div v-if="paidAt(selected)" class="meta-box paid"><small>{{ $t('پرداخت') }}</small><b>{{ formatDate(paidAt(selected)) }}</b></div>
        </div>
        <div v-if="itemsOf(selected).length" class="mini-list">
          <div v-for="(item, i) in itemsOf(selected)" :key="i" class="mini-row">
            <b>{{ itemTitle(item) }}</b>
            <span class="chip">×{{ itemQty(item) }}</span>
            <span v-if="itemAmount(item)" class="mono">{{ formatMoney(itemAmount(item), selected.currency) }}</span>
          </div>
        </div>
        <div v-else class="empty-inline">{{ $t('اقلامی برای این سفارش ثبت نشده است.') }}</div>
        <div class="order-total">
          <span>{{ $t('مبلغ نهایی') }}</span>
          <b>{{ formatMoney(totalOf(selected), selected.currency) }}</b>
        </div>
      </template>
      <template #footer>
        <button class="btn btn-quiet" @click="detailOpen = false">{{ $t('بستن') }}</button>
      </template>
    </AppModal>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { Eye, RefreshCw, Search, Tag } from 'lucide-vue-next'
import { api, formatDate, formatMoney, notify } from '../api/client'
import { t } from '../i18n'
import SectionHeading from '../components/SectionHeading.vue'
import AppModal from '../components/ui/AppModal.vue'
import AppPagination from '../components/ui/AppPagination.vue'
import AppSelect from '../components/ui/AppSelect.vue'

const orders = ref<any[]>([])
const loading = ref(true)
const q = ref('')
const status = ref<string | null>(null)
const page = ref(0)
const size = ref(24)
const total = ref(0)

const detailOpen = ref(false)
const selected = ref<any>(null)

const statusOptions = [
  { value: 'pending', label: t('در انتظار پرداخت'), color: '#ebd6a2' },
  { value: 'paid', label: t('پرداخت\u200cشده'), color: '#7ed4b0' },
  { value: 'failed', label: t('ناموفق'), color: '#ed929d' }
]

function pick(obj: any, keys: string[]): any {
  for (const key of keys) {
    if (obj?.[key] !== undefined && obj?.[key] !== null && obj[key] !== '') return obj[key]
  }
  return ''
}

function itemsOf(o: any): any[] {
  return Array.isArray(o?.items) ? o.items : []
}

function itemCount(o: any) {
  const n = Number(o?.items_count ?? o?.item_count ?? itemsOf(o).length)
  if (Number.isFinite(n) && n > 0) return n
  return itemsOf(o).length || 1
}

function planSummary(o: any) {
  const first = itemsOf(o)[0]
  if (!first) return '—'
  return pick(first, ['plan_name', 'planName', 'product_name', 'productName', 'title', 'name']) || '—'
}

function discountCode(o: any) {
  return String(o?.discount_code || o?.discountCode || '')
}

function discountAmount(o: any) {
  return Number(o?.discount_amount ?? o?.discountAmount ?? 0)
}

function totalOf(o: any) {
  return Number(o?.total_amount ?? o?.totalAmount ?? 0)
}

function paidAt(o: any) {
  return o?.paid_at || o?.paidAt || ''
}

function itemTitle(item: any) {
  return pick(item, ['plan_name', 'planName', 'product_name', 'productName', 'title', 'name']) || '—'
}

function itemQty(item: any) {
  const qty = Number(pick(item, ['quantity', 'qty', 'count']))
  return Number.isFinite(qty) && qty > 0 ? qty : 1
}

function itemAmount(item: any) {
  return pick(item, ['unit_amount', 'unitAmount', 'total_amount', 'amount', 'price', 'total'])
}

function statusLabel(s: string) {
  return (
    (
      {
        pending: t('در انتظار پرداخت'),
        paid: t('پرداخت\u200cشده'),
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

async function load() {
  loading.value = true
  try {
    const params = new URLSearchParams({
      limit: String(size.value),
      offset: String(page.value * size.value)
    })
    if (q.value) params.set('q', q.value)
    if (status.value) params.set('status', String(status.value))
    const data = await api.get<any>(`/v1/admin/orders?${params}`)
    orders.value = data?.items || []
    total.value = Number(data?.total ?? orders.value.length)
  } catch (e: any) {
    notify(e.message, 'error')
  } finally {
    loading.value = false
  }
}

function openOrder(o: any) {
  selected.value = o
  detailOpen.value = true
}

onMounted(load)
</script>

<style scoped>
/* Professional table polish: sticky header, zebra rows, LTR code cells */
.data-table thead th { position: sticky; top: 0; z-index: 2; background: #131a26 }
.data-table tbody tr:nth-child(even) { background: rgba(255, 255, 255, .012) }
.data-table tbody tr:hover { background: rgba(200, 241, 105, .06) }
.data-table .mono { direction: ltr; unicode-bidi: embed }
.data-table td:last-child { text-align: end }
.table-panel { overflow-x: auto }
.chip-row { display: flex; align-items: center; gap: 7px; flex-wrap: wrap }
.detail-meta { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 8px }
.meta-box { display: grid; gap: 5px; padding: 10px 12px; border: 1px solid var(--line); border-radius: 11px; background: rgba(255, 255, 255, .02) }
.meta-box small { color: #7d8ea1; font-size: 8.5px; font-weight: 800 }
.meta-box b { color: #dbe5f0; font-size: 11px; overflow-wrap: anywhere }
.meta-box.paid { border-color: rgba(126, 212, 176, .25); background: rgba(126, 212, 176, .05) }
.mini-list { display: flex; flex-direction: column; gap: 7px }
.mini-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding: 9px 12px; border: 1px solid var(--line); border-radius: 11px; background: rgba(255, 255, 255, .02) }
.mini-row b { flex: 1; min-width: 0; font-size: 11px; color: #e6eadf; overflow: hidden; text-overflow: ellipsis; white-space: nowrap }
.mini-row .mono { font-family: ui-monospace, monospace; font-size: 10px; color: #a9c5e8 }
.order-total { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 11px 14px; border: 1px solid var(--line-strong); border-radius: 12px; background: rgba(200, 241, 105, .05) }
.order-total span { color: #8b98a9; font-size: 10.5px; font-weight: 700 }
.order-total b { font-size: 13px; color: #efffc9 }
/* Mobile: drop the secondary columns instead of horizontal scrolling */
@media (max-width: 760px) {
  .data-table .col-secondary { display: none }
  .data-table th, .data-table td { padding-inline: 8px; white-space: nowrap }
  .table-panel { overflow-x: visible }
}
</style>
