<template>
  <div class="view-stack">
    <SectionHeading
      :eyebrow="$t('ACCOUNT DIRECTORY')"
      :title="$t('حساب‌های کاربری')"
      :description="$t('حساب‌ها را جستجو، بررسی و در صورت نیاز تعلیق یا فعال کنید.')"/>

    <section class="content-panel account-leaderboard">
      <div class="panel-heading"><div><span class="eyebrow">PURCHASE INSIGHTS</span><h2>{{ $t('پیشتازان خرید') }}</h2><p>{{ $t('حساب‌هایی که بیشترین مبلغ خرید پرداخت‌شده را داشته‌اند.') }}</p></div><button class="btn btn-outline btn-xs" @click="loadLeaderboard">{{ $t('بروزرسانی') }}</button></div>
      <div v-if="leaderboard.length" class="leaderboard-grid"><div v-for="(item,index) in leaderboard" :key="item.user_id" class="leaderboard-item"><span class="leaderboard-rank">{{ index+1 }}</span><span class="leaderboard-user"><b>{{ item.display_name || item.username || '—' }}</b><small>{{ item.paid_orders }} {{ $t('سفارش پرداخت‌شده') }}</small></span><strong>{{ Number(item.total_spent_irr || 0).toLocaleString('en-US') }} <small>IRR</small></strong></div></div>
      <div v-else class="empty-inline">{{ $t('داده خریدی برای رتبه‌بندی ثبت نشده است.') }}</div>
    </section>

    <div class="search-toolbar">
      <div class="search-field">
        <Search :size="15"/>
        <input v-model.trim="q" :placeholder="$t('شناسه، Username، تلفن یا ایمیل')">
      </div>
      <AppSelect
        v-model="status"
        class="accounts-status-select"
        :options="statusOptions"
        :placeholder="$t('همه وضعیت‌ها')"
        :searchable="false"/>
      <AppSelect
        v-model="role"
        class="accounts-status-select"
        :options="roleOptions"
        :placeholder="$t('همه')"
        :searchable="false"/>
      <span class="toolbar-divider"/>
      <button class="btn btn-outline" @click="refresh"><RefreshCw :size="15"/> {{ $t('بروزرسانی') }}</button>
    </div>

    <div v-if="loading" class="empty-inline">{{ $t('در حال دریافت اطلاعات...') }}</div>

    <div v-else class="table-panel">
      <div v-if="accounts.length" class="panel-heading">
        <div><h2>{{ $t('فهرست حساب‌ها') }}</h2><p>{{ $t('مدیریت وضعیت، نقش و امنیت حساب‌ها.') }}</p></div>
      </div>
      <table v-if="accounts.length" class="data-table">
        <thead>
          <tr>
            <th>{{ $t('حساب') }}</th>
            <th>{{ $t('راه ارتباطی') }}</th>
            <th>{{ $t('وضعیت') }}</th>
            <th>{{ $t('نقش و امنیت') }}</th>
            <th>{{ $t('تاریخ عضویت') }}</th>
            <th>{{ $t('عملیات') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="a in accounts" :key="a.database_id || a.id">
            <td>
              <div class="account-cell">
                <span class="account-avatar">{{ (a.username || '?').slice(0, 1).toUpperCase() }}</span>
                <div class="account-cell-text"><b>{{ a.username || $t('بدون Username') }}</b><small class="mono">#{{ a.database_id ?? a.id }}</small></div>
              </div>
            </td>
            <td>
              <div class="account-cell-text">
                <span>{{ a.email || '—' }}</span>
                <small>{{ a.phone || '—' }}</small>
              </div>
            </td>
            <td>
              <span
                class="status-pill"
                :class="statusPillClass(a.status)"
                :title="a.status === 'banned' ? banTooltip(a) : undefined"
              >
                <i/>{{ statusLabel(a) }}
              </span>
              <small v-if="a.status === 'banned' && a.banned_until" class="table-sub">{{ formatDate(a.banned_until) }}</small>
            </td>
            <td>
              <div class="role-chips">
                <span v-if="a.is_owner" class="chip chip-owner">★ {{ $t('مالک سیستم') }}</span>
                <span v-else-if="a.is_superuser" class="chip chip-cyan">{{ $t('ابرمدیر') }}</span>
                <span v-else-if="a.is_admin" class="chip chip-amber">{{ $t('مدیر') }}</span>
                <span v-else class="chip">{{ $t('کاربر') }}</span>
                <span class="chip" :class="a.two_factor_enabled ? 'chip-green' : 'chip-red'">
                  {{ a.two_factor_enabled ? $t('دو مرحله‌ای') : $t('امنیت پایین') }}
                </span>
                <span v-if="a.verified" class="chip chip-cyan tag-chip"><BadgeCheck :size="11"/> {{ $t('تیک آبی') }}</span>
                <span v-if="a.developer" class="chip chip-green tag-chip"><Code2 :size="11"/> {{ $t('توسعه‌دهنده') }}</span>
                <span v-if="a.publisher" class="chip chip-amber tag-chip"><Newspaper :size="11"/> {{ $t('ناشر') }}</span>
              </div>
            </td>
            <td>{{ formatDate(a.created_at) }}</td>
            <td>
              <div class="row-actions">
                <span v-if="a.is_owner && !auth.isOwner" class="chip">{{ $t('محافظت‌شده (Owner)') }}</span>
                <button v-if="!a.is_owner || auth.isOwner" class="btn btn-quiet btn-xs" @click="toggleStatus(a)">
                  {{ a.status === 'active' ? $t('تعلیق') : $t('فعال‌سازی') }}
                </button>
                <button v-if="(!a.is_owner || auth.isOwner) && a.status !== 'banned'" class="btn btn-quiet btn-xs" @click="openBan(a)">
                  <Ban :size="13"/> {{ $t('بن') }}
                </button>
                <button v-else-if="!a.is_owner || auth.isOwner" class="btn btn-quiet btn-xs" @click="unban(a)">
                  <Undo2 :size="13"/> {{ $t('رفع بن') }}
                </button>
                <button v-if="!a.is_owner && ((!a.is_admin && !a.is_superuser) || auth.isOwner)" class="btn btn-quiet btn-xs" :class="{'row-revoke': a.bad_sport}" @click="toggleBadSport(a)"><ShieldAlert :size="13"/> {{ a.bad_sport ? $t('غیرفعال‌سازی Bad Sport') : $t('فعال‌سازی Bad Sport') }}</button>
                <button v-if="auth.isSuperuser && !a.is_owner" class="btn btn-quiet btn-xs" @click="openRole(a)"><Shield :size="13"/> {{ $t('نقش') }}</button>
                <button v-if="auth.isOwner && !a.is_owner" class="btn btn-quiet btn-xs owner-transfer" @click="transferOwnership(a)"><Crown :size="13"/> {{ $t('انتقال مالکیت') }}</button>
                <button class="btn btn-quiet btn-xs" @click="openDetails(a)"><Eye :size="13"/> {{ $t('جزئیات') }}</button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
      <div v-else class="empty-inline">{{ $t('حسابی پیدا نشد. عبارت جستجو یا فیلتر وضعیت را تغییر دهید.') }}</div>
      <AppPagination
        :page="page"
        :size="size"
        :total="total"
        @update:page="page = $event; load()"
        @update:size="size = $event; page = 0; load()"/>
    </div>

    <AppModal :open="!!detail" :title="$t('جزئیات حساب')" :subtitle="detail?.username || ''" :width="640" @close="detail = null">
      <div v-if="detail" class="account-detail-content">
        <div class="account-detail-grid">
          <div class="detail-stat"><span>{{ $t('تعداد لایسنس') }}</span><b>{{ detail.license_count ?? 0 }}</b></div><div class="detail-stat"><span>{{ $t('کل سفارش‌ها') }}</span><b>{{ detail.order_count ?? 0 }}</b></div><div class="detail-stat"><span>{{ $t('خریدهای پرداخت‌شده') }}</span><b>{{ detail.paid_order_count ?? 0 }}</b></div><div class="detail-stat"><span>{{ $t('مطالب Intel') }}</span><b>{{ detail.authored_intel_count ?? 0 }}</b></div>
          <div class="detail-stat"><span>{{ $t('گفتگوهای کامیونیتی') }}</span><b>{{ detail.community_thread_count ?? 0 }}</b></div><div class="detail-stat"><span>{{ $t('پاسخ‌ها') }}</span><b>{{ detail.community_reply_count ?? 0 }}</b></div><div class="detail-stat"><span>{{ $t('کامنت‌های Intel') }}</span><b>{{ detail.intel_comment_count ?? 0 }}</b></div><div class="detail-stat"><span>{{ $t('نقد و بررسی‌ها') }}</span><b>{{ detail.product_review_count ?? 0 }}</b></div>
        </div>
        <div class="form-grid">
          <div class="form-field"><label>{{ $t('نام کاربری') }}</label><span class="detail-value">{{ detail.username || '—' }}</span></div>
          <div class="form-field"><label>{{ $t('شماره تلفن') }}</label><span class="detail-value">{{ detail.phone || '—' }} <span v-if="detail.phone_verified" class="chip chip-green">{{ $t('تایید شده') }}</span></span></div>
          <div class="form-field"><label>{{ $t('ایمیل') }}</label><span class="detail-value">{{ detail.email || '—' }} <span v-if="detail.email_verified" class="chip chip-green">{{ $t('تایید شده') }}</span></span></div>
          <div class="form-field"><label>{{ $t('تاریخ عضویت') }}</label><span class="detail-value">{{ formatDate(detail.created_at) }}</span></div>
          <div class="form-field full"><label>{{ $t('وضعیت') }}</label><span class="status-pill" :class="statusPillClass(detail.status)"><i/>{{ statusLabel(detail) }}</span><span v-if="detail.ban_reason" class="detail-value ban-reason">{{ $t('دلیل') }}: {{ detail.ban_reason }}</span></div>
        </div>
        <section class="detail-subpanel">
          <h3>{{ $t('برچسب‌های هویتی') }}</h3>
          <p class="form-hint tag-panel-hint">{{ $t('تیک آبی و تگ توسعه‌دهنده فقط توسط صاحب سایت قابل اعطاست؛ در صورت نبودِ اجازه، سرور درخواست را رد می‌کند.') }}</p>
          <div v-if="auth.isOwner" class="owner-hint-inline"><BadgeCheck :size="12"/> {{ $t('می‌توانید به خودتان هم بدهید') }}</div>
          <div class="tag-toggle-list">
            <div class="tag-toggle-row">
              <span class="tag-toggle-copy"><b><BadgeCheck :size="13"/> {{ $t('تیک آبی (تایید)') }}</b><small>{{ $t('نشان تایید بودن حساب در پروفایل عمومی') }}</small></span>
              <AppSwitch :model-value="Boolean(detail.verified)" :disabled="tagBusy === 'verified'" @update:model-value="patchTag(detail, 'verified', $event)"/>
            </div>
            <div class="tag-toggle-row">
              <span class="tag-toggle-copy"><b><Code2 :size="13"/> {{ $t('تگ توسعه‌دهنده') }}</b><small>{{ $t('برچسب سازنده/استودیو روی منتشرشده‌ها') }}</small></span>
              <AppSwitch :model-value="Boolean(detail.developer)" :disabled="tagBusy === 'developer'" @update:model-value="patchTag(detail, 'developer', $event)"/>
            </div>
            <div class="tag-toggle-row">
              <span class="tag-toggle-copy"><b><Newspaper :size="13"/> {{ $t('نقش ناشر (Intel + کامیونیتی)') }}</b><small>{{ $t('اجازه انتشار Intel و مدیریت محتوا') }}</small></span>
              <AppSwitch :model-value="Boolean(detail.publisher)" :disabled="tagBusy === 'publisher'" @update:model-value="patchTag(detail, 'publisher', $event)"/>
            </div>
          </div>
        </section>
        <section class="detail-subpanel"><h3>{{ $t('محصولات خریداری‌شده و دسترسی‌ها') }}</h3><div v-if="detail.owned_products?.length" class="owned-product-list"><div v-for="product in detail.owned_products" :key="product.product_id" class="owned-product-row"><b>{{ product.product_id }}</b><span class="chip chip-green">{{ product.status }}</span><small>{{ product.expires_at ? formatDate(product.expires_at) : $t('بدون تاریخ انقضا') }}</small></div></div><p v-else class="form-hint">{{ $t('محصول دارای لایسنس فعالی ثبت نشده است.') }}</p></section>
        <section class="detail-subpanel"><h3>{{ $t('محدودیت آپلود این کاربر') }}</h3><div class="quota-row"><span>{{ detail.is_owner || detail.is_superuser ? $t('نامحدود (نقش ممتاز)') : `${detail.upload_limit_mb ?? 100} MB` }}</span><div class="quota-editor"><input v-model.number="uploadLimitInput" class="form-control" type="number" min="1" max="2048" :disabled="detail.is_owner || detail.is_superuser || !auth.isSuperuser"/><button class="btn btn-primary btn-xs" :disabled="quotaSaving || detail.is_owner || detail.is_superuser || !auth.isSuperuser" @click="saveUploadLimit">{{ quotaSaving ? $t('در حال ذخیره...') : $t('ذخیره محدودیت') }}</button></div></div><small class="form-hint">{{ $t('حد پیش‌فرض ۱۰۰ مگابایت است؛ برای مدیر معمولی نیز همین محدودیت اعمال می‌شود. مالک و ابرمدیر نامحدود هستند.') }}</small></section>
      </div>
      <template #footer>
        <button class="btn btn-quiet" @click="detail = null">{{ $t('بستن') }}</button>
        <button class="btn btn-primary" @click="toggleFromDetail">{{ $t('تغییر وضعیت') }}</button>
      </template>
    </AppModal>

    <AppModal :open="roleTarget !== null" :title="$t('تغییر نقش حساب')" :subtitle="roleTarget?.username || ''" :width="560" @close="roleTarget = null">
      <div v-if="roleTarget" class="role-modal-body">
        <div class="app-radio-group">
          <AppRadio v-model="roleValue" value="user" :label="$t('کاربر')" :description="$t('دسترسی استاندارد حساب کاربری؛ بدون امکانات مدیریتی.')"/>
          <AppRadio v-model="roleValue" value="admin" :label="$t('مدیر')" :description="$t('دسترسی به پنل مدیریت و ابزارهای پشتیبانی.')"/>
          <AppRadio v-model="roleValue" value="superuser" :label="$t('ابرمدیر')" :description="$t('کامل‌ترین سطح دسترسی شامل مدیریت نقش‌ها.')"/>
        </div>
        <p class="form-hint role-warning"><AlertTriangle :size="13"/> {{ $t('تغییر نقش حساس است؛ ابرمدیرها به تمام امکانات مدیریتی دسترسی دارند. ابرمدیرِ قدیمی‌تر می‌تواند ابرمدیرهای جدیدتر را مدیریت کند. تنها قید سیستم، وجود یک مالک (Owner) است؛ نه وجود ابرمدیر و نه وجود مدیر. نقش مالک توسط هیچ‌کس قابل تغییر نیست و مالکیت فقط از طریق «انتقال مالکیت» جابه‌جا می‌شود.') }}</p>
      </div>
      <template #footer>
        <button class="btn btn-quiet" @click="roleTarget = null">{{ $t('انصراف') }}</button>
        <button class="btn btn-primary" :disabled="roleSaving" @click="saveRole">{{ roleSaving ? $t('در حال ذخیره...') : $t('ذخیره نقش') }}</button>
      </template>
    </AppModal>

    <!-- Ban modal -->
    <AppModal :open="banTarget !== null" :title="$t('بن کاربر')" :subtitle="banTarget?.username || ''" :width="560" @close="banTarget = null">
      <div v-if="banTarget" class="ban-modal-body">
        <div class="form-field full">
          <label>{{ $t('دلیل بن') }}</label>
          <textarea
            v-model="banReason"
            class="form-control"
            rows="3"
            :placeholder="$t('اختیاری برای بن دائمی')"
          />
          <small v-if="banReason.length > 500" class="ban-error">{{ $t('دلیل بن نباید بیش از ۵۰۰ نویسه باشد.') }}</small>
          <small v-else class="form-hint">{{ banReason.length }}/500</small>
        </div>
        <div class="app-radio-group">
          <AppRadio v-model="banKind" value="permanent" :label="$t('دائمی')" :description="$t('بن بدون تاریخ پایان؛ تا زمان رفع بن ادامه دارد.')"/>
          <AppRadio v-model="banKind" value="temporary" :label="$t('موقت')" :description="$t('بن با تاریخ پایان مشخص اعمال می‌شود.')"/>
        </div>
        <div v-if="banKind === 'temporary'" class="ban-duration-row">
          <div class="ban-duration-field">
            <label>{{ $t('مدت بن (روز)') }}</label>
            <input v-model.number="banDays" type="number" min="1" class="form-control" dir="ltr">
          </div>
          <div class="ban-quick-chips">
            <button v-for="d in [3, 7, 30]" :key="d" type="button" class="chip chip-accent" @click="banDays = d">
              {{ $t('{n} روز', { n: d }) }}
            </button>
          </div>
        </div>
      </div>
      <template #footer>
        <button class="btn btn-quiet" @click="banTarget = null">{{ $t('انصراف') }}</button>
        <button class="btn btn-primary" :disabled="!banValid || banSaving" @click="confirmBan">
          {{ banSaving ? $t('در حال ارسال...') : $t('بن کاربر') }}
        </button>
      </template>
    </AppModal>
    <AppModal :open="ownershipTarget !== null" :title="$t('تأیید انتقال مالکیت')" :subtitle="$t('کد یک‌بارمصرف به شماره تأییدشده مالک فعلی ارسال می‌شود.')" :width="520" @close="ownershipTarget = null; ownershipCode = ''">
      <div class="form-field">
        <label>{{ $t('کد تأیید پیامکی') }}</label>
        <input v-model.trim="ownershipCode" class="form-control" inputmode="numeric" autocomplete="one-time-code" maxlength="8" dir="ltr" placeholder="••••••" />
        <small class="form-hint">{{ $t('کد فقط برای همین عملیات معتبر است و پس از استفاده باطل می‌شود.') }}</small>
      </div>
      <template #footer>
        <button class="btn btn-quiet" @click="ownershipTarget = null; ownershipCode = ''">{{ $t('انصراف') }}</button>
        <button class="btn btn-primary" :disabled="ownershipCode.length < 4 || ownershipBusy" @click="confirmOwnershipTransfer">{{ ownershipBusy ? $t('در حال بررسی...') : $t('تأیید و انتقال مالکیت') }}</button>
      </template>
    </AppModal>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch, computed } from 'vue'
import { AlertTriangle, BadgeCheck, Ban, Code2, Crown, Eye, Newspaper, RefreshCw, Search, Shield, ShieldAlert, Undo2 } from 'lucide-vue-next'
import { api, askConfirm, endpoints, formatDate, notify } from '../api/client'
import { t } from '../i18n'
import { useAuthStore } from '../stores/auth'
import SectionHeading from '../components/SectionHeading.vue'
import AppModal from '../components/ui/AppModal.vue'
import AppPagination from '../components/ui/AppPagination.vue'
import AppRadio from '../components/ui/AppRadio.vue'
import AppSelect from '../components/ui/AppSelect.vue'
import AppSwitch from '../components/ui/AppSwitch.vue'

const auth = useAuthStore()
const accounts = ref<any[]>([])
const loading = ref(true)
const q = ref('')
const status = ref<string | null>('')
const role = ref<string | null>('')
const page = ref(0)
const size = ref(24)
const total = ref(0)
const detail = ref<any>(null)
const uploadLimitInput = ref(100)
const quotaSaving = ref(false)
const leaderboard = ref<any[]>([])
async function loadLeaderboard(){ try { const data=await api.get<any>('/v1/admin/accounts/leaderboard?limit=8'); leaderboard.value=data?.items||[] } catch(e:any){ notify(e.message,'error') } }
async function saveUploadLimit(){ if(!detail.value)return; quotaSaving.value=true; try { const result=await api.patch<any>(`/v1/admin/accounts/${encodeURIComponent(String(detail.value.id ?? detail.value.database_id))}/upload-limit`,{limit_mb:uploadLimitInput.value}); detail.value={...detail.value,...result}; notify(t('محدودیت آپلود به‌روزرسانی شد.')) }catch(e:any){notify(e.message,'error')}finally{quotaSaving.value=false} }
const roleTarget = ref<any>(null)
const roleValue = ref('user')
const roleSaving = ref(false)
const ownershipTarget = ref<any>(null)
const ownershipCode = ref('')
const ownershipBusy = ref(false)

// ban state
const banTarget = ref<any>(null)
const banKind = ref<'permanent' | 'temporary'>('permanent')
const banReason = ref('')
const banDays = ref(7)
const banSaving = ref(false)

// identity tag grants (blue tick / developer / publisher) — blue tick & developer are OWNER-only on the server
const tagBusy = ref<string | null>(null)
type IdentityTag = 'verified' | 'developer' | 'publisher'
const IDENTITY_TAG_ENDPOINTS: Record<IdentityTag, (id: string | number) => string> = {
  verified: endpoints.adminAccountVerified,
  developer: endpoints.adminAccountDeveloper,
  publisher: endpoints.adminAccountPublisher
}

function isOwnerOnlyTagError(error: any): boolean {
  return String(error?.code || '') === 'verification_grant_owner_only'
}

async function patchTag(row: any, tag: IdentityTag, on: boolean) {
  if (!row || tagBusy.value) return
  tagBusy.value = tag
  try {
    await api.patch(IDENTITY_TAG_ENDPOINTS[tag](String(row.id ?? row.database_id)), { on })
    row[tag] = on
    if (detail.value && (detail.value.id === row.id || detail.value.database_id === row.database_id)) {
      detail.value = { ...detail.value, [tag]: on }
    }
    notify(t('برچسب هویتی بروزرسانی شد.'))
  } catch (e: any) {
    if (isOwnerOnlyTagError(e)) notify(t('فقط صاحب سایت می‌تواند تیک آبی/توسعه‌دهنده بدهد'), 'error')
    else notify(e?.message || t('خطا'), 'error')
  } finally {
    tagBusy.value = null
  }
}

const statusOptions = [
  { value: '', label: t('همه وضعیت‌ها') },
  { value: 'active', label: t('فعال') },
  { value: 'suspended', label: t('تعلیق‌شده') },
  { value: 'banned', label: t('مسدود') }
]

const roleOptions = [
  { value: '', label: t('همه') },
  { value: 'staff', label: t('فقط ادمین‌ها') },
  { value: 'owner', label: t('مالک') },
  { value: 'superuser', label: t('ابرادمین') },
  { value: 'admin', label: t('ادمین') },
  { value: 'publisher', label: t('ناشر') },
  { value: 'user', label: t('کاربر عادی') }
]

const banValid = computed(() =>
  banReason.value.length <= 500 &&
  (banKind.value === 'permanent' || Number(banDays.value) >= 1)
)

let debounceTimer: ReturnType<typeof setTimeout> | null = null
watch(q, () => {
  if (debounceTimer) clearTimeout(debounceTimer)
  debounceTimer = setTimeout(() => { page.value = 0; load() }, 400)
})
watch(status, () => { page.value = 0; load() })
watch(role, () => { page.value = 0; load() })

async function load() {
  loading.value = true
  try {
    const params = new URLSearchParams({ limit: String(size.value), offset: String(page.value * size.value) })
    if (q.value) params.set('q', q.value)
    if (status.value) params.set('status', String(status.value))
    if (role.value) params.set('role', String(role.value))
    const data = await api.get<any>(`/v1/admin/accounts?${params}`)
    accounts.value = data?.items || []
    total.value = Number(data?.total ?? accounts.value.length)
  } catch (e: any) {
    notify(e.message, 'error')
  } finally {
    loading.value = false
  }
}

function refresh() { page.value = 0; load() }

async function openDetails(a: any) {
  detail.value = a
  uploadLimitInput.value = Number(a.upload_limit_mb ?? 100)
  try {
    detail.value = await api.get<any>(`/v1/admin/accounts/${encodeURIComponent(String(a.id ?? a.database_id))}`)
    uploadLimitInput.value = Number(detail.value.upload_limit_mb ?? 100)
  } catch (e: any) {
    notify(e.message, 'error')
  }
}

async function toggleStatus(a: any) {
  const next = a.status === 'active' ? 'suspended' : 'active'
  const ok = await askConfirm(
    next === 'suspended'
      ? t('کاربر تا زمان فعال‌سازی مجدد دسترسی به حساب را از دست می‌دهد.')
      : t('حساب کاربر دوباره فعال خواهد شد.'),
    t('تغییر وضعیت حساب'),
    next === 'suspended' ? t('تعلیق حساب') : t('فعال‌سازی'))
  if (!ok) return
  await patchStatus(a, next)
}

function toggleFromDetail() {
  const target = detail.value
  if (!target) return
  detail.value = null
  void toggleStatus(target)
}

async function patchStatus(a: any, next: string) {
  try {
    await api.patch(`/v1/admin/accounts/${encodeURIComponent(String(a.id ?? a.database_id))}/status`, { status: next })
    notify(t('وضعیت حساب تغییر کرد.'))
    if (detail.value && (detail.value.id === a.id || detail.value.database_id === a.database_id)) detail.value = { ...detail.value, status: next }
    await load()
  } catch (e: any) {
    notify(e.message, 'error')
  }
}

function openRole(a: any) {
  roleTarget.value = a
  roleValue.value = a.is_superuser ? 'superuser' : a.is_admin ? 'admin' : 'user'
}

// ---------- ban / unban ----------
function statusPillClass(status: string) {
  if (status === 'banned') return 'status-banned'
  return status === 'active' ? 'status-active' : 'status-suspended'
}

function statusLabel(a: any) {
  if (a.status === 'banned') return t('مسدود')
  return a.status === 'active' ? t('فعال') : t('تعلیق‌شده')
}

function banTooltip(a: any): string {
  const parts: string[] = []
  if (a.ban_reason) parts.push(`${t('دلیل')}: ${a.ban_reason}`)
  parts.push(a.banned_until ? `${t('تا')}: ${formatDate(a.banned_until)}` : t('دائمی'))
  return parts.join(' — ')
}

function openBan(a: any) {
  banTarget.value = a
  banKind.value = 'permanent'
  banReason.value = ''
  banDays.value = 7
}

async function confirmBan() {
  const target = banTarget.value
  if (!target) return
  if (banReason.value.length > 500) {
    notify(t('دلیل بن نباید بیش از ۵۰۰ نویسه باشد.'), 'error')
    return
  }
  const body: Record<string, unknown> = {}
  const reason = banReason.value.trim()
  if (reason) body.reason = reason
  if (banKind.value === 'temporary') {
    const days = Math.floor(Number(banDays.value))
    if (!Number.isFinite(days) || days < 1) {
      notify(t('تعداد روز بن را مشخص کنید.'), 'error')
      return
    }
    body.duration_days = days
  }
  banSaving.value = true
  try {
    await api.post(`/v1/admin/accounts/${encodeURIComponent(String(target.id ?? target.database_id))}/ban`, body)
    notify(t('کاربر بن شد.'))
    banTarget.value = null
    await load()
  } catch (e: any) {
    notify(e.message, 'error')
  } finally {
    banSaving.value = false
  }
}

async function toggleBadSport(a: any) {
  const enable = !a.bad_sport
  try {
    const result = await api.patch<any>(`/v1/admin/accounts/${encodeURIComponent(String(a.id ?? a.database_id))}/bad-sport`, { enabled: enable })
    Object.assign(a, result)
    notify(enable ? t('وضعیت Bad Sport فعال شد.') : t('وضعیت Bad Sport غیرفعال شد.'))
    load()
  } catch (e: any) { notify(e.message, 'error') }
}

async function unban(a: any) {
  const ok = await askConfirm(
    t('بن این کاربر برداشته می‌شود و حسابش دوباره فعال خواهد شد.'),
    t('رفع بن'),
    t('رفع بن'))
  if (!ok) return
  try {
    await api.post(`/v1/admin/accounts/${encodeURIComponent(String(a.id ?? a.database_id))}/unban`, {})
    notify(t('بن کاربر برداشته شد.'))
    if (detail.value && (detail.value.id === a.id || detail.value.database_id === a.database_id)) detail.value = null
    await load()
  } catch (e: any) {
    notify(e.message, 'error')
  }
}

async function transferOwnership(a: any) {
  if (!auth.isOwner) return
  if (!await askConfirm(t('پس از تأیید پیامکی، مالکیت سیستم به این حساب منتقل می‌شود. نشست‌های امنیتی مالک قبلی و حساب مقصد باطل خواهند شد.'), t('درخواست انتقال مالکیت'), t('ارسال کد'))) return
  try {
    await api.post('/v1/admin/accounts/transfer-ownership/request', {})
    ownershipTarget.value = a
    ownershipCode.value = ''
    notify(t('کد تأیید به شماره تلفن تأییدشده مالک ارسال شد.'))
  } catch (e: any) { notify(e.message, 'error') }
}

async function confirmOwnershipTransfer() {
  const target = ownershipTarget.value
  if (!target || ownershipCode.value.length < 4 || ownershipBusy.value) return
  ownershipBusy.value = true
  try {
    await api.post(endpoints.adminTransferOwnership(String(target.database_id ?? target.id)), { code: ownershipCode.value })
    ownershipTarget.value = null
    ownershipCode.value = ''
    notify(t('مالکیت سیستم منتقل شد.'))
    await load()
    await auth.refreshUser()
  } catch (e: any) { notify(e.message, 'error') }
  finally { ownershipBusy.value = false }
}

async function saveRole() {
  if (!roleTarget.value) return
  roleSaving.value = true
  try {
    await api.patch(endpoints.adminAccountRole(roleTarget.value.id ?? roleTarget.value.database_id), { role: roleValue.value })
    notify(t('نقش حساب به‌روزرسانی شد.'))
    roleTarget.value = null
    await load()
  } catch (e: any) {
    notify(e.message, 'error')
  } finally {
    roleSaving.value = false
  }
}

onMounted(() => { void load(); void loadLeaderboard() })
onBeforeUnmount(() => { if (debounceTimer) clearTimeout(debounceTimer) })
</script>

<style scoped>
.chip-owner{background:linear-gradient(135deg,rgba(247,215,116,.16),rgba(231,189,122,.1));border-color:rgba(231,189,122,.4);color:#f7d774;font-weight:800}
.owner-transfer{color:#f7d774}

/* Professional table polish: sticky header, zebra rows, LTR code cells */
.data-table thead th { position: sticky; top: 0; z-index: 2; background: #131a26 }
.data-table tbody tr:nth-child(even) { background: rgba(255, 255, 255, .012) }
.data-table tbody tr:hover { background: rgba(200, 241, 105, .06) }
.data-table .mono { direction: ltr; unicode-bidi: embed }
.data-table td:last-child { text-align: end }
.data-table td:last-child .row-actions { justify-content: flex-end }
.table-panel { overflow-x: auto }
.accounts-status-select { min-width: 170px }
.account-cell { display: flex; align-items: center; gap: 10px; min-width: 0 }
.account-avatar { display: grid; place-items: center; flex: none; width: 34px; height: 34px; border: 1px solid var(--line-strong); border-radius: 10px; background: linear-gradient(140deg, rgba(200,241,105,.18), rgba(35,48,72,.35)); color: #efffc9; font-size: 13px; font-weight: 900 }
.account-cell-text { display: flex; flex-direction: column; min-width: 0; line-height: 1.5 }
.account-cell-text b { color: #e6eaf2; font-size: 11px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis }
.account-cell-text small { color: #7c8899; font-size: 9px }
.account-cell-text .mono { font-family: ui-monospace, monospace }
.role-chips { display: flex; flex-wrap: wrap; gap: 5px }
.tag-chip { gap: 5px; font-size: 9px }
.detail-subpanel .tag-panel-hint { margin: -4px 0 0 }
.owner-hint-inline { display: inline-flex; align-items: center; gap: 7px; margin-bottom: 9px; padding: 7px 11px; border: 1px dashed rgba(200, 241, 105, .35); border-radius: 9px; background: rgba(200, 241, 105, .06); color: #d8f39a; font-size: 10px; font-weight: 800 }
.tag-toggle-list { display: grid; gap: 8px }
.tag-toggle-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 10px 13px; border: 1px solid var(--line); border-radius: 11px; background: rgba(255, 255, 255, .02); flex-wrap: wrap }
.tag-toggle-copy { display: grid; gap: 3px; min-width: 0; flex: 1 }
.tag-toggle-copy b { display: inline-flex; align-items: center; gap: 7px; color: #dfe7f1; font-size: 11px }
.tag-toggle-copy b svg { color: #8ed6e7 }
.tag-toggle-copy small { color: #7d8ea1; font-size: 9px }
.row-actions { display: flex; align-items: center; gap: 5px; flex-wrap: wrap }
.detail-value { display: inline-flex; align-items: center; gap: 7px; color: #e6eaf2; font-size: 11.5px; font-weight: 700; flex-wrap: wrap }
.role-modal-body { display: flex; flex-direction: column; gap: 12px }
.role-warning { display: inline-flex; align-items: center; gap: 7px; color: #eccf9e; font-weight: 700 }
.table-sub { display: block; margin-top: 3px; color: #7c8899; font-size: 9px }
.status-banned { color: #f4b3bb; border-color: rgba(237, 146, 157, .45); background: rgba(237, 146, 157, .12) }
.ban-reason { color: #f4b3bb; font-size: 10.5px }
.ban-modal-body { display: flex; flex-direction: column; gap: 14px }
.ban-error { color: #f4b3bb; font-size: 9.5px; font-weight: 700 }
.ban-duration-row { display: flex; align-items: flex-end; gap: 10px; flex-wrap: wrap }
.ban-duration-field { display: flex; flex-direction: column; gap: 5px; flex: 1; min-width: 140px }
.ban-duration-field label { color: #aeb8c7; font-size: 10px; font-weight: 800 }
.ban-quick-chips { display: inline-flex; align-items: center; gap: 6px; padding-bottom: 4px }
.ban-quick-chips .chip { cursor: pointer; border: 0 }
.account-leaderboard{margin-bottom:4px}.leaderboard-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:8px}.leaderboard-item{display:flex;align-items:center;gap:10px;padding:11px;border:1px solid var(--line);border-radius:12px;background:rgba(255,255,255,.02)}.leaderboard-rank{display:grid;place-items:center;width:27px;height:27px;border-radius:9px;background:rgba(200,241,105,.12);color:#c8f169;font-weight:900}.leaderboard-user{display:grid;gap:3px;min-width:0;flex:1}.leaderboard-user b{font-size:11px}.leaderboard-user small,.leaderboard-item>strong small{color:var(--muted);font-size:9px}.leaderboard-item>strong{font-size:11px;text-align:end}.account-detail-content{display:grid;gap:15px}.account-detail-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}.detail-stat{display:grid;gap:5px;padding:11px;border:1px solid var(--line);border-radius:12px;background:rgba(255,255,255,.025)}.detail-stat span{color:var(--muted);font-size:9px}.detail-stat b{font-size:18px;color:#c8f169}.detail-subpanel{padding:13px;border:1px solid var(--line);border-radius:13px;background:rgba(255,255,255,.018)}.detail-subpanel h3{margin:0 0 10px;font-size:11px;font-weight:850}.owned-product-list{display:grid;gap:7px}.owned-product-row{display:flex;align-items:center;gap:9px;flex-wrap:wrap;padding:7px 0;border-bottom:1px solid var(--line)}.owned-product-row b{flex:1;font-size:11px}.owned-product-row small{color:var(--muted);font-size:9px}.quota-row{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}.quota-editor{display:flex;gap:7px;align-items:center}.quota-editor input{width:100px}@media(max-width:620px){.account-detail-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.quota-editor{width:100%}.quota-editor input{flex:1;width:auto}}
</style>
