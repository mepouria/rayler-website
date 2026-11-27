<template>
  <div class="view-stack admin-media-view">
    <!-- Header -->
    <div class="page-heading-row">
      <div>
        <span class="eyebrow">STORAGE CORE</span>
        <h1>{{ $t('مدیا و استوریج') }}</h1>
        <p>{{ $t('کتابخانه فایل‌های رایلر؛ هر فایلی را بارگذاری کنید، حالت استفاده و سطح دسترسی آن را تعیین کنید و لینکش را در اینتل، محصولات یا هر جای سایت به کار ببرید.') }}</p>
      </div>
      <button class="btn btn-primary" @click="openUpload">
        <UploadCloud :size="16" />
        {{ $t('آپلود فایل') }}
      </button>
    </div>

    <!-- Filters toolbar -->
    <div class="search-toolbar">
      <div class="search-field">
        <Search :size="15" />
        <input v-model.trim="q" :placeholder="$t('جستجوی عنوان یا نام فایل...')">
      </div>
      <AppSelect
        v-model="kind"
        class="media-kind-select"
        :options="kindOptions"
        :searchable="false"
        :clearable="false"
      />
      <span class="toolbar-divider"></span>
      <button class="btn btn-outline" :disabled="loading" @click="reload">
        <RefreshCw :size="15" :class="{ spin: loading }" />
        {{ $t('بروزرسانی') }}
      </button>
      <span class="chip chip-accent">
        <HardDrive :size="12" />
        {{ faNum(total) }} {{ $t('فایل') }}
      </span>
    </div>

    <!-- Skeleton grid -->
    <div v-if="loading" class="media-grid">
      <div v-for="n in 8" :key="n" class="media-card content-panel media-skel">
        <div class="rl-skeleton sk-thumb"></div>
        <div class="rl-skeleton sk-line" style="width: 72%"></div>
        <div class="rl-skeleton sk-line" style="width: 46%"></div>
      </div>
    </div>

    <!-- Assets grid -->
    <template v-else>
      <div v-if="assets.length" class="media-grid">
        <article
          v-for="a in assets"
          :key="a.id"
          class="media-card content-panel liquid-glass liquid-glass-hover"
        >
          <div class="media-thumb" :class="`is-${a.kind || 'file'}`">
            <img
              v-if="a.kind === 'image' && !brokenThumbs.has(String(a.id))"
              :src="absUrl(a.url)"
              :alt="a.title || a.filename || 'media'"
              loading="lazy"
              @error="markBroken(a)"
            />
            <div v-else class="thumb-fallback">
              <Play v-if="a.kind === 'video'" :size="30" :stroke-width="1.5" />
              <Headphones v-else-if="a.kind === 'audio'" :size="26" :stroke-width="1.5" />
              <FileIcon v-else :size="26" :stroke-width="1.5" />
            </div>
            <span v-if="a.kind === 'video'" class="thumb-duration">{{ $t('مدت: نامشخص') }}</span>
            <span class="k-chip" :class="`k-${a.kind || 'file'}`">{{ kindLabel(a.kind) }}</span>
          </div>

          <div class="media-body">
            <h3 :title="a.title || a.filename || ''">{{ a.title || a.filename || $t('بدون عنوان') }}</h3>
            <code class="media-filename" :title="a.filename || ''">{{ a.filename || '—' }}</code>

            <div class="media-meta">
              <span><HardDrive :size="11" /> {{ formatBytes(a.size) }}</span>
              <span v-if="Number(a.download_count) > 0">
                <Download :size="11" /> {{ faNum(a.download_count) }} {{ $t('دانلود') }}
              </span>
              <span v-if="a.created_at" :title="$t('تاریخ بارگذاری')">
                <Clock3 :size="11" /> {{ formatDate(a.created_at) }}
              </span>
            </div>

            <div class="media-tags">
              <span class="tag" :class="a.mode === 'download' ? 'tag-download' : 'tag-media'">
                {{ a.mode === 'download' ? $t('دانلود') : $t('رسانه') }}
              </span>
              <span class="tag" :class="a.access === 'restricted' ? 'tag-restricted' : 'tag-public'">
                {{ a.access === 'restricted' ? $t('محدود') : $t('عمومی') }}
              </span>
            </div>

            <div v-if="isPending(a)" class="media-pending">
              <span class="tag tag-pending"><Clock3 :size="11" />{{ $t('در انتظار تایید') }}</span>
              <div class="pending-actions">
                <button
                  class="btn btn-outline btn-xs approve-btn"
                  :disabled="approvingId === String(a.id)"
                  @click="setApproval(a, true)"
                >
                  <Check :size="12" /> {{ $t('تایید') }}
                </button>
                <button
                  class="btn btn-quiet btn-xs reject-btn"
                  :disabled="approvingId === String(a.id)"
                  @click="setApproval(a, false)"
                >
                  <X :size="12" /> {{ $t('رد') }}
                </button>
              </div>
            </div>

            <div class="media-actions">
              <div class="copy-actions">
                <button class="btn btn-outline btn-xs" @click="copyLink(a, false)">
                  <Link2 :size="12" /> {{ $t('کپی لینک') }}
                </button>
                <button class="btn btn-outline btn-xs" @click="copyLink(a, true)">
                  <Download :size="12" /> {{ $t('کپی لینک دانلود') }}
                </button>
              </div>
              <div class="manage-actions">
                <button class="btn btn-quiet btn-xs" @click="openEditor(a)">
                  <Pencil :size="12" /> {{ $t('ویرایش') }}
                </button>
                <button class="btn btn-quiet btn-xs delete-btn" @click="removeAsset(a)">
                  <Trash2 :size="12" /> {{ $t('حذف') }}
                </button>
              </div>
            </div>
          </div>
        </article>
      </div>

      <div v-else class="empty-inline">
        {{ hasActiveFilters ? $t('فایلی با این فیلترها پیدا نشد.') : $t('هنوز فایلی بارگذاری نشده است. اولین فایل را آپلود کنید.') }}
      </div>

      <AppPagination
        :page="page"
        :size="size"
        :total="total"
        @update:page="page = $event; load()"
        @update:size="size = $event; page = 0; load()"
      />
    </template>

    <!-- Upload modal -->
    <AppModal
      :open="uploadOpen"
      :title="$t('آپلود فایل جدید')"
      :subtitle="$t('فایل بلافاصله در کتابخانه ذخیره و لینک آن قابل استفاده است.')"
      icon="create"
      :width="560"
      @close="uploadOpen = false"
    >
      <div class="form-grid">
        <div class="form-field full">
          <label>{{ $t('فایل') }} <span class="required">*</span></label>
          <AppFileInput v-model="uploadFile" accept="*/*" :placeholder="$t('هر نوع فایلی — تصویر، ویدیو، صوت، سند...')" />
          <span class="form-hint">{{ $t('حجم مجاز بارگذاری برای هر حساب محدود است؛ فایل‌های خیلی سنگین را فشرده کنید.') }}</span>
        </div>
        <div class="form-field full">
          <label>{{ $t('عنوان') }}</label>
          <input v-model.trim="uploadForm.title" class="form-control" maxlength="120" :placeholder="$t('مثلاً بنر صفحه اصلی')" />
          <span class="form-hint">{{ $t('در صورت خالی بودن، نام فایل به‌عنوان عنوان استفاده می‌شود.') }}</span>
        </div>
        <div class="form-field">
          <label>{{ $t('حالت استفاده') }}</label>
          <AppSelect v-model="uploadForm.mode" :options="modeOptions" :searchable="false" />
          <span class="form-hint">{{ $t('رسانه: داخل پلیر ویدیو یا گالری نمایش داده می‌شود. دانلود: به‌صورت فایل قابل دریافت ارائه می‌شود.') }}</span>
        </div>
        <div class="form-field">
          <label>{{ $t('سطح دسترسی') }}</label>
          <AppSelect v-model="uploadForm.access" :options="accessOptions" :searchable="false" />
          <span class="form-hint">{{ $t('محدود یعنی فقط کاربران واردشده می‌توانند فایل را دریافت کنند.') }}</span>
        </div>
      </div>
      <template #footer>
        <button class="btn btn-quiet" @click="uploadOpen = false">{{ $t('انصراف') }}</button>
        <button class="btn btn-primary" :disabled="uploading" @click="submitUpload">
          <Loader2 v-if="uploading" :size="14" class="spin" />
          <UploadCloud v-else :size="14" />
          {{ uploading ? $t('در حال بارگذاری...') : $t('بارگذاری فایل') }}
        </button>
      </template>
    </AppModal>

    <!-- Edit modal -->
    <AppModal
      :open="editOpen"
      :title="$t('ویرایش فایل')"
      :subtitle="editing ? String(editing.filename || editing.title || '') : ''"
      :width="520"
      @close="editOpen = false"
    >
      <div class="form-grid">
        <div class="form-field full">
          <label>{{ $t('عنوان') }}</label>
          <input v-model.trim="editForm.title" class="form-control" maxlength="120" />
        </div>
        <div class="form-field">
          <label>{{ $t('حالت استفاده') }}</label>
          <AppSelect v-model="editForm.mode" :options="modeOptions" :searchable="false" />
        </div>
        <div class="form-field">
          <label>{{ $t('سطح دسترسی') }}</label>
          <AppSelect v-model="editForm.access" :options="accessOptions" :searchable="false" />
        </div>
      </div>
      <template #footer>
        <button class="btn btn-quiet" @click="editOpen = false">{{ $t('انصراف') }}</button>
        <button class="btn btn-primary" :disabled="saving" @click="saveEdit">
          <Loader2 v-if="saving" :size="14" class="spin" />
          {{ saving ? $t('در حال ذخیره...') : $t('ذخیره تغییرات') }}
        </button>
      </template>
    </AppModal>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { Check, Clock3, Download, File as FileIcon, HardDrive, Headphones, Link2, Loader2, Pencil, Play, RefreshCw, Search, Trash2, UploadCloud, X } from 'lucide-vue-next'
import { api, apiBase, askConfirm, endpoints, formatBytes, formatDate, notify } from '../api/client'
import { locale, t } from '../i18n'
import AppModal from '../components/ui/AppModal.vue'
import AppSelect from '../components/ui/AppSelect.vue'
import AppFileInput from '../components/ui/AppFileInput.vue'
import AppPagination from '../components/ui/AppPagination.vue'

type AnyRecord = Record<string, any>
type SelectValue = string | number | null

const assets = ref<AnyRecord[]>([])
const loading = ref(true)
const q = ref('')
const kind = ref<SelectValue>('')
const page = ref(0)
const size = ref(24)
const total = ref(0)
const brokenThumbs = ref<Set<string>>(new Set())

const hasActiveFilters = computed(() => q.value.trim() !== '' || String(kind.value || '') !== '')

const kindOptions = [
  { value: '', label: t('همه انواع') },
  { value: 'image', label: t('تصویر') },
  { value: 'video', label: t('ویدیو') },
  { value: 'audio', label: t('صوت') },
  { value: 'file', label: t('فایل') }
]

const modeOptions = [
  { value: 'media', label: t('رسانه (پلیر/نمایشگر)'), hint: t('داخل پلیر ویدیو یا گالری نمایش داده می‌شود') },
  { value: 'download', label: t('فایل قابل دانلود'), hint: t('به‌صورت فایل قابل دریافت به کاربر می‌رسد') }
]

const accessOptions = [
  { value: 'public', label: t('عمومی - هر کسی با لینک') },
  { value: 'restricted', label: t('محدود - فقط کاربران واردشده') }
]

function faNum(value: number | string | null | undefined) {
  const n = Number(value ?? 0)
  return new Intl.NumberFormat(locale.value === 'fa' ? 'fa-IR' : 'en-US').format(Number.isFinite(n) ? n : 0)
}

/** /media-assets/... links need the API origin when rendered in <img> (RaylerVideoPlayer absUrl pattern). */
function absUrl(url?: string | null) {
  if (!url) return ''
  return /^https?:/i.test(url) ? url : `${apiBase}${url}`
}

/** Clipboard links must be absolute so they work anywhere (Intel, products, chats...). */
function shareUrl(url?: string | null) {
  if (!url) return ''
  if (/^https?:/i.test(url)) return url
  if (apiBase) return `${apiBase}${url}`
  return `${window.location.origin}${url}`
}

function kindLabel(kind?: string | null) {
  const map: Record<string, string> = {
    image: t('تصویر'), video: t('ویدیو'), audio: t('صوت'), file: t('فایل')
  }
  return map[String(kind || '')] || t('فایل')
}

function isPending(a: AnyRecord) {
  return a.uploaded_by_role === 'publisher' && !a.approved
}

function markBroken(a: AnyRecord) {
  const key = String(a.id)
  if (brokenThumbs.value.has(key)) return
  const next = new Set(brokenThumbs.value)
  next.add(key)
  brokenThumbs.value = next
}

let debounceTimer: ReturnType<typeof setTimeout> | null = null
watch(q, () => {
  if (debounceTimer) clearTimeout(debounceTimer)
  debounceTimer = setTimeout(() => { page.value = 0; load() }, 350)
})
watch(kind, () => { page.value = 0; load() })

async function load() {
  loading.value = true
  try {
    const data = await api.get<AnyRecord>(endpoints.adminMedia({
      q: q.value || undefined,
      kind: kind.value || undefined,
      page: page.value,
      size: size.value
    }))
    assets.value = Array.isArray(data?.items) ? data.items : []
    total.value = Number(data?.total ?? 0)
  } catch (e: any) {
    notify(e?.message || t('خطا'), 'error')
  } finally {
    loading.value = false
  }
}

function reload() {
  page.value = 0
  load()
}

/* ---------------- upload ---------------- */
const uploadOpen = ref(false)
const uploading = ref(false)
const uploadFile = ref<File | null>(null)
const uploadForm = ref<{ title: string; mode: SelectValue; access: SelectValue }>({ title: '', mode: 'media', access: 'public' })

function openUpload() {
  uploadFile.value = null
  uploadForm.value = { title: '', mode: 'media', access: 'public' }
  uploadOpen.value = true
}

async function submitUpload() {
  const file = uploadFile.value
  if (!file) {
    notify(t('ابتدا یک فایل انتخاب کنید.'), 'error')
    return
  }
  uploading.value = true
  try {
    const fd = new FormData()
    fd.append('file', file)
    // title / mode / access travel as URL-encoded query params on the endpoint.
    await api.upload(endpoints.adminMedia({
      title: uploadForm.value.title || file.name,
      mode: String(uploadForm.value.mode),
      access: String(uploadForm.value.access)
    }), fd)
    uploadOpen.value = false
    notify(t('فایل با موفقیت بارگذاری شد.'))
    page.value = 0
    await load()
  } catch (e: any) {
    notify(e?.message || t('خطا'), 'error')
  } finally {
    uploading.value = false
  }
}

/* ---------------- edit ---------------- */
const editOpen = ref(false)
const editing = ref<AnyRecord | null>(null)
const saving = ref(false)
const editForm = ref<{ title: string; mode: SelectValue; access: SelectValue }>({ title: '', mode: 'media', access: 'public' })

function openEditor(a: AnyRecord) {
  editing.value = a
  editForm.value = {
    title: String(a.title ?? ''),
    mode: String(a.mode || 'media'),
    access: String(a.access || 'public')
  }
  editOpen.value = true
}

async function saveEdit() {
  if (!editing.value) return
  saving.value = true
  try {
    await api.patch(endpoints.adminMediaUpdate(String(editing.value.id)), {
      title: editForm.value.title,
      mode: String(editForm.value.mode),
      access: String(editForm.value.access)
    })
    editOpen.value = false
    notify(t('تغییرات فایل ذخیره شد.'))
    await load()
  } catch (e: any) {
    notify(e?.message || t('خطا'), 'error')
  } finally {
    saving.value = false
  }
}

/* ---------------- publisher approval ---------------- */
const approvingId = ref<string | null>(null)

async function setApproval(a: AnyRecord, approved: boolean) {
  approvingId.value = String(a.id)
  try {
    await api.post(endpoints.adminMediaApprove(String(a.id)), { approved })
    notify(approved ? t('فایل ناشر تایید شد.') : t('فایل ناشر رد شد.'))
    await load()
  } catch (e: any) {
    notify(e?.message || t('خطا'), 'error')
  } finally {
    approvingId.value = null
  }
}

/* ---------------- copy link / delete ---------------- */
async function copyLink(a: AnyRecord, download: boolean) {
  const url = shareUrl(download ? a.download_url : a.url)
  if (!url) {
    notify(t('لینکی برای این فایل ثبت نشده است.'), 'error')
    return
  }
  try {
    await navigator.clipboard.writeText(url)
  } catch {
    // fallback for non-secure contexts where the async clipboard API is unavailable
    const area = document.createElement('textarea')
    area.value = url
    area.setAttribute('readonly', '')
    area.style.position = 'fixed'
    area.style.opacity = '0'
    document.body.appendChild(area)
    area.select()
    let ok = false
    try { ok = document.execCommand('copy') } catch { ok = false }
    document.body.removeChild(area)
    if (!ok) {
      notify(t('کپی خودکار ممکن نشد؛ لینک را دستی کپی کنید.'), 'error')
      return
    }
  }
  notify(download ? t('لینک دانلود کپی شد.') : t('لینک کپی شد.'))
}

async function removeAsset(a: AnyRecord) {
  const ok = await askConfirm(
    t('فایل {name} برای همیشه حذف شود؟ لینک‌هایی که از آن استفاده می‌کنند از کار می‌افتند.', { name: a.title || a.filename || '' }),
    t('حذف فایل'),
    t('حذف')
  )
  if (!ok) return
  try {
    await api.delete(endpoints.adminMediaUpdate(String(a.id)))
    notify(t('فایل حذف شد.'))
    await load()
  } catch (e: any) {
    notify(e?.message || t('خطا'), 'error')
  }
}

onMounted(load)
onBeforeUnmount(() => { if (debounceTimer) clearTimeout(debounceTimer) })
</script>

<style scoped>
.media-kind-select {
  min-width: 150px;
  flex: none;
}

.media-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
  gap: 14px;
  align-items: stretch;
}

.media-card {
  display: flex;
  flex-direction: column;
  padding: 9px;
  border-radius: 17px;
  transition: transform .2s, box-shadow .2s, border-color .2s;
}

.media-card:hover {
  transform: translateY(-3px);
  box-shadow: 0 16px 38px rgba(0, 0, 0, .35);
}

/* ---- thumbnail ---- */
.media-thumb {
  position: relative;
  height: 116px;
  border-radius: 11px;
  overflow: hidden;
  border: 1px solid var(--line);
  background: #0a0f17;
}

.media-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.thumb-fallback {
  width: 100%;
  height: 100%;
  display: grid;
  place-items: center;
}

.is-video .thumb-fallback {
  color: #ed8bc9;
  background: radial-gradient(circle at 50% 28%, rgba(237, 139, 201, .14), transparent 62%), linear-gradient(160deg, #171226, #0b0e16);
}

.is-audio .thumb-fallback {
  color: #7ed4b0;
  background: radial-gradient(circle at 50% 28%, rgba(126, 212, 176, .13), transparent 62%), linear-gradient(160deg, #10201b, #0b0e16);
}

.is-file .thumb-fallback,
.is-image .thumb-fallback {
  color: #8ed6e7;
  background: radial-gradient(circle at 50% 28%, rgba(142, 214, 231, .12), transparent 62%), linear-gradient(160deg, #121b28, #0b0e16);
}

.thumb-duration {
  position: absolute;
  bottom: 7px;
  inset-inline-start: 7px;
  padding: 2px 8px;
  border-radius: 7px;
  border: 1px solid rgba(177, 199, 220, .16);
  background: rgba(5, 8, 13, .8);
  color: #aeb9c9;
  font-size: 8.5px;
  font-weight: 700;
}

.k-chip {
  position: absolute;
  top: 7px;
  inset-inline-end: 7px;
  padding: 2.5px 8px;
  border-radius: 8px;
  border: 1px solid;
  background: rgba(6, 9, 15, .82);
  backdrop-filter: blur(6px);
  font-size: 8.5px;
  font-weight: 800;
}

.k-image { color: #8ed6e7; border-color: rgba(142, 214, 231, .35); }
.k-video { color: #ed8bc9; border-color: rgba(237, 139, 201, .35); }
.k-audio { color: #7ed4b0; border-color: rgba(126, 212, 176, .35); }
.k-file { color: #9aa8ba; border-color: rgba(154, 168, 186, .32); }

/* ---- body ---- */
.media-body {
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding: 10px 4px 3px;
  flex: 1;
  min-width: 0;
}

.media-body h3 {
  margin: 0;
  font-size: 12px;
  font-weight: 900;
  color: #eef3f8;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.media-filename {
  display: block;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 8.5px;
  color: #77839a;
  direction: ltr;
  text-align: right;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.media-meta {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  color: #8fa0b3;
  font-size: 9.5px;
  font-weight: 700;
}

.media-meta span {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
}

.media-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.tag {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 8px;
  border-radius: 8px;
  border: 1px solid;
  font-size: 9px;
  font-weight: 800;
  white-space: nowrap;
}

.tag-media { color: #8ed6e7; border-color: rgba(142, 214, 231, .28); background: rgba(142, 214, 231, .07); }
.tag-download { color: #af8bfa; border-color: rgba(175, 139, 250, .28); background: rgba(175, 139, 250, .07); }
.tag-public { color: #7ed4b0; border-color: rgba(126, 212, 176, .28); background: rgba(126, 212, 176, .07); }
.tag-restricted { color: #e7bd7a; border-color: rgba(231, 189, 122, .3); background: rgba(231, 189, 122, .07); }
.tag-pending { color: #e7bd7a; border-color: rgba(231, 189, 122, .42); background: rgba(231, 189, 122, .1); animation: pending-pulse 2s ease-in-out infinite; }

@keyframes pending-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: .55; }
}

/* ---- pending approval block ---- */
.media-pending {
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding: 8px;
  border-radius: 10px;
  border: 1px dashed rgba(231, 189, 122, .42);
  background: rgba(231, 189, 122, .06);
}

.pending-actions {
  display: flex;
  gap: 5px;
}

.pending-actions .btn { flex: 1; }

.approve-btn { color: #a4e5c8; border-color: rgba(126, 212, 176, .35); }
.reject-btn { color: #f4b3bb; border-color: rgba(237, 146, 157, .3); }

/* ---- actions ---- */
.media-actions {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-top: auto;
  padding-top: 10px;
  border-top: 1px solid var(--line);
}

.copy-actions,
.manage-actions {
  display: flex;
  gap: 5px;
  min-width: 0;
}

.copy-actions .btn,
.manage-actions .btn {
  flex: 1 1 auto;
  min-width: 0;
}

.delete-btn { color: #f4b3bb; border-color: rgba(237, 146, 157, .3); }
.delete-btn:hover { background: rgba(237, 146, 157, .1); }

/* ---- skeletons ---- */
.media-skel {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 10px;
}

.sk-thumb { height: 116px; border-radius: 11px; }
.sk-line { height: 10px; border-radius: 5px; }

.spin { animation: media-spin 1s linear infinite; }

@keyframes media-spin {
  to { transform: rotate(360deg); }
}

@media (max-width: 760px) {
  .media-grid { gap: 10px; }
  .media-card { padding: 7px; }
  .media-thumb { height: 104px; }
  .sk-thumb { height: 104px; }
}

@media (max-width: 400px) {
  .copy-actions,
  .manage-actions { flex-wrap: wrap; }
  .copy-actions .btn,
  .manage-actions .btn { flex: 1 1 100%; }
}
</style>
