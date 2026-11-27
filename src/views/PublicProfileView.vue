<template>
  <section class="container section-block public-profile-page">

    <!-- ============ LOADING SKELETON ============ -->
    <div v-if="loading" class="pp-skeleton" aria-hidden="true">
      <div class="pp-skel-hero">
        <span class="rl-skeleton pp-skel-banner"></span>
        <span class="rl-skeleton pp-skel-avatar"></span>
      </div>
      <div class="pp-skel-grid">
        <span class="rl-skeleton pp-skel-panel"></span>
        <span class="rl-skeleton pp-skel-panel"></span>
      </div>
    </div>

    <template v-else-if="profile">
      <!-- ============ 1 · BANNER HERO + 2 · IDENTITY ROW ============ -->
      <header class="pp-hero">
        <div class="pp-banner" :class="bannerClass">
          <span class="pp-banner-grid" aria-hidden="true"></span>
          <img v-if="isCustomBanner" :src="bannerUrl" :alt="$t('بنر پروفایل')" class="pp-banner-image"/>
          <span class="pp-banner-fade" aria-hidden="true"></span>
          <div v-if="profile.banned" class="pp-flag banned"><ShieldOff :size="13"/> {{ $t('کاربر مسدود شده') }}</div>
          <div v-else-if="badSportActive" class="pp-flag bad-sport"><ShieldAlert :size="13"/> Bad Sport</div>
        </div>

        <div class="pp-identity">
          <ArenaCharacter v-if="characterKey" :character-key="characterKey" class="pp-character"/>
          <span class="pp-avatar-wrap">
            <span class="pp-avatar">
              <img v-if="profile.avatarUrl" :src="abs(profile.avatarUrl)" :alt="$t('آواتار')"/>
              <b v-else>{{ initial }}</b>
              <i class="pp-status-dot" :class="profile.banned ? 'banned' : 'active'"></i>
            </span>
            <ProfileFrame v-if="frameKey" :frame-key="frameKey"/>
          </span>
          <div class="pp-names">
            <h1>
              <span class="pp-name-text">{{ profile.displayName || profile.username }}</span>
              <BadgeCheck v-if="profile.verified" class="pp-verified" :size="17" aria-hidden="true"/>
            </h1>
            <div class="pp-sub">
              <span dir="ltr">@{{ profile.username }}</span>
              <span v-if="showLevelParts && profile.level != null" class="pp-sub-level"><Zap :size="11"/> {{ $t('لول {n}', { n: faNum(profile.level) }) }}</span>
            </div>
            <div class="pp-roles">
              <span v-if="isOwner" class="role-chip owner"><i>★</i> {{ $t('مالک') }}</span>
              <span v-else-if="isSuperuser" class="role-chip superuser"><i>S</i> {{ $t('ابرادمین') }}</span>
              <span v-else-if="isAdminStaff" class="role-chip admin"><i>A</i> {{ $t('ادمین') }}</span>
              <span v-if="profile.developer" class="role-chip developer"><Code2 :size="11"/> {{ $t('توسعه‌دهنده') }}</span>
              <span v-if="profile.publisher" class="role-chip publisher"><Newspaper :size="11"/> {{ $t('ناشر') }}</span>
              <BadSportBadge v-if="badSportActive" label="Bad Sport" :until="profile.badSportUntil || null"/>
            </div>
            <GamificationBadges v-if="showBadges && badgeChips.length" :badges="badgeChips" compact class="pp-header-badges"/>
          </div>
          <div v-if="isSelf" class="pp-side">
            <RouterLink to="/account/profile" class="btn btn-outline btn-sm">{{ $t('ویرایش پروفایل') }}</RouterLink>
          </div>
        </div>
      </header>

      <!-- banned notice -->
      <div v-if="profile.banned" class="pp-notice">
        <ShieldOff :size="14"/>
        <span>{{ $t('این حساب توسط مدیران مسدود شده است.') }}</span>
      </div>

      <!-- ============ 3 + 4 · RANK & LEVEL / ABOUT ============ -->
      <div class="pp-layout" :class="{ 'is-single': !showProgression }">
        <section v-if="showProgression" class="content-panel pp-prog" :style="{ '--rank-color': rankColor }">
          <div class="pp-panel-head">
            <div>
              <span class="eyebrow">RANK &amp; LEVEL</span>
              <h2>{{ $t('لول و رنک') }}</h2>
            </div>
            <span v-if="showLevelParts && profile.level != null" class="pp-level-chip"><Zap :size="11"/> {{ $t('لول {n}', { n: faNum(profile.level) }) }}</span>
          </div>

          <div v-if="showRankRow" class="pp-rank-row">
            <span class="pp-rank-crest"><RankCrest :index="rankIndex" :rank="rankName"/></span>
            <div class="pp-rank-copy">
              <b :style="{ color: rankColor }">{{ rankName }}</b>
              <small dir="ltr">{{ faNum(profile.rank_points) }} RP</small>
            </div>
          </div>

          <div v-if="showBadges && badgeChips.length" class="pp-badges-chips">
            <GamificationBadges :badges="badgeChips" compact/>
          </div>
        </section>

        <!-- elegant note when progression is hidden -->
        <section v-else class="content-panel pp-hidden-note">
          <EyeOff :size="15"/>
          <p>{{ $t('این کاربر پیشرفت خود را مخفی کرده است.') }}</p>
        </section>

        <section class="content-panel pp-about">
          <div class="pp-panel-head">
            <div>
              <span class="eyebrow">PROFILE</span>
              <h2>{{ $t('درباره') }}</h2>
            </div>
          </div>
          <p v-if="profile.bio" class="pp-bio">{{ profile.bio }}</p>
          <p v-else class="pp-bio pp-bio-empty">{{ $t('این کاربر هنوز چیزی درباره‌ی خودش ننوشته است.') }}</p>

          <div v-if="profile.location || hasCommunityStats" class="pp-meta">
            <span v-if="profile.location" class="pp-meta-row"><MapPin :size="13"/> {{ profile.location }}</span>
            <span class="pp-meta-row"><CalendarDays :size="13"/> {{ $t('عضویت') }} {{ formatDateOnly(profile.createdAt) }}</span>
          </div>

          <div class="pp-stats">
            <template v-if="showActivityStats">
              <span v-if="showThreads && profile.threads != null" class="pp-stat"><b>{{ faNum(profile.threads) }}</b><small>{{ $t('گفتگو') }}</small></span>
              <span v-if="showComments && profile.replies != null" class="pp-stat"><b>{{ faNum(profile.replies) }}</b><small>{{ $t('پاسخ') }}</small></span>
            </template>
            <template v-else>
              <span class="pp-stat"><b>{{ formatDateOnly(profile.createdAt) }}</b><small>{{ $t('تاریخ عضویت') }}</small></span>
              <span class="pp-stat"><b>{{ faNum(badgeChips.length) }}</b><small>{{ $t('نشان فعال') }}</small></span>
            </template>
          </div>
        </section>
      </div>

      <!-- ============ 5 · ADMIN BAR (viewing staff only) ============ -->
      <div v-if="adminView" class="pp-admin-bar content-panel">
        <span class="pp-admin-label"><ShieldCheck :size="13"/> {{ $t('ابزارهای مدیریتی') }}</span>
        <span v-if="adminView.email" class="chip" dir="ltr">{{ adminView.email }}</span>
        <span v-if="adminView.phone" class="chip" dir="ltr">{{ adminView.phone }}</span>
        <span class="status-badge" :class="adminView.status">{{ statusLabel(adminView.status) }}</span>
        <div class="pp-admin-actions">
          <button class="btn btn-outline btn-sm" type="button" @click="openAdmin">{{ $t('مدیریت این کاربر') }} <ArrowUpLeft :size="13"/></button>
          <RouterLink :to="`/admin/accounts?q=${encodeURIComponent(profile.username)}`" class="btn btn-quiet btn-sm">{{ $t('حساب‌های کاربری') }}</RouterLink>
        </div>
      </div>
    </template>

    <!-- ============ NOT FOUND ============ -->
    <div v-else class="content-panel profile-loading">
      <UserX :size="22"/>
      <p>{{ $t('این پروفایل وجود ندارد یا خصوصی است.') }}</p>
      <RouterLink to="/community" class="btn btn-outline btn-sm">{{ $t('کامیونیتی') }}</RouterLink>
    </div>

    <section v-if="profileAd" class="pp-ad-slot">
      <AdBox :ad="profileAd" context-type="profile" :context-id="username" />
    </section>
    <AdminUserModal :open="adminModalOpen" :user-id="adminUserId" @close="adminModalOpen=false"/>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import {
  ArrowUpLeft, BadgeCheck, CalendarDays, Code2, EyeOff, MapPin, Newspaper,
  ShieldAlert, ShieldCheck, ShieldOff, UserX, Zap
} from 'lucide-vue-next'
import { api, apiBase, endpoints, formatDateOnly, notify } from '../api/client'
import { locale, t } from '../i18n'
import { useAuthStore } from '../stores/auth'
import AdminUserModal from '../components/admin/AdminUserModal.vue'
import ArenaCharacter from '../components/gamification/ArenaCharacter.vue'
import BadSportBadge from '../components/gamification/BadSportBadge.vue'
import GamificationBadges from '../components/gamification/GamificationBadges.vue'
import ProfileFrame from '../components/gamification/ProfileFrame.vue'
import RankCrest from '../components/RankCrest.vue'
import AdBox from '../components/ads/AdBox.vue'
import type { AdCreative } from '../composables/useAds'

const route = useRoute()
const auth = useAuthStore()
const profile = ref<any>(null)
const loading = ref(true)
const adminModalOpen = ref(false)
const adminUserId = ref<string | number | null>(null)
const profileAd = ref<AdCreative | null>(null)

const username = computed(() => String(route.params.username || ''))
const initial = computed(() => String(profile.value?.username || 'R').charAt(0).toUpperCase())
const isSelf = computed(() => auth.isAuthenticated && auth.user?.username === username.value)
const adminView = computed(() => profile.value?.admin_view || null)

const isOwner = computed(() => Boolean(profile.value?.isOwner ?? profile.value?.is_owner))
const isSuperuser = computed(() => Boolean(profile.value?.isSuperuser ?? profile.value?.is_superuser))
const isAdminStaff = computed(() => Boolean(profile.value?.isAdmin ?? profile.value?.is_admin))

const badSportActive = computed(() => {
  if (!profile.value?.badSport) return false
  // The server already respects the owner's show_bad_sport preference by
  // omitting badSport; this client guard is just a second seatbelt.
  if (!pref('show_bad_sport')) return false
  const until = profile.value?.badSportUntil
  if (!until) return true
  const date = new Date(until)
  return Number.isNaN(date.getTime()) || date.getTime() > Date.now()
})

const hasCommunityStats = computed(() => profile.value?.threads != null || profile.value?.replies != null)

/* ---- self-customization preferences: missing key = shown (server contract) ---- */
const preferences = computed<Record<string, unknown>>(() => {
  const raw = profile.value?.preferences
  return raw && typeof raw === 'object' ? raw : {}
})
function pref(key: string): boolean {
  return preferences.value[key] !== false
}
const showRankRow = computed(() => pref('show_rank'))
const showLevelParts = computed(() => pref('show_level'))
const showBadges = computed(() => pref('show_badges'))
const showThreads = computed(() => pref('show_threads'))
const showComments = computed(() => pref('show_comments'))
const showActivityStats = computed(() => pref('show_activity') && hasCommunityStats.value)
const showProgression = computed(() =>
  !profile.value?.gamificationHidden && (showRankRow.value || showLevelParts.value || showBadges.value))

/* banner: server-sent catalog key paints a duotone gradient; custom uploads cover it */
const bannerUrl = computed(() => abs(profile.value?.bannerUrl))
const isCustomBanner = computed(() => profile.value?.bannerKey === 'custom' && !!profile.value?.bannerUrl)
const bannerClass = computed(() => {
  const key = String(profile.value?.bannerKey || 'aurora')
  const known = ['aurora', 'ember', 'ocean', 'violet', 'circuit', 'nebula', 'prism', 'midnight', 'phoenix', 'royal']
  return known.includes(key) ? `bg-banner-${key}` : 'bg-banner-aurora'
})

/* unlockable cosmetics — only render validated keys (and only when the owner shows them) */
const characterKey = computed(() => {
  if (!pref('show_character')) return ''
  const value = String(profile.value?.characterKey || '').trim()
  return ['drone', 'wisp', 'mech', 'dragonling'].includes(value) ? value : ''
})
const frameKey = computed(() => {
  if (!pref('show_frame')) return ''
  const value = String(profile.value?.frameKey || '').trim()
  return ['lime-pulse', 'cyber-ring', 'star-crown', 'legend-aura'].includes(value) ? value : ''
})

const rankColor = computed(() => String(profile.value?.rank_color || '#c8f169'))
const rankIndex = computed(() => {
  const idx = Number(profile.value?.rank_index ?? 1)
  return Number.isFinite(idx) && idx >= 1 && idx <= 7 ? idx : 1
})
const rankKey = computed(() => {
  const raw = String(profile.value?.rank_key || profile.value?.rank || '').toLowerCase()
  const keys = ['rookie', 'operator', 'specialist', 'veteran', 'elite', 'ghost', 'legend']
  return keys.find((key) => raw === key || raw.includes(key)) || ''
})
const rankName = computed(() => {
  // New payloads carry the gaming codename directly (`rank`), fall back to
  // the legacy key mapping for cached responses.
  const direct = String(profile.value?.rank || '').trim()
  if (direct) return direct
  const namesFa: Record<string, string> = {
    rookie: 'اسکاوت', operator: 'کماندو', specialist: 'رینجر', veteran: 'هانتر',
    elite: 'فانتوم', ghost: 'ریون', legend: 'لجند'
  }
  const namesEn: Record<string, string> = {
    rookie: 'Scout', operator: 'Commando', specialist: 'Ranger', veteran: 'Hunter',
    elite: 'Phantom', ghost: 'Raven', legend: 'Legend'
  }
  if (locale.value === 'fa') return namesFa[rankKey.value] || String(profile.value?.rank_key || t('اسکاوت'))
  return namesEn[rankKey.value] || String(profile.value?.rank_key || 'Scout')
})

const levelPercent = computed(() => {
  const progress = Number(profile.value?.xp_progress ?? NaN)
  const span = Number(profile.value?.xp_level_span ?? NaN)
  if (Number.isFinite(progress) && Number.isFinite(span) && span > 0) {
    return Math.max(2, Math.min(100, Math.round((progress / span) * 100)))
  }
  const xp = Number(profile.value?.xp || 0)
  return Math.round(((xp % 500) / 500) * 100)
})

/* Equipped badges as icon-only chips (GamificationBadges does the icon mapping). */
const badgeChips = computed<any[]>(() => {
  const raw = profile.value?.badges
  const rows: any[] = Array.isArray(raw) && raw.length
    ? raw
    : (Array.isArray(profile.value?.equippedBadges) ? profile.value.equippedBadges : [])
  return rows
    .map((item: any) => {
      if (typeof item === 'string') return { id: item }
      return {
        id: String(item?.key || item?.id || item?.badge_id || item?.code || ''),
        name: String(item?.title || item?.name_fa || item?.name || ''),
        icon: String(item?.icon || ''),
        color: item?.color || undefined
      }
    })
    .filter((chip: any) => chip.id)
})

function abs(url?: string | null) { return url ? (/^https?:/i.test(url) ? url : `${apiBase}${url}`) : '' }
function faNum(value: any): string {
  const n = Number(value ?? 0)
  if (!Number.isFinite(n)) return locale.value === 'fa' ? '۰' : '0'
  return new Intl.NumberFormat(locale.value === 'fa' ? 'fa-IR' : 'en-US').format(n)
}
function statusLabel(status: string) {
  const map: Record<string, string> = { active: t('فعال'), suspended: t('تعلیق‌شده'), banned: t('بن‌شده') }
  return map[status] || status || '—'
}

function openAdmin() {
  // The public profile does not expose the numeric id; search it via username
  // using the admin search endpoint, then open the shared user modal.
  void (async () => {
    try {
      const found = await api.get<any>(`/v1/admin/accounts?q=${encodeURIComponent(username.value)}&limit=1`)
      const row = found?.items?.[0]
      if (row?.database_id) {
        adminUserId.value = row.database_id
        adminModalOpen.value = true
      } else {
        notify(t('این کاربر در پنل مدیریت پیدا نشد.'), 'error')
      }
    } catch (e: any) {
      notify(e?.message || t('خطا'), 'error')
    }
  })()
}

async function load() {
  loading.value = true
  try {
    const [profileData, adsData] = await Promise.all([
      api.get<any>(`/v1/profiles/${encodeURIComponent(username.value)}`),
      api.get<any>(endpoints.ads('profile_inline', 'profile')).catch(() => null)
    ])
    profile.value = profileData
    profileAd.value = adsData?.items?.[0] || null
  } catch {
    profile.value = null
  } finally {
    loading.value = false
  }
}

onMounted(load)
watch(username, load)
</script>

<style scoped>
.pp-ad-slot{margin-top:18px}
.public-profile-page{max-width:1000px}
.profile-loading{display:flex;flex-direction:column;align-items:center;gap:10px;padding:46px;color:var(--muted,#8fa0b3);font-size:12px}

/* ============ loading skeleton ============ */
.pp-skeleton{display:grid;gap:14px}
.pp-skel-hero{position:relative;margin-bottom:30px}
.pp-skel-banner{display:block;height:190px;border-radius:20px}
.pp-skel-avatar{position:absolute;bottom:-30px;inset-inline-start:26px;width:84px;height:84px;border-radius:50%;border:4px solid #090b10}
.pp-skel-grid{display:grid;grid-template-columns:1.15fr .85fr;gap:14px}
.pp-skel-panel{height:210px;border-radius:18px}

/* ============ banner hero + identity ============ */
.pp-hero{position:relative;border-radius:20px;overflow:hidden;border:1px solid rgba(190,205,225,.14);background:#0d1420;box-shadow:0 24px 60px -30px rgba(0,0,0,.7)}
.pp-banner{position:relative;height:190px}
.pp-banner-grid{position:absolute;inset:0;background:repeating-linear-gradient(90deg,rgba(255,255,255,.025) 0 1px,transparent 1px 46px),repeating-linear-gradient(0deg,rgba(255,255,255,.02) 0 1px,transparent 1px 46px);pointer-events:none}
.pp-banner-image{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.pp-banner-fade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(9,12,18,.05) 30%,rgba(9,12,18,.6) 100%);pointer-events:none}
.pp-flag{position:absolute;top:14px;inset-inline-end:14px;z-index:2;display:inline-flex;align-items:center;gap:7px;padding:8px 13px;border-radius:11px;font-size:10.5px;font-weight:900;backdrop-filter:blur(8px)}
.pp-flag.banned{border:1px solid rgba(237,146,157,.45);background:rgba(64,17,24,.75);color:#ed929d}
.pp-flag.bad-sport{border:1px solid rgba(231,189,122,.45);background:rgba(56,41,15,.75);color:#e7bd7a}

/* identity row sits on the hero body; only the avatar climbs into the banner */
.pp-identity{position:relative;z-index:3;display:flex;align-items:center;gap:18px;padding:0 24px 20px;flex-wrap:wrap}
.pp-avatar-wrap{position:relative;flex:none;margin-top:-42px;border-radius:50%}
.pp-avatar{position:relative;display:grid;place-items:center;width:84px;height:84px;border-radius:50%;overflow:hidden;border:3px solid #0d1420;background:linear-gradient(145deg,#1b2534,#121a26);color:#c8f169;font-size:28px;font-weight:900;box-shadow:0 14px 34px rgba(0,0,0,.5)}
.pp-avatar img{width:100%;height:100%;object-fit:cover}
.pp-status-dot{position:absolute;bottom:5px;inset-inline-end:5px;width:15px;height:15px;border-radius:50%;border:3px solid #0d1420}
.pp-status-dot.active{background:#7ed4b0;box-shadow:0 0 9px rgba(126,212,176,.6)}
.pp-status-dot.banned{background:#ed929d}
/* companion character: anchored to the banner's TOP corner, clear of the
   avatar/name row (owner preference can hide it entirely) */
.pp-character{position:absolute;top:12px;inset-inline-start:14px;z-index:2;filter:drop-shadow(0 10px 18px rgba(0,0,0,.55))}
.pp-character :deep(.arena-character){width:72px;height:72px}
.pp-names{display:grid;gap:8px;flex:1;min-width:240px}
.pp-names h1{margin:0;display:flex;align-items:center;gap:9px;font-size:clamp(19px,3vw,26px);font-weight:900;color:#f2f5f9;letter-spacing:-.4px;flex-wrap:wrap}
.pp-verified{color:#8ed6e7;flex:none;filter:drop-shadow(0 0 7px rgba(142,214,231,.55))}
.pp-sub{display:flex;align-items:center;gap:9px;color:#8fa0b3;font-size:10.5px;font-weight:700;flex-wrap:wrap}
.pp-sub-level{display:inline-flex;align-items:center;gap:5px;padding:3px 9px;border:1px solid rgba(200,241,105,.3);border-radius:8px;background:rgba(200,241,105,.08);color:#d8f5a4;font-size:9px;font-weight:900}
.pp-header-badges{margin-top:2px}
.pp-roles{display:flex;align-items:center;gap:7px;flex-wrap:wrap}
.role-chip{display:inline-flex;align-items:center;gap:6px;padding:5px 11px;border-radius:9px;font-size:9px;font-weight:900;border:1px solid transparent}
.role-chip i{font-style:normal;font-family:ui-monospace,SFMono-Regular,monospace;font-size:10px;line-height:1}
.role-chip.owner{border-color:rgba(215,168,76,.4);background:linear-gradient(135deg,rgba(215,168,76,.22),rgba(215,168,76,.06));color:#e7bd7a}
.role-chip.superuser{border-color:rgba(142,214,231,.35);background:rgba(142,214,231,.1);color:#8ed6e7}
.role-chip.admin{border-color:rgba(175,139,250,.35);background:rgba(175,139,250,.1);color:#af8bfa}
.role-chip.developer{border-color:rgba(200,241,105,.32);background:rgba(200,241,105,.1);color:#c8f169}
.pp-side{display:flex;align-items:center;gap:10px;flex:none}

/* banned notice */
.pp-notice{display:flex;align-items:center;gap:10px;margin-top:14px;padding:12px 16px;border-radius:14px;font-size:10.5px;font-weight:800;border:1px solid rgba(237,146,157,.32);background:rgba(237,146,157,.07);color:#ed929d}

/* ============ progression + about layout ============ */
.pp-layout{display:grid;grid-template-columns:1.15fr .85fr;gap:14px;margin-top:14px;align-items:start}
.pp-layout.is-single{grid-template-columns:1fr}
.pp-panel-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:14px;flex-wrap:wrap}
.pp-panel-head h2{margin:6px 0 0;font-size:15px;font-weight:900;color:#eef3f8}
.pp-panel-head .eyebrow{color:#c8f169;font-size:9px;font-weight:900;letter-spacing:.18em}
.pp-level-chip{display:inline-flex;align-items:center;gap:6px;padding:6px 11px;border-radius:9px;border:1px solid rgba(200,241,105,.32);background:rgba(200,241,105,.1);color:#d8f5a4;font-size:9.5px;font-weight:900}

/* progression */
.pp-prog{--rank-color:#c8f169;padding:20px}
.pp-rank-row{display:flex;align-items:center;gap:14px;padding:14px;border:1px solid color-mix(in srgb,var(--rank-color) 26%,transparent);border-radius:14px;background:linear-gradient(135deg,color-mix(in srgb,var(--rank-color) 9%,#101825),#0d1420 70%)}
.pp-rank-crest{flex:none;display:grid;place-items:center}
.pp-rank-crest :deep(.rank-insignia){width:74px;height:74px}
.pp-rank-copy{display:grid;gap:4px;min-width:0}
.pp-rank-copy b{font-size:15px;font-weight:900}
.pp-rank-copy small{color:#8fa0b3;font-size:9px;font-weight:700}
.pp-badges-chips{margin-top:14px}
.pp-xp{display:grid;gap:7px;margin-top:14px}
.pp-xp-label{display:flex;align-items:center;justify-content:space-between;gap:10px}
.pp-xp-label span{color:#a9b6c6;font-size:9px;font-weight:800}
.pp-xp-label small{color:#77879b;font-size:8.5px;font-weight:700}
.pp-xp-track{height:8px;border-radius:99px;background:rgba(177,199,220,.09);overflow:hidden}
.pp-xp-track i{display:block;height:100%;border-radius:inherit;background:linear-gradient(90deg,color-mix(in srgb,var(--rank-color) 40%,#2a3444),var(--rank-color));box-shadow:0 0 10px color-mix(in srgb,var(--rank-color) 35%,transparent)}
/* hidden progression note */
.pp-hidden-note{display:flex;align-items:center;gap:11px;padding:18px 20px;color:#8fa0b3;font-size:11px;font-weight:700;border-style:dashed}
.pp-hidden-note svg{color:#7d8ea1;flex:none}
.pp-hidden-note p{margin:0}

/* about */
.pp-about{padding:20px}
.pp-bio{margin:0;color:#b8c3d2;font-size:12px;line-height:2.2;white-space:pre-wrap}
.pp-bio-empty{color:#7d8ea1;font-size:11px}
.pp-meta{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:14px}
.pp-meta-row{display:inline-flex;align-items:center;gap:6px;padding:7px 11px;border:1px solid rgba(177,199,220,.13);border-radius:9px;color:#9fadbf;font-size:9.5px;font-weight:700}
.pp-meta-row svg{color:#7d8ea1}
.pp-stats{display:grid;grid-template-columns:repeat(2,1fr);gap:9px;margin-top:14px}
.pp-stat{display:grid;justify-items:center;gap:5px;padding:13px 8px;border:1px solid rgba(190,205,225,.12);border-radius:12px;background:rgba(255,255,255,.02);text-align:center}
.pp-stat b{color:#eef3f8;font-size:11.5px;font-weight:900;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pp-stat small{color:#8b98a9;font-size:8.5px;font-weight:700}

/* admin bar */
.pp-admin-bar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:14px;padding:13px 16px;border-color:rgba(200,241,105,.25)}
.pp-admin-label{display:inline-flex;align-items:center;gap:7px;color:#c8f169;font-size:10.5px;font-weight:900}
.pp-admin-actions{display:flex;gap:8px;margin-inline-start:auto;flex-wrap:wrap}

/* ============ responsive ============ */
@media (max-width:820px){
  .pp-skel-grid{grid-template-columns:1fr}
  .pp-skel-banner{height:150px}
  .pp-banner{height:140px}
  .pp-identity{flex-direction:column;align-items:flex-start;gap:12px;padding:0 18px 18px}
  .pp-avatar-wrap{margin-top:-36px}
  .pp-character{top:10px;inset-inline-start:12px}
  .pp-character :deep(.arena-character){width:56px;height:56px}
  .pp-names{min-width:0;width:100%}
  .pp-layout{grid-template-columns:1fr}
  .pp-admin-actions{margin-inline-start:0}
}
</style>
