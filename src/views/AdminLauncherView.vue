<template>
  <div class="view-stack">
    <div class="page-heading-row">
      <div>
        <span class="eyebrow">LAUNCHER OPERATIONS</span>
        <h1>{{ $t('انتشارهای لانچر') }}</h1>
        <p>{{ $t('بارگذاری نسخه‌های جدید لانچر، انتشار، لغو انتشار و حذف نسخه‌ها از این بخش انجام می‌شود؛ لانچرهای نصب‌شده به‌صورت خودکار از همین کانال به‌روزرسانی می‌شوند.') }}</p>
      </div>
      <button class="btn btn-primary" @click="openUpload">
        <Plus :size="16" />
        {{ $t('انتشار نسخه جدید') }}
      </button>
    </div>

    <div class="launcher-stats-row">
      <div class="stat-card">
        <span class="stat-label">{{ $t('کل نسخه‌ها') }}</span>
        <strong class="stat-value" dir="ltr">{{ releases.length }}</strong>
      </div>
      <div class="stat-card">
        <span class="stat-label">{{ $t('منتشرشده') }}</span>
        <strong class="stat-value stat-ok" dir="ltr">{{ publishedCount }}</strong>
      </div>
      <div class="stat-card">
        <span class="stat-label">{{ $t('آخرین نسخه') }}</span>
        <strong class="stat-value" dir="ltr">{{ latestVersion || '—' }}</strong>
      </div>
      <div class="stat-card">
        <span class="stat-label">{{ $t('کاربران آنلاین (۴۵ ثانیه اخیر)') }}</span>
        <strong class="stat-value" dir="ltr">{{ activeUsers }}</strong>
      </div>
    </div>

    <div class="search-toolbar">
      <button class="btn btn-outline btn-sm" :disabled="loading" @click="loadReleases">
        <RefreshCw :size="14" />
        {{ $t('بروزرسانی') }}
      </button>
    </div>

    <div v-if="loading" class="empty-inline">{{ $t('در حال دریافت نسخه‌ها...') }}</div>
    <div v-else-if="!releases.length" class="empty-inline">{{ $t('هنوز نسخه‌ای برای لانچر منتشر نشده است.') }}</div>

    <div v-else class="table-panel">
      <table>
        <thead>
          <tr>
            <th>{{ $t('نسخه') }}</th>
            <th>{{ $t('کانال') }}</th>
            <th>{{ $t('وضعیت') }}</th>
            <th>{{ $t('حجم') }}</th>
            <th>{{ $t('کاربران فعال') }}</th>
            <th>{{ $t('تاریخ') }}</th>
            <th class="launcher-actions-head">{{ $t('عملیات') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="r in releases" :key="r.id">
            <td><b class="launcher-version" dir="ltr">v{{ r.version }}</b></td>
            <td><span class="chip" dir="ltr">{{ r.channel }}</span></td>
            <td>
              <span class="status-pill" :class="`status-${r.status}`"><i></i>{{ releaseStatusLabel(r.status) }}</span>
            </td>
            <td>{{ formatBytes(r.size_bytes) }}</td>
            <td><button class="btn btn-outline btn-xs" @click="openViewerModal(r)">{{ r.active_users ?? 0 }} · {{ $t('مشاهده کاربران') }}</button></td>
            <td>{{ formatDate(r.published_at || r.created_at) }}</td>
            <td class="launcher-actions">
              <button v-if="r.status !== 'published'" class="btn btn-primary btn-xs" @click="changeReleaseStatus(r, 'published')">
                <Upload :size="13" />{{ $t('انتشار') }}
              </button>
              <button v-if="r.status === 'published'" class="btn btn-outline btn-xs" @click="changeReleaseStatus(r, 'deprecated')">
                {{ $t('منسوخ') }}
              </button>
              <button
                v-if="r.status === 'published' || r.status === 'deprecated'"
                class="btn btn-outline btn-xs"
                @click="changeReleaseStatus(r, 'withdrawn')"
              >{{ $t('لغو انتشار') }}</button>
              <button class="btn btn-outline btn-xs danger-btn" @click="deleteRelease(r)">
                <Trash2 :size="13" />{{ $t('حذف') }}
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Upload new release -->
    <AppModal
      :open="uploadOpen"
      :title="$t('انتشار نسخه جدید لانچر')"
      :subtitle="'Rayler Launcher · stable channel'"
      @close="uploadOpen = false"
    >
      <div class="form-grid">
        <label class="field-label">
          <span>{{ $t('شماره نسخه') }}</span>
          <input v-model.trim="uploadForm.version" class="form-control" dir="ltr" placeholder="1.4.2" />
        </label>
        <label class="field-label">
          <span>{{ $t('کانال انتشار') }}</span>
          <AppSelect v-model="uploadForm.channel" :options="channelOptions" :searchable="false" />
        </label>
        <label class="field-label">
          <span>{{ $t('حداقل نسخه سازگار') }}</span>
          <input v-model.trim="uploadForm.min_launcher_version" class="form-control" dir="ltr" placeholder="1.0.0" />
        </label>
        <AppFileInput v-model="uploadForm.file" accept=".zip,application/zip" :placeholder="$t('فایل ZIP بسته لانچر را انتخاب کنید')" />
        <AppFileInput v-model="uploadForm.setupFile" accept=".exe,application/octet-stream" :placeholder="$t('فایل نصب‌کننده Setup.exe (اختیاری — دانلود اصلی کاربران)')" />
        <AppFileInput v-model="uploadForm.setupMsiFile" accept=".msi,application/octet-stream" :placeholder="$t('فایل نصب‌کننده Setup.msi (اختیاری — نسخه‌ی جایگزین وقتی Setup.exe باز نمی‌شود)')" />
      </div>
      <div class="modal-foot">
        <button class="btn btn-quiet" @click="uploadOpen = false">{{ $t('انصراف') }}</button>
        <button class="btn btn-primary" :disabled="uploading" @click="uploadRelease">
          <Loader2 v-if="uploading" :size="15" class="animate-spin" />
          {{ $t('انتشار') }}
        </button>
      </div>
    </AppModal>

    <AppModal :open="viewerOpen" :title="viewerTitle" :subtitle="`${viewerRows.length} ${t('کاربر آنلاین')}`" :width="620" @close="viewerOpen = false">
      <div v-if="!viewerRows.length" class="empty-inline">{{ t('در حال حاضر کاربری در این نسخه آنلاین نیست.') }}</div>
      <template v-else>
        <small class="viewer-hint">{{ t('برای مدیریت حساب، روی هر کاربر کلیک کنید.') }}</small>
        <div class="viewer-list">
          <button v-for="viewer in viewerRows" :key="viewer.user_id || viewer.username" type="button"
                  class="viewer-item" :class="{ clickable: viewer.user_id != null }" :disabled="viewer.user_id == null"
                  :title="viewer.user_id != null ? t('مدیریت این کاربر') : undefined"
                  @click="openViewerUser(viewer)">
            <img v-if="viewer.avatar_url" :src="viewer.avatar_url" alt="" />
            <span v-else class="viewer-avatar">{{ String(viewer.display_name || viewer.username || '?').slice(0, 1).toUpperCase() }}</span>
            <span class="viewer-detail">
              <b>{{ viewer.display_name || viewer.username || t('کاربر') }}</b>
              <small><span dir="ltr">@{{ viewer.username || '—' }}</span> · {{ viewer.email || '—' }}</small>
            </span>
            <span class="viewer-side">
              <span class="chip viewer-version-chip" dir="ltr">v{{ viewer.version || '?' }}</span>
              <time>{{ viewer.last_seen_at ? formatDate(viewer.last_seen_at) : '—' }}</time>
            </span>
          </button>
        </div>
      </template>
    </AppModal>

    <AdminUserModal :open="selectedUserId != null" :user-id="selectedUserId" @close="selectedUserId = null" @updated="refreshLiveCounts"/>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { Loader2, Plus, RefreshCw, Trash2, Upload } from 'lucide-vue-next'
import { api, askConfirm, endpoints, formatBytes, formatDate, notify } from '../api/client'
import { t } from '../i18n'
import AdminUserModal from '../components/admin/AdminUserModal.vue'
import AppFileInput from '../components/ui/AppFileInput.vue'
import AppModal from '../components/ui/AppModal.vue'
import AppSelect from '../components/ui/AppSelect.vue'

type AnyRecord = Record<string, any>

const LAUNCHER_CODE = '__launcher__'

const releases = ref<AnyRecord[]>([])
const loading = ref(false)
const uploading = ref(false)
const uploadOpen = ref(false)
const uploadForm = ref({
  version: '',
  channel: 'stable',
  min_launcher_version: '1.0.0',
  file: null as File | null,
  setupFile: null as File | null,
  setupMsiFile: null as File | null
})

const channelOptions = [
  { value: 'stable', label: t('پایدار (stable)') },
  { value: 'beta', label: t('آزمایشی (beta)') }
]

const publishedCount = computed(() => releases.value.filter((r) => r.status === 'published').length)
const latestVersion = computed(() => {
  const published = releases.value.find((r) => r.status === 'published')
  return String((published || releases.value[0])?.version || '')
})
const activeUsers = ref(0)
const viewerOpen = ref(false)
const viewerTitle = ref('')
const viewerRows = ref<AnyRecord[]>([])
const selectedUserId = ref<string | number | null>(null)
function openViewerModal(release: AnyRecord) {
  viewerTitle.value = `${t('کاربران آنلاین نسخه')} ${release.version}`
  viewerRows.value = Array.isArray(release.live_viewers) ? release.live_viewers : []
  viewerOpen.value = true
}
function openViewerUser(viewer: AnyRecord) {
  if (viewer.user_id == null) return
  selectedUserId.value = viewer.user_id as string | number
}
let liveRefreshTimer: ReturnType<typeof setInterval> | null = null

async function refreshLiveCounts() {
  try {
    const live = await api.get<AnyRecord>(`/v1/admin/products/${LAUNCHER_CODE}/live`)
    activeUsers.value = Number(live?.online_users || 0)
    const byVersion = new Map<string, AnyRecord>(
      (Array.isArray(live?.versions) ? live.versions : []).map((item: AnyRecord) => [String(item.version), item] as [string, AnyRecord])
    )
    releases.value = releases.value.map((release) => {
      const usage = byVersion.get(String(release.version)) || {}
      return { ...release, active_users: Number(usage.online_users || 0), live_viewers: Array.isArray(usage.viewers) ? usage.viewers : [] }
    })
  } catch {
    // Live presence is best-effort; the list simply keeps its previous counts.
  }
}

function releaseStatusLabel(status: string): string {
  const map: Record<string, string> = {
    draft: t('پیش‌نویس'),
    published: t('منتشرشده'),
    withdrawn: t('لغوشده'),
    deprecated: t('منسوخ')
  }
  return map[status] || status
}

async function loadReleases() {
  loading.value = true
  try {
    const data = await api.get<AnyRecord[]>(`/v1/admin/products/${LAUNCHER_CODE}/releases/all`)
    releases.value = Array.isArray(data) ? data : ((data as any)?.items || [])
    await refreshLiveCounts()
  } catch (e: any) {
    notify(e.message, 'error')
    releases.value = []
    activeUsers.value = 0
  } finally {
    loading.value = false
  }
}

function openUpload() {
  uploadForm.value = { version: '', channel: 'stable', min_launcher_version: '1.0.0', file: null, setupFile: null, setupMsiFile: null }
  uploadOpen.value = true
}

async function uploadRelease() {
  if (!uploadForm.value.version) {
    notify(t('شماره نسخه الزامی است.'), 'error')
    return
  }
  if (!uploadForm.value.file) {
    notify(t('انتخاب فایل بسته (ZIP) الزامی است.'), 'error')
    return
  }
  uploading.value = true
  try {
    const fd = new FormData()
    fd.append('version', uploadForm.value.version)
    fd.append('channel', uploadForm.value.channel)
    fd.append('min_launcher_version', uploadForm.value.min_launcher_version)
    fd.append('package', uploadForm.value.file)
    if (uploadForm.value.setupFile) fd.append('setup', uploadForm.value.setupFile)
    if (uploadForm.value.setupMsiFile) fd.append('setup_msi', uploadForm.value.setupMsiFile)
    await api.upload(`/v1/admin/products/${LAUNCHER_CODE}/releases`, fd)
    uploadOpen.value = false
    notify(t('نسخه جدید لانچر منتشر شد.'))
    await loadReleases()
  } catch (e: any) {
    notify(e.message, 'error')
  } finally {
    uploading.value = false
  }
}

async function changeReleaseStatus(r: AnyRecord, next: string) {
  const labels: Record<string, string> = {
    published: t('انتشار'),
    withdrawn: t('لغو انتشار'),
    deprecated: t('منسوخ‌کردن'),
    draft: t('بازگشت به پیش‌نویس')
  }
  if (!await askConfirm(
    t('وضعیت نسخه {version} به «{status}» تغییر می‌کند.', { version: r.version, status: releaseStatusLabel(next) }),
    t('تغییر وضعیت نسخه'),
    labels[next] || t('ادامه')
  )) return
  try {
    await api.post(
      `/v1/admin/products/${LAUNCHER_CODE}/releases/${encodeURIComponent(String(r.version))}/status`,
      { status: next }
    )
    notify(t('وضعیت نسخه به‌روزرسانی شد.'))
    await loadReleases()
  } catch (e: any) {
    notify(e.message, 'error')
  }
}

async function deleteRelease(r: AnyRecord) {
  if (!await askConfirm(
    t('نسخه {version} و فایل بسته آن برای همیشه حذف می‌شود. این عمل قابل بازگشت نیست.', { version: r.version }),
    t('حذف نسخه'),
    t('حذف')
  )) return
  try {
    await api.delete(endpoints.adminReleaseDelete(LAUNCHER_CODE, String(r.version)))
    notify(t('نسخه حذف شد.'))
    await loadReleases()
  } catch (e: any) {
    notify(e.message, 'error')
  }
}

onMounted(async () => {
  await loadReleases()
  liveRefreshTimer = setInterval(refreshLiveCounts, 15000)
})
onBeforeUnmount(() => {
  if (liveRefreshTimer) clearInterval(liveRefreshTimer)
})
</script>

<style scoped>
.launcher-stats-row {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  gap: 12px;
}
.stat-card {
  border: 1px solid var(--nova-line);
  border-radius: 14px;
  background: linear-gradient(145deg, rgba(23, 30, 44, .92), rgba(14, 19, 29, .95));
  padding: 14px 18px;
}
.stat-label { display: block; font-size: 10.5px; font-weight: 700; letter-spacing: .08em; color: var(--nova-muted); margin-bottom: 6px; }
.stat-value { font-size: 20px; font-weight: 800; color: #f4f5fa; }
.stat-value.stat-ok { color: var(--nova-lime); }
.launcher-version { font-family: 'JetBrains Mono', ui-monospace, monospace; color: var(--nova-violet); }
.launcher-actions { text-align: end; white-space: nowrap; }
.launcher-actions-head { text-align: end; }
.launcher-actions .btn + .btn { margin-inline-start: 6px; }
.danger-btn { color: #ff8fa6; }
/* Releases table stays scrollable on small screens instead of breaking the layout. */
.table-panel { overflow-x: auto; }
.table-panel table { min-width: 760px; }
.viewer-hint { display:block; margin-bottom:9px; color:var(--nova-muted); font-size:10px; }
.viewer-list { display:grid; gap:8px; max-height: min(55vh,520px); overflow:auto; }
.viewer-item { display:flex; align-items:center; gap:11px; width:100%; padding:10px 12px; border:1px solid var(--nova-line); border-radius:12px; background:rgba(255,255,255,.02); color:inherit; font:inherit; text-align:start; cursor:default; }
.viewer-item.clickable { cursor:pointer; transition:border-color .15s, background .15s, transform .15s; }
.viewer-item.clickable:hover { border-color:rgba(200,241,105,.4); background:rgba(200,241,105,.06); }
.viewer-item.clickable:active { transform:scale(.99); }
.viewer-item:disabled { opacity:.75; }
.viewer-item img,.viewer-avatar { width:34px;height:34px;border-radius:11px;object-fit:cover;display:grid;place-items:center;background:rgba(200,241,105,.12);color:var(--nova-lime);font-weight:800; }
.viewer-detail { display:grid;min-width:0;flex:1;gap:2px; }
.viewer-detail b { color:#e6eaf2; font-size:11px; }
.viewer-detail small { color:var(--nova-muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap; }
.viewer-side { display:flex; flex-direction:column; align-items:flex-end; gap:4px; flex:none; }
.viewer-version-chip { font-size:9px; }
.viewer-item time { color:var(--nova-muted);font-size:10px; }

.form-grid { display: flex; flex-direction: column; gap: 14px; }
.modal-foot { display: flex; justify-content: flex-end; gap: 10px; margin-top: 18px; }
</style>
