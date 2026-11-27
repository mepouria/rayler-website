<template>
  <div class="account-view cart-view">
    <div class="page-heading-row">
      <div>
        <span class="eyebrow">RAYLER CHECKOUT</span>
        <h1>{{ $t('سبد خرید') }}</h1>
        <p>{{ $t('پلن‌های انتخاب‌شده را بررسی کن، کد تخفیف اعمال کن و پرداخت را ادامه بده.') }}</p>
      </div>
    </div>

    <div v-if="loading" class="content-panel skeleton-panel" />

    <!-- empty -->
    <div v-else-if="!lineCount" class="content-panel cart-empty">
      <div class="empty-icon"><ShoppingBag :size="30" /></div>
      <h2>{{ $t('سبد خریدت خالی است') }}</h2>
      <p>{{ $t('از فروشگاه محصول و پلن موردنظرت را به سبد اضافه کن.') }}</p>
      <RouterLink to="/products" class="btn btn-primary">{{ $t('رفتن به فروشگاه') }} <ArrowLeft :size="16" /></RouterLink>
    </div>

    <div v-else class="cart-layout">
      <!-- ============ LINES ============ -->
      <section class="cart-lines content-panel">
        <div class="cart-panel-head">
          <b>{{ $t('اقلام سفارش') }}</b>
          <span>{{ $t('{count} مورد', { count: lineCount }) }}</span>
        </div>

        <div v-if="!auth.isAuthenticated" class="cart-guest-note">
          <UserRound :size="16"/>
          <span>{{ $t('برای نهایی کردن خرید ابتدا حساب بسازید') }} — {{ $t('سبد شما پس از ورود به حساب‌تان منتقل می‌شود.') }}</span>
        </div>

        <div v-if="cart.currencyMismatch" class="cart-unavailable-note"><ShieldAlert :size="16"/> {{ $t('سبد خرید شامل چند واحد پول متفاوت است. اقلام را به یک واحد پول محدود کنید.') }}</div>
        <div v-else-if="isAuthed && cart.items.some((item: any) => item.available === false)" class="cart-unavailable-note"><ShieldAlert :size="16"/> {{ $t('یک یا چند قلم دیگر قابل خرید نیستند. پیش از پرداخت آن‌ها را از سبد حذف کنید.') }}</div>

        <!-- guest lines -->
        <template v-if="!auth.isAuthenticated">
          <article v-for="item in guestCart.items" :key="item.planId" class="cart-line">
            <img v-if="item.productIcon" :src="item.productIcon" alt="" class="cart-line-icon" />
            <div v-else class="cart-line-icon cart-line-fallback"><Package :size="22" /></div>
            <div class="cart-line-main">
              <b>{{ item.productName }}</b>
              <span>{{ item.planName }}</span>
              <small>{{ item.durationSeconds ? duration(item.durationSeconds) : $t('دسترسی دائمی') }}</small>
            </div>
            <div class="cart-line-quantity">
              <button :disabled="item.quantity <= 1" @click="guestSetQuantity(item, item.quantity - 1)" :aria-label="$t('کم کردن تعداد')"><Minus :size="14"/></button>
              <span>{{ item.quantity }}</span>
              <button @click="guestSetQuantity(item, item.quantity + 1)" :aria-label="$t('زیاد کردن تعداد')"><Plus :size="14"/></button>
            </div>
            <div class="cart-line-price"><b>{{ formatMoney(item.price * item.quantity, item.currency) }}</b><small>{{ formatMoney(item.price, item.currency) }} × {{ item.quantity }}</small></div>
            <button class="icon-button cart-remove" :aria-label="$t('حذف از سبد')" @click="guestRemove(item)"><Trash2 :size="17"/></button>
          </article>
        </template>

        <!-- member lines (server cart) -->
        <template v-else>
          <article v-for="item in cart.items" :key="item.id" class="cart-line">
            <img v-if="item.productIcon" :src="item.productIcon" alt="" class="cart-line-icon" />
            <div v-else class="cart-line-icon cart-line-fallback"><Package :size="22" /></div>
            <div class="cart-line-main">
              <b>{{ item.productName || $t('محصول ناموجود') }}</b>
              <span>{{ item.planName || $t('پلن ناموجود') }}</span>
              <small>{{ item.durationSeconds ? duration(item.durationSeconds) : $t('دسترسی دائمی') }}</small>
              <small v-if="item.available === false" class="cart-unavailable-label">{{ $t('ناموجود یا غیرفعال') }}</small>
            </div>
            <div class="cart-line-quantity">
              <button :disabled="item.quantity <= 1" @click="setQuantity(item, item.quantity - 1)" :aria-label="$t('کم کردن تعداد')"><Minus :size="14"/></button>
              <span>{{ item.quantity }}</span>
              <button :disabled="item.quantity >= (Number(item.maxCartQuantity) > 0 ? Number(item.maxCartQuantity) : 5)" @click="setQuantity(item, item.quantity + 1)" :aria-label="$t('زیاد کردن تعداد')"><Plus :size="14"/></button>
            </div>
            <div class="cart-line-price"><b>{{ formatMoney(item.lineTotal, item.currency) }}</b><small>{{ formatMoney(item.price, item.currency) }} × {{ item.quantity }}</small></div>
            <button class="icon-button cart-remove" :aria-label="$t('حذف از سبد')" @click="remove(item)"><Trash2 :size="17"/></button>
          </article>
        </template>

        <!-- continue shopping lives right under the list, not floating in the header -->
        <RouterLink to="/products" class="cart-continue-link"><ArrowRight :size="14"/> {{ $t('ادامه خرید') }}</RouterLink>
      </section>

      <!-- ============ SUMMARY ============ -->
      <aside class="cart-summary content-panel">
        <span class="eyebrow">{{ $t('ORDER SUMMARY') }}</span>
        <h2>{{ $t('خلاصه سفارش') }}</h2>
        <div class="summary-row"><span>{{ $t('جمع اقلام') }}</span><b>{{ lineCount }}</b></div>
        <div class="summary-row"><span>{{ $t('هزینه محصولات') }}</span><b>{{ formatMoney(displayTotal, currency) }}</b></div>

        <div v-if="appliedDiscount" class="summary-row summary-discount">
          <span class="chip chip-green">
            <TicketPercent :size="11"/> {{ $t('کد تخفیف {code}', { code: appliedDiscount.code }) }}
            <button type="button" class="discount-remove" :title="$t('حذف کد تخفیف')" @click="clearDiscount"><X :size="12"/></button>
          </span>
          <b>−{{ formatMoney(appliedDiscount.discountAmount, currency) }}</b>
        </div>
        <div class="summary-row summary-total"><span>{{ $t('مبلغ نهایی') }}</span><strong>{{ formatMoney(finalTotal, currency) }}</strong></div>

        <!-- exactly ONE discount code per order: the input locks once a code is applied -->
        <template v-if="!appliedDiscount">
          <form v-if="isAuthed" class="discount-row" @submit.prevent="applyDiscount">
            <input v-model.trim="discountInput" class="form-control" :disabled="checking || validating" :placeholder="$t('کد تخفیف')" />
            <button class="btn btn-outline" type="submit" :disabled="!discountInput || validating || checking">{{ validating ? $t('در حال بررسی...') : $t('اعمال') }}</button>
          </form>
          <p v-else class="cart-discount-guest-hint"><TicketPercent :size="13"/> {{ $t('برای اعمال کد تخفیف وارد حساب شوید') }}</p>
        </template>
        <p v-else class="discount-locked-hint"><LockKeyhole :size="13"/> {{ $t('کد تخفیف دیگری قابل اعمال نیست') }} · {{ $t('یک کد تخفیف در هر سفارش') }}</p>

        <label v-if="isAuthed && walletCovers" class="cart-wallet-option">
          <AppSwitch v-model="useWallet" />
          <span class="cart-wallet-copy">
            <b>{{ $t('پرداخت با کیف پول') }}</b>
            <small>{{ $t('موجودی') }}: {{ formatMoney(walletBalance, currency) }}</small>
          </span>
          <Wallet :size="17"/>
        </label>
        <p v-else-if="isAuthed && walletBalance > 0" class="cart-wallet-hint">
          <Wallet :size="13"/> {{ $t('موجودی کیف پول') }} {{ formatMoney(walletBalance, currency) }} {{ $t('برای این سفارش کافی نیست.') }}
        </p>

        <p class="cart-terms">{{ $t('با ادامه پرداخت،') }} <RouterLink to="/terms" target="_blank">{{ $t('قوانین و شرایط استفاده') }}</RouterLink> {{ $t('را می‌پذیرید.') }}</p>

        <button class="btn btn-primary btn-block checkout-button" :disabled="checking || validating || (isAuthed && cart.allAvailable === false)" @click="checkout">
          {{ checking ? $t('در حال انتقال به درگاه...') : useWallet ? $t('پرداخت از کیف پول') : isAuthed ? $t('ادامه به پرداخت') : $t('نهایی کردن خرید و ساخت حساب') }}
          <ArrowLeft :size="17"/>
        </button>

        <p class="cart-secure-note"><ShieldCheck :size="15"/> {{ $t('مبلغ نهایی سمت سرور محاسبه می‌شود و قیمت مرورگر ملاک پرداخت نیست.') }}</p>
        <button class="cart-clear" @click="clear">{{ $t('خالی کردن سبد خرید') }}</button>
      </aside>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { Wallet, ArrowLeft, ArrowRight, LockKeyhole, Minus, Package, Plus, ShieldAlert, ShieldCheck, ShoppingBag, TicketPercent, Trash2, UserRound, X } from 'lucide-vue-next'
import { api, askConfirm, endpoints, formatMoney, notify } from '../api/client'
import { t } from '../i18n'
import { useAuthStore } from '../stores/auth'
import { useCartStore } from '../stores/cart'

const auth = useAuthStore()
const guestCart = useCartStore()
const router = useRouter()

const cart = ref<any>({ items: [], count: 0, total: 0, currency: 'IRR' })
const loading = ref(true)
const checking = ref(false)
const validating = ref(false)
const discountInput = ref('')
const appliedDiscount = ref<{ code: string; discountAmount: number; finalAmount: number | null } | null>(null)

const isAuthed = computed(() => auth.isAuthenticated)
const walletBalance = computed(() => Number(auth.user?.wallet_balance ?? auth.user?.walletBalance ?? 0))
const useWallet = ref(false)
const walletCovers = computed(() => isAuthed.value && walletBalance.value > 0 && walletBalance.value >= Number(finalTotal.value || 0))
const lineCount = computed(() => isAuthed.value ? (cart.value.items?.length || 0) : guestCart.items.length)
const displayTotal = computed(() => isAuthed.value ? Number(cart.value.total || 0) : guestCart.total)
const currency = computed(() => isAuthed.value ? (cart.value.currency || 'IRR') : 'IRR')

const CHECKOUT_ID_KEY = 'rayler.cart.checkout.idempotency'

function resetCheckoutKey() { sessionStorage.removeItem(CHECKOUT_ID_KEY) }
function getCheckoutKey() {
  let key = sessionStorage.getItem(CHECKOUT_ID_KEY)
  if (!key) {
    key = crypto.randomUUID().replaceAll('-', '')
    sessionStorage.setItem(CHECKOUT_ID_KEY, key)
  }
  return key
}

function invalidateDiscount() {
  appliedDiscount.value = null
  discountInput.value = ''
}

const finalTotal = computed(() => {
  const total = displayTotal.value
  if (!appliedDiscount.value) return total
  if (appliedDiscount.value.finalAmount != null) return appliedDiscount.value.finalAmount
  return Math.max(0, total - appliedDiscount.value.discountAmount)
})

function invalidateOnCartChange() {
  invalidateDiscount()
  resetCheckoutKey()
}

async function load() {
  loading.value = true
  try {
    if (isAuthed.value) {
      cart.value = await api.get('/v1/cart')
      invalidateDiscount()
    }
  } catch (e: any) {
    notify(e.message, 'error')
  } finally {
    loading.value = false
  }
}

async function applyDiscount() {
  const code = discountInput.value.trim()
  if (!code) return
  validating.value = true
  try {
    const res = await api.get<any>(endpoints.discountValidate(code, Number(cart.value.total || 0), cart.value.currency || 'IRR', (cart.value.items || []).map((item: any) => String(item.productId || item.product_id || '')).filter(Boolean)))
    appliedDiscount.value = {
      code: res?.code || code,
      discountAmount: Number(res?.discount_amount ?? res?.discountAmount ?? 0),
      finalAmount: res?.final_amount != null ? Number(res.final_amount) : (res?.finalAmount != null ? Number(res.finalAmount) : null)
    }
    notify(t('کد تخفیف اعمال شد.'))
  } catch (e: any) {
    appliedDiscount.value = null
    discountInput.value = ''
    notify(e.message, 'error')
  } finally {
    validating.value = false
  }
}

function clearDiscount() {
  appliedDiscount.value = null
  discountInput.value = ''
}

async function setQuantity(item: any, quantity: number) {
  invalidateOnCartChange()
  try {
    cart.value = await api.patch(`/v1/cart/items/${item.id}`, { quantity })
    window.dispatchEvent(new Event('rayler:cart-updated'))
  } catch (e: any) { notify(e.message, 'error') }
}

async function remove(item: any) {
  invalidateOnCartChange()
  try {
    cart.value = await api.delete(`/v1/cart/items/${item.id}`)
    window.dispatchEvent(new Event('rayler:cart-updated'))
  } catch (e: any) { notify(e.message, 'error') }
}

function guestSetQuantity(item: any, quantity: number) {
  guestCart.setQuantity(item.planId, quantity, 0)
  invalidateOnCartChange()
}

function guestRemove(item: any) {
  guestCart.removeItem(item.planId)
  invalidateOnCartChange()
}

async function clear() {
  if (!await askConfirm(t('تمام اقلام سبد خرید حذف شوند؟'))) return
  invalidateOnCartChange()
  try {
    if (isAuthed.value) {
      cart.value = await api.delete('/v1/cart')
    } else {
      guestCart.clear()
    }
    window.dispatchEvent(new Event('rayler:cart-updated'))
  } catch (e: any) { notify(e.message, 'error') }
}

/**
 * Guests are never blocked while browsing: checkout asks them to register
 * first, then returns them here with the cart already merged into the account.
 */
async function checkout() {
  if (!isAuthed.value) {
    await router.push({ name: 'login', query: { next: '/cart', register: '1' } })
    return
  }
  checking.value = true
  try {
    const key = getCheckoutKey()
    const payload: Record<string, unknown> = { idempotencyKey: key, idempotency_key: key }
    if (appliedDiscount.value) payload.discount_code = appliedDiscount.value.code
    if (useWallet.value && walletCovers.value) payload.use_wallet = true
    const r = await api.post<any>('/v1/cart/checkout', payload)
    if (!r?.payment_url && !r?.paymentUrl) throw new Error(t('آدرس درگاه پرداخت از سرور دریافت نشد.'))
    resetCheckoutKey()
    window.location.assign(r.payment_url || r.paymentUrl)
  } catch (e: any) {
    notify(e.message, 'error')
  } finally {
    checking.value = false
  }
}

function duration(seconds: number) {
  const days = Math.ceil(seconds / 86400)
  return days >= 365 ? `${Math.floor(days / 365)} ${t('سال')}` : days >= 30 ? `${Math.floor(days / 30)} ${t('ماه')}` : `${days} ${t('روز')}`
}

onMounted(load)
</script>

<style scoped>
.cart-wallet-option{display:flex;align-items:center;gap:11px;padding:12px 13px;margin:4px 0 10px;border:1px solid rgba(200,241,105,.3);border-radius:13px;background:rgba(200,241,105,.06);cursor:pointer}
.cart-wallet-option svg{color:#c8f169;margin-inline-start:auto}
.cart-wallet-copy{display:grid;gap:2px}
.cart-wallet-copy b{font-size:11.5px;color:#dff6a8}
.cart-wallet-copy small{color:#8fa0b3;font-size:9.5px}
.cart-wallet-hint{display:flex;align-items:center;gap:7px;margin:4px 0 10px;color:#8fa0b3;font-size:10px}
/* the old commerce.css made the summary sticky at top:95px which pushed it
   95px down for no reason; this view pins both columns to the top */
.cart-view{max-width:1120px;margin:0 auto}
.cart-layout{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(300px,.8fr);align-items:start;gap:16px}
.cart-summary{position:sticky;top:88px;padding:21px;margin-top:0}
.cart-lines{display:grid;gap:4px;padding:18px}
.cart-panel-head{display:flex;align-items:center;justify-content:space-between;padding:0 2px 12px;border-bottom:1px solid rgba(190,205,225,.12);margin-bottom:10px}
.cart-panel-head b{font-size:12.5px}
.cart-panel-head span{color:#7d8ea1;font-size:10px}
.cart-guest-note{display:flex;align-items:center;gap:10px;padding:12px 14px;margin-bottom:12px;border:1px solid rgba(200,241,105,.28);border-radius:12px;background:rgba(200,241,105,.06);color:#d8f5a4;font-size:10.5px;line-height:1.9}
.cart-guest-note svg{flex:none}
.cart-continue-link{display:inline-flex;align-items:center;gap:7px;margin-top:10px;color:#c8f169;font-size:11px;font-weight:800}
.cart-continue-link:hover{text-decoration:underline}
.discount-row{display:flex;gap:9px;margin-top:4px}
.discount-row .form-control{flex:1;min-width:0}
.discount-locked-hint{display:flex;align-items:center;gap:8px;margin:6px 0 0;padding:10px 12px;border:1px dashed rgba(200,241,105,.3);border-radius:10px;background:rgba(200,241,105,.05);color:#b9d98a;font-size:9.5px;font-weight:700}
.cart-discount-guest-hint{display:flex;align-items:center;gap:8px;margin:6px 0 0;color:#8b98a9;font-size:9.5px}
.summary-discount{align-items:center}
.summary-discount .chip{gap:7px}
.discount-remove{display:grid;place-items:center;width:17px;height:17px;border:0;border-radius:6px;background:rgba(237,146,157,.14);color:#f4b3bb;cursor:pointer}
.discount-remove:hover{background:rgba(237,146,157,.28)}
@media (max-width:980px){.cart-layout{grid-template-columns:1fr}.cart-summary{position:static}}
</style>
