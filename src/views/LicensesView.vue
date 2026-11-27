<template>
  <div class="view-stack">
    <SectionHeading :eyebrow="$t('LICENSE MANAGEMENT')" :title="$t('لایسنس‌های من')" :description="$t('دسترسی‌ها، صندلی‌ها، اعضای دعوت‌شده و دستگاه‌های متصل را مدیریت کنید.')"/>
    <LoadingState v-if="loading"/>
    <template v-else>
      <div v-if="licenses.length" class="license-grid">
        <article
          v-for="(l, index) in licenses"
          :key="String(licenseRef(l) || l.id)"
          v-reveal="{ delay: (index % 2) * 70 }"
          class="liquid-glass liquid-glass-hover license-card"
          :class="edgeClass(l)">
          <!-- Head: glyph + product/plan + status pill -->
          <div class="license-head">
            <span class="license-glyph"><KeyRound :size="18"/></span>
            <div class="license-head-copy">
              <b class="license-product">{{ productName(l) }}</b>
              <small class="license-plan">{{ planLine(l) }}</small>
            </div>
            <span class="status-pill" :class="statusClass(l.status)"><i></i>{{ statusLabel(l.status) }}</span>
          </div>

          <div v-if="l.is_valid === false" class="license-invalid">
            <ShieldAlert :size="13"/> {{ $t('این لایسنس معتبر نیست.') }}
          </div>

          <!-- Masked license key with reveal + copy -->
          <div class="license-key-row">
            <span class="license-key mono" dir="ltr">{{ revealed(l) ? fullKey(l) : maskedKey(l) }}</span>
            <span class="license-key-actions">
              <button v-if="fullKey(l)" class="btn btn-quiet btn-xs" :title="revealed(l) ? $t('پنهان کردن کلید') : $t('نمایش کلید')" @click="toggleReveal(l)">
                <Eye v-if="!revealed(l)" :size="13"/>
                <EyeOff v-else :size="13"/>
              </button>
              <button v-if="fullKey(l)" class="btn btn-quiet btn-xs" :title="$t('کپی کلید')" @click="copy(fullKey(l)!)"><Copy :size="13"/></button>
            </span>
          </div>

          <!-- Meta chips -->
          <div class="license-meta">
            <span class="chip"><CalendarDays :size="11"/> {{ $t('انقضا: {date}', {date: l.expires_at || l.expiresAt ? formatDate(l.expires_at || l.expiresAt) : $t('دائمی')}) }}</span>
            <span class="chip"><Monitor :size="11"/> {{ $t('حداکثر {count} دستگاه', {count: num(l.max_hwid ?? l.maxHwid, 1)}) }}</span>
            <span class="chip"><Users :size="11"/> {{ $t('خریداری‌شده: {count}', {count: num(purchasedSeats(l))}) }}</span>
            <span v-if="l.role" class="chip" :class="isOwner(l) ? 'chip-cyan' : ''"><UserRound :size="11"/> {{ isOwner(l) ? $t('مالک') : $t('عضو') }}</span>
            <span v-for="(f, i) in featureList(l)" :key="i" class="chip chip-green"><Sparkles :size="11"/> {{ f }}</span>
          </div>

          <!-- Neutral segmented seat meter -->
          <div class="seat-meter">
            <div class="seat-meter-head">
              <b>{{ $t('صندلی‌ها: {used} / {limit}', {used: num(seatUsed(l)), limit: num(seatLimit(l))}) }}</b>
              <span v-if="num(seatLimit(l), 1) > 0 && num(seatUsed(l)) >= num(seatLimit(l), 1)" class="chip chip-amber">{{ $t('کامل') }}</span>
              <small v-else class="seat-free">{{ $t('{available} صندلی خالی', {available: num(availableSeats(l))}) }}</small>
            </div>
            <div class="seat-segments">
              <span
                v-for="s in seatSegmentCount(l)"
                :key="s"
                class="seat-segment"
                :class="{ filled: s <= filledSegments(l) }"/>
            </div>
          </div>

          <button class="btn btn-outline btn-block license-toggle" @click="toggleDetails(l)">
            {{ isExpanded(l) ? $t('بستن جزئیات') : $t('مدیریت اعضا و دستگاه‌ها') }} <ChevronDown :class="{rotated: isExpanded(l)}" :size="15"/>
          </button>

          <!-- Expanded management panel -->
          <div v-if="isExpanded(l)" class="liquid-glass license-details">
            <div class="detail-section">
              <div class="detail-section-title"><b>{{ $t('اعضای لایسنس') }}</b><span>{{ members.length }} {{ $t('عضو') }}</span></div>

              <div v-if="memberStats.seat_limit" class="detail-stats">
                <span class="chip chip-cyan">{{ $t('ظرفیت: {limit}', {limit: num(memberStats.seat_limit)}) }}</span>
                <span class="chip chip-accent">{{ $t('استفاده‌شده: {used}', {used: num(memberStats.seat_used)}) }}</span>
                <span class="chip chip-green">{{ $t('خالی: {available}', {available: num(memberStats.available_seats)}) }}</span>
              </div>

              <!-- Owner tools -->
              <template v-if="isOwner(l)">
                <form class="inline-form" @submit.prevent="inviteMember(l)">
                  <input v-model.trim="inviteIdentifier" class="form-control" :placeholder="$t('نام کاربری، شماره تماس یا ایمیل')"/>
                  <button class="btn btn-primary btn-sm" type="submit" :disabled="actionBusy"><UserPlus :size="14"/> {{ $t('دعوت') }}</button>
                </form>
                <div v-if="purchasedSeats(l) > 0" class="seat-limit-row">
                  <div class="seat-limit-field">
                    <span class="form-field-label">{{ $t('سقف صندلی‌های فعال') }}</span>
                    <AppSelect v-model="newSeatLimit" size="sm" :options="seatLimitOptions(l)" :clearable="false" :searchable="false" :disabled="actionBusy" />
                  </div>
                  <button class="btn btn-outline btn-sm" :disabled="actionBusy || !newSeatLimit" @click="saveSeatLimit(l)"><Save :size="14"/> {{ $t('ذخیره') }}</button>
                  <span class="form-hint">{{ $t('می‌توانید بعداً تا سقف {count} (تعداد خریداری‌شده) افزایش دهید.', {count: num(purchasedSeats(l))}) }}</span>
                </div>
              </template>
              <p v-else class="form-hint">{{ $t('فقط مالک لایسنس می‌تواند عضو دعوت کند یا تنظیمات را تغییر دهد.') }}</p>

              <div v-for="m in members" :key="String(m.account_id)" class="member-row">
                <div class="avatar avatar-small">{{ String(displayNameOf(m)).slice(0, 1).toUpperCase() }}</div>
                <div class="member-copy">
                  <b>{{ displayNameOf(m) }}</b>
                  <small>{{ m.email || m.phone || '—' }}</small>
                  <small v-if="m.accepted_at">{{ $t('عضویت از {date}', {date: formatDate(m.accepted_at)}) }}</small>
                </div>
                <div class="member-side">
                  <span class="chip" :class="m.role === 'owner' ? 'chip-cyan' : ''">{{ $t(m.role === 'owner' ? 'مالک' : m.status === 'pending' ? 'در انتظار پذیرش' : 'عضو') }}</span>
                  <span v-if="m.device_count != null" class="chip"><Monitor :size="11"/> {{ $t('{count} دستگاه', {count: num(m.device_count)}) }}</span>
                  <button v-if="isOwner(l) && m.role !== 'owner'" class="btn btn-danger-soft btn-xs" :title="$t('حذف عضو')" @click="removeMember(l, m)"><UserMinus :size="13"/> {{ $t('حذف عضو') }}</button>
                </div>
              </div>
              <div v-if="!members.length" class="empty-inline">{{ $t('عضوی در این لایسنس ثبت نشده است.') }}</div>
            </div>

            <div class="detail-section">
              <div class="detail-section-title"><b>{{ $t('دستگاه‌های فعال') }}</b><span>{{ devices.length }} {{ $t('دستگاه') }}</span></div>
              <div v-for="d in devices" :key="String(d.device_id || d.id)" class="device-row">
                <div class="device-icon"><Monitor :size="16"/></div>
                <div class="device-copy">
                  <b>{{ d.machine_name || d.deviceName || $t('دستگاه ناشناس') }}</b>
                  <small class="mono">{{ d.hwid || d.device_id || d.id }}</small>
                  <small>{{ $t('آخرین فعالیت: {date}', {date: formatDate(d.last_seen_at || d.lastSeenAt)}) }}</small>
                </div>
                <button v-if="isOwner(l)" class="btn btn-danger-soft btn-xs" @click="deactivateDevice(l, d)">{{ $t('غیرفعال‌سازی') }}</button>
              </div>
              <EmptyState v-if="!devices.length" :title="$t('دستگاه فعالی ثبت نشده')" :description="$t('پس از فعال‌سازی محصول، دستگاه‌ها در این بخش نمایش داده می‌شوند.')" :icon="Monitor"/>
            </div>
          </div>
        </article>
      </div>
      <EmptyState v-else :title="$t('هنوز لایسنسی ندارید')" :description="$t('با خرید یک پلن یا فعال‌سازی کلید لایسنس، دسترسی‌های شما اینجا نمایش داده می‌شوند.')" :icon="KeyRound">
        <RouterLink to="/products" class="btn btn-primary">{{ $t('مشاهده محصولات') }}</RouterLink>
      </EmptyState>
    </template>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { CalendarDays, ChevronDown, Copy, Eye, EyeOff, KeyRound, Monitor, Save, ShieldAlert, Sparkles, UserMinus, UserPlus, UserRound, Users } from 'lucide-vue-next'
import { api, askConfirm, formatDate, notify } from '../api/client'
import { t } from '../i18n'
import { copyText } from '../utils/clipboard'
import { vReveal } from '../composables/useReveal'
import { useAuthStore } from '../stores/auth'
import SectionHeading from '../components/SectionHeading.vue'
import LoadingState from '../components/LoadingState.vue'
import EmptyState from '../components/EmptyState.vue'
import AppSelect from '../components/ui/AppSelect.vue'

const auth = useAuthStore()

const loading = ref(true)
const actionBusy = ref(false)
const licenses = ref<any[]>([])
const expanded = ref<any>(null)
const members = ref<any[]>([])
const devices = ref<any[]>([])
const memberStats = ref<any>({})
const inviteIdentifier = ref('')
const newSeatLimit = ref<string | number | null>(null)
// Per-license key reveal state (Eye toggle) — default masked.
const revealedKeys = ref<Record<string, boolean>>({})

function num(value: any, fallback = 0): number {
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}

function licenseRef(l: any): string {
  return String(l?.license_key || l?.licenseKey || l?.key || l?.license_id || l?.id || l?.database_id || '')
}

function fullKey(l: any): string | null {
  const key = l?.license_key || l?.licenseKey || l?.key
  return key ? String(key) : null
}

function keyPrefix(l: any): string {
  return String(l?.key_prefix || l?.keyPrefix || 'RC')
}

/** Pure display helper — masked form (first 6 + dots + last 4) or prefix fallback. */
function maskedKey(l: any): string {
  const raw = fullKey(l)
  if (raw && raw.length > 10) return `${raw.slice(0, 6)}••••••${raw.slice(-4)}`
  return `${keyPrefix(l)}••••••••`
}

function revealed(l: any): boolean {
  return Boolean(revealedKeys.value[licenseRef(l)])
}

function toggleReveal(l: any) {
  const key = licenseRef(l)
  revealedKeys.value = { ...revealedKeys.value, [key]: !revealedKeys.value[key] }
}

function productName(l: any): string {
  return String(l?.product_id || l?.productId || t('محصول Rayler'))
}

/** Plan info line under the product name; falls back to the license id. */
function planLine(l: any): string {
  const plan = l?.plan_name || l?.planName || l?.plan_id || l?.planId
  const id = l?.license_id || l?.id || '—'
  return plan
    ? `${t('پلن: {plan}', {plan: String(plan)})} · ${t('شناسه: {id}', {id: String(id)})}`
    : t('شناسه: {id}', {id: String(id)})
}

function seatUsed(l: any) { return l?.seat_used ?? l?.seatUsed ?? 0 }
function seatLimit(l: any) { return l?.seat_limit ?? l?.seatLimit ?? 1 }
function purchasedSeats(l: any) { return num(l?.purchased_seats ?? l?.purchasedSeats ?? 0) }
function availableSeats(l: any) { return num(l?.available_seats ?? l?.availableSeats ?? Math.max(0, seatLimit(l) - seatUsed(l))) }

/** Segmented meter: one pill per seat, capped at 12 pills for big teams. */
function seatSegmentCount(l: any): number {
  return Math.min(Math.max(1, num(seatLimit(l), 1)), 12)
}
function filledSegments(l: any): number {
  const limit = Math.max(1, num(seatLimit(l), 1))
  const segments = seatSegmentCount(l)
  return Math.min(segments, Math.round((num(seatUsed(l)) / limit) * segments))
}

function isOwner(l: any): boolean {
  const role = String(l?.role || l?.license_role || '').toLowerCase()
  if (role === 'owner') return true
  const ownerId = l?.owner_account_id ?? l?.ownerUserId ?? l?.owner_user_id
  return ownerId != null && Number(ownerId) === Number(auth.user?.database_id)
}

function seatLimitOptions(l: any) {
  const max = Math.max(1, purchasedSeats(l))
  const current = Math.max(1, num(seatLimit(l), 1))
  const options: { value: number; label: string; hint?: string }[] = []
  for (let i = 1; i <= max; i++) options.push({ value: i, label: String(i), hint: i === current ? t('فعلی') : undefined })
  return options
}

function featureList(l: any): string[] {
  const features = l?.features ?? l?.feature_list
  if (!features) return []
  if (Array.isArray(features)) return features.map((f: any) => String(typeof f === 'object' ? (f?.name || f?.code || '') : f)).filter(Boolean)
  if (typeof features === 'string') return features.split(',').map((f) => f.trim()).filter(Boolean)
  if (typeof features === 'object') return Object.keys(features)
  return []
}

const statusMap: Record<string, string> = {
  active: t('فعال'),
  suspended: t('تعلیق‌شده'),
  revoked: t('لغوشده'),
  expired: t('منقضی'),
  pending: t('در انتظار')
}
function statusLabel(s: string) { return statusMap[String(s)] || s || '—' }
function statusClass(s: string) {
  const known = ['active', 'suspended', 'revoked', 'expired', 'pending']
  return known.includes(String(s)) ? `status-${s}` : 'status-withdrawn'
}

/** Colored left edge: active = mint lime, suspended = amber, revoked/expired = red. */
function edgeClass(l: any): string {
  const status = String(l?.status || '').toLowerCase()
  if (status === 'active') return 'edge-active'
  if (status === 'suspended') return 'edge-suspended'
  if (status === 'revoked' || status === 'expired') return 'edge-danger'
  return 'edge-neutral'
}

function displayNameOf(m: any): string {
  return m?.username || m?.email || m?.phone || t('عضو')
}

function isExpanded(l: any): boolean {
  return expanded.value != null && licenseRef(expanded.value) === licenseRef(l)
}

async function load() {
  try {
    const d = await api.get<any>('/v1/licenses/mine')
    licenses.value = Array.isArray(d) ? d : (d?.items || [])
  } catch (e: any) {
    notify(e.message, 'error')
  } finally {
    loading.value = false
  }
}

async function loadDetails(l: any) {
  const key = encodeURIComponent(licenseRef(l))
  const [m, d] = await Promise.all([
    api.get<any>(`/v1/license/${key}/members`),
    api.get<any>(`/v1/license/${key}/devices`)
  ])
  memberStats.value = m || {}
  members.value = Array.isArray(m) ? m : (m?.members || [])
  devices.value = Array.isArray(d) ? d : (d?.items || d?.devices || [])
}

async function toggleDetails(l: any) {
  if (expanded.value && licenseRef(expanded.value) === licenseRef(l)) {
    expanded.value = null
    return
  }
  expanded.value = l
  inviteIdentifier.value = ''
  newSeatLimit.value = Math.max(1, num(seatLimit(l), 1))
  try {
    await loadDetails(l)
  } catch (e: any) {
    notify(e.message, 'error')
    expanded.value = null
  }
}

async function inviteMember(l: any) {
  if (!inviteIdentifier.value) return
  actionBusy.value = true
  try {
    await api.post(`/v1/license/${encodeURIComponent(licenseRef(l))}/invite`, { identifier: inviteIdentifier.value })
    inviteIdentifier.value = ''
    await loadDetails(l)
    notify(t('دعوت عضو با موفقیت ثبت شد.'))
  } catch (e: any) {
    notify(e.message, 'error')
  } finally {
    actionBusy.value = false
  }
}

async function removeMember(l: any, m: any) {
  if (!await askConfirm(t('این عضو دیگر به لایسنس دسترسی نخواهد داشت.'), t('حذف عضو'), t('حذف عضو'))) return
  actionBusy.value = true
  try {
    await api.post(`/v1/license/${encodeURIComponent(licenseRef(l))}/remove-member`, { account_id: m.account_id })
    await loadDetails(l)
    notify(t('عضو از لایسنس حذف شد.'))
  } catch (e: any) {
    notify(e.message, 'error')
  } finally {
    actionBusy.value = false
  }
}

async function saveSeatLimit(l: any) {
  if (!newSeatLimit.value) return
  actionBusy.value = true
  try {
    await api.post(`/v1/license/${encodeURIComponent(licenseRef(l))}/set-seat-limit`, { newLimit: Number(newSeatLimit.value) })
    await Promise.all([loadDetails(l), load()])
    notify(t('سقف صندلی‌ها به‌روزرسانی شد.'))
  } catch (e: any) {
    notify(e.message, 'error')
  } finally {
    actionBusy.value = false
  }
}

async function deactivateDevice(l: any, d: any) {
  if (!await askConfirm(t('دستگاه انتخاب‌شده از این لایسنس غیرفعال می‌شود.'), t('غیرفعال‌سازی دستگاه'), t('غیرفعال‌سازی'))) return
  actionBusy.value = true
  try {
    const deviceId = encodeURIComponent(String(d.device_id || d.id))
    await api.post(`/v1/license/${encodeURIComponent(licenseRef(l))}/devices/${deviceId}/deactivate`)
    await loadDetails(l)
    notify(t('دستگاه غیرفعال شد.'))
  } catch (e: any) {
    notify(e.message, 'error')
  } finally {
    actionBusy.value = false
  }
}

async function copy(value: string) {
  if (!value) return
  const ok = await copyText(value)
  if (ok) notify(t('کلید لایسنس کپی شد.'))
  else notify(t('کپی در دسترس نیست. از انتخاب دستی متن استفاده کنید.'), 'error')
}

onMounted(load)
</script>

<style scoped>
.license-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(360px,1fr));gap:15px}
.license-card{--edge:#aeb8c6;--edge-soft:rgba(174,184,198,.14);--edge-line:rgba(174,184,198,.34);position:relative;display:flex;flex-direction:column;gap:13px;padding:17px 17px 15px}
/* Colored left status edge (replaces the old alarm-red top bar); no overflow:hidden so AppSelect popovers are not clipped */
.license-card::before{content:"";position:absolute;inset-block:0;inset-inline-start:0;width:3px;border-start-start-radius:16px;border-end-start-radius:16px;background:var(--edge);box-shadow:0 0 14px -3px var(--edge)}
.edge-active{--edge:#7ed4b0;--edge-soft:rgba(126,212,176,.13);--edge-line:rgba(126,212,176,.36)}
.edge-suspended{--edge:#e7bd7a;--edge-soft:rgba(231,189,122,.13);--edge-line:rgba(231,189,122,.36)}
.edge-danger{--edge:#ed929d;--edge-soft:rgba(237,146,157,.12);--edge-line:rgba(237,146,157,.34)}
.license-head{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.license-glyph{display:grid;place-items:center;flex:none;width:44px;height:44px;border:1px solid var(--edge-line);border-radius:14px;background:var(--edge-soft);color:var(--edge)}
.license-head-copy{display:flex;flex-direction:column;gap:3px;flex:1;min-width:0}
.license-product{color:#eef1f6;font-size:12.5px;font-weight:900;letter-spacing:-.2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.license-plan{color:#7c8899;font-size:9px;font-weight:700}
.license-invalid{display:flex;align-items:center;gap:8px;padding:8px 11px;border:1px solid rgba(237,146,157,.3);border-radius:11px;background:rgba(237,146,157,.07);color:#f4b3bb;font-size:9.5px;font-weight:800}
.license-key-row{display:flex;align-items:center;justify-content:space-between;gap:9px;padding:9px 12px;border:1px solid var(--line);border-radius:12px;background:rgba(8,12,19,.42)}
.license-key{color:#dbe6f2;font-size:12px;font-weight:800;letter-spacing:.6px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.license-key-actions{display:inline-flex;align-items:center;gap:4px;flex:none}
.license-meta{display:flex;flex-wrap:wrap;gap:6px}
.license-meta .chip{font-size:9px}
/* Neutral segmented seat meter — lime pills when active, no red alarm */
.seat-meter{display:flex;flex-direction:column;gap:8px;padding:11px 13px;border:1px solid var(--line);border-radius:13px;background:rgba(255,255,255,.022)}
.seat-meter-head{display:flex;align-items:center;justify-content:space-between;gap:9px;flex-wrap:wrap}
.seat-meter-head b{color:#dfe5ee;font-size:11px;font-weight:900}
.seat-meter-head .chip{font-size:8.5px;padding:3px 9px}
.seat-free{color:#7c8899;font-size:9px;font-weight:700}
.seat-segments{display:flex;gap:4px;flex-wrap:wrap}
.seat-segment{flex:1 1 0;min-width:13px;height:9px;border-radius:99px;border:1px solid rgba(255,255,255,.09);background:rgba(255,255,255,.035);transition:background .2s,border-color .2s}
.seat-segment.filled{border-color:rgba(169,217,74,.42);background:linear-gradient(90deg,#a9d94a,#c8f169)}
.edge-suspended .seat-segment.filled,.edge-danger .seat-segment.filled,.edge-neutral .seat-segment.filled{border-color:rgba(174,184,198,.34);background:rgba(174,184,198,.3)}
.license-toggle{justify-content:space-between}
.rotated{transform:rotate(180deg);transition:.2s}
/* Expanded management panel */
.license-details{display:flex;flex-direction:column;gap:15px;margin-top:2px;padding:15px;border-radius:14px}
.detail-section{display:flex;flex-direction:column;gap:10px}
.detail-section-title{display:flex;align-items:center;justify-content:space-between;gap:9px}
.detail-section-title b{color:#e6eaf2;font-size:11.5px}
.detail-section-title span{color:#697789;font-size:9.5px}
.detail-stats{display:flex;gap:6px;flex-wrap:wrap}
.inline-form{display:flex;gap:9px;align-items:center;flex-wrap:wrap}
.inline-form .form-control{flex:1;min-width:200px;max-width:340px}
.seat-limit-row{display:flex;align-items:flex-end;gap:9px;flex-wrap:wrap}
.seat-limit-field{display:flex;flex-direction:column;gap:5px;min-width:170px}
.seat-limit-field .app-select{min-width:170px}
.form-field-label{color:#aeb8c7;font-size:10px;font-weight:800}
.member-row{display:flex;align-items:center;gap:11px;padding:10px 12px;border:1px solid var(--line);border-radius:12px;background:rgba(255,255,255,.02)}
.member-copy{display:flex;flex-direction:column;flex:1;min-width:0;gap:2px}
.member-copy b{color:#e6eaf2;font-size:11px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.member-copy small{color:#697789;font-size:9px}
.member-side{display:flex;align-items:center;gap:6px;flex-wrap:wrap;justify-content:flex-end}
.device-row{display:flex;align-items:center;gap:11px;padding:10px 12px;border:1px solid var(--line);border-radius:12px;background:rgba(255,255,255,.02)}
.device-icon{display:grid;place-items:center;flex:none;width:36px;height:36px;border:1px solid var(--line);border-radius:10px;background:rgba(255,255,255,.03);color:#a9c5e8}
.device-copy{display:flex;flex-direction:column;flex:1;min-width:0;gap:2px}
.device-copy b{color:#e6eaf2;font-size:11px}
.device-copy small{color:#697789;font-size:9px}
.btn-danger-soft{border-color:rgba(237,146,157,.3);background:rgba(237,146,157,.08);color:#f4b3bb}
.btn-danger-soft:hover:not(:disabled){border-color:rgba(237,146,157,.5);background:rgba(237,146,157,.15);color:#ffd6da}
@media (max-width:640px){
  .license-grid{grid-template-columns:1fr}
  .member-side{justify-content:flex-start}
}
</style>
