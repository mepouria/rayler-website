<template>
  <section class="container section-block community-page">
    <!-- ============ PAGE HEAD (no glass hero panel) ============ -->
    <header class="cp-head" v-reveal>
      <div class="cp-head-copy">
        <span class="eyebrow">RAYLER COMMUNITY</span>
        <h1>{{ $t('جامعه کاربران Rayler') }}</h1>
      </div>
      <div class="cp-head-actions">
        <button type="button" class="btn btn-primary" :class="{locked: postingKnown && !canPost}" @click="openComposer">
          <Lock v-if="postingKnown && !canPost" :size="15"/>
          <MessagesSquare v-else :size="15"/>
          {{ $t('گفتگوی جدید') }}
        </button>
      </div>
    </header>
    <p v-if="postingKnown && !canPost" class="cp-lock-hint">{{ postingLockHint }}</p>

    <!-- ============ TWO COLUMNS: profile rail (left) + content feed (right) ============ -->
    <div class="cp-layout">
      <!-- LEFT: the viewer's community identity (or a sign-in card for guests) -->
      <aside class="cp-rail">
        <div v-if="auth.isAuthenticated" class="cp-profile content-panel">
          <div class="cp-profile-head">
            <span class="cp-avatar">
              <img v-if="myProfile?.avatar_url || auth.user?.avatarUrl" :src="abs(myProfile?.avatar_url || auth.user?.avatarUrl)" alt=""/>
              <b v-else>{{ String(auth.user?.username || 'R').slice(0,1).toUpperCase() }}</b>
            </span>
            <div class="cp-profile-names">
              <b>{{ auth.user?.username }}</b>
              <small>{{ $t('هویت کامیونیتی شما') }}</small>
            </div>
          </div>
          <div class="cp-profile-stats">
            <span><b>{{ formatNumber(myGam?.level ?? 1) }}</b><small>{{ $t('لول') }}</small></span>
            <span><b>{{ rankLabel }}</b><small>{{ $t('رنک') }}</small></span>
            <span><b>{{ formatNumber(myGam?.xp ?? 0) }}</b><small>XP</small></span>
          </div>
          <div class="cp-profile-progress">
            <i :style="{ width: rankProgress + '%' }"/>
          </div>
          <GamificationBadges v-if="myGam?.badges?.length" :badges="myGam.badges"/>
          <div class="cp-profile-links">
            <RouterLink to="/account/gamification">{{ $t('نشان‌ها و پیشرفت') }} <ArrowUpLeft :size="12"/></RouterLink>
            <RouterLink to="/account/profile">{{ $t('ویرایش پروفایل') }} <ArrowUpLeft :size="12"/></RouterLink>
          </div>
        </div>
        <div v-else class="cp-profile content-panel cp-guest">
          <b>{{ $t('به کامیونیتی Rayler بپیوند') }}</b>
          <p>{{ $t('برای ارسال گفتگو، پاسخ و ستاره دادن وارد حساب خود شو.') }}</p>
          <RouterLink :to="{ name: 'login', query: { next: '/community' } }" class="btn btn-primary btn-sm">{{ $t('ورود به حساب') }}</RouterLink>
        </div>

        <div class="cp-side-stats content-panel">
          <span class="cp-side-stat"><Eye :size="15"/><b>{{ formatNumber(stats.totalViews) }}</b><small>{{ $t('بازدید گفتگوها') }}</small></span>
          <span class="cp-side-stat"><MessageSquare :size="15"/><b>{{ formatNumber(stats.totalReplies) }}</b><small>{{ $t('پاسخ کامیونیتی') }}</small></span>
          <span class="cp-side-stat"><Star :size="15"/><b>{{ formatNumber(stats.totalStars) }}</b><small>{{ $t('ستاره') }}</small></span>
        </div>

        <details v-if="auth.isAuthenticated" class="my-threads content-panel">
          <summary><UserRound :size="14"/> {{ $t('گفتگوهای من') }} <span class="chip">{{ myThreads.length }}</span></summary>
          <div v-if="myThreads.length" class="my-threads-list">
            <RouterLink v-for="thread in myThreads" :key="thread.id" :to="`/community/${thread.id}`" class="my-thread-row">
              <b>{{ thread.title }}</b>
              <span class="status-badge" :class="thread.status">{{ statusLabel(thread.status) }}</span>
            </RouterLink>
          </div>
          <p v-else class="empty-inline">{{ $t('هنوز گفتگویی نساخته‌اید.') }}</p>
        </details>
      </aside>

      <!-- RIGHT: the content feed (much wider) -->
      <div class="cp-feed">
        <div class="community-toolbar content-panel" v-reveal="{ delay: 60 }">
          <div class="search-field">
            <Search :size="16"/>
            <input v-model.trim="query" type="search" :placeholder="$t('جستجوی گفتگوها')" @keydown.enter="reload"/>
          </div>
          <div class="search-field community-author-field">
            <UserSearch :size="16"/>
            <input v-model.trim="authorFilter" type="search" :placeholder="$t('جستجو بر اساس نویسنده')" @keydown.enter="reload"/>
          </div>
          <AppSelect v-model="categoryFilter" :options="categoryOptions" :placeholder="$t('همه دسته‌بندی‌ها')" clearable :searchable="false" @update:model-value="reload"/>
          <AppSelect v-model="gameFilter" :options="gameOptions" :placeholder="$t('فیلتر بر اساس بازی')" clearable @update:model-value="reload"/>
          <AppSelect v-model="sortFilter" :options="sortOptions" :searchable="false" @update:model-value="reload"/>
        </div>

        <div v-if="loading && !threads.length" class="community-list">
          <span v-for="n in 6" :key="n" class="thread-skeleton skeleton-blink"/>
        </div>
        <template v-else>
          <div class="community-meta">
            <span><b>{{ formatNumber(total) }}</b> {{ $t('گفتگو') }}</span>
            <span v-if="canStar" class="star-hint"><Star :size="12"/> {{ $t('قابلیت ستاره دادن به گفتگوها') }}</span>
          </div>

          <div v-if="threads.length" class="community-list">
            <article v-for="(thread, index) in threads" :key="thread.id" class="thread-card" v-reveal="{ delay: (index % 5) * 55 }">
              <RouterLink :to="`/community/${thread.id}`" class="tc-avatar-wrap">
                <span class="tc-avatar">
                  <img v-if="thread.author?.avatarUrl" :src="abs(thread.author.avatarUrl)" alt=""/><b v-else>{{ String(thread.author?.displayName || 'R').slice(0,1) }}</b>
                </span>
              </RouterLink>
              <div class="tc-main">
                <div class="tc-top">
                  <span v-if="thread.category" class="tc-category" :style="{ '--cat-color': categoryAccent(thread.category) }">
                    <i class="cat-dot"/>{{ categoryName(thread.category) }}
                  </span>
                  <span v-if="thread.pinned" class="tc-pin" :title="$t('سنجاق‌شده')"><Pin :size="12"/></span>
                  <span v-if="thread.status === 'locked'" class="tc-lock" :title="$t('قفل')"><Lock :size="12"/></span>
                  <time>{{ formatDateOnly(thread.createdAt) }}</time>
                </div>
                <h3 class="tc-title"><RouterLink :to="`/community/${thread.id}`">{{ thread.title }}</RouterLink></h3>
                <p class="tc-excerpt">{{ excerpt(thread.body) }}</p>
                <div class="tc-foot">
                  <div class="tc-author">
                    <RouterLink :to="`/u/${thread.author?.username}`" class="tc-author-name">
                      <span v-if="!thread.author?.hidden" class="tc-crest" :title="rankNameOf(thread.author)">
                        <RankCrest :rank="rankNameOf(thread.author)" :index="rankIndexOf(thread.author)" :level="thread.author?.level ?? 1" />
                      </span>
                      {{ thread.author?.displayName || $t('کاربر Rayler') }}
                      <BadgeCheck v-if="isVerifiedAuthor(thread.author)" class="tc-tick" :size="13" :title="$t('حساب تاییدشده')" />
                      <span v-if="isDeveloperAuthor(thread.author)" class="tc-dev"><Code2 :size="9" /><span>{{ $t('توسعه‌دهنده') }}</span></span>
                      <i v-if="thread.author?.owner" class="role-chip owner" :title="$t('مالک')"><Crown :size="9" /></i>
                      <i v-else-if="thread.author?.superuser" class="role-chip superuser" :title="$t('ابرمدیر')"><Shield :size="9" /></i>
                      <i v-else-if="thread.author?.admin" class="role-chip" :title="$t('مدیر')"><ShieldCheck :size="9" /></i>
                    </RouterLink>
                    <template v-if="thread.author?.level != null && !thread.author?.hidden"><span class="tc-level">Lv {{ thread.author.level }}</span></template>
                    <span v-if="thread.author?.badSport" class="tc-bad">Bad Sport</span>
                  </div>
                  <div class="tc-links" v-if="thread.games?.length || thread.product">
                    <span v-for="game in thread.games.slice(0, 2)" :key="game.slug" class="tc-game">
                      <img v-if="game.icon_url" :src="abs(game.icon_url)" alt=""/>{{ gameName(game) }}
                    </span>
                    <span v-if="thread.product" class="tc-product"><Package :size="11"/>{{ thread.product.display_name }}</span>
                  </div>
                  <div class="tc-stats">
                    <span class="tc-stat"><Eye :size="13"/>{{ formatNumber(thread.views || 0) }}</span>
                    <span class="tc-stat"><MessageSquare :size="13"/>{{ formatNumber(thread.replyCount || 0) }}</span>
                    <span class="tc-stat star" :class="{on: thread.stars > 0}"><Star :size="13"/>{{ formatNumber(thread.stars || 0) }}</span>
                    <RouterLink :to="`/community/${thread.id}`" class="tc-open">{{ $t('مشاهده') }} <ArrowUpLeft :size="13"/></RouterLink>
                  </div>
                </div>
              </div>
            </article>
          </div>
          <div v-else class="community-empty">
            <MessagesSquare :size="28"/>
            <p>{{ $t('نتیجه‌ای یافت نشد') }}</p>
            <button type="button" class="btn btn-ghost btn-sm" @click="clearFilters">{{ $t('پاک کردن فیلترها') }}</button>
          </div>

          <div class="community-pagination">
            <AppPagination :page="page" :size="size" :total="total" :sizes="[size]" @update:page="onPage"/>
          </div>
        </template>
      </div>
    </div>

    <!-- ============ COMPOSER ============ -->
    <ThreadComposerModal :open="composerOpen" :categories="categories" :games="games" @close="composerOpen=false" @submitted="onThreadCreated"/>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { ArrowUpLeft, BadgeCheck, Code2, Crown, Eye, Lock, MessageSquare, MessagesSquare, Package, Pin, Search, Shield, ShieldCheck, Star, UserRound, UserSearch } from 'lucide-vue-next'
import { vReveal } from '../composables/useReveal'
import AppSelect from '../components/ui/AppSelect.vue'
import AppPagination from '../components/ui/AppPagination.vue'
import GamificationBadges from '../components/gamification/GamificationBadges.vue'
import RankCrest from '../components/RankCrest.vue'
import ThreadComposerModal from '../components/community/ThreadComposerModal.vue'
import { endpoints, api, apiBase, formatDate, formatDateOnly } from '../api/client'
import { locale, t } from '../i18n'
import { useAuthStore } from '../stores/auth'

const auth = useAuthStore()

const threads = ref<any[]>([])
const categories = ref<any[]>([])
const games = ref<any[]>([])
const myThreads = ref<any[]>([])
const myGam = ref<any>(null)
const myProfile = ref<any>(null)
const loading = ref(false)
const total = ref(0)
const page = ref(0)
const size = 16

const query = ref('')
const authorFilter = ref('')
const categoryFilter = ref<string | number | null>(null)
const gameFilter = ref<string | number | null>(null)
const sortFilter = ref('latest')
const composerOpen = ref(false)

const canPost = ref(false)
const canStar = ref(false)
const postingKnown = ref(false)
const postingInfo = ref<any>(null)

const stats = computed(() => ({
  totalViews: threads.value.reduce((sum, x) => sum + Number(x.views || 0), 0),
  totalReplies: threads.value.reduce((sum, x) => sum + Number(x.replyCount || 0), 0),
  totalStars: threads.value.reduce((sum, x) => sum + Number(x.stars || 0), 0)
}))

const categoryOptions = computed(() => categories.value.map((c) => ({ value: c.id, label: categoryName(c) })))
const gameOptions = computed(() => games.value.map((g) => ({ value: g.slug, label: gameName(g), image: abs(g.icon_url || g.iconUrl) })))
const sortOptions = computed(() => [
  { value: 'latest', label: t('جدیدترین') },
  { value: 'popular', label: t('پربازدیدترین') },
  { value: 'hot', label: t('داغ‌ترین') },
  { value: 'unanswered', label: t('بی‌پاسخ') }
])

const rankLabel = computed(() => {
  const names: Record<string, string> = {
    scout: 'اسکاوت', commando: 'کماندو', ranger: 'رینجر', hunter: 'هانتر',
    phantom: 'فانتوم', raven: 'ریون', legend: 'لجند',
    seed: 'اسکاوت', bronze: 'اسکاوت', silver: 'کماندو', gold: 'رینجر',
    diamond: 'هانتر', champion: 'لجند', rainbow: 'لجند'
  }
  const index = Number(myGam.value?.rank_index ?? NaN)
  const fallbackNames = ['اسکاوت', 'کماندو', 'رینجر', 'هانتر', 'فانتوم', 'ریون', 'لجند']
  if (Number.isFinite(index) && index >= 1 && index <= 7) return fallbackNames[index - 1] || 'اسکاوت'
  const key = String(myGam.value?.rank || 'scout').toLowerCase()
  const match = Object.keys(names).find((r) => key.includes(r)) || 'scout'
  return locale.value === 'fa' ? (names[match] || 'اسکاوت') : 'Scout'
})
const rankProgress = computed(() => {
  const xp = Number(myGam.value?.xp || 0)
  const next = Number(myGam.value?.next_rank_xp || 50)
  return Math.max(4, Math.min(100, next ? (xp / next) * 100 : 100))
})

const postingLockHint = computed(() => {
  const info = postingInfo.value
  if (!info) return ''
  if (info.bad_sport) return t('کاربر در وضعیت Bad Sport است.')
  if (info.reason === 'cooldown' && info.cooldown_seconds > 0) {
    const hours = Math.ceil(Number(info.cooldown_seconds) / 3600)
    return t('فاصله بین گفتگوهای جدید رعایت نشده') + ` · ${formatNumber(hours)} ${t('ساعت')}`
  }
  return t('برای ایجاد گفتگو باید محصولی خریده باشید یا به سطح لازم برسید.')
})

function categoryName(c: any) { return locale.value === 'fa' ? (c.nameFa || c.name_fa || c.nameEn || c.name_en) : (c.nameEn || c.name_en || c.nameFa || c.name_fa) }
function categoryAccent(c: any) { return c?.accentColor || c?.accent_color || '#c8f169' }
function gameName(g: any) { return locale.value === 'fa' ? (g.name_fa || g.nameFa || g.name_en || g.nameEn) : (g.name_en || g.nameEn || g.name_fa || g.nameFa) }

// rank crest helpers (index-first, name fallback across rank catalog generations)
const RANK_MATCHERS: Array<{ re: RegExp; index: number }> = [
  { re: /legend|لجند|اسطوره|افسانه/i, index: 7 },
  { re: /raven|ریون|ghost|شبح|champion|قهرمان/i, index: 6 },
  { re: /phantom|فانتوم|diamond|الماس|elite|نخبه/i, index: 5 },
  { re: /hunter|هانتر|gold|طلایی|veteran|کهنه/i, index: 4 },
  { re: /ranger|رینجر|specialist|متخصص|silver|نقره/i, index: 3 },
  { re: /commando|کماندو|operator|اپراتور|bronze|برنز/i, index: 2 },
  { re: /scout|اسکاوت|rookie|تازه|seed/i, index: 1 }
]
function rankIndexOf(source: any): number {
  const direct = Number(source?.rankIndex ?? source?.rank_index ?? NaN)
  if (Number.isFinite(direct) && direct >= 1 && direct <= 7) return Math.round(direct)
  const name = String(source?.rank ?? source?.rank_key ?? source?.rankKey ?? '')
  for (const matcher of RANK_MATCHERS) if (matcher.re.test(name)) return matcher.index
  return 1
}
function rankNameOf(source: any): string {
  const index = rankIndexOf(source)
  if (locale.value === 'fa') return String(source?.rank || 'اسکاوت')
  return String(source?.rank_en || source?.rankEn || ['Scout', 'Commando', 'Ranger', 'Hunter', 'Phantom', 'Raven', 'Legend'][index - 1] || 'Scout')
}
function isVerifiedAuthor(author: any) { return Boolean(author?.verified ?? author?.isVerified) }
function isDeveloperAuthor(author: any) { return Boolean(author?.developer ?? author?.isDeveloper) }
function abs(url?: string | null) { return url ? (/^https?:/i.test(url) ? url : `${apiBase}${url}`) : '' }
function excerpt(body: string) {
  const raw = String(body || '').replace(/[#*>`\[\]()!]/g, ' ').replace(/\s+/g, ' ').trim()
  return raw.length > 130 ? `${raw.slice(0, 130)}…` : raw
}
function formatNumber(value: number) { return new Intl.NumberFormat(locale.value === 'fa' ? 'fa-IR' : 'en-US').format(Number(value ?? 0)) }
function statusLabel(s: string) { return ({ open: t('باز'), locked: t('قفل'), hidden: t('پنهان'), pending_approval: t('در انتظار تایید') } as any)[s] || s }

function openComposer() {
  if (postingKnown.value && !canPost.value) {
    // Still open the modal - it explains the exact rule and the cooldown.
  }
  composerOpen.value = true
}

async function load(nextPage = 0) {
  loading.value = true
  try {
    const params = new URLSearchParams()
    params.set('page', String(nextPage)); params.set('size', String(size)); params.set('sort', sortFilter.value)
    if (query.value.trim()) params.set('q', query.value.trim())
    if (authorFilter.value.trim()) params.set('author', authorFilter.value.trim())
    if (categoryFilter.value) params.set('categoryId', String(categoryFilter.value))
    if (gameFilter.value) params.set('game', String(gameFilter.value))
    const data = await api.get<any>(`/v1/community/threads?${params}`)
    threads.value = data?.items || []
    total.value = Number(data?.total ?? threads.value.length)
    page.value = Number(data?.page ?? nextPage)
    if (data?.canPost !== undefined) { canPost.value = Boolean(data.canPost); postingKnown.value = true }
    if (data?.canStar !== undefined) canStar.value = Boolean(data.canStar)
  } catch { threads.value = []; total.value = 0 }
  finally { loading.value = false }
}

function reload() { void load(0) }
function onPage(next: number) { void load(next) }
function clearFilters() {
  query.value = ''
  categoryFilter.value = null
  gameFilter.value = null
  sortFilter.value = 'latest'
  reload()
}

function onThreadCreated(thread: any) {
  composerOpen.value = false
  if (thread?.id) window.location.assign(`/community/${thread.id}`)
  else reload()
}

let searchDebounce: ReturnType<typeof setTimeout> | undefined
watch(query, () => {
  if (searchDebounce) clearTimeout(searchDebounce)
  searchDebounce = setTimeout(reload, 350)
})

onMounted(async () => {
  reload()
  try { categories.value = await api.get<any>('/v1/community/categories') || [] } catch { /* categories optional */ }
  try { games.value = await api.get<any>('/v1/categories') || [] } catch { /* games optional */ }
  if (auth.isAuthenticated) {
    try {
      const mine = await api.get<any>('/v1/community/my-threads?size=20')
      myThreads.value = mine?.items || []
    } catch { myThreads.value = [] }
    try {
      api.get<any>(endpoints.arenaMe).then((data) => { myGam.value = data || null }).catch(() => {})
    } catch { /* optional */ }
    try {
      api.get<any>('/v1/profile').then((data) => { myProfile.value = data || null }).catch(() => {})
    } catch { /* optional */ }
    try {
      postingInfo.value = await api.get<any>('/v1/community/posting-info')
      canPost.value = Boolean(postingInfo.value?.can_post)
      postingKnown.value = true
    } catch { /* composer fetches it too */ }
  }
  void formatDate
})
</script>

<style scoped>
.community-page{max-width:1240px}
/* page head */
.cp-head{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap}
.cp-head-copy .eyebrow{color:#c8f169;font-size:9.5px;font-weight:900;letter-spacing:.2em}
.cp-head-copy h1{margin:8px 0 0;font-size:clamp(26px,4vw,38px);font-weight:1000;color:#f2f5f9;letter-spacing:-.04em}
.cp-lock-hint{margin:8px 0 0;color:#e7bd7a;font-size:9.5px;line-height:1.9}

/* two-column layout */
.cp-layout{display:grid;grid-template-columns:280px minmax(0,1fr);gap:18px;align-items:start;margin-top:20px}
.cp-rail{display:grid;gap:14px;position:sticky;top:86px}

/* profile card */
.cp-profile{padding:18px}
.cp-profile-head{display:flex;align-items:center;gap:12px}
.cp-avatar{display:grid;place-items:center;width:54px;height:54px;border-radius:16px;overflow:hidden;border:1px solid rgba(200,241,105,.3);background:rgba(200,241,105,.08);color:#c8f169;font-weight:900;flex:none}
.cp-avatar img{width:100%;height:100%;object-fit:cover}
.cp-profile-names{display:grid;gap:4px;min-width:0}
.cp-profile-names b{color:#eef3ea;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cp-profile-names small{color:#8b98a9;font-size:9px}
.cp-profile-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:15px}
.cp-profile-stats span{display:grid;gap:3px;justify-items:center;padding:9px 4px;border:1px solid rgba(190,205,225,.1);border-radius:11px;background:rgba(255,255,255,.02)}
.cp-profile-stats b{color:#eef3ea;font-size:13px;font-weight:900;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cp-profile-stats small{color:#8b98a9;font-size:8.5px;font-weight:800}
.cp-profile-progress{height:6px;margin-top:12px;border-radius:99px;background:rgba(255,255,255,.07);overflow:hidden}
.cp-profile-progress i{display:block;height:100%;border-radius:inherit;background:linear-gradient(90deg,#8abf3b,#c8f169);transition:width .5s ease}
.cp-profile-links{display:grid;gap:7px;margin-top:14px;padding-top:13px;border-top:1px solid rgba(190,205,225,.1)}
.cp-profile-links a{display:inline-flex;align-items:center;gap:7px;color:#c8f169;font-size:10px;font-weight:800}
.cp-profile-links a:hover{color:#e6f8c2}
.cp-guest{display:grid;gap:10px;justify-items:start}
.cp-guest b{color:#eef3ea;font-size:13px}
.cp-guest p{margin:0;color:#8b98a9;font-size:10.5px;line-height:2}

/* side stats */
.cp-side-stats{display:grid;gap:9px;padding:14px}
.cp-side-stat{display:flex;align-items:center;gap:10px;color:#8b98a9;font-size:10px}
.cp-side-stat svg{color:#c8f169;flex:none}
.cp-side-stat b{color:#eef3ea;font-size:13px;font-weight:900;margin-inline-start:auto}
.cp-side-stat small{font-size:8.5px}

/* my threads */
.my-threads{padding:0}
.my-threads summary{display:flex;align-items:center;gap:9px;padding:13px 15px;cursor:pointer;color:#c8d6e3;font-size:11px;font-weight:800;list-style:none}
.my-threads summary::-webkit-details-marker{display:none}
.my-threads summary .chip{background:rgba(200,241,105,.12);color:#c8f169}
.my-threads-list{display:grid;gap:7px;padding:0 12px 12px}
.my-thread-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border:1px solid rgba(190,205,225,.1);border-radius:10px;background:rgba(255,255,255,.02);color:inherit;font-size:11px}
.my-thread-row b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.my-thread-row:hover{border-color:rgba(200,241,105,.35)}

/* toolbar */
.community-toolbar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:13px 15px;margin-bottom:14px}
.community-toolbar .search-field{min-width:220px;flex:1}
.community-author-field{min-width:180px;flex:.8}
.community-toolbar .app-select{min-width:145px}

/* feed meta */
.community-meta{display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;color:#7d8ea1;font-size:11px;flex-wrap:wrap;gap:8px}
.community-meta b{color:#c8d6e3}
.star-hint{display:inline-flex;align-items:center;gap:6px;color:#e7bd7a}
.star-hint svg{fill:currentColor}

/* single-column feed list (two columns on wide desktops) */
.community-list{display:grid;grid-template-columns:1fr;gap:11px}
@media(min-width:1160px){.community-list{grid-template-columns:repeat(2,minmax(0,1fr))}}
.thread-card{display:grid;grid-template-columns:52px minmax(0,1fr);gap:14px;padding:16px 18px;border:1px solid rgba(190,205,225,.11);border-radius:16px;background:linear-gradient(150deg,rgba(255,255,255,.028),rgba(255,255,255,.012));transition:border-color .18s,background .18s,transform .18s}
.thread-card:hover{border-color:rgba(200,241,105,.32);background:linear-gradient(150deg,rgba(200,241,105,.05),rgba(255,255,255,.015));transform:translateY(-2px)}
.tc-avatar-wrap{display:block}
.tc-avatar{display:grid;place-items:center;width:46px;height:46px;border-radius:14px;overflow:hidden;border:1px solid rgba(190,205,225,.18);background:rgba(200,241,105,.09);color:#c8f169;font-weight:900}
.tc-avatar img{width:100%;height:100%;object-fit:cover}
.tc-main{display:grid;gap:8px;min-width:0}
.tc-top{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.tc-top time{margin-inline-start:auto;color:#7d8ea1;font-size:8.5px;font-weight:700}
.tc-category{display:inline-flex;align-items:center;gap:7px;padding:5px 10px;border:1px solid color-mix(in srgb,var(--cat-color) 35%,transparent);border-radius:8px;background:color-mix(in srgb,var(--cat-color) 8%,transparent);color:color-mix(in srgb,var(--cat-color) 80%,#fff);font-size:9.5px;font-weight:900}
.cat-dot{width:7px;height:7px;border-radius:50%;background:var(--cat-color)}
.tc-pin,.tc-lock{display:grid;place-items:center;width:24px;height:24px;border:1px solid rgba(190,205,225,.16);border-radius:8px;color:#8b98a9}
.tc-title{margin:0;font-size:15px;line-height:1.8}
.tc-title a{color:#eef3ea;transition:color .15s}
.thread-card:hover .tc-title a{color:#d8f5a4}
.tc-excerpt{margin:0;color:#8b98a9;font-size:10.5px;line-height:2;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.tc-foot{display:flex;align-items:center;gap:14px;flex-wrap:wrap;padding-top:10px;border-top:1px solid rgba(190,205,225,.09)}
.tc-author{display:inline-flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0}
.tc-author-name{display:inline-flex;align-items:center;gap:6px;color:#c8d6e3;font-size:11px;font-weight:800}
.tc-author-name:hover{color:#e6f8c2}
.tc-crest{display:grid;place-items:center;flex:none;width:18px;height:18px}
.tc-crest :deep(.rank-insignia){width:18px;height:18px;filter:none}
.tc-crest :deep(.crest-orbit){display:none}
.tc-tick{flex:none;color:#58b6f2;fill:rgba(88,182,242,.18)}
.tc-dev{display:inline-flex;align-items:center;gap:4px;padding:2px 6px;border:1px solid rgba(177,199,220,.18);border-radius:6px;background:rgba(255,255,255,.04);color:#9fb2c8;font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:8px;font-weight:700}
.role-chip{display:grid;place-items:center;min-width:16px;height:16px;padding:0 3px;border-radius:5px;background:rgba(200,241,105,.16);color:#d8f5a4;font-size:8.5px;font-weight:900;font-style:normal}
.role-chip.superuser{background:rgba(142,214,231,.16);color:#8ed6e7}
.role-chip.owner{background:linear-gradient(135deg,#e7bd7a,#d7a84c);color:#241a05}
.tc-level{padding:2px 7px;border:1px solid rgba(190,205,225,.18);border-radius:6px;color:#9aa8b9;font-size:8.5px;font-weight:900;direction:ltr}
.tc-bad{padding:2px 7px;border:1px solid rgba(231,189,122,.3);border-radius:6px;color:#e7bd7a;font-size:8.5px;font-weight:900}
.tc-links{display:flex;gap:6px;flex-wrap:wrap}
.tc-game{display:inline-flex;align-items:center;gap:5px;padding:4px 8px;border:1px solid rgba(190,205,225,.14);border-radius:8px;color:#9aa8b9;font-size:9px;font-weight:800}
.tc-game img{width:13px;height:13px;object-fit:contain}
.tc-product{display:inline-flex;align-items:center;gap:5px;padding:4px 8px;border:1px solid rgba(200,241,105,.3);border-radius:8px;background:rgba(200,241,105,.07);color:#d8f5a4;font-size:9px;font-weight:800}
.tc-stats{display:flex;align-items:center;gap:14px;margin-inline-start:auto}
.tc-stat{display:inline-flex;align-items:center;gap:5px;color:#7d8ea1;font-size:9.5px;font-weight:800}
.tc-stat svg{color:#66788c}
.tc-stat.star.on svg{color:#e7bd7a;fill:rgba(231,189,122,.35)}
.tc-open{display:inline-flex;align-items:center;gap:5px;padding:7px 11px;border:1px solid rgba(200,241,105,.35);border-radius:9px;color:#d8f5a4;font-size:9.5px;font-weight:900;transition:background .16s,color .16s}
.tc-open:hover{background:#c8f169;color:#11170c}

.community-empty{display:flex;flex-direction:column;align-items:center;gap:12px;padding:50px 20px;border:1px dashed rgba(190,205,225,.16);border-radius:18px;color:#7d8ea1}
.community-pagination{display:flex;justify-content:center;margin-top:22px}
.thread-skeleton{height:120px;border-radius:16px;border:1px solid rgba(190,205,225,.08);background:rgba(255,255,255,.025)}
.skeleton-blink{animation:skeleton-blink 1.4s ease-in-out infinite}
@keyframes skeleton-blink{0%,100%{opacity:.55}50%{opacity:1}}

@media (max-width:980px){
  .cp-layout{grid-template-columns:1fr}
  .cp-rail{position:static;grid-template-columns:repeat(auto-fit,minmax(260px,1fr))}
  .community-toolbar .app-select{min-width:calc(50% - 5px)}
}
@media (max-width:640px){
  .cp-head-actions .btn{width:100%}
  .cp-rail{grid-template-columns:1fr}
  .thread-card{grid-template-columns:40px minmax(0,1fr);padding:13px}
  .tc-avatar{width:38px;height:38px;border-radius:11px}
  .tc-stats{margin-inline-start:0;width:100%}
}
@media (max-width:360px){
  .thread-card{grid-template-columns:1fr}
  .tc-avatar-wrap{display:none}
  .tc-author-name{max-width:100%}
}
</style>
