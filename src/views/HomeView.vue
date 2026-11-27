<template>
  <div class="home-view">
    <!-- ================= CINEMATIC RAYLER INTRO ================= -->
    <section ref="heroRef" class="rayler-landing-hero" :class="{ 'has-custom-cursor': heroPointerActive }" aria-labelledby="rayler-home-title" @pointermove="updateHeroPointer" @pointerleave="resetHeroPointer">
      <div class="hero-atmosphere" aria-hidden="true">
        <span class="hero-starfield" />
        <span class="hero-nebula hero-nebula-purple" />
        <span class="hero-nebula hero-nebula-teal" />
        <span class="hero-light-beam" />
        <span class="hero-vignette" />
      </div>
      <div class="hero-topline">
        <span class="hero-topline-mark"><i /> RAYLER / GAMING ECOSYSTEM</span>
        <span class="hero-topline-status"><i /> SYSTEM ONLINE</span>
      </div>
      <div class="hero-center">
        <RaylerParticleWord @complete="heroReady = true" />
        <div class="hero-intro-copy" :class="{ 'is-ready': heroReady }">
          <span class="hero-intro-kicker">{{ $t('فراتر از یک فروشگاه گیمینگ') }}</span>
          <p>{{ $t('ابزارهای حرفه‌ای، کامیونیتی گیمرها و تجربه‌ای یکپارچه؛ همه در جهان Rayler.') }}</p>
          <div class="hero-intro-actions">
            <RouterLink to="/products" class="hero-enter-button">{{ $t('ورود به محصولات') }} <ArrowUpLeft :size="17" /></RouterLink>
            <RouterLink to="/community" class="hero-community-link">{{ $t('ورود به کامیونیتی') }}</RouterLink>
          </div>
        </div>
      </div>
      <div ref="heroCursorRef" class="hero-custom-cursor" aria-hidden="true"><span class="hero-cursor-dot" /></div>
      <div class="hero-bottomline">
        <span>01 — THE RAYLER EXPERIENCE</span>
        <span class="hero-scroll-cue"><i /> SCROLL TO EXPLORE</span>
        <span>EST. FOR GAMERS</span>
      </div>
    </section>

    <div class="rayler-section-divider" aria-hidden="true">
      <span>RAYLER</span><i /><span>TOOLS · COMMUNITY · INTEL · ARENA</span><i /><span>PLAY SMART</span>
    </div>

    <!-- ================= GAMES ================= -->
    <section class="container section-block home-games-section">
      <div class="section-heading" v-reveal>
        <div>
          <span class="eyebrow"><i class="eyebrow-mark"/>{{ $t('GAMES WE COVER') }}</span>
          <h2>{{ $t('بازی موردنظرت را انتخاب کن') }}</h2>
          <p>{{ $t('با انتخاب هر بازی، محصولات مرتبط با آن در فروشگاه می‌بینی.') }}</p>
        </div>
        <div class="search-field">
          <Search :size="16"/>
          <input v-model.trim="gameSearch" type="search" :placeholder="$t('جستجو بین بازی‌ها...')" :aria-label="$t('جستجو بین بازی‌ها...')"/>
        </div>
      </div>

      <div v-if="gamesLoading" class="home-games-grid">
        <span v-for="n in 6" :key="n" class="game-card-skeleton skeleton-blink"/>
      </div>
      <template v-else>
        <div v-if="filteredGames.length" class="home-games-grid">
          <GameCard v-for="game in filteredGames" :key="game.slug || game.id" :game="game" v-reveal="{ delay: 60 }"/>
        </div>
        <div v-else class="home-empty-note">
          <Gamepad2 :size="26"/>
          <p>{{ $t('بازی موردنظر یافت نشد.') }}</p>
        </div>
      </template>
    </section>

    <!-- ================= LATEST FIVE PRODUCTS CAROUSEL ================= -->
    <section class="home-products-section">
      <div v-if="loading" class="container home-product-loading">
        <span class="eyebrow"><i class="eyebrow-mark"/>RAYLER / PRODUCT ARCHIVE</span>
        <h2>{{ $t('تازه‌ترین محصولات Rayler') }}</h2>
        <div class="home-product-loading-state"><span v-for="n in 4" :key="n" /></div>
      </div>
      <ProductSerpentCarousel v-else-if="products.length" :items="products" />
      <div v-else class="container home-products-empty">
        <PackageOpen :size="26" />
        <p>{{ $t('هنوز محصولی منتشر نشده است.') }}</p>
        <RouterLink to="/products" class="btn btn-outline">{{ $t('رفتن به فروشگاه') }} <ArrowUpLeft :size="15" /></RouterLink>
      </div>
    </section>

    <!-- ================= WHY RAYLER ================= -->
    <section class="container section-block home-why-section">
      <div class="section-heading" v-reveal>
        <div>
          <span class="eyebrow"><i class="eyebrow-mark"/>{{ $t('WHY RAYLER') }}</span>
          <h2>{{ $t('چرا گیمرها Rayler را انتخاب می‌کنند؟') }}</h2>
        </div>
      </div>
      <div class="home-why-grid">
        <div class="home-why-card liquid-glass liquid-glass-hover" v-reveal>
          <span class="why-icon" style="--why-color:#a18aff"><ShieldCheck :size="21"/></span>
          <b>{{ $t('لایسنس امن و غیرقابل کپی') }}</b>
          <p>{{ $t('لایسنس هر کاربر به سخت‌افزار خودش قفل می‌شود؛ امن، شخصی و بدون دغدغه.') }}</p>
        </div>
        <div class="home-why-card liquid-glass liquid-glass-hover" v-reveal="{ delay: 80 }">
          <span class="why-icon" style="--why-color:#a18aff"><RefreshCw :size="21"/></span>
          <b>{{ $t('به‌روزرسانی خودکار') }}</b>
          <p>{{ $t('لانچر Rayler همه ابزارها را خودکار به‌روز نگه می‌دارد؛ همیشه آخرین نسخه.') }}</p>
        </div>
        <div class="home-why-card liquid-glass liquid-glass-hover" v-reveal="{ delay: 160 }">
          <span class="why-icon" style="--why-color:#a18aff"><Users :size="21"/></span>
          <b>{{ $t('کامیونیتی فعال گیمرها') }}</b>
          <p>{{ $t('تجربه‌ها، راهنماها و پاسخ‌های واقعی؛ هزاران گیمر هم‌مسیر تو هستند.') }}</p>
        </div>
        <div class="home-why-card liquid-glass liquid-glass-hover" v-reveal="{ delay: 240 }">
          <span class="why-icon" style="--why-color:#76d6bd"><Headset :size="21"/></span>
          <b>{{ $t('پشتیبانی واقعی 24/7') }}</b>
          <p>{{ $t('تیم پشتیبانی واقعی، شبانه‌روزی پاسخ می‌دهد؛ نه ربات، نه انتظار.') }}</p>
        </div>
      </div>
    </section>

    <!-- ================= LAUNCHER CONSOLE ================= -->
    <section class="container section-block home-launcher-section">
      <div class="content-panel home-launcher-panel liquid-glass" v-reveal>
        <div class="home-launcher-glow" aria-hidden="true"></div>
        <div class="home-launcher-copy">
          <span class="eyebrow"><i class="eyebrow-mark"/>RAYLER HUB</span>
          <h2>{{ $t('یک کنسول برای همه ابزارها') }}</h2>
          <p>{{ $t('نصب، فعال‌سازی لایسنس و به‌روزرسانی خودکار همه محصولات Rayler از داخل یک برنامه انجام می‌شود؛ امن، سریع و بدون تنظیمات پیچیده.') }}</p>
          <div class="home-launcher-actions">
            <RouterLink to="/download" class="btn btn-primary btn-lg"><Download :size="17"/>{{ $t('دانلود لانچر') }}</RouterLink>
            <span class="home-launcher-chip"><AppWindow :size="14"/>Windows · x64</span>
          </div>
        </div>
        <!-- fake launcher window -->
        <div class="launcher-window" aria-hidden="true">
          <div class="lw-titlebar">
            <span class="lw-dots"><i/><i/><i/></span>
            <b class="lw-name">RAYLER HUB</b>
            <span class="lw-ver">v3.2.0</span>
          </div>
          <div class="lw-body">
            <div v-for="(row, index) in launcherRows" :key="index" class="lw-row">
              <span class="lw-mark">{{ row.initial }}</span>
              <span class="lw-meta">
                <span class="lw-row-head">
                  <b>{{ row.name }}</b>
                  <small dir="ltr">{{ row.version }}</small>
                </span>
                <span class="lw-progress"><i :class="{ updating: row.updating }" :style="{ width: row.progress + '%' }"/></span>
              </span>
              <span class="lw-status" :class="row.updating ? 'busy' : 'on'"><i/><em>{{ row.updating ? $t('به‌روزرسانی') : $t('آنلاین') }}</em></span>
            </div>
            <span class="lw-scan"/>
          </div>
          <div class="lw-footer">
            <span class="lw-chip"><ShieldCheck :size="12"/>{{ $t('دسترسی امن') }}</span>
            <span class="lw-chip"><Zap :size="12"/>{{ $t('به‌روزرسانی خودکار') }}</span>
            <span class="lw-secure"><i/>{{ $t('اتصال امن برقرار است') }}</span>
          </div>
        </div>
      </div>
    </section>

    <!-- ================= COMMUNITY PREVIEW ================= -->
    <section v-if="communityThreads.length" class="container section-block home-community-section">
      <div class="section-heading" v-reveal>
        <div>
          <span class="eyebrow"><i class="eyebrow-mark"/>COMMUNITY</span>
          <h2>{{ $t('تازه‌های کامیونیتی') }}</h2>
          <p>{{ $t('بحث‌های داغ گیمرها؛ تجربه‌ها، راهنماها و پاسخ‌های واقعی.') }}</p>
        </div>
        <RouterLink to="/community" class="section-heading-link"><MessagesSquare :size="14"/>{{ $t('ورود به کامیونیتی') }}</RouterLink>
      </div>
      <div class="home-thread-grid">
        <RouterLink
          v-for="(thread, index) in communityThreads"
          :key="String(thread.id || index)"
          :to="`/community/${thread.id}`"
          class="home-thread-card liquid-glass liquid-glass-hover"
          v-reveal="{ delay: index * 80 }"
        >
          <span class="htc-cat" :style="{ '--cat-color': threadCategoryColor(thread) }"><i class="htc-cat-dot"/>{{ threadCategoryName(thread) }}</span>
          <h3 class="htc-title">{{ thread.title }}</h3>
          <span class="htc-foot">
            <b class="htc-author">{{ threadAuthor(thread) }}</b>
            <span class="htc-stat"><MessageSquare :size="12"/>{{ formatNumber(thread.replyCount || 0) }}</span>
            <span class="htc-stat"><Eye :size="12"/>{{ formatNumber(thread.views || 0) }}</span>
          </span>
        </RouterLink>
      </div>
    </section>

    <!-- ================= INTEL PREVIEW ================= -->
    <section v-if="intelPosts.length" class="container section-block home-intel-section">
      <div class="section-heading" v-reveal>
        <div>
          <span class="eyebrow"><i class="eyebrow-mark"/>RAYLER INTEL</span>
          <h2>{{ $t('تازه‌های Intel') }}</h2>
          <p>{{ $t('خبرها، راهنماها و نوشته‌های رسمی تیم Rayler.') }}</p>
        </div>
        <RouterLink to="/intel" class="section-heading-link"><Newspaper :size="14"/>{{ $t('همه نوشته‌های Intel') }}</RouterLink>
      </div>
      <div class="home-intel-grid">
        <RouterLink
          v-for="(post, index) in intelPosts"
          :key="post.slug || index"
          :to="`/intel/${encodeURIComponent(post.slug)}`"
          class="home-intel-card liquid-glass liquid-glass-hover"
          v-reveal="{ delay: index * 80 }"
        >
          <span class="hic-cover">
            <img v-if="post.cover_image_url" :src="absUrl(post.cover_image_url)" :alt="post.title" loading="lazy"/>
            <span v-else class="hic-fallback"><Newspaper :size="22" stroke-width="1.3"/></span>
          </span>
          <span class="hic-body">
            <b class="hic-title">{{ post.title }}</b>
            <small class="hic-excerpt">{{ intelExcerpt(post) }}</small>
            <span class="hic-meta"><Eye :size="12"/>{{ formatNumber(post.views || 0) }}<i/><time>{{ formatDateOnly(post.published_at) }}</time></span>
          </span>
        </RouterLink>
      </div>
    </section>

    <!-- ================= INLINE AD ================= -->
    <div v-if="homeAd" class="container section-block home-ad-slot" v-reveal>
      <AdBox :ad="homeAd" context-type="page"/>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import {
  AppWindow, ArrowUpLeft, Download, Eye, Gamepad2, Headset, KeyRound, MessageSquare, MessagesSquare, Newspaper, PackageOpen, RefreshCw, Search, ShieldCheck, Users, Zap
} from 'lucide-vue-next'
import { vReveal } from '../composables/useReveal'
import GameCard from '../components/GameCard.vue'
import AdBox from '../components/ads/AdBox.vue'
import RaylerParticleWord from '../components/home/RaylerParticleWord.vue'
import ProductSerpentCarousel from '../components/home/ProductSerpentCarousel.vue'
import type { AdCreative } from '../composables/useAds'
import { api, apiBase, endpoints, formatDateOnly } from '../api/client'
import { locale, t } from '../i18n'

const heroReady = ref(false)
const heroRef = ref<HTMLElement | null>(null)
const heroCursorRef = ref<HTMLElement | null>(null)
const heroPointerActive = ref(false)

/** The minimal pointer is confined to the first hero and follows on the compositor. */
function updateHeroPointer(event: PointerEvent) {
  if (event.pointerType === 'touch' || !heroRef.value || !heroCursorRef.value) return
  if (!heroPointerActive.value) heroPointerActive.value = true
  const rect = heroRef.value.getBoundingClientRect()
  const x = event.clientX - rect.left
  const y = event.clientY - rect.top
  heroCursorRef.value.style.setProperty('--cursor-x', `${x}px`)
  heroCursorRef.value.style.setProperty('--cursor-y', `${y}px`)
  const velocity = Math.min(1, Math.hypot(event.movementX || 0, event.movementY || 0) / 34)
  heroCursorRef.value.style.setProperty('--hero-cursor-scale', String(1 + velocity * 0.08))
}

function resetHeroPointer() {
  heroPointerActive.value = false
  heroCursorRef.value?.style.setProperty('--hero-cursor-scale', '1')
}

const products = ref<any[]>([])
const categories = ref<any[]>([])
const gameSearch = ref('')
const loading = ref(true)
const gamesLoading = ref(true)

// Preview sections (all fail silently -> section simply hides)
const communityThreads = ref<any[]>([])
const intelPosts = ref<any[]>([])
const homeAd = ref<AdCreative | null>(null)

function codeOf(product: any) {
  return String(product?.code || product?.id || product?.database_id || product?.product_id || '')
}

/** Fake rows inside the launcher console mock — real product names when available. */
const launcherRows = computed(() => {
  const names = products.value
    .slice(0, 3)
    .map((product: any) => String(product?.display_name || product?.displayName || '').trim())
    .filter(Boolean)
  const fallback = ['RAYLER HUB', 'R6 EXTERNAL', 'CS2 ASSIST']
  const versions = ['v3.2.0', 'v2.8.4', 'v1.9.2']
  return [0, 1, 2].map((index) => {
    const name = names[index] || fallback[index] || 'RAYLER TOOL'
    return {
      name,
      version: versions[index] || 'v1.0.0',
      initial: String(name).slice(0, 1).toUpperCase(),
      updating: index === 1,
      progress: index === 1 ? 64 : 100
    }
  })
})

const filteredGames = computed(() => {
  const needle = gameSearch.value.trim().toLowerCase()
  if (!needle) return categories.value
  return categories.value.filter((category) => {
    const haystack = [
      gameName(category),
      category.nameFa || category.name_fa || '',
      category.nameEn || category.name_en || '',
      category.slug || ''
    ].join(' ').toLowerCase()
    return haystack.includes(needle)
  })
})

function gameName(category: any) {
  return locale.value === 'fa'
    ? (category.nameFa || category.name_fa || category.nameEn || category.name_en)
    : (category.nameEn || category.name_en || category.nameFa || category.name_fa)
}

function formatNumber(value: number) {
  return new Intl.NumberFormat(locale.value === 'fa' ? 'fa-IR' : 'en-US').format(Number(value ?? 0))
}

function absUrl(url?: string | null): string {
  if (!url) return ''
  return /^https?:/i.test(url) ? url : `${apiBase}${url}`
}

function threadAuthor(thread: any) {
  return String(thread?.author?.displayName || thread?.author?.display_name || thread?.author?.username || t('کاربر Rayler'))
}
function threadCategoryName(thread: any) {
  const category = thread?.category
  if (!category) return t('گفتگو')
  return String((locale.value === 'fa'
    ? (category.nameFa || category.name_fa || category.nameEn || category.name_en)
    : (category.nameEn || category.name_en || category.nameFa || category.name_fa)) || t('گفتگو'))
}
function threadCategoryColor(thread: any) {
  return String(thread?.category?.accentColor || thread?.category?.accent_color || '#c8f169')
}
function intelExcerpt(post: any) {
  const raw = String(post?.excerpt || post?.body || '').replace(/[#*>`\[\]()!-]/g, ' ').replace(/\s+/g, ' ').trim()
  return raw.length > 120 ? `${raw.slice(0, 120)}…` : raw
}

async function loadCommunityPreview() {
  try {
    const data = await api.get<any>('/v1/community/threads?page=0&size=3&sort=latest')
    const rows = Array.isArray(data) ? data : (data?.items || [])
    communityThreads.value = rows.filter((row: any) => row?.status !== 'hidden').slice(0, 3)
  } catch { communityThreads.value = [] }
}

async function loadIntelPreview() {
  try {
    const data = await api.get<any>(endpoints.intel({ page: 0, size: 3 }))
    intelPosts.value = Array.isArray(data) ? data : (data?.items || [])
  } catch { intelPosts.value = [] }
}

async function loadHomeAd() {
  try {
    const data = await api.get<any>(endpoints.ads('home_inline', 'home'))
    const rows = Array.isArray(data?.items) ? data.items : []
    homeAd.value = rows[0] ?? null
  } catch { homeAd.value = null }
}

onMounted(async () => {
  loading.value = true
  // Start both public requests together, but let the product carousel render
  // as soon as its own request completes instead of waiting for categories.
  const categoriesTask = api.get<any>('/v1/categories').catch(() => [])
  try {
    const catalog = await api.get<any>(endpoints.products({ page: 0, size: 5, sort: 'newest' })).catch(() => null)
    const rows: any[] = Array.isArray(catalog) ? catalog : (catalog?.items || [])
    products.value = rows.slice(0, 5)
  } finally {
    loading.value = false
  }
  void categoriesTask.then((games) => {
    categories.value = Array.isArray(games) ? games : (games?.items || [])
  }).finally(() => {
    gamesLoading.value = false
  })
  // Fire-and-forget preview loads; each hides its section on failure.
  void loadCommunityPreview()
  void loadIntelPreview()
  void loadHomeAd()
})

onBeforeUnmount(() => {
  heroPointerActive.value = false
  heroCursorRef.value?.style.removeProperty('--cursor-x')
  heroCursorRef.value?.style.removeProperty('--cursor-y')
})
</script>

<style scoped>
/* ================= cinematic wordmark intro ================= */
.rayler-landing-hero{position:relative;isolation:isolate;display:flex;flex-direction:column;justify-content:space-between;min-height:clamp(560px,calc(100svh - 112px),920px);height:auto;max-height:none;overflow:hidden;padding:clamp(20px,3.4vh,38px) clamp(18px,4vw,62px) clamp(18px,2.7vh,28px);background:#050711;color:#f4f6fc}
.hero-atmosphere{position:absolute;inset:0;z-index:-1;overflow:hidden;pointer-events:none;background:radial-gradient(ellipse at 50% 42%,#11152c 0%,#080b18 43%,#050711 80%)}
.hero-starfield{position:absolute;inset:0;opacity:.5;background-image:radial-gradient(1px 1px at 8% 22%,#b7b1ee 55%,transparent 100%),radial-gradient(1px 1px at 19% 70%,#7bdedb 55%,transparent 100%),radial-gradient(1px 1px at 28% 35%,#a7b6df 55%,transparent 100%),radial-gradient(1px 1px at 72% 18%,#a99ce9 55%,transparent 100%),radial-gradient(1px 1px at 83% 61%,#73d7d0 55%,transparent 100%),radial-gradient(1px 1px at 94% 34%,#b6b3df 55%,transparent 100%),radial-gradient(1px 1px at 58% 82%,#8493c8 55%,transparent 100%);background-size:290px 260px,360px 320px,430px 380px,310px 290px,390px 340px,470px 390px,350px 300px;}
.hero-starfield:after{content:"";position:absolute;inset:0;opacity:.22;background-image:linear-gradient(rgba(166,178,219,.07) 1px,transparent 1px),linear-gradient(90deg,rgba(166,178,219,.07) 1px,transparent 1px);background-size:72px 72px;mask-image:radial-gradient(ellipse at 50% 46%,#000 10%,transparent 77%)}
.hero-nebula{position:absolute;width:min(58vw,760px);aspect-ratio:1;border-radius:50%;filter:none;opacity:.22}
.hero-nebula-purple{top:-48%;left:12%;background:radial-gradient(circle,#593a9d 0%,rgba(81,53,154,.4) 34%,transparent 70%)}
.hero-nebula-teal{right:4%;bottom:-56%;background:radial-gradient(circle,#126d79 0%,rgba(20,97,122,.4) 34%,transparent 70%)}
.hero-light-beam{position:absolute;z-index:1;left:50%;top:18%;width:min(70vw,920px);height:70%;transform:translateX(-50%);clip-path:polygon(44% 0,56% 0,100% 100%,0 100%);background:linear-gradient(180deg,rgba(156,126,245,.12),rgba(88,187,206,.055) 55%,transparent);filter:none;opacity:.52;pointer-events:none}

.hero-vignette{position:absolute;inset:0;background:radial-gradient(ellipse 86% 74% at 50% 44%,transparent 28%,rgba(3,5,12,.5) 100%)}
.hero-topline,.hero-bottomline{position:relative;z-index:4;display:flex;align-items:center;justify-content:space-between;gap:14px;color:#76829c;font:800 8px/1.4 Inter,Arial,sans-serif;letter-spacing:.16em;direction:ltr}
.hero-topline-mark{display:inline-flex;align-items:center;gap:9px;color:#b0b8cf}
.hero-topline-mark i{width:17px;height:2px;background:linear-gradient(90deg,#a88af2,#66dbd7);box-shadow:0 0 12px #9178e7}
.hero-topline-status{display:inline-flex;align-items:center;gap:7px;color:#84bcb7}
.hero-topline-status i{width:6px;height:6px;border-radius:50%;background:#69dbcf;box-shadow:0 0 10px #58d7d1}
.hero-center{position:relative;z-index:2;display:flex;flex:1;min-height:0;flex-direction:column;align-items:center;justify-content:center;width:100%;padding:clamp(12px,3vh,30px) 0 18px}
.hero-intro-copy{display:flex;flex-direction:column;align-items:center;gap:12px;text-align:center;opacity:0;transform:translateY(18px);filter:blur(5px);transition:opacity .9s ease,transform .9s cubic-bezier(.2,.8,.2,1),filter .9s ease;transition-delay:.12s}
.hero-intro-copy.is-ready{opacity:1;transform:translateY(0);filter:blur(0)}
.hero-intro-kicker{color:#b0a0e5;font-size:10px;font-weight:900;letter-spacing:.24em}
.hero-intro-copy p{max-width:580px;margin:0;color:#a1abc0;font-size:clamp(11px,1.2vw,13px);line-height:2.1}
.hero-intro-actions{display:flex;align-items:center;justify-content:center;gap:19px;margin-top:7px;flex-wrap:wrap}
.hero-enter-button{display:inline-flex;align-items:center;justify-content:center;gap:12px;min-height:46px;padding:0 22px;border:1px solid rgba(177,158,244,.58);border-radius:11px;background:linear-gradient(130deg,rgba(117,91,197,.36),rgba(39,126,139,.2));box-shadow:0 9px 30px rgba(55,43,111,.2),inset 0 1px rgba(255,255,255,.1);color:#f4f2ff;font-size:11px;font-weight:900;transition:transform .25s,border-color .25s,box-shadow .25s}
.hero-enter-button:hover{transform:translateY(-3px);border-color:#83e0dc;box-shadow:0 14px 36px rgba(64,83,146,.3),0 0 24px rgba(113,101,204,.16)}
.hero-community-link{color:#aab4c9;font-size:10px;font-weight:800;transition:color .2s}
.hero-community-link:hover{color:#e5dcff}
.hero-bottomline{color:#68738c;font-size:7px}
.hero-scroll-cue{display:inline-flex;align-items:center;gap:8px;color:#94a1b9}
.hero-scroll-cue i{display:block;width:16px;height:22px;border:1px solid rgba(151,165,202,.6);border-radius:10px;position:relative}
.hero-scroll-cue i:after{content:"";position:absolute;left:50%;top:4px;width:2px;height:4px;transform:translateX(-50%);border-radius:2px;background:#a58aff;animation:hero-scroll-dot 1.45s ease-in-out infinite}
@keyframes hero-scroll-dot{0%{opacity:0;transform:translate(-50%,0)}35%{opacity:1}100%{opacity:0;transform:translate(-50%,7px)}}

.home-products-section{position:relative;background:#050711}
.home-product-loading{min-height:100svh;display:flex;flex-direction:column;justify-content:center;gap:15px}
.home-product-loading h2{margin:0;color:#f2f4fb;font-size:clamp(22px,3vw,34px)}
.home-product-loading-state{display:flex;gap:16px;justify-content:center;padding:40px 0}
.home-product-loading-state span{width:190px;height:250px;border:1px solid rgba(176,188,220,.12);border-radius:16px;background:linear-gradient(145deg,#1a2034,#090d19);}
.home-products-empty{min-height:380px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:15px;color:#96a2ba}
.home-products-empty p{margin:0}


@media(max-width:979px){
  .rayler-landing-hero{min-height:clamp(520px,calc(100svh - 102px),840px);padding-inline:22px}
  .hero-topline,.hero-bottomline{font-size:7px;letter-spacing:.12em}
  .hero-light-beam{width:92vw;opacity:.34}
  .hero-intro-copy p{max-width:520px}
}
@media(max-width:600px){
  .rayler-landing-hero{min-height:clamp(480px,calc(100svh - 92px),760px);padding:18px 16px 16px}
  .hero-topline{font-size:6px;letter-spacing:.08em;gap:8px}
  .hero-topline-mark{gap:6px}
  .hero-topline-mark i{width:11px}
  .hero-topline-status{font-size:6px;white-space:nowrap}
  .hero-bottomline{font-size:5.5px;letter-spacing:.07em;gap:6px}
  .hero-scroll-cue{gap:5px}
  .hero-scroll-cue i{width:12px;height:18px}
  .hero-center{padding:8px 0 12px}
  .hero-intro-copy{gap:9px;padding-inline:8px}
  .hero-intro-kicker{font-size:9px;letter-spacing:.14em}
  .hero-intro-copy p{font-size:10px;line-height:1.9;max-width:360px}
  .hero-intro-actions{gap:14px;margin-top:4px}
  .hero-enter-button{min-height:42px;padding-inline:17px;font-size:10px}
  .hero-community-link{font-size:9px}
  .hero-light-beam{top:23%;height:55%;width:110vw;opacity:.28}
}
@media(max-width:360px){.hero-topline-status{display:none}.hero-bottomline>span:last-child{display:none}.hero-intro-copy p{max-width:300px}}
@media(max-width:980px),(pointer:coarse){.hero-starfield{opacity:.24}.hero-nebula{opacity:.16}}
@media(prefers-reduced-motion:reduce){
  .hero-starfield,.hero-light-beam,.hero-scroll-cue i:after{animation:none}
  .hero-intro-copy{opacity:1;transform:none;filter:none;transition:none}
}


/* ================= sections ================= */
.section-block{padding-top:52px}
.section-heading{display:flex;align-items:flex-end;justify-content:space-between;gap:18px;margin-bottom:22px;flex-wrap:wrap}
.section-heading h2{margin:7px 0 0;color:#f2f5f9;font-size:clamp(18px,2.6vw,26px);font-weight:900}
.section-heading p{margin:8px 0 0;color:#8b98a9;font-size:12px;line-height:2}
.section-heading .eyebrow{display:inline-flex;align-items:center;gap:8px;color:#c8f169;font-size:9.5px;font-weight:900;letter-spacing:.2em}
.section-heading .search-field{max-width:300px;min-width:220px}
.eyebrow-mark{width:17px;height:2px;border-radius:2px;background:linear-gradient(90deg,#c8f169,transparent)}
.section-heading-link{display:inline-flex;align-items:center;gap:6px;color:#c8f169;font-size:11px;font-weight:800;white-space:nowrap;transition:transform .18s}
.section-heading-link:hover{transform:translateX(-3px)}

/* games */
.home-games-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(236px,1fr));gap:12px}
.game-card-skeleton{height:88px;border-radius:16px;border:1px solid rgba(190,205,225,.08);background:rgba(255,255,255,.025)}

.home-empty-note{display:flex;flex-direction:column;align-items:center;gap:10px;padding:44px 20px;border:1px dashed rgba(190,205,225,.16);border-radius:18px;color:#7d8ea1;font-size:12px}

/* why rayler */
.home-why-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(224px,1fr));gap:14px}
.home-why-card{display:flex;flex-direction:column;align-items:flex-start;gap:10px;padding:22px;border-radius:18px;overflow:hidden;position:relative}
.home-why-card::after{content:"";position:absolute;inset-inline-start:0;bottom:0;height:2px;width:100%;background:linear-gradient(90deg,var(--why-color),transparent);opacity:.5}
.why-icon{display:grid;place-items:center;width:46px;height:46px;border:1px solid color-mix(in srgb,var(--why-color) 38%,transparent);border-radius:14px;background:color-mix(in srgb,var(--why-color) 10%,transparent);color:var(--why-color)}
.home-why-card b{color:#eef3ea;font-size:13.5px;font-weight:900}
.home-why-card p{margin:0;color:#8b98a9;font-size:11px;line-height:2}

/* launcher console */
.home-launcher-section{padding-top:58px}
.home-launcher-panel{position:relative;overflow:hidden;display:grid;grid-template-columns:1.05fr .95fr;gap:clamp(22px,3vw,38px);align-items:center;padding:clamp(24px,3.4vw,38px);border-radius:22px}
.home-launcher-glow{position:absolute;inset-inline-end:-90px;top:-90px;width:330px;height:330px;border-radius:50%;background:radial-gradient(circle,rgba(161,138,255,.12),rgba(118,214,189,.045) 42%,transparent 68%);filter:none;pointer-events:none}
.home-launcher-copy{display:flex;flex-direction:column;align-items:flex-start;gap:12px;position:relative}
.home-launcher-copy .eyebrow{display:inline-flex;align-items:center;gap:8px;color:#c8f169;font-size:9.5px;font-weight:900;letter-spacing:.2em}
.home-launcher-copy h2{margin:0;color:#f2f5f9;font-size:clamp(18px,2.4vw,24px);font-weight:900}
.home-launcher-copy p{margin:0;color:#8b98a9;font-size:12px;line-height:2.1;max-width:480px}
.home-launcher-actions{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-top:6px}
.home-launcher-chip{display:inline-flex;align-items:center;gap:6px;padding:9px 13px;border:1px solid rgba(190,205,225,.16);border-radius:11px;color:#9aa8b9;font-size:10px;font-weight:800;direction:ltr}

/* the mock launcher window */
.launcher-window{position:relative;display:flex;flex-direction:column;border:1px solid rgba(177,199,220,.18);border-radius:17px;background:linear-gradient(160deg,#151d2b,#0b1119);box-shadow:0 30px 70px rgba(0,0,0,.45),inset 0 1px rgba(255,255,255,.06);overflow:hidden;direction:rtl}
.lw-titlebar{display:flex;align-items:center;gap:10px;padding:11px 14px;border-bottom:1px solid rgba(177,199,220,.12);background:rgba(255,255,255,.025)}
.lw-dots{display:inline-flex;gap:6px;margin-inline-start:auto;direction:ltr}
.lw-dots i{width:9px;height:9px;border-radius:50%}
.lw-dots i:nth-child(1){background:#ed929d}
.lw-dots i:nth-child(2){background:#e7bd7a}
.lw-dots i:nth-child(3){background:#7ed4b0}
.lw-name{color:#dfe8f2;font-size:10.5px;font-weight:900;letter-spacing:.18em;direction:ltr}
.lw-ver{display:inline-flex;padding:3px 8px;border:1px solid rgba(200,241,105,.3);border-radius:7px;background:rgba(200,241,105,.08);color:#c8f169;font-size:8.5px;font-weight:900;direction:ltr}
.lw-body{position:relative;display:grid;gap:9px;padding:14px}
.lw-row{display:flex;align-items:center;gap:11px;padding:10px 12px;border:1px solid rgba(177,199,220,.1);border-radius:12px;background:rgba(255,255,255,.025)}
.lw-mark{flex:none;display:grid;place-items:center;width:36px;height:36px;border:1px solid rgba(200,241,105,.28);border-radius:11px;background:rgba(200,241,105,.09);color:#c8f169;font-size:13px;font-weight:900}
.lw-meta{display:grid;gap:6px;flex:1;min-width:0}
.lw-row-head{display:flex;align-items:baseline;justify-content:space-between;gap:8px}
.lw-row-head b{color:#e4ebf3;font-size:11.5px;font-weight:900;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.lw-row-head small{color:#7d8ea1;font-size:8.5px;font-weight:800;letter-spacing:.06em}
.lw-progress{display:block;height:4px;border-radius:99px;background:rgba(190,205,225,.12);overflow:hidden}
.lw-progress i{display:block;height:100%;border-radius:inherit;background:linear-gradient(90deg,#a9d94a,#c8f169)}
.lw-progress i.updating{background:linear-gradient(90deg,#8ed6e7,#a18aff)}

.lw-status{flex:none;display:inline-flex;align-items:center;gap:6px;color:#8b98a9;font-size:9px;font-weight:800}
.lw-status em{font-style:normal}
.lw-status i{width:7px;height:7px;border-radius:50%}
.lw-status.on{color:#a9e47f}
.lw-status.on i{background:#7ed4b0;box-shadow:0 0 8px rgba(126,212,176,.8)}
.lw-status.busy{color:#8ed6e7}
.lw-status.busy i{background:#8ed6e7;box-shadow:0 0 8px rgba(142,214,231,.8);}

.lw-scan{position:absolute;inset-inline:0;top:-25%;height:34%;pointer-events:none;background:linear-gradient(180deg,transparent,rgba(200,241,105,.05) 45%,rgba(200,241,105,.11) 50%,rgba(200,241,105,.05) 55%,transparent);opacity:.24}

.lw-footer{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:11px 14px;border-top:1px solid rgba(177,199,220,.12);background:rgba(255,255,255,.02)}
.lw-chip{display:inline-flex;align-items:center;gap:6px;padding:7px 11px;border:1px solid rgba(200,241,105,.3);border-radius:10px;background:rgba(200,241,105,.07);color:#d8f5a4;font-size:9.5px;font-weight:800}
.lw-chip svg{color:#c8f169}
.lw-secure{display:inline-flex;align-items:center;gap:6px;margin-inline-start:auto;color:#7d8ea1;font-size:8.5px;font-weight:800}
.lw-secure i{width:6px;height:6px;border-radius:50%;background:#7ed4b0;box-shadow:0 0 8px rgba(126,212,176,.8)}

/* community preview */
.home-thread-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px}
.home-thread-card{display:flex;flex-direction:column;gap:11px;padding:18px;border-radius:18px;color:inherit;min-width:0}
.htc-cat{display:inline-flex;align-items:center;gap:7px;padding:5px 10px;width:fit-content;border:1px solid color-mix(in srgb,var(--cat-color) 35%,transparent);border-radius:8px;background:color-mix(in srgb,var(--cat-color) 8%,transparent);color:color-mix(in srgb,var(--cat-color) 80%,#fff);font-size:9.5px;font-weight:900}
.htc-cat-dot{width:6px;height:6px;border-radius:50%;background:var(--cat-color)}
.htc-title{margin:0;color:#eef3ea;font-size:14px;font-weight:900;line-height:1.8;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;transition:color .18s}
.home-thread-card:hover .htc-title{color:#d8f5a4}
.htc-foot{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-top:auto}
.htc-author{color:#9aa8b9;font-size:10px;font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.htc-stat{display:inline-flex;align-items:center;gap:5px;color:#7d8ea1;font-size:9.5px;font-weight:800}
.htc-stat svg{color:#66788c}

/* intel preview */
.home-intel-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:16px}
.home-intel-card{display:flex;flex-direction:column;border-radius:18px;overflow:hidden;color:inherit;min-width:0}
.hic-cover{position:relative;display:block;aspect-ratio:16/8;overflow:hidden;background:linear-gradient(135deg,#182435,#0a1019)}
.hic-cover img{width:100%;height:100%;object-fit:cover;transition:transform .6s cubic-bezier(.2,.75,.2,1)}
.home-intel-card:hover .hic-cover img{transform:scale(1.06)}
.hic-fallback{position:absolute;inset:0;display:grid;place-items:center;color:rgba(200,241,105,.4);background:radial-gradient(circle at 50% 40%,rgba(200,241,105,.09),transparent 55%),repeating-linear-gradient(135deg,#ffffff05 0 1px,transparent 1px 13px)}
.hic-body{display:flex;flex-direction:column;gap:9px;padding:16px;flex:1}
.hic-title{color:#eef3ea;font-size:13.5px;font-weight:900;line-height:1.8;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;transition:color .18s}
.home-intel-card:hover .hic-title{color:#d8f5a4}
.hic-excerpt{color:#8b98a9;font-size:10.5px;line-height:2;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.hic-meta{display:flex;align-items:center;gap:8px;margin-top:auto;color:#7d8ea1;font-size:9.5px;font-weight:800}
.hic-meta svg{color:#66788c}
.hic-meta i{width:3px;height:3px;border-radius:50%;background:rgba(190,205,225,.3)}

/* ad slot */
.home-ad-slot{padding-top:44px}

/* final CTA band removed (2026-11) — replaced by the 3D orbit + inline ad */

.skeleton-blink{animation:skeleton-blink 1.4s ease-in-out infinite}
@keyframes skeleton-blink{0%,100%{opacity:.55}50%{opacity:1}}

@media (max-width:900px){
  .home-launcher-panel{grid-template-columns:1fr;padding:22px}
}
@media (max-width:560px){
  .home-games-grid{grid-template-columns:repeat(auto-fill,minmax(164px,1fr));gap:10px}
  .lw-body{padding:11px;gap:8px}
  .lw-row{padding:9px 10px;gap:9px}
  .lw-mark{width:32px;height:32px;border-radius:10px;font-size:12px}
  .lw-row-head b{font-size:10.5px}
  .lw-row:nth-child(3){display:none}
  .lw-secure{display:none}
}
@media (prefers-reduced-motion:reduce){
  .lw-scan,.lw-progress i.updating,.lw-status.busy i,.skeleton-blink{animation:none}
}
</style>
