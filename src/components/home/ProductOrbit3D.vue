<template>
  <!--
    ProductOrbit3D - the signature homepage showpiece.
    Products ride a CSS 3D cylinder: auto-rotating, draggable with mouse or
    touch, pausable, reduced-motion safe, and mobile-aware (smaller radius).
    Pure CSS transforms - no WebGL, stays smooth on low-end phones.
  -->
  <div
    class="orbit3d"
    :class="{ dragging }"
    role="region"
    :aria-label="t('کاروسل سه‌بعدی محصولات')"
    @pointerdown="down"
    @pointermove="move"
    @pointerup="up"
    @pointercancel="up"
    @pointerleave="up"
  >
    <span class="orbit-halo" aria-hidden="true"/>
    <span class="orbit-floor" aria-hidden="true"/>
    <div class="orbit-stage">
      <div class="orbit-ring" :style="ringStyle">
        <a
          v-for="(item, i) in items"
          :key="codeOf(item) || i"
          :href="`/products/${encodeURIComponent(codeOf(item))}`"
          class="orbit-card"
          :style="{ transform: `rotateY(${i * angle}deg) translateZ(${radius}px)` }"
          :aria-hidden="frontIndex !== i ? 'true' : undefined"
          :tabindex="frontIndex === i ? 0 : -1"
          @click="onCardClick($event, i)"
        >
          <span class="orbit-card-inner">
            <span class="orbit-glow"/>
            <img v-if="iconOf(item)" :src="absUrl(iconOf(item))" :alt="nameOf(item)" loading="lazy" draggable="false"/>
            <span v-else class="orbit-fallback"><PackageOpen :size="26"/></span>
            <b class="orbit-name">{{ nameOf(item) }}</b>
            <small class="orbit-meta" dir="ltr">{{ codeOf(item).toUpperCase() }}</small>
          </span>
        </a>
      </div>
    </div>
    <div class="orbit-hud">
      <button type="button" class="orbit-nav" :aria-label="t('چرخش به راست')" @click="spinBy(-step)"><ChevronRight :size="15"/></button>
      <span class="orbit-progress"><i :style="{ width: `${progress}%` }"/></span>
      <button type="button" class="orbit-nav" :aria-label="t('چرخش به چپ')" @click="spinBy(step)"><ChevronLeft :size="15"/></button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ChevronLeft, ChevronRight, PackageOpen } from 'lucide-vue-next'
import { apiBase } from '../../api/client'
import { locale, t } from '../../i18n'

const props = withDefaults(defineProps<{ items?: any[]; speed?: number }>(), { items: () => [], speed: 0.12 })
const router = useRouter()

const count = computed(() => Math.max(1, props.items.length))
const angle = computed(() => 360 / count.value)
// Radius adapts to the viewport: smaller cylinders on phones.
const radius = computed(() => {
  if (typeof window === 'undefined') return 340
  const vw = window.innerWidth
  if (vw < 480) return Math.max(150, count.value * 30)
  if (vw < 900) return Math.min(280, count.value * 42)
  return Math.min(360, count.value * 52)
})
const step = computed(() => (count.value > 0 ? 360 / count.value : 45))

const current = ref(0)
const dragging = ref(false)
let dragStartX = 0
let dragStartAngle = 0
let raf = 0
let lastTs = 0

const ringStyle = computed(() => ({ transform: `rotateY(${current.value}deg)` }))

const frontIndex = computed(() => {
  const normalized = ((-current.value % 360) + 360) % 360
  return Math.round(normalized / angle.value) % count.value
})

const progress = computed(() => (((frontIndex.value + 1) / count.value) * 100))

function codeOf(product: any) {
  return String(product?.code || product?.id || product?.database_id || product?.product_id || '')
}
function nameOf(product: any) {
  return String(product?.display_name || product?.displayName || codeOf(product) || '')
}
function iconOf(product: any) {
  return product?.icon_url || product?.iconUrl || product?.image_url || product?.imageUrl || ''
}
function absUrl(url?: string | null): string {
  if (!url) return ''
  return /^https?:/i.test(url) ? url : `${apiBase}${url}`
}

function onCardClick(event: Event, index: number) {
  if (dragging.value || frontIndex.value !== index) {
    event.preventDefault()
    event.stopPropagation()
    if (!dragging.value) spinTo(index)
    return
  }
  // Front card: navigate through the router.
  event.preventDefault()
  const code = codeOf(props.items[index])
  if (code) router.push(`/products/${encodeURIComponent(code)}`)
}

function spinTo(index: number) {
  const normalized = ((-current.value % 360) + 360) % 360
  const target = index * angle.value
  let delta = target - normalized
  if (delta > 180) delta -= 360
  if (delta < -180) delta += 360
  current.value -= delta
}

function spinBy(delta: number) {
  current.value -= delta
}

function down(event: PointerEvent) {
  dragging.value = true
  dragStartX = event.clientX
  dragStartAngle = current.value
  ;(event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId)
}
function move(event: PointerEvent) {
  if (!dragging.value) return
  const dx = event.clientX - dragStartX
  current.value = dragStartAngle + dx * 0.35
}
function up() {
  if (!dragging.value) return
  dragging.value = false
  snap()
}

/** Snap to the closest card face after dragging. */
function snap() {
  const snapStep = step.value
  current.value = Math.round(current.value / snapStep) * snapStep
}

function tick(ts: number) {
  const dt = lastTs ? ts - lastTs : 16
  lastTs = ts
  if (!dragging.value && !document.hidden) current.value += props.speed * (dt / 16.7)
  raf = window.requestAnimationFrame(tick)
}

onMounted(() => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  lastTs = 0
  raf = window.requestAnimationFrame(tick)
})
onBeforeUnmount(() => window.cancelAnimationFrame(raf))
</script>

<style scoped>
.orbit3d{position:relative;width:100%;max-width:720px;margin:6px auto 0;height:380px;user-select:none;touch-action:pan-y;cursor:grab}
.orbit3d.dragging{cursor:grabbing}
.orbit-halo{position:absolute;top:50%;left:50%;width:min(560px,86vw);height:min(560px,86vw);transform:translate(-50%,-50%);border-radius:50%;background:radial-gradient(circle,rgba(200,241,105,.08),transparent 62%);pointer-events:none}
.orbit-floor{position:absolute;bottom:9%;left:50%;width:min(480px,82vw);height:26px;transform:translateX(-50%);border-radius:50%;background:radial-gradient(ellipse,rgba(0,0,0,.5),transparent 70%);pointer-events:none}
.orbit-stage{position:absolute;inset:0;perspective:1200px;perspective-origin:50% 42%}
.orbit-ring{position:absolute;top:50%;left:50%;width:0;height:0;transform-style:preserve-3d;will-change:transform}
.orbit-card{position:absolute;top:0;left:0;width:196px;height:250px;margin:-125px 0 0 -98px;transform-style:preserve-3d;backface-visibility:hidden;text-decoration:none;border-radius:18px}
.orbit-card-inner{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:11px;padding:16px;border-radius:18px;border:1px solid rgba(177,199,220,.2);background:linear-gradient(150deg,rgba(23,30,44,.94),rgba(11,16,25,.96));box-shadow:0 22px 44px rgba(0,0,0,.4);overflow:hidden;transition:border-color .2s,box-shadow .2s}
.orbit-card:hover .orbit-card-inner{border-color:rgba(200,241,105,.45);box-shadow:0 26px 52px rgba(0,0,0,.5),0 0 0 1px rgba(200,241,105,.2)}
.orbit-glow{position:absolute;inset-inline-start:-30px;top:-30px;width:130px;height:130px;border-radius:50%;background:radial-gradient(circle,rgba(200,241,105,.14),transparent 68%)}
.orbit-card img{position:relative;width:92px;height:92px;object-fit:contain;filter:drop-shadow(0 10px 18px rgba(0,0,0,.45));pointer-events:none}
.orbit-fallback{position:relative;display:grid;place-items:center;width:92px;height:92px;border-radius:18px;border:1px dashed rgba(190,205,225,.24);color:rgba(200,241,105,.55)}
.orbit-name{position:relative;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#eef3ea;font-size:12px;font-weight:900}
.orbit-meta{position:relative;color:#7d8ea1;font-size:8.5px;font-weight:800;letter-spacing:.14em}
.orbit-hud{position:absolute;bottom:2px;left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:12px;z-index:3}
.orbit-nav{display:grid;place-items:center;width:34px;height:34px;border-radius:50%;border:1px solid rgba(177,199,220,.24);background:rgba(13,19,29,.85);color:#aebccb;cursor:pointer;transition:color .18s,border-color .18s}
.orbit-nav:hover{color:#d8f5a4;border-color:rgba(200,241,105,.45)}
.orbit-progress{width:130px;height:3px;border-radius:99px;background:rgba(190,205,225,.14);overflow:hidden}
.orbit-progress i{display:block;height:100%;border-radius:inherit;background:linear-gradient(90deg,#a9d94a,#c8f169);transition:width .3s}

@media (max-width:900px){
  .orbit3d{height:330px}
  .orbit-card{width:168px;height:214px;margin:-107px 0 0 -84px}
  .orbit-card img,.orbit-fallback{width:78px;height:78px}
}
@media (max-width:480px){
  .orbit3d{height:280px}
  .orbit-card{width:142px;height:182px;margin:-91px 0 0 -71px;border-radius:15px}
  .orbit-name{font-size:10.5px}
  .orbit-meta{display:none}
  .orbit-progress{width:90px}
}
@media (prefers-reduced-motion:reduce){
  .orbit3d{cursor:default}
}
</style>
