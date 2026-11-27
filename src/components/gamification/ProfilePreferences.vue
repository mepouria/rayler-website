<template>
  <!--
    Profile self-customization: a grid of switches that maps 1:1 onto the
    server's `preferences` contract (PATCH /v1/profile/me). Missing keys are
    treated as `true` by the server, so the draft always starts fully shown.
  -->
  <section class="content-panel pref-panel">
    <div class="panel-heading">
      <div>
        <span class="eyebrow">PRIVACY &amp; DISPLAY</span>
        <h2>{{ $t('شخصی‌سازی پروفایل') }}</h2>
        <p>{{ $t('انتخاب کن کدام بخش‌های پروفایلت برای دیگران نمایش داده شود؛ تغییرها پس از ذخیره روی پروفایل عمومی اعمال می‌شوند.') }}</p>
      </div>
      <SlidersHorizontal :size="20"/>
    </div>

    <div v-if="savedFlash" class="pref-saved"><CheckCircle2 :size="13"/> {{ $t('ذخیره شد.') }}</div>

    <div class="pref-grid">
      <div v-for="row in rows" :key="row.key" class="pref-row" :class="{ off: !draft[row.key] }">
        <div class="pref-copy">
          <b>{{ $t(row.label) }}</b>
          <small>{{ draft[row.key] ? $t(row.hintOn) : $t('در پروفایل عمومی مخفی می‌شود.') }}</small>
        </div>
        <AppSwitch v-model="draft[row.key]"/>
      </div>
    </div>

    <div class="form-actions pref-actions">
      <span class="form-hint">{{ dirty ? $t('تغییرها هنوز ذخیره نشده‌اند.') : $t('همه‌ی ترجیح‌ها ذخیره شده‌اند.') }}</span>
      <button type="button" class="btn btn-primary" :disabled="!dirty || saving" @click="save">
        <InlineLoader v-if="saving" :px="14"/>
        <Save v-else :size="15"/>
        {{ saving ? $t('در حال ذخیره...') : $t('ذخیره شخصی‌سازی') }}
      </button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { CheckCircle2, Save, SlidersHorizontal } from 'lucide-vue-next'
import { api, notify } from '../../api/client'
import { t } from '../../i18n'
import AppSwitch from '../ui/AppSwitch.vue'
import InlineLoader from '../ui/InlineLoader.vue'

/** The exact preference keys the server accepts on PATCH /v1/profile/me. */
const PREFERENCE_KEYS = [
  'show_level', 'show_rank', 'show_badges', 'show_character', 'show_frame',
  'show_bad_sport', 'show_warnings', 'show_activity', 'show_comments',
  'show_threads', 'show_reviews', 'show_licenses', 'show_xp_toast'
] as const

type PrefKey = (typeof PREFERENCE_KEYS)[number]

const rows: Array<{ key: PrefKey; label: string; hintOn: string }> = [
  { key: 'show_level', label: 'نمایش لول', hintOn: 'عدد لول و نوار تجربه' },
  { key: 'show_rank', label: 'نمایش رنک', hintOn: 'نشان رنک و امتیاز RP' },
  { key: 'show_badges', label: 'نمایش نشان‌ها', hintOn: 'نشان‌های مجهز پروفایل' },
  { key: 'show_character', label: 'نمایش آدمک', hintOn: 'همراه آرنا روی بنر' },
  { key: 'show_frame', label: 'نمایش قاب', hintOn: 'قاب متحرک دور آواتار' },
  { key: 'show_bad_sport', label: 'نمایش وضعیت رفتاری', hintOn: 'نشان وضعیت رفتاری' },
  { key: 'show_warnings', label: 'نمایش هشدارها', hintOn: 'سابقه‌ی هشدارها و محدودیت‌ها' },
  { key: 'show_activity', label: 'نمایش فعالیت‌ها', hintOn: 'خلاصه‌ی فعالیت در کامیونیتی' },
  { key: 'show_comments', label: 'نمایش دیدگاه‌ها', hintOn: 'شمارش دیدگاه‌های ثبت‌شده' },
  { key: 'show_threads', label: 'نمایش گفتگوها', hintOn: 'شمارش گفتگوهای شروع‌شده' },
  { key: 'show_reviews', label: 'نمایش نقد‌ها', hintOn: 'شمارش نقدهای محصولات' },
  { key: 'show_licenses', label: 'نمایش لایسنس‌ها', hintOn: 'نشان مالکیت لایسنس' },
  { key: 'show_xp_toast', label: 'نمایش اعلان XP', hintOn: 'اعلان شناور کسب تجربه' }
]

const props = defineProps<{ preferences?: Record<string, unknown> | null }>()
const emit = defineEmits<{ (e: 'saved', preferences: Record<string, boolean>): void }>()

const draft = reactive<Record<PrefKey, boolean>>({ show_level: true, show_rank: true, show_badges: true, show_character: true, show_frame: true, show_bad_sport: true, show_warnings: true, show_activity: true, show_comments: true, show_threads: true, show_reviews: true, show_licenses: true, show_xp_toast: true })

function snapshot(): string {
  return JSON.stringify(PREFERENCE_KEYS.map((key) => draft[key]))
}

const initialSnapshot = ref('')
const savedFlash = ref(false)
let flashTimer: number | null = null

function hydrate(source?: Record<string, unknown> | null) {
  for (const key of PREFERENCE_KEYS) draft[key] = source?.[key] !== false
  initialSnapshot.value = snapshot()
}

hydrate(props.preferences)
watch(() => props.preferences, (value) => hydrate(value))

const dirty = computed(() => snapshot() !== initialSnapshot.value)
const saving = ref(false)

async function save() {
  if (!dirty.value || saving.value) return
  saving.value = true
  try {
    const payload: Record<string, boolean> = {}
    for (const key of PREFERENCE_KEYS) payload[key] = draft[key]
    await api.patch('/v1/profile/me', { preferences: payload })
    initialSnapshot.value = snapshot()
    emit('saved', { ...payload })
    notify(t('شخصی‌سازی پروفایل ذخیره شد.'))
    savedFlash.value = true
    if (flashTimer) window.clearTimeout(flashTimer)
    flashTimer = window.setTimeout(() => { savedFlash.value = false }, 2600)
  } catch (error: any) {
    notify(error?.message || t('ذخیره شخصی‌سازی ناموفق بود.'), 'error')
  } finally {
    saving.value = false
  }
}

defineExpose({ save })
</script>

<style scoped>
.pref-panel{padding:20px}
.pref-saved{display:inline-flex;align-items:center;gap:7px;margin-bottom:12px;padding:7px 12px;border-radius:10px;border:1px solid rgba(126,212,176,.4);background:rgba(126,212,176,.08);color:#7ed4b0;font-size:10px;font-weight:800}
.pref-grid{display:grid;gap:9px}
.pref-row{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:12px 14px;border:1px solid rgba(190,205,225,.12);border-radius:13px;background:rgba(255,255,255,.02);transition:border-color .18s,opacity .18s}
.pref-row:hover{border-color:rgba(200,241,105,.28)}
.pref-row.off{opacity:.72}
.pref-copy{display:grid;gap:4px;min-width:0}
.pref-copy b{color:#dbe5f0;font-size:11.5px;font-weight:850}
.pref-copy small{color:#8b98a9;font-size:9px;line-height:1.8}
.pref-actions{margin-top:15px}
@media (max-width:560px){
  .pref-row{padding:11px 12px;gap:10px}
}
</style>
