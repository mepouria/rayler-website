<template>
  <!-- ============ HERO: centered column + parallax deco + live counters + quick chips ============ -->
  <section class="catalog-hero">
    <div class="catalog-hero-bg" aria-hidden="true">
      <span class="catalog-hero-parallax">
        <span class="catalog-hero-grid"/>
        <span class="catalog-hero-glow glow-a"/>
        <span class="catalog-hero-glow glow-b"/>
      </span>
      <span class="catalog-hero-vignette"/>
    </div>
    <div class="container catalog-hero-inner">
      <div class="catalog-hero-copy" v-reveal>
        <span class="catalog-hero-badge"><i class="eyebrow-mark"/>{{ $t('RAYLER CATALOG') }}</span>
        <h1 class="catalog-hero-title">
          <span>{{ $t('فروشگاه Rayler') }}</span>
          <em>{{ $t('ابزار درست برای هر بازی.') }}</em>
        </h1>
        <p class="catalog-hero-lead">{{ $t('ابزارهای تخصصی گیمینگ را با جزئیات واقعی، پلن شفاف و دسترسی امن انتخاب کن.') }}</p>
        <div class="catalog-hero-proof">
          <span><ShieldCheck :size="15"/>{{ $t('دسترسی امن') }}</span><i/>
          <span><Zap :size="15"/>{{ $t('تحویل سریع') }}</span><i/>
          <span><PackageSearch :size="15"/>{{ $t('انتخاب تخصصی') }}</span>
        </div>
        <!-- live counters -->
        <div class="catalog-hero-counters">
          <span><b>{{ formatNumber(total) }}</b><small>{{ $t('محصول فعال') }}</small></span>
          <i/>
          <span><b>{{ formatNumber(categories.length) }}</b><small>{{ $t('دسته بازی') }}</small></span>
          <i/>
          <span><b>24/7</b><small>{{ $t('پشتیبانی') }}</small></span>
        </div>
      </div>
      <!-- quick game chips: one tap sets the game filter -->
      <div v-if="categoryChips.length" class="catalog-hero-chips" v-reveal="{ delay: 120 }">
        <button type="button" class="cat-chip" :class="{ active: categoryId === null }" @click="categoryId = null">
          {{ $t('همه بازی‌ها') }}
        </button>
        <button
          v-for="chip in categoryChips"
          :key="String(chip.id)"
          type="button"
          class="cat-chip"
          :class="{ active: categoryId === chip.id }"
          @click="toggleCategory(chip.id)"
        >
          <img v-if="chip.icon" :src="chip.icon" alt=""/>
          {{ chip.label }}
        </button>
      </div>
    </div>
  </section>

  <!-- ============ Catalog: sticky toolbar + grid + pagination below ============ -->
  <section class="container section-block catalog-section">
    <div class="content-panel catalog-toolbar-panel">
      <div class="search-toolbar">
        <div class="search-field">
          <Search :size="16" />
          <input v-model.trim="query" type="search" :placeholder="$t('جستجو در محصولات، توضیحات و کدها')" />
        </div>
        <AppSelect
          v-model="categoryId"
          class="toolbar-select"
          :options="categoryOptions"
          :placeholder="$t('همه بازی‌ها')"
          :search-placeholder="$t('جستجوی بازی...')"
          clearable
        />
        <AppSelect v-model="sort" class="toolbar-select toolbar-select-sort" :options="sortOptions" :searchable="false" />
        <button type="button" class="btn btn-outline btn-sm" :disabled="loading" @click="fetchProducts">
          <RefreshCw :size="14" :class="{ spin: loading }" />
          {{ $t('به‌روزرسانی') }}
        </button>
      </div>

      <div v-if="activeFilters.length" class="active-filters">
        <span class="active-filters-label">{{ $t('فیلترهای فعال:') }}</span>
        <button v-for="filter in activeFilters" :key="filter.key" type="button" class="chip chip-accent filter-chip" @click="filter.clear">
          {{ filter.label }}
          <X :size="12" />
        </button>
      </div>
    </div>

    <div v-if="loading" class="catalog-grid">
      <div v-for="index in Math.min(size, 12)" :key="index" class="skeleton-card">
        <div class="skeleton skeleton-banner" />
        <div class="skeleton skeleton-line skeleton-title" />
        <div class="skeleton skeleton-line" />
        <div class="skeleton skeleton-line short" />
        <div class="skeleton skeleton-foot" />
      </div>
    </div>

    <div v-else-if="items.length" class="catalog-grid">
      <div
        v-for="(product, index) in items"
        :key="String(product.code || product.id || product.database_id)"
        v-reveal="{ delay: (index % 3) * 80 }"
      >
        <ProductCard :product="product" />
      </div>
    </div>

    <div v-else class="empty-inline">
      <PackageSearch :size="30" />
      <p>{{ $t('محصولی با این مشخصات پیدا نشد') }}</p>
      <button v-if="hasActiveFilters" type="button" class="btn btn-outline btn-sm" @click="clearFilters">
        <X :size="14" />
        {{ $t('حذف همه فیلترها') }}
      </button>
    </div>

    <!-- Results meta + pagination moved below the grid -->
    <div v-if="!loading" class="results-meta">
      <span class="results-count">{{ $t('{total} محصول', { total: formatNumber(total) }) }}</span>
      <AppPagination
        :page="page"
        :size="size"
        :total="total"
        :sizes="[12, 24, 48]"
        @update:page="onPage"
        @update:size="onSize"
      />
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { PackageSearch, RefreshCw, Search, ShieldCheck, X, Zap } from 'lucide-vue-next'
import ProductCard from '../components/ProductCard.vue'
import AppSelect from '../components/ui/AppSelect.vue'
import AppPagination from '../components/ui/AppPagination.vue'
import { api, apiBase, endpoints, notify } from '../api/client'
import { locale, t } from '../i18n'
import { useAuthStore } from '../stores/auth'
import { vReveal } from '../composables/useReveal'

type SortKey = 'newest' | 'name'

const route = useRoute()
const auth = useAuthStore()

const query = ref('')
const serverQuery = ref('')
const categoryId = ref<string | number | null>(null)
const sort = ref<SortKey>('newest')
const page = ref(0)
const size = ref(12)
const total = ref(0)
const items = ref<any[]>([])
const categories = ref<any[]>([])
const loading = ref(true)

let debounceTimer: ReturnType<typeof setTimeout> | null = null

const categoryOptions = computed(() => categories.value.map((category) => ({
  value: category.id,
  label: locale.value === 'fa' ? (category.nameFa || category.name_fa || category.nameEn || category.name_en) : (category.nameEn || category.name_en || category.nameFa || category.name_fa),
  color: category.accentColor || category.accent_color || undefined,
  // game icons show inline in the searchable dropdown
  image: category.iconUrl || category.icon_url || undefined
})))

const sortOptions = computed(() => [
  { value: 'newest' as SortKey, label: t('جدیدترین') },
  { value: 'name' as SortKey, label: t('نام') }
])

const selectedCategory = computed(() =>
  categories.value.find((category) => category.id === categoryId.value) || null)

/** Quick game chips under the hero — one tap applies/clears the game filter. */
const categoryChips = computed(() => categories.value.slice(0, 12).map((category) => ({
  id: category.id,
  label: locale.value === 'fa' ? (category.nameFa || category.name_fa || category.nameEn || category.name_en) : (category.nameEn || category.name_en || category.nameFa || category.name_fa),
  icon: absoluteUrl(category.iconUrl || category.icon_url)
})))

function toggleCategory(id: string | number) {
  categoryId.value = categoryId.value === id ? null : id
}

function absoluteUrl(url?: string | null): string {
  if (!url) return ''
  return /^https?:/i.test(url) ? url : `${apiBase}${url}`
}

const selectedGameName = computed(() => {
  const category = selectedCategory.value
  if (!category) return ''
  return String((locale.value === 'fa'
    ? (category.nameFa || category.name_fa || category.nameEn || category.name_en)
    : (category.nameEn || category.name_en || category.nameFa || category.name_fa)) || '')
})

const hasActiveFilters = computed(() =>
  Boolean(serverQuery.value) || categoryId.value !== null || sort.value !== 'newest')

const activeFilters = computed(() => {
  const result: { key: string; label: string; clear: () => void }[] = []
  if (serverQuery.value) {
    result.push({ key: 'q', label: t('جستجو: {query}', { query: serverQuery.value }), clear: () => { query.value = ''; serverQuery.value = '' } })
  }
  if (selectedCategory.value) {
    const name = locale.value === 'fa' ? (selectedCategory.value.nameFa || selectedCategory.value.nameEn) : (selectedCategory.value.nameEn || selectedCategory.value.nameFa)
    result.push({ key: 'game', label: name || String(selectedCategory.value.slug || ''), clear: () => { categoryId.value = null } })
  }
  if (sort.value !== 'newest') {
    result.push({ key: 'sort', label: t('مرتب‌سازی: نام'), clear: () => { sort.value = 'newest' } })
  }
  return result
})

function formatNumber(value: number) {
  return new Intl.NumberFormat(locale.value === 'fa' ? 'fa-IR' : 'en-US').format(value)
}

function codeOf(product: any) {
  return String(product?.code || product?.id || product?.database_id || product?.product_id || '')
}

async function fetchProducts() {
  loading.value = true
  try {
    const data = await api.get<any>(endpoints.products({
      q: serverQuery.value || undefined,
      categoryId: categoryId.value ?? undefined,
      sort: sort.value,
      page: page.value,
      size: size.value
    }))
    const rows = Array.isArray(data) ? data : (data?.items || [])
    total.value = Number(data?.total ?? rows.length)
    let merged = rows
    if (auth.isAuthenticated) {
      try {
        const mine = await api.get<any>('/v1/products/mine')
        const mineRows = Array.isArray(mine) ? mine : (mine?.items || [])
        const access = new Map(mineRows.map((product: any) => [codeOf(product), Boolean(product.has_access)]))
        merged = rows.map((product: any) => ({ ...product, has_access: access.get(codeOf(product)) || false }))
      } catch { /* catalog is still shown without access info */ }
    }
    items.value = merged
  } catch (error: any) {
    items.value = []
    total.value = 0
    notify(error?.message || t('دریافت محصولات ناموفق بود.'), 'error')
  } finally {
    loading.value = false
  }
}

function onPage(value: number) {
  page.value = value
  fetchProducts()
}

function onSize(value: number) {
  size.value = value
  page.value = 0
  fetchProducts()
}

function clearFilters() {
  query.value = ''
  serverQuery.value = ''
  categoryId.value = null
  sort.value = 'newest'
}

function applyGameQuery() {
  const slug = route.query.game
  if (typeof slug !== 'string' || !slug) return
  const match = categories.value.find((category) => category.slug === slug)
  if (match) categoryId.value = match.id
}

watch(serverQuery, () => {
  page.value = 0
  fetchProducts()
})

watch(categoryId, () => {
  page.value = 0
  fetchProducts()
})

watch(sort, () => {
  page.value = 0
  fetchProducts()
})

watch(() => route.query.game, () => {
  if (categories.value.length) applyGameQuery()
})

watch(query, (value) => {
  if (debounceTimer) clearTimeout(debounceTimer)
  debounceTimer = setTimeout(() => { serverQuery.value = value }, 400)
})

onMounted(async () => {
  try {
    categories.value = await api.get<any[]>('/v1/categories') || []
  } catch { categories.value = [] }
  const categoryIdBefore = categoryId.value
  applyGameQuery()
  // Preselecting a game from ?game=slug already triggers the categoryId watcher;
  // only fetch explicitly when no filter was applied.
  if (categoryId.value === categoryIdBefore) await fetchProducts()
})
</script>

<style scoped>
/* ---------- Hero: full-bleed, centered, parallax deco ---------- */
.catalog-hero{position:relative;isolation:isolate;overflow:clip;padding-top:58px;padding-bottom:8px;text-align:center}
.catalog-hero-bg{position:absolute;inset:0;z-index:-1;pointer-events:none}
/* decorative layer drifts gently with scroll/pointer (global --page-parallax / --mx vars) */
.catalog-hero-parallax{position:absolute;inset:-60px 0;transform:translate3d(0,calc(var(--page-parallax,0px) * -.1),0);will-change:transform}
.catalog-hero-grid{
  position:absolute;inset:0;opacity:.55;
  background-image:linear-gradient(rgba(190,205,225,.05) 1px,transparent 1px),linear-gradient(90deg,rgba(190,205,225,.05) 1px,transparent 1px);
  background-size:52px 52px;
  mask-image:radial-gradient(ellipse 70% 85% at 50% 30%,#000 15%,transparent 72%);
  -webkit-mask-image:radial-gradient(ellipse 70% 85% at 50% 30%,#000 15%,transparent 72%);
}
.catalog-hero-glow{position:absolute;border-radius:50%;filter:blur(64px)}
.catalog-hero-glow.glow-a{width:380px;height:380px;top:-170px;inset-inline-start:-90px;background:radial-gradient(circle,rgba(169,217,74,.14),transparent 65%);transform:translate3d(calc(var(--mx,0) * 10px),calc(var(--page-parallax,0px) * -.18),0)}
.catalog-hero-glow.glow-b{width:340px;height:340px;top:-40px;inset-inline-end:-110px;background:radial-gradient(circle,rgba(88,184,223,.1),transparent 65%);transform:translate3d(calc(var(--mx,0) * -14px),calc(var(--page-parallax,0px) * .1),0)}
.catalog-hero-vignette{position:absolute;inset:0;background:radial-gradient(ellipse 120% 90% at 50% 0%,transparent 58%,rgba(9,12,18,.55) 100%)}
.catalog-hero-inner{display:flex;flex-direction:column;align-items:center;gap:22px}
.catalog-hero-copy{display:flex;flex-direction:column;align-items:center;gap:16px;max-width:680px}
.catalog-hero-badge{display:inline-flex;align-items:center;gap:8px;padding:7px 14px;border:1px solid rgba(200,241,105,.3);border-radius:999px;background:rgba(200,241,105,.07);color:#d8f5a4;font-size:10.5px;font-weight:800}
.catalog-hero-title{margin:0;display:flex;flex-direction:column;gap:6px;color:#f4f7fb;font-size:clamp(26px,4vw,42px);font-weight:900;line-height:1.5;letter-spacing:-.6px}
.catalog-hero-title em{font-style:normal;background:linear-gradient(100deg,#dcf6a8,#8ed6e7);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent}
.catalog-hero-lead{margin:0;max-width:520px;color:#93a3b4;font-size:13px;font-weight:600;line-height:2.1}
.catalog-hero-proof{display:flex;align-items:center;gap:14px;flex-wrap:wrap;justify-content:center}
.catalog-hero-proof span{display:inline-flex;align-items:center;gap:7px;color:#aebdcb;font-size:10.5px;font-weight:800}
.catalog-hero-proof span svg{color:#c8f169}
.catalog-hero-proof i{width:4px;height:4px;border-radius:50%;background:#3d4a5c}
/* live counters */
.catalog-hero-counters{display:inline-flex;align-items:center;gap:18px;flex-wrap:wrap;justify-content:center;padding:13px 22px;border:1px solid rgba(190,205,225,.12);border-radius:15px;background:rgba(255,255,255,.025)}
.catalog-hero-counters span{display:grid;gap:3px;justify-items:center}
.catalog-hero-counters b{color:#eef3ea;font-size:17px;font-weight:900}
.catalog-hero-counters small{color:#8b98a9;font-size:9px;font-weight:800}
.catalog-hero-counters i{width:3px;height:30px;border-radius:2px;background:rgba(190,205,225,.14)}
/* quick game chips */
.catalog-hero-chips{display:flex;align-items:center;justify-content:center;gap:8px;max-width:100%;flex-wrap:nowrap;overflow-x:auto;padding-bottom:4px;scrollbar-width:none;mask-image:linear-gradient(90deg,transparent,#000 6%,#000 94%,transparent);-webkit-mask-image:linear-gradient(90deg,transparent,#000 6%,#000 94%,transparent)}
.catalog-hero-chips::-webkit-scrollbar{display:none}
.cat-chip{display:inline-flex;align-items:center;gap:7px;white-space:nowrap;padding:9px 14px;border:1px solid rgba(190,205,225,.16);border-radius:11px;background:#111722;color:#aab5c6;font:inherit;font-size:10px;font-weight:800;cursor:pointer;transition:border-color .18s,color .18s,background .18s,transform .18s}
.cat-chip img{width:16px;height:16px;object-fit:contain}
.cat-chip:hover{border-color:rgba(200,241,105,.4);color:#e6ffb5;transform:translateY(-1px)}
.cat-chip.active{border-color:rgba(200,241,105,.5);background:rgba(200,241,105,.1);color:#e6ffb5}

/* ---------- Rhythm: hero -> 34px -> toolbar -> 26px -> grid ---------- */
.catalog-section{padding-top:34px}

/* ---------- Sticky toolbar (below the sticky site header) ---------- */
.catalog-toolbar-panel {
  position: sticky;
  top: 90px;
  z-index: 30;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 15px 17px;
  margin-bottom: 26px;
}
.toolbar-select { width: 210px; flex: none; }
.toolbar-select-sort { width: 160px; }
.active-filters { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.active-filters-label { color: #697789; font-size: 9.5px; font-weight: 800; }
.filter-chip { cursor: pointer; transition: border-color .16s, color .16s; }
.filter-chip:hover { border-color: rgba(237, 146, 157, .45); color: #f4b3bb; }

/* ---------- Results meta (below the grid) ---------- */
.results-meta { display: flex; flex-direction: column; gap: 6px; margin-top: 20px; }
.results-count { color: #8b98a9; font-size: 11px; font-weight: 800; }

/* ---------- Product grid: 3-col desktop, 2-col ≤980px, 1-col ≤640px ---------- */
.catalog-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr));
  gap: 18px;
}
.catalog-grid > div { display: flex; min-width: 0; }
.catalog-grid .armory-card { flex: 1; min-width: 0; }

/* ---------- Skeletons ---------- */
.skeleton-card {
  display: flex;
  flex-direction: column;
  gap: 9px;
  border: 1px solid var(--line);
  border-radius: 17px;
  background: linear-gradient(155deg, rgba(20, 27, 39, 0.96), rgba(13, 18, 27, 0.98));
  overflow: hidden;
  padding-bottom: 14px;
}
.skeleton {
  position: relative;
  overflow: hidden;
  background: rgba(255, 255, 255, 0.04);
  border-radius: 9px;
}
.skeleton::after {
  content: "";
  position: absolute;
  inset: 0;
  transform: translateX(-100%);
  background: linear-gradient(90deg, transparent, rgba(200, 241, 105, 0.08), transparent);
  animation: skeleton-wave 1.4s infinite;
}
@keyframes skeleton-wave {
  100% { transform: translateX(100%); }
}
.skeleton-banner { height: 110px; border-radius: 0; }
.skeleton-line { height: 11px; margin: 0 15px; }
.skeleton-title { height: 15px; margin-top: -18px; width: 55%; }
.skeleton-line.short { width: 40%; }
.skeleton-foot { height: 34px; margin-top: 12px; border-radius: 0; }
.spin { animation: skeleton-spin 0.9s linear infinite; }
@keyframes skeleton-spin {
  to { transform: rotate(360deg); }
}

/* ---------- Empty state ---------- */
.empty-inline {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}
.empty-inline p { margin: 0; }

/* ---------- Responsive ---------- */
@media (max-width: 980px) {
  .catalog-toolbar-panel { position: static; padding: 13px; margin-bottom: 26px; }
  .search-field { min-width: 100%; }
  .toolbar-select { width: 100%; flex: 1; }
  .toolbar-select-sort { width: 100%; }
  .search-toolbar .btn { width: 100%; }
  .catalog-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
  .catalog-hero { padding-top: 42px; }
  .catalog-hero-lead { font-size: 12px; }
  .catalog-hero-chips { justify-content: flex-start; }
  .catalog-hero-counters { gap: 13px; }
}
@media (max-width: 640px) {
  .catalog-section { padding-top: 30px; }
  .catalog-grid { grid-template-columns: 1fr; }
  .results-meta { align-items: center; }
  .catalog-hero { padding-top: 34px; }
  .catalog-hero-proof { gap: 10px; }
  .catalog-hero-proof i { display: none; }
  .catalog-hero-counters { gap: 12px; padding: 11px 16px; }
  .catalog-hero-counters b { font-size: 15px; }
}
@media (prefers-reduced-motion: reduce) {
  .catalog-hero-parallax, .catalog-hero-glow { transform: none; }
}
</style>
