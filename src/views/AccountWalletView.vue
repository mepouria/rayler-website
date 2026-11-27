<template>
  <div class="account-wallet">
    <!-- Balance hero -->
    <div class="content-panel aw-hero">
      <div class="aw-hero-copy">
        <span class="eyebrow">RAYLER WALLET</span>
        <h1>{{ $t('کیف پول') }}</h1>
        <div class="aw-balance">
          <small>{{ $t('موجودی قابل استفاده') }}</small>
          <b>{{ formatMoney(balance) }}</b>
          <span>{{ $t('ریال') }}</span>
        </div>
        <p class="aw-hint">
          {{ $t('با کیف پول می‌توانی سفارش‌ها را بدون درگاه پرداخت کنی؛ برداشت‌ها به‌صورت خودکار به‌صورت تیکت مالی ثبت می‌شوند.') }}
        </p>
      </div>
      <div class="aw-hero-art" aria-hidden="true"><WalletIcon :size="120" /></div>
    </div>

    <div class="aw-grid">
      <!-- Charge -->
      <section class="content-panel aw-panel">
        <header><b>{{ $t('شارژ کیف پول') }}</b><span>{{ $t('پرداخت امن از طریق درگاه') }}</span></header>
        <div class="aw-amounts">
          <button
            v-for="preset in presets"
            :key="preset"
            type="button"
            class="aw-amount"
            :class="{ active: chargeAmount === preset }"
            @click="chargeAmount = preset"
          >{{ formatMoney(preset) }}</button>
        </div>
        <div class="app-input-wrap">
          <WalletIcon :size="15" />
          <input v-model.number="chargeAmount" type="number" min="0" step="10000" :placeholder="$t('مبلغ دلخواه (ریال)')">
          <small>{{ $t('ریال') }}</small>
        </div>
        <button type="button" class="btn btn-primary btn-block" :disabled="charging || !chargeAmount" @click="charge">
          <InlineLoader v-if="charging" :px="13" />
          {{ $t('پرداخت و شارژ') }}
        </button>
      </section>

      <!-- Withdraw -->
      <section class="content-panel aw-panel">
        <header><b>{{ $t('درخواست برداشت') }}</b><span>{{ $t('ثبت تیکت مالی خودکار') }}</span></header>
        <div class="app-input-wrap">
          <ArrowDownToLine :size="15" />
          <input v-model.number="withdrawAmount" type="number" min="0" step="10000" :placeholder="$t('مبلغ برداشت (ریال)')">
          <small>{{ $t('ریال') }}</small>
        </div>
        <textarea v-model="withdrawNote" class="form-control" rows="2" :placeholder="$t('توضیح (شماره شبا / کارت)')" />
        <button type="button" class="btn btn-quiet btn-block" :disabled="withdrawing || !withdrawAmount" @click="withdraw">
          <InlineLoader v-if="withdrawing" :px="13" />
          {{ $t('ثبت درخواست برداشت') }}
        </button>
        <small class="aw-note">{{ $t('حداقل برداشت') }}: {{ formatMoney(minWithdraw) }} {{ $t('ریال') }}</small>
      </section>
    </div>

    <!-- Ledger -->
    <section class="content-panel aw-ledger">
      <header class="aw-ledger-head">
        <b>{{ $t('تراکنش‌ها') }}</b>
        <span>{{ $t('آخرین') }} {{ faDigits(transactions.length) }} {{ $t('تراکنش') }}</span>
      </header>
      <div v-if="loading" class="rl-skeleton aw-ledger-skeleton" />
      <p v-else-if="!transactions.length" class="aw-ledger-empty">{{ $t('هنوز تراکنشی ثبت نشده است.') }}</p>
      <ul v-else class="aw-ledger-list">
        <li v-for="tx in transactions" :key="tx.id" class="aw-tx">
          <span class="aw-tx-icon" :class="tx.type">
            <ArrowDownToLine v-if="tx.type === 'withdrawal'" :size="15" />
            <ArrowUpToLine v-else-if="tx.type === 'purchase'" :size="15" />
            <Plus v-else :size="15" />
          </span>
          <div class="aw-tx-body">
            <b>{{ typeLabel(tx.type) }}</b>
            <small v-if="tx.description">{{ tx.description }}</small>
            <small>{{ relative(tx.created_at) }}<template v-if="tx.status === 'pending'"> · {{ $t('در انتظار بررسی') }}</template></small>
          </div>
          <b class="aw-tx-amount" :class="{ minus: tx.type === 'withdrawal' || tx.type === 'purchase' }">
            {{ tx.type === 'withdrawal' || tx.type === 'purchase' ? '−' : '+' }}{{ formatMoney(tx.amount) }}
          </b>
        </li>
      </ul>
    </section>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { ArrowDownToLine, ArrowUpToLine, Plus, Wallet as WalletIcon } from 'lucide-vue-next'
import { api, endpoints, formatMoney, notify } from '../api/client'
import { t } from '../i18n'
import { useAction } from '../composables/useAction'
import InlineLoader from '../components/ui/InlineLoader.vue'
import { useAuthStore } from '../stores/auth'

interface WalletTx {
  id: string
  type: string
  status: string
  amount: number
  description?: string | null
  created_at?: string | null
}

const auth = useAuthStore()
const balance = ref(0)
const minWithdraw = ref(100000)
const transactions = ref<WalletTx[]>([])
const loading = ref(false)
const presets = [200000, 500000, 1000000, 2000000, 5000000]

const chargeAmount = ref<number>(500000)
const withdrawAmount = ref<number>(0)
const withdrawNote = ref('')

const faDigits = (value: number | string): string =>
  String(value).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])

async function loadWallet() {
  loading.value = true
  try {
    const data = await api.get<any>(endpoints.wallet)
    balance.value = Number(data?.balance ?? 0)
    minWithdraw.value = Number(data?.min_withdraw ?? 100000)
    transactions.value = Array.isArray(data?.transactions) ? data.transactions : []
  } catch { /* hero shows zeros */ } finally {
    loading.value = false
  }
}

const chargeAction = useAction(async () => {
  const data = await api.post<any>(endpoints.walletCharge, { amount: chargeAmount.value })
  const url = String(data?.payment_url || '')
  if (url) window.location.href = url
})

const withdrawAction = useAction(async () => {
  await api.post<any>(endpoints.walletWithdraw, {
    amount: withdrawAmount.value,
    note: withdrawNote.value,
  })
  notify(t('درخواست برداشت ثبت شد و پس از بررسی انجام می‌شود.'), 'success')
  withdrawAmount.value = 0
  withdrawNote.value = ''
  await loadWallet()
})

const charging = chargeAction.loading
const withdrawing = withdrawAction.loading

function charge() {
  void chargeAction.run().catch((error: any) => notify(error?.message || t('خطا در شارژ کیف پول'), 'error'))
}
function withdraw() {
  void withdrawAction.run().catch((error: any) => notify(error?.message || t('خطا در ثبت درخواست'), 'error'))
}

function typeLabel(type: string): string {
  switch (type) {
    case 'charge': return t('شارژ کیف پول')
    case 'purchase': return t('پرداخت سفارش')
    case 'withdrawal': return t('برداشت')
    case 'refund': return t('بازگشت وجه')
    case 'admin_adjust': return t('تعدیل توسط پشتیبانی')
    default: return t('تراکنش')
  }
}

function relative(iso?: string | null): string {
  if (!iso) return ''
  const date = new Date(iso)
  return new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

onMounted(async () => {
  await loadWallet()
  void auth.refreshUser()
})
</script>

<style scoped>
.account-wallet{display:grid;gap:18px}
.aw-hero{position:relative;overflow:hidden;display:flex;align-items:center;justify-content:space-between;gap:24px;padding:clamp(22px,4vw,36px)}
.aw-hero-copy{position:relative;z-index:2}
.aw-hero h1{margin:12px 0 16px;font-size:clamp(22px,3vw,30px)}
.aw-balance{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}
.aw-balance small{color:#8fa0b3;font-size:10px}
.aw-balance b{font-size:clamp(26px,4vw,40px);font-weight:950;color:#e9f7c8;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
.aw-balance span{color:#7f8fa1;font-size:11px}
.aw-hint{max-width:520px;margin:14px 0 0;color:#8fa0b3;font-size:11px;line-height:2}
.aw-hero-art{position:absolute;inset-inline-end:-20px;bottom:-30px;color:rgba(200,241,105,.05);pointer-events:none}
.aw-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(290px,1fr));gap:14px}
.aw-panel{display:grid;gap:11px;padding:20px}
.aw-panel header{display:grid;gap:3px}
.aw-panel header b{font-size:13.5px}
.aw-panel header span{color:#7f8fa1;font-size:10px}
.aw-amounts{display:flex;flex-wrap:wrap;gap:7px}
.aw-amount{padding:8px 13px;border:1px solid rgba(177,199,220,.16);border-radius:10px;background:rgba(13,20,29,.7);color:#c6d2de;font-size:10.5px;font-weight:800;font-family:inherit;cursor:pointer;transition:border-color .16s,background .16s}
.aw-amount:hover{border-color:rgba(200,241,105,.4)}
.aw-amount.active{border-color:rgba(200,241,105,.65);background:rgba(200,241,105,.12);color:#dff6a8}
.aw-note{color:#63728a;font-size:9px}
.aw-ledger{padding:20px;display:grid;gap:13px}
.aw-ledger-head{display:flex;align-items:center;justify-content:space-between}
.aw-ledger-head b{font-size:13.5px}
.aw-ledger-head span{color:#7f8fa1;font-size:10px}
.aw-ledger-skeleton{height:220px}
.aw-ledger-empty{margin:0;color:#7f8fa1;font-size:11px;text-align:center;padding:20px}
.aw-ledger-list{list-style:none;margin:0;padding:0;display:grid;gap:8px}
.aw-tx{display:flex;align-items:center;gap:12px;padding:12px 13px;border:1px solid rgba(177,199,220,.1);border-radius:13px;background:rgba(13,20,29,.55)}
.aw-tx-icon{display:grid;place-items:center;width:34px;height:34px;flex:none;border-radius:11px;background:rgba(126,212,176,.12);color:#7ed4b0}
.aw-tx-icon.withdrawal{background:rgba(231,189,122,.12);color:#e7bd7a}
.aw-tx-icon.purchase{background:rgba(237,146,157,.12);color:#ed929d}
.aw-tx-body{flex:1;min-width:0;display:grid;gap:2px}
.aw-tx-body b{font-size:11.5px}
.aw-tx-body small{color:#7f8fa1;font-size:9px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.aw-tx-amount{font-size:12px;color:#7ed4b0;font-variant-numeric:tabular-nums;white-space:nowrap}
.aw-tx-amount.minus{color:#ed929d}
</style>
