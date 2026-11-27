<template>
  <main class="auth-screen" :class="`auth-${mode}`">
    <div class="auth-backdrop-grid" aria-hidden="true"></div>
    <header class="auth-topbar">
      <RouterLink to="/" class="rayler-brand" aria-label="Rayler home">
        <span class="rayler-symbol"><i></i><i></i><i></i></span>
        <span>rayler<span class="brand-period">.</span></span>
      </RouterLink>
      <div class="auth-top-actions">
        <span class="auth-top-caption">{{ $t('RAYLER ACCOUNT') }}</span>
        <RouterLink to="/" class="auth-home-link">{{ $t('بازگشت به فروشگاه') }} <ArrowUpLeft :size="15"/></RouterLink>
      </div>
    </header>

    <section class="auth-layout">
      <!-- Left-side branding panel (CSS-only product visuals) -->
      <div class="auth-intro">
        <div class="auth-intro-kicker"><span class="kicker-pulse"></span>{{ $t('یک حساب، تمام تجربه Rayler') }}</div>
        <h1>{{ $t(mode==='login'?'خوش برگشتی.':'شروع یک تجربه تازه.') }}<br><span>{{ $t(mode==='login'?'ادامه مسیر با توست.':'همه‌چیز از اینجا شروع می‌شود.') }}</span></h1>
        <p>{{ $t('حساب یکپارچه Rayler برای خرید نرم‌افزار، مدیریت لایسنس‌ها و دسترسی به فضای اختصاصی شما.') }}</p>
        <div class="auth-product-visual" aria-hidden="true">
          <div class="product-tile"><span class="product-glyph"><Gamepad2 :size="17"/></span><span class="product-bar w70"></span><span class="product-bar w45"></span><span class="product-tag">HWID</span></div>
          <div class="product-tile accent"><span class="product-glyph"><Cpu :size="17"/></span><span class="product-bar w60"></span><span class="product-bar w50"></span><span class="product-tag">SEATS</span></div>
          <div class="product-tile cyan"><span class="product-glyph"><ShieldCheck :size="17"/></span><span class="product-bar w65"></span><span class="product-bar w40"></span><span class="product-tag">2FA</span></div>
        </div>
        <div class="auth-benefits">
          <div class="auth-benefit"><span class="benefit-icon"><ShieldCheck :size="19"/></span><span><b>{{ $t('ورود امن و یکپارچه') }}</b><small>{{ $t('مدیریت نشست‌ها و دسترسی‌ها') }}</small></span></div>
          <div class="auth-benefit"><span class="benefit-icon"><KeyRound :size="19"/></span><span><b>{{ $t('کنترل کامل لایسنس') }}</b><small>{{ $t('دستگاه‌ها، اعضا و فعال‌سازی‌ها') }}</small></span></div>
          <div class="auth-benefit"><span class="benefit-icon"><Layers3 :size="19"/></span><span><b>{{ $t('فضای شخصی شما') }}</b><small>{{ $t('سفارش‌ها، پشتیبانی و پروفایل') }}</small></span></div>
        </div>
        <div class="auth-visual-stamp"><span class="stamp-ring">R</span><span><b>BUILT AROUND YOU</b><small>{{ $t('یک تجربه ساده‌تر برای کارهای جدی') }}</small></span></div>
      </div>

      <div class="auth-panel-wrap">
        <section class="auth-panel">
          <div class="auth-panel-head">
            <span class="auth-panel-overline">{{ $t(mode==='login'?'WELCOME BACK':mode==='register'?'CREATE YOUR ACCOUNT':'ACCOUNT RECOVERY') }}</span>
            <div class="auth-panel-mark"><Fingerprint :size="25"/></div>
            <h2>{{ $t(mode==='login'?'ورود به حساب':'') }}{{ $t(mode==='register'?'ساخت حساب کاربری':'') }}{{ $t(mode==='forgot'?'بازیابی رمز عبور':'') }}</h2>
            <p>{{ $t(mode==='login'?'برای ورود، اطلاعات حساب خود را وارد کنید.':mode==='register'?'اطلاعات اولیه را وارد کنید تا حساب شما ساخته شود.':'شماره تلفن حساب را برای بازیابی وارد کنید.') }}</p>
          </div>

          <!-- LOGIN -->
          <form v-if="mode==='login' && !twoFactorStep" class="auth-form" @submit.prevent="doLogin">
            <div class="segmented auth-identifier-kind" role="tablist">
              <button type="button" :class="{active: identifierKind==='phone'}" @click="identifierKind='phone'"><Phone :size="13"/> {{ $t('ورود با شماره تماس') }}</button>
              <button type="button" :class="{active: identifierKind==='username'}" @click="identifierKind='username'"><UserRound :size="13"/> {{ $t('ورود با نام کاربری') }}</button>
            </div>
            <label class="auth-field">
              <span>{{ $t(identifierKind==='phone'?'شماره تلفن':'نام کاربری') }}</span>
              <div class="auth-identifier">
                <component :is="identifierKind==='phone'?Phone:UserRound" :size="15"/>
                <input v-model.trim="identifier" autocapitalize="off" spellcheck="false" autocomplete="username"
                       :class="{invalid: !!errors.identifier}"
                       :placeholder="$t(identifierKind==='phone'?'09xxxxxxxxx':'rayler_user')"
                       @blur="validateIdentifier()"/>
              </div>
              <span v-if="errors.identifier" class="field-error">{{ errors.identifier }}</span>
            </label>
            <label class="auth-field"><span>{{ $t('رمز عبور') }}</span><div class="auth-password"><input v-model="password" :type="showPassword?'text':'password'" autocomplete="current-password" :class="{invalid: !!errors.loginPassword}" :placeholder="$t('رمز عبور خود را وارد کنید')" @blur="validateLoginPassword()"/><button type="button" @click="showPassword=!showPassword" :aria-label="$t(showPassword?'مخفی کردن رمز':'نمایش رمز')"><EyeOff v-if="showPassword"/><Eye v-else/></button></div><span v-if="errors.loginPassword" class="field-error">{{ errors.loginPassword }}</span></label>
            <div class="auth-form-meta"><RouterLink to="/forgot-password">{{ $t('رمز عبور را فراموش کرده‌اید؟') }}</RouterLink><span class="chip chip-amber"><ShieldAlert :size="11"/> {{ $t('ورود با ایمیل غیرفعال است') }}</span></div>
            <button class="auth-submit" type="submit" :disabled="busy"><span>{{ $t(busy?'در حال ورود...':'ورود به Rayler') }}</span><ArrowLeft :size="18"/></button>
            <p class="auth-form-switch">{{ $t('هنوز حساب کاربری ندارید؟') }} <RouterLink to="/register">{{ $t('ساخت حساب جدید') }}</RouterLink></p>
          </form>

          <!-- LOGIN: two-factor step -->
          <form v-else-if="mode==='login' && twoFactorStep" class="auth-form" @submit.prevent="verifyTwoFactor">
            <div class="auth-step-note"><ShieldCheck :size="18"/><span>{{ $t('کد تأیید به {target} ارسال شد.', {target: twoFactorTarget}) }}</span></div>
            <label class="auth-field"><span>{{ $t('کد دو مرحله‌ای') }}</span><input v-model.trim="twoFactorCode" inputmode="numeric" maxlength="5" autocomplete="one-time-code" :class="{invalid: !!errors.otp}" placeholder="•••••" @blur="validateOtp(twoFactorCode)"/><span v-if="errors.otp" class="field-error">{{ errors.otp }}</span></label>
            <button class="auth-submit" type="submit" :disabled="busy"><span>{{ $t(busy?'در حال بررسی...':'تأیید و ورود') }}</span><ArrowLeft :size="18"/></button>
            <button type="button" class="auth-secondary-action" @click="cancelTwoFactor">{{ $t('بازگشت به ورود') }}</button>
          </form>

          <!-- REGISTER -->
          <form v-else-if="mode==='register'" class="auth-form" @submit.prevent="registerStep">
            <template v-if="registerStepIndex===1">
              <label class="auth-field"><span>{{ $t('شماره تلفن') }}</span><input v-model.trim="phone" inputmode="tel" autocomplete="tel" :class="{invalid: !!errors.phone}" placeholder="09xxxxxxxxx" @blur="validatePhone()"/><span v-if="errors.phone" class="field-error">{{ errors.phone }}</span></label>
              <label class="auth-field"><span>{{ $t('نام کاربری') }}</span><input v-model.trim="username" maxlength="32" autocomplete="username" :class="{invalid: !!errors.username}" placeholder="rayler_user" @blur="validateUsername()"/><span v-if="errors.username" class="field-error">{{ errors.username }}</span></label>
              <label class="auth-field"><span>{{ $t('رمز عبور') }}</span><input v-model="password" type="password" autocomplete="new-password" :class="{invalid: !!errors.password}" :placeholder="$t('حداقل ۸ کاراکتر')" @blur="validatePassword()"/><span v-if="errors.password" class="field-error">{{ errors.password }}</span></label>
              <label class="auth-field"><span>{{ $t('کد دعوت (اختیاری)') }}</span><input v-model.trim="referralCode" maxlength="16" autocapitalize="characters" spellcheck="false" dir="ltr" placeholder="RLYXXXXXXXXX"/><small class="field-hint">{{ $t('با وارد کردن کد دعوت، پاداش پس از اولین خرید شما برای دعوت‌کننده فعال می‌شود.') }}</small></label>
              <button class="auth-submit" :disabled="busy"><span>{{ $t(busy?'در حال ارسال...':'دریافت کد تأیید') }}</span><ArrowLeft :size="18"/></button>
            </template>
            <template v-else>
              <div class="auth-step-note"><ShieldCheck :size="18"/><span>{{ $t('کد ۵ رقمی ارسال‌شده به {phone} را وارد کنید.', {phone}) }}</span></div>
              <label class="auth-field"><span>{{ $t('کد تأیید') }}</span><input v-model.trim="otp" inputmode="numeric" maxlength="5" autocomplete="one-time-code" :class="{invalid: !!errors.otp}" placeholder="•••••" @blur="validateOtp(otp)"/><span v-if="errors.otp" class="field-error">{{ errors.otp }}</span></label>
              <button class="auth-submit" :disabled="busy"><span>{{ $t(busy?'در حال بررسی...':'تأیید و ساخت حساب') }}</span><ArrowLeft :size="18"/></button>
              <button type="button" class="auth-secondary-action" @click="registerStepIndex=1">{{ $t('تغییر اطلاعات') }}</button>
            </template>
            <p class="auth-form-switch">{{ $t('قبلاً حساب ساخته‌اید؟') }} <RouterLink to="/login">{{ $t('ورود به حساب') }}</RouterLink></p>
          </form>

          <!-- FORGOT -->
          <form v-else class="auth-form" @submit.prevent="forgotStep">
            <template v-if="forgotStepIndex===1">
              <label class="auth-field"><span>{{ $t('شماره تلفن') }}</span><input v-model.trim="phone" inputmode="tel" autocomplete="tel" :class="{invalid: !!errors.phone}" placeholder="09xxxxxxxxx" @blur="validatePhone()"/><span v-if="errors.phone" class="field-error">{{ errors.phone }}</span></label>
              <button class="auth-submit" :disabled="busy"><span>{{ $t(busy?'در حال ارسال...':'ارسال کد بازیابی') }}</span><ArrowLeft :size="18"/></button>
            </template>
            <template v-else-if="forgotStepIndex===2">
              <div class="auth-step-note"><ShieldCheck :size="18"/><span>{{ $t('کد بازیابی به شماره {phone} پیامک شد.', {phone}) }}</span></div>
              <label class="auth-field"><span>{{ $t('کد تأیید') }}</span><input v-model.trim="otp" inputmode="numeric" maxlength="5" :class="{invalid: !!errors.otp}" placeholder="•••••" @blur="validateOtp(otp)"/><span v-if="errors.otp" class="field-error">{{ errors.otp }}</span></label>
              <button class="auth-submit" :disabled="busy"><span>{{ $t('تأیید کد') }}</span><ArrowLeft :size="18"/></button>
            </template>
            <template v-else>
              <label class="auth-field"><span>{{ $t('رمز عبور جدید') }}</span><input v-model="password" type="password" autocomplete="new-password" :class="{invalid: !!errors.password}" @blur="validatePassword()"/><span v-if="errors.password" class="field-error">{{ errors.password }}</span></label>
              <button class="auth-submit" :disabled="busy"><span>{{ $t(busy?'در حال ذخیره...':'ثبت رمز جدید') }}</span><ArrowLeft :size="18"/></button>
            </template>
            <p class="auth-form-switch"><RouterLink to="/login">{{ $t('بازگشت به ورود') }}</RouterLink></p>
          </form>
          <div class="auth-panel-foot"><span>RAYLER ID</span><span>{{ $t('حساب امن، تجربه یکپارچه') }}</span></div>
        </section>
        <div class="auth-legal">{{ $t('با ادامه، شرایط استفاده و سیاست حفظ حریم خصوصی Rayler را می‌پذیرید.') }}</div>
      </div>
    </section>
    <footer class="auth-footer"><span>© {{ new Date().getFullYear() }} Rayler</span><span>{{ $t('ساخته‌شده برای تجربه‌ای بهتر') }}</span></footer>
  </main>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { ArrowLeft, ArrowUpLeft, Cpu, Eye, EyeOff, Fingerprint, Gamepad2, KeyRound, Layers3, Phone, ShieldAlert, ShieldCheck, UserRound } from 'lucide-vue-next'
import { api, notify } from '../api/client'
import { t } from '../i18n'
import { useAuthStore } from '../stores/auth'

const props = defineProps<{ mode?: 'login' | 'register' | 'forgot' }>()
const mode = computed<'login' | 'register' | 'forgot'>(() => {
  if (props.mode) return props.mode
  return route.query.register === '1' ? 'register' : 'login'
})

const router = useRouter()
const route = useRoute()
const auth = useAuthStore()

const identifier = ref('')
const identifierKind = ref<'phone' | 'username'>('phone')
const phone = ref('')
const username = ref('')
const referralCode = ref(typeof route.query.ref === 'string' ? route.query.ref.toUpperCase() : '')
const password = ref('')
const otp = ref('')
const verificationToken = ref('')
const busy = ref(false)
const showPassword = ref(false)
const registerStepIndex = ref(1)
const forgotStepIndex = ref(1)
const twoFactorStep = ref(false)
const twoFactorCode = ref('')
const challengeToken = ref('')
const twoFactorChannel = ref('phone')

// ------------------------------------------------------------------
// Manual (non-native) form validation.
// Every rule runs on submit and on blur; errors render inline under
// each field instead of triggering browser validation popups.
const errors = reactive<Record<string, string>>({})
const PHONE_PATTERN = /^09\d{9}$/
const OTP_PATTERN = /^\d{5}$/

function clearError(field: string) { delete errors[field] }

function validateIdentifier(): boolean {
  if (!identifier.value.trim()) { errors.identifier = t('این فیلد الزامی است.'); return false }
  clearError('identifier'); return true
}

function validateLoginPassword(): boolean {
  if (!password.value) { errors.loginPassword = t('رمز عبور را وارد کنید.'); return false }
  clearError('loginPassword'); return true
}

function validatePhone(): boolean {
  if (!phone.value.trim()) { errors.phone = t('شماره تلفن الزامی است.'); return false }
  if (!PHONE_PATTERN.test(phone.value.trim())) { errors.phone = t('شماره تلفن باید ۱۱ رقم و با 09 شروع شود.'); return false }
  clearError('phone'); return true
}

function validateUsername(): boolean {
  const value = username.value.trim()
  if (!value) { errors.username = t('نام کاربری الزامی است.'); return false }
  if (value.length < 3) { errors.username = t('نام کاربری باید حداقل ۳ کاراکتر باشد.'); return false }
  clearError('username'); return true
}

function validatePassword(): boolean {
  if (!password.value) { errors.password = t('رمز عبور الزامی است.'); return false }
  if (password.value.length < 8) { errors.password = t('رمز عبور باید حداقل ۸ کاراکتر باشد.'); return false }
  clearError('password'); return true
}

function validateOtp(value: string): boolean {
  if (!value.trim()) { errors.otp = t('کد تأیید را وارد کنید.'); return false }
  if (!OTP_PATTERN.test(value.trim())) { errors.otp = t('کد تأیید باید ۵ رقم باشد.'); return false }
  clearError('otp'); return true
}

watch([identifierKind, registerStepIndex, forgotStepIndex, twoFactorStep], () => {
  Object.keys(errors).forEach((key) => clearError(key))
})

const twoFactorTarget = computed(() => (twoFactorChannel.value === 'email' ? t('ایمیل') : t('شماره شما')))

function safeNext(): string {
  return typeof route.query.next === 'string' && route.query.next.startsWith('/') && !route.query.next.startsWith('//')
    ? route.query.next
    : (auth.isAdmin ? '/admin/overview' : '/account/overview')
}

async function finishLogin() {
  notify(t('با موفقیت وارد شدید.'))
  await router.replace(safeNext())
  if (router.currentRoute.value.name === 'login') await router.replace(auth.isAdmin ? '/admin/overview' : '/account/overview')
}

async function doLogin() {
  const identifierOk = validateIdentifier()
  const passwordOk = validateLoginPassword()
  if (!identifierOk || !passwordOk) return
  busy.value = true
  try {
    const result = await auth.login(identifier.value, password.value)
    if (result.twoFactor) {
      challengeToken.value = result.challengeToken
      twoFactorChannel.value = String(result.channel || 'phone')
      twoFactorCode.value = ''
      twoFactorStep.value = true
      notify(t('کد تأیید دو مرحله‌ای ارسال شد.'))
      return
    }
    await finishLogin()
  } catch (e: any) {
    notify(e.message, 'error')
  } finally {
    busy.value = false
  }
}

async function verifyTwoFactor() {
  if (!validateOtp(twoFactorCode.value)) return
  busy.value = true
  try {
    await auth.loginTwoFactor(challengeToken.value, twoFactorCode.value)
    await finishLogin()
  } catch (e: any) {
    notify(e.message, 'error')
  } finally {
    busy.value = false
  }
}

function cancelTwoFactor() {
  twoFactorStep.value = false
  twoFactorCode.value = ''
  challengeToken.value = ''
}

async function registerStep() {
  if (registerStepIndex.value === 1) {
    const phoneOk = validatePhone()
    const usernameOk = validateUsername()
    const passwordOk = validatePassword()
    if (!phoneOk || !usernameOk || !passwordOk) return
  } else if (!validateOtp(otp.value)) return
  busy.value = true
  try {
    if (registerStepIndex.value === 1) {
      const sent = await api.post<any>('/v1/auth/verification-codes', { phone: phone.value, purpose: 'register' })
      const debugOtp = sent?.debugOtp ?? sent?.debug_otp
      if (debugOtp) otp.value = String(debugOtp)
      registerStepIndex.value = 2
      notify(t('کد تأیید ارسال شد.'))
    } else {
      const verified = await api.post<any>('/v1/auth/verification-codes/verify', { phone: phone.value, purpose: 'register', code: otp.value })
      verificationToken.value = verified.verificationToken
      await auth.register({ registerToken: verificationToken.value, phone: phone.value, username: username.value, password: password.value, referralCode: referralCode.value || undefined })
      notify(t('حساب شما ایجاد شد.'))
      router.replace('/account/overview')
    }
  } catch (e: any) {
    notify(e.message, 'error')
  } finally {
    busy.value = false
  }
}

async function forgotStep() {
  if (forgotStepIndex.value === 1) {
    if (!validatePhone()) return
  } else if (forgotStepIndex.value === 2) {
    if (!validateOtp(otp.value)) return
  } else if (!validatePassword()) return
  busy.value = true
  try {
    if (forgotStepIndex.value === 1) {
      await api.post('/v1/auth/password/forgot', { phone: phone.value, purpose: 'resetPassword' })
      forgotStepIndex.value = 2
      notify(t('در صورت وجود حساب، کد بازیابی ارسال شده است.'))
    } else if (forgotStepIndex.value === 2) {
      const verified = await api.post<any>('/v1/auth/verification-codes/verify', { phone: phone.value, purpose: 'resetPassword', code: otp.value })
      verificationToken.value = verified.verificationToken
      forgotStepIndex.value = 3
    } else {
      await api.post('/v1/auth/password/recovery', { phone: phone.value, verificationToken: verificationToken.value, newPassword: password.value })
      notify(t('رمز عبور با موفقیت تغییر کرد.'))
      router.replace('/login')
    }
  } catch (e: any) {
    notify(e.message, 'error')
  } finally {
    busy.value = false
  }
}

</script>

<style scoped>
/* Manual inline validation: red border + small error text under the field */
.auth-field input.invalid { border-color: rgba(237, 146, 157, .65); }
.auth-field input.invalid:focus { box-shadow: 0 0 0 3px rgba(237, 146, 157, .12); }
.field-error { margin-top: 5px; color: #ed929d; font-size: 9.5px; font-weight: 700; }
.auth-identifier-kind{align-self:flex-start}
.auth-identifier{position:relative}
.auth-identifier svg{position:absolute;top:50%;inset-inline-start:13px;transform:translateY(-50%);color:#7c8899;pointer-events:none}
.auth-identifier input{padding-inline-start:38px}
.auth-step-note{display:flex;align-items:flex-start;gap:10px;padding:11px 13px;border:1px solid rgba(200,241,105,.22);border-radius:12px;background:rgba(200,241,105,.06);color:#e5f7b5;font-size:10.5px;line-height:1.9}
.auth-step-note svg{flex:none;margin-top:2px;color:#c8f169}
.auth-product-visual{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:11px;max-width:430px;margin-top:30px}
.product-tile{position:relative;display:flex;flex-direction:column;gap:8px;padding:14px;border:1px solid rgba(255,255,255,.07);border-radius:15px;background:linear-gradient(150deg,rgba(26,34,50,.85),rgba(15,20,30,.92));overflow:hidden}
.product-tile.accent{border-color:rgba(200,241,105,.22);background:linear-gradient(150deg,rgba(200,241,105,.1),rgba(15,20,30,.94))}
.product-tile.cyan{border-color:rgba(142,214,231,.18);background:linear-gradient(150deg,rgba(142,214,231,.08),rgba(15,20,30,.94))}
.product-glyph{display:grid;place-items:center;width:33px;height:33px;border:1px solid rgba(200,241,105,.24);border-radius:10px;background:rgba(200,241,105,.08);color:#e2f3c1}
.product-tile.cyan .product-glyph{border-color:rgba(142,214,231,.28);color:#b9e8f3}
.product-bar{height:6px;border-radius:99px;background:rgba(255,255,255,.08)}
.product-bar.w70{width:70%}.product-bar.w65{width:65%}.product-bar.w60{width:60%}.product-bar.w50{width:50%}.product-bar.w45{width:45%}.product-bar.w40{width:40%}
.product-tag{position:absolute;top:12px;inset-inline-end:12px;padding:2px 8px;border:1px solid rgba(255,255,255,.1);border-radius:99px;color:#697789;font-size:7.5px;font-weight:900;letter-spacing:1px}
@media (max-width:520px){.auth-product-visual{grid-template-columns:1fr}}
</style>
