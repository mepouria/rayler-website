<template>
  <AppModal :open="open" :title="t('مدیریت این کاربر')" :subtitle="account ? `@${account.username} · #${account.database_id}` : ''" :width="720" @close="$emit('close')">
    <div v-if="loading" class="aum-loading"><Loader2 :size="16" class="spin"/> {{ t('در حال دریافت...') }}</div>
    <template v-else-if="account">
      <div class="aum-head">
        <span class="aum-avatar"><img v-if="account.avatar_url" :src="abs(account.avatar_url)" alt=""/><b v-else>{{ String(account.username || 'R').slice(0,1).toUpperCase() }}</b></span>
        <div class="aum-id">
          <b>{{ account.display_name || account.username }}</b>
          <div class="aum-chips">
            <span class="role-chip" :class="{owner: account.is_owner, superuser: account.is_superuser}">{{ account.is_owner ? t('مالک') : account.is_superuser ? t('ابرادمین') : account.is_admin ? t('ادمین') : t('کاربر عادی') }}</span>
            <span v-if="account.level != null" class="meta-chip">{{ t('سطح') }} {{ account.level }} · {{ account.rank }}</span>
            <span v-if="account.paid_purchases != null" class="meta-chip">{{ account.paid_purchases }} {{ t('خرید پرداخت‌شده') }}</span>
            <span class="meta-chip">#{{ account.database_id }}</span>
          </div>
        </div>
        <span class="status-badge" :class="account.status">{{ statusLabel }}</span>
      </div>

      <div class="aum-grid">
        <div class="aum-box"><small>{{ t('ایمیل') }}</small><b dir="ltr">{{ account.email || '—' }}</b></div>
        <div class="aum-box"><small>{{ t('شماره موبایل') }}</small><b dir="ltr">{{ account.phone || '—' }}</b></div>
        <div class="aum-box"><small>{{ t('تاریخ عضویت') }}</small><b>{{ formatDate(account.created_at) }}</b></div>
        <div class="aum-box"><small>{{ t('لایسنس‌ها') }}</small><b>{{ account.license_count ?? '—' }}</b></div>
        <div class="aum-box"><small>{{ t('سفارش‌ها') }}</small><b>{{ account.order_count ?? '—' }} ({{ account.paid_order_count ?? 0 }} {{ t('پرداخت‌شده') }})</b></div>
        <div class="aum-box"><small>2FA</small><b>{{ account.two_factor_enabled ? t('فعال') : t('غیرفعال') }}</b></div>
      </div>

      <div v-if="account.ban_reason" class="aum-ban-note"><ShieldAlert :size="14"/> {{ t('دلیل بن') }}: {{ account.ban_reason }} <template v-if="account.banned_until">· {{ t('تا') }} {{ formatDate(account.banned_until) }}</template></div>
      <div v-if="account.bad_sport" class="aum-ban-note bad"><ShieldAlert :size="14"/> {{ t('وضعیت Bad Sport') }}{{ account.bad_sport_reason ? `: ${account.bad_sport_reason}` : '' }}<template v-if="account.bad_sport_until"> · {{ t('تا') }} {{ formatDate(account.bad_sport_until) }}</template> <template v-if="account.bad_sport_strikes"> · {{ account.bad_sport_strikes }} {{ t('تخلف ثبت‌شده') }}</template></div>

      <!-- Identity tags: manual, admin-granted (no tasks behind them). Blue tick & developer are OWNER-only grants. -->
      <div class="aum-tags">
        <label class="aum-tag" :class="{ on: account.verified }">
          <input type="checkbox" :checked="account.verified" :disabled="acting" @change="toggleTag('verified', $event)">
          <BadgeCheck :size="14"/> <span>{{ t('تیک آبی (تایید)') }}</span>
        </label>
        <label class="aum-tag" :class="{ on: account.developer }">
          <input type="checkbox" :checked="account.developer" :disabled="acting" @change="toggleTag('developer', $event)">
          <Code2 :size="14"/> <span>{{ t('تگ توسعه‌دهنده') }}</span>
        </label>
        <label class="aum-tag" :class="{ on: account.publisher }">
          <input type="checkbox" :checked="account.publisher" :disabled="acting" @change="toggleTag('publisher', $event)">
          <Newspaper :size="14"/> <span>{{ t('نقش ناشر (Intel + کامیونیتی)') }}</span>
        </label>
      </div>
      <div v-if="auth.isOwner" class="aum-owner-hint">
        <BadgeCheck :size="12"/>
        {{ t('می‌توانید به خودتان هم بدهید') }}
      </div>

      <div class="aum-actions">
        <button class="btn btn-outline btn-sm" @click="viewProfile"><UserRound :size="13"/> {{ t('پروفایل کاربر') }}</button>
        <template v-if="!account.is_owner">
          <button v-if="account.status === 'active'" class="btn btn-outline btn-sm" @click="setStatus('suspended')">{{ t('تعلیق حساب') }}</button>
          <button v-else-if="account.status === 'suspended'" class="btn btn-outline btn-sm" @click="setStatus('active')">{{ t('فعال‌سازی حساب') }}</button>
          <button v-if="account.status !== 'banned'" class="btn btn-outline btn-sm danger" @click="banOpen = true">{{ t('بن حساب') }}</button>
          <button v-else class="btn btn-outline btn-sm" @click="unban">{{ t('رفع بن') }}</button>
          <button class="btn btn-outline btn-sm" :class="{danger: account.bad_sport}" @click="toggleBadSport">
            <ShieldAlert :size="13"/> {{ account.bad_sport ? t('غیرفعال‌سازی Bad Sport') : t('فعال‌سازی Bad Sport') }}
          </button>
        </template>
      </div>
    </template>
    <div v-else class="aum-loading">{{ t('حساب کاربری یافت نشد') }}</div>

    <AppModal :open="banOpen" :title="t('بن حساب')" :width="460" @close="banOpen=false">
      <div class="aum-ban-form">
        <div class="form-field"><label>{{ t('دلیل بن') }}</label><textarea v-model.trim="banReason" class="form-control" rows="3" maxlength="500"/></div>
        <div class="form-field"><label>{{ t('مدت محدودیت') }}</label>
          <div class="aum-duration">
            <button v-for="option in durationOptions" :key="option.days" type="button" class="dur-chip" :class="{active: banDays === option.days}" @click="banDays = option.days">{{ option.label }}</button>
          </div>
        </div>
      </div>
      <template #footer>
        <button class="btn btn-quiet" @click="banOpen=false">{{ t('انصراف') }}</button>
        <button class="btn btn-primary" :disabled="acting" @click="ban">{{ t('ثبت بن') }}</button>
      </template>
    </AppModal>
  </AppModal>
</template>

<script setup lang="ts">
/**
 * Shared admin user-management modal. Fetches account details by id and
 * exposes moderation actions (suspend, ban, bad-sport, profile link).
 * Used by live-presence lists, reviews, community and tickets panels.
 */
import { ref, watch } from 'vue'
import { Loader2, BadgeCheck, Code2, Newspaper, ShieldAlert, UserRound } from 'lucide-vue-next'
import { api, apiBase, endpoints, formatDate, notify } from '../../api/client'
import { t } from '../../i18n'
import { useAuthStore } from '../../stores/auth'
import AppModal from '../ui/AppModal.vue'

const auth = useAuthStore()

const props = defineProps<{ open: boolean; userId: string | number | null }>()
const emit = defineEmits<{ (e: 'close'): void; (e: 'updated'): void }>()

const account = ref<any>(null)
const loading = ref(false)
const acting = ref(false)
const banOpen = ref(false)
const banReason = ref('')
const banDays = ref(0)
const statusLabel = ref('')

const durationOptions = [
  { days: 0, label: t('بن دائمی') },
  { days: 3, label: '3 ' + t('روز') },
  { days: 7, label: '7 ' + t('روز') },
  { days: 30, label: '30 ' + t('روز') }
]

watch(() => [props.open, props.userId], async ([open, id]) => {
  if (!open || id == null || id === '') { account.value = null; return }
  loading.value = true
  try {
    account.value = await api.get<any>(`/v1/admin/accounts/${encodeURIComponent(String(id))}`)
    statusLabel.value = ({ active: t('فعال'), suspended: t('تعلیق‌شده'), banned: t('بن‌شده') } as any)[account.value?.status] || account.value?.status
  } catch (error: any) {
    account.value = null
    notify(error?.message || t('حساب کاربری یافت نشد'), 'error')
  } finally { loading.value = false }
}, { immediate: true })

function abs(url?: string | null) { return url ? (/^https?:/i.test(url) ? url : `${apiBase}${url}`) : '' }

async function act(action: () => Promise<any>, success: string) {
  if (acting.value) return
  acting.value = true
  try {
    await action()
    notify(t(success))
    emit('updated')
    account.value = await api.get<any>(`/v1/admin/accounts/${encodeURIComponent(String(props.userId))}`)
  } catch (error: any) { notify(error?.message, 'error') }
  finally { acting.value = false }
}

function setStatus(status: string) {
  void act(() => api.patch(`/v1/admin/accounts/${encodeURIComponent(String(props.userId))}/status`, { status }), 'وضعیت حساب تغییر کرد.')
}
function ban() {
  const id = encodeURIComponent(String(props.userId))
  banOpen.value = false
  void act(() => api.post(`/v1/admin/accounts/${id}/ban`, { reason: banReason.value || null, duration_days: banDays.value || null }), 'حساب بن شد.')
}
function unban() {
  void act(() => api.post(`/v1/admin/accounts/${encodeURIComponent(String(props.userId))}/unban`, {}), 'بن حساب برداشته شد.')
}
function toggleBadSport() {
  const enable = !account.value?.bad_sport
  void act(() => api.patch(`/v1/admin/accounts/${encodeURIComponent(String(props.userId))}/bad-sport`, { enabled: enable, reason: enable ? (banReason.value || null) : null }), enable ? 'وضعیت Bad Sport فعال شد.' : 'وضعیت Bad Sport غیرفعال شد.')
}

/** Manual identity tags: verified (blue tick) / developer / publisher.
 *  Blue tick & developer can only be granted by the site OWNER — when an admin
 *  without permission tries, the server answers with code "verification_grant_owner_only"
 *  and we surface a friendly message instead of a raw error. */
const IDENTITY_TAG_ENDPOINTS: Record<'verified' | 'developer' | 'publisher', (id: string | number) => string> = {
  verified: endpoints.adminAccountVerified,
  developer: endpoints.adminAccountDeveloper,
  publisher: endpoints.adminAccountPublisher
}

async function toggleTag(tag: 'verified' | 'developer' | 'publisher', event: Event) {
  const input = event.target as HTMLInputElement
  const on = input.checked
  if (!props.userId || acting.value) return
  const labels = { verified: 'تیک آبی', developer: 'تگ توسعه‌دهنده', publisher: 'نقش ناشر' } as const
  acting.value = true
  try {
    await api.patch(IDENTITY_TAG_ENDPOINTS[tag](props.userId), { on })
    notify(t(`${labels[tag]} ${on ? 'فعال' : 'غیرفعال'} شد.`))
    emit('updated')
    account.value = await api.get<any>(`/v1/admin/accounts/${encodeURIComponent(String(props.userId))}`)
  } catch (error: any) {
    input.checked = !on
    if (String(error?.code || '') === 'verification_grant_owner_only') {
      notify(t('فقط صاحب سایت می‌تواند تیک آبی/توسعه‌دهنده بدهد'), 'error')
    } else {
      notify(error?.message || t('خطا'), 'error')
    }
  } finally {
    acting.value = false
  }
}
function viewProfile() {
  if (account.value?.username) window.open(`/u/${encodeURIComponent(account.value.username)}`, '_blank')
}
</script>

<style scoped>
.aum-loading{display:flex;align-items:center;gap:9px;padding:30px;color:var(--muted);font-size:12px;justify-content:center}
.aum-head{display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin-bottom:16px}
.aum-avatar{width:56px;height:56px;border-radius:16px;overflow:hidden;display:grid;place-items:center;border:1px solid rgba(200,241,105,.28);background:rgba(200,241,105,.08);color:#c8f169;font-size:20px;font-weight:900}
.aum-avatar img{width:100%;height:100%;object-fit:cover}
.aum-id{display:grid;gap:7px;flex:1;min-width:180px}
.aum-id>b{color:#eef3ea;font-size:14px}
.aum-chips{display:flex;gap:7px;flex-wrap:wrap}
.role-chip{display:grid;place-items:center;min-width:20px;padding:4px 9px;border-radius:7px;background:rgba(200,241,105,.14);color:#d8f5a4;font-size:9px;font-weight:900}
.role-chip.superuser{background:rgba(142,214,231,.14);color:#8ed6e7}
.role-chip.owner{background:linear-gradient(135deg,#e7bd7a,#d7a84c);color:#241a05}
.meta-chip{padding:4px 9px;border-radius:7px;border:1px solid rgba(190,205,225,.16);background:rgba(255,255,255,.03);color:#9aa8b9;font-size:9px;font-weight:800;direction:ltr}
.aum-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:9px;margin-bottom:14px}
.aum-box{display:grid;gap:5px;padding:11px;border:1px solid rgba(190,205,225,.12);border-radius:11px;background:rgba(255,255,255,.02)}
.aum-box small{color:#7d8ea1;font-size:8.5px}
.aum-box b{color:#dbe5f0;font-size:11px;overflow-wrap:anywhere}
.aum-ban-note{display:flex;align-items:center;gap:8px;padding:10px 12px;margin-bottom:10px;border:1px solid rgba(237,146,157,.3);border-radius:10px;background:rgba(237,146,157,.06);color:#ed929d;font-size:10.5px;line-height:1.9}
.aum-ban-note.bad{border-color:rgba(231,189,122,.35);background:rgba(231,189,122,.06);color:#e7bd7a}
.aum-actions{display:flex;gap:8px;flex-wrap:wrap;padding-top:12px;border-top:1px solid rgba(190,205,225,.1)}
.aum-actions .danger{border-color:rgba(237,146,157,.4);color:#ed929d}
.aum-tags{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px}
.aum-owner-hint{display:inline-flex;align-items:center;gap:7px;margin:-6px 0 14px;padding:7px 11px;border:1px dashed rgba(200,241,105,.35);border-radius:9px;background:rgba(200,241,105,.06);color:#d8f39a;font-size:10px;font-weight:800}
.aum-owner-hint svg{color:#c8f169}
.aum-tag{display:inline-flex;align-items:center;gap:8px;padding:9px 13px;border:1px solid rgba(190,205,225,.16);border-radius:11px;background:rgba(255,255,255,.02);color:#9aa8b9;font-size:10.5px;font-weight:800;cursor:pointer;user-select:none;transition:border-color .15s,background .15s,color .15s}
.aum-tag input{display:none}
.aum-tag:hover{border-color:rgba(200,241,105,.4)}
.aum-tag.on{border-color:rgba(200,241,105,.55);background:rgba(200,241,105,.1);color:#d8f5a4}
.aum-ban-form{display:grid;gap:12px}
.aum-duration{display:flex;gap:7px;flex-wrap:wrap}
.dur-chip{padding:8px 13px;border:1px solid rgba(190,205,225,.16);border-radius:10px;background:rgba(255,255,255,.02);color:#9aa8b9;font-size:10.5px;font-weight:800;cursor:pointer;font-family:inherit;transition:border-color .15s,background .15s,color .15s}
.dur-chip:hover{border-color:rgba(200,241,105,.4)}
.dur-chip.active{border-color:rgba(200,241,105,.55);background:rgba(200,241,105,.12);color:#d8f5a4}
.spin{animation:aum-spin 1s linear infinite}
@keyframes aum-spin{to{transform:rotate(360deg)}}
</style>
