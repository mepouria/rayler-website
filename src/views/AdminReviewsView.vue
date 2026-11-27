<template>
  <div class="view-stack">
    <SectionHeading
      :eyebrow="$t('CUSTOMER FEEDBACK')"
      :title="$t('مدیریت نظرات')"
      :description="$t('نظرات محصولات را بررسی و در صورت نیاز منتشر یا پنهان کنید.')"/>

    <div class="reviews-toolbar">
      <div class="segmented">
        <button v-for="option in statusFilters" :key="option.value" type="button"
                :class="{ active: status === option.value }" @click="status = option.value; page = 0">
          {{ option.label }}
        </button>
      </div>
      <button class="btn btn-outline btn-sm" @click="load"><RefreshCw :size="15"/> {{ $t('بروزرسانی') }}</button>
    </div>

    <div class="content-panel liquid-glass moderation-panel">
      <div class="moderation-text">
        <b>{{ $t('نظرها نیاز به تایید ادمین داشته باشند') }}</b>
        <small>{{ $t('با فعال بودن این گزینه، نظرهای جدید تا زمان تایید مدیر منتشر نمی‌شوند.') }}</small>
      </div>
      <AppSwitch :model-value="requireApproval" :disabled="settingsLoading || settingsSaving"
                 @update:model-value="toggleModeration"/>
    </div>

    <LoadingState v-if="loading"/>

    <template v-else>
      <div v-if="rows.length" class="admin-review-list">
        <article v-for="r in rows" :key="r.id" class="content-panel liquid-glass liquid-glass-hover review-card">
          <header class="review-card-head">
            <div class="review-card-tags">
              <span class="chip chip-accent">{{ r.productName || r.productId }}</span>
              <span class="status-pill" :class="pillClass(r.status)"><i/>{{ statusLabel(r.status) }}</span>
              <span v-if="r.badSport" class="chip chip-red">{{ $t('Bad Sport') }}</span>
            </div>
            <small class="review-date">{{ formatDate(r.createdAt) }}</small>
          </header>
          <button type="button" class="review-author" :title="$t('مشاهده پروفایل نویسنده')" @click="openAuthor(r)">
            <img v-if="authorAvatar(r)" :src="authorAvatar(r)" alt=""/>
            <span v-else class="review-avatar">{{ (r.author || '?').slice(0, 1).toUpperCase() }}</span>
            <span class="review-author-text">
              <b>{{ r.author || $t('کاربر ناشناس') }}</b>
              <small><span dir="ltr">@{{ r.username || '—' }}</span></small>
            </span>
            <ExternalLink :size="13" class="review-author-link"/>
          </button>
          <h3 v-if="r.title" class="review-title">{{ r.title }}</h3>
          <p class="review-body">{{ r.body }}</p>
          <footer class="review-actions">
            <button v-if="r.status !== 'published'" class="btn btn-outline btn-sm" @click="moderate(r, 'published')"><Eye :size="14"/> {{ $t('انتشار') }}</button>
            <button v-if="r.status !== 'hidden'" class="btn btn-quiet btn-sm" @click="moderate(r, 'hidden')"><EyeOff :size="14"/> {{ $t('مخفی‌سازی') }}</button>
            <button class="btn btn-quiet btn-sm review-delete" @click="remove(r)"><Trash2 :size="14"/> {{ $t('حذف') }}</button>
          </footer>
        </article>
      </div>
      <div v-else class="empty-inline">{{ $t('نظری در این وضعیت وجود ندارد. با تغییر فیلتر، وضعیت‌های دیگر را بررسی کنید.') }}</div>

      <AppPagination
        :page="page"
        :size="size"
        :total="total"
        @update:page="page = $event; load()"
        @update:size="size = $event; page = 0; load()"/>
    </template>

    <AdminUserModal :open="selectedUserId != null" :user-id="selectedUserId" @close="selectedUserId = null" @updated="load"/>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { ExternalLink, Eye, EyeOff, RefreshCw, Trash2 } from 'lucide-vue-next'
import { api, apiBase, askConfirm, endpoints, formatDate, notify } from '../api/client'
import { t } from '../i18n'
import AdminUserModal from '../components/admin/AdminUserModal.vue'
import SectionHeading from '../components/SectionHeading.vue'
import LoadingState from '../components/LoadingState.vue'
import AppPagination from '../components/ui/AppPagination.vue'
import AppSwitch from '../components/ui/AppSwitch.vue'

const rows = ref<any[]>([])
const loading = ref(true)
const status = ref('')
const page = ref(0)
const size = ref(12)
const total = ref(0)
const requireApproval = ref(false)
const settingsLoading = ref(true)
const settingsSaving = ref(false)
const selectedUserId = ref<string | number | null>(null)

const statusFilters = [
  { value: '', label: t('همه') },
  { value: 'published', label: t('منتشرشده') },
  { value: 'pending', label: t('در انتظار') },
  { value: 'hidden', label: t('مخفی') }
]

watch(status, () => { page.value = 0; load() })

function statusLabel(s: string) {
  return ({ published: t('منتشرشده'), pending: t('در انتظار'), hidden: t('مخفی') } as any)[s] || s
}

function pillClass(s: string) {
  return ({ published: 'status-published', pending: 'status-pending', hidden: 'status-hidden' } as any)[s] || 'status-hidden'
}

/** Review rows carry the author avatar as a relative media path. */
function abs(url?: string | null) {
  return url ? (/^https?:/i.test(url) ? url : `${apiBase}${url}`) : ''
}
function authorAvatar(r: any) {
  return abs(r?.avatarUrl || r?.avatar_url || null)
}

/**
 * Opens the shared admin user modal when the row carries the author's database
 * id; otherwise falls back to the public profile in a new tab.
 */
function openAuthor(r: any) {
  const id = r?.user_id ?? r?.userId
  if (id != null && id !== '') {
    selectedUserId.value = id as string | number
    return
  }
  if (r?.username) window.open(`/u/${encodeURIComponent(String(r.username))}`, '_blank')
}

async function load() {
  loading.value = true
  try {
    const data = await api.get<any>(`/v1/admin/reviews?status=${encodeURIComponent(status.value)}&page=${page.value}&size=${size.value}`)
    rows.value = data?.items || []
    total.value = Number(data?.total ?? rows.value.length)
  } catch (e: any) {
    notify(e.message, 'error')
  } finally {
    loading.value = false
  }
}

async function loadSettings() {
  settingsLoading.value = true
  try {
    const data = await api.get<any>(endpoints.adminSettings)
    requireApproval.value = Boolean(data?.reviews_require_approval)
  } catch (e: any) {
    notify(e.message, 'error')
  } finally {
    settingsLoading.value = false
  }
}

async function toggleModeration(next: boolean) {
  const previous = requireApproval.value
  requireApproval.value = next
  settingsSaving.value = true
  try {
    await api.patch(endpoints.adminSettings, { reviews_require_approval: next })
    notify(t('تنظیمات نظرها ذخیره شد.'))
  } catch (e: any) {
    requireApproval.value = previous
    notify(e.message, 'error')
  } finally {
    settingsSaving.value = false
  }
}

async function moderate(r: any, next: string) {
  try {
    await api.patch(`/v1/reviews/${encodeURIComponent(String(r.id))}`, { status: next })
    notify(t('وضعیت نظر تغییر کرد.'))
    await load()
  } catch (e: any) {
    notify(e.message, 'error')
  }
}

async function remove(r: any) {
  if (!await askConfirm(t('این نظر برای همیشه حذف شود؟'), t('حذف نظر'), t('حذف'))) return
  try {
    await api.delete(`/v1/reviews/${encodeURIComponent(String(r.id))}`)
    notify(t('نظر حذف شد.'))
    await load()
  } catch (e: any) {
    notify(e.message, 'error')
  }
}

onMounted(() => { load(); loadSettings() })
</script>

<style scoped>
.reviews-toolbar { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap }
.moderation-panel { display: flex; align-items: center; justify-content: space-between; gap: 14px; padding: 15px 18px }
.moderation-text { display: flex; flex-direction: column; gap: 3px; min-width: 0 }
.moderation-text b { color: #e6eaf2; font-size: 12px }
.moderation-text small { color: #7c8899; font-size: 10px; line-height: 1.7 }
.admin-review-list { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 340px), 1fr)); gap: 12px }
.review-card { display: flex; flex-direction: column; gap: 10px; padding: 16px 18px }
.review-card-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; flex-wrap: wrap }
.review-card-tags { display: flex; align-items: center; gap: 7px; flex-wrap: wrap }
.review-date { color: #7c8899; font-size: 9px; white-space: nowrap }
.review-author { display: flex; align-items: center; gap: 10px; padding: 0; border: 0; background: none; color: inherit; font: inherit; text-align: start; cursor: pointer; width: fit-content }
.review-author img, .review-avatar { width: 34px; height: 34px; border-radius: 11px; object-fit: cover }
.review-avatar { display: grid; place-items: center; flex: none; border: 1px solid var(--line-strong); background: linear-gradient(140deg, rgba(200,241,105,.18), rgba(35,48,72,.35)); color: #efffc9; font-size: 12px; font-weight: 900 }
.review-author-text { display: flex; flex-direction: column; line-height: 1.5; min-width: 0 }
.review-author-text b { color: #e6eaf2; font-size: 11px }
.review-author-text small { color: #7c8899; font-size: 9px }
.review-author-link { flex: none; color: #68758a; transition: color .15s }
.review-author:hover .review-author-link { color: #c8f169 }
.review-author:hover .review-author-text b { color: #efffc9 }
.review-title { margin: 0; color: #f0eaff; font-size: 12.5px; font-weight: 800 }
.review-body { margin: 0; color: #a7b2c2; font-size: 11px; line-height: 1.9; overflow-wrap: anywhere }
.review-actions { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; padding-top: 10px; margin-top: auto; border-top: 1px solid var(--line) }
.review-delete { color: #f4b3bb }
@media (max-width: 620px) {
  .admin-review-list { grid-template-columns: 1fr }
  .reviews-toolbar { align-items: stretch; flex-direction: column }
  .reviews-toolbar .btn { justify-content: center }
}
</style>
