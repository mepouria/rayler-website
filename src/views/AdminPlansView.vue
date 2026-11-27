<template>
  <div class="view-stack">
    <div class="page-heading-row">
      <div>
        <span class="eyebrow">PLAN &amp; PRICING</span>
        <h1>{{ $t('پلن\u200cها و قیمت\u200cگذاری') }}</h1>
        <p>{{ $t('پلن\u200cهای فروش محصولات، ظرفیت، قیمت و مدت اعتبار را مدیریت کنید.') }}</p>
      </div>
      <button v-if="auth.isSuperuser" class="btn btn-primary" @click="openCreate">
        <Plus :size="16" />
        {{ $t('پلن جدید') }}
      </button>
    </div>

    <div class="search-toolbar">
      <AppSelect
        v-model="filterProduct"
        :options="productOptions"
        size="sm"
        clearable
        :placeholder="$t('همه محصولات')"
        :search-placeholder="$t('جستجوی محصول')"
      />
      <span class="toolbar-divider"></span>
      <span class="chip chip-accent">
        <span class="chip-dot"></span>
        {{ filteredPlans.length }} {{ $t('پلن') }}
      </span>
      <span class="toolbar-spacer"></span>
      <button class="btn btn-outline btn-sm" :disabled="loading" @click="load">
        <RefreshCw :size="14" />
        {{ $t('بروزرسانی') }}
      </button>
    </div>

    <div v-if="loading" class="empty-inline">{{ $t('در حال بارگذاری پلن\u200cها...') }}</div>

    <div v-else-if="filteredPlans.length" class="table-panel">
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>{{ $t('پلن') }}</th>
              <th>{{ $t('محصول') }}</th>
              <th>{{ $t('قیمت') }}</th>
              <th class="col-secondary">{{ $t('مدت') }}</th>
              <th class="col-secondary">{{ $t('ظرفیت') }}</th>
              <th>{{ $t('وضعیت') }}</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in pagedPlans" :key="p.database_id || p.id">
              <td>
                <b>{{ p.displayName || p.display_name }}</b>
                <small class="row-sub mono">{{ p.planKey || p.plan_key }}</small>
              </td>
              <td>{{ productName(p) }}</td>
              <td><b>{{ formatMoney(p.priceAmount ?? p.price_amount, p.currency) }}</b></td>
              <td class="col-secondary">{{ durationLabel(p.durationSeconds ?? p.duration_seconds) }}</td>
              <td class="col-secondary">{{ p.seatQuantity ?? p.seat_quantity }} {{ $t('کاربر') }} · {{ p.maxHwid ?? p.max_hwid }} {{ $t('دستگاه') }}</td>
              <td>
                <div class="pill-row">
                  <span class="status-pill" :class="(p.active ?? p.is_active) ? 'status-active' : 'status-hidden'">
                    <i></i>
                    {{ (p.active ?? p.is_active) ? $t('فعال') : $t('غیرفعال') }}
                  </span>
                  <span v-if="p.publicPlan ?? p.is_public" class="chip chip-cyan">{{ $t('عمومی') }}</span>
                </div>
              </td>
              <td>
                <div class="row-actions-cell">
                  <button class="btn btn-outline btn-xs" @click="openEdit(p)">
                    <Pencil :size="13" />
                    {{ $t('ویرایش') }}
                  </button>
                  <button class="btn btn-quiet btn-xs row-delete" :title="$t('حذف پلن')" @click="removePlan(p)">
                    <Trash2 :size="13" />
                    {{ $t('حذف') }}
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <AppPagination
        :page="page"
        :size="size"
        :total="filteredPlans.length"
        :sizes="[10, 20, 50]"
        @update:page="page = $event"
        @update:size="onSize"
      />
    </div>

    <div v-else class="empty-inline">{{ $t('پلنی برای این فیلتر ثبت نشده است. اولین پلن را بسازید.') }}</div>

    <!-- Plan editor -->
    <AppModal
      :open="editorOpen"
      :title="editing ? $t('ویرایش پلن') : $t('پلن جدید')"
      :subtitle="editing ? String(editing.planKey || editing.plan_key || '') : $t('محصول، قیمت و محدودیت\u200cهای پلن را تعیین کنید.')"
      :width="680"
      @close="editorOpen = false"
    >
      <div class="form-grid">
        <div class="form-field">
          <label>{{ $t('محصول') }} <span class="required">*</span></label>
          <AppSelect
            v-model="form.product_id"
            :options="productSelectOptions"
            :disabled="!!editing"
            clearable
            :placeholder="$t('انتخاب محصول')"
            :search-placeholder="$t('جستجوی محصول')"
          />
        </div>
        <div class="form-field">
          <label>{{ $t('کلید پلن') }} <span class="required">*</span></label>
          <input v-model.trim="form.plan_key" class="form-control" dir="ltr" placeholder="monthly_pro" :disabled="!!editing" />
          <span v-if="editing" class="form-hint">{{ $t('کلید پلن پس از ایجاد قابل تغییر نیست.') }}</span>
        </div>
        <div class="form-field">
          <label>{{ $t('نام نمایشی فارسی') }} <span class="required">*</span></label>
          <input v-model.trim="form.display_name_fa" class="form-control" maxlength="128" />
        </div>
        <div class="form-field">
          <label>{{ $t('نام نمایشی انگلیسی') }} <span class="required">*</span></label>
          <input v-model.trim="form.display_name_en" class="form-control" maxlength="128" dir="ltr" />
        </div>
        <div class="form-field">
          <label>{{ $t('قیمت (ریال)') }} <span class="required">*</span></label>
          <input :value="formatPriceInput(form.price_amount)" class="form-control" inputmode="numeric" dir="ltr" @input="updatePrice" />
          <small class="form-hint">{{ $t('قیمت با جداکننده سه‌رقمی نمایش داده می‌شود.') }}</small>
        </div>
        <div class="form-field">
          <label>{{ $t('مدت (روز)') }}</label>
          <input v-model="form.duration_days" class="form-control" type="number" min="0" dir="ltr" :placeholder="$t('خالی = دائمی')" />
          <span class="form-hint">{{ $t('اگر خالی بماند، پلن دائمی خواهد بود.') }}</span>
        </div>
        <div class="form-field">
          <label>{{ $t('تعداد صندلی') }}</label>
          <input v-model.number="form.seat_quantity" class="form-control" type="number" min="1" max="10" dir="ltr" />
          <span class="form-hint">{{ $t('تعداد کاربرانی که هم\u200cزمان می\u200cتوانند از لایسنس استفاده کنند (مالک هم حساب می\u200cشود)') }}</span>
        </div>
        <div class="form-field">
          <label>{{ $t('حداکثر دستگاه (HWID)') }}</label>
          <input v-model.number="form.max_hwid" class="form-control" type="number" min="1" max="20" dir="ltr" />
          <span class="form-hint">{{ $t('حداکثر تعداد دستگاه (hwid) که کلید لایسنس روی آن\u200cها کار می\u200cکند') }}</span>
        </div>
        <div class="form-field">
          <label>{{ $t('سقف سبد خرید (۰ = پیش‌فرض ۵)') }}</label>
          <input v-model.number="form.max_cart_quantity" class="form-control" type="number" min="0" max="100" dir="ltr" />
          <small class="form-hint">{{ $t('معمولاً ۱ گذاشته می‌شود تا هر کاربر فقط یک عدد از محصول در سبد داشته باشد.') }}</small>
        </div>
        <div class="form-field full">
          <label>{{ $t('ویژگی‌ها') }}</label>
          <input v-model="form.features" class="form-control" :placeholder="$t('با کاما جدا کنید؛ مثلاً: recoil, rapidfire')" />
        </div>
        <div class="form-field">
          <label>{{ $t('ترتیب نمایش') }}</label>
          <input v-model.number="form.sort_order" class="form-control" type="number" dir="ltr" />
        </div>
        <div class="form-field">
          <label>&nbsp;</label>
          <div class="switch-row">
            <AppCheckbox v-model="form.is_public" :label="$t('نمایش در وب\u200cسایت')" />
            <AppCheckbox v-model="form.is_active" :label="$t('پلن فعال')" />
          </div>
        </div>
      </div>
      <template #footer>
        <button class="btn btn-quiet" @click="editorOpen = false">{{ $t('انصراف') }}</button>
        <button class="btn btn-primary" :disabled="saving" @click="save">
          <Loader2 v-if="saving" :size="14" class="spin" />
          {{ saving ? $t('در حال ذخیره...') : $t('ذخیره پلن') }}
        </button>
      </template>
    </AppModal>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { Loader2, Pencil, Plus, RefreshCw, Trash2 } from 'lucide-vue-next'
import { api, askConfirm, endpoints, formatMoney, notify } from '../api/client'
import { useAuthStore } from '../stores/auth'
import { t } from '../i18n'
import AppModal from '../components/ui/AppModal.vue'
import AppSelect from '../components/ui/AppSelect.vue'
import AppCheckbox from '../components/ui/AppCheckbox.vue'
import AppPagination from '../components/ui/AppPagination.vue'

type AnyRecord = Record<string, any>

const auth = useAuthStore()
const products = ref<AnyRecord[]>([])
const plans = ref<AnyRecord[]>([])
const loading = ref(true)

const filterProduct = ref<string | number | null>(null)
const page = ref(0)
const size = ref(10)

const editorOpen = ref(false)
const editing = ref<AnyRecord | null>(null)
const saving = ref(false)

const blankForm = () => ({
  product_id: '' as string,
  plan_key: '',
  display_name: '',
  display_name_fa: '',
  display_name_en: '',
  currency: 'IRR',
  price_amount: 0,
  duration_days: '' as string | number,
  seat_quantity: 1,
  max_hwid: 1,
  max_cart_quantity: 0,
  features: '',
  sort_order: 0,
  is_public: true,
  is_active: true
})

const form = ref<AnyRecord>(blankForm())

const productOptions = computed(() =>
  products.value.map((p) => ({
    value: String(p.database_id ?? p.id),
    label: String(p.display_name ?? p.displayName ?? p.id),
    hint: String(p.id ?? '')
  }))
)

const productSelectOptions = computed(() => productOptions.value)

const featurePreview = computed(() => String(form.value.features || '').split(/[\n,]/).map((v:string)=>v.trim()).filter(Boolean))
function formatPriceInput(value:any){return new Intl.NumberFormat('en-US').format(Math.max(0,Number(value)||0))}
function updatePrice(event:Event){const raw=(event.target as HTMLInputElement).value.replace(/[^0-9]/g,'');form.value.price_amount=raw?Number(raw):0}

async function load() {
  loading.value = true
  try {
    const [productData, planData] = await Promise.all([
      api.get<AnyRecord>(endpoints.adminProducts({ includeArchived: 'true', size: 100 })),
      api.get<AnyRecord[]>('/v1/admin/plans')
    ])
    products.value = productData?.items || []
    plans.value = Array.isArray(planData) ? planData : []
  } catch (e: any) {
    notify(e.message, 'error')
  } finally {
    loading.value = false
  }
}

function planProductCode(p: AnyRecord): string {
  const direct = String(p.productId ?? p.product_id ?? '')
  if (direct) return direct
  const dbId = String(p.product_database_id ?? p.productDatabaseId ?? '')
  const match = products.value.find((prod) => String(prod.database_id ?? '') === dbId)
  return String(match?.id ?? '')
}

function productName(p: AnyRecord): string {
  const code = planProductCode(p)
  const match = products.value.find((prod) => String(prod.id ?? '') === code)
  return match ? String(match.display_name ?? match.displayName ?? code) : code
}

const filteredPlans = computed(() => {
  if (!filterProduct.value) return plans.value
  const selected = String(filterProduct.value)
  return plans.value.filter((p) => {
    const code = planProductCode(p)
    const dbId = String(p.product_database_id ?? p.productDatabaseId ?? '')
    return code === selected || dbId === selected
  })
})

const pagedPlans = computed(() => {
  const start = page.value * size.value
  return filteredPlans.value.slice(start, start + size.value)
})

function onSize(value: number) {
  size.value = value
  page.value = 0
}

watch(filterProduct, () => { page.value = 0 })

function durationLabel(seconds: any): string {
  if (seconds == null || Number(seconds) <= 0) return t('دائمی')
  const days = Math.round(Number(seconds) / 86400)
  return `${days} ${t('روز')}`
}

function openCreate() {
  editing.value = null
  form.value = blankForm()
  form.value.product_id = filterProduct.value ? String(filterProduct.value) : ''
  editorOpen.value = true
}

function openEdit(p: AnyRecord) {
  editing.value = p
  const seconds = p.durationSeconds ?? p.duration_seconds
  const dbId = String(p.product_database_id ?? p.productDatabaseId ?? '')
  const matched = products.value.find((prod) => String(prod.database_id ?? '') === dbId)
  const features = Array.isArray(p.features) ? p.features.join(',') : String(p.featuresJson ?? p.features ?? '')
  form.value = {
    product_id: matched ? String(matched.database_id) : dbId,
    plan_key: String(p.planKey ?? p.plan_key ?? ''),
    display_name: String(p.displayName ?? p.display_name ?? ''),
    display_name_fa: String(p.displayNameFa ?? p.display_name_fa ?? p.displayName ?? p.display_name ?? ''),
    display_name_en: String(p.displayNameEn ?? p.display_name_en ?? p.displayName ?? p.display_name ?? ''),
    currency: 'IRR',
    price_amount: Number(p.priceAmount ?? p.price_amount ?? 0),
    duration_days: seconds != null && Number(seconds) > 0 ? String(Math.round(Number(seconds) / 86400)) : '',
    seat_quantity: Number(p.seatQuantity ?? p.seat_quantity ?? 1),
    max_hwid: Number(p.maxHwid ?? p.max_hwid ?? 1),
    max_cart_quantity: Number(p.maxCartQuantity ?? p.max_cart_quantity ?? 0),
    features,
    sort_order: Number(p.sortOrder ?? p.sort_order ?? 0),
    is_public: Boolean(p.publicPlan ?? p.is_public),
    is_active: Boolean(p.active ?? p.is_active)
  }
  editorOpen.value = true
}

async function save() {
  if (!editing.value && (!form.value.product_id || !form.value.plan_key)) {
    notify(t('انتخاب محصول و کلید پلن الزامی است.'), 'error')
    return
  }
  if (!form.value.display_name_fa.trim() || !form.value.display_name_en.trim()) {
    notify(t('نام فارسی و انگلیسی پلن الزامی است.'), 'error')
    return
  }
  saving.value = true
  try {
    const days = form.value.duration_days === '' ? null : Number(form.value.duration_days)
    const body: AnyRecord = {
      display_name: form.value.display_name_fa || form.value.display_name_en,
      display_name_fa: form.value.display_name_fa,
      display_name_en: form.value.display_name_en,
      price_amount: Number(form.value.price_amount) || 0,
      currency: 'IRR',
      duration_seconds: days != null && days > 0 ? days * 86400 : null,
      seat_quantity: Number(form.value.seat_quantity) || 1,
      max_hwid: Number(form.value.max_hwid) || 1,
      max_cart_quantity: Math.max(0, Math.min(100, Number(form.value.max_cart_quantity) || 0)),
      sort_order: Number(form.value.sort_order) || 0,
      features: String(form.value.features).split(/[\n,]/).map((item) => item.trim()).filter(Boolean),
      is_public: Boolean(form.value.is_public),
      is_active: Boolean(form.value.is_active)
    }

    if (editing.value) {
      await api.patch(`/v1/admin/plans/${editing.value.database_id || editing.value.id}`, body)
    } else {
      await api.post('/v1/admin/plans', {
        ...body,
        product_id: form.value.product_id,
        plan_key: form.value.plan_key
      })
    }

    editorOpen.value = false
    notify(t('پلن ذخیره شد.'))
    await load()
  } catch (e: any) {
    notify(e.message, 'error')
  } finally {
    saving.value = false
  }
}

async function removePlan(p: AnyRecord) {
  if (!await askConfirm(t('این پلن برای همیشه حذف می‌شود. ادامه می‌دهید؟'), t('حذف پلن'), t('حذف'))) return
  try {
    await api.delete(`/v1/admin/plans/${p.database_id || p.id}`)
    notify(t('پلن حذف شد.'))
    await load()
  } catch (e: any) {
    notify(e.message, 'error')
  }
}

onMounted(load)
</script>

<style scoped>
.toolbar-spacer {
  flex: 1;
}

.row-sub {
  display: block;
  margin-top: 3px;
  color: #697789;
  font-size: 9px;
  direction: ltr;
  text-align: start;
}

.mono {
  font-family: ui-monospace, monospace;
  letter-spacing: .4px;
}

.pill-row {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.switch-row {
  display: flex;
  align-items: center;
  gap: 18px;
  flex-wrap: wrap;
}

.row-actions-cell {
  display: flex;
  align-items: center;
  gap: 5px;
  justify-content: flex-end;
}

.table-wrap { overflow-x: auto }

/* Mobile: drop the secondary columns instead of horizontal scrolling */
@media (max-width: 760px) {
  .data-table .col-secondary { display: none }
  .data-table th, .data-table td { padding-inline: 8px }
  .table-wrap { overflow-x: visible }
}

.row-delete {
  color: #f4b3bb;
}

.row-delete:hover {
  color: #ed929d;
}

.spin {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.currency-fixed-note{display:flex;align-items:center;justify-content:space-between;padding:11px 13px;border:1px solid var(--line);border-radius:11px;background:rgba(200,241,105,.045);color:var(--muted);font-size:11px}.currency-fixed-note strong{color:#c8f169;font-size:12px}.feature-editor-field textarea{line-height:1.9}.feature-preview{display:flex;flex-wrap:wrap;gap:7px}.feature-preview span{padding:6px 9px;border:1px solid rgba(200,241,105,.2);border-radius:8px;background:rgba(200,241,105,.06);color:#d8e9b8;font-size:10px}.feature-preview small{color:var(--muted);font-size:10px}
</style>
