/**
 * Upgrade content-authored <video> nodes to the same lightweight Rayler player
 * used by the dedicated Vue component. This intentionally uses the browser's
 * media element instead of shipping a second, default player UI.
 */
export interface VideoAdCreative {
  id: number
  type: 'image' | 'video'
  image_url?: string | null
  video_url?: string | null
  target_url: string
  image_duration_seconds?: number | null
  skip_after_seconds?: number | null
}

export interface PageVideoOptions {
  ad?: VideoAdCreative | null
  onAdView?: (adId: number) => void
  onAdClick?: (adId: number) => void
}

export interface PageVideosHandle {
  destroy: () => void
}

const ICONS: Record<string, string> = {
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 5 12 7-12 7z" fill="currentColor" stroke="none"/></svg>',
  pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM15 5h4v14h-4z" fill="currentColor" stroke="none"/></svg>',
  volume: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4Zm12.5-.5a5 5 0 0 1 0 7m2.5-9.5a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  mute: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4Zm12 1 5 5m0-5-5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  fullscreen: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  minimize: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4v5H4m11-5v5h5M4 15h5v5m6 0v-5h5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  skip: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5v14l11-7-11-7Zm12 0h2v14h-2z" fill="currentColor" stroke="none"/></svg>',
  pip: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="12" y="11" width="7" height="6" rx="1" fill="currentColor" stroke="none"/></svg>'
}

function absoluteUrl(raw: string, base: string): string {
  const value = String(raw || '').trim()
  if (!value) return ''
  if (/^(https?:|blob:)/i.test(value)) return value
  if (value.startsWith('//')) return `${window.location.protocol}${value}`
  if (value.startsWith('/')) return `${base}${value}`
  try {
    const url = new URL(value, `${base || window.location.origin}/`)
    return ['http:', 'https:', 'blob:'].includes(url.protocol) ? url.href : ''
  } catch { return '' }
}

function button(className: string, label: string, icon: string, text = ''): HTMLButtonElement {
  const element = document.createElement('button')
  element.type = 'button'
  element.className = className
  element.setAttribute('aria-label', label)
  element.title = label
  element.innerHTML = `${ICONS[icon] || ''}${text ? `<span>${text}</span>` : ''}`
  return element
}

function formatTime(value: number): string {
  if (!Number.isFinite(value) || value < 0) return '0:00'
  const total = Math.floor(value)
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const seconds = total % 60
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}` : `${minutes}:${String(seconds).padStart(2, '0')}`
}

function enhanceOne(video: HTMLVideoElement, src: string, base: string, opts: PageVideoOptions): () => void {
  const parent = video.parentNode
  if (!parent) return () => undefined
  const originalNext = video.nextSibling
  const originalClass = video.className
  const originalControls = video.controls
  const originalPreload = video.preload
  const originalPlaysInline = video.playsInline
  const originalSrc = video.getAttribute('src')
  const originalPoster = video.getAttribute('poster')

  const host = document.createElement('div')
  host.className = 'rayler-inline-player rlp-page-video'
  host.tabIndex = 0
  host.setAttribute('role', 'region')
  host.setAttribute('aria-label', 'پخش‌کننده ویدیو')
  parent.insertBefore(host, video)
  host.appendChild(video)

  video.classList.add('rayler-inline-player__video', 'rlp-page-video-el')
  video.controls = false
  video.playsInline = true
  video.preload = 'metadata'
  video.setAttribute('playsinline', '')
  video.setAttribute('webkit-playsinline', '')

  const centerPlay = button('rayler-inline-player__center-play', 'پخش ویدیو', 'play')
  host.appendChild(centerPlay)

  const buffer = document.createElement('span')
  buffer.className = 'rayler-inline-player__buffer'
  buffer.textContent = 'در حال بارگذاری…'
  buffer.hidden = true
  host.appendChild(buffer)

  const message = document.createElement('div')
  message.className = 'rayler-inline-player__error'
  const messageText = document.createElement('span')
  messageText.textContent = 'پخش این ویدیو ممکن نیست.'
  const retry = button('rayler-inline-player__retry', 'تلاش مجدد', 'play', 'تلاش مجدد')
  message.append(messageText, retry)
  message.hidden = true
  host.appendChild(message)

  const controls = document.createElement('div')
  controls.className = 'rayler-inline-player__controls'
  const timelineRow = document.createElement('div')
  timelineRow.className = 'rayler-inline-player__timeline-row'
  const current = document.createElement('span')
  current.className = 'rayler-inline-player__time'
  current.textContent = '0:00'
  const timeline = document.createElement('input')
  timeline.type = 'range'
  timeline.min = '0'
  timeline.max = '0.1'
  timeline.step = '0.1'
  timeline.value = '0'
  timeline.className = 'rayler-inline-player__timeline'
  timeline.setAttribute('aria-label', 'موقعیت ویدیو')
  const total = document.createElement('span')
  total.className = 'rayler-inline-player__time'
  total.textContent = '0:00'
  timelineRow.append(current, timeline, total)

  const toolbar = document.createElement('div')
  toolbar.className = 'rayler-inline-player__toolbar'
  const left = document.createElement('div')
  left.className = 'rayler-inline-player__toolbar-main'
  const play = button('rayler-inline-player__icon-button', 'پخش', 'play')
  const mute = button('rayler-inline-player__icon-button', 'قطع صدا', 'volume')
  const volume = document.createElement('input')
  volume.type = 'range'
  volume.min = '0'
  volume.max = '1'
  volume.step = '0.05'
  volume.value = '1'
  volume.className = 'rayler-inline-player__volume'
  volume.setAttribute('aria-label', 'بلندی صدا')
  left.append(play, mute, volume)

  const right = document.createElement('div')
  right.className = 'rayler-inline-player__toolbar-side'
  const speedWrap = document.createElement('div')
  speedWrap.className = 'rayler-inline-player__speed-wrap'
  const speed = button('rayler-inline-player__speed-button', 'سرعت پخش', '', '1×')
  const speedMenu = document.createElement('div')
  speedMenu.className = 'rayler-inline-player__speed-menu'
  speedMenu.hidden = true
  const rates = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2]
  const rateButtons: HTMLButtonElement[] = []
  rates.forEach((rate) => {
    const rateButton = document.createElement('button')
    rateButton.type = 'button'
    rateButton.textContent = `${rate}×`
    rateButton.className = rate === 1 ? 'selected' : ''
    rateButton.addEventListener('click', () => {
      video.playbackRate = rate
      speed.querySelector('span')!.textContent = `${rate}×`
      rateButtons.forEach((candidate) => candidate.classList.toggle('selected', candidate === rateButton))
      speedMenu.hidden = true
    })
    rateButtons.push(rateButton)
    speedMenu.appendChild(rateButton)
  })
  speed.addEventListener('click', () => { speedMenu.hidden = !speedMenu.hidden })
  speedWrap.append(speed, speedMenu)
  const pip = button('rayler-inline-player__icon-button optional-control', 'تصویر در تصویر', 'pip')
  pip.hidden = !(('pictureInPictureEnabled' in document) && Boolean((document as Document & { pictureInPictureEnabled?: boolean }).pictureInPictureEnabled))
  const fullscreen = button('rayler-inline-player__icon-button', 'تمام صفحه', 'fullscreen')
  right.append(speedWrap, pip, fullscreen)
  toolbar.append(left, right)
  controls.append(timelineRow, toolbar)
  host.appendChild(controls)

  const adLayer = document.createElement('div')
  adLayer.className = 'rayler-inline-player__ad'
  adLayer.hidden = true
  host.appendChild(adLayer)

  const removers: Array<() => void> = []
  const listen = (target: EventTarget, event: string, handler: EventListener) => {
    target.addEventListener(event, handler)
    removers.push(() => target.removeEventListener(event, handler))
  }
  let destroyed = false
  let started = false
  let adMode: 'image' | 'video' | null = null
  let adInterval = 0
  let adTimeout = 0
  let skipTimeout = 0
  let remaining = 0
  let skippable = false
  let previousMuted = false

  const updateControls = () => {
    const isPlaying = !video.paused && !video.ended
    play.innerHTML = isPlaying ? ICONS.pause : ICONS.play
    play.setAttribute('aria-label', isPlaying ? 'توقف' : 'پخش')
    mute.innerHTML = video.muted || video.volume === 0 ? ICONS.mute : ICONS.volume
    const max = Number.isFinite(video.duration) ? video.duration : 0
    timeline.max = String(Math.max(max, 0.1))
    timeline.value = String(Math.min(video.currentTime || 0, max))
    timeline.style.setProperty('--progress', `${max > 0 ? Math.min(100, (video.currentTime / max) * 100) : 0}%`)
    volume.style.setProperty('--volume', `${video.muted ? 0 : video.volume * 100}%`)
    current.textContent = formatTime(video.currentTime || 0)
    total.textContent = formatTime(max)
    buffer.hidden = true
  }

  const clearAdTimers = () => {
    window.clearInterval(adInterval)
    window.clearTimeout(adTimeout)
    window.clearTimeout(skipTimeout)
    adInterval = 0
    adTimeout = 0
    skipTimeout = 0
  }

  const restoreContent = (autoplay = true) => {
    if (destroyed) return
    clearAdTimers()
    adMode = null
    adLayer.hidden = true
    adLayer.replaceChildren()
    controls.hidden = false
    centerPlay.hidden = true
    video.muted = previousMuted
    video.src = src
    video.load()
    if (autoplay) {
      const result = video.play()
      if (result && typeof result.catch === 'function') void result.catch(() => { centerPlay.hidden = false })
    }
  }

  const finishAd = () => restoreContent(true)

  const startAd = () => {
    const ad = opts.ad
    if (!ad) {
      video.src = src
      const result = video.play()
      if (result && typeof result.catch === 'function') void result.catch(() => { centerPlay.hidden = false })
      return
    }
    const creativeUrl = ad.type === 'image' ? absoluteUrl(String(ad.image_url || ''), base) : absoluteUrl(String(ad.video_url || ''), base)
    if (!creativeUrl) {
      video.src = src
      const result = video.play()
      if (result && typeof result.catch === 'function') void result.catch(() => { centerPlay.hidden = false })
      return
    }

    adMode = ad.type
    opts.onAdView?.(ad.id)
    remaining = ad.type === 'image'
      ? Math.max(3, Math.min(30, Number(ad.image_duration_seconds ?? 6)))
      : Math.max(0, Math.min(30, Number(ad.skip_after_seconds ?? 5)))
    controls.hidden = true
    centerPlay.hidden = true
    adLayer.hidden = false
    adLayer.replaceChildren()

    const badge = document.createElement('span')
    badge.className = 'rayler-inline-player__ad-badge'
    badge.textContent = 'تبلیغ'
    adLayer.appendChild(badge)

    if (ad.type === 'image') {
      video.pause()
      const image = document.createElement('img')
      image.src = creativeUrl
      image.alt = 'تبلیغ'
      const clickThrough = absoluteUrl(ad.target_url, base)
      if (clickThrough) {
        const anchor = document.createElement('a')
        anchor.className = 'rayler-inline-player__ad-image'
        anchor.href = clickThrough
        anchor.target = '_blank'
        anchor.rel = 'noopener sponsored'
        anchor.appendChild(image)
        anchor.addEventListener('click', () => opts.onAdClick?.(ad.id))
        adLayer.appendChild(anchor)
      } else {
        image.className = 'rayler-inline-player__ad-image-standalone'
        adLayer.appendChild(image)
      }
      const countdown = document.createElement('span')
      countdown.className = 'rayler-inline-player__ad-countdown'
      countdown.textContent = `${remaining}s`
      adLayer.appendChild(countdown)
      adInterval = window.setInterval(() => {
        remaining = Math.max(0, remaining - 1)
        countdown.textContent = `${remaining}s`
      }, 1000)
      adTimeout = window.setTimeout(finishAd, remaining * 1000)
      return
    }

    const videoAdUrl = creativeUrl
    previousMuted = video.muted
    skippable = remaining === 0
    const skip = button('rayler-inline-player__skip-ad', 'رد کردن تبلیغ', 'skip', 'رد کردن تبلیغ')
    skip.hidden = !skippable
    skip.addEventListener('click', finishAd)
    adLayer.appendChild(skip)
    const visit = document.createElement('a')
    const clickThrough = absoluteUrl(ad.target_url, base)
    if (clickThrough) {
      visit.className = 'rayler-inline-player__ad-visit'
      visit.href = clickThrough
      visit.target = '_blank'
      visit.rel = 'noopener sponsored'
      visit.textContent = 'مشاهده تبلیغ'
      visit.addEventListener('click', () => opts.onAdClick?.(ad.id))
      adLayer.appendChild(visit)
    }
    video.src = videoAdUrl
    video.load()
    const playResult = video.play()
    if (playResult && typeof playResult.catch === 'function') {
      void playResult.catch(() => {
        video.muted = true
        const mutedPlay = video.play()
        if (mutedPlay && typeof mutedPlay.catch === 'function') void mutedPlay.catch(finishAd)
      })
    }
    if (!skippable) {
      const wait = document.createElement('span')
      wait.className = 'rayler-inline-player__skip-wait'
      wait.textContent = `رد کردن ${remaining}s`
      adLayer.appendChild(wait)
      adInterval = window.setInterval(() => {
        remaining = Math.max(0, remaining - 1)
        wait.textContent = `رد کردن ${remaining}s`
      }, 1000)
      skipTimeout = window.setTimeout(() => {
        skippable = true
        skip.hidden = false
        wait.remove()
        window.clearInterval(adInterval)
        adInterval = 0
      }, remaining * 1000)
    }
  }

  const onPlay = () => {
    started = true
    centerPlay.hidden = true
    updateControls()
  }
  const onPause = () => {
    if (!adMode) centerPlay.hidden = false
    updateControls()
  }
  const onEnded = () => {
    if (adMode === 'video') finishAd()
    else updateControls()
  }
  const onError = () => {
    if (adMode === 'video') {
      finishAd()
      return
    }
    buffer.hidden = true
    message.hidden = false
    controls.hidden = true
    centerPlay.hidden = true
  }
  retry.addEventListener('click', () => {
    if (!src) {
      messageText.textContent = 'آدرس فایل ویدیو ثبت نشده است.'
      return
    }
    message.hidden = true
    video.src = src
    video.load()
    const result = video.play()
    if (result && typeof result.catch === 'function') void result.catch(() => { message.hidden = false })
  })
  const onWaiting = () => { if (adMode !== 'image') buffer.hidden = false }
  const onCanPlay = () => { buffer.hidden = true; message.hidden = true; updateControls() }
  const onLoaded = () => { updateControls(); message.hidden = true }

  centerPlay.addEventListener('click', () => {
    if (!started) {
      started = true
      startAd()
    } else {
      const result = video.play()
      if (result && typeof result.catch === 'function') void result.catch(() => undefined)
    }
  })
  play.addEventListener('click', () => {
    if (!started) {
      started = true
      startAd()
    } else if (video.paused) {
      const result = video.play()
      if (result && typeof result.catch === 'function') void result.catch(() => undefined)
    } else video.pause()
  })
  video.addEventListener('click', () => {
    if (adMode) return
    if (!started) {
      started = true
      startAd()
    } else if (video.paused) {
      const result = video.play()
      if (result && typeof result.catch === 'function') void result.catch(() => undefined)
    } else video.pause()
  })
  timeline.addEventListener('input', () => {
    if (adMode) return
    video.currentTime = Number(timeline.value)
    updateControls()
  })
  mute.addEventListener('click', () => { video.muted = !video.muted; updateControls() })
  volume.addEventListener('input', () => {
    video.volume = Number(volume.value)
    video.muted = video.volume === 0
    updateControls()
  })
  const updateFullscreen = () => {
    const active = document.fullscreenElement === host
    fullscreen.innerHTML = active ? ICONS.minimize : ICONS.fullscreen
    fullscreen.setAttribute('aria-label', active ? 'خروج از تمام صفحه' : 'تمام صفحه')
    fullscreen.title = active ? 'خروج از تمام صفحه' : 'تمام صفحه'
    host.classList.toggle('is-fullscreen', active)
  }
  fullscreen.addEventListener('click', () => {
    if (document.fullscreenElement === host) void document.exitFullscreen().catch(() => undefined)
    else if (host.requestFullscreen) void host.requestFullscreen().catch(() => undefined)
  })
  listen(document, 'fullscreenchange', updateFullscreen)
  pip.addEventListener('click', async () => {
    const pipVideo = video as HTMLVideoElement & { requestPictureInPicture?: () => Promise<PictureInPictureWindow> }
    if (pipVideo.requestPictureInPicture && document.pictureInPictureEnabled) {
      try { await pipVideo.requestPictureInPicture() } catch { /* not supported in this browser state */ }
    }
  })
  host.addEventListener('keydown', (event) => {
    if (event.target !== host) return
    if (event.key === ' ' || event.key.toLowerCase() === 'k') {
      event.preventDefault()
      if (video.paused) play.click(); else video.pause()
    } else if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault()
      video.currentTime = Math.max(0, Math.min(video.duration || 0, video.currentTime + (event.key === 'ArrowRight' ? 5 : -5)))
    } else if (event.key.toLowerCase() === 'm') {
      event.preventDefault()
      video.muted = !video.muted
      updateControls()
    } else if (event.key.toLowerCase() === 'f') {
      event.preventDefault()
      fullscreen.click()
    }
  })

  listen(video, 'play', onPlay)
  listen(video, 'pause', onPause)
  listen(video, 'ended', onEnded)
  listen(video, 'error', onError)
  listen(video, 'waiting', onWaiting)
  listen(video, 'canplay', onCanPlay)
  listen(video, 'loadedmetadata', onLoaded)
  listen(video, 'durationchange', onLoaded)
  listen(video, 'timeupdate', updateControls)

  if (src) {
    video.src = src
    video.load()
    centerPlay.hidden = false
    updateControls()
  } else {
    video.pause()
    video.removeAttribute('src')
    centerPlay.hidden = true
    controls.hidden = true
    messageText.textContent = 'آدرس فایل ویدیو ثبت نشده است.'
    retry.hidden = true
    message.hidden = false
  }

  return () => {
    if (destroyed) return
    destroyed = true
    clearAdTimers()
    if (document.fullscreenElement === host) void document.exitFullscreen().catch(() => undefined)
    removers.forEach((remove) => remove())
    video.pause()
    if (host.parentNode) {
      if (originalNext && originalNext.parentNode === host.parentNode) host.parentNode.insertBefore(video, originalNext)
      else host.parentNode.insertBefore(video, host)
    }
    host.remove()
    video.className = originalClass
    video.controls = originalControls
    video.preload = originalPreload
    video.playsInline = originalPlaysInline
    if (originalSrc) video.setAttribute('src', originalSrc)
    else video.removeAttribute('src')
    if (originalPoster) video.setAttribute('poster', originalPoster)
    else video.removeAttribute('poster')
    delete video.dataset.raylerPlayer
  }
}

export function enhancePageVideos(container: HTMLElement | null | undefined, base: string, opts: PageVideoOptions = {}): PageVideosHandle {
  const cleanups: Array<() => void> = []
  if (!container) return { destroy: () => undefined }
  for (const video of Array.from(container.querySelectorAll('video'))) {
    if (video.dataset.raylerPlayer) continue
    const raw = video.getAttribute('src') || video.querySelector('source')?.getAttribute('src') || ''
    const src = absoluteUrl(raw, base)
    // Even an invalid/missing URL is upgraded so the browser's native controls
    // never leak into content as a giant, inconsistent fallback UI.
    video.dataset.raylerPlayer = '1'
    cleanups.push(enhanceOne(video, src, base, opts))
  }
  return {
    destroy: () => cleanups.splice(0).forEach((cleanup) => { try { cleanup() } catch { /* isolated cleanup */ } })
  }
}
