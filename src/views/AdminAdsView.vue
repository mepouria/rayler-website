<template>
  <div class="view-stack">
    <div class="page-heading-row">
      <div>
        <span class="eyebrow">ADVERTISING</span>
        <h1>{{ $t('کنسول تبلیغات') }}</h1>
        <p>{{ $t('کمپین‌های تبلیغاتی، جایگاه‌ها، زمان‌بندی نمایش و آمار عملکرد را مدیریت کنید.') }}</p>
      </div>
      <button class="btn btn-primary" @click="openCreate">
        <Plus :size="16" />
        {{ $t('کمپین جدید') }}
      </button>
    </div>

    <!-- ═══════════ placement switches ═══════════ -->
    <section class="content-panel placements-panel">
      <div class="placements-head">
        <div>
          <span class="eyebrow">AD PLACEMENTS</span>
          <h2>{{ $t('جایگاه‌های تبلیغ') }}</h2>
          <p>{{ $t('هر جایگاه را مستقل روشن/خاموش کنید؛ خاموش‌کردن جایگاه، نمایش همه تبلیغ‌های آن را فوراً متوقف می‌کند.') }}</p>
        </div>
        <span v-if="placementSaving" class="chip chip-accent placements-saving">
          <InlineLoader :px="11" />
          {{ $t('در حال ذخیره...') }}
        </span>
      </div>
      <div v-if="placementsLoading" class="placements-grid">
        <div v-for="i in 4" :key="i" class="rl-skeleton placement-skel"></div>
      </div>
      <div v-else class="placements-grid">
        <div v-for="card in placementCards" :key="card.key" class="placement-card" :class="{ on: card.enabled }">
          <div class="placement-copy">
            <b>{{ card.label }}</b>
            <small>{{ card.hint }}</small>
            <span class="chip placement-live" :class="card.enabled ? 'chip-green' : ''">
              <Eye :size="11" />
              {{ fa(card.live_count) }} {{ $t('کمپین زنده') }}
            </span>
          </div>
          <AppSwitch :model-value="card.enabled" :disabled="placementSaving !== null" @update:model-value="togglePlacement(card)" />
        </div>
      </div>
    </section>

    <div class="ads-toolbar">
      <div class="segmented">
        <button type="button" :class="{ active: tab === 'campaigns' }" @click="selectTab('campaigns')">{{ $t('کمپین‌ها') }}</button>
        <button type="button" :class="{ active: tab === 'stats' }" @click="selectTab('stats')">{{ $t('آمار') }}</button>
      </div>
      <span class="toolbar-divider"></span>
      <span class="chip chip-accent">
        <span class="chip-dot"></span>
        {{ fa(total) }} {{ $t('کمپین') }}
      </span>
      <span class="toolbar-spacer"></span>
      <button class="btn btn-outline btn-sm" :disabled="loading" @click="load">
        <RefreshCw :size="14" />
        {{ $t('بروزرسانی') }}
      </button>
    </div>

    <!-- ═══════════ TAB 1: campaigns list ═══════════ -->
    <template v-if="tab === 'campaigns'">
      <div v-if="loading" class="ads-skeletons">
        <div v-for="i in 6" :key="i" class="rl-skeleton ads-skeleton-row"></div>
      </div>

      <div v-else-if="campaigns.length" class="table-panel">
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>{{ $t('کمپین') }}</th>
                <th>{{ $t('جایگاه') }}</th>
                <th>{{ $t('وضعیت') }}</th>
                <th>{{ $t('آمار') }}</th>
                <th>{{ $t('زمان‌بندی') }}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in campaigns" :key="idOf(row)">
                <td>
                  <b>{{ row.name || $t('بی‌نام') }}</b>
                  <small class="row-sub mono" dir="ltr">{{ truncUrl(row.target_url) }}</small>
                </td>
                <td>
                  <span class="chip" :class="placementClass(row.placement)">{{ placementLabel(row.placement) }}</span>
                </td>
                <td>
                  <AppSwitch :model-value="!!row.active" :disabled="toggling" @update:model-value="toggleActive(row)" />
                </td>
                <td>
                  <div class="stat-cell">
                    <span><Eye :size="12" /> {{ fa(row.views) }} {{ $t('نمایش') }}</span>
                    <span><MousePointerClick :size="12" /> {{ fa(row.clicks) }} {{ $t('کلیک') }}</span>
                    <span class="ctr">{{ ctrLabel(row.ctr) }}</span>
                  </div>
                </td>
                <td>
                  <span class="sched-cell">{{ scheduleSummary(row) }}</span>
                </td>
                <td>
                  <div class="row-actions-cell">
                    <button class="btn btn-outline btn-xs" @click="openEdit(row)">
                      <Pencil :size="13" />
                      {{ $t('ویرایش') }}
                    </button>
                    <button class="btn btn-quiet btn-xs row-delete" :disabled="deleting" :title="$t('حذف کمپین')" @click="removeCampaign(row)">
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
          :total="total"
          :sizes="[20, 50]"
          @update:page="page = $event; load()"
          @update:size="size = $event; page = 0; load()"
        />
      </div>

      <EmptyState
        v-else
        :icon="Megaphone"
        :title="$t('کمپینی ثبت نشده است')"
        :description="$t('اولین کمپین تبلیغاتی را بسازید تا در نوار بالا، فوتر، باکس‌های داخلی یا پیش از ویدیوها نمایش داده شود.')"
      />
    </template>

    <!-- ═══════════ TAB 2: per-campaign stats ═══════════ -->
    <template v-else>
      <div class="content-panel stats-picker">
        <div class="stats-picker-field">
          <label>{{ $t('انتخاب کمپین') }}</label>
          <AppSelect
            v-model="selectedId"
            :options="campaignOptions"
            clearable
            :placeholder="$t('یک کمپین را انتخاب کنید')"
            :search-placeholder="$t('جستجوی کمپین')"
          />
        </div>
        <button class="btn btn-outline btn-sm" :disabled="!selectedId || detailLoading" @click="loadDetail">
          <InlineLoader v-if="detailLoading" :px="13" />
          <RefreshCw v-else :size="14" />
          {{ $t('بروزرسانی آمار') }}
        </button>
      </div>

      <div v-if="detailLoading" class="stats-skeleton">
        <div class="rl-skeleton stats-skeleton-cards"></div>
        <div class="rl-skeleton stats-skeleton-bars"></div>
      </div>

      <template v-else-if="detail">
        <div class="detail-head">
          <div>
            <b>{{ detail.name || $t('بی‌نام') }}</b>
            <small>{{ $t('ایجاد شده') }}: {{ formatDateOnly(detail.created_at) }}</small>
          </div>
          <span class="chip" :class="placementClass(detail.placement)">{{ placementLabel(detail.placement) }}</span>
        </div>

        <div class="metric-grid">
          <div class="metric-card">
            <span class="eyebrow">IMPRESSIONS</span>
            <b class="metric-value">{{ fa(detail.views) }}</b>
            <small>{{ $t('نمایش') }}</small>
          </div>
          <div class="metric-card">
            <span class="eyebrow">UNIQUE VIEWERS</span>
            <b class="metric-value">{{ fa(detail.unique_viewers) }}</b>
            <small>{{ $t('بازدیدکننده یکتا') }}</small>
          </div>
          <div class="metric-card">
            <span class="eyebrow">CLICKS</span>
            <b class="metric-value">{{ fa(detail.clicks) }}</b>
            <small>{{ $t('کلیک') }}</small>
          </div>
          <div class="metric-card metric-ctr">
            <span class="eyebrow">CTR</span>
            <b class="metric-value">{{ ctrLabel(detail.ctr) }}</b>
            <small>{{ $t('نرخ کلیک') }}</small>
          </div>
        </div>

        <div class="content-panel bars-panel">
          <header><b>{{ $t('مقایسه شاخص‌ها') }}</b></header>
          <div v-for="bar in detailBars" :key="bar.key" class="bar-row">
            <span class="bar-label">{{ bar.label }}</span>
            <div class="bar-track"><i class="bar-fill" :class="bar.tone" :style="{ width: bar.pct + '%' }"></i></div>
            <b class="bar-value">{{ fa(bar.value) }}</b>
          </div>
        </div>

        <div class="intel-section">
          <div class="section-kicker">
            <span class="eyebrow">INTEL ATTRIBUTION</span>
            <h3>{{ $t('سهم پست‌های Intel') }}</h3>
            <p>{{ $t('تبلیغ‌هایی که داخل پست‌های Intel نمایش داده شده‌اند؛ مبنای پرداخت به ناشرها.') }}</p>
          </div>

          <div v-if="intelRows.length" class="table-panel">
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>{{ $t('پست Intel') }}</th>
                    <th>{{ $t('نویسنده') }}</th>
                    <th>{{ $t('نمایش') }}</th>
                    <th>{{ $t('بازدید یکتا') }}</th>
                    <th>{{ $t('کلیک') }}</th>
                    <th>CTR</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="row in intelRows" :key="row.context_id">
                    <td>
                      <router-link v-if="row.slug" :to="`/intel/${row.slug}`" class="intel-link" target="_blank">
                        {{ row.title || $t('بدون عنوان') }}
                        <ExternalLink :size="12" />
                      </router-link>
                      <template v-else>{{ row.title || $t('بدون عنوان') }}</template>
                    </td>
                    <td><span class="mono" dir="ltr">{{ row.author_user_id != null ? fa(row.author_user_id) : '—' }}</span></td>
                    <td>{{ fa(row.views) }}</td>
                    <td>{{ fa(row.unique_viewers) }}</td>
                    <td>{{ fa(row.clicks) }}</td>
                    <td><b class="ctr">{{ ctrLabel(row.ctr) }}</b></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <EmptyState
            v-else
            :icon="Megaphone"
            :title="$t('آمار Intel برای این کمپین ثبت نشده')"
            :description="$t('این تبلیغ هنوز داخل هیچ پست Intel نمایش داده نشده است. باکس‌های داخلی صفحه Intel پس از هر نمایش، آمار همان پست را این‌جا ثبت می‌کنند.')"
          />
        </div>
      </template>

      <EmptyState
        v-else
        :icon="BarChart3"
        :title="$t('کمپینی انتخاب نشده')"
        :description="$t('برای مشاهده آمار تفصیلی و سهم پست‌های Intel، یک کمپین را از فهرست بالا انتخاب کنید.')"
      />
    </template>

    <!-- ═══════════ campaign editor ═══════════ -->
    <AppModal
      :open="editorOpen"
      :title="editing ? $t('ویرایش کمپین') : $t('کمپین جدید')"
      :subtitle="editing ? String(editing.name || '') : $t('جایگاه، محتوا و زمان‌بندی تبلیغ را تنظیم کنید.')"
      icon="sparkles"
      :width="720"
      @close="editorOpen = false"
    >
      <div class="ads-form">
        <div class="form-grid-two">
          <div class="form-field">
            <label>{{ $t('نام کمپین') }} <span class="required">*</span></label>
            <input v-model.trim="form.name" class="form-control" maxlength="80" :placeholder="$t('مثلاً: کمپین نوروز')" />
          </div>
          <div class="form-field">
            <label>{{ $t('جایگاه نمایش') }} <span class="required">*</span></label>
            <AppSelect v-model="form.placement" :options="placementOptions" :placeholder="$t('انتخاب جایگاه')" />
          </div>
        </div>

        <div class="form-grid-two">
          <div v-if="isInlinePlacement(form.placement)" class="form-field">
            <label>{{ $t('طرح باکس') }}</label>
            <AppSelect v-model="form.design_variant" :options="designOptions" />
            <span class="form-hint">{{ $t('فقط برای باکس‌های داخلی کاربرد دارد.') }}</span>
          </div>
          <div class="form-field">
            <label>{{ $t('اولویت (۰ تا ۱۰۰)') }}</label>
            <input v-model.number="form.priority" class="form-control" type="number" min="0" max="100" dir="ltr" />
            <span class="form-hint">{{ $t('عدد بالاتر = شانس بیشتر نمایش در جایگاه انتخابی.') }}</span>
          </div>
        </div>

        <div v-if="form.placement === 'topbar' || form.placement === 'footer'" class="form-field">
          <label>{{ $t('متن تبلیغ') }}</label>
          <textarea v-model="form.text" class="form-control" rows="2" maxlength="60" :placeholder="$t('متن کوتاه تبلیغ...')"></textarea>
          <span class="form-hint">{{ $t('حداکثر ۶۰ کاراکتر - تک‌خطی روی موبایل') }} · {{ fa(form.text.length) }}/۶۰</span>
        </div>

        <div class="form-field">
          <label>{{ $t('تصویر تبلیغ') }}</label>
          <div class="media-note">
            <ImageIcon :size="13" />
            <span>{{ $t('آدرس تصویر را دستی وارد کنید یا از کتابخانه مدیا کپی کنید؛ همچنین می‌توانید فایل جدید بارگذاری کنید (عمومی).') }}</span>
          </div>
          <input v-model.trim="form.image_url" class="form-control" dir="ltr" placeholder="/media-assets/asset-... یا https://..." />
          <div class="media-upload-row">
            <AppFileInput v-model="uploadFile" accept="image/*" compact :placeholder="$t('انتخاب فایل تصویر')" class="media-file" />
            <button type="button" class="btn btn-outline btn-sm" :disabled="!uploadFile || uploading" @click="uploadImage">
              <InlineLoader v-if="uploading" :px="13" />
              <UploadCloud v-else :size="14" />
              {{ $t('بارگذاری و درج آدرس') }}
            </button>
          </div>
          <img v-if="form.image_url" :src="absUrl(form.image_url)" class="media-preview" alt="" />
        </div>

        <div v-if="form.placement === 'video'" class="form-field">
          <label>{{ $t('ویدیو تبلیغ') }}</label>
          <input v-model.trim="form.video_url" class="form-control" dir="ltr" placeholder="/media-assets/... .mp4 یا https://..." />
          <span class="form-hint">{{ $t('اگر خالی باشد، تصویر تبلیغ با مدت مشخص‌شده نمایش داده می‌شود.') }}</span>
        </div>

        <div class="form-field">
          <label>{{ $t('لینک مقصد') }} <span class="required">*</span></label>
          <input v-model.trim="form.target_url" class="form-control" dir="ltr" placeholder="https://..." />
          <span class="form-hint">{{ $t('کاربر با کلیک روی تبلیغ به این آدرس هدایت می‌شود.') }}</span>
        </div>

        <div v-if="isPageFilteredPlacement(form.placement)" class="form-field">
          <label>{{ $t('صفحات نمایش') }}</label>
          <div class="page-checks">
            <AppCheckbox
              v-for="p in pageOptions"
              :key="p.key"
              :model-value="form.pages.includes(p.key)"
              :label="p.label"
              @update:model-value="togglePage(p.key)"
            />
          </div>
          <span class="form-hint">{{ $t('باکس داخلی فقط در صفحات انتخاب‌شده نمایش داده می‌شود.') }}</span>
        </div>

        <div class="schedule-box">
          <div class="schedule-head">
            <Clock :size="14" />
            <b>{{ $t('زمان‌بندی نمایش') }}</b>
          </div>

          <div class="form-grid-two">
            <div class="form-field">
              <DualCalendarDateTime v-model="form.starts_at" clearable :label="$t('شروع نمایش')" />
            </div>
            <div class="form-field">
              <DualCalendarDateTime v-model="form.ends_at" clearable :label="$t('پایان نمایش')" />
            </div>
          </div>

          <div class="form-field">
            <label>{{ $t('روزهای هفته') }}</label>
            <div class="day-chips">
              <button
                v-for="d in WEEK_DAYS"
                :key="d.value"
                type="button"
                class="day-chip"
                :class="{ on: form.days_of_week.includes(d.value) }"
                @click="toggleDay(d.value)"
              >{{ d.label }}</button>
            </div>
            <span class="form-hint">{{ $t('هیچ روزی انتخاب نشود = همه روزهای هفته.') }}</span>
          </div>

          <div class="form-field">
            <label>{{ $t('بازه ساعت نمایش') }}</label>
            <div class="hour-pair">
              <AppSelect v-model="form.hour_start" :options="hourOptions" clearable :searchable="false" :placeholder="$t('از ساعت')" />
              <AppSelect v-model="form.hour_end" :options="hourOptions" clearable :searchable="false" :placeholder="$t('تا ساعت')" />
            </div>
            <span class="form-hint">{{ $t('به وقت تهران · خالی بماند = همه ساعات') }}</span>
          </div>

          <div v-if="form.placement === 'video'" class="form-grid-two">
            <div class="form-field">
              <label>{{ $t('مدت نمایش تصویر (ثانیه)') }}</label>
              <input v-model.number="form.image_duration_seconds" class="form-control" type="number" min="3" max="30" dir="ltr" />
              <span class="form-hint">{{ $t('بین ۳ تا ۳۰ ثانیه — وقتی ویدیو ندارید.') }}</span>
            </div>
            <div class="form-field">
              <label>{{ $t('دکمه رد بعد از (ثانیه)') }}</label>
              <input v-model.number="form.skip_after_seconds" class="form-control" type="number" min="0" max="30" dir="ltr" />
              <span class="form-hint">{{ $t('بین ۰ تا ۳۰ ثانیه · ۰ = امکان رد ندارد.') }}</span>
            </div>
          </div>
        </div>

        <div class="active-row">
          <AppSwitch v-model="form.active" :label="$t('کمپین فعال باشد')" />
        </div>
      </div>

      <template #footer>
        <button class="btn btn-quiet" @click="editorOpen = false">{{ $t('انصراف') }}</button>
        <button class="btn btn-primary" :disabled="saving" @click="save">
          <InlineLoader v-if="saving" :px="14" />
          {{ saving ? $t('در حال ذخیره...') : $t('ذخیره کمپین') }}
        </button>
      </template>
    </AppModal>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { BarChart3, Clock, ExternalLink, Eye, Image as ImageIcon, Megaphone, MousePointerClick, Pencil, Plus, RefreshCw, Trash2, UploadCloud } from 'lucide-vue-next'
import { api, apiBase, askConfirm, endpoints, formatDateOnly, notify } from '../api/client'
import { t } from '../i18n'
import { useAction } from '../composables/useAction'
import AppModal from '../components/ui/AppModal.vue'
import AppSelect from '../components/ui/AppSelect.vue'
import AppSwitch from '../components/ui/AppSwitch.vue'
import AppCheckbox from '../components/ui/AppCheckbox.vue'
import AppFileInput from '../components/ui/AppFileInput.vue'
import AppPagination from '../components/ui/AppPagination.vue'
import DualCalendarDateTime from '../components/ui/DualCalendarDateTime.vue'
import InlineLoader from '../components/ui/InlineLoader.vue'
import EmptyState from '../components/EmptyState.vue'

type AnyRecord = Record<string, any>

/* ─── helpers ─── */
const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹'
function fa(value: number | string | null | undefined): string {
  return String(value ?? 0).replace(/\d/g, (d) => FA_DIGITS[Number(d)] ?? d)
}
function ctrLabel(ctr: any): string {
  const n = Number(ctr)
  if (!Number.isFinite(n) || n <= 0) return '۰٪'
  const fixed = n >= 100 ? n.toFixed(0) : n.toFixed(2).replace(/\.?0+$/, '')
  return `${fa(fixed).replace('.', '٫')}٪`
}
function truncUrl(url: any): string {
  const s = String(url || '').replace(/^https?:\/\//i, '')
  return s.length > 42 ? `${s.slice(0, 42)}…` : s
}
function absUrl(url?: string | null): string {
  if (!url) return ''
  return /^https?:/i.test(url) ? url : `${apiBase}${url}`
}
function idOf(row: AnyRecord | null | undefined): string {
  return String(row?.external_id || row?.id || '')
}

/* ─── catalogues ─── */
const PLACEMENTS = ['topbar', 'footer', 'inline', 'video', 'home_inline', 'products_inline', 'intel_inline', 'community_inline', 'profile_inline', 'learning_inline'] as const
function placementLabel(placement: any): string {
  const key = String(placement || '')
  if (key === 'topbar') return t('نوار بالا')
  if (key === 'footer') return t('فوتر')
  if (key === 'inline') return t('باکس داخلی')
  if (key === 'video') return t('پیش‌پخش ویدیو · عمومی')
  const pageNames: Record<string, string> = {
    home_inline: t('باکس صفحه اصلی'), products_inline: t('باکس صفحه محصول'),
    intel_inline: t('باکس صفحه Intel'), community_inline: t('باکس کامیونیتی'),
    profile_inline: t('باکس پروفایل'), learning_inline: t('باکس آموزش')
  }
  return pageNames[key] || key || '—'
}
function placementClass(placement: any): string {
  const key = String(placement || '')
  if (key === 'topbar') return 'chip-cyan'
  if (key === 'footer') return 'chip-amber'
  if (key === 'video') return 'chip-green'
  return 'chip-accent'
}
const placementOptions = PLACEMENTS.map((value) => ({ value, label: placementLabel(value) }))
function isInlinePlacement(value: unknown): boolean { return value === 'inline' || String(value || '').endsWith('_inline') }
function isPageFilteredPlacement(value: unknown): boolean { return value === 'inline' || value === 'video' }
const designOptions = [1, 2, 3, 4].map((n) => ({ value: n, label: t(`طرح ${fa(n)}`) }))
const pageOptions = [
  { key: 'home', label: t('خانه') },
  { key: 'products', label: t('محصولات') },
  { key: 'download', label: t('دانلود') },
  { key: 'learning', label: t('آموزش') },
  { key: 'community', label: t('انجمن') },
  { key: 'intel', label: 'Intel' }
]
const WEEK_DAYS = [
  { value: 1, label: t('دوشنبه') },
  { value: 2, label: t('سه‌شنبه') },
  { value: 3, label: t('چهارشنبه') },
  { value: 4, label: t('پنج‌شنبه') },
  { value: 5, label: t('جمعه') },
  { value: 6, label: t('شنبه') },
  { value: 7, label: t('یکشنبه') }
]
const hourOptions = Array.from({ length: 24 }, (_, h) => ({
  value: h,
  label: `${fa(String(h).padStart(2, '0'))}:۰۰`
}))

function hourLabel(hour: number | null | undefined): string {
  if (hour == null || !Number.isFinite(Number(hour))) return ''
  return `${fa(String(Number(hour)).padStart(2, '0'))}:۰۰`
}

function scheduleSummary(c: AnyRecord): string {
  const parts: string[] = []
  const from = c.starts_at ? formatDateOnly(c.starts_at) : ''
  const to = c.ends_at ? formatDateOnly(c.ends_at) : ''
  if (from && to) parts.push(`${from} ${t('تا')} ${to}`)
  else if (from) parts.push(`${t('از')} ${from}`)
  else if (to) parts.push(`${t('تا')} ${to}`)
  else parts.push(t('همیشه'))

  const days = Array.isArray(c.days_of_week) ? c.days_of_week.map(Number).filter(Number.isFinite) : []
  if (!days.length || days.length >= 7) parts.push(t('همه روزها'))
  else {
    const labels = days.slice().sort((a, b) => a - b).map((d) => WEEK_DAYS.find((w) => w.value === d)?.label || String(d))
    parts.push(labels.join('، '))
  }

  if (c.hour_start != null || c.hour_end != null) {
    const start = c.hour_start != null ? hourLabel(c.hour_start) : t('ابتدای روز')
    const end = c.hour_end != null ? hourLabel(c.hour_end) : t('انتهای روز')
    parts.push(`${start} ${t('تا')} ${end}`)
  }
  return parts.join(' · ')
}

/* ─── placement switches (GET/PUT /v1/admin/ads/placement-config) ─── */
type PlacementKey = typeof PLACEMENTS[number]
interface PlacementCard {
  key: PlacementKey
  label: string
  hint: string
  enabled: boolean
  live_count: number
}
const PLACEMENT_META: { key: PlacementKey; label: string; hint: string }[] = [
  { key: 'topbar', label: t('نوار بالا'), hint: t('نوار متحرک بالای همه صفحات سایت') },
  { key: 'footer', label: t('فوتر'), hint: t('نوار تبلیغ پایین صفحات') },
  { key: 'inline', label: t('باکس داخلی عمومی'), hint: t('جایگاه سازگار با کمپین‌های قدیمی و فیلتر صفحات') },
  { key: 'video', label: t('پیش‌پخش ویدیو'), hint: t('جایگاه عمومی پیش‌پخش ویدیو؛ قابل محدودکردن به صفحه') },
  { key: 'home_inline', label: t('صفحه اصلی'), hint: t('نمایش مستقل تبلیغ داخل صفحه اصلی') },
  { key: 'products_inline', label: t('صفحات محصول'), hint: t('نمایش مستقل تبلیغ در جزئیات محصول') },
  { key: 'intel_inline', label: t('صفحات Intel'), hint: t('نمایش مستقل تبلیغ در فهرست و مطلب Intel') },
  { key: 'community_inline', label: t('کامیونیتی'), hint: t('جایگاه اختصاصی محتوای کامیونیتی') },
  { key: 'profile_inline', label: t('پروفایل کاربر'), hint: t('جایگاه اختصاصی پروفایل‌های عمومی') },
  { key: 'learning_inline', label: t('آموزش محصول'), hint: t('جایگاه اختصاصی صفحات آموزش') }
]
const placementCards = ref<PlacementCard[]>(PLACEMENT_META.map((meta) => ({ ...meta, enabled: false, live_count: 0 })))
const placementsLoading = ref(false)
const placementSaving = ref<PlacementKey | null>(null)

async function loadPlacements() {
  placementsLoading.value = true
  try {
    const data = await api.get<AnyRecord>(endpoints.adminAdsPlacementConfig)
    const map: AnyRecord = data?.placements || {}
    placementCards.value = PLACEMENT_META.map((meta) => {
      const row: AnyRecord = map[meta.key] || {}
      return { ...meta, enabled: !!row.enabled, live_count: Number(row.live_count ?? 0) }
    })
  } catch (e: any) {
    notify(e?.message || t('خطا در دریافت جایگاه‌های تبلیغ'), 'error')
  } finally {
    placementsLoading.value = false
  }
}

async function togglePlacement(card: PlacementCard) {
  if (placementSaving.value) return
  const previous = card.enabled
  const next = !previous
  card.enabled = next
  placementSaving.value = card.key
  try {
    const body: Record<string, boolean> = {}
    for (const c of placementCards.value) body[c.key] = c.enabled
    const data = await api.put<AnyRecord>(endpoints.adminAdsPlacementConfig, body)
    const map: AnyRecord = data?.placements || {}
    for (const c of placementCards.value) {
      const row: AnyRecord = map[c.key] || {}
      c.enabled = row.enabled == null ? c.enabled : !!row.enabled
      c.live_count = Number(row.live_count ?? c.live_count)
    }
    notify(next ? t('جایگاه تبلیغ فعال شد.') : t('جایگاه تبلیغ خاموش شد.'))
  } catch (e: any) {
    card.enabled = previous
    notify(e?.message || t('خطا در ذخیره جایگاه تبلیغ'), 'error')
  } finally {
    placementSaving.value = null
  }
}

/* ─── campaigns list ─── */
const tab = ref<'campaigns' | 'stats'>('campaigns')
const campaigns = ref<AnyRecord[]>([])
const total = ref(0)
const page = ref(0)
const size = ref(20)
const loading = ref(true)

async function load() {
  loading.value = true
  try {
    const data = await api.get<AnyRecord>(`${endpoints.adminAds}?page=${page.value}&size=${size.value}`)
    campaigns.value = Array.isArray(data?.items) ? data.items : []
    total.value = Number(data?.total ?? campaigns.value.length)
  } catch (e: any) {
    notify(e?.message || t('خطا در دریافت کمپین‌ها'), 'error')
  } finally {
    loading.value = false
  }
}

/* active toggle (PATCH) */
const { loading: toggling, run: runToggle } = useAction(async (row: AnyRecord, next: boolean) => {
  await api.patch(endpoints.adminAd(idOf(row)), { active: next })
  row.active = next
  notify(next ? t('کمپین فعال شد.') : t('کمپین غیرفعال شد.'))
})
function toggleActive(row: AnyRecord) {
  void runToggle(row, !row.active).catch((e: any) => notify(e?.message || t('خطا'), 'error'))
}

/* delete */
const { loading: deleting, run: runDelete } = useAction(async (row: AnyRecord) => {
  await api.delete(endpoints.adminAd(idOf(row)))
  notify(t('کمپین حذف شد.'))
  await load()
})
async function removeCampaign(row: AnyRecord) {
  if (!await askConfirm(t('این کمپین تبلیغاتی برای همیشه حذف می‌شود. ادامه می‌دهید؟'), t('حذف کمپین'), t('حذف'))) return
  void runDelete(row).catch((e: any) => notify(e?.message || t('خطا'), 'error'))
}

/* ─── editor ─── */
const editorOpen = ref(false)
const editing = ref<AnyRecord | null>(null)
const uploadFile = ref<File | null>(null)

const blankForm = (): AnyRecord => ({
  name: '',
  placement: 'inline',
  design_variant: 1,
  priority: 0,
  text: '',
  image_url: '',
  video_url: '',
  target_url: '',
  pages: [] as string[],
  starts_at: null as string | null,
  ends_at: null as string | null,
  days_of_week: [] as number[],
  hour_start: null as number | null,
  hour_end: null as number | null,
  image_duration_seconds: 6,
  skip_after_seconds: 5,
  active: true
})
const form = ref<AnyRecord>(blankForm())

function openCreate() {
  editing.value = null
  form.value = blankForm()
  uploadFile.value = null
  editorOpen.value = true
}

function openEdit(row: AnyRecord) {
  editing.value = row
  form.value = {
    name: String(row.name || ''),
    placement: String(row.placement || 'inline'),
    design_variant: Number(row.design_variant || 1) || 1,
    priority: Number(row.priority || 0),
    text: String(row.text || ''),
    image_url: String(row.image_url || ''),
    video_url: String(row.video_url || ''),
    target_url: String(row.target_url || ''),
    pages: Array.isArray(row.pages) ? row.pages.map(String) : [],
    starts_at: row.starts_at || null,
    ends_at: row.ends_at || null,
    days_of_week: Array.isArray(row.days_of_week) ? row.days_of_week.map(Number).filter(Number.isFinite) : [],
    hour_start: row.hour_start != null && Number.isFinite(Number(row.hour_start)) ? Number(row.hour_start) : null,
    hour_end: row.hour_end != null && Number.isFinite(Number(row.hour_end)) ? Number(row.hour_end) : null,
    image_duration_seconds: Number(row.image_duration_seconds || 6),
    skip_after_seconds: Number(row.skip_after_seconds ?? 5),
    active: !!row.active
  }
  uploadFile.value = null
  editorOpen.value = true
}

function togglePage(key: string) {
  const idx = form.value.pages.indexOf(key)
  if (idx >= 0) form.value.pages.splice(idx, 1)
  else form.value.pages.push(key)
}
function toggleDay(day: number) {
  const idx = form.value.days_of_week.indexOf(day)
  if (idx >= 0) form.value.days_of_week.splice(idx, 1)
  else form.value.days_of_week.push(day)
}

/* upload ad image into the public media library, then fill the URL field */
const { loading: uploading, run: runUpload } = useAction(async () => {
  const file = uploadFile.value
  if (!file) return
  const fd = new FormData()
  fd.append('file', file)
  const uploaded = await api.upload<AnyRecord>(endpoints.adminMedia({
    mode: 'media',
    access: 'public',
    title: file.name.replace(/\.[^.]+$/, '').slice(0, 120) || 'ad-asset'
  }), fd)
  const url = String(uploaded?.url || '')
  if (!url) throw new Error(t('آدرس فایل بارگذاری‌شده برگشت داده نشد.'))
  form.value.image_url = url
  uploadFile.value = null
  notify(t('تصویر بارگذاری شد و آدرس آن در فیلد قرار گرفت.'))
})
function uploadImage() {
  if (!uploadFile.value) {
    notify(t('ابتدا فایل تصویر را انتخاب کنید.'), 'error')
    return
  }
  void runUpload().catch((e: any) => notify(e?.message || t('خطا در بارگذاری تصویر'), 'error'))
}

function clampInt(value: any, min: number, max: number, fallback: number): number {
  const n = Number(value)
  if (!Number.isFinite(n)) return fallback
  return Math.min(max, Math.max(min, Math.round(n)))
}

function buildBody(): AnyRecord {
  const isInline = isInlinePlacement(form.value.placement)
  const isVideo = form.value.placement === 'video'
  return {
    name: String(form.value.name || '').trim(),
    placement: form.value.placement,
    design_variant: isInline ? clampInt(form.value.design_variant, 1, 4, 1) : null,
    priority: clampInt(form.value.priority, 0, 100, 0),
    text: String(form.value.text || '').trim() || null,
    image_url: String(form.value.image_url || '').trim() || null,
    video_url: isVideo ? (String(form.value.video_url || '').trim() || null) : null,
    target_url: String(form.value.target_url || '').trim(),
    pages: isPageFilteredPlacement(form.value.placement) ? form.value.pages.slice() : [],
    starts_at: form.value.starts_at || null,
    ends_at: form.value.ends_at || null,
    days_of_week: form.value.days_of_week.slice().sort((a: number, b: number) => a - b),
    hour_start: form.value.hour_start != null ? Number(form.value.hour_start) : null,
    hour_end: form.value.hour_end != null ? Number(form.value.hour_end) : null,
    image_duration_seconds: isVideo ? clampInt(form.value.image_duration_seconds, 3, 30, 6) : null,
    skip_after_seconds: isVideo ? clampInt(form.value.skip_after_seconds, 0, 30, 5) : null,
    active: !!form.value.active
  }
}

const { loading: saving, run: runSave } = useAction(async () => {
  const wasEditing = !!editing.value
  const body = buildBody()
  if (wasEditing && editing.value) await api.put(endpoints.adminAd(idOf(editing.value)), body)
  else await api.post(endpoints.adminAds, body)
  editorOpen.value = false
  notify(t('کمپین ذخیره شد.'))
  await load()
})
function save() {
  if (!String(form.value.name || '').trim()) {
    notify(t('نام کمپین الزامی است.'), 'error')
    return
  }
  if (!String(form.value.target_url || '').trim()) {
    notify(t('لینک مقصد الزامی است.'), 'error')
    return
  }
  if (form.value.placement === 'video' && !String(form.value.image_url || '').trim() && !String(form.value.video_url || '').trim()) {
    notify(t('برای پیش‌پخش ویدیو، تصویر یا ویدیوی تبلیغ الزامی است.'), 'error')
    return
  }
  void runSave().catch((e: any) => notify(e?.message || t('خطا در ذخیره کمپین'), 'error'))
}

/* ─── tab 2: stats ─── */
const selectedId = ref<string | null>(null)
const detail = ref<AnyRecord | null>(null)
const detailLoading = ref(false)

const campaignOptions = computed(() =>
  campaigns.value.map((c) => ({
    value: idOf(c),
    label: String(c.name || t('بی‌نام')),
    hint: placementLabel(c.placement)
  }))
)

const intelRows = computed<AnyRecord[]>(() =>
  Array.isArray(detail.value?.intel_breakdown) ? detail.value.intel_breakdown : []
)

const detailBars = computed(() => {
  const d = detail.value || {}
  const views = Number(d.views || 0)
  const unique = Number(d.unique_viewers || 0)
  const clicks = Number(d.clicks || 0)
  const max = Math.max(views, unique, clicks, 1)
  return [
    { key: 'views', label: t('نمایش'), value: views, pct: Math.round((views / max) * 100), tone: 'tone-accent' },
    { key: 'unique', label: t('بازدیدکننده یکتا'), value: unique, pct: Math.round((unique / max) * 100), tone: 'tone-cyan' },
    { key: 'clicks', label: t('کلیک'), value: clicks, pct: Math.round((clicks / max) * 100), tone: 'tone-green' }
  ]
})

function selectTab(name: 'campaigns' | 'stats') {
  tab.value = name
  if (name === 'stats' && !selectedId.value && campaigns.value.length) {
    selectedId.value = idOf(campaigns.value[0])
  }
}

async function loadDetail() {
  if (!selectedId.value) {
    detail.value = null
    return
  }
  detailLoading.value = true
  try {
    detail.value = await api.get<AnyRecord>(endpoints.adminAd(selectedId.value))
  } catch (e: any) {
    notify(e?.message || t('خطا در دریافت آمار کمپین'), 'error')
    detail.value = null
  } finally {
    detailLoading.value = false
  }
}

watch(selectedId, () => { void loadDetail() })

onMounted(() => {
  void load()
  void loadPlacements()
})
</script>

<style scoped>
/* ─── placement switches ─── */
.placements-panel { display: grid; gap: 14px; padding: 17px 18px; }
.placements-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.placements-head h2 { margin: 7px 0 0; font-size: 15px; color: #eef3f8; }
.placements-head p { margin: 5px 0 0; color: #8fa0b3; font-size: 10.5px; line-height: 1.9; }
.placements-head .eyebrow { color: #c8f169; }
.placements-saving { flex: none; }
.placements-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(215px, 1fr)); gap: 11px; }
.placement-card {
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  padding: 14px 15px; border: 1px solid rgba(177, 199, 220, .12); border-radius: 15px;
  background: rgba(255, 255, 255, .02); transition: border-color .18s, background .18s;
}
.placement-card.on { border-color: rgba(200, 241, 105, .38); background: rgba(200, 241, 105, .05); }
.placement-copy { display: grid; gap: 4px; min-width: 0; }
.placement-copy b { color: #eef3f8; font-size: 12px; }
.placement-copy small { color: #7d8ea1; font-size: 9.5px; line-height: 1.7; }
.placement-live { width: fit-content; gap: 5px; font-size: 9px; }
.placement-skel { height: 92px; border-radius: 15px; }

.ads-toolbar { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.toolbar-spacer { flex: 1; }

.row-sub { display: block; margin-top: 3px; color: #697789; font-size: 9px; direction: ltr; text-align: start; }
.mono { font-family: ui-monospace, monospace; letter-spacing: .4px; }

.stat-cell { display: grid; gap: 3px; font-size: 11px; color: #aebccd; white-space: nowrap; }
.stat-cell span { display: inline-flex; align-items: center; gap: 5px; }
.stat-cell .ctr, .ctr { color: #c8f169; font-weight: 800; }

.sched-cell { display: inline-block; max-width: 230px; font-size: 10.5px; color: #8fa0b3; line-height: 1.9; white-space: normal; }

.row-actions-cell { display: flex; align-items: center; gap: 5px; justify-content: flex-end; }
.row-delete { color: #f4b3bb; }
.row-delete:hover { color: #ed929d; }

.table-wrap { overflow-x: auto; }

.ads-skeletons { display: grid; gap: 9px; }
.ads-skeleton-row { height: 58px; }

/* ─── stats tab ─── */
.stats-picker { display: flex; align-items: flex-end; gap: 12px; padding: 16px 18px; flex-wrap: wrap; }
.stats-picker-field { flex: 1; min-width: 230px; display: grid; gap: 7px; }
.stats-picker-field label { font-size: 11px; font-weight: 800; color: rgba(200, 209, 222, .75); }

.detail-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.detail-head b { font-size: 14px; }
.detail-head small { display: block; margin-top: 3px; color: #8fa0b3; font-size: 10px; }

.metric-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 12px; }
.metric-card { display: grid; gap: 8px; padding: 16px 18px; border: 1px solid rgba(177, 199, 220, .12); border-radius: 15px; background: linear-gradient(160deg, rgba(21, 30, 43, .92), rgba(17, 23, 34, .92)); }
.metric-value { font-size: clamp(20px, 3vw, 27px); font-weight: 900; color: #eef3f8; font-variant-numeric: tabular-nums; }
.metric-card small { color: #8fa0b3; font-size: 10px; }
.metric-ctr .metric-value { color: #c8f169; }

.bars-panel { display: grid; gap: 13px; padding: 18px; }
.bars-panel header b { font-size: 13px; }
.bar-row { display: grid; grid-template-columns: 118px 1fr 92px; align-items: center; gap: 10px; }
.bar-label { color: #8fa0b3; font-size: 10.5px; }
.bar-track { height: 9px; border-radius: 99px; background: rgba(177, 199, 220, .09); overflow: hidden; }
.bar-fill { display: block; height: 100%; border-radius: 99px; min-width: 2px; }
.bar-fill.tone-accent { background: linear-gradient(90deg, #a9d94a, #c8f169); }
.bar-fill.tone-cyan { background: linear-gradient(90deg, #5db6ca, #8ed6e7); }
.bar-fill.tone-green { background: linear-gradient(90deg, #5cba97, #7ed4b0); }
.bar-value { font-size: 11px; color: #eef3f8; font-variant-numeric: tabular-nums; white-space: nowrap; }

.intel-section { display: grid; gap: 12px; }
.section-kicker h3 { margin: 8px 0 4px; font-size: 15px; }
.section-kicker p { margin: 0; color: #8fa0b3; font-size: 11px; line-height: 2; }
.intel-link { display: inline-flex; align-items: center; gap: 5px; color: #8ed6e7; text-decoration: none; font-weight: 700; }
.intel-link:hover { text-decoration: underline; }

.stats-skeleton { display: grid; gap: 12px; }
.stats-skeleton-cards { height: 110px; }
.stats-skeleton-bars { height: 170px; }

/* ─── editor ─── */
.ads-form { display: grid; gap: 16px; }

.media-note { display: flex; align-items: center; gap: 7px; margin: 2px 0 8px; padding: 9px 11px; border: 1px solid rgba(142, 214, 231, .18); border-radius: 10px; background: rgba(142, 214, 231, .05); color: #8fa0b3; font-size: 10.5px; line-height: 1.9; }
.media-note svg { flex: none; color: #8ed6e7; }
.media-upload-row { display: flex; align-items: center; gap: 9px; margin-top: 8px; flex-wrap: wrap; }
.media-file { flex: 1; min-width: 200px; }
.media-preview { margin-top: 10px; max-width: 100%; max-height: 150px; border-radius: 10px; border: 1px solid rgba(177, 199, 220, .14); }

.page-checks { display: flex; flex-wrap: wrap; gap: 8px 18px; }

.schedule-box { display: grid; gap: 14px; padding: 15px; border: 1px solid rgba(177, 199, 220, .12); border-radius: 13px; background: rgba(13, 20, 29, .5); }
.schedule-head { display: flex; align-items: center; gap: 7px; color: #c8f169; font-size: 12px; }
.day-chips { display: flex; flex-wrap: wrap; gap: 7px; }
.day-chip { padding: 7px 12px; border: 1px solid rgba(177, 199, 220, .16); border-radius: 9px; background: rgba(13, 20, 29, .7); color: #aebccd; font-size: 10.5px; font-weight: 700; font-family: inherit; cursor: pointer; transition: border-color .16s, background .16s, color .16s; }
.day-chip:hover { border-color: rgba(200, 241, 105, .4); }
.day-chip.on { border-color: rgba(200, 241, 105, .65); background: rgba(200, 241, 105, .13); color: #dff6a8; }

.hour-pair { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.active-row { display: flex; align-items: center; }

@media (max-width: 760px) {
  .placements-grid { grid-template-columns: 1fr 1fr; }
  .placement-card { flex-direction: column; align-items: stretch; gap: 10px; }
  .placement-card .app-switch { align-self: flex-start; }
  .bar-row { grid-template-columns: 86px 1fr 60px; }
  .sched-cell { max-width: 168px; }
  .stats-picker { flex-direction: column; align-items: stretch; }
  .hour-pair { grid-template-columns: 1fr; }
  .row-actions-cell { justify-content: flex-start; }
}

@media (max-width: 430px) {
  .placements-grid { grid-template-columns: 1fr; }
}
</style>
