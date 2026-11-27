<template>
  <!--
    Media lightbox: fullscreen image/video viewer with zoom & pan.
    - wheel / pinch to zoom, drag to pan, double-tap to toggle zoom
    - rotate, keyboard (Esc, +/-, arrows), reset button
    - used everywhere an image/video should open "big"
  -->
  <Teleport to="body">
    <div v-if="open" class="rl-lightbox" :style="{ zIndex: lightboxZ }" role="dialog" aria-modal="true" @mousedown.self="close">
      <div class="rl-lightbox-bar">
        <div v-if="!isVideo" class="rl-lightbox-tools">
          <button type="button" :aria-label="t('کوچک‌نمایی')" :disabled="scale <= minScale" @click="zoomBy(-0.25)"><ZoomOut :size="16" /></button>
          <span class="rl-lightbox-zoom-value">{{ Math.round(scale * 100) }}%</span>
          <button type="button" :aria-label="t('بزرگ‌نمایی')" :disabled="scale >= maxScale" @click="zoomBy(0.25)"><ZoomIn :size="16" /></button>
          <button type="button" :aria-label="t('چرخش')" @click="rotate += 90"><RotateCw :size="16" /></button>
          <button type="button" :aria-label="t('بازنشانی')" @click="reset"><Maximize2 :size="16" /></button>
        </div>
        <button type="button" class="rl-lightbox-close" :aria-label="t('بستن')" @click="close"><X :size="18" /></button>
      </div>

      <div
        ref="stage"
        class="rl-lightbox-stage"
        tabindex="-1"
        @wheel.prevent="!isVideo && onWheel($event)"
        @pointerdown="!isVideo && onPointerDown($event)"
        @pointermove="!isVideo && onPointerMove($event)"
        @pointerup="!isVideo && onPointerUp()"
        @pointercancel="!isVideo && onPointerUp()"
        @dblclick="!isVideo && toggleZoom()"
        @touchstart.passive="!isVideo && onTouchStart($event)"
        @touchmove.prevent="!isVideo && onTouchMove($event)"
        @touchend="!isVideo && onTouchEnd()"
      >
        <img
          v-if="!isVideo"
          :src="resolvedSrc"
          :alt="t('تصویر')"
          class="rl-lightbox-media"
          :style="mediaStyle"
          draggable="false"
        >
        <RaylerVideoPlayer
          v-else
          class="rl-lightbox-video-player"
          :src="resolvedSrc"
          :title="t('ویدیو')"
        />
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { Maximize2, RotateCw, X, ZoomIn, ZoomOut } from 'lucide-vue-next'
import { apiBase } from '../../api/client'
import RaylerVideoPlayer from '../media/RaylerVideoPlayer.vue'
import { t } from '../../i18n'

const props = defineProps<{ open: boolean; src?: string | null; url?: string | null; video?: boolean; kind?: string }>()
const emit = defineEmits<{ (e: 'close'): void }>()

const lightboxZ = 350 // var(--z-lightbox) from rayler-ui-v2

const stage = ref<HTMLElement | null>(null)
const scale = ref(1)
const minScale = 1
const maxScale = 6
const rotate = ref(0)
const tx = ref(0)
const ty = ref(0)
let dragging = false
let lastX = 0
let lastY = 0
let pinchStart = 0
let pinchScale = 1

const source = computed(() => String(props.src ?? props.url ?? '').trim())

const isVideo = computed(() => {
  if (props.video || String(props.kind || '').toLowerCase() === 'video') return true
  const clean = source.value.split(/[?#]/, 1)[0].toLowerCase()
  return /\.(mp4|webm|mov|m4v|mkv|m3u8|mpd)$/.test(clean)
})

const resolvedSrc = computed(() => {
  const raw = source.value
  if (raw.startsWith('/media/') || raw.startsWith('/media-assets/')) return `${apiBase}${raw}`
  return raw
})

const mediaStyle = computed(() => ({
  transform: `translate3d(${tx.value}px, ${ty.value}px, 0) rotate(${rotate.value}deg) scale(${scale.value})`,
  cursor: scale.value > 1 ? (dragging ? 'grabbing' : 'grab') : 'zoom-in',
}))

function reset() {
  scale.value = 1
  rotate.value = 0
  tx.value = 0
  ty.value = 0
}

function zoomBy(delta: number) {
  scale.value = Math.min(maxScale, Math.max(minScale, scale.value + delta))
  if (scale.value === 1) { tx.value = 0; ty.value = 0 }
}

function toggleZoom() {
  if (scale.value > 1) reset()
  else scale.value = 2.5
}

function onWheel(event: WheelEvent) {
  zoomBy(event.deltaY < 0 ? 0.2 : -0.2)
}

function onPointerDown(event: PointerEvent) {
  if (scale.value <= 1) return
  dragging = true
  lastX = event.clientX
  lastY = event.clientY
  ;(event.target as HTMLElement).setPointerCapture?.(event.pointerId)
}

function onPointerMove(event: PointerEvent) {
  if (!dragging) return
  tx.value += event.clientX - lastX
  ty.value += event.clientY - lastY
  lastX = event.clientX
  lastY = event.clientY
}

function onPointerUp() {
  dragging = false
}

function onTouchStart(event: TouchEvent) {
  if (event.touches.length === 2) {
    pinchStart = distance(event.touches)
    pinchScale = scale.value
  }
}

function onTouchMove(event: TouchEvent) {
  if (event.touches.length === 2 && pinchStart > 0) {
    const ratio = distance(event.touches) / pinchStart
    scale.value = Math.min(maxScale, Math.max(minScale, pinchScale * ratio))
    if (scale.value === 1) { tx.value = 0; ty.value = 0 }
  }
}

function onTouchEnd() {
  pinchStart = 0
}

function distance(touches: TouchList): number {
  const [a, b] = [touches[0], touches[1]]
  return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
}

function onKey(event: KeyboardEvent) {
  if (!props.open) return
  if (event.key === 'Escape') close()
  else if (event.key === '+' || event.key === '=') zoomBy(0.25)
  else if (event.key === '-') zoomBy(-0.25)
  else if (event.key === '0') reset()
  else if (scale.value > 1) {
    if (event.key === 'ArrowLeft') tx.value -= 40
    else if (event.key === 'ArrowRight') tx.value += 40
    else if (event.key === 'ArrowUp') ty.value -= 40
    else if (event.key === 'ArrowDown') ty.value += 40
  }
}

function close() {
  reset()
  emit('close')
}

watch(() => props.open, (value) => {
  document.documentElement.classList.toggle('rl-lightbox-open', value)
})

onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  document.documentElement.classList.remove('rl-lightbox-open')
})
</script>

<style scoped>
.rl-lightbox{position:fixed;inset:0;display:flex;flex-direction:column;background:rgba(3,5,8,.93);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);animation:rlb-in .18s ease}
@keyframes rlb-in{from{opacity:0}to{opacity:1}}
.rl-lightbox-bar{display:flex;align-items:center;justify-content:space-between;padding:14px 18px}
.rl-lightbox-tools{display:flex;align-items:center;gap:6px;padding:5px;border-radius:12px;background:rgba(13,19,27,.85);border:1px solid rgba(255,255,255,.08)}
.rl-lightbox-tools button{display:grid;place-items:center;width:34px;height:34px;border:0;border-radius:9px;background:transparent;color:#cfd9e4;cursor:pointer;transition:background .15s,color .15s}
.rl-lightbox-tools button:hover:not(:disabled){background:rgba(200,241,105,.12);color:#c8f169}
.rl-lightbox-tools button:disabled{opacity:.35;cursor:not-allowed}
.rl-lightbox-zoom-value{min-width:52px;text-align:center;font-size:11px;font-weight:700;color:#93a3b4;font-variant-numeric:tabular-nums}
.rl-lightbox-close{display:grid;place-items:center;width:38px;height:38px;border:0;border-radius:11px;background:rgba(13,19,27,.85);border:1px solid rgba(255,255,255,.08);color:#e8eef7;cursor:pointer}
.rl-lightbox-close:hover{border-color:rgba(237,146,157,.5);color:#ed929d}
.rl-lightbox-stage{flex:1;display:grid;place-items:center;overflow:hidden;touch-action:none;outline:none;padding:10px 18px 26px}
.rl-lightbox-media{max-width:min(94vw,1500px);max-height:82vh;object-fit:contain;border-radius:12px;box-shadow:0 30px 90px rgba(0,0,0,.6);transition:transform .12s ease-out;user-select:none;-webkit-user-drag:none}
.rl-lightbox-media:active{transition:none}
.rl-lightbox-video-player{width:min(94vw,calc(88vh * 1.7778),1200px);margin:0 auto}
</style>

<style>
html.rl-lightbox-open{overflow:hidden}
</style>
