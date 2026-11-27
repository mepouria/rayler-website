<template>
  <section class="rayler-product-showcase" :aria-label="t('محصولات ویژه Rayler')">
    <div class="product-showcase-atmosphere" aria-hidden="true">
      <span class="product-showcase-glow product-showcase-glow-violet" />
      <span class="product-showcase-glow product-showcase-glow-green" />
      <span class="product-showcase-grid" />
    </div>

    <header class="product-showcase-heading container">
      <div class="product-showcase-title">
        <span class="product-showcase-eyebrow"><i /> RAYLER / LATEST DROPS</span>
        <h2>{{ t('تازه‌ترین محصولات Rayler') }}</h2>
        <p>{{ t('پنج محصول جدید را مرور کن؛ برای دیدن جزئیات، کارت هر محصول را انتخاب کن.') }}</p>
      </div>
      <RouterLink to="/products" class="product-showcase-all">
        {{ t('مشاهده همه محصولات') }} <ArrowUpLeft :size="16" />
      </RouterLink>
    </header>

    <div class="product-carousel-wrap container">
      <button
        class="product-carousel-arrow product-carousel-prev"
        type="button"
        :disabled="activeIndex <= 0"
        :aria-label="t('محصول قبلی')"
        @click="goTo(activeIndex - 1)"
      ><ChevronRight :size="19" /></button>

      <div
        ref="trackRef"
        class="product-carousel-track"
        role="region"
        tabindex="0"
        :aria-label="t('کاروسل پنج محصول آخر')"
        @scroll="onTrackScroll"
        @wheel="onWheel"
        @keydown.left.prevent="goTo(activeIndex - 1)"
        @keydown.right.prevent="goTo(activeIndex + 1)"
      >
        <a
          v-for="(item, index) in displayItems"
          :key="codeOf(item) || index"
          class="rayler-product-card"
          :class="{ 'is-active': activeIndex === index }"
          :href="`/products/${encodeURIComponent(codeOf(item))}`"
          :aria-label="t('مشاهده محصول {name}', { name: nameOf(item) })"
          :aria-current="activeIndex === index ? 'true' : undefined"
          @click="openProduct($event, item)"
          @focus="goTo(index)"
          @mouseenter="activeIndex = index"
        >
          <span class="rayler-product-card-top">
            <small>{{ String(index + 1).padStart(2, '0') }} <i>/</i> 05</small>
            <span class="rayler-product-card-mark"><i /> RAYLER SELECT</span>
          </span>
          <span class="rayler-product-art">
            <img
              v-if="imageOf(item)"
              :src="absoluteUrl(imageOf(item))"
              :alt="nameOf(item)"
              loading="lazy"
              decoding="async"
              draggable="false"
            />
            <span v-else class="rayler-product-fallback"><PackageOpen :size="44" stroke-width="1.15" /></span>
            <span class="rayler-product-art-grid" />
          </span>
          <span class="rayler-product-card-bottom">
            <small class="rayler-product-code">{{ codeOf(item).toUpperCase() || 'RAYLER' }}</small>
            <b>{{ nameOf(item) }}</b>
            <span class="rayler-product-cta"><span>{{ t('مشاهده محصول') }}</span><ArrowUpLeft :size="16" /></span>
          </span>
        </a>
      </div>

      <button
        class="product-carousel-arrow product-carousel-next"
        type="button"
        :disabled="activeIndex >= displayItems.length - 1"
        :aria-label="t('محصول بعدی')"
        @click="goTo(activeIndex + 1)"
      ><ChevronLeft :size="19" /></button>
    </div>

    <footer class="product-carousel-footer container">
      <div class="product-carousel-progress" role="group" :aria-label="t('انتخاب محصول')">
        <button
          v-for="(item, index) in displayItems"
          :key="codeOf(item) || index"
          type="button"
          :class="{ active: activeIndex === index }"
          :aria-label="t('رفتن به محصول {number}', { number: index + 1 })"
          :aria-current="activeIndex === index ? 'true' : undefined"
          @click="goTo(index)"
        />
      </div>
      <span class="product-carousel-count" dir="ltr">{{ String(activeIndex + 1).padStart(2, '0') }} <i>/</i> 05</span>
      <span class="product-carousel-hint"><span class="product-carousel-wheel" /> {{ t('برای مرور، اسکرول کن') }}</span>
    </footer>
  </section>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { ArrowUpLeft, ChevronLeft, ChevronRight, PackageOpen } from 'lucide-vue-next'
import { apiBase } from '../../api/client'
import { t } from '../../i18n'

const props = withDefaults(defineProps<{ items?: any[] }>(), { items: () => [] })
const router = useRouter()
const trackRef = ref<HTMLElement | null>(null)
const activeIndex = ref(0)
const displayItems = computed(() => props.items.slice(0, 5))
let scrollFrame = 0
let reducedMotion = false

function codeOf(item: any) {
  return String(item?.code || item?.id || item?.database_id || item?.product_id || '')
}
function nameOf(item: any) {
  return String(item?.display_name || item?.displayName || item?.name || codeOf(item) || t('محصول نرم‌افزاری'))
}
function imageOf(item: any) {
  return String(item?.banner_url || item?.bannerUrl || item?.image_url || item?.imageUrl || item?.icon_url || item?.iconUrl || '')
}
function absoluteUrl(url: string) {
  if (!url) return ''
  return /^https?:/i.test(url) ? url : `${apiBase}${url}`
}
function updateActiveFromScroll() {
  const track = trackRef.value
  if (!track) return
  const trackCenter = track.getBoundingClientRect().left + track.clientWidth / 2
  const cards = track.querySelectorAll<HTMLElement>('.rayler-product-card')
  let nearestIndex = 0
  let nearestDistance = Number.POSITIVE_INFINITY
  cards.forEach((card, index) => {
    const rect = card.getBoundingClientRect()
    const distance = Math.abs(rect.left + rect.width / 2 - trackCenter)
    if (distance < nearestDistance) {
      nearestDistance = distance
      nearestIndex = index
    }
  })
  activeIndex.value = nearestIndex
}
function onTrackScroll() {
  if (scrollFrame) return
  scrollFrame = window.requestAnimationFrame(() => {
    scrollFrame = 0
    updateActiveFromScroll()
  })
}
function goTo(index: number) {
  const track = trackRef.value
  if (!track) return
  const targetIndex = Math.max(0, Math.min(displayItems.value.length - 1, index))
  const card = track.querySelectorAll<HTMLElement>('.rayler-product-card')[targetIndex]
  if (!card) return
  const trackRect = track.getBoundingClientRect()
  const cardRect = card.getBoundingClientRect()
  const nextLeft = track.scrollLeft + cardRect.left + cardRect.width / 2 - (trackRect.left + track.clientWidth / 2)
  activeIndex.value = targetIndex
  track.scrollTo({ left: nextLeft, behavior: reducedMotion ? 'auto' : 'smooth' })
}
function onWheel(event: WheelEvent) {
  const track = trackRef.value
  if (!track || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return
  const maxScroll = track.scrollWidth - track.clientWidth
  const movingForward = event.deltaY > 0
  const canMove = movingForward ? track.scrollLeft < maxScroll - 2 : track.scrollLeft > 2
  if (!canMove) return
  event.preventDefault()
  track.scrollLeft += event.deltaY
}
function openProduct(event: MouseEvent, item: any) {
  event.preventDefault()
  const code = codeOf(item)
  if (code) router.push(`/products/${encodeURIComponent(code)}`)
}

onMounted(async () => {
  reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  await nextTick()
  goTo(0)
  updateActiveFromScroll()
})
watch(() => props.items, async () => {
  await nextTick()
  activeIndex.value = 0
  goTo(0)
})
onBeforeUnmount(() => {
  if (scrollFrame) window.cancelAnimationFrame(scrollFrame)
})
</script>

<style scoped>
.rayler-product-showcase{position:relative;isolation:isolate;overflow:hidden;padding:clamp(66px,8vw,112px) 0 clamp(48px,6vw,76px);background:linear-gradient(180deg,#070812 0%,#0b0b19 48%,#070810 100%);}
.product-showcase-atmosphere{position:absolute;inset:0;z-index:-1;pointer-events:none;overflow:hidden;background-image:linear-gradient(rgba(174,164,219,.035) 1px,transparent 1px),linear-gradient(90deg,rgba(174,164,219,.035) 1px,transparent 1px);background-size:64px 64px;mask-image:linear-gradient(180deg,transparent 0%,#000 18%,#000 82%,transparent 100%)}
.product-showcase-glow{position:absolute;width:min(46vw,560px);aspect-ratio:1;border-radius:50%;}
.product-showcase-glow-violet{left:9%;top:4%;background:radial-gradient(circle,rgba(119,88,204,.16),transparent 68%)}
.product-showcase-glow-green{right:4%;bottom:0;background:radial-gradient(circle,rgba(118,214,189,.075),transparent 68%)}
.product-showcase-grid{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 48%,transparent 18%,rgba(3,4,11,.45) 100%)}
.product-showcase-heading{display:flex;align-items:flex-end;justify-content:space-between;gap:18px;margin-bottom:clamp(24px,3vw,38px)}
.product-showcase-title{display:grid;gap:8px}
.product-showcase-eyebrow{display:inline-flex;align-items:center;gap:8px;color:#b4a2f0;font:900 9px/1.2 Inter,Arial,sans-serif;letter-spacing:.2em;direction:ltr}
.product-showcase-eyebrow i{width:19px;height:2px;background:linear-gradient(90deg,#b69eff,#83d9ce);border-radius:4px}
.product-showcase-title h2{margin:0;color:#f3f0ff;font-size:clamp(24px,3.1vw,39px);font-weight:950;letter-spacing:-.045em;line-height:1.4}
.product-showcase-title p{margin:0;color:#9295ae;font-size:clamp(10px,.95vw,12px);line-height:1.9}
.product-showcase-all{display:inline-flex;align-items:center;justify-content:center;gap:9px;min-height:42px;padding:0 15px;border:1px solid rgba(179,160,239,.24);border-radius:11px;background:rgba(19,18,37,.58);color:#d7d0f1;font-size:10px;font-weight:850;white-space:nowrap;transition:transform .22s ease,border-color .22s ease,background .22s ease}
.product-showcase-all:hover{transform:translateY(-2px) skewX(-1deg);border-color:rgba(118,214,189,.44);background:rgba(30,27,55,.78)}
.product-carousel-wrap{position:relative;display:grid;grid-template-columns:42px minmax(0,1fr) 42px;align-items:center;gap:clamp(8px,1.4vw,18px)}
.product-carousel-track{display:flex;align-items:stretch;gap:clamp(14px,2.2vw,28px);width:100%;padding:22px max(12px,calc((100% - clamp(260px,29vw,340px))/2)) 30px;overflow-x:auto;overflow-y:hidden;direction:ltr;scroll-snap-type:x mandatory;scroll-behavior:smooth;overscroll-behavior-inline:contain;scrollbar-width:none;-webkit-overflow-scrolling:touch;outline:none}
.product-carousel-track::-webkit-scrollbar{display:none}
.product-carousel-track:focus-visible{outline:1px solid rgba(167,146,235,.48);outline-offset:3px;border-radius:18px}
.rayler-product-card{position:relative;isolation:isolate;direction:rtl;display:flex;flex:0 0 clamp(260px,29vw,340px);height:clamp(350px,38vw,430px);flex-direction:column;gap:0;padding:13px;border:1px solid rgba(180,171,226,.2);border-radius:23px;overflow:hidden;color:inherit;text-decoration:none;background:linear-gradient(150deg,rgba(27,28,51,.96),rgba(9,11,23,.98) 75%);box-shadow:0 18px 48px rgba(0,0,0,.32),inset 0 1px rgba(255,255,255,.07);scroll-snap-align:center;transform:translateY(0) skewY(.35deg);transition:transform .28s ease,border-color .28s ease,box-shadow .28s ease,opacity .28s ease;opacity:.78;}
.rayler-product-card::before{content:"";position:absolute;z-index:-1;inset:0;pointer-events:none;background:radial-gradient(ellipse at 50% 0%,rgba(132,103,212,.16),transparent 48%),linear-gradient(145deg,rgba(255,255,255,.035),transparent 42%);opacity:.9}
.rayler-product-card.is-active{opacity:1;border-color:rgba(173,151,249,.52);box-shadow:0 24px 60px rgba(0,0,0,.43),0 0 32px rgba(124,99,202,.14),inset 0 1px rgba(255,255,255,.1);transform:translateY(-4px) skewY(0deg)}
.rayler-product-card:hover{opacity:1;border-color:rgba(177,157,255,.62);box-shadow:0 24px 60px rgba(0,0,0,.45),0 0 24px rgba(119,90,197,.17);transform:translateY(-6px) skewY(-.5deg)}
.rayler-product-card:focus-visible{outline:2px solid #a998ed;outline-offset:4px}
.rayler-product-card-top{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:1px 4px 11px;color:#8f92ae;font:850 8px/1.3 Inter,Arial,sans-serif;letter-spacing:.13em;direction:ltr}
.rayler-product-card-top small{font:inherit}.rayler-product-card-top small i{padding-inline:3px;color:#66647f;font-style:normal}
.rayler-product-card-mark{display:inline-flex;align-items:center;gap:6px;color:#aaa0d9;font-size:7px;white-space:nowrap}
.rayler-product-card-mark i{width:5px;height:5px;border-radius:50%;background:#82d7bd;box-shadow:0 0 8px rgba(118,214,189,.5)}
.rayler-product-art{position:relative;display:grid;place-items:center;flex:1;min-height:0;overflow:hidden;border:1px solid rgba(174,165,225,.1);border-radius:14px;background:radial-gradient(ellipse at 50% 42%,rgba(108,82,173,.25),transparent 68%),linear-gradient(145deg,rgba(28,31,55,.84),rgba(7,10,21,.96))}
.rayler-product-art img{position:relative;z-index:1;display:block;max-width:86%;max-height:82%;width:auto;height:auto;object-fit:contain;filter:drop-shadow(0 10px 18px rgba(0,0,0,.44));user-select:none}
.rayler-product-art-grid{position:absolute;inset:0;pointer-events:none;opacity:.26;background-image:linear-gradient(rgba(169,158,224,.07) 1px,transparent 1px),linear-gradient(90deg,rgba(169,158,224,.07) 1px,transparent 1px);background-size:27px 27px;mask-image:radial-gradient(ellipse,#000,transparent 78%)}
.rayler-product-fallback{display:grid;place-items:center;width:84px;height:84px;border:1px solid rgba(173,151,239,.28);border-radius:22px;color:#b5a6ee;background:rgba(127,98,199,.08)}
.rayler-product-card-bottom{display:grid;gap:7px;padding:12px 5px 2px}
.rayler-product-code{color:#a99cda;font:850 8px/1.2 Inter,Arial,sans-serif;letter-spacing:.16em;direction:ltr}
.rayler-product-card-bottom b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#f3f0ff;font-size:clamp(13px,1.15vw,16px);font-weight:950}
.rayler-product-cta{display:flex;align-items:center;justify-content:space-between;gap:9px;padding-top:9px;border-top:1px solid rgba(183,181,224,.12);color:#c4bbdf;font-size:9px;font-weight:850}
.rayler-product-cta svg{color:#8a83c5}
.product-carousel-arrow{display:grid;place-items:center;width:40px;height:40px;border:1px solid rgba(176,167,220,.22);border-radius:50%;background:rgba(16,16,33,.82);color:#c9c2e6;cursor:pointer;transition:transform .2s ease,border-color .2s ease,color .2s ease}
.product-carousel-arrow:hover:not(:disabled){transform:scale(1.06);border-color:rgba(174,153,250,.58);color:white}
.product-carousel-arrow:disabled{opacity:.28;cursor:default}
.product-carousel-footer{display:flex;align-items:center;justify-content:center;gap:18px;margin-top:4px;min-height:28px}
.product-carousel-progress{display:flex;align-items:center;gap:7px}
.product-carousel-progress button{width:6px;height:6px;padding:0;border:0;border-radius:20px;background:#56536f;cursor:pointer;transition:width .2s ease,background .2s ease}
.product-carousel-progress button.active{width:24px;background:linear-gradient(90deg,#a98df1,#7ad6c6)}
.product-carousel-count{color:#a8a0cf;font:850 8px/1 Inter,Arial,sans-serif;letter-spacing:.12em}
.product-carousel-count i{color:#66627f;font-style:normal;padding-inline:3px}
.product-carousel-hint{display:inline-flex;align-items:center;gap:7px;color:#7f829c;font:800 8px/1.3 Inter,Arial,sans-serif}
.product-carousel-wheel{position:relative;width:12px;height:17px;border:1px solid rgba(159,151,194,.65);border-radius:8px}
.product-carousel-wheel::after{content:"";position:absolute;left:50%;top:3px;width:2px;height:4px;border-radius:2px;background:#ab96f2;transform:translateX(-50%)}
@media(max-width:760px){
  .rayler-product-showcase{padding:54px 0 44px}
  .product-showcase-heading{align-items:flex-start;flex-direction:column;gap:14px;margin-bottom:18px}
  .product-showcase-title h2{font-size:clamp(22px,6vw,30px)}
  .product-showcase-title p{max-width:95%;font-size:10px}
  .product-showcase-all{min-height:38px;font-size:9px}
  .product-carousel-wrap{grid-template-columns:30px minmax(0,1fr) 30px;gap:4px}
  .product-carousel-track{gap:12px;padding:15px max(8px,calc((100% - min(76vw,310px))/2)) 22px}
  .rayler-product-card{flex-basis:min(76vw,310px);height:clamp(350px,112vw,410px);padding:11px;border-radius:19px;opacity:.88}
  .rayler-product-card.is-active{transform:translateY(-2px)}
  .product-carousel-arrow{width:30px;height:30px}
  .product-carousel-arrow svg{width:15px;height:15px}
  .product-carousel-footer{gap:13px;margin-top:2px}
  .product-carousel-hint{font-size:7px}
}
@media(max-width:380px){
  .product-carousel-wrap{grid-template-columns:24px minmax(0,1fr) 24px}
  .product-carousel-arrow{width:25px;height:25px}
  .rayler-product-card{flex-basis:78vw;height:350px}
  .product-carousel-hint{display:none}
}
@media(prefers-reduced-motion:reduce){
  .product-carousel-track{scroll-behavior:auto}
  .rayler-product-card,.product-carousel-arrow,.product-carousel-progress button{transition:none}
}
</style>
