<template>
  <div class="view-stack">
    <SectionHeading
      :eyebrow="$t('DEVICES & HWID')"
      :title="$t('دستگاه‌های من (HWID)')"
      :description="$t('هر کلید لایسنس فقط روی تعداد محدودی دستگاه کار می‌کند؛ این فهرست همه دستگاه‌هایی است که با حساب شما استفاده شده‌اند.')"
    />
    <LoadingState v-if="loading" />
    <template v-else>
      <div v-if="hwids.length" class="hwid-toolbar">
        <span class="chip chip-accent"><Laptop :size="12"/> {{ $t('کل دستگاه‌ها: {count}', {count: total}) }}</span>
        <span class="chip chip-green"><MonitorCheck :size="12"/> {{ $t('دستگاه‌های فعال: {count}', {count: activeCount}) }}</span>
      </div>
      <div v-if="pagedHwids.length" class="hwid-grid">
        <article
          v-for="(d, index) in pagedHwids"
          :key="String(d.device_id || d.hwid)"
          v-reveal="{ delay: (index % 3) * 60 }"
          class="liquid-glass liquid-glass-hover hwid-card"
          :class="{ 'is-active': d.is_active }">
          <div class="hwid-card-head">
            <span class="hwid-glyph"><Monitor :size="16"/></span>
            <div class="hwid-title">
              <b class="hwid-device-name">{{ d.machine_name || $t('دستگاه ناشناس') }}</b>
              <span class="status-pill" :class="d.is_active ? 'status-active' : 'status-withdrawn'"><i></i>{{ d.is_active ? $t('فعال') : $t('غیرفعال') }}</span>
            </div>
          </div>
          <div class="hwid-card-meta">
            <span class="chip"><HardDrive :size="11"/> {{ d.os_version || $t('نامشخص') }}</span>
            <span class="chip"><Package :size="11"/> {{ $t('نسخه کلاینت: {version}', {version: d.client_version || '—'}) }}</span>
          </div>
          <div class="hwid-value">
            <span class="mono" dir="ltr">{{ d.hwid || '—' }}</span>
            <button v-if="d.hwid" class="btn btn-quiet btn-xs" :title="$t('کپی HWID')" @click="copyHwid(d.hwid)"><Copy :size="13"/></button>
          </div>
          <div class="hwid-seen">
            <i class="hwid-seen-dot" :class="{ on: d.is_active }"/>
            <small :title="formatDate(d.last_seen_at || d.lastSeenAt)">{{ $t('آخرین دیده‌شدن: {when}', {when: relTime(d.last_seen_at || d.lastSeenAt)}) }}</small>
          </div>
        </article>
      </div>
      <EmptyState v-else :title="$t('هنوز دستگاهی ثبت نشده')" :description="$t('با اولین ورود به لانچر یا فعال‌سازی محصول، دستگاه شما به‌صورت خودکار در این فهرست ثبت می‌شود.')" :icon="Monitor" />
      <AppPagination v-if="hwids.length" v-model:page="page" v-model:size="size" :total="total" />
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { Copy, HardDrive, Laptop, Monitor, MonitorCheck, Package } from 'lucide-vue-next'
import { api, endpoints, formatDate, notify } from '../api/client'
import { t, locale } from '../i18n'
import { copyText } from '../utils/clipboard'
import { vReveal } from '../composables/useReveal'
import SectionHeading from '../components/SectionHeading.vue'
import LoadingState from '../components/LoadingState.vue'
import EmptyState from '../components/EmptyState.vue'
import AppPagination from '../components/ui/AppPagination.vue'

const loading = ref(true)
const hwids = ref<any[]>([])
const total = ref(0)
const activeCount = ref(0)
const page = ref(0)
const size = ref(12)

const pagedHwids = computed(() => {
  const start = page.value * size.value
  return hwids.value.slice(start, start + size.value)
})

watch(size, () => { page.value = 0 })

/** Locale-aware digits so fa users see ۳ روز پیش instead of 3 روز پیش. */
function faDigits(value: number): string {
  return new Intl.NumberFormat(locale.value === 'fa' ? 'fa-IR' : 'en-US').format(value)
}

/** Relative last-seen time: «همین حالا»، «۴۰ دقیقه پیش»، «۳ روز پیش» … */
function relTime(value: any): string {
  const date = value ? new Date(value) : null
  if (!date || Number.isNaN(date.getTime())) return t('نامشخص')
  const minutes = Math.floor((Date.now() - date.getTime()) / 60000)
  if (minutes < 1) return t('همین حالا')
  if (minutes < 60) return t('{n} دقیقه پیش', { n: faDigits(minutes) })
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return t('{n} ساعت پیش', { n: faDigits(hours) })
  const days = Math.floor(hours / 24)
  if (days < 30) return t('{n} روز پیش', { n: faDigits(days) })
  const months = Math.floor(days / 30)
  if (months < 12) return t('{n} ماه پیش', { n: faDigits(months) })
  return t('{n} سال پیش', { n: faDigits(Math.floor(months / 12)) })
}

async function load() {
  loading.value = true
  try {
    const data = await api.get<any>(endpoints.myHwids)
    const items = Array.isArray(data) ? data : (data?.items || [])
    hwids.value = items
    total.value = Number(data?.total ?? items.length) || items.length
    activeCount.value = Number(data?.active_count ?? items.filter((d: any) => d.is_active).length) || 0
  } catch (e: any) {
    notify(e.message, 'error')
  } finally {
    loading.value = false
  }
}

async function copyHwid(value: string) {
  const ok = await copyText(value)
  if (ok) notify(t('HWID کپی شد.'))
  else notify(t('کپی در دسترس نیست. از انتخاب دستی متن استفاده کنید.'), 'error')
}

onMounted(load)
</script>

<style scoped>
.hwid-toolbar{display:flex;align-items:center;gap:9px;flex-wrap:wrap}
.hwid-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:13px}
.hwid-card{--glyph-line:rgba(174,184,198,.32);--glyph-soft:rgba(174,184,198,.1);--glyph-color:#aeb8c6;display:flex;flex-direction:column;gap:12px;padding:16px}
.hwid-card.is-active{--glyph-line:rgba(126,212,176,.34);--glyph-soft:rgba(126,212,176,.11);--glyph-color:#7ed4b0}
.hwid-card-head{display:flex;align-items:center;gap:11px}
.hwid-glyph{display:grid;place-items:center;flex:none;width:40px;height:40px;border:1px solid var(--glyph-line);border-radius:13px;background:var(--glyph-soft);color:var(--glyph-color)}
.hwid-title{display:flex;align-items:center;justify-content:space-between;gap:9px;flex:1;min-width:0;flex-wrap:wrap}
.hwid-device-name{color:#eef1f6;font-size:12px;font-weight:900;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.hwid-card-meta{display:flex;gap:6px;flex-wrap:wrap}
.hwid-card-meta .chip{font-size:9px}
.hwid-value{display:flex;align-items:center;justify-content:space-between;gap:9px;padding:9px 11px;border:1px solid var(--line);border-radius:11px;background:rgba(8,12,19,.42)}
.hwid-value .mono{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;min-width:0;color:#a9c5e8;font-size:10px;letter-spacing:.4px;word-break:break-all}
.hwid-seen{display:flex;align-items:center;gap:7px}
.hwid-seen-dot{flex:none;width:7px;height:7px;border-radius:50%;background:rgba(174,184,198,.45)}
.hwid-seen-dot.on{background:#7ed4b0;box-shadow:0 0 9px rgba(126,212,176,.65)}
.hwid-seen small{color:#7c8899;font-size:9px;font-weight:700}
@media (max-width:640px){
  .hwid-grid{grid-template-columns:1fr}
}
</style>
