<template>
  <article
    ref="cardRef"
    class="armory-card liquid-glass liquid-glass-hover"
    :class="{ 'is-compact': compact, 'is-owned': product.has_access }"
    :style="{ '--product-accent': accent }"
    role="link"
    tabindex="0"
    :aria-label="$t('مشاهده محصول {name}', { name })"
    @click="go"
    @keydown.enter="go"
    @pointermove="onPointerMove"
    @pointerleave="resetPointer"
  >
    <div class="armory-card-visual">
      <img v-if="bannerUrl && !bannerFailed" class="armory-card-cover" :src="bannerUrl" :alt="name" loading="lazy" @error="bannerFailed = true" />
      <div v-else class="armory-card-cover-fallback"><Gamepad2 :size="58" stroke-width="1.1"/><span>RAYLER / GAME SOFTWARE</span></div>
      <div class="armory-card-vignette"></div>
      <div class="armory-card-top">
        <!-- Category badge: icon only. No icon uploaded -> no badge at all. -->
        <span v-if="categoryIcon" class="armory-category" :title="categoryName">
          <img :src="categoryIcon" :alt="categoryName"/>
        </span>
        <span v-if="product.on_sale" class="armory-sale"><BadgePercent :size="13"/>{{ product.discount_percent }}٪ {{ $t('تخفیف') }}</span>
        <span v-else-if="product.has_access" class="armory-owned"><CheckCircle2 :size="13"/>{{ $t('خریداری‌شده') }}</span>
      </div>
      <div class="armory-card-identity">
        <div class="armory-product-mark">
          <img v-if="iconUrl && !iconFailed" :src="iconUrl" :alt="name" loading="lazy" @error="iconFailed = true"/>
          <span v-else>{{ initials }}</span>
        </div>
        <div class="armory-product-code"><small>{{ code }}</small><span v-if="latestVersion">v{{ latestVersion }}</span></div>
      </div>
    </div>
    <div class="armory-card-body">
      <div class="armory-card-title-row">
        <h3>{{ name }}</h3>
        <span class="armory-card-arrow"><ArrowUpLeft :size="19"/></span>
      </div>
      <!-- Card tagline is optional (max 20 chars by design); never fabricate one. -->
      <p v-if="description" class="armory-card-description">{{ description }}</p>
      <div class="armory-card-meta">
        <span><ShieldCheck :size="14"/>{{ $t('دسترسی امن') }}</span>
        <span v-if="planCount"><Layers3 :size="14"/>{{ $t('{count} پلن', { count: planCount }) }}</span>
        <span v-if="latestVersion"><Zap :size="14"/>{{ $t('به‌روز') }}</span>
      </div>
      <footer class="armory-card-footer">
        <div class="armory-card-price"><small>{{ $t('شروع قیمت') }}</small><b v-if="resolvedPriceFrom != null"><del v-if="product.on_sale">{{ formatMoney(resolvedPriceFrom, priceCurrency) }}</del>{{ formatMoney(resolvedSalePriceFrom, priceCurrency) }}</b><b v-else>{{ $t('مشاهده پلن‌ها') }}</b></div>
        <button type="button" class="armory-card-cta" @click.stop="go">{{ product.has_access ? $t('ورود به پنل') : $t('بررسی محصول') }}<ArrowUpLeft :size="16"/></button>
      </footer>
    </div>
  </article>
</template>
<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ArrowUpLeft, BadgePercent, CheckCircle2, Gamepad2, Layers3, ShieldCheck, Zap } from 'lucide-vue-next'
import { formatMoney, apiBase } from '../api/client'
import { locale, t } from '../i18n'

const props = withDefaults(defineProps<{ product: any; compact?: boolean; priceFrom?: number | null; priceCurrency?: string }>(), { compact: false, priceFrom: null, priceCurrency: 'IRR' })
const router = useRouter()
const cardRef = ref<HTMLElement | null>(null)
const bannerFailed = ref(false)
const iconFailed = ref(false)
const productCode = computed(() => String(props.product?.code || props.product?.id || props.product?.product_id || ''))
const name = computed(() => String(props.product?.display_name || props.product?.displayName || t('محصول نرم‌افزاری')))
const code = computed(() => String(props.product?.code || 'RAYLER'))
const description = computed(() => {
  const raw = props.product?.description
  return typeof raw === 'string' && raw.trim() ? raw.trim() : ''
})
const bannerUrl = computed(() => absoluteUrl(props.product?.banner_url || props.product?.bannerUrl))
const iconUrl = computed(() => absoluteUrl(props.product?.icon_url || props.product?.iconUrl))
const latestVersion = computed(() => props.product?.latest_version || props.product?.latestVersion || null)
const category = computed(() => props.product?.category || null)
const categoryIcon = computed(() => absoluteUrl(category.value?.icon_url || category.value?.iconUrl))
const categoryName = computed(() => { const c = category.value; if (!c) return t('محصول نرم‌افزاری'); return locale.value === 'fa' ? (c.name_fa || c.nameFa || c.name_en || c.nameEn) : (c.name_en || c.nameEn || c.name_fa || c.nameFa) })
const accent = computed(() => String(category.value?.accent_color || category.value?.accentColor || '#b7ef64'))
const initials = computed(() => name.value.trim().split(/\s+/).slice(0, 2).map((word) => word[0] ?? '').join('').toUpperCase() || 'R')
const plans = computed<any[]>(() => Array.isArray(props.product?.plans) ? props.product.plans : [])
const resolvedSalePriceFrom = computed<number>(() => Number(props.product?.sale_price_from ?? props.product?.salePriceFrom ?? resolvedPriceFrom.value ?? 0))
const planCount = computed(() => { const raw = props.product?.plan_count ?? props.product?.planCount ?? props.product?.plans_count; const parsed = Number(raw); return Number.isFinite(parsed) && parsed > 0 ? parsed : plans.value.length })
const resolvedPriceFrom = computed<number | null>(() => {
  if (props.priceFrom != null) return props.priceFrom
  const explicit = props.product?.min_price ?? props.product?.minPrice ?? props.product?.price_from ?? props.product?.priceFrom
  const parsedExplicit = Number(explicit)
  if (explicit != null && explicit !== '' && Number.isFinite(parsedExplicit)) return parsedExplicit
  const prices = plans.value.map((plan: any) => Number(plan?.price ?? plan?.amount ?? plan?.priceAmount ?? Number.NaN)).filter((value) => Number.isFinite(value) && value > 0)
  return prices.length ? Math.min(...prices) : null
})
function absoluteUrl(url?: string | null): string {
  if (!url) return ''
  if (/^https?:/i.test(url)) return url
  return `${apiBase}${url}`
}
watch(() => props.product?.banner_url, () => { bannerFailed.value = false })
watch(() => props.product?.icon_url, () => { iconFailed.value = false })
function go() { if (productCode.value) router.push(`/products/${encodeURIComponent(productCode.value)}`) }
function onPointerMove(event: PointerEvent) {
  if (event.pointerType === 'touch' || !cardRef.value) return
  const rect = cardRef.value.getBoundingClientRect()
  const x = (event.clientX - rect.left) / rect.width
  const y = (event.clientY - rect.top) / rect.height
  cardRef.value.style.setProperty('--pointer-x', `${x * 100}%`)
  cardRef.value.style.setProperty('--pointer-y', `${y * 100}%`)
  cardRef.value.style.setProperty('--tilt-x', `${(0.5 - y) * 5}deg`)
  cardRef.value.style.setProperty('--tilt-y', `${(x - 0.5) * 7}deg`)
}
function resetPointer() { if (!cardRef.value) return; cardRef.value.style.setProperty('--tilt-x', '0deg'); cardRef.value.style.setProperty('--tilt-y', '0deg'); cardRef.value.style.setProperty('--pointer-x', '50%'); cardRef.value.style.setProperty('--pointer-y', '50%') }
</script>
<style scoped>
.armory-card{--product-accent:#c8f169;
  width:100%;position:relative;display:flex;flex-direction:column;min-width:0;height:100%;overflow:hidden;border-radius:20px;cursor:pointer;
  transform:perspective(1100px) rotateX(var(--tilt-x,0deg)) rotateY(var(--tilt-y,0deg));
  transition:transform .28s cubic-bezier(.2,.8,.2,1),border-color .28s,box-shadow .28s}
.armory-card:before{content:"";position:absolute;inset:0;z-index:2;pointer-events:none;opacity:0;background:radial-gradient(360px circle at var(--pointer-x,50%) var(--pointer-y,50%),color-mix(in srgb,var(--product-accent) 14%,transparent),transparent 65%);transition:opacity .25s}
.armory-card:hover{border-color:color-mix(in srgb,var(--product-accent) 50%,#fff2)}
.armory-card:hover:before{opacity:1}
.armory-card-visual{position:relative;isolation:isolate;aspect-ratio:16/10;overflow:hidden;border-radius:19px 19px 0 0;background:radial-gradient(ellipse at 72% 22%,color-mix(in srgb,var(--product-accent) 24%,#182334),transparent 55%),linear-gradient(135deg,#1d2a3a,#0a1019)}
.armory-card-cover{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transition:transform .75s cubic-bezier(.2,.75,.2,1),filter .5s}
.armory-card:hover .armory-card-cover{transform:scale(1.075);filter:saturate(1.12)}
.armory-card-cover-fallback{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:13px;color:color-mix(in srgb,var(--product-accent) 70%,#fff);background:radial-gradient(circle at 50% 42%,color-mix(in srgb,var(--product-accent) 18%,transparent),transparent 44%),repeating-linear-gradient(135deg,#ffffff06 0 1px,transparent 1px 13px),linear-gradient(135deg,#172435,#090f18)}
.armory-card-cover-fallback span{font-size:8px;letter-spacing:.22em;color:#aab9c9;font-weight:800}
.armory-card-vignette{position:absolute;inset:0;background:linear-gradient(180deg,#05091055 0%,transparent 35%,#060b13d9 100%)}
.armory-card-top{position:absolute;top:13px;left:13px;right:13px;display:flex;justify-content:flex-end;align-items:center;gap:8px}
.armory-category,.armory-sale,.armory-owned{display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:7px;border:1px solid #ffffff25;border-radius:12px;background:#080d16b8;backdrop-filter:blur(12px);color:#e7edf5;font-size:9px;font-weight:800}
.armory-category img{width:18px;height:18px;object-fit:contain;display:block}
.armory-sale{color:#ffe0a5;border-color:#f5c36a55;padding-inline:10px}.armory-owned{color:#c8f169;border-color:#c8f16955;padding-inline:10px}
.armory-card-identity{position:absolute;right:17px;bottom:17px;left:17px;display:flex;align-items:center;gap:11px}
.armory-product-mark{width:48px;height:48px;display:grid;place-items:center;overflow:hidden;border:1px solid #ffffff35;border-radius:14px;background:#0a111dcc;box-shadow:0 8px 25px #0006;color:var(--product-accent);font-size:15px;font-weight:900}
.armory-product-mark img{width:100%;height:100%;object-fit:contain;padding:5px}
.armory-product-code{display:grid;gap:3px;color:#dce5ef;font-size:9px;font-weight:800;letter-spacing:.13em;direction:ltr;text-align:start}
.armory-product-code small{font-size:9px;color:#f3f6fa}.armory-product-code span{color:#9daec1}
.armory-card-body{display:flex;flex:1;flex-direction:column;padding:17px 18px 15px}
.armory-card-title-row{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}
.armory-card-title-row h3{margin:0;color:#f4f7fb;font-size:17px;font-weight:900;line-height:1.5}
.armory-card-arrow{display:grid;place-items:center;flex:none;width:34px;height:34px;border:1px solid #ffffff18;border-radius:11px;color:#cbd5e1;transition:transform .25s,background .25s,color .25s}
.armory-card:hover .armory-card-arrow{transform:translate(-2px,-2px);background:var(--product-accent);color:#10150c}
.armory-card-description{display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;overflow:hidden;margin:8px 0 12px;color:#9ba9ba;font-size:10px;line-height:1.9}
.armory-card-meta{display:flex;flex-wrap:wrap;gap:8px 13px;padding:0 0 14px;border-bottom:1px solid #ffffff12;color:#9eacbd;font-size:9px;font-weight:700}
.armory-card-meta span{display:inline-flex;align-items:center;gap:5px}.armory-card-meta svg{color:var(--product-accent)}
.armory-card-footer{display:flex;align-items:center;justify-content:space-between;gap:10px;padding-top:13px;margin-top:auto}
.armory-card-price{display:grid;gap:2px;min-width:0}.armory-card-price small{font-size:9px;color:#8998aa}.armory-card-price b{color:#f4f7fb;font-size:13px;font-weight:900}.armory-card-price del{display:block;color:#788596;font-size:9px;font-weight:500}
.armory-card-cta{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:38px;padding:0 13px;border:1px solid color-mix(in srgb,var(--product-accent) 55%,transparent);border-radius:11px;background:color-mix(in srgb,var(--product-accent) 12%,#0d141d);color:#eaf4d9;font:inherit;font-size:9px;font-weight:900;white-space:nowrap;transition:background .2s,color .2s,transform .2s}
.armory-card-cta:hover{background:var(--product-accent);color:#11170c;transform:translateY(-1px)}
.armory-card.is-compact .armory-card-visual{aspect-ratio:16/8.5}.armory-card.is-compact .armory-card-body{padding:13px}.armory-card.is-compact .armory-card-title-row h3{font-size:14px}
@media(max-width:640px){.armory-card{border-radius:16px}.armory-card-body{padding:14px}.armory-card-title-row h3{font-size:15px}.armory-card-cta{padding:0 10px}}
@media(prefers-reduced-motion:reduce){.armory-card,.armory-card-cover,.armory-card-arrow,.armory-card-cta{transition:none!important}}
</style>
