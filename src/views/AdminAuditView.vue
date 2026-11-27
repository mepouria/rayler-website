<template>
  <div class="view-stack audit-page">
    <SectionHeading :eyebrow="$t('SECURITY & AUDIT')" :title="$t('گزارش فعالیت‌ها')" :description="$t('رویدادهای مدیریتی را با فیلترهای دقیق بررسی و برای ممیزی خروجی بگیرید.')" />

    <section class="content-panel liquid-glass audit-filter-panel">
      <div class="panel-heading">
        <div>
          <span class="eyebrow">EVENT EXPLORER</span>
          <h2>{{ $t('جست‌وجو و پالایش رویدادها') }}</h2>
          <p>{{ $t('فیلترها روی سرور اعمال می‌شوند و تمام صفحات نتیجه را پوشش می‌دهند.') }}</p>
        </div>
        <div class="audit-total"><b dir="ltr">{{ total.toLocaleString('en-US') }}</b><small>{{ $t('رویداد ثبت‌شده') }}</small></div>
      </div>
      <form class="audit-filters" @submit.prevent="applyFilters">
        <label class="audit-filter-field audit-search">
          <span>{{ $t('جست‌وجوی عمومی') }}</span>
          <div class="search-field">
            <Search :size="15"/>
            <input v-model.trim="query" type="search" :placeholder="$t('شناسه، جزئیات، رویداد یا شناسه پیگیری...')">
          </div>
        </label>
        <label class="audit-filter-field">
          <span>{{ $t('نوع رویداد') }}</span>
          <AppSelect v-model="action" :options="actionOptions" :placeholder="$t('همه رویدادها')" clearable/>
        </label>
        <label class="audit-filter-field">
          <span>{{ $t('شناسه عامل') }}</span>
          <input v-model.trim="actor" class="form-control" dir="ltr" :placeholder="$t('شناسه مدیر')" />
        </label>
        <label class="audit-filter-field">
          <span>{{ $t('نوع هدف') }}</span>
          <input v-model.trim="target" class="form-control" dir="ltr" :placeholder="$t('مثلاً product / account')" />
        </label>
        <DualCalendarDateTime v-model="from" :label="$t('از تاریخ و ساعت')" clearable />
        <DualCalendarDateTime v-model="to" :label="$t('تا تاریخ و ساعت')" clearable />
        <div class="audit-filter-actions">
          <button class="btn btn-outline" type="button" @click="clearFilters"><RefreshCw :size="15"/> {{ $t('پاک‌کردن فیلترها') }}</button>
          <button class="btn btn-primary" type="submit" :disabled="loading"><Search :size="15"/> {{ $t('اعمال فیلترها') }}</button>
        </div>
      </form>
    </section>

    <LoadingState v-if="loading" />
    <section v-else-if="events.length" class="table-panel audit-table-panel">
      <div class="audit-table-head">
        <div>
          <b>{{ $t('نتایج گزارش') }}</b>
          <small>{{ $t('نمایش {from} تا {to} از {total}', { from: (offset + 1).toLocaleString('en-US'), to: Math.min(offset + limit, total).toLocaleString('en-US'), total: total.toLocaleString('en-US') }) }}</small>
        </div>
        <div class="audit-export-actions">
          <button class="btn btn-outline btn-xs" @click="exportCsv"><Download :size="13"/> {{ $t('خروجی CSV این صفحه') }}</button>
          <button class="btn btn-outline btn-xs" @click="exportJson"><FileJson :size="13"/> JSON</button>
        </div>
      </div>
      <div class="table-wrap audit-table-wrap">
        <table class="data-table audit-table">
          <thead>
            <tr>
              <th>{{ $t('زمان') }}</th>
              <th>{{ $t('رویداد') }}</th>
              <th>{{ $t('عامل') }}</th>
              <th>{{ $t('هدف') }}</th>
              <th>{{ $t('شناسه پیگیری') }}</th>
              <th class="audit-detail-head">{{ $t('جزئیات') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="e in events" :key="e.id || e.externalId">
              <td data-label="زمان"><span class="audit-date">{{ formatDate(e.createdAt || e.created_at) }}</span></td>
              <td data-label="رویداد"><span class="audit-action-pill">{{ e.action }}</span></td>
              <td data-label="عامل"><span class="audit-primary">{{ e.actorType || 'admin' }}</span><small class="table-sub mono">{{ e.actorId || '—' }}</small></td>
              <td data-label="هدف"><span class="audit-primary">{{ e.targetType }}</span><small class="table-sub mono">{{ e.targetId || '—' }}</small></td>
              <td data-label="شناسه پیگیری"><code class="audit-correlation">{{ e.correlationId || '—' }}</code></td>
              <td class="audit-detail-cell" data-label="جزئیات"><button class="btn btn-quiet btn-xs" @click="selected = e"><Eye :size="13"/> {{ $t('مشاهده جزئیات') }}</button></td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="audit-pagination">
        <span>{{ total.toLocaleString('en-US') }} {{ $t('رویداد') }}</span>
        <div>
          <button class="btn btn-outline btn-xs" :disabled="offset === 0" @click="offset = Math.max(0, offset - limit); load()">{{ $t('قبلی') }}</button>
          <button class="btn btn-outline btn-xs" :disabled="offset + limit >= total" @click="offset += limit; load()">{{ $t('بعدی') }}</button>
        </div>
      </div>
    </section>
    <EmptyState v-else :title="$t('رویدادی ثبت نشده')" :description="$t('فیلترها را تغییر دهید یا پس از انجام عملیات مدیریتی دوباره بررسی کنید.')" :icon="ScrollText" />

    <AppModal :open="selected != null" :title="$t('جزئیات رویداد')" :subtitle="selected?.action || undefined" icon="shield" :width="720" @close="selected = null">
      <template v-if="selected">
        <div class="audit-meta-grid">
          <div><small>{{ $t('رویداد') }}</small><b class="mono">{{ selected.action }}</b></div>
          <div><small>{{ $t('زمان ثبت') }}</small><b>{{ formatDate(selected.createdAt || selected.created_at) }}</b></div>
          <div><small>{{ $t('عامل') }}</small><b>{{ selected.actorType }} · {{ selected.actorId || '—' }}</b></div>
          <div><small>{{ $t('هدف') }}</small><b>{{ selected.targetType }} · {{ selected.targetId || '—' }}</b></div>
          <div class="wide"><small>{{ $t('شناسه پیگیری') }}</small><b class="mono">{{ selected.correlationId || '—' }}</b></div>
        </div>
        <div class="audit-json-head"><b>{{ $t('داده‌های رویداد') }}</b><button class="btn btn-outline btn-xs" @click="copyDetails"><Copy :size="13"/> {{ $t('کپی JSON') }}</button></div>
        <pre class="json-view">{{ pretty(selected.detailsJson || selected.details_json) }}</pre>
      </template>
    </AppModal>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { Copy, Download, Eye, FileJson, RefreshCw, ScrollText, Search } from 'lucide-vue-next'
import { api, formatDate, notify } from '../api/client'
import { t } from '../i18n'
import SectionHeading from '../components/SectionHeading.vue'
import LoadingState from '../components/LoadingState.vue'
import EmptyState from '../components/EmptyState.vue'
import AppModal from '../components/ui/AppModal.vue'
import AppSelect from '../components/ui/AppSelect.vue'
import DualCalendarDateTime from '../components/ui/DualCalendarDateTime.vue'

const events = ref<any[]>([])
const loading = ref(true)
const query = ref('')
const action = ref<string | number | null>('')
const actor = ref('')
const target = ref('')
const from = ref<string | null>(null)
const to = ref<string | null>(null)
const offset = ref(0)
const limit = ref(50)
const total = ref(0)
const selected = ref<any>(null)

/**
 * Server-side audit action vocabulary, grouped for the filter select.
 * Free search is still available through the general query field.
 */
const AUDIT_ACTIONS: Record<string, string[]> = {
  [t('حساب کاربری')]: [
    'account_status_changed', 'account_banned', 'account_unbanned',
    'bad_sport_enabled', 'bad_sport_disabled', 'account_role_changed', 'ownership_transferred'
  ],
  [t('لایسنس')]: [
    'license_custom_created', 'license_revoked', 'license_suspended', 'license_reactivated',
    'license_seat_limit_changed', 'license_key_rotated', 'license_purchased_seats_changed',
    'license_extended', 'license_features_changed'
  ],
  [t('اعضای لایسنس')]: ['license_member_suspended', 'license_member_reactivated'],
  [t('فعال‌سازی دستگاه')]: ['license_activation_suspended', 'license_activation_reactivated'],
  [t('پلن‌ها')]: ['plan_created', 'plan_updated', 'plan_deleted'],
  [t('محصولات')]: [
    'product_created', 'product_updated', 'product_status_changed', 'product_deleted',
    'product_icon_uploaded', 'product_banner_uploaded', 'product_banner_removed'
  ],
  [t('انتشارها')]: ['release_published', 'release_status_changed', 'release_deleted'],
  [t('دسته‌بندی‌ها')]: [
    'game_category_created', 'game_category_updated', 'game_category_deleted', 'game_category_icon_uploaded'
  ]
}
const actionOptions = Object.entries(AUDIT_ACTIONS).flatMap(([group, actions]) =>
  actions.map((value) => ({ value, label: value, hint: group })))

function pretty(value: any) { try { return JSON.stringify(typeof value === 'string' ? JSON.parse(value) : value, null, 2) } catch { return String(value || '—') } }
function asIso(value: string) { return value ? new Date(value).toISOString() : '' }

async function load() {
  loading.value = true
  try {
    const params = new URLSearchParams({ limit: String(limit.value), offset: String(offset.value) })
    if (action.value) params.set('action', String(action.value))
    if (actor.value) params.set('actor', actor.value)
    if (target.value) params.set('target', target.value)
    if (query.value) params.set('q', query.value)
    if (from.value) params.set('from', asIso(from.value))
    if (to.value) params.set('to', asIso(to.value))
    const data = await api.get<any>(`/v1/admin/audit?${params}`)
    events.value = data?.items || []; total.value = Number(data?.total ?? events.value.length)
  } catch (error: any) { notify(error.message, 'error') }
  finally { loading.value = false }
}
function applyFilters() { offset.value = 0; void load() }
function clearFilters() {
  query.value = ''; action.value = ''; actor.value = ''; target.value = ''
  from.value = null; to.value = null; offset.value = 0; void load()
}
function download(name: string, content: string, type: string) { const blob = new Blob([content], { type }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = name; a.click(); URL.revokeObjectURL(url) }
function exportJson() { download('rayler-audit-page.json', JSON.stringify(events.value, null, 2), 'application/json;charset=utf-8') }
function csvCell(value: any) { return `"${String(value ?? '').replace(/"/g, '""')}"` }
function exportCsv() { const keys = ['createdAt','action','actorType','actorId','targetType','targetId','correlationId','detailsJson']; const rows = [keys, ...events.value.map(row => keys.map(key => row[key] ?? ''))]; download('rayler-audit-page.csv', '\uFEFF' + rows.map(row => row.map(csvCell).join(',')).join('\r\n'), 'text/csv;charset=utf-8') }
async function copyDetails() { try { await navigator.clipboard.writeText(pretty(selected.value?.detailsJson)); notify(t('JSON کپی شد')) } catch { notify(t('دسترسی به کلیپ‌بورد ممکن نیست.'), 'error') } }
onMounted(() => { void load() })
</script>

<style scoped>
.audit-filter-panel{padding:clamp(16px,2.4vw,25px)}
.audit-total{display:grid;gap:3px;text-align:end;flex:none}
.audit-total b{color:#c8f169;font-size:24px}
.audit-total small{color:var(--muted);font-size:9px}
.audit-filters{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
.audit-filter-field{display:grid;gap:7px;min-width:0;align-content:start}
.audit-filter-field>span{font-size:9.5px;font-weight:800;color:#aab7c7}
.audit-filter-field .form-control{width:100%;min-width:0;height:40px;font-size:11px}
.audit-filter-field .search-field{height:40px}
.audit-search{grid-column:1/-1}
.audit-filter-actions{grid-column:1/-1;display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;padding-top:3px}
.audit-filter-actions button{display:inline-flex;align-items:center;gap:7px}
.audit-table-panel{overflow:hidden}
.audit-table-head{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;padding:14px 16px;border-bottom:1px solid var(--line)}
.audit-table-head>div:first-child{display:grid;gap:4px}
.audit-table-head b{font-size:11px}
.audit-table-head small{font-size:9px;color:var(--muted)}
.audit-export-actions{display:flex;gap:6px;flex-wrap:wrap}
.audit-export-actions button{display:inline-flex;align-items:center;gap:6px}
.audit-table-wrap{max-height:620px;overflow:auto}
.data-table thead th{position:sticky;top:0;z-index:2;background:#131a26}
.data-table tbody tr:nth-child(even){background:rgba(255,255,255,.012)}
.data-table tbody tr:hover{background:rgba(200,241,105,.06)}
.audit-detail-head{text-align:end}
.audit-detail-cell{text-align:end}
.audit-date{font-size:10px;white-space:nowrap}
.audit-action-pill{display:inline-flex;padding:5px 8px;border:1px solid rgba(200,241,105,.18);border-radius:7px;background:rgba(200,241,105,.06);color:#c8f169;font:700 9px ui-monospace,monospace;direction:ltr;white-space:nowrap}
.audit-primary{font-size:10px}
.audit-correlation{display:inline-block;max-width:150px;overflow:hidden;color:var(--muted);font:9px ui-monospace,monospace;text-overflow:ellipsis;white-space:nowrap;direction:ltr}
.audit-pagination{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;padding:13px 16px;border-top:1px solid var(--line);color:var(--muted);font-size:10px}
.audit-pagination>div{display:flex;gap:6px}
.audit-meta-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;margin-bottom:15px}
.audit-meta-grid>div{display:grid;gap:5px;min-width:0;padding:10px;border:1px solid var(--line);border-radius:10px;background:rgba(255,255,255,.02)}
.audit-meta-grid small{color:var(--muted);font-size:9px}
.audit-meta-grid b{overflow-wrap:anywhere;font-size:10px;font-weight:600}
.audit-meta-grid .wide{grid-column:1/-1}
.audit-json-head{display:flex;justify-content:space-between;align-items:center;gap:10px;margin:12px 0 8px}
.audit-json-head b{font-size:10px}
.json-view{margin:0;padding:14px;border:1px solid var(--line);border-radius:12px;background:rgba(255,255,255,.02);color:#a9c5e8;font-size:10.5px;line-height:1.9;direction:ltr;text-align:left;max-height:55vh;overflow:auto}
.table-sub{display:block;margin-top:3px;color:var(--muted);font-size:9px}
.mono{direction:ltr;unicode-bidi:embed}
@media(max-width:850px){.audit-filters{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:700px){
  /* The audit table becomes stacked, labeled cards on phones. */
  .audit-table-wrap{overflow:visible;max-height:none}
  .audit-table-wrap .audit-table{min-width:0}
  .audit-table{display:block}
  .audit-table thead{display:none}
  .audit-table tbody{display:grid;gap:10px;padding:12px}
  .audit-table tbody tr{display:grid;gap:2px;border:1px solid var(--line);border-radius:13px;background:rgba(255,255,255,.015);padding:10px 12px}
  .audit-table td{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:7px 0;border:0;border-bottom:1px dashed rgba(190,205,225,.09)}
  .audit-table td:last-child{border-bottom:0;justify-content:flex-end;padding-top:10px}
  .audit-table td::before{content:attr(data-label);flex:none;color:var(--muted);font-size:9px;font-weight:800}
  .audit-table .table-sub{display:inline;margin-top:0;margin-inline-start:6px}
  .audit-pagination{flex-direction:column;align-items:stretch;text-align:center}
  .audit-pagination>div{justify-content:center}
  .audit-pagination>div .btn{flex:1}
}
@media(max-width:560px){
  .audit-filters{grid-template-columns:1fr}
  .audit-search,.audit-filter-actions{grid-column:auto}
  .audit-filter-actions{flex-direction:column}
  .audit-filter-actions button{justify-content:center}
  .panel-heading{align-items:flex-start}
  .audit-total{text-align:start}
  .audit-table-head{align-items:flex-start}
  .audit-export-actions{width:100%}
  .audit-export-actions button{flex:1;justify-content:center}
  .audit-meta-grid{grid-template-columns:1fr}
  .audit-meta-grid .wide{grid-column:auto}
}
</style>
