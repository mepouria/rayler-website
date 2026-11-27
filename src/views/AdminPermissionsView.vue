<template>
  <div class="view-stack admin-permissions-view">
    <SectionHeading :eyebrow="$t('OWNER ONLY')" :title="$t('مدیریت دسترسی ادمین‌ها')" :description="$t('مالک همه‌کار می‌تواند؛ ابرمدیر و ادمین عادی از دسترسی پیش‌فرض نقششان شروع می‌کنند و مالک می‌تواند هر بخش را برای هرکدام تغییر دهد.')"/>

    <div v-if="loading" class="empty-inline">{{ $t('در حال دریافت...') }}</div>
    <template v-else>
      <!-- owner-only: staff bad-sport policy + verification grant permission -->
      <template v-if="auth.isOwner">
        <section class="content-panel owner-card">
          <div class="owner-card-head">
            <span class="eyebrow">OWNER POLICY</span>
            <h2>{{ $t('سیاست رفتار نامناسب برای ادمین‌ها') }}</h2>
            <p>{{ $t('کنترل می‌کند که تخطیف‌های Bad Sport برای ادمین‌ها هم ثبت شود یا نه.') }}</p>
          </div>
          <div class="owner-switch-row">
            <div class="owner-switch-copy">
              <b>{{ $t('ادمین‌ها مستثنا هستند') }}</b>
              <small>{{ $t('فعال باشد یعنی هیچ ادمینی به‌خاطر رفتار نامناسب محدود نمی‌شود.') }}</small>
            </div>
            <AppSwitch v-model="policyExempt" :disabled="policySaving" @update:model-value="savePolicy"/>
          </div>
          <div class="form-field">
            <label>{{ $t('مستثنا نشوند (آیدی‌های دیتابیسی، با کاما)') }}</label>
            <input v-model.trim="policyIncluded" class="form-control" dir="ltr" placeholder="12,34" @keydown.enter.prevent="savePolicy"/>
            <small class="form-hint">{{ $t('وقتی استثنا خاموش است، فقط همین آیدی‌ها از سیاست مستثنا می‌مانند. مثال: 12,34') }}</small>
          </div>
          <div class="owner-card-foot">
            <span v-if="policySaved" class="chip chip-green save-flash"><Check :size="11"/> {{ $t('ذخیره شد') }}</span>
            <button class="btn btn-primary btn-sm" :disabled="policySaving" @click="savePolicy">
              <InlineLoader v-if="policySaving" :px="12"/>
              {{ $t('ذخیره سیاست') }}
            </button>
          </div>
        </section>

        <section class="content-panel owner-card">
          <div class="owner-card-head">
            <span class="eyebrow">VERIFICATION GRANTS</span>
            <h2>{{ $t('اجازه‌ی تیک آبی/توسعه‌دهنده به ادمین‌ها') }}</h2>
            <p>{{ $t('وقتی خاموش باشد، فقط خودتان (مالک) می‌تواند تیک آبی و تگ توسعه‌دهنده بدهد؛ ادمین‌ها با خطای دوستانه رد می‌شوند.') }}</p>
          </div>
          <div class="owner-switch-row">
            <div class="owner-switch-copy">
              <b>{{ $t('ادمین‌ها اجازه اعطای تیک آبی/توسعه‌دهنده دارند') }}</b>
              <small class="mono-key">admin.can_grant_verifications</small>
            </div>
            <span v-if="grantSaving" class="owner-saving"><InlineLoader :px="12"/> {{ $t('در حال ذخیره...') }}</span>
            <AppSwitch v-else :model-value="canGrantVerifications" @update:model-value="saveCanGrant"/>
          </div>
        </section>
      </template>

      <div class="perm-legend content-panel">
        <span class="legend-item"><i class="dot read"/>{{ $t('فقط خواندن') }} — {{ $t('قابلیت مشاهده') }}</span>
        <span class="legend-item"><i class="dot write"/>{{ $t('نوشتن') }} — {{ $t('قابلیت مشاهده') }} + {{ $t('قابلیت ویرایش') }} + {{ $t('قابلیت حذف') }}</span>
        <span class="legend-item"><i class="dot none"/>{{ $t('بدون دسترسی') }}</span>
        <span class="legend-item muted"><ShieldCheck :size="13"/>{{ $t('ابرمدیرها و ادمین‌های عادی از دسترسی پیش‌فرض نقش شروع می‌کنند؛ فقط مالک می‌تواند این نقشه را تغییر دهد.') }}</span>
      </div>

      <!-- admins list -->
      <div class="perm-admin-list">
        <article v-for="admin in admins" :key="admin.database_id" class="content-panel perm-admin-card" :class="{owner: admin.is_owner}">
          <div class="pa-head">
            <span class="pa-avatar"><img v-if="admin.avatar_url" :src="abs(admin.avatar_url)" alt=""/><b v-else>{{ String(admin.username || 'R').slice(0,1).toUpperCase() }}</b></span>
            <div class="pa-names">
              <b>{{ admin.display_name || admin.username }}</b>
              <small dir="ltr">@{{ admin.username }} · #{{ admin.database_id }}</small>
            </div>
            <span class="role-chip" :class="{owner: admin.is_owner, superuser: admin.is_superuser}">{{ admin.is_owner ? $t('مالک') : admin.is_superuser ? $t('ابرادمین') : $t('ادمین') }}</span>
            <div class="pa-actions">
              <button v-if="!admin.is_owner && admin.custom" class="btn btn-quiet btn-xs" @click="resetPermissions(admin)">{{ $t('بازنشانی به پیش‌فرض نقش') }}</button>
              <button v-if="!admin.is_owner" class="btn btn-outline btn-sm" @click="openEditor(admin)">
                <Settings2 :size="13"/> {{ $t('سطح دسترسی‌ها') }}
              </button>
            </div>
          </div>
          <div class="pa-map">
            <span v-for="(label, section) in sections" :key="section" class="pa-cell" :class="levelClass(admin, section)">
              {{ label.split('·')[locale === 'fa' ? 0 : 1] }}
              <i>{{ levelLabel(admin, section) }}</i>
            </span>
          </div>
        </article>
        <div v-if="!admins.length" class="empty-inline">{{ $t('هیچ ادمینی وجود ندارد.') }}</div>
      </div>
    </template>

    <!-- editor -->
    <AppModal :open="editorOpen" :title="$t('سطح دسترسی‌ها')" :subtitle="editing ? `${editing.display_name || editing.username} · @${editing.username}` : ''" :width="720" @close="editorOpen=false">
      <div v-if="editing" class="perm-editor">
        <p class="perm-editor-hint">{{ editing.is_owner ? $t('مالک همیشه دسترسی کامل دارد و قابل تغییر نیست.') : $t('هر بخش را روی سطح دلخواه بگذارید؛ ابرمدیر و ادمین عادی هر دو قابل تنظیم هستند و ذخیره دقیقاً همین نقشه را اعمال می‌کند.') }}</p>
        <div class="perm-editor-rows">
          <div v-for="(label, section) in sections" :key="section" class="perm-row" :class="{disabled: !!editing.is_owner}">
            <b>{{ label.split('·')[locale === 'fa' ? 0 : 1] }}</b>
            <div class="perm-seg">
              <button v-for="level in levels" :key="level" type="button" class="seg-chip" :class="[level, {active: (draft[section] || 'none') === level}]" @click="draft[section] = level">{{ levelLabels[level] }}</button>
            </div>
          </div>
        </div>
      </div>
      <template #footer>
        <button class="btn btn-quiet" @click="editorOpen=false">{{ $t('انصراف') }}</button>
        <button class="btn btn-primary" :disabled="saving || !!editing?.is_owner" @click="save">
          <Loader2 v-if="saving" :size="14" class="spin"/>
          {{ $t('ذخیره دسترسی‌ها') }}
        </button>
      </template>
    </AppModal>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { Check, Loader2, Settings2, ShieldCheck } from 'lucide-vue-next'
import { api, apiBase, endpoints, notify } from '../api/client'
import { locale, t } from '../i18n'
import { useAuthStore } from '../stores/auth'
import SectionHeading from '../components/SectionHeading.vue'
import AppModal from '../components/ui/AppModal.vue'
import AppSwitch from '../components/ui/AppSwitch.vue'
import InlineLoader from '../components/ui/InlineLoader.vue'

const auth = useAuthStore()

const loading = ref(true)
const admins = ref<any[]>([])
const sections = ref<Record<string, string>>({})
const editorOpen = ref(false)
const editing = ref<any>(null)
const draft = ref<Record<string, string>>({})
const saving = ref(false)

const levels = ['none', 'read', 'write'] as const
const levelLabels: Record<string, string> = { none: t('هیچ'), read: t('خواندن'), write: t('نوشتن') }

function abs(url?: string | null) { return url ? (/^https?:/i.test(url) ? url : `${apiBase}${url}`) : '' }
function levelOf(admin: any, section: string): string {
  return String(admin?.permissions?.[section] || 'write')
}
function levelClass(admin: any, section: string) { return `is-${levelOf(admin, section)}` }
function levelLabel(admin: any, section: string) {
  const level = levelOf(admin, section)
  if (admin.is_owner) return t('دسترسی کامل')
  return levelLabels[level] || level
}

async function load() {
  loading.value = true
  try {
    const data = await api.get<any>(endpoints.adminPermissions)
    admins.value = data?.items || []
    sections.value = data?.sections || {}
  } catch (error: any) { notify(error?.message, 'error') }
  finally { loading.value = false }
}

function openEditor(admin: any) {
  editing.value = admin
  draft.value = {}
  Object.keys(sections.value).forEach((section) => {
    draft.value[section] = levelOf(admin, section)
  })
  editorOpen.value = true
}

async function save() {
  if (!editing.value || saving.value) return
  saving.value = true
  try {
    await api.put(endpoints.adminPermissionsUpdate(editing.value.database_id), draft.value)
    notify(t('دسترسی‌ها ذخیره شد.'))
    editorOpen.value = false
    await load()
  } catch (error: any) { notify(error?.message, 'error') }
  finally { saving.value = false }
}

async function resetPermissions(admin: any) {
  try {
    await api.delete(endpoints.adminPermissionsUpdate(admin.database_id))
    notify(t('دسترسی‌ها به پیش‌فرض نقش بازگشت.'))
    await load()
  } catch (error: any) { notify(error?.message, 'error') }
}

/* ───── owner-only cards: bad-sport policy + verification grant permission ───── */

const policyExempt = ref(true)
const policyIncluded = ref('')
const policySaving = ref(false)
const policySaved = ref(false)

const canGrantVerifications = ref(false)
const grantSaving = ref(false)

async function loadOwnerCards() {
  try {
    const data = await api.get<any>(endpoints.adminArenaBadSportPolicy)
    policyExempt.value = !!data?.admin_exempt
    policyIncluded.value = String(data?.admin_included ?? '')
  } catch (error: any) { notify(error?.message || t('خطا در دریافت سیاست'), 'error') }

  try {
    const settings = await api.get<any>(endpoints.adminArenaSettings)
    canGrantVerifications.value = Number(settings?.numeric?.['admin.can_grant_verifications'] ?? 0) === 1
  } catch { /* settings fetch is best-effort here */ }
}

function csvIds(value: string): string {
  return value
    .split(/[،,;\s]+/)
    .map((part) => part.trim())
    .filter((part) => /^\d+$/.test(part))
    .join(',')
}

async function savePolicy() {
  if (policySaving.value) return
  policySaving.value = true
  try {
    await api.put(endpoints.adminArenaBadSportPolicy, {
      admin_exempt: policyExempt.value,
      admin_included: csvIds(policyIncluded.value)
    })
    policySaved.value = true
    window.setTimeout(() => { policySaved.value = false }, 2600)
    notify(t('سیاست رفتار نامناسب ذخیره شد.'))
  } catch (error: any) {
    notify(error?.message || t('خطا در ذخیره سیاست'), 'error')
  } finally {
    policySaving.value = false
  }
}

async function saveCanGrant(next: boolean) {
  if (grantSaving.value) return
  grantSaving.value = true
  const previous = canGrantVerifications.value
  canGrantVerifications.value = next
  try {
    await api.put(endpoints.adminArenaSettings, { numeric: { 'admin.can_grant_verifications': next ? 1 : 0 } })
    notify(next ? t('ادمین‌ها حالا می‌توانند تیک آبی/توسعه‌دهنده بدهند.') : t('اعطای تیک آبی/توسعه‌دهنده فقط برای مالک است.'))
  } catch (error: any) {
    canGrantVerifications.value = previous
    notify(error?.message || t('خطا در ذخیره تنظیم'), 'error')
  } finally {
    grantSaving.value = false
  }
}

onMounted(() => {
  void load()
  if (auth.isOwner) void loadOwnerCards()
})
</script>

<style scoped>
.admin-permissions-view{min-width:0}
.perm-legend{display:flex;gap:18px;align-items:center;flex-wrap:wrap;padding:13px 16px;margin-bottom:14px;font-size:10px;color:#9aa8b9}
.legend-item{display:inline-flex;align-items:center;gap:7px}
.legend-item.muted{color:#7d8ea1}
.legend-item svg{color:#c8f169}
.dot{width:9px;height:9px;border-radius:3px}
.dot.read{background:rgba(142,214,231,.6)}
.dot.write{background:rgba(200,241,105,.75)}
.dot.none{background:rgba(190,205,225,.2)}

.perm-admin-list{display:grid;gap:12px}
.perm-admin-card{padding:16px 18px}
.perm-admin-card.owner{border-color:rgba(215,168,76,.4)}
.pa-head{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:14px}
.pa-avatar{width:44px;height:44px;border-radius:13px;overflow:hidden;display:grid;place-items:center;border:1px solid rgba(200,241,105,.28);background:rgba(200,241,105,.08);color:#c8f169;font-weight:900}
.pa-avatar img{width:100%;height:100%;object-fit:cover}
.pa-names{display:grid;gap:4px;flex:1;min-width:160px}
.pa-names b{color:#eef3ea;font-size:12.5px}
.pa-names small{color:#7d8ea1;font-size:9px;direction:ltr;text-align:start}
.role-chip{display:inline-flex;align-items:center;padding:5px 10px;border-radius:8px;background:rgba(200,241,105,.14);color:#d8f5a4;font-size:9px;font-weight:900}
.role-chip.superuser{background:rgba(142,214,231,.14);color:#8ed6e7}
.role-chip.owner{background:linear-gradient(135deg,#e7bd7a,#d7a84c);color:#241a05}
.pa-actions{display:flex;gap:8px;margin-inline-start:auto;flex-wrap:wrap}

.pa-map{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:7px}
.pa-cell{display:grid;gap:5px;padding:9px 11px;border:1px solid rgba(190,205,225,.12);border-radius:10px;background:rgba(255,255,255,.02);color:#9aa8b9;font-size:9.5px;font-weight:800}
.pa-cell i{font-style:normal;font-size:8px;color:#7d8ea1}
.pa-cell.is-read{border-color:rgba(142,214,231,.35)}
.pa-cell.is-read i{color:#8ed6e7}
.pa-cell.is-write{border-color:rgba(200,241,105,.4);background:rgba(200,241,105,.05)}
.pa-cell.is-write i{color:#c8f169}

.perm-editor{display:grid;gap:12px}
.perm-editor-hint{margin:0;color:#8b98a9;font-size:10px;line-height:2}
.perm-editor-rows{display:grid;gap:8px;max-height:52vh;overflow-y:auto;padding-inline-end:4px}
.perm-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:11px 13px;border:1px solid rgba(190,205,225,.12);border-radius:11px;background:rgba(255,255,255,.02);flex-wrap:wrap}
.perm-row.disabled{opacity:.55}
.perm-row b{color:#dbe5f0;font-size:11px}
.perm-seg{display:inline-flex;border:1px solid rgba(190,205,225,.14);border-radius:10px;overflow:hidden}
.seg-chip{padding:8px 14px;border:0;background:transparent;color:#8b98a9;font-family:inherit;font-size:10px;font-weight:800;cursor:pointer;transition:background .15s,color .15s}
.seg-chip.none.active{background:rgba(190,205,225,.14);color:#c8d6e3}
.seg-chip.read.active{background:rgba(142,214,231,.16);color:#8ed6e7}
.seg-chip.write.active{background:rgba(200,241,105,.16);color:#c8f169}
.spin{animation:perm-spin 1s linear infinite}
@keyframes perm-spin{to{transform:rotate(360deg)}}

.owner-card{padding:17px 18px;margin-bottom:14px;display:grid;gap:13px;border-color:rgba(215,168,76,.32)}
.owner-card-head h2{margin:7px 0 0;font-size:14.5px;color:#f2e7cf}
.owner-card-head p{margin:5px 0 0;color:#8b98a9;font-size:10px;line-height:1.9}
.owner-card-head .eyebrow{color:#e7bd7a}
.owner-switch-row{display:flex;align-items:center;justify-content:space-between;gap:13px;padding:12px 14px;border:1px solid rgba(190,205,225,.12);border-radius:12px;background:rgba(255,255,255,.02);flex-wrap:wrap}
.owner-switch-copy{display:grid;gap:4px;min-width:0;flex:1}
.owner-switch-copy b{color:#dfe7f1;font-size:11.5px}
.owner-switch-copy small{color:#7d8ea1;font-size:9.5px;line-height:1.8}
.mono-key{font-family:ui-monospace,monospace;direction:ltr;text-align:right;color:#5d6b7d;letter-spacing:.4px}
.owner-card-foot{display:flex;align-items:center;justify-content:flex-end;gap:10px}
.owner-saving{display:inline-flex;align-items:center;gap:7px;color:#8b98a9;font-size:10px;font-weight:800}
.save-flash{animation:ownerFlash 2.5s ease forwards}
@keyframes ownerFlash{0%{opacity:0}12%{opacity:1}78%{opacity:1}100%{opacity:0}}
@media(max-width:640px){.owner-card{padding:14px}}
@media(max-width:640px){.perm-seg{width:100%}.seg-chip{flex:1}.pa-map{grid-template-columns:repeat(auto-fill,minmax(130px,1fr))}}
</style>
