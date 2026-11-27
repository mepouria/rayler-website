<template>
  <div class="rayler-word-stage" :class="{ 'is-complete': complete }">
    <div class="rayler-word-aura" aria-hidden="true"></div>
    <span class="rayler-word-beam" aria-hidden="true"></span>
    <canvas ref="canvasRef" class="rayler-word-canvas" aria-hidden="true"></canvas>
    <h1
      id="rayler-home-title"
      class="rayler-word-title"
      aria-label="RAYLER"
      data-text="RAYLER"
      @pointermove="onWordPointerMove"
      @pointerleave="onWordPointerLeave"
    >RAYLER</h1>
    <svg class="rayler-liquid-defs" aria-hidden="true" focusable="false">
      <filter id="rayler-liquid-filter" x="-8%" y="-14%" width="116%" height="128%" color-interpolation-filters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency="0.007 0.014" numOctaves="1" seed="9" result="liquidNoise" />
        <feDisplacementMap in="SourceGraphic" in2="liquidNoise" scale="6" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </svg>
    <span class="rayler-word-sweep" aria-hidden="true" />
    <span class="rayler-word-caption" aria-hidden="true">GAMING · COMMUNITY · CONTROL</span>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const emit = defineEmits<{ complete: [] }>()
const canvasRef = ref<HTMLCanvasElement | null>(null)
const complete = ref(false)

type Particle = {
  x: number
  y: number
  fromX: number
  fromY: number
  size: number
  delay: number
  phase: number
  drift: number
}
type AmbientParticle = { x: number; y: number; size: number; phase: number; speed: number; length?: number }

let canvasContext: CanvasRenderingContext2D | null = null
let particles: Particle[] = []
let dust: AmbientParticle[] = []
let embers: AmbientParticle[] = []
let heroHost: HTMLElement | null = null
let resizeObserver: ResizeObserver | null = null
let animationFrame = 0
let lastFrameAt = 0
let startAt = 0
let cssWidth = 0
let cssHeight = 0
let dpr = 1
let reducedMotion = false
let disposed = false
let introRunning = false
let pointerActive = false
let pointerX = 0
let pointerY = 0
let isTouchLike = false

const INTRO_DURATION = 1900

function random(seed: number): number {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453
  return value - Math.floor(value)
}

function createWordParticles(width: number, height: number): Particle[] {
  const mask = document.createElement('canvas')
  mask.width = Math.max(1, Math.ceil(width))
  mask.height = Math.max(1, Math.ceil(height))
  const maskContext = mask.getContext('2d', { willReadFrequently: true })
  if (!maskContext) return []

  const heading = canvasRef.value?.parentElement?.querySelector<HTMLElement>('.rayler-word-title')
  const style = heading ? window.getComputedStyle(heading) : null
  const fontSize = Math.min(height * 0.72, style ? Number.parseFloat(style.fontSize) : width * 0.17)
  const family = style?.fontFamily || 'Impact, "Arial Black", Arial, sans-serif'
  const weight = style?.fontWeight || '900'
  const letterSpacing = style ? (Number.parseFloat(style.letterSpacing) || fontSize * 0.035) : fontSize * 0.035
  const chars = [...'RAYLER']

  maskContext.clearRect(0, 0, mask.width, mask.height)
  maskContext.font = `${weight} ${fontSize}px ${family}`
  maskContext.textAlign = 'left'
  maskContext.textBaseline = 'middle'
  maskContext.lineJoin = 'round'
  maskContext.fillStyle = '#fff'
  maskContext.strokeStyle = '#fff'
  maskContext.lineWidth = Math.max(1, fontSize * 0.008)

  const widths = chars.map((char) => maskContext.measureText(char).width)
  const totalWidth = widths.reduce((sum, widthValue) => sum + widthValue, 0) + letterSpacing * (chars.length - 1)
  let cursor = (width - totalWidth) / 2
  const baseline = height * 0.46
  chars.forEach((char, index) => {
    maskContext.fillText(char, cursor, baseline)
    maskContext.strokeText(char, cursor, baseline)
    cursor += (widths[index] || 0) + letterSpacing
  })

  const image = maskContext.getImageData(0, 0, mask.width, mask.height)
  const stride = width < 560 ? 6 : 5
  const maxPoints = width < 560 ? 620 : 1750
  const candidates: Particle[] = []

  for (let y = 0; y < mask.height; y += stride) {
    for (let x = 0; x < mask.width; x += stride) {
      const alpha = image.data[(y * mask.width + x) * 4 + 3] || 0
      if (alpha < 96) continue
      const seed = x * 0.31 + y * 0.73 + candidates.length * 0.13
      candidates.push({
        x,
        y,
        fromX: x + (random(seed + 1) - 0.5) * width * 0.8,
        fromY: y + (random(seed + 2) - 0.5) * height * 1.15,
        size: 0.7 + random(seed + 3) * (width < 560 ? 1.0 : 1.35),
        delay: random(seed + 4) * 0.42,
        phase: random(seed + 5) * Math.PI * 2,
        drift: 0.35 + random(seed + 6) * 1.05
      })
    }
  }

  if (candidates.length <= maxPoints) return candidates
  const sampled: Particle[] = []
  const interval = candidates.length / maxPoints
  for (let index = 0; index < maxPoints; index += 1) {
    const candidate = candidates[Math.floor(index * interval)]
    if (candidate) sampled.push(candidate)
  }
  return sampled
}

function resize() {
  const canvas = canvasRef.value
  if (!canvas) return
  const rect = canvas.getBoundingClientRect()
  if (rect.width < 1 || rect.height < 1) return

  const wasComplete = complete.value
  cssWidth = rect.width
  cssHeight = rect.height
  dpr = Math.min(window.devicePixelRatio || 1, window.matchMedia('(pointer: coarse)').matches ? 1 : 1.12)
  canvas.width = Math.round(cssWidth * dpr)
  canvas.height = Math.round(cssHeight * dpr)
  canvasContext = canvas.getContext('2d', { alpha: true })
  canvasContext?.setTransform(dpr, 0, 0, dpr, 0, 0)

  particles = createWordParticles(cssWidth, cssHeight)
  dust = Array.from({ length: cssWidth < 560 ? 28 : 72 }, (_, index) => ({
    x: random(index + 31) * cssWidth,
    y: random(index + 91) * cssHeight,
    size: 0.45 + random(index + 12) * 0.8,
    phase: random(index + 143) * Math.PI * 2,
    speed: 0.2 + random(index + 182) * 0.42
  }))
  embers = Array.from({ length: cssWidth < 560 ? 42 : 116 }, (_, index) => ({
    x: random(index + 411) * cssWidth,
    y: random(index + 521) * cssHeight,
    size: 0.45 + random(index + 631) * (cssWidth < 560 ? 0.75 : 1.15),
    phase: random(index + 851) * Math.PI * 2,
    speed: 0.2 + random(index + 741) * 0.5,
    length: 2 + random(index + 961) * 6
  }))

  if (wasComplete || reducedMotion) {
    complete.value = true
    introRunning = false
    render(performance.now(), 1)
  } else {
    startAt = performance.now()
    introRunning = true
    scheduleIntro()
  }
}

function easeOut(value: number) {
  const normalized = Math.max(0, Math.min(1, value))
  return 1 - Math.pow(1 - normalized, 3)
}

function render(now: number, forcedProgress?: number) {
  const context = canvasContext
  if (!context || disposed) return
  const progress = forcedProgress ?? Math.min(1, Math.max(0, (now - startAt) / INTRO_DURATION))
  const time = now * 0.001
  context.clearRect(0, 0, cssWidth, cssHeight)

  // Ambient glow lives in static CSS; the canvas only draws particles.

  const pointerRadius = cssWidth < 560 ? 105 : 160
  context.save()
  context.globalCompositeOperation = 'lighter'
  for (const mote of dust) {
    const baseX = mote.x + Math.sin(time * mote.speed + mote.phase) * 3
    const baseY = mote.y + Math.cos(time * mote.speed * 0.7 + mote.phase) * 3
    const dx = baseX - pointerX
    const dy = baseY - pointerY
    const distance = Math.hypot(dx, dy) || 1
    const influence = pointerActive ? Math.max(0, 1 - distance / pointerRadius) : 0
    const x = baseX + (dx / distance) * influence * 12
    const y = baseY + (dy / distance) * influence * 12
    context.globalAlpha = 0.22 + (Math.sin(time + mote.phase) + 1) * 0.12
    context.fillStyle = mote.phase % 2 > 1 ? '#bba8ff' : '#75dcd7'
    context.fillRect(x, y, mote.size, mote.size)
  }

  for (const spark of embers) {
    const rise = (spark.y - time * (spark.speed * 3)) % cssHeight
    const y = rise < 0 ? rise + cssHeight : rise
    const dx = spark.x - pointerX
    const dy = y - pointerY
    const distance = Math.hypot(dx, dy) || 1
    const influence = pointerActive ? Math.max(0, 1 - distance / pointerRadius) : 0
    const x = spark.x + (-dy / distance) * influence * 8
    const drawY = y + (dx / distance) * influence * 4
    context.globalAlpha = 0.18 + (Math.sin(time * 1.5 + spark.phase) + 1) * 0.12
    context.fillStyle = spark.phase % 3 > 1.8 ? '#a8e5dc' : '#b5a0f5'
    context.fillRect(x, drawY, spark.size, spark.length || 3)
  }
  context.restore()

  const easedBase = easeOut(progress)
  context.save()
  context.globalCompositeOperation = 'lighter'
  for (const particle of particles) {
    const local = Math.max(0, Math.min(1, (progress - particle.delay * 0.52) / (1 - particle.delay * 0.52)))
    const eased = easeOut(local)
    const floatX = progress >= 1 ? Math.sin(time * 0.32 + particle.phase) * particle.drift : 0
    const floatY = progress >= 1 ? Math.cos(time * 0.34 + particle.phase) * particle.drift * 0.35 : 0
    let x = particle.fromX + (particle.x - particle.fromX) * eased + floatX
    let y = particle.fromY + (particle.y - particle.fromY) * eased + floatY
    const dx = x - pointerX
    const dy = y - pointerY
    const distance = Math.hypot(dx, dy) || 1
    const influence = pointerActive ? Math.max(0, 1 - distance / (pointerRadius * 0.82)) : 0
    const bend = influence * (cssWidth < 560 ? 6 : 10)
    x += (-dy / distance) * bend
    y += (dx / distance) * bend * 0.65
    const alpha = Math.max(0, Math.min(1, easedBase * (0.55 + local * 0.45)))
    const hue = 268 - (particle.x / Math.max(1, cssWidth)) * 68
    context.globalAlpha = alpha * (0.7 + (particle.phase % 1) * 0.22)
    context.fillStyle = `hsl(${hue} 83% 78%)`
    const size = particle.size * (0.82 + eased * 0.18)
    context.fillRect(x, y, size, size)
  }
  context.restore()

  if (progress >= 1 && !complete.value) {
    complete.value = true
    emit('complete')
  }
}

function scheduleIntro() {
  if (animationFrame || disposed || !introRunning) return
  animationFrame = window.requestAnimationFrame((now) => {
    animationFrame = 0
    if (disposed || !introRunning || document.visibilityState !== 'visible') return
    const frameInterval = cssWidth < 560 ? 40 : 32
    if (now - lastFrameAt >= frameInterval) {
      lastFrameAt = now
      render(now)
    }
    if (now - startAt < INTRO_DURATION) scheduleIntro()
    else {
      introRunning = false
      render(now, 1)
    }
  })
}

function scheduleStaticRender() {
  if (animationFrame || disposed || introRunning) return
  animationFrame = window.requestAnimationFrame((now) => {
    animationFrame = 0
    render(now, 1)
  })
}


function onWordPointerMove(event: PointerEvent) {
  if (event.pointerType === 'touch') return
  const target = event.currentTarget as HTMLElement | null
  if (!target) return
  const rect = target.getBoundingClientRect()
  const x = Math.max(0, Math.min(1, (event.clientX - rect.left) / Math.max(1, rect.width)))
  const y = Math.max(0, Math.min(1, (event.clientY - rect.top) / Math.max(1, rect.height)))
  target.style.setProperty('--liquid-x', `${(x * 100).toFixed(1)}%`)
  target.style.setProperty('--liquid-y', `${(y * 100).toFixed(1)}%`)
  target.style.setProperty('--liquid-tilt-y', `${((x - .5) * 3.2).toFixed(2)}deg`)
  target.style.setProperty('--liquid-tilt-x', `${((.5 - y) * 2.2).toFixed(2)}deg`)
}

function onWordPointerLeave(event: PointerEvent) {
  const target = event.currentTarget as HTMLElement | null
  target?.style.removeProperty('--liquid-x')
  target?.style.removeProperty('--liquid-y')
  target?.style.removeProperty('--liquid-tilt-x')
  target?.style.removeProperty('--liquid-tilt-y')
}

function onHeroPointerMove(event: PointerEvent) {
  if (event.pointerType === 'touch' || isTouchLike || !canvasRef.value) return
  const rect = canvasRef.value.getBoundingClientRect()
  pointerX = event.clientX - rect.left
  pointerY = event.clientY - rect.top
  pointerActive = true
  if (!introRunning) scheduleStaticRender()
}

function onHeroPointerLeave() {
  pointerActive = false
  if (!introRunning) scheduleStaticRender()
}

function onVisibilityChange() {
  if (document.visibilityState === 'visible' && introRunning) scheduleIntro()
}

onMounted(() => {
  reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  isTouchLike = window.matchMedia('(pointer: coarse)').matches
  heroHost = canvasRef.value?.closest<HTMLElement>('.rayler-landing-hero') ?? canvasRef.value?.parentElement ?? null
  if ('ResizeObserver' in window) {
    resizeObserver = new ResizeObserver(resize)
    if (canvasRef.value?.parentElement) resizeObserver.observe(canvasRef.value.parentElement)
  } else {
    window.addEventListener('resize', resize, { passive: true })
  }
  heroHost?.addEventListener('pointermove', onHeroPointerMove, { passive: true })
  heroHost?.addEventListener('pointerleave', onHeroPointerLeave, { passive: true })
  document.addEventListener('visibilitychange', onVisibilityChange)

  if (reducedMotion) {
    complete.value = true
    emit('complete')
    resize()
  } else {
    resize()
  }
})

onBeforeUnmount(() => {
  disposed = true
  introRunning = false
  if (animationFrame) window.cancelAnimationFrame(animationFrame)
  animationFrame = 0
  resizeObserver?.disconnect()
  resizeObserver = null
  window.removeEventListener('resize', resize)
  heroHost?.removeEventListener('pointermove', onHeroPointerMove)
  heroHost?.removeEventListener('pointerleave', onHeroPointerLeave)
  document.removeEventListener('visibilitychange', onVisibilityChange)
  heroHost = null
  canvasContext = null
})
</script>

<style scoped>
.rayler-word-stage{position:relative;isolation:isolate;width:min(1500px,98vw);height:clamp(280px,40vw,500px);margin:0 auto;display:grid;place-items:center;perspective:1100px;transform-style:preserve-3d;overflow:visible}
.rayler-word-stage::before{content:"";position:absolute;z-index:0;inset:-13% -9%;pointer-events:none;background:radial-gradient(ellipse 66% 58% at 50% 48%,rgba(111,83,193,.22),rgba(65,130,151,.07) 48%,transparent 78%);}
.rayler-word-aura{position:absolute;z-index:0;inset:-3% 8%;border-radius:50%;background:radial-gradient(ellipse at 50% 48%,rgba(117,82,207,.2),rgba(39,129,157,.08) 42%,transparent 72%);pointer-events:none}
.rayler-word-beam{position:absolute;z-index:1;left:50%;top:48%;width:min(84vw,1080px);height:clamp(150px,23vw,270px);transform:translate(-50%,-50%) perspective(800px) rotateX(62deg);transform-origin:50% 0;clip-path:polygon(45% 0,55% 0,100% 100%,0 100%);background:linear-gradient(180deg,rgba(177,157,255,.2),rgba(91,195,210,.065) 52%,transparent);opacity:.68;pointer-events:none}
.rayler-word-canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2;opacity:.92;-webkit-mask-image:radial-gradient(ellipse 68% 58% at 50% 48%,#000 26%,rgba(0,0,0,.92) 50%,transparent 79%);mask-image:radial-gradient(ellipse 68% 58% at 50% 48%,#000 26%,rgba(0,0,0,.92) 50%,transparent 79%)}
.rayler-word-title{position:relative;z-index:3;margin:0;padding:0 .035em;white-space:nowrap;line-height:.9;font-family:Impact,"Arial Black","Franklin Gothic Heavy",Arial,sans-serif;font-size:clamp(88px,19vw,310px);font-weight:1000;letter-spacing:.055em;text-align:center;transform:rotateX(calc(7deg + var(--liquid-tilt-x, 0deg))) rotateY(var(--liquid-tilt-y, 0deg)) translateY(4px);color:#f3f3ff;background:linear-gradient(180deg,#fff 0%,#f0efff 18%,#c9c4ed 44%,#9b98c7 67%,#6e6e9d 86%,#d4ccfb 100%);background-size:100% 145%;background-position:50% 0;background-clip:text;-webkit-background-clip:text;-webkit-text-fill-color:transparent;-webkit-text-stroke:1.5px rgba(241,244,255,.72);text-shadow:0 1px 0 #e4e5ff,0 3px 0 #c3c7ed,0 6px 0 #8589b7,0 10px 0 #525b88,0 15px 0 #282f55,0 23px 24px rgba(0,0,0,.7),0 0 38px rgba(142,116,242,.42);user-select:none;transition:transform .42s cubic-bezier(.2,.8,.2,1),background-position .5s ease,text-shadow .42s ease;}
.rayler-word-title::after{content:attr(data-text);position:absolute;inset:0;display:block;color:transparent;background:radial-gradient(ellipse 34% 72% at var(--liquid-x,50%) var(--liquid-y,28%),rgba(255,255,255,.68),rgba(184,171,255,.2) 28%,transparent 64%);background-clip:text;-webkit-background-clip:text;opacity:0;pointer-events:none;transition:opacity .22s ease;filter:blur(.2px)}
.rayler-word-title:hover{background-position:50% 100%;transform:rotateX(calc(3deg + var(--liquid-tilt-x, 0deg))) rotateY(var(--liquid-tilt-y, 0deg)) translateY(-2px) scale(1.015);filter:url(#rayler-liquid-filter);text-shadow:0 1px 0 #f0edff,0 3px 0 #c6c2ee,0 7px 0 #827fc0,0 12px 0 #46466f,0 17px 0 #252644,0 24px 28px rgba(0,0,0,.75),0 0 50px rgba(153,119,246,.6),0 0 28px rgba(91,204,194,.14)}
.rayler-word-title:hover::after{opacity:.88}
.rayler-word-title:active{transform:rotateX(2deg) translateY(0) scale(.995)}
.rayler-liquid-defs{position:absolute;width:0;height:0;overflow:hidden;pointer-events:none}
.rayler-word-sweep{position:absolute;z-index:4;inset:7% 2%;pointer-events:none;opacity:0;background:linear-gradient(108deg,transparent 38%,rgba(230,231,255,.46) 48%,rgba(117,224,221,.22) 52%,transparent 63%);transform:translateX(-78%) skewX(-15deg);mix-blend-mode:screen;animation:rayler-word-sweep 1.1s cubic-bezier(.2,.7,.2,1) .8s both}
@keyframes rayler-word-sweep{0%{opacity:0;transform:translateX(-78%) skewX(-15deg)}18%{opacity:.7}100%{opacity:0;transform:translateX(78%) skewX(-15deg)}}
.rayler-word-caption{position:absolute;z-index:3;bottom:1%;left:50%;transform:translateX(-50%);color:rgba(190,201,230,.72);font:900 8px/1.4 Inter,Arial,sans-serif;letter-spacing:.42em;white-space:nowrap;direction:ltr;opacity:0;animation:rayler-caption-in .7s ease 1.35s forwards}
.rayler-word-title{animation:rayler-word-enter 1.35s cubic-bezier(.16,.82,.25,1) both}
@keyframes rayler-word-enter{0%{opacity:.08;filter:blur(9px);transform:translateY(32px) rotateX(24deg) scale(.84)}58%{opacity:1;filter:blur(1px);transform:translateY(-6px) rotateX(4deg) scale(1.025)}100%{opacity:1;filter:none;transform:translateY(4px) rotateX(7deg) scale(1)}}
@keyframes rayler-caption-in{to{opacity:1}}
@media(max-width:700px){
  .rayler-word-stage{height:clamp(215px,58vw,290px);width:100%}
  .rayler-word-title{font-size:clamp(58px,17.5vw,126px);letter-spacing:.035em;-webkit-text-stroke:1px rgba(241,244,255,.66);text-shadow:0 1px 0 #e4e5ff,0 2px 0 #b9bee3,0 4px 0 #7b85b5,0 7px 0 #46517d,0 11px 17px rgba(0,0,0,.72),0 0 26px rgba(142,116,242,.36)}
  .rayler-word-caption{font-size:6px;letter-spacing:.25em;bottom:0}
  .rayler-word-beam{width:100vw;height:150px;opacity:.46}
  .rayler-word-aura{opacity:.8}
}
@media(max-width:360px){.rayler-word-title{font-size:clamp(50px,16.2vw,58px);letter-spacing:.02em}.rayler-word-stage{height:196px}}
@media(pointer:coarse){.rayler-word-title:hover{filter:none;transform:rotateX(7deg) translateY(4px)}.rayler-word-title::after{display:none}.rayler-word-beam{opacity:.34}}
@media(prefers-reduced-motion:reduce){.rayler-word-title,.rayler-word-sweep,.rayler-word-caption{animation:none;transition:none}.rayler-word-title{opacity:1;transform:none;filter:none}.rayler-word-sweep{display:none}.rayler-word-caption{opacity:1}}
</style>
