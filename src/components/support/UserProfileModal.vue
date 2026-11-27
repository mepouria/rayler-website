<script setup lang="ts">
/**
 * Admin-side user profile modal — chat/ticket owner summary rendered like the
 * community author card: crest, verified/developer chips, compact badges and
 * level (when the profile payload carries gamification data and it is not hidden).
 */
import { computed, ref, watch } from 'vue'
import { BadgeCheck, Code2, ExternalLink, KeyRound, LifeBuoy, Mail, Phone, ShoppingBag, Zap, CalendarDays } from 'lucide-vue-next'
import { api, apiBase, formatDate, notify } from '../../api/client'
import { locale, t } from '../../i18n'
import AppModal from '../ui/AppModal.vue'
import GamificationBadges from '../gamification/GamificationBadges.vue'
import RankCrest from '../RankCrest.vue'

const props = defineProps<{
  open: boolean
  /** Endpoint returning the profile summary (admin-only). */
  fetchUrl: string | null
}>()

const emit = defineEmits<{ (e: 'close'): void }>()

const loading = ref(false)
const profile = ref<any>(null)

watch(() => [props.open, props.fetchUrl], load, { immediate: false })

async function load() {
  if (!props.open || !props.fetchUrl) return
  loading.value = true
  profile.value = null
  try {
    profile.value = await api.get<any>(String(props.fetchUrl))
  } catch (error: any) {
    notify(error?.message || t('دریافت اطلاعات کاربر انجام نشد.'), 'error')
  } finally {
    loading.value = false
  }
}

function openPublicProfile() {
  const username = profile.value?.username
  if (username) window.open(`/u/${encodeURIComponent(String(username))}`, '_blank', 'noreferrer')
}

function statusLabel(value: string) {
  if (value === 'active') return t('فعال')
  if (value === 'suspended') return t('معلق')
  if (value === 'banned') return t('مسدود')
  return value || '—'
}

function abs(url?: string | null) {
  return url ? (/^https?:/i.test(url) ? url : `${apiBase}${url}`) : ''
}

const verified = computed(() => Boolean(profile.value?.verified ?? profile.value?.isVerified))
const developer = computed(() => Boolean(profile.value?.developer ?? profile.value?.isDeveloper))

// Arena identity: rank index first, localized name fallback.
const RANK_MATCHERS: Array<{ re: RegExp; index: number }> = [
  { re: /legend|لجند|اسطوره|افسانه/i, index: 7 },
  { re: /raven|ریون|ghost|شبح|champion|قهرمان/i, index: 6 },
  { re: /phantom|فانتوم|diamond|الماس|elite|نخبه/i, index: 5 },
  { re: /hunter|هانتر|gold|طلایی|veteran|کهنه/i, index: 4 },
  { re: /ranger|رینجر|specialist|متخصص|silver|نقره/i, index: 3 },
  { re: /commando|کماندو|operator|اپراتور|bronze|برنز/i, index: 2 },
  { re: /scout|اسکاوت|rookie|تازه|seed/i, index: 1 }
]
const rankIndex = computed(() => {
  const direct = Number(profile.value?.rankIndex ?? profile.value?.rank_index ?? NaN)
  if (Number.isFinite(direct) && direct >= 1 && direct <= 7) return Math.round(direct)
  const name = String(profile.value?.rank ?? profile.value?.rank_key ?? profile.value?.rankKey ?? '')
  for (const matcher of RANK_MATCHERS) if (matcher.re.test(name)) return matcher.index
  return 1
})
const rankLabel = computed(() => {
  const index = rankIndex.value
  if (locale.value === 'fa') return String(profile.value?.rank || 'اسکاوت')
  return String(profile.value?.rank_en || profile.value?.rankEn || ['Scout', 'Commando', 'Ranger', 'Hunter', 'Phantom', 'Raven', 'Legend'][index - 1] || 'Scout')
})
const level = computed<number | null>(() => {
  if (profile.value?.level == null) return null
  const value = Number(profile.value.level)
  return Number.isFinite(value) ? value : null
})
const badgeList = computed<any[]>(() => {
  const source = Array.isArray(profile.value?.badges) ? profile.value.badges : (Array.isArray(profile.value?.equippedBadges) ? profile.value.equippedBadges : [])
  return source
    .map((item: any) => (typeof item === 'string' ? item : item?.key || item?.badge_key || item?.id))
    .filter(Boolean)
})
const gamHidden = computed(() => Boolean(profile.value?.gamificationHidden ?? profile.value?.gamification_hidden ?? profile.value?.hidden))
const showGamification = computed(() => !gamHidden.value && (level.value != null || badgeList.value.length > 0))
const showCrest = computed(() => !gamHidden.value && (profile.value?.rankIndex != null || profile.value?.rank_index != null || profile.value?.rank != null || profile.value?.rank_key != null))
</script>

<template>
  <AppModal
    :open="open"
    :width="480"
    :title="$t('پروفایل کاربر')"
    :subtitle="$t('خلاصه اطلاعات کاربر این گفت‌وگو')"
    @close="emit('close')">
    <div v-if="loading" class="empty-inline">{{ $t('در حال دریافت اطلاعات...') }}</div>
    <template v-else-if="profile">
      <div class="profile-head">
        <span class="profile-avatar">
          <img v-if="profile.avatarUrl" :src="abs(profile.avatarUrl)" alt="">
          <b v-else>{{ (profile.displayName || profile.username || '?').slice(0, 1).toUpperCase() }}</b>
        </span>
        <div class="profile-head-text">
          <b>
            {{ profile.displayName || profile.username || $t('کاربر') }}
            <BadgeCheck v-if="verified" class="profile-tick" :size="14" :title="$t('حساب تاییدشده')" />
          </b>
          <small dir="ltr">@{{ profile.username || '—' }}</small>
          <div class="profile-tags">
            <span v-if="developer" class="profile-dev-chip"><Code2 :size="10" /><span>{{ $t('توسعه‌دهنده') }}</span></span>
            <span v-if="level != null && !gamHidden" class="profile-level-chip" dir="ltr">Lv {{ level }}</span>
          </div>
        </div>
        <span v-if="showCrest" class="profile-crest" :title="rankLabel">
          <RankCrest :rank="rankLabel" :index="rankIndex" :level="level ?? 1" />
        </span>
        <span class="status-pill" :class="profile.status === 'active' ? 'status-active' : 'status-closed'"><i />{{ statusLabel(profile.status) }}</span>
      </div>

      <div v-if="showGamification" class="profile-arena">
        <span v-if="showCrest" class="profile-rank-name" :title="rankLabel">{{ rankLabel }}</span>
        <GamificationBadges v-if="badgeList.length" :badges="badgeList" compact />
        <span v-else class="profile-arena-empty">{{ $t('بدون نشان فعال') }}</span>
        <Zap v-if="level != null" :size="12" class="profile-arena-zap" />
      </div>
      <p v-else-if="gamHidden" class="profile-hidden-note">
        {{ $t('این کاربر پیشرفت خود را مخفی کرده است.') }}
      </p>

      <div class="profile-grid">
        <div class="profile-row">
          <Mail :size="14" />
          <span class="profile-row-label">{{ $t('ایمیل') }}</span>
          <span class="profile-row-value">{{ profile.email || '—' }}</span>
        </div>
        <div class="profile-row">
          <Phone :size="14" />
          <span class="profile-row-label">{{ $t('شماره تماس') }}</span>
          <span class="profile-row-value">{{ profile.phone || '—' }}</span>
        </div>
        <div class="profile-row">
          <CalendarDays :size="14" />
          <span class="profile-row-label">{{ $t('تاریخ ثبت‌نام') }}</span>
          <span class="profile-row-value">{{ formatDate(profile.registeredAt) }}</span>
        </div>
      </div>

      <div class="profile-stats">
        <div class="profile-stat">
          <ShoppingBag :size="15" />
          <div class="profile-stat-text"><b>{{ profile.ordersCount ?? 0 }}</b><span>{{ $t('سفارش') }}</span></div>
        </div>
        <div class="profile-stat">
          <KeyRound :size="15" />
          <div class="profile-stat-text"><b>{{ profile.licensesCount ?? 0 }}</b><span>{{ $t('لایسنس') }}</span></div>
        </div>
        <div class="profile-stat">
          <LifeBuoy :size="15" />
          <div class="profile-stat-text"><b>{{ profile.ticketsCount ?? 0 }}</b><span>{{ $t('تیکت') }}</span></div>
        </div>
      </div>

      <button type="button" class="btn btn-outline btn-block profile-open" @click="openPublicProfile">
        <ExternalLink :size="14" /> {{ $t('مشاهده پروفایل عمومی') }}
      </button>
    </template>
    <div v-else class="empty-inline">{{ $t('اطلاعاتی برای نمایش وجود ندارد.') }}</div>
  </AppModal>
</template>

<style scoped>
.profile-head { display: flex; align-items: flex-start; gap: 12px; padding-bottom: 13px; margin-bottom: 13px; border-bottom: 1px solid var(--line) }
.profile-avatar { position: relative; display: grid; place-items: center; flex: none; width: 46px; height: 46px; overflow: hidden; border: 1px solid var(--line-strong); border-radius: 14px; background: linear-gradient(140deg, rgba(200, 241, 105, .18), rgba(35, 48, 72, .35)); color: #efffc9; font-size: 15px; font-weight: 900 }
.profile-avatar img { width: 100%; height: 100%; object-fit: cover }
.profile-head-text { display: flex; flex-direction: column; gap: 4px; min-width: 0; flex: 1; line-height: 1.6 }
.profile-head-text b { display: inline-flex; align-items: center; gap: 6px; color: #f0eaff; font-size: 13px }
.profile-head-text small { color: #7c8899; font-size: 10px }
.profile-tick { flex: none; color: #58b6f2; fill: rgba(88, 182, 242, .18) }
.profile-tags { display: flex; align-items: center; gap: 6px; flex-wrap: wrap }
.profile-dev-chip { display: inline-flex; align-items: center; gap: 4px; padding: 2px 7px; border: 1px solid rgba(177, 199, 220, .18); border-radius: 6px; background: rgba(255, 255, 255, .04); color: #9fb2c8; font-family: ui-monospace, SFMono-Regular, Consolas, monospace; font-size: 8.5px; font-weight: 700 }
.profile-level-chip { padding: 2px 7px; border: 1px solid rgba(177, 199, 220, .2); border-radius: 6px; color: #9aa8b9; font-size: 8.5px; font-weight: 900; letter-spacing: .04em }
.profile-crest { flex: none; display: grid; place-items: center }
.profile-crest :deep(.rank-insignia) { width: 44px; height: 44px; filter: drop-shadow(0 6px 12px #000a) }
.profile-arena { display: flex; align-items: center; gap: 9px; flex-wrap: wrap; margin-bottom: 13px; padding: 9px 12px; border: 1px solid rgba(200, 241, 105, .22); border-radius: 12px; background: rgba(200, 241, 105, .05) }
.profile-rank-name { color: #e5f7b5; font-size: 10.5px; font-weight: 900 }
.profile-arena-empty { color: #8b98a9; font-size: 9.5px }
.profile-arena-zap { flex: none; margin-inline-start: auto; color: #c8f169 }
.profile-hidden-note { display: flex; align-items: center; gap: 7px; margin: 0 0 13px; padding: 9px 12px; border: 1px dashed rgba(177, 199, 220, .28); border-radius: 11px; color: #8fa0b3; font-size: 9.5px; line-height: 1.9 }
.profile-grid { display: flex; flex-direction: column; gap: 8px; margin-bottom: 13px }
.profile-row { display: flex; align-items: center; gap: 10px; padding: 9px 12px; border: 1px solid var(--line); border-radius: 11px; background: rgba(255, 255, 255, .02); color: #8b98a9 }
.profile-row svg { flex: none; color: #b7d66f }
.profile-row-label { flex: none; font-size: 10px; color: #7c8899; min-width: 84px }
.profile-row-value { color: #e6eaf2; font-size: 11px; word-break: break-word; min-width: 0 }
.profile-stats { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 9px; margin-bottom: 13px }
.profile-stat { display: flex; align-items: center; justify-content: center; gap: 9px; padding: 11px; border: 1px solid var(--line); border-radius: 12px; background: rgba(200, 241, 105, .06); color: #c8f169 }
.profile-stat-text { display: flex; flex-direction: column; line-height: 1.4 }
.profile-stat-text b { color: #f0eaff; font-size: 14px; font-weight: 900 }
.profile-stat-text span { color: #8b98a9; font-size: 9px }
.profile-open { margin-top: 2px }
</style>
