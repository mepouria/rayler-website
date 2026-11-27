<template>
  <div class="view-stack">
    <SectionHeading
      :eyebrow="$t('LICENSE OPERATIONS')"
      :title="$t('مدیریت لایسنس\u200cها')"
      :description="$t('صدور، جستجو، تمدید و کنترل وضعیت لایسنس\u200cهای کاربران.')"
    >
      <button class="btn btn-primary" @click="openIssue">
        <Plus :size="15" /> {{ $t('صدور لایسنس') }}
      </button>
    </SectionHeading>

    <div class="search-toolbar">
      <div class="search-field">
        <Search :size="15" />
        <input
          v-model.trim="q"
          :placeholder="$t('کلید فعلی یا قبلی، کاربر یا شناسه لایسنس')"
        >
      </div>
      <span class="toolbar-divider" />
      <AppSelect
        v-model="productId"
        :options="productOptions"
        :placeholder="$t('همه محصولات')"
        :searchable="true"
        :clearable="true"
        @update:model-value="page = 0; load()"
      />
      <AppSelect
        v-model="status"
        :options="statusOptions"
        :placeholder="$t('همه وضعیت\u200cها')"
        :searchable="false"
        :clearable="true"
        @update:model-value="page = 0; load()"
      />
      <AppSelect
        v-model="source"
        :options="sourceOptions"
        :placeholder="$t('همه منابع')"
        :searchable="false"
        :clearable="true"
        @update:model-value="page = 0; load()"
      />
      <span class="toolbar-divider" />
      <button
        type="button"
        class="btn btn-outline"
        :title="showKeys ? $t('پنهان‌سازی کلیدها') : $t('نمایش کلیدها')"
        @click="showKeys = !showKeys"
      >
        <EyeOff v-if="showKeys" :size="15" />
        <Eye v-else :size="15" />
        {{ showKeys ? $t('پنهان‌سازی کلیدها') : $t('نمایش کلیدها') }}
      </button>
      <button class="btn btn-outline" @click="load">
        <RefreshCw :size="15" /> {{ $t('بروزرسانی') }}
      </button>
    </div>

    <div v-if="loading" class="empty-inline">{{ $t('در حال دریافت اطلاعات...') }}</div>

    <div v-else class="table-panel">
      <table v-if="licenses.length" class="data-table">
        <thead>
          <tr>
            <th>{{ $t('لایسنس') }}</th>
            <th>{{ $t('محصول') }}</th>
            <th>{{ $t('مالک') }}</th>
            <th>{{ $t('ظرفیت') }}</th>
            <th>{{ $t('انقضا') }}</th>
            <th>{{ $t('وضعیت') }}</th>
            <th>{{ $t('عملیات') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="l in licenses" :key="String(l.database_id || l.id)">
            <td>
              <b class="mono" dir="ltr">{{ displayKey(l) }}</b>
              <small class="table-sub">{{ l.id || l.license_id }}</small>
            </td>
            <td>{{ l.product_id || l.productId || '—' }}</td>
            <td>
              <span>{{ ownerLabel(l) }}</span>
              <small v-if="ownerSecondary(l)" class="table-sub">{{ ownerSecondary(l) }}</small>
            </td>
            <td>
              <div class="cell-stack">
                <span class="mono">{{ seatUsed(l) }} / {{ seatLimitOf(l) }}</span>
                <span class="chip chip-green">{{ seatAvailable(l) }} {{ $t('صندلی آزاد') }}</span>
              </div>
            </td>
            <td>
              <div class="cell-stack">
                <span v-if="isLifetime(l)">{{ $t('دائمی') }}</span>
                <template v-else>
                  <span>{{ formatDate(expiryOf(l)) }}</span>
                  <small class="table-sub">{{ remainingLabel(l) }}</small>
                </template>
              </div>
            </td>
            <td>
              <span class="status-pill" :class="pillClass(l.status)"><i />{{ statusLabel(l.status) }}</span>
            </td>
            <td>
              <div class="table-actions">
                <button class="btn btn-quiet btn-xs" @click="details(l)">
                  <Eye :size="13" /> {{ $t('جزئیات') }}
                </button>
                <button v-if="l.status === 'active'" class="btn btn-quiet btn-xs" @click="changeState(l, 'suspend')">
                  {{ $t('تعلیق') }}
                </button>
                <button v-else-if="l.status === 'suspended'" class="btn btn-quiet btn-xs" @click="changeState(l, 'reactivate')">
                  {{ $t('فعال\u200cسازی') }}
                </button>
                <button v-if="l.status !== 'revoked'" class="btn btn-quiet btn-xs row-revoke" :title="$t('لغو لایسنس')" @click="revoke(l)">
                  <Ban :size="13" /> {{ $t('لغو') }}
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
      <div v-else class="empty-inline">{{ $t('لایسنسی پیدا نشد. فیلترها را تغییر دهید یا یک لایسنس جدید صادر کنید.') }}</div>
      <AppPagination
        :page="page"
        :size="size"
        :total="total"
        :sizes="[12, 24, 48, 96]"
        @update:page="page = $event; load()"
        @update:size="size = $event; page = 0; load()"
      />
    </div>

    <!-- Issue license -->
    <AppModal
      :open="issueOpen"
      :title="issuedKey ? $t('لایسنس صادر شد') : $t('صدور لایسنس اختصاصی')"
      :subtitle="issuedKey ? $t('این کلید فقط همین یک\u200cبار نمایش داده می\u200cشود؛ آن را کپی کنید.') : $t('مالک و ظرفیت لایسنس دستی را مشخص کنید.')"
      :width="560"
      @close="closeIssue"
    >
      <template v-if="!issuedKey">
        <div class="form-grid">
          <div class="form-field full">
            <label>{{ $t('محصول') }} <span class="required">*</span></label>
            <AppSelect
              v-model="issueForm.product_id"
              :options="productOptions"
              :placeholder="$t('انتخاب محصول')"
              :searchable="true"
            />
          </div>
          <div class="form-field full">
            <label>{{ $t('شناسه مالک') }} <span class="required">*</span></label>
            <input
              v-model.trim="issueForm.owner"
              class="form-control"
              :placeholder="$t('نام کاربری، شماره تماس یا ایمیل مالک')"
            >
            <small class="form-hint">{{ $t('شناسایی خودکار: شماره با 09 به\u200cعنوان تلفن، مقدار دارای @ به\u200cعنوان ایمیل و بقیه به\u200cعنوان شناسه حساب ارسال می\u200cشود.') }}</small>
          </div>
          <div class="form-field">
            <label>{{ $t('تعداد صندلی') }}</label>
            <input v-model.number="issueForm.seats" type="number" min="1" max="10" class="form-control">
          </div>
          <div class="form-field">
            <label>{{ $t('دستگاه مجاز') }}</label>
            <input v-model.number="issueForm.max_hwid" type="number" min="1" class="form-control">
          </div>
          <div class="form-field">
            <label>{{ $t('مدت (روز)') }}</label>
            <input v-model.number="issueForm.duration_days" type="number" min="1" class="form-control" :placeholder="$t('خالی = دائمی')">
          </div>
          <div class="form-field">
            <label>{{ $t('یادداشت') }}</label>
            <input v-model.trim="issueForm.note" class="form-control" :placeholder="$t('اختیاری')">
          </div>
          <div class="form-field full">
            <label>{{ $t('فیچرهای لایسنس') }}</label>
            <input v-model.trim="issueForm.features" class="form-control" :placeholder="$t('با کاما جدا کنید؛ خالی = دسترسی کامل')">
            <small class="form-hint">{{ $t('فیچرهای مجاز این لایسنس؛ مثال: recoil, rapid, hold_rapid — خالی بودن یعنی همه فیچرها فعال باشند.') }}</small>
          </div>
        </div>
      </template>
      <template v-else>
        <div class="issued-key-view">
          <p class="form-hint">{{ $t('کلید خام لایسنس — پس از بستن این پنجره دیگر قابل مشاهده نیست.') }}</p>
          <div class="issued-key-box">
            <b class="mono">{{ issuedKey }}</b>
            <button type="button" class="btn btn-outline btn-sm" @click="copy(issuedKey)">
              <Copy :size="14" /> {{ $t('کپی') }}
            </button>
          </div>
        </div>
      </template>
      <template #footer>
        <template v-if="!issuedKey">
          <button class="btn btn-quiet" @click="closeIssue">{{ $t('انصراف') }}</button>
          <button class="btn btn-primary" :disabled="!issueValid || saving" @click="issueLicense">
            {{ saving ? $t('در حال صدور...') : $t('صدور لایسنس') }}
          </button>
        </template>
        <button v-else class="btn btn-primary" @click="closeIssue">{{ $t('بستن') }}</button>
      </template>
    </AppModal>

    <!-- License detail -->
    <AppModal
      :open="detailOpen"
      :title="$t('جزئیات لایسنس')"
      :subtitle="detail ? String(detail.id || detail.license_id || '') : ''"
      :width="680"
      @close="detailOpen = false; detail = null"
    >
      <div v-if="detailLoading" class="empty-inline">{{ $t('در حال دریافت اطلاعات...') }}</div>
      <template v-else-if="detail">
        <div class="chip-row">
          <span class="chip chip-accent"><KeyRound :size="11" />{{ keyPrefix(detail) }}••••</span>
          <span class="chip">{{ $t('محصول') }}: {{ detail.product_id || detail.productId || '—' }}</span>
          <span class="chip" v-if="sourceOf(detail)">{{ $t('منبع') }}: {{ sourceOf(detail) }}</span>
          <span v-if="isLifetime(detail)" class="chip chip-cyan">{{ $t('دائمی') }}</span>
          <span class="status-pill" :class="pillClass(detail.status)"><i />{{ statusLabel(detail.status) }}</span>
        </div>
        <p v-if="detail.note" class="form-hint">{{ $t('یادداشت') }}: {{ detail.note }}</p>
        <div v-if="detailKeyRaw" class="issued-key-box">
          <b class="mono" dir="ltr">{{ detailKeyDisplay }}</b>
          <span class="issued-key-actions">
            <button type="button" class="btn btn-quiet btn-sm" :title="showKeys ? $t('پنهان‌سازی کلیدها') : $t('نمایش کلیدها')" @click="showKeys = !showKeys">
              <Eye v-if="!showKeys" :size="14" />
              <EyeOff v-else :size="14" />
            </button>
            <button type="button" class="btn btn-outline btn-sm" @click="copy(detailKeyRaw)">
              <Copy :size="14" /> {{ $t('کپی') }}
            </button>
          </span>
        </div>
        <span v-else class="chip chip-accent"><KeyRound :size="11" />{{ maskedKey(detail) }}</span>

        <div v-if="keyHistory(detail).length" class="form-section-title">{{ $t('تاریخچه کلیدهای قبلی (فقط ادمین)') }}</div>
        <div class="key-history-list">
          <span v-for="(key, index) in keyHistory(detail)" :key="index" class="chip chip-mono">
            {{ key }}
            <button type="button" class="code-copy" :title="$t('کپی کلید قبلی')" @click="copy(key)"><Copy :size="12" /></button>
          </span>
        </div>

        <div class="form-section-title">{{ $t('ظرفیت و صندلی\u200cها') }}</div>
        <div class="chip-row">
          <span class="chip chip-accent">{{ $t('سقف خریداری\u200cشده') }}: {{ purchasedOf(detail) }}</span>
          <span class="chip chip-cyan"><Cpu :size="11" />{{ seatUsed(detail) }} / {{ seatLimitOf(detail) }}</span>
          <span class="chip chip-green">{{ seatAvailable(detail) }} {{ $t('صندلی آزاد') }}</span>
        </div>
        <p class="form-hint">{{ $t('می\u200cتوانید تا سقف تعداد خریداری\u200cشده دوباره افزایش دهید.') }}</p>
        <div class="license-usage-grid">
          <div><small>{{ $t('حساب‌های متصل') }}</small><b>{{ detail.account_count ?? 0 }}</b></div>
          <div><small>{{ $t('شناسه‌های دستگاه / HWID') }}</small><b>{{ detail.hwid_count ?? 0 }}</b></div>
          <div><small>{{ $t('فعال‌سازی فعال') }}</small><b>{{ detail.active_activation_count ?? 0 }}</b></div>
          <div><small>{{ $t('آخرین استفاده') }}</small><b>{{ detail.last_used_at ? formatDate(detail.last_used_at) : '—' }}</b></div>
        </div>
        <div class="form-section-title">{{ $t('قابلیت‌های فعال این لایسنس') }}</div>
        <div class="license-feature-editor">
          <input v-model="featureEdit" class="form-control" :placeholder="$t('مثال: recoil, rapid, hold_rapid')" dir="ltr" />
          <button class="btn btn-outline" :disabled="busyAction" @click="saveFeatures">{{ $t('ذخیره قابلیت‌ها') }}</button>
        </div>
        <small class="form-hint">{{ $t('قابلیت‌ها را با کاما جدا کنید. خالی گذاشتن فهرست، آرایه خالی برای لایسنس ذخیره می‌کند.') }}</small>
        <div class="action-row">
          <div class="form-field">
            <label>{{ $t('ظرفیت لایسنس') }}</label>
            <AppSelect v-model="seatLimit" :options="seatLimitOptions" :searchable="false" size="sm" />
          </div>
          <button class="btn btn-outline" :disabled="busyAction" @click="saveSeatLimit">{{ $t('ثبت ظرفیت') }}</button>
          <template v-if="auth.isSuperuser">
            <div class="form-field">
              <label><ShieldCheck :size="12" /> {{ $t('ترمیم سقف خریداری\u200cشده') }}</label>
              <AppSelect v-model="purchasedSeats" :options="purchasedOptions" :searchable="false" size="sm" />
            </div>
            <button class="btn btn-outline" :disabled="busyAction" @click="savePurchasedSeats">{{ $t('ثبت سقف') }}</button>
          </template>
        </div>

        <div class="form-section-title">{{ $t('اعضا') }}</div>
        <div v-if="detail.members && detail.members.length" class="mini-list">
          <div v-for="(m, i) in detail.members" :key="i" class="mini-row">
            <span class="mono">{{ m.phone || m.email || m.account_id || '—' }}<small class="table-sub">{{ m.account_id || '' }}</small></span>
            <span class="chip">{{ pick(m, ['role', 'member_role']) || $t('عضو') }}</span>
            <span class="chip" :class="stateChipClass(pick(m, ['status']))">{{ pick(m, ['status']) || '—' }}</span>
            <button v-if="m.role !== 'owner' && m.status === 'active'" class="btn btn-quiet btn-xs" :disabled="busyAction" @click="setMemberStatus(m,'suspend')">{{ $t('تعلیق این حساب') }}</button>
            <button v-else-if="m.role !== 'owner' && m.status === 'suspended'" class="btn btn-quiet btn-xs" :disabled="busyAction" @click="setMemberStatus(m,'reactivate')">{{ $t('فعال‌سازی حساب') }}</button>
          </div>
        </div>
        <div v-else class="empty-inline">{{ $t('عضوی برای این لایسنس ثبت نشده است.') }}</div>

        <div class="form-section-title">{{ $t('فعال\u200cسازی\u200cها') }}</div>
        <div v-if="detail.activations && detail.activations.length" class="mini-list">
          <div v-for="(a, i) in detail.activations" :key="i" class="mini-row license-activation-row">
            <div class="activation-identity">
              <b>{{ a.machine_name || a.device_id || '—' }}</b>
              <small>{{ a.account_phone || a.account_email || a.member_account_id || $t('بدون حساب عضو') }}</small>
              <code dir="ltr">{{ a.fingerprint_hash || a.device_id || '—' }}</code>
            </div>
            <div class="activation-meta">
              <span class="chip">{{ a.os_version || '—' }}</span>
              <span class="chip">{{ a.client_version || '—' }}</span>
              <span class="chip" :class="stateChipClass(a.status)">{{ a.status || '—' }}</span>
              <small class="table-sub">{{ $t('آخرین استفاده') }}: {{ formatDate(a.last_seen_at) }}</small>
            </div>
            <div class="activation-actions">
              <button v-if="a.status === 'active'" class="btn btn-quiet btn-xs" :disabled="busyAction" @click="setActivationStatus(a,'suspend')">{{ $t('تعلیق این دستگاه') }}</button>
              <button v-else-if="a.status === 'suspended'" class="btn btn-quiet btn-xs" :disabled="busyAction || a.released_at" @click="setActivationStatus(a,'reactivate')">{{ $t('فعال‌سازی مجدد') }}</button>
            </div>
          </div>
        </div>
        <div v-else class="empty-inline">{{ $t('فعال\u200cسازی\u200cی ثبت نشده است.') }}</div>

        <div class="form-section-title">{{ $t('تمدید لایسنس') }}</div>
        <div class="action-row">
          <div class="form-field">
            <label>{{ $t('مدت تمدید (روز)') }}</label>
            <input v-model.number="extendDays" type="number" min="1" class="form-control">
          </div>
          <button class="btn btn-primary" :disabled="busyAction" @click="extendLicense">{{ $t('تمدید') }}</button>
        </div>

        <div class="form-section-title">{{ $t('تغییر کلید لایسنس') }}</div>
        <div class="action-row">
          <div class="form-field">
            <label>{{ $t('دلیل تغییر کلید (اختیاری)') }}</label>
            <input v-model.trim="rotateReason" class="form-control" :placeholder="$t('مثلاً لو رفتن کلید')">
          </div>
          <button class="btn btn-outline" :disabled="busyAction" @click="rotateKey">
            <RefreshCw :size="14" /> {{ $t('تولید کلید جدید') }}
          </button>
        </div>
        <p class="form-hint">{{ $t('کلید قبلی به‌طور خودکار در تاریخچه کلیدها ذخیره می‌شود و کاربر باید از کلید جدید استفاده کند.') }}</p>

        <div v-if="rotatedKey" class="issued-key-box">
          <b class="mono" dir="ltr">{{ rotatedKey }}</b>
          <button type="button" class="btn btn-outline btn-sm" @click="copy(rotatedKey)">
            <Copy :size="14" /> {{ $t('کپی کلید جدید') }}
          </button>
        </div>

        <div class="form-section-title">{{ $t('تعلیق یا لغو') }}</div>
        <div class="form-field full">
          <label>{{ $t('دلیل (اختیاری)') }}</label>
          <input v-model.trim="actionReason" class="form-control" :placeholder="$t('مثلاً تخلف از قوانین استفاده')">
        </div>
        <div class="action-row">
          <button v-if="detail.status === 'active'" class="btn btn-outline" :disabled="busyAction" @click="suspendDetail">
            {{ $t('تعلیق لایسنس') }}
          </button>
          <button v-else-if="detail.status === 'suspended'" class="btn btn-outline" :disabled="busyAction" @click="reactivateDetail">
            {{ $t('فعال\u200cسازی مجدد') }}
          </button>
          <button v-if="detail.status !== 'revoked'" class="btn btn-outline row-revoke" :disabled="busyAction" @click="revokeDetail">
            <Ban :size="14" /> {{ $t('لغو لایسنس') }}
          </button>
        </div>
      </template>
      <template #footer>
        <button class="btn btn-quiet" @click="detailOpen = false; detail = null">{{ $t('بستن') }}</button>
      </template>
    </AppModal>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { Ban, Copy, Cpu, Eye, EyeOff, KeyRound, Plus, RefreshCw, Search, ShieldCheck } from 'lucide-vue-next'
import { api, askConfirm, endpoints, formatDate, notify } from '../api/client'
import { t } from '../i18n'
import { copyText } from '../utils/clipboard'
import { useAuthStore } from '../stores/auth'
import SectionHeading from '../components/SectionHeading.vue'
import AppModal from '../components/ui/AppModal.vue'
import AppPagination from '../components/ui/AppPagination.vue'
import AppSelect from '../components/ui/AppSelect.vue'

const auth = useAuthStore()

const licenses = ref<any[]>([])
const products = ref<any[]>([])
const loading = ref(true)
const q = ref('')
const productId = ref<string | null>(null)
const status = ref<string | null>(null)
const source = ref<string | null>(null)
const page = ref(0)
const size = ref(24)
const total = ref(0)

// License key visibility — eye toggle persisted across sessions.
const SHOW_KEYS_STORAGE = 'rayler_admin_show_keys'
const showKeys = ref(localStorage.getItem(SHOW_KEYS_STORAGE) === '1')
watch(showKeys, (value) => {
  try { localStorage.setItem(SHOW_KEYS_STORAGE, value ? '1' : '0') } catch { /* private mode */ }
})

const issueOpen = ref(false)
const saving = ref(false)
const issuedKey = ref('')
const issueForm = ref(emptyIssueForm())

const detailOpen = ref(false)
const detailLoading = ref(false)
const detail = ref<any>(null)
const detailId = ref('')
const seatLimit = ref(1)
const purchasedSeats = ref(1)
const featureEdit = ref('')
const extendDays = ref(30)
const actionReason = ref('')
const rotateReason = ref('')
const rotatedKey = ref('')
const busyAction = ref(false)

const statusOptions = [
  { value: 'active', label: t('فعال'), color: '#7ed4b0' },
  { value: 'suspended', label: t('تعلیق\u200cشده'), color: '#ed929d' },
  { value: 'revoked', label: t('لغوشده'), color: '#ed929d' },
  { value: 'expired', label: t('منقضی'), color: '#8b98a9' }
]

const sourceOptions = [
  { value: 'manual', label: t('دستی') },
  { value: 'admin', label: t('مدیر') },
  { value: 'purchase', label: t('خرید') },
  { value: 'trial', label: t('نسخه آزمایشی') }
]

const seatLimitOptions = Array.from({ length: 10 }, (_, i) => ({ value: i + 1, label: String(i + 1) }))

const purchasedOptions = computed(() => {
  const max = Math.max(15, purchasedSeats.value + 5)
  return Array.from({ length: max }, (_, i) => ({ value: i + 1, label: String(i + 1) }))
})

const productOptions = computed(() =>
  products.value.map((p: any) => ({
    value: String(p.code || p.id),
    label: String(p.displayName || p.display_name || p.code || p.id)
  }))
)

// Debounced search (server q matches note / key prefix / full license key / owner fields)
let qDebounce: ReturnType<typeof setTimeout> | null = null
watch(q, () => {
  if (qDebounce) clearTimeout(qDebounce)
  qDebounce = setTimeout(() => { page.value = 0; load() }, 300)
})
onBeforeUnmount(() => { if (qDebounce) clearTimeout(qDebounce) })

const issueValid = computed(() => Boolean(issueForm.value.product_id && issueForm.value.owner.trim()))

function emptyIssueForm() {
  return {
    product_id: '',
    owner: '',
    seats: 1,
    max_hwid: 1,
    duration_days: null as number | null,
    note: '',
    features: ''
  }
}

function pick(obj: any, keys: string[]): any {
  for (const key of keys) {
    if (obj?.[key] !== undefined && obj?.[key] !== null && obj[key] !== '') return obj[key]
  }
  return ''
}

function keyPrefix(l: any) {
  return String(l?.key_prefix || l?.keyPrefix || 'RC')
}

/** Pure display helpers — masking never mutates the underlying key. */
/** Admin-only comma-separated previous key history of this license. */
function keyHistory(l: any): string[] {
  const raw = String(l?.previous_keys ?? l?.previousKeys ?? '')
  return raw.split(',').map((k) => k.trim()).filter((k) => k.length > 0)
}

/** Generates a fresh key; the old one is archived into previous_keys automatically. */
async function rotateKey() {
  if (!detail.value || busyAction.value) return
  if (!await askConfirm(t('کلید جدید تولید شود؟ کلید فعلی برای همیشه غیرفعال می‌شود.'), t('تغییر کلید لایسنس'), t('تولید کلید'))) return
  busyAction.value = true
  try {
    const data = await api.post<any>(endpoints.adminLicenseRotateKey(String(detail.value.database_id ?? detail.value.id)), { reason: rotateReason.value || undefined })
    rotatedKey.value = String(data?.license_key ?? '')
    rotateReason.value = ''
    notify(t('کلید لایسنس تغییر کرد؛ کلید جدید را کپی کنید.'))
    await refreshDetailAndList()
  } catch (e: any) {
    notify(e.message, 'error')
  } finally {
    busyAction.value = false
  }
}

function rawKeyOf(l: any): string {
  const key = l?.license_key || l?.licenseKey || l?.license_key_full
  return key ? String(key) : ''
}

function maskedKey(l: any): string {
  const raw = rawKeyOf(l)
  if (raw.length > 10) return `${raw.slice(0, 6)}••••••${raw.slice(-4)}`
  return `${keyPrefix(l)}••••••`
}

function displayKey(l: any): string {
  const raw = rawKeyOf(l)
  if (showKeys.value && raw) return raw
  return maskedKey(l)
}

const detailKeyRaw = computed(() => rawKeyOf(detail.value))
const detailKeyDisplay = computed(() => (showKeys.value ? detailKeyRaw.value : maskedKey(detail.value)))

function ownerLabel(l: any) {
  return l?.owner_email || l?.owner_phone || l?.owner_account_id || t('بدون مالک')
}

function ownerSecondary(l: any) {
  if (l?.owner_email && l?.owner_phone) return l.owner_phone
  return ''
}

function seatUsed(l: any) {
  return Number(l?.seat_used ?? l?.seatUsed ?? 0)
}

function seatLimitOf(l: any) {
  return Number(l?.seat_limit ?? l?.seatLimit ?? 1)
}

function seatAvailable(l: any) {
  const available = Number(l?.available_seats ?? l?.availableSeats)
  if (Number.isFinite(available)) return available
  return Math.max(0, seatLimitOf(l) - seatUsed(l))
}

function purchasedOf(l: any) {
  return Number(l?.purchased_seats ?? l?.purchasedSeats ?? seatLimitOf(l))
}

function isLifetime(l: any) {
  return Boolean(l?.lifetime) || (!l?.expires_at && !l?.expiresAt)
}

function expiryOf(l: any) {
  return l?.expires_at || l?.expiresAt
}

function remainingLabel(l: any): string {
  const secs = Number(l?.remaining_seconds ?? l?.remainingSeconds ?? 0)
  if (!Number.isFinite(secs) || secs <= 0) return t('منقضی شده')
  const days = Math.floor(secs / 86400)
  if (days >= 1) return t('{n} روز باقی\u200cمانده', { n: days })
  const hours = Math.floor(secs / 3600)
  if (hours >= 1) return t('{n} ساعت باقی\u200cمانده', { n: hours })
  return t('کمتر از یک ساعت')
}

function sourceOf(l: any) {
  return String(l?.source || '')
}

function statusLabel(s: string) {
  return (
    (
      {
        active: t('فعال'),
        suspended: t('تعلیق\u200cشده'),
        revoked: t('لغوشده'),
        expired: t('منقضی')
      } as any
    )[s] || s || '—'
  )
}

function pillClass(s: string) {
  if (s === 'expired') return 'status-expired'
  return `status-${s}`
}

function stateChipClass(s: string) {
  if (s === 'active') return 'chip-green'
  if (s === 'suspended' || s === 'revoked' || s === 'expired') return 'chip-red'
  return ''
}

async function load() {
  loading.value = true
  try {
    const params = new URLSearchParams({
      limit: String(size.value),
      offset: String(page.value * size.value)
    })
    const query = q.value.trim()
    if (query) params.set('q', query)
    if (productId.value) params.set('product_id', String(productId.value))
    if (status.value) params.set('status', String(status.value))
    if (source.value) params.set('source', String(source.value))
    const data = await api.get<any>(`/v1/admin/licenses?${params}`)
    licenses.value = data?.items || []
    total.value = Number(data?.total ?? licenses.value.length)
  } catch (e: any) {
    notify(e.message, 'error')
  } finally {
    loading.value = false
  }
}

async function loadProducts() {
  try {
    const data = await api.get<any>(endpoints.adminProducts({ includeArchived: 'true', page: 0, size: 100 }))
    products.value = data?.items || (Array.isArray(data) ? data : [])
  } catch (e: any) {
    notify(e.message, 'error')
  }
}

// ---------------------------------------------------------------- issue
function openIssue() {
  issueForm.value = emptyIssueForm()
  issuedKey.value = ''
  issueOpen.value = true
}

function closeIssue() {
  issueOpen.value = false
  issuedKey.value = ''
}

async function issueLicense() {
  if (!issueValid.value || saving.value) return
  saving.value = true
  try {
    const form = issueForm.value
    const owner = form.owner.trim()
    const body: Record<string, unknown> = {
      product_id: form.product_id,
      seats: Number(form.seats) || 1,
      max_hwid: Number(form.max_hwid) || 1
    }
    if (/^09\d{9}$/.test(owner)) body.owner_phone = owner
    else if (owner.includes('@')) body.owner_email = owner
    else body.owner_account_id = owner
    const days = Number(form.duration_days)
    if (Number.isFinite(days) && days > 0) body.duration_days = days
    else body.lifetime = true
    if (form.note) body.note = form.note
    // explicit feature list; an empty array means full access
    body.features = String(form.features || '').split(',').map(s => s.trim()).filter(Boolean)
    const data = await api.post<any>('/v1/admin/licenses/custom', body)
    issuedKey.value = String(data?.license_key || data?.licenseKey || '')
    notify(t('لایسنس صادر شد. کلید خام فقط در همین پاسخ نمایش داده می\u200cشود.'))
    await load()
  } catch (e: any) {
    notify(e.message, 'error')
  } finally {
    saving.value = false
  }
}

// ---------------------------------------------------------------- detail
async function fetchDetail() {
  const response = await api.get<any>(`/v1/admin/licenses/${encodeURIComponent(detailId.value)}`)
  detail.value = {
    ...(response?.license || response),
    members: response?.members || [],
    activations: response?.activations || []
  }
  seatLimit.value = Number(detail.value.seat_limit ?? detail.value.seatLimit ?? 1)
  purchasedSeats.value = Number(detail.value.purchased_seats ?? detail.value.purchasedSeats ?? seatLimit.value)
  const featureValues = detail.value.features
  featureEdit.value = Array.isArray(featureValues) ? featureValues.join(', ') : (typeof featureValues === 'string' ? featureValues : '')
}

async function details(l: any) {
  detailId.value = String(l.id || l.database_id || l.license_id || '')
  detail.value = null
  actionReason.value = ''
  detailOpen.value = true
  detailLoading.value = true
  try {
    await fetchDetail()
  } catch (e: any) {
    notify(e.message, 'error')
    detailOpen.value = false
  } finally {
    detailLoading.value = false
  }
}

async function refreshDetailAndList() {
  await fetchDetail()
  await load()
}

async function saveFeatures() {
  const features = featureEdit.value.split(',').map(value => value.trim()).filter(Boolean)
  busyAction.value = true
  try {
    await api.patch(`/v1/admin/licenses/${encodeURIComponent(detailId.value)}/features`, { features })
    notify(t('قابلیت‌های لایسنس ذخیره شدند.'))
    await refreshDetailAndList()
  } catch (e: any) { notify(e.message, 'error') }
  finally { busyAction.value = false }
}

async function setMemberStatus(member: any, action: 'suspend' | 'reactivate') {
  const memberId = String(member.id || member.database_id || '')
  if (!memberId) return
  busyAction.value = true
  try {
    await api.post(`/v1/admin/licenses/${encodeURIComponent(detailId.value)}/members/${encodeURIComponent(memberId)}/${action}`, {})
    notify(action === 'suspend' ? t('دسترسی این حساب از همین لایسنس تعلیق شد.') : t('دسترسی این حساب به لایسنس فعال شد.'))
    await refreshDetailAndList()
  } catch (e: any) { notify(e.message, 'error') }
  finally { busyAction.value = false }
}

async function setActivationStatus(activation: any, action: 'suspend' | 'reactivate') {
  const activationId = String(activation.id || activation.database_id || '')
  if (!activationId) return
  busyAction.value = true
  try {
    await api.post(`/v1/admin/licenses/${encodeURIComponent(detailId.value)}/activations/${encodeURIComponent(activationId)}/${action}`, {})
    notify(action === 'suspend' ? t('این فعال‌سازی تعلیق شد.') : t('این فعال‌سازی دوباره فعال شد.'))
    await refreshDetailAndList()
  } catch (e: any) { notify(e.message, 'error') }
  finally { busyAction.value = false }
}

async function saveSeatLimit() {
  busyAction.value = true
  try {
    await api.post(`/v1/admin/licenses/${encodeURIComponent(detailId.value)}/seat-limit`, {
      seat_limit: Number(seatLimit.value)
    })
    notify(t('ظرفیت لایسنس تغییر کرد.'))
    await refreshDetailAndList()
  } catch (e: any) {
    notify(e.message, 'error')
  } finally {
    busyAction.value = false
  }
}

async function savePurchasedSeats() {
  busyAction.value = true
  try {
    await api.post(endpoints.adminPurchasedSeats(detailId.value), {
      purchased_seats: Number(purchasedSeats.value)
    })
    notify(t('سقف خریداری\u200cشده لایسنس ترمیم شد.'))
    await refreshDetailAndList()
  } catch (e: any) {
    notify(e.message, 'error')
  } finally {
    busyAction.value = false
  }
}

async function extendLicense() {
  const days = Number(extendDays.value)
  if (!Number.isFinite(days) || days < 1) {
    notify(t('تعداد روز تمدید را مشخص کنید.'), 'error')
    return
  }
  busyAction.value = true
  try {
    await api.post(`/v1/admin/licenses/${encodeURIComponent(detailId.value)}/extend`, { duration_days: days })
    notify(t('لایسنس تمدید شد.'))
    await refreshDetailAndList()
  } catch (e: any) {
    notify(e.message, 'error')
  } finally {
    busyAction.value = false
  }
}

async function suspendDetail() {
  busyAction.value = true
  try {
    const body = actionReason.value ? { reason: actionReason.value } : {}
    await api.post(`/v1/admin/licenses/${encodeURIComponent(detailId.value)}/suspend`, body)
    notify(t('لایسنس تعلیق شد.'))
    await refreshDetailAndList()
  } catch (e: any) {
    notify(e.message, 'error')
  } finally {
    busyAction.value = false
  }
}

async function reactivateDetail() {
  busyAction.value = true
  try {
    await api.post(`/v1/admin/licenses/${encodeURIComponent(detailId.value)}/reactivate`, {})
    notify(t('لایسنس فعال\u200cسازی مجدد شد.'))
    await refreshDetailAndList()
  } catch (e: any) {
    notify(e.message, 'error')
  } finally {
    busyAction.value = false
  }
}

async function revokeDetail() {
  if (!await askConfirm(t('این لایسنس لغو می\u200cشود و دسترسی\u200cهای وابسته متوقف خواهند شد.'), t('لغو لایسنس'), t('لغو لایسنس'))) return
  busyAction.value = true
  try {
    await api.post('/v1/admin/licenses/revoke', {
      license_id: detailId.value,
      reason: actionReason.value || 'admin_action'
    })
    notify(t('لایسنس لغو شد.'))
    detailOpen.value = false
    detail.value = null
    await load()
  } catch (e: any) {
    notify(e.message, 'error')
  } finally {
    busyAction.value = false
  }
}

// ---------------------------------------------------------------- row actions
async function changeState(l: any, action: string) {
  if (!await askConfirm(t('وضعیت این لایسنس تغییر خواهد کرد.'), t('تغییر وضعیت لایسنس'), t('ادامه'))) return
  try {
    await api.post(`/v1/admin/licenses/${encodeURIComponent(String(l.id || l.database_id))}/${action}`, {})
    notify(t('وضعیت لایسنس به\u200cروزرسانی شد.'))
    await load()
  } catch (e: any) {
    notify(e.message, 'error')
  }
}

async function revoke(l: any) {
  if (!await askConfirm(t('این لایسنس لغو می\u200cشود و دسترسی\u200cهای وابسته متوقف خواهند شد.'), t('لغو لایسنس'), t('لغو لایسنس'))) return
  try {
    await api.post('/v1/admin/licenses/revoke', {
      license_id: l.id || l.database_id,
      reason: 'admin_action'
    })
    notify(t('لایسنس لغو شد.'))
    await load()
  } catch (e: any) {
    notify(e.message, 'error')
  }
}

async function copy(value: string) {
  if (!value) return
  const ok = await copyText(value)
  if (ok) notify(t('کپی شد.'))
  else notify(t('کپی در دسترس نیست. از انتخاب دستی متن استفاده کنید.'), 'error')
}

onMounted(async () => {
  await loadProducts()
  await load()
})
</script>

<style scoped>
.key-history-list{display:flex;flex-wrap:wrap;gap:7px;margin-top:8px}
.key-history-list .chip{padding:5px 10px;font-size:10.5px;font-family:ui-monospace,monospace;direction:ltr;unicode-bidi:embed}
.key-history-list .code-copy{display:grid;place-items:center;border:0;background:none;color:#8b98a9;cursor:pointer;padding:0;margin-inline-start:5px}
.key-history-list .code-copy:hover{color:#c8f169}
/* Professional table polish: sticky header, zebra rows, LTR code cells */
.data-table thead th { position: sticky; top: 0; z-index: 2; background: #131a26 }
.data-table tbody tr:nth-child(even) { background: rgba(255, 255, 255, .012) }
.data-table tbody tr:hover { background: rgba(200, 241, 105, .06) }
.data-table .mono { direction: ltr; unicode-bidi: embed }
.data-table td:last-child { text-align: end }
.data-table td:last-child .table-actions { justify-content: flex-end }
.table-panel { overflow-x: auto }
.search-toolbar :deep(.app-select) { width: 178px; flex: none }
.cell-stack { display: flex; flex-direction: column; align-items: flex-start; gap: 4px }
.table-actions { display: flex; align-items: center; gap: 5px; flex-wrap: wrap }
.row-revoke { color: #f4b3bb }
.chip-row { display: flex; align-items: center; gap: 7px; flex-wrap: wrap }
.action-row { display: flex; align-items: flex-end; gap: 11px; flex-wrap: wrap }
.action-row .form-field { flex: 1; min-width: 150px }
.mini-list { display: flex; flex-direction: column; gap: 7px }
.mini-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding: 9px 12px; border: 1px solid var(--line); border-radius: 11px; background: rgba(255, 255, 255, .02) }
.mini-row .mono { font-family: ui-monospace, monospace; font-size: 10px; color: #a9c5e8; word-break: break-all }
.issued-key-view { display: flex; flex-direction: column; gap: 10px }
.issued-key-box { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 12px 14px; border: 1px solid rgba(126, 212, 176, .35); border-radius: 12px; background: rgba(126, 212, 176, .07) }
.issued-key-box .mono { font-family: ui-monospace, monospace; font-size: 12px; color: #a7dfc6; word-break: break-all }
.issued-key-actions { display: inline-flex; align-items: center; gap: 6px; flex: none }
.status-expired { color: #b9c3d2; border-color: var(--line-strong); background: rgba(255, 255, 255, .03) }
</style>

<style scoped>
.license-usage-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:9px;margin:12px 0}.license-usage-grid>div{display:flex;flex-direction:column;gap:6px;padding:12px;border:1px solid var(--line);border-radius:12px;background:var(--panel-2)}.license-usage-grid small{color:var(--muted);font-size:10px}.license-usage-grid b{font-size:13px;color:var(--text);overflow-wrap:anywhere}.license-feature-editor{display:flex;gap:8px;align-items:center}.license-feature-editor input{flex:1;min-width:0}.license-activation-row{display:grid!important;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr) auto;align-items:center;gap:10px}.activation-identity,.activation-meta{display:flex;flex-direction:column;align-items:flex-start;gap:5px;min-width:0}.activation-identity code{max-width:100%;overflow-wrap:anywhere;color:var(--muted);font-size:9px}.activation-meta{flex-direction:row;flex-wrap:wrap}.activation-actions{display:flex;gap:5px}@media(max-width:720px){.license-usage-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.license-activation-row{grid-template-columns:1fr}.activation-actions{justify-content:flex-start}}@media(max-width:420px){.license-feature-editor{align-items:stretch;flex-direction:column}.license-feature-editor button{width:100%}}
</style>
