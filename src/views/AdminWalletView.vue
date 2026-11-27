<template>
  <div class="view-stack">
    <!-- ═══════════ summary strip ═══════════ -->
    <div class="content-panel wallet-strip">
      <div class="wallet-strip-copy">
        <span class="eyebrow">WALLET OPERATIONS</span>
        <h1>{{ $t('کیف پول کاربران') }}</h1>
        <p>{{ $t('تراکنش‌های کیف پول را دنبال کنید، موجودی را دستی تنظیم کنید و درخواست‌های برداشت را رسیدگی کنید.') }}</p>
      </div>
      <div class="wallet-strip-actions">
        <button type="button" class="pending-toggle" :class="{ on: pendingTab }" @click="pendingTab = !pendingTab">
          <Hourglass :size="14" />
          {{ fa(pendingCount) }} {{ $t('برداشت در انتظار') }}
        </button>
        <button class="btn btn-primary" @click="openAdjust">
          <Wallet :size="15" />
          {{ $t('شارژ دستی کیف پول کاربر') }}
        </button>
      </div>
    </div>

    <!-- ═══════════ auto-filter tabs ═══════════ -->
    <div class="segmented">
      <button type="button" :class="{ active: !pendingTab }" @click="pendingTab = false">{{ $t('همه') }}</button>
      <button type="button" :class="{ active: pendingTab }" @click="pendingTab = true">{{ $t('برداشت‌های در انتظار') }}</button>
    </div>

    <!-- ═══════════ filters ═══════════ -->
    <div class="search-toolbar">
      <div class="search-field">
        <Search :size="15" />
        <input v-model.trim="q" :placeholder="$t('جستجوی کاربر، توضیح یا مرجع')">
      </div>
      <template v-if="!pendingTab">
        <AppSelect v-model="typeFilter" :options="typeOptions" size="sm" clearable :placeholder="$t('همه انواع')" />
        <AppSelect v-model="statusFilter" :options="statusOptions" size="sm" clearable :placeholder="$t('همه وضعیت‌ها')" />
      </template>
      <span v-else class="chip chip-amber">
        <span class="chip-dot"></span>
        {{ $t('فیلتر خودکار: برداشت‌های در انتظار') }}
      </span>
      <span class="toolbar-spacer"></span>
      <button class="btn btn-outline btn-sm" :disabled="loading" @click="reloadAll">
        <RefreshCw :size="14" />
        {{ $t('بروزرسانی') }}
      </button>
    </div>

    <!-- ═══════════ transactions table ═══════════ -->
    <div v-if="loading" class="wallet-skeletons">
      <div v-for="i in 6" :key="i" class="rl-skeleton wallet-skeleton-row"></div>
    </div>

    <div v-else-if="rows.length" class="table-panel responsive-cards wallet-table-panel">
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>{{ $t('کاربر') }}</th>
              <th>{{ $t('نوع') }}</th>
              <th>{{ $t('وضعیت') }}</th>
              <th>{{ $t('مبلغ') }}</th>
              <th>{{ $t('توضیحات') }}</th>
              <th>{{ $t('مرجع') }}</th>
              <th>{{ $t('تاریخ') }}</th>
              <th>{{ $t('عملیات') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="tx in rows" :key="tx.id">
              <td data-label="کاربر">
                <div class="user-cell">
                  <img v-if="avatarUrl(tx.user)" :src="avatarUrl(tx.user)" alt="" class="user-avatar">
                  <span v-else class="user-avatar">{{ avatarLetter(tx.user) }}</span>
                  <span class="user-meta">
                    <b>{{ tx.user?.display_name || tx.user?.username || '—' }}</b>
                    <small v-if="tx.user?.username" dir="ltr">@{{ tx.user.username }}</small>
                    <small v-if="tx.user?.phone" dir="ltr">{{ fa(tx.user.phone) }}</small>
                  </span>
                </div>
              </td>
              <td data-label="نوع">
                <span class="chip" :class="typeClass(tx.type)">{{ typeLabel(tx.type) }}</span>
              </td>
              <td data-label="وضعیت">
                <span class="chip" :class="statusClass(tx.status)">{{ statusLabel(tx.status) }}</span>
              </td>
              <td data-label="مبلغ">
                <b class="amount-cell" :class="{ minus: isMinus(tx) }">{{ amountLabel(tx) }}</b>
              </td>
              <td data-label="توضیحات">
                <span class="desc-cell">{{ tx.description || '—' }}</span>
              </td>
              <td data-label="مرجع">
                <span class="mono" dir="ltr">{{ referenceLabel(tx) }}</span>
              </td>
              <td data-label="تاریخ">
                <div class="date-cell">
                  <span>{{ formatDate(tx.created_at) }}</span>
                  <small v-if="tx.completed_at">{{ $t('تکمیل') }}: {{ formatDate(tx.completed_at) }}</small>
                </div>
              </td>
              <td data-label="عملیات">
                <div v-if="isPendingWithdrawal(tx)" class="row-actions-cell">
                  <button class="btn btn-outline btn-xs" :disabled="completing || rejecting" @click="completeWithdrawal(tx)">
                    <InlineLoader v-if="completing" :px="12" />
                    <Check v-else :size="13" />
                    {{ $t('تکمیل برداشت') }}
                  </button>
                  <button class="btn btn-quiet btn-xs row-reject" :disabled="completing || rejecting" @click="rejectWithdrawal(tx)">
                    <InlineLoader v-if="rejecting" :px="12" />
                    <X v-else :size="13" />
                    {{ $t('رد') }}
                  </button>
                </div>
                <span v-else class="muted-dash">—</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <AppPagination
        :page="page"
        :size="size"
        :total="total"
        :sizes="[12, 24, 48]"
        @update:page="page = $event; load()"
        @update:size="size = $event; page = 0; load()"
      />
    </div>

    <EmptyState
      v-else
      :icon="ReceiptText"
      :title="pendingTab ? $t('درخواست برداشت در انتظاری وجود ندارد') : $t('تراکنشی یافت نشد')"
      :description="pendingTab ? $t('همه درخواست‌های برداشت رسیدگی شده‌اند. جای خوبی برای استراحت است.') : $t('با تغییر فیلترها یا عبارت جستجو دوباره تلاش کنید.')"
    />

    <!-- ═══════════ manual adjust modal ═══════════ -->
    <AppModal
      :open="adjustOpen"
      :title="$t('شارژ / کسر دستی کیف پول')"
      :subtitle="$t('موجودی کیف پول کاربر را بدون درگاه پرداخت تغییر دهید.')"
      icon="credit"
      :width="560"
      @close="adjustOpen = false"
    >
      <div class="adjust-form">
        <div class="form-field">
          <label>{{ $t('کاربر') }} <span class="required">*</span></label>
          <UserPicker v-model="pickedUsers" :placeholder="$t('جستجوی کاربر برای تغییر موجودی')" />
        </div>

        <div class="form-field">
          <label>{{ $t('مبلغ (ریال)') }} <span class="required">*</span></label>
          <div class="app-input-wrap">
            <Wallet :size="15" />
            <input v-model.number="adjustAmount" type="number" step="10000" :placeholder="$t('مثلاً 500000 یا 500000-')">
            <small>{{ $t('ریال') }}</small>
          </div>
          <span class="form-hint">{{ $t('مقدار مثبت = شارژ کیف پول · مقدار منفی = کسر از موجودی') }}</span>
        </div>

        <div class="form-field">
          <label>{{ $t('یادداشت') }}</label>
          <input v-model.trim="adjustNote" class="form-control" maxlength="180" :placeholder="$t('دلیل این تغییر (برای گزارش تراکنش ثبت می‌شود)')" />
        </div>

        <p v-if="adjustPreview" class="adjust-preview" :class="{ debit: Number(adjustAmount) < 0 }">
          <Wallet :size="14" />
          {{ adjustPreview }}
        </p>
      </div>

      <template #footer>
        <button class="btn btn-quiet" @click="adjustOpen = false">{{ $t('انصراف') }}</button>
        <button class="btn btn-primary" :disabled="adjusting" @click="submitAdjust">
          <InlineLoader v-if="adjusting" :px="14" />
          {{ adjusting ? $t('در حال ثبت...') : $t('ثبت تراکنش دستی') }}
        </button>
      </template>
    </AppModal>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { Check, Hourglass, ReceiptText, RefreshCw, Search, Wallet, X } from 'lucide-vue-next'
import { api, apiBase, askConfirm, endpoints, formatDate, formatMoney, notify } from '../api/client'
import { t } from '../i18n'
import { useAction } from '../composables/useAction'
import AppModal from '../components/ui/AppModal.vue'
import AppSelect from '../components/ui/AppSelect.vue'
import AppPagination from '../components/ui/AppPagination.vue'
import UserPicker from '../components/ui/UserPicker.vue'
import InlineLoader from '../components/ui/InlineLoader.vue'
import EmptyState from '../components/EmptyState.vue'

type AnyRecord = Record<string, any>

/** Mirrors UserPicker's PickedUser contract (single-user mode here). */
interface PickedUser {
  id: string
  database_id?: number
  username: string
  display_name?: string | null
  phone?: string | null
}

/* ─── helpers ─── */
const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹'
function fa(value: number | string | null | undefined): string {
  return String(value ?? 0).replace(/\d/g, (d) => FA_DIGITS[Number(d)] ?? d)
}
function absUrl(url?: string | null): string {
  if (!url) return ''
  return /^https?:/i.test(url) ? url : `${apiBase}${url}`
}
function avatarLetter(user: any): string {
  return String(user?.display_name || user?.username || '?').slice(0, 1).toUpperCase()
}
function avatarUrl(user: any): string {
  return absUrl(user?.avatar_url || null)
}

/* ─── filters ─── */
const q = ref('')
const typeFilter = ref<string | number | null>(null)
const statusFilter = ref<string | number | null>(null)
const pendingTab = ref(false)
const page = ref(0)
const size = ref(12)

const typeOptions = [
  { value: 'charge', label: t('شارژ') },
  { value: 'purchase', label: t('پرداخت سفارش') },
  { value: 'withdrawal', label: t('برداشت') },
  { value: 'refund', label: t('بازگشت') },
  { value: 'admin_adjust', label: t('تعدیل') }
]
const statusOptions = [
  { value: 'pending', label: t('در انتظار') },
  { value: 'completed', label: t('تکمیل') },
  { value: 'failed', label: t('ناموفق') },
  { value: 'cancelled', label: t('لغو') }
]

function typeLabel(type: any): string {
  const key = String(type || '')
  if (key === 'charge') return t('شارژ')
  if (key === 'purchase') return t('پرداخت سفارش')
  if (key === 'withdrawal') return t('برداشت')
  if (key === 'refund') return t('بازگشت')
  if (key === 'admin_adjust') return t('تعدیل')
  return key || '—'
}
function typeClass(type: any): string {
  const key = String(type || '')
  if (key === 'charge') return 'chip-green'
  if (key === 'purchase') return 'chip-red'
  if (key === 'withdrawal') return 'chip-amber'
  if (key === 'refund') return 'chip-cyan'
  if (key === 'admin_adjust') return 'chip-accent'
  return ''
}
function statusLabel(status: any): string {
  const key = String(status || '')
  if (key === 'pending') return t('در انتظار')
  if (key === 'completed') return t('تکمیل')
  if (key === 'failed') return t('ناموفق')
  if (key === 'cancelled') return t('لغو')
  return key || '—'
}
function statusClass(status: any): string {
  const key = String(status || '')
  if (key === 'pending') return 'chip-amber'
  if (key === 'completed') return 'chip-green'
  if (key === 'failed') return 'chip-red'
  return ''
}
function isPendingWithdrawal(tx: AnyRecord): boolean {
  return String(tx?.status || '') === 'pending' && String(tx?.type || '') === 'withdrawal'
}
function isMinus(tx: AnyRecord): boolean {
  return String(tx?.type || '') === 'purchase' || String(tx?.type || '') === 'withdrawal' || Number(tx?.amount) < 0
}
function amountLabel(tx: AnyRecord): string {
  const n = Number(tx?.amount ?? 0)
  if (String(tx?.type || '') === 'purchase' || String(tx?.type || '') === 'withdrawal') return `−${formatMoney(Math.abs(n))}`
  return formatMoney(n)
}
function referenceLabel(tx: AnyRecord): string {
  const type = String(tx?.reference_type || '')
  const id = tx?.reference_id ?? tx?.referenceId
  if (!type && (id == null || id === '')) return '—'
  if (id == null || id === '') return type
  return `${type}:${id}`
}

/* ─── transactions list ─── */
const rows = ref<AnyRecord[]>([])
const total = ref(0)
const loading = ref(true)
const pendingCount = ref(0)

function params(): Record<string, string | number | undefined> {
  if (pendingTab.value) {
    return { q: q.value || undefined, type: 'withdrawal', status: 'pending', page: page.value, size: size.value }
  }
  return {
    q: q.value || undefined,
    type: typeFilter.value ? String(typeFilter.value) : undefined,
    status: statusFilter.value ? String(statusFilter.value) : undefined,
    page: page.value,
    size: size.value
  }
}

async function load() {
  loading.value = true
  try {
    const data = await api.get<AnyRecord>(endpoints.adminWalletTransactions(params()))
    rows.value = Array.isArray(data?.items) ? data.items : []
    total.value = Number(data?.total ?? 0)
  } catch (e: any) {
    notify(e?.message || t('خطا در دریافت تراکنش‌ها'), 'error')
  } finally {
    loading.value = false
  }
}

async function loadPendingCount() {
  try {
    const data = await api.get<AnyRecord>(endpoints.adminWalletTransactions({ type: 'withdrawal', status: 'pending', page: 0, size: 1 }))
    pendingCount.value = Number(data?.total ?? 0)
  } catch { /* strip keeps the last known count */ }
}

function reloadAll() {
  void load()
  void loadPendingCount()
}

let searchTimer: ReturnType<typeof setTimeout> | null = null
watch(q, () => {
  if (searchTimer) clearTimeout(searchTimer)
  searchTimer = setTimeout(() => { page.value = 0; void load() }, 300)
})
watch([typeFilter, statusFilter], () => { page.value = 0; void load() })
watch(pendingTab, () => { page.value = 0; void load() })

/* ─── manual adjust ─── */
const adjustOpen = ref(false)
const pickedUsers = ref<PickedUser[]>([])
const adjustAmount = ref<number | ''>('')
const adjustNote = ref('')

const adjustPreview = computed(() => {
  const user = pickedUsers.value[0]
  if (!user) return ''
  const amount = Number(adjustAmount.value)
  if (!Number.isFinite(amount) || amount === 0) return ''
  if (amount > 0) return `${t('افزودن')} ${formatMoney(amount)} ${t('به کیف پول')} ${user.username}`
  return `${t('کسر')} ${formatMoney(Math.abs(amount))} ${t('از کیف پول')} ${user.username}`
})

function openAdjust() {
  pickedUsers.value = []
  adjustAmount.value = ''
  adjustNote.value = ''
  adjustOpen.value = true
}

const { loading: adjusting, run: runAdjust } = useAction(async () => {
  const user = pickedUsers.value[0]
  await api.post(endpoints.adminWalletAdjust, {
    user_id: user?.database_id,
    amount: Number(adjustAmount.value),
    note: adjustNote.value.trim() || null
  })
  adjustOpen.value = false
  notify(t('تراکنش دستی با موفقیت ثبت شد.'))
  await Promise.all([load(), loadPendingCount()])
})

function submitAdjust() {
  const user = pickedUsers.value[0]
  if (!user) {
    notify(t('یک کاربر انتخاب کنید.'), 'error')
    return
  }
  if (!user.database_id) {
    notify(t('شناسه پایگاه داده این کاربر در دسترس نیست.'), 'error')
    return
  }
  const amount = Number(adjustAmount.value)
  if (!Number.isFinite(amount) || amount === 0) {
    notify(t('مبلغ باید عددی غیرصفر باشد.'), 'error')
    return
  }
  void runAdjust().catch((e: any) => notify(e?.message || t('خطا در ثبت تراکنش'), 'error'))
}

/* ─── pending withdrawal handling ─── */
const { loading: completing, run: runComplete } = useAction(async (tx: AnyRecord) => {
  await api.post(endpoints.adminWalletWithdrawalComplete(String(tx.id)))
  notify(t('برداشت تکمیل شد.'))
  await Promise.all([load(), loadPendingCount()])
})
const { loading: rejecting, run: runReject } = useAction(async (tx: AnyRecord) => {
  await api.post(endpoints.adminWalletWithdrawalReject(String(tx.id)))
  notify(t('درخواست برداشت رد شد و مبلغ به کیف پول کاربر بازگشت.'))
  await Promise.all([load(), loadPendingCount()])
})

async function completeWithdrawal(tx: AnyRecord) {
  const who = tx.user?.username ? `@${tx.user.username}` : t('کاربر')
  const ok = await askConfirm(
    `${t('آیا پرداخت این برداشت انجام شده است؟')} ${formatMoney(tx.amount)} — ${who}. ${t('وضعیت تراکنش به «تکمیل» تغییر می‌کند.')}`,
    t('تکمیل برداشت'),
    t('تکمیل شد')
  )
  if (!ok) return
  void runComplete(tx).catch((e: any) => notify(e?.message || t('خطا'), 'error'))
}

async function rejectWithdrawal(tx: AnyRecord) {
  const ok = await askConfirm(
    `${t('با رد این درخواست، مبلغ')} ${formatMoney(tx.amount)} ${t('به کیف پول کاربر برمی‌گردد و وضعیت تراکنش «لغو» می‌شود.')}`,
    t('رد درخواست برداشت'),
    t('رد و بازگشت وجه')
  )
  if (!ok) return
  void runReject(tx).catch((e: any) => notify(e?.message || t('خطا'), 'error'))
}

onMounted(reloadAll)
</script>

<style scoped>
/* ─── summary strip ─── */
.wallet-strip { display: flex; align-items: center; justify-content: space-between; gap: 20px; padding: clamp(20px, 3.5vw, 30px); flex-wrap: wrap; }
.wallet-strip-copy h1 { margin: 10px 0 12px; font-size: clamp(21px, 3vw, 28px); }
.wallet-strip-copy p { margin: 0; max-width: 560px; color: #8fa0b3; font-size: 11px; line-height: 2; }
.wallet-strip-actions { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }

.pending-toggle { display: inline-flex; align-items: center; gap: 7px; padding: 9px 14px; border: 1px solid rgba(231, 189, 122, .35); border-radius: 11px; background: rgba(231, 189, 122, .07); color: #e7bd7a; font-size: 10.5px; font-weight: 800; font-family: inherit; cursor: pointer; transition: border-color .16s, background .16s; }
.pending-toggle:hover { border-color: rgba(231, 189, 122, .6); }
.pending-toggle.on { background: rgba(231, 189, 122, .16); border-color: rgba(231, 189, 122, .7); }

.toolbar-spacer { flex: 1; }

/* ─── table cells ─── */
.user-cell { display: flex; align-items: center; gap: 10px; min-width: 150px; }
.user-avatar { display: grid; place-items: center; width: 34px; height: 34px; flex: none; border-radius: 11px; border: 1px solid rgba(177, 199, 220, .16); background: rgba(200, 241, 105, .1); color: #c8f169; font-size: 13px; font-weight: 900; object-fit: cover; }
.user-meta { display: grid; gap: 1px; min-width: 0; }
.user-meta b { font-size: 11.5px; }
.user-meta small { color: #7f8fa1; font-size: 9px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.amount-cell { font-size: 11.5px; color: #7ed4b0; font-variant-numeric: tabular-nums; white-space: nowrap; }
.amount-cell.minus { color: #ed929d; }

.desc-cell { display: inline-block; max-width: 220px; color: #aebccd; font-size: 10.5px; line-height: 1.8; white-space: normal; overflow: hidden; text-overflow: ellipsis; }

.mono { font-family: ui-monospace, monospace; letter-spacing: .4px; font-size: 10.5px; color: #8fa0b3; }

.date-cell { display: grid; gap: 2px; white-space: nowrap; }
.date-cell small { color: #7f8fa1; font-size: 9px; }

.muted-dash { color: #52607a; }
.row-actions-cell { display: flex; align-items: center; gap: 5px; justify-content: flex-end; }
.row-reject { color: #f4b3bb; }
.row-reject:hover { color: #ed929d; }

.wallet-skeletons { display: grid; gap: 9px; }
.wallet-skeleton-row { height: 64px; }

/* ─── adjust modal ─── */
.adjust-form { display: grid; gap: 15px; }
.adjust-preview { display: flex; align-items: center; gap: 8px; margin: 0; padding: 11px 13px; border: 1px solid rgba(126, 212, 176, .25); border-radius: 11px; background: rgba(126, 212, 176, .07); color: #7ed4b0; font-size: 11px; font-weight: 700; line-height: 1.9; }
.adjust-preview.debit { border-color: rgba(237, 146, 157, .25); background: rgba(237, 146, 157, .07); color: #ed929d; }

.required { color: #ed929d; }

/* mobile: the global .responsive-cards rules turn rows into cards; neutralise
   the shared table min-width so cards never overflow the panel. */
@media (max-width: 780px) {
  .wallet-table-panel .table-wrap { overflow-x: visible; }
  .wallet-table-panel .table-wrap table { min-width: 0; }
  .row-actions-cell { justify-content: flex-start; flex-wrap: wrap; }
  .desc-cell { max-width: 160px; }
}
</style>
