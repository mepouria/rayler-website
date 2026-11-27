<template>
  <section class="container section-block intel-page">
    <!-- ================= HERO: Rayler Intel ================= -->
    <header class="intel-hero" v-reveal>
      <span class="ih-grid" aria-hidden="true"/>
      <span class="ih-glow ga" aria-hidden="true"/>
      <span class="ih-glow gb" aria-hidden="true"/>
      <div class="ih-inner">
        <span class="eyebrow ih-eyebrow"><i class="eyebrow-mark"/>RAYLER INTELLIGENCE</span>
        <h1 class="ih-title" dir="ltr">Rayler <em>Intel</em></h1>
        <p class="ih-sub">{{ $t('رسانه‌ی رسمی Rayler؛ خبرها، راهنماها، به‌روزرسانی‌ها و یادداشت‌های تیم درباره دنیای بازی و ابزارها.') }}</p>
        <div class="ih-meta">
          <span class="ih-chip"><Newspaper :size="12"/><b>{{ formatNumber(total) }}</b>{{ $t('نوشته') }}</span>
          <span class="ih-chip"><Users :size="12"/><b>{{ formatNumber(authorCount) }}</b>{{ $t('نویسنده') }}</span>
          <span class="ih-chip"><Eye :size="12"/><b>{{ formatNumber(totalViews) }}</b>{{ $t('بازدید') }}</span>
        </div>
        <div class="ih-cta-row">
          <button type="button" class="ih-cta" @click="focusSearch">
            <Search :size="14"/>
            {{ $t('جستجو در Intel') }}
          </button>
          <button v-if="auth.isPublisher" type="button" class="ih-cta ih-cta-publish" @click="composerOpen = true">
            <PenLine :size="14"/>
            {{ $t('انتشار مطلب') }}
          </button>
        </div>
      </div>
    </header>

    <!-- ================= TOOLBAR: one glass filter panel ================= -->
    <div class="intel-toolbar content-panel" v-reveal="{ delay: 60 }">
      <div class="search-field intel-search">
        <Search :size="16"/>
        <input v-model.trim="query" type="search" :placeholder="$t('جستجو در Intel')" :aria-label="$t('جستجو در Intel')" @keydown.enter="reload"/>
      </div>
      <AppSelect v-model="gameFilter" :options="gameOptions" :placeholder="$t('همه بازی‌ها')" clearable @update:model-value="reload"/>
      <AppSelect v-model="authorFilter" :options="authorOptions" :placeholder="$t('همه ناشرها')" clearable :searchable="true" @update:model-value="reload"/>
      <AppSelect v-model="sortFilter" :options="sortOptions" @update:model-value="reload"/>
      <button type="button" class="btn btn-quiet btn-sm intel-refresh" :aria-label="$t('به‌روزرسانی')" @click="reload">
        <RefreshCw :size="14" :class="{ spin: loading }"/>
      </button>
    </div>

    <!-- ================= GRID: magazine covers ================= -->
    <div v-if="loading && !posts.length" class="issue-grid">
      <span v-for="n in 6" :key="n" class="issue-skeleton skeleton-blink"/>
    </div>

    <template v-else>
      <div v-if="posts.length" class="issue-grid">
        <template v-for="(post, index) in posts" :key="post.slug">
          <article class="issue-card" v-reveal="{ delay: (index % 3) * 70 }">
            <RouterLink :to="postLink(post)" class="issue-cover">
              <img v-if="post.cover_image_url" :src="coverUrl(post)" :alt="post.title" loading="lazy" @error="coverFailed.add(post.slug)"/>
              <span v-if="coverFailed.has(post.slug) || !post.cover_image_url" class="issue-cover-fallback"><Newspaper :size="30" stroke-width="1.2"/></span>
              <span class="issue-cover-shade"/>
              <span v-if="coverGame(post)" class="issue-game-chip">
                <img v-if="coverGameIcon(post)" :src="coverGameIcon(post)" alt=""/>
                {{ gameName(coverGame(post)) }}
                <small v-if="(post.games?.length || 1) > 1">+{{ formatNumber((post.games?.length || 1) - 1) }}</small>
              </span>
            </RouterLink>
            <div class="issue-body">
              <div class="issue-publisher">
                <span class="ip-avatar"><img v-if="post.publisher?.avatar_url" :src="absoluteUrl(post.publisher.avatar_url)" alt=""/><b v-else>{{ publisherInitial(post) }}</b></span>
                <span class="ip-name">{{ post.publisher?.display_name || $t('تیم Rayler') }}</span>
                <span v-if="post.publisher?.admin" class="ip-role" :class="{ owner: post.publisher.owner, superuser: post.publisher.superuser }">
                  {{ post.publisher.owner ? '★' : post.publisher.superuser ? 'S' : 'A' }}
                </span>
              </div>
              <h3 class="issue-title"><RouterLink :to="postLink(post)">{{ post.title }}</RouterLink></h3>
              <p class="issue-excerpt">{{ excerpt(post) }}</p>
              <footer class="issue-meta">
                <span><Eye :size="13"/>{{ formatNumber(post.views || 0) }}</span>
                <span><MessageCircle :size="13"/>{{ formatNumber(post.comments_count || 0) }}</span>
                <span><Heart :size="13"/><LikeCount :target-type="'intel_post'" :target-id="post.slug"/></span>
              </footer>
            </div>
          </article>
          <!-- inline ad after every 6th card -->
          <div v-if="showAdAfter(index)" class="issue-grid-ad" v-reveal>
            <AdBox :ad="adForIndex(index)" context-type="page"/>
          </div>
        </template>
      </div>

      <div v-else class="intel-empty">
        <Newspaper :size="30"/>
        <p>{{ $t('نتیجه‌ای یافت نشد') }}</p>
        <button type="button" class="btn btn-ghost btn-sm" @click="clearFilters">{{ $t('پاک کردن فیلترها') }}</button>
      </div>

      <!-- skeleton cards while loading the next page -->
      <div v-if="loading && posts.length" class="issue-grid issue-more-skeletons">
        <span v-for="n in 3" :key="n" class="issue-skeleton skeleton-blink"/>
      </div>

      <div v-if="hasMore" class="intel-more">
        <button type="button" class="btn btn-ghost" :disabled="loading" @click="loadMore">
          <Loader2 v-if="loading" :size="15" class="spin"/>
          {{ $t('نوشته‌های بیشتر') }}
        </button>
      </div>
    </template>
    <PublisherIntelComposer :open="composerOpen" @close="composerOpen = false" @saved="reload"/>
</section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { Eye, Heart, Loader2, MessageCircle, Newspaper, PenLine, RefreshCw, Search, Users } from 'lucide-vue-next'
import { vReveal } from '../composables/useReveal'
import AppSelect from '../components/ui/AppSelect.vue'
import LikeCount from '../components/interactions/LikeCount.vue'
import AdBox from '../components/ads/AdBox.vue'
import type { AdCreative } from '../composables/useAds'
import { api, apiBase, endpoints } from '../api/client'
import { locale, t } from '../i18n'
import { useAuthStore } from '../stores/auth'
import PublisherIntelComposer from '../components/intel/PublisherIntelComposer.vue'

const auth = useAuthStore()
const composerOpen = ref(false)

const posts = ref<any[]>([])
const loading = ref(false)
const total = ref(0)
const page = ref(0)
const hasMore = ref(false)
const coverFailed = ref(new Set<string>())

const query = ref('')
const gameFilter = ref<string | number | null>(null)
const authorFilter = ref<string | number | null>(null)
const sortFilter = ref('latest')

const games = ref<any[]>([])
const adCreatives = ref<AdCreative[]>([])

const PAGE_SIZE = 9

/* ---------- hero stats (from loaded data) ---------- */
const authorCount = computed(() => {
  const names = new Set<string>()
  posts.value.forEach((post) => {
    const key = String(post?.publisher?.username || post?.publisher?.display_name || '')
    if (key) names.add(key)
  })
  return names.size
})
const totalViews = computed(() => posts.value.reduce((sum, post) => sum + Number(post?.views || 0), 0))

const gameOptions = computed(() => games.value.map((game: any) => ({
  value: game.slug,
  label: gameName(game),
  image: absoluteUrl(game.icon_url || game.iconUrl)
})))

const authorOptions = computed(() => {
  const seen = new Map<string, any>()
  posts.value.forEach((post) => {
    const publisher = post.publisher
    if (publisher?.username && !seen.has(publisher.username)) seen.set(publisher.username, publisher)
  })
  return [...seen.values()].map((publisher) => ({ value: publisher.username, label: publisher.display_name || publisher.username }))
})

const sortOptions = computed(() => [
  { value: 'latest', label: t('جدیدترین') },
  { value: 'oldest', label: t('قدیمی‌ترین') },
  { value: 'popular', label: t('پربازدیدترین') }
])

function gameName(game: any) {
  return locale.value === 'fa' ? (game.name_fa || game.nameFa || game.name_en || game.nameEn) : (game.name_en || game.nameEn || game.name_fa || game.nameFa)
}
function absoluteUrl(url?: string | null): string {
  if (!url) return ''
  return /^https?:/i.test(url) ? url : `${apiBase}${url}`
}
function coverUrl(post: any) { return absoluteUrl(post.cover_image_url) }
function postLink(post: any) { return `/intel/${encodeURIComponent(post.slug)}` }
function coverGame(post: any) { return post.games?.[0] || null }
function coverGameIcon(post: any) {
  const icon = coverGame(post)?.icon_url || coverGame(post)?.iconUrl
  return icon ? absoluteUrl(icon) : ''
}
function publisherInitial(post: any) {
  return String(post.publisher?.display_name || post.publisher?.username || 'R').charAt(0).toUpperCase()
}
function excerpt(post: any) {
  const raw = String(post.excerpt || post.body || '').replace(/[#*>`\[\]()!-]/g, ' ').replace(/\s+/g, ' ').trim()
  return raw.length > 150 ? `${raw.slice(0, 150)}…` : raw
}
function formatNumber(value: number) {
  return new Intl.NumberFormat(locale.value === 'fa' ? 'fa-IR' : 'en-US').format(Number(value ?? 0))
}

function focusSearch() {
  document.querySelector<HTMLInputElement>('.intel-search input')?.focus()
}

/* ---------- inline ads: load once, rotate through the pool ---------- */
async function loadAds() {
  try {
    const data = await api.get<any>(endpoints.ads('intel_inline', 'intel'))
    adCreatives.value = Array.isArray(data?.items) ? data.items : []
  } catch { adCreatives.value = [] }
}
function showAdAfter(index: number): boolean {
  return adCreatives.value.length > 0 && (index + 1) % 6 === 0
}
function adForIndex(index: number): AdCreative | null {
  const pool = adCreatives.value
  if (!pool.length) return null
  const slot = Math.floor((index + 1) / 6) - 1
  return pool[((slot % pool.length) + pool.length) % pool.length] ?? null
}

async function loadPage(nextPage: number) {
  loading.value = true
  try {
    const params: Record<string, string | number | undefined> = { page: nextPage, size: PAGE_SIZE, sort: sortFilter.value }
    if (query.value.trim()) params.q = query.value.trim()
    if (gameFilter.value) params.game = String(gameFilter.value)
    if (authorFilter.value) params.author = String(authorFilter.value)
    const data = await api.get<any>(endpoints.intel(params))
    const rows: any[] = data?.items || []
    posts.value = nextPage === 0 ? rows : [...posts.value, ...rows]
    total.value = Number(data?.total ?? posts.value.length)
    page.value = nextPage
    hasMore.value = posts.value.length < total.value
  } catch {
    if (nextPage === 0) { posts.value = []; total.value = 0 }
    hasMore.value = false
  } finally { loading.value = false }
}

function reload() { void loadPage(0) }
function loadMore() { void loadPage(page.value + 1) }
function clearFilters() {
  query.value = ''
  gameFilter.value = null
  authorFilter.value = null
  sortFilter.value = 'latest'
  reload()
}

let searchDebounce: ReturnType<typeof setTimeout> | undefined
watch(query, () => {
  if (searchDebounce) clearTimeout(searchDebounce)
  searchDebounce = setTimeout(reload, 350)
})

onMounted(async () => {
  const url = new URL(window.location.href)
  const presetGame = url.searchParams.get('game')
  if (presetGame) gameFilter.value = presetGame
  const presetQuery = url.searchParams.get('q')
  if (presetQuery) query.value = presetQuery
  reload()
  void loadAds()
  try {
    const rows = await api.get<any>('/v1/categories')
    games.value = Array.isArray(rows) ? rows : (rows?.items || [])
  } catch { /* filters still work without games */ }
})
</script>

<style scoped>
.intel-page{max-width:1200px}

/* ================= hero ================= */
.intel-hero{position:relative;isolation:isolate;overflow:clip;padding:clamp(38px,6.4vw,72px) clamp(20px,5vw,56px) clamp(32px,4.8vw,54px);margin-bottom:24px;text-align:center;border:1px solid rgba(200,241,105,.14);border-radius:26px;background:linear-gradient(155deg,#101a26 0%,#0a1018 58%,#101426 100%);box-shadow:0 30px 80px rgba(0,0,0,.28)}
.ih-grid{position:absolute;inset:0;pointer-events:none;background-image:linear-gradient(rgba(190,205,225,.05) 1px,transparent 1px),linear-gradient(90deg,rgba(190,205,225,.05) 1px,transparent 1px);background-size:44px 44px;mask-image:radial-gradient(ellipse 82% 94% at 50% 16%,#000,transparent 82%);-webkit-mask-image:radial-gradient(ellipse 82% 94% at 50% 16%,#000,transparent 82%)}
.ih-glow{position:absolute;border-radius:50%;filter:blur(56px);pointer-events:none}
.ih-glow.ga{width:380px;height:310px;top:-140px;inset-inline-start:-80px;background:rgba(200,241,105,.13)}
.ih-glow.gb{width:330px;height:290px;bottom:-150px;inset-inline-end:-70px;background:rgba(126,205,232,.09)}
.ih-inner{position:relative;z-index:2;display:flex;flex-direction:column;align-items:center;gap:14px}
.ih-eyebrow{display:inline-flex;align-items:center;gap:8px;color:#c8f169;font-size:9.5px;font-weight:900;letter-spacing:.24em;font-family:ui-monospace,SFMono-Regular,monospace}
.eyebrow-mark{width:17px;height:2px;border-radius:2px;background:linear-gradient(90deg,#c8f169,transparent)}
.ih-title{margin:0;font-size:clamp(44px,8.5vw,92px);font-weight:900;line-height:1.04;letter-spacing:-.035em;color:#f4f8fc}
.ih-title em{font-style:normal;color:transparent;background:linear-gradient(100deg,#f4ffdb 0%,#c8f169 48%,#8ed5df 100%);background-clip:text;-webkit-background-clip:text}
.ih-sub{margin:0;max-width:600px;color:#8b98a9;font-size:12.5px;line-height:2.2}
.ih-meta{display:inline-flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:4px}
.ih-chip{display:inline-flex;align-items:center;gap:7px;padding:8px 14px;border:1px solid rgba(190,205,225,.14);border-radius:11px;background:rgba(255,255,255,.03);backdrop-filter:blur(8px);color:#8b98a9;font-size:9.5px;font-weight:800}
.ih-chip svg{color:#c8f169}
.ih-chip b{color:#eef3ea;font-size:12px;font-weight:900}
.ih-cta-row{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.ih-cta-publish{border-color:rgba(200,241,105,.55)!important;background:rgba(200,241,105,.12)!important;color:#dff6a8!important}
.ih-cta{display:inline-flex;align-items:center;gap:8px;margin-top:2px;padding:11px 18px;border:1px solid rgba(200,241,105,.4);border-radius:12px;background:rgba(200,241,105,.07);color:#d8f5a4;font:inherit;font-size:11px;font-weight:900;cursor:pointer;transition:background .18s,color .18s,transform .18s}
.ih-cta:hover{background:#c8f169;color:#11170c;transform:translateY(-1px)}

/* ================= toolbar ================= */
.intel-toolbar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:14px 16px;margin-bottom:22px;border-radius:17px}
.intel-search{min-width:230px}
.intel-toolbar :deep(.app-select){min-width:150px}
.intel-refresh{margin-inline-start:auto}
.spin{animation:intel-spin 1s linear infinite}
@keyframes intel-spin{to{transform:rotate(360deg)}}

/* ================= issue grid + cards (1 / 2 / 3 columns) ================= */
.issue-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}
.issue-more-skeletons{margin-top:16px}
.issue-skeleton{min-height:380px;border-radius:18px;border:1px solid rgba(190,205,225,.08);background:rgba(255,255,255,.025)}

.issue-card{position:relative;display:flex;flex-direction:column;min-width:0;overflow:hidden;border-radius:18px;border:1px solid rgba(177,199,220,.13);background:linear-gradient(160deg,#141b28,#0d1320);transition:transform .3s cubic-bezier(.2,.75,.2,1),border-color .3s,box-shadow .3s}
.issue-card:hover{transform:translateY(-4px);border-color:rgba(200,241,105,.5);box-shadow:0 22px 50px rgba(0,0,0,.35),0 0 0 1px rgba(200,241,105,.22),0 0 46px rgba(200,241,105,.08)}

.issue-cover{position:relative;display:block;aspect-ratio:16/9;overflow:hidden;background:linear-gradient(135deg,#182435,#0a1019)}
.issue-cover img{width:100%;height:100%;object-fit:cover;transition:transform .65s cubic-bezier(.2,.75,.2,1)}
.issue-card:hover .issue-cover img{transform:scale(1.07)}
.issue-cover-fallback{position:absolute;inset:0;display:grid;place-items:center;color:rgba(200,241,105,.4);background:radial-gradient(circle at 50% 40%,rgba(200,241,105,.09),transparent 55%),repeating-linear-gradient(135deg,#ffffff05 0 1px,transparent 1px 13px)}
.issue-cover-shade{position:absolute;inset:0;background:linear-gradient(180deg,transparent 38%,rgba(7,10,16,.72))}
.issue-game-chip{position:absolute;bottom:11px;inset-inline-start:11px;display:inline-flex;align-items:center;gap:6px;padding:6px 10px;border:1px solid rgba(255,255,255,.22);border-radius:9px;background:rgba(8,12,19,.78);backdrop-filter:blur(8px);color:#dfe8f2;font-size:9.5px;font-weight:800}
.issue-game-chip img{width:14px;height:14px;object-fit:contain}
.issue-game-chip small{color:#8b98a9;font-size:8.5px;font-weight:900}

.issue-body{display:flex;flex-direction:column;gap:10px;padding:16px;flex:1}
.issue-publisher{display:flex;align-items:center;gap:8px;min-width:0;flex-wrap:wrap}
.ip-avatar{display:grid;place-items:center;width:24px;height:24px;border-radius:50%;overflow:hidden;border:1px solid rgba(190,205,225,.2);background:rgba(200,241,105,.1);color:#c8f169;font-size:10px;font-weight:900;flex:none}
.ip-avatar img{width:100%;height:100%;object-fit:cover}
.ip-name{color:#b8c3d2;font-size:10.5px;font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ip-role{display:grid;place-items:center;min-width:17px;height:17px;border-radius:6px;background:rgba(200,241,105,.16);color:#d8f5a4;font-size:9px;font-weight:900}
.ip-role.superuser{background:rgba(142,214,231,.16);color:#8ed6e7}
.ip-role.owner{background:linear-gradient(135deg,#e7bd7a,#d7a84c);color:#241a05}

.issue-title{margin:0;font-size:15px;font-weight:900;line-height:1.8;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.issue-title a{color:#eef3ea;transition:color .16s}
.issue-card:hover .issue-title a{color:#d8f5a4}

.issue-excerpt{margin:0;color:#8b98a9;font-size:10.5px;line-height:2;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}

.issue-meta{display:flex;align-items:center;gap:14px;margin-top:auto;padding-top:12px;border-top:1px solid rgba(190,205,225,.1);color:#7d8ea1;font-size:9.5px;font-weight:800}
.issue-meta span{display:inline-flex;align-items:center;gap:5px}
.issue-meta svg{color:#66788c}

/* inline ad row spans the full grid width */
.issue-grid-ad{grid-column:1/-1;display:flex;justify-content:center;min-width:0}

/* ================= empty + more ================= */
.intel-empty{display:flex;flex-direction:column;align-items:center;gap:12px;padding:54px 20px;border:1px dashed rgba(190,205,225,.16);border-radius:18px;color:#7d8ea1}
.intel-more{display:flex;justify-content:center;margin-top:26px}
.btn-ghost{border:1px solid rgba(190,205,225,.18);background:rgba(255,255,255,.02);color:#c3cedd;transition:border-color .18s,color .18s,background .18s,transform .18s}
.btn-ghost:hover:not(:disabled){border-color:rgba(200,241,105,.45);color:#e6ffb5;background:rgba(200,241,105,.06);transform:translateY(-1px)}

.skeleton-blink{animation:skeleton-blink 1.4s ease-in-out infinite}
@keyframes skeleton-blink{0%,100%{opacity:.55}50%{opacity:1}}

/* ================= responsive ================= */
@media (max-width:980px){
  .issue-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
}
@media (max-width:620px){
  .issue-grid{grid-template-columns:1fr}
  .intel-search{min-width:100%}
  .intel-toolbar :deep(.app-select){min-width:calc(50% - 5px);flex:1}
  .intel-refresh{margin-inline-start:0}
  .ih-title{font-size:clamp(38px,11vw,60px)}
  .ih-meta{gap:6px}
}
@media (prefers-reduced-motion:reduce){
  .issue-card,.issue-cover img{transition:none}
}
</style>
