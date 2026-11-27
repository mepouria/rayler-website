<template>
  <section
    ref="rootEl"
    class="rayler-player"
    :class="{
      'is-playing': playing,
      'is-paused': started && !playing && !imageAd && !videoAdPlaying,
      'is-buffering': buffering,
      'is-ad-playing': videoAdPlaying,
      'is-image-ad': Boolean(imageAd),
      'has-error': error
    }"
    tabindex="0"
    role="region"
    :aria-label="title || t('پخش‌کننده ویدیو')"
    @keydown="onKeydown"
    @click.self="speedMenuOpen = false"
  >
    <video
      ref="videoEl"
      class="rayler-player__video"
      playsinline
      webkit-playsinline
      preload="metadata"
      :poster="resolvedPoster || undefined"
      @click="onVideoSurfaceClick"
    />

    <div v-if="title || videoAdPlaying" class="rayler-player__topbar">
      <div v-if="title && !videoAdPlaying" class="rayler-player__title" :title="title">{{ title }}</div>
      <span v-if="videoAdPlaying" class="rayler-player__ad-label"><span />{{ t('تبلیغ') }}</span>
      <span v-else-if="title" class="rayler-player__brand">RAYLER PLAYER</span>
    </div>

    <button
      v-if="resolvedSrc && !error && !playing && !imageAd && !videoAdPlaying"
      type="button"
      class="rayler-player__center-play"
      :aria-label="t('پخش ویدیو')"
      @click="started ? togglePlayback() : startPlayback()"
    >
      <Play :size="27" fill="currentColor" />
    </button>

    <div v-if="buffering && !error && !imageAd" class="rayler-player__buffer" aria-live="polite">
      <Loader2 :size="25" />
    </div>

    <div v-if="imageAd" class="rayler-player__image-ad" role="region" :aria-label="t('تبلیغ')">
      <a
        v-if="absUrl(imageAd.target_url)"
        class="rayler-player__ad-image-link"
        :href="absUrl(imageAd.target_url)"
        target="_blank"
        rel="noopener sponsored"
        @click="trackAdClick"
      >
        <img :src="absUrl(imageAd.image_url)" :alt="t('تبلیغ')" />
      </a>
      <img v-else class="rayler-player__ad-image-standalone" :src="absUrl(imageAd.image_url)" :alt="t('تبلیغ')" />
      <div class="rayler-player__ad-overlay">
        <span class="rayler-player__ad-pill">{{ t('تبلیغ') }}</span>
        <span class="rayler-player__ad-count">{{ adRemaining }}s</span>
      </div>
    </div>

    <div v-if="videoAdPlaying" class="rayler-player__video-ad-tools">
      <a
        v-if="videoAd && absUrl(videoAd.target_url)"
        class="rayler-player__ad-visit"
        :href="absUrl(videoAd.target_url)"
        target="_blank"
        rel="noopener sponsored"
        @click="trackAdClick"
      >
        {{ t('مشاهده تبلیغ') }} <ExternalLink :size="13" />
      </a>
      <button v-if="adSkippable" type="button" class="rayler-player__skip-ad" @click="finishVideoAd">
        {{ t('رد کردن تبلیغ') }} <SkipForward :size="14" />
      </button>
      <span v-else class="rayler-player__skip-wait">{{ t('رد کردن') }} {{ adRemaining }}s</span>
    </div>

    <div v-if="!resolvedSrc || error" class="rayler-player__message" aria-live="polite">
      <span class="rayler-player__message-icon"><VideoOff :size="22" /></span>
      <strong>{{ !resolvedSrc ? t('ویدیو در دسترس نیست') : t('پخش ویدیو ناموفق بود') }}</strong>
      <p>{{ !resolvedSrc ? t('آدرس فایل ویدیو ثبت نشده است.') : t('فایل ویدیو بارگذاری نشد. اتصال یا فرمت فایل را بررسی کنید.') }}</p>
      <button v-if="resolvedSrc && error" type="button" class="rayler-player__retry" @click="retry">
        <RotateCcw :size="14" /> {{ t('تلاش مجدد') }}
      </button>
    </div>

    <div v-if="resolvedSrc && !error && !imageAd && !videoAdPlaying" class="rayler-player__controls" @click.stop>
      <div class="rayler-player__timeline-row">
        <span class="rayler-player__time">{{ formatTime(currentTime) }}</span>
        <input
          class="rayler-player__timeline"
          type="range"
          min="0"
          :max="Math.max(duration, 0.1)"
          step="0.1"
          :value="Math.min(currentTime, duration || 0)"
          :style="{ '--progress': `${progressPercent}%` }"
          :aria-label="t('موقعیت ویدیو')"
          @input="seekFromInput"
        />
        <span class="rayler-player__time">{{ formatTime(duration) }}</span>
      </div>

      <div class="rayler-player__toolbar">
        <div class="rayler-player__toolbar-main">
          <button type="button" class="rayler-player__icon-button" :aria-label="playing ? t('توقف') : t('پخش')" @click="togglePlayback">
            <Pause v-if="playing" :size="19" fill="currentColor" />
            <Play v-else :size="19" fill="currentColor" />
          </button>

          <div class="rayler-player__volume-group">
            <button type="button" class="rayler-player__icon-button" :aria-label="muted || volume === 0 ? t('فعال‌کردن صدا') : t('قطع صدا')" @click="toggleMute">
              <VolumeX v-if="muted || volume === 0" :size="18" />
              <Volume2 v-else :size="18" />
            </button>
            <input
              class="rayler-player__volume"
              type="range"
              min="0"
              max="1"
              step="0.05"
              :value="muted ? 0 : volume"
              :aria-label="t('بلندی صدا')"
              :style="{ '--volume': `${muted ? 0 : volume * 100}%` }"
              @input="setVolumeFromInput"
            />
          </div>
        </div>

        <div class="rayler-player__toolbar-side">
          <div class="rayler-player__speed-wrap">
            <button
              type="button"
              class="rayler-player__speed-button"
              :aria-label="t('سرعت پخش')"
              :aria-expanded="speedMenuOpen"
              @click="speedMenuOpen = !speedMenuOpen"
            >
              {{ playbackRateLabel }}
              <ChevronDown :size="12" />
            </button>
            <div v-if="speedMenuOpen" class="rayler-player__speed-menu" role="menu">
              <span class="rayler-player__menu-heading">{{ t('سرعت پخش') }}</span>
              <button
                v-for="rate in playbackRates"
                :key="rate"
                type="button"
                role="menuitemradio"
                :aria-checked="playbackRate === rate"
                :class="{ selected: playbackRate === rate }"
                @click="setPlaybackRate(rate)"
              >
                <span>{{ `${rate}×` }}</span>
                <Check v-if="playbackRate === rate" :size="14" />
              </button>
            </div>
          </div>

          <button
            v-if="pipSupported"
            type="button"
            class="rayler-player__icon-button optional-control"
            :aria-label="t('تصویر در تصویر')"
            @click="togglePictureInPicture"
          >
            <PictureInPicture :size="17" />
          </button>
          <button
            type="button"
            class="rayler-player__icon-button"
            :aria-label="isFullscreen ? t('خروج از تمام صفحه') : t('تمام صفحه')"
            @click="toggleFullscreen"
          >
            <Minimize v-if="isFullscreen" :size="18" />
            <Maximize v-else :size="18" />
          </button>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  Check, ChevronDown, ExternalLink, Loader2, Maximize, Minimize, Pause,
  PictureInPicture, Play, RotateCcw, SkipForward, VideoOff, Volume2, VolumeX
} from 'lucide-vue-next'
import { apiBase } from '../../api/client'
import { t } from '../../i18n'

export interface VideoAdCreative {
  id: number
  type: 'image' | 'video'
  image_url?: string | null
  video_url?: string | null
  target_url: string
  image_duration_seconds?: number | null
  skip_after_seconds?: number | null
}

const props = defineProps<{
  src?: string | null
  poster?: string | null
  title?: string
  ad?: VideoAdCreative | null
  adContextType?: string
  adContextId?: string
}>()

const emit = defineEmits<{ (e: 'ad-view' | 'ad-click', adId: number): void }>()

const rootEl = ref<HTMLElement | null>(null)
const videoEl = ref<HTMLVideoElement | null>(null)
const playing = ref(false)
const started = ref(false)
const buffering = ref(false)
const error = ref(false)
const duration = ref(0)
const currentTime = ref(0)
const volume = ref(1)
const muted = ref(false)
const playbackRate = ref(1)
const speedMenuOpen = ref(false)
const isFullscreen = ref(false)
const pipSupported = ref(false)
const imageAd = ref<VideoAdCreative | null>(null)
const videoAd = ref<VideoAdCreative | null>(null)
const videoAdPlaying = ref(false)
const adSkippable = ref(false)
const adRemaining = ref(0)

const playbackRates = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2]
const resolvedSrc = computed(() => absUrl(props.src))
const resolvedPoster = computed(() => absUrl(props.poster))
const progressPercent = computed(() => duration.value > 0 ? Math.min(100, Math.max(0, currentTime.value / duration.value * 100)) : 0)
const playbackRateLabel = computed(() => `${playbackRate.value}×`)
let activeSource = ''
let adCountdown: number | null = null
let adFinishTimer: number | null = null
let adSkipTimer: number | null = null
let previousMuted = false
let destroyed = false

function absUrl(raw?: string | null): string {
  if (!raw) return ''
  const value = String(raw).trim()
  if (!value) return ''
  if (/^(https?:|blob:)/i.test(value)) return value
  if (value.startsWith('//')) return `${window.location.protocol}${value}`
  if (value.startsWith('/')) return `${apiBase}${value}`
  try {
    const url = new URL(value, `${apiBase || window.location.origin}/`)
    return ['http:', 'https:', 'blob:'].includes(url.protocol) ? url.href : ''
  } catch { return '' }
}

function formatTime(value: number): string {
  if (!Number.isFinite(value) || value < 0) return '0:00'
  const total = Math.floor(value)
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const seconds = total % 60
  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
    : `${minutes}:${String(seconds).padStart(2, '0')}`
}

function setVideoSource(url: string, autoplay = false) {
  const video = videoEl.value
  if (!video || destroyed) return
  error.value = false
  buffering.value = Boolean(url)
  duration.value = 0
  currentTime.value = 0
  if (!url) {
    video.pause()
    video.removeAttribute('src')
    video.load()
    activeSource = ''
    buffering.value = false
    return
  }
  if (activeSource !== url) {
    activeSource = url
    video.pause()
    video.src = url
    video.load()
  } else {
    try { video.currentTime = 0 } catch { /* metadata may not be ready */ }
  }
  if (autoplay) void attemptPlay()
}

async function attemptPlay() {
  const video = videoEl.value
  if (!video || !activeSource) return
  try {
    const result = video.play()
    if (result && typeof result.then === 'function') await result
  } catch {
    if (videoAdPlaying.value && !video.muted) {
      // A browser may block an audible ad after a source transition.
      video.muted = true
      muted.value = true
      try { await video.play() } catch { finishVideoAd() }
    }
    // For content, leave the player paused and let the user explicitly retry.
  }
}

function playContent() {
  imageAd.value = null
  videoAdPlaying.value = false
  videoAd.value = null
  adSkippable.value = false
  clearAdTimers()
  if (!resolvedSrc.value) return
  setVideoSource(resolvedSrc.value, true)
}

function startPlayback() {
  if (!resolvedSrc.value || error.value) return
  started.value = true
  speedMenuOpen.value = false
  const ad = props.ad
  if (ad?.type === 'image' && absUrl(ad.image_url)) {
    runImageAd(ad)
    return
  }
  if (ad?.type === 'video' && ad.video_url) {
    runVideoAd(ad)
    return
  }
  playContent()
}

function runImageAd(ad: VideoAdCreative) {
  clearAdTimers()
  imageAd.value = ad
  emit('ad-view', ad.id)
  const seconds = Math.max(3, Math.min(30, Number(ad.image_duration_seconds ?? 6)))
  adRemaining.value = seconds
  adCountdown = window.setInterval(() => {
    adRemaining.value = Math.max(0, adRemaining.value - 1)
  }, 1000)
  adFinishTimer = window.setTimeout(() => {
    imageAd.value = null
    clearAdTimers()
    playContent()
  }, seconds * 1000)
}

function runVideoAd(ad: VideoAdCreative) {
  const adUrl = absUrl(ad.video_url)
  if (!adUrl) { playContent(); return }
  clearAdTimers()
  videoAd.value = ad
  videoAdPlaying.value = true
  adSkippable.value = false
  previousMuted = Boolean(videoEl.value?.muted)
  adRemaining.value = Math.max(0, Math.ceil(Number(ad.skip_after_seconds ?? 5)))
  emit('ad-view', ad.id)

  const delay = Math.max(0, Math.min(30, Number(ad.skip_after_seconds ?? 5)))
  adSkippable.value = delay === 0
  if (delay > 0) {
    adCountdown = window.setInterval(() => { adRemaining.value = Math.max(0, adRemaining.value - 1) }, 1000)
    adSkipTimer = window.setTimeout(() => {
      adSkippable.value = true
      if (adCountdown !== null) window.clearInterval(adCountdown)
      adCountdown = null
    }, delay * 1000)
  }
  setVideoSource(adUrl, true)
}

function finishVideoAd() {
  if (!videoAdPlaying.value) return
  clearAdTimers()
  videoAdPlaying.value = false
  videoAd.value = null
  adSkippable.value = false
  if (videoEl.value) videoEl.value.muted = previousMuted
  muted.value = previousMuted
  playContent()
}

function trackAdClick() {
  const ad = videoAd.value || imageAd.value
  if (ad) emit('ad-click', ad.id)
}

function clearAdTimers() {
  if (adCountdown !== null) window.clearInterval(adCountdown)
  if (adFinishTimer !== null) window.clearTimeout(adFinishTimer)
  if (adSkipTimer !== null) window.clearTimeout(adSkipTimer)
  adCountdown = null
  adFinishTimer = null
  adSkipTimer = null
}

function togglePlayback() {
  const video = videoEl.value
  if (!video || !resolvedSrc.value || error.value) return
  speedMenuOpen.value = false
  if (videoAdPlaying.value) return
  if (!started.value) {
    startPlayback()
    return
  }
  if (video.paused) void attemptPlay()
  else video.pause()
}

function onVideoSurfaceClick() {
  if (imageAd.value || videoAdPlaying.value) return
  togglePlayback()
}

function seekFromInput(event: Event) {
  const input = event.target as HTMLInputElement
  const next = Number(input.value)
  if (!videoEl.value || !Number.isFinite(next)) return
  videoEl.value.currentTime = next
  currentTime.value = next
}

function setVolumeFromInput(event: Event) {
  const next = Math.min(1, Math.max(0, Number((event.target as HTMLInputElement).value)))
  if (!videoEl.value) return
  volume.value = next
  videoEl.value.volume = next
  videoEl.value.muted = next === 0
  muted.value = next === 0
}

function toggleMute() {
  const video = videoEl.value
  if (!video) return
  if (video.muted || volume.value === 0) {
    video.muted = false
    if (volume.value === 0) {
      volume.value = 0.65
      video.volume = 0.65
    }
  } else video.muted = true
  muted.value = video.muted
}

function setPlaybackRate(rate: number) {
  playbackRate.value = rate
  if (videoEl.value) videoEl.value.playbackRate = rate
  speedMenuOpen.value = false
}

async function toggleFullscreen() {
  const root = rootEl.value as (HTMLElement & { webkitRequestFullscreen?: () => Promise<void> }) | null
  const video = videoEl.value as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null
  if (!root) return
  try {
    if (document.fullscreenElement === root) {
      await document.exitFullscreen()
    } else if (root.requestFullscreen) {
      await root.requestFullscreen()
    } else if (root.webkitRequestFullscreen) {
      await root.webkitRequestFullscreen()
    } else if (video?.webkitEnterFullscreen) {
      video.webkitEnterFullscreen()
    }
  } catch { /* fullscreen can be denied by browser policy */ }
}

async function togglePictureInPicture() {
  const video = videoEl.value as (HTMLVideoElement & { requestPictureInPicture?: () => Promise<PictureInPictureWindow> }) | null
  if (!video || !video.requestPictureInPicture) return
  try {
    if (document.pictureInPictureElement === video) await document.exitPictureInPicture()
    else await video.requestPictureInPicture()
  } catch { /* unsupported state or browser policy */ }
}

function retry() {
  error.value = false
  started.value = true
  activeSource = ''
  if (videoAdPlaying.value && videoAd.value?.video_url) setVideoSource(absUrl(videoAd.value.video_url), true)
  else setVideoSource(resolvedSrc.value, true)
}

function onKeydown(event: KeyboardEvent) {
  const target = event.target as HTMLElement | null
  if (target && ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON'].includes(target.tagName)) return
  if ([' ', 'Spacebar', 'k', 'K'].includes(event.key)) {
    event.preventDefault()
    togglePlayback()
  } else if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
    event.preventDefault()
    const direction = event.key === 'ArrowRight' ? 1 : -1
    if (videoEl.value && !videoAdPlaying.value) {
      videoEl.value.currentTime = Math.max(0, Math.min(duration.value, currentTime.value + direction * 5))
    }
  } else if (event.key.toLowerCase() === 'm') {
    event.preventDefault()
    toggleMute()
  } else if (event.key.toLowerCase() === 'f') {
    event.preventDefault()
    void toggleFullscreen()
  }
}

function onLoadedMetadata() {
  if (videoEl.value) {
    duration.value = Number.isFinite(videoEl.value.duration) ? videoEl.value.duration : 0
    volume.value = videoEl.value.volume
    muted.value = videoEl.value.muted
  }
  buffering.value = false
  error.value = false
}
function onTimeUpdate() {
  const video = videoEl.value
  if (!video) return
  currentTime.value = Number.isFinite(video.currentTime) ? video.currentTime : 0
  if (videoAdPlaying.value && videoAd.value && adSkippable.value) {
    const left = Math.max(0, Math.ceil((video.duration || 0) - video.currentTime))
    adRemaining.value = left
  }
}
function onVideoError() {
  buffering.value = false
  if (videoAdPlaying.value) {
    finishVideoAd()
    return
  }
  playing.value = false
  error.value = true
}
function onFullscreenChange() {
  isFullscreen.value = document.fullscreenElement === rootEl.value
}

onMounted(() => {
  const video = videoEl.value
  if (!video) return
  pipSupported.value = 'pictureInPictureEnabled' in document && Boolean((document as Document & { pictureInPictureEnabled?: boolean }).pictureInPictureEnabled)
  video.volume = volume.value
  video.playbackRate = playbackRate.value
  video.addEventListener('loadedmetadata', onLoadedMetadata)
  video.addEventListener('durationchange', onLoadedMetadata)
  video.addEventListener('timeupdate', onTimeUpdate)
  video.addEventListener('play', () => { playing.value = true; started.value = true; buffering.value = false })
  video.addEventListener('pause', () => { playing.value = false })
  video.addEventListener('waiting', () => { buffering.value = true })
  video.addEventListener('playing', () => { buffering.value = false; error.value = false })
  video.addEventListener('canplay', () => { buffering.value = false })
  video.addEventListener('ended', () => { if (videoAdPlaying.value) finishVideoAd(); else playing.value = false })
  video.addEventListener('error', onVideoError)
  document.addEventListener('fullscreenchange', onFullscreenChange)
  if (resolvedSrc.value) setVideoSource(resolvedSrc.value, false)
})

watch(() => props.src, (value) => {
  clearAdTimers()
  imageAd.value = null
  videoAd.value = null
  videoAdPlaying.value = false
  adSkippable.value = false
  started.value = false
  playing.value = false
  currentTime.value = 0
  duration.value = 0
  setVideoSource(absUrl(value), false)
})


onBeforeUnmount(() => {
  destroyed = true
  clearAdTimers()
  document.removeEventListener('fullscreenchange', onFullscreenChange)
  const video = videoEl.value
  if (video) {
    video.pause()
    video.removeAttribute('src')
    video.load()
  }
})
</script>

<style scoped>
.rayler-player{position:relative;isolation:isolate;width:100%;aspect-ratio:16/9;min-width:0;overflow:hidden;border:1px solid rgba(185,204,225,.13);border-radius:18px;background:#05090e;color:#f2f5f8;box-shadow:0 18px 52px rgba(0,0,0,.28);outline:none;}
.rayler-player:fullscreen{width:100vw;height:100vh;aspect-ratio:auto;border:0;border-radius:0}
.rayler-player:focus-visible{border-color:rgba(200,241,105,.55);box-shadow:0 0 0 3px rgba(200,241,105,.1),0 18px 52px rgba(0,0,0,.3)}
.rayler-player__video{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:#030609;cursor:pointer}
.rayler-player__topbar{position:absolute;z-index:2;inset:0 0 auto;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 16px;background:linear-gradient(180deg,rgba(2,5,9,.8),transparent);pointer-events:none}
.rayler-player__title{min-width:0;overflow:hidden;color:#e8edf2;font-size:12px;font-weight:800;text-overflow:ellipsis;white-space:nowrap;text-shadow:0 1px 8px #000}
.rayler-player__brand{flex:none;color:#a5b1bd;font-size:8px;font-weight:900;letter-spacing:.2em;opacity:.68;direction:ltr}
.rayler-player__ad-label{display:inline-flex;align-items:center;gap:7px;padding:5px 9px;border:1px solid rgba(230,188,120,.32);border-radius:7px;background:rgba(15,12,8,.62);color:#e6bd83;font-size:9px;font-weight:900}
.rayler-player__ad-label span{width:6px;height:6px;border-radius:50%;background:#e6bd83;box-shadow:0 0 10px #e6bd83}
.rayler-player__center-play{position:absolute;z-index:3;left:50%;top:50%;display:grid;place-items:center;width:68px;height:68px;padding:0;border:1px solid rgba(224,247,182,.45);border-radius:50%;background:linear-gradient(145deg,#d8f39a,#a8d74f);color:#17200b;box-shadow:0 14px 36px #0008,0 0 0 9px #c8f16914;transform:translate(-50%,-50%);cursor:pointer;transition:transform .2s,box-shadow .2s,opacity .2s}
.rayler-player__center-play:hover{transform:translate(-50%,-50%) scale(1.08);box-shadow:0 18px 45px #000a,0 0 0 13px #c8f1691c}
.rayler-player__center-play svg{margin-inline-start:3px}
.rayler-player__buffer{position:absolute;z-index:4;left:50%;top:50%;display:grid;place-items:center;width:54px;height:54px;border:1px solid #ffffff21;border-radius:50%;background:#05090dc9;color:#d9f5a3;transform:translate(-50%,-50%);backdrop-filter:blur(8px)}
.rayler-player__buffer svg{animation:rayler-player-spin 1s linear infinite}
@keyframes rayler-player-spin{to{transform:rotate(360deg)}}
.rayler-player__controls{position:absolute;z-index:5;inset:auto 0 0;padding:24px 13px 10px;background:linear-gradient(180deg,transparent,rgba(2,5,9,.88) 28%,rgba(2,5,9,.96));opacity:1;transition:opacity .2s}
.rayler-player.is-playing:not(:focus-within):not(:hover) .rayler-player__controls{opacity:.22}
.rayler-player.is-playing:not(:focus-within):not(:hover) .rayler-player__controls:hover{opacity:1}
.rayler-player__timeline-row{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:10px;margin-bottom:5px}
.rayler-player__time{min-width:37px;color:#c2ccd5;font-size:9px;font-weight:700;font-variant-numeric:tabular-nums;text-align:center;direction:ltr}
.rayler-player__timeline,.rayler-player__volume{appearance:none;-webkit-appearance:none;height:4px;margin:0;border:0;border-radius:99px;outline:none;background:linear-gradient(to right,#c8f169 0%,#c8f169 var(--progress,0%),rgba(255,255,255,.23) var(--progress,0%),rgba(255,255,255,.23) 100%);cursor:pointer}
.rayler-player__timeline{width:100%;direction:ltr}
.rayler-player__timeline:focus-visible,.rayler-player__volume:focus-visible{outline:2px solid rgba(200,241,105,.75);outline-offset:5px}
.rayler-player__timeline::-webkit-slider-thumb,.rayler-player__volume::-webkit-slider-thumb{appearance:none;-webkit-appearance:none;width:11px;height:11px;border:2px solid #e7f7c8;border-radius:50%;background:#a9d94a;box-shadow:0 1px 7px #0008}
.rayler-player__timeline::-moz-range-thumb,.rayler-player__volume::-moz-range-thumb{width:9px;height:9px;border:2px solid #e7f7c8;border-radius:50%;background:#a9d94a;box-shadow:0 1px 7px #0008}
.rayler-player__toolbar{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:34px}
.rayler-player__toolbar-main,.rayler-player__toolbar-side,.rayler-player__volume-group{display:flex;align-items:center;gap:8px;min-width:0}
.rayler-player__icon-button{display:grid;place-items:center;flex:none;width:34px;height:34px;padding:0;border:0;border-radius:9px;background:transparent;color:#e5ebf0;cursor:pointer;transition:background .15s,color .15s}
.rayler-player__icon-button:hover,.rayler-player__icon-button:focus-visible{outline:none;background:#ffffff14;color:#d9f5a3}
.rayler-player__volume{width:68px;direction:ltr;background:linear-gradient(to right,#c8f169 0%,#c8f169 var(--volume,100%),rgba(255,255,255,.23) var(--volume,100%),rgba(255,255,255,.23) 100%)}
.rayler-player__speed-wrap{position:relative}
.rayler-player__speed-button{display:inline-flex;align-items:center;justify-content:center;gap:5px;min-width:48px;height:30px;padding:0 8px;border:1px solid #ffffff24;border-radius:8px;background:#ffffff0b;color:#e5ebf0;font-size:10px;font-weight:850;font-variant-numeric:tabular-nums;cursor:pointer;direction:ltr}
.rayler-player__speed-button:hover,.rayler-player__speed-button[aria-expanded=true]{border-color:#c8f16966;background:#c8f16912;color:#e7f6c9}
.rayler-player__speed-menu{position:absolute;z-index:10;right:0;bottom:calc(100% + 9px);display:grid;min-width:116px;padding:7px;border:1px solid #ffffff1a;border-radius:11px;background:rgba(10,16,23,.98);box-shadow:0 14px 34px #000b;backdrop-filter:blur(12px)}
.rayler-player__menu-heading{padding:5px 8px 7px;color:#8191a1;font-size:9px;font-weight:800}
.rayler-player__speed-menu button{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:30px;padding:0 8px;border:0;border-radius:7px;background:transparent;color:#c9d2db;font-size:10px;cursor:pointer;direction:ltr}
.rayler-player__speed-menu button:hover,.rayler-player__speed-menu button.selected{background:#c8f16916;color:#e5f6c5}
.rayler-player__speed-menu button.selected svg{color:#c8f169}
.rayler-player__image-ad{position:absolute;z-index:6;inset:0;display:flex;align-items:center;justify-content:center;background:#030609}
.rayler-player__ad-image-link{display:grid;width:100%;height:100%;place-items:center}
.rayler-player__ad-image-link img,.rayler-player__ad-image-standalone{display:block;width:100%;height:100%;object-fit:contain}
.rayler-player__ad-overlay{position:absolute;top:12px;inset-inline-end:12px;display:flex;align-items:center;gap:8px;pointer-events:none}
.rayler-player__ad-pill,.rayler-player__ad-count{padding:6px 9px;border:1px solid #ffffff26;border-radius:7px;background:#080c12d9;color:#e9d0a8;font-size:9px;font-weight:900}
.rayler-player__ad-count{color:#e7edf2;font-variant-numeric:tabular-nums;direction:ltr}
.rayler-player__video-ad-tools{position:absolute;z-index:7;inset:auto 14px 14px;display:flex;align-items:center;justify-content:flex-end;gap:9px;pointer-events:none}
.rayler-player__ad-visit,.rayler-player__skip-ad,.rayler-player__skip-wait{display:inline-flex;align-items:center;gap:7px;min-height:34px;padding:0 11px;border:1px solid #ffffff2a;border-radius:8px;background:#080c12e8;color:#edf1f4;font-size:10px;font-weight:800;text-decoration:none;pointer-events:auto}
.rayler-player__skip-ad{border-color:#c8f16980;background:#c8f169e8;color:#18200d;cursor:pointer}
.rayler-player__skip-ad:hover{background:#dbf79e}
.rayler-player__skip-wait{color:#b6c0ca;pointer-events:none}
.rayler-player__message{position:absolute;z-index:8;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:9px;padding:20px;background:radial-gradient(ellipse at 50% 42%,#182638,#070b10 72%);text-align:center}
.rayler-player__message-icon{display:grid;place-items:center;width:48px;height:48px;border:1px solid #c8f16945;border-radius:14px;background:#c8f1690c;color:#c8f169}
.rayler-player__message strong{color:#eaf0f5;font-size:12px}
.rayler-player__message p{max-width:330px;margin:0;color:#91a0af;font-size:10px;line-height:1.8}
.rayler-player__retry{display:inline-flex;align-items:center;gap:7px;margin-top:4px;padding:8px 12px;border:1px solid #c8f16950;border-radius:8px;background:#c8f16912;color:#dcf3aa;font-family:inherit;font-size:10px;font-weight:800;cursor:pointer}
@media(max-width:640px){
  .rayler-player{border-radius:13px}
  .rayler-player__topbar{padding:10px 11px}
  .rayler-player__title{font-size:10px}
  .rayler-player__brand{font-size:7px}
  .rayler-player__center-play{width:56px;height:56px}
  .rayler-player__controls{padding:19px 8px 7px}
  .rayler-player__timeline-row{gap:6px;margin-bottom:2px}
  .rayler-player__time{min-width:31px;font-size:8px}
  .rayler-player__toolbar{gap:5px;min-height:30px}
  .rayler-player__toolbar-main,.rayler-player__toolbar-side{gap:3px}
  .rayler-player__icon-button{width:30px;height:30px}
  .rayler-player__volume{width:43px}
  .rayler-player__speed-button{min-width:42px;height:28px;padding-inline:6px;font-size:9px}
  .rayler-player__video-ad-tools{inset-inline:8px;bottom:8px;gap:6px}
  .rayler-player__ad-visit,.rayler-player__skip-ad,.rayler-player__skip-wait{min-height:30px;padding-inline:8px;font-size:9px}
  .rayler-player__message{gap:7px;padding:12px}
  .rayler-player__message-icon{width:38px;height:38px}
  .optional-control{display:none}
}
@media(max-width:380px){
  .rayler-player__volume-group{gap:1px}
  .rayler-player__volume{width:34px}
  .rayler-player__toolbar-side{gap:1px}
  .rayler-player__time{min-width:28px}
  .rayler-player__icon-button{width:28px;height:28px}
}
@media(hover:none){.rayler-player.is-playing .rayler-player__controls{opacity:1}}
@media(prefers-reduced-motion:reduce){.rayler-player *{transition:none!important;animation:none!important}}
</style>
