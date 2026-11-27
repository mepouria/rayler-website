<template>
  <canvas ref="canvas" class="rayler-word-particles" aria-hidden="true" />
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

type WordParticle = {
  x: number
  y: number
  size: number
  alpha: number
  phase: number
  depth: number
  color: string
}

const canvas = ref<HTMLCanvasElement | null>(null)
const colors = ['#b4a4ff', '#9c91ed', '#8ca5e8', '#75cbdc', '#72e0e2']
let ctx: CanvasRenderingContext2D | null = null
let particles: WordParticle[] = []
let ambient: WordParticle[] = []
let raf = 0
let width = 0
let height = 0
let ratio = 1
let lastFrame = 0
let visible = true
let reducedMotion = false
let resizeObserver: ResizeObserver | null = null
let intersectionObserver: IntersectionObserver | null = null

function colorAt(x: number) {
  const t = Math.max(0, Math.min(0.999, x / Math.max(1, width)))
  return colors[Math.floor(t * (colors.length - 1))]
}

function buildWord(): boolean {
  const element = canvas.value
  if (!element || !width || !height) return false

  const mask = document.createElement('canvas')
  mask.width = Math.max(1, Math.round(width * ratio))
  mask.height = Math.max(1, Math.round(height * ratio))
  const maskCtx = mask.getContext('2d', { willReadFrequently: true })
  if (!maskCtx) return false

  maskCtx.setTransform(ratio, 0, 0, ratio, 0, 0)
  maskCtx.clearRect(0, 0, width, height)
  const style = getComputedStyle(element.parentElement || element)
  const fontSize = Number.parseFloat(style.fontSize) || Math.min(height * 0.9, 210)
  maskCtx.font = `900 ${fontSize}px Impact, Haettenschweiler, "Arial Narrow Bold", system-ui, sans-serif`
  maskCtx.textAlign = 'center'
  maskCtx.textBaseline = 'middle'
  maskCtx.fillStyle = '#fff'
  const measured = maskCtx.measureText('RAYLER').width
  const scaleX = Math.min(1, (width * 0.97) / Math.max(1, measured))
  maskCtx.save()
  maskCtx.translate(width / 2, height / 2)
  maskCtx.scale(scaleX, 0.92)
  maskCtx.fillText('RAYLER', 0, 0)
  maskCtx.restore()

  const pixels = maskCtx.getImageData(0, 0, mask.width, mask.height).data
  const step = width < 680 ? 2 : 3
  const candidates: Array<{ x: number; y: number; alpha: number }> = []
  for (let py = 0; py < mask.height; py += step) {
    for (let px = 0; px < mask.width; px += step) {
      const alpha = pixels[(py * mask.width + px) * 4 + 3]
      if (alpha > 105) candidates.push({ x: px / ratio, y: py / ratio, alpha: alpha / 255 })
    }
  }

  // Keep the word dense enough to read, while bounding the GPU/CPU work on phones.
  const maxPoints = width < 680 ? 1400 : 4200
  for (let i = candidates.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[candidates[i], candidates[j]] = [candidates[j], candidates[i]]
  }
  const chosen = candidates.slice(0, maxPoints)
  particles = chosen.map((point) => ({
    x: point.x,
    y: point.y,
    size: 0.42 + Math.random() * (width < 680 ? 0.8 : 1.15),
    alpha: 0.35 + point.alpha * 0.58,
    phase: Math.random() * Math.PI * 2,
    depth: 0.25 + Math.random() * 0.75,
    color: colorAt(point.x)
  }))

  const ambientCount = width < 680 ? 72 : 190
  ambient = Array.from({ length: ambientCount }, () => {
    const side = Math.random() < 0.5 ? -1 : 1
    const spread = width * (0.018 + Math.random() * 0.12)
    return {
      x: width / 2 + side * (width * 0.34 + Math.random() * spread),
      y: height * (0.16 + Math.random() * 0.7),
      size: 0.3 + Math.random() * 1.15,
      alpha: 0.08 + Math.random() * 0.26,
      phase: Math.random() * Math.PI * 2,
      depth: Math.random(),
      color: colors[Math.floor(Math.random() * colors.length)]
    }
  })
  return particles.length > 0
}

function paint(time: number) {
  if (!ctx || !width || !height) return
  ctx.clearRect(0, 0, width, height)

  const halo = ctx.createRadialGradient(width * 0.48, height * 0.5, 0, width * 0.48, height * 0.5, width * 0.5)
  halo.addColorStop(0, 'rgba(111, 93, 202, .14)')
  halo.addColorStop(0.56, 'rgba(56, 125, 160, .045)')
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)')
  ctx.fillStyle = halo
  ctx.fillRect(0, 0, width, height)

  // Loose particles around the glyph give the word a soft, dissolving edge.
  ctx.globalCompositeOperation = 'lighter'
  for (const p of ambient) {
    const wave = Math.sin(time * 0.0003 + p.phase)
    ctx.globalAlpha = p.alpha * (0.65 + (wave + 1) * 0.18)
    ctx.fillStyle = p.color
    ctx.beginPath()
    ctx.arc(p.x + wave * 6, p.y + Math.cos(time * 0.00022 + p.phase) * 5, p.size, 0, Math.PI * 2)
    ctx.fill()
  }

  // Draw two faint offset layers first: they create a restrained volumetric extrusion.
  for (const layer of [1, 0]) {
    for (const p of particles) {
      const wave = Math.sin(time * 0.00032 + p.phase)
      const floatX = wave * (0.8 + p.depth * 1.7)
      const floatY = Math.cos(time * 0.00024 + p.phase) * (0.55 + p.depth * 1.15)
      const x = p.x + floatX
      const y = p.y + floatY + layer * (3 + p.depth * 5)
      ctx.globalAlpha = p.alpha * (layer ? 0.14 : 0.86)
      ctx.fillStyle = layer ? '#7d70c7' : p.color
      ctx.beginPath()
      ctx.arc(x, y, p.size * (layer ? 1.12 : 1), 0, Math.PI * 2)
      ctx.fill()
    }
  }
  ctx.globalAlpha = 1
  ctx.globalCompositeOperation = 'source-over'
}

function stop() {
  if (raf) cancelAnimationFrame(raf)
  raf = 0
}

function tick(time: number) {
  raf = requestAnimationFrame(tick)
  const interval = width < 680 ? 42 : 32
  if (!visible || time - lastFrame < interval) return
  lastFrame = time
  paint(time)
}

function start() {
  stop()
  if (!visible) return
  if (reducedMotion) {
    paint(0)
    return
  }
  raf = requestAnimationFrame(tick)
}

function resize() {
  const element = canvas.value
  if (!element) return
  const rect = element.getBoundingClientRect()
  width = Math.max(1, rect.width)
  height = Math.max(1, rect.height)
  ratio = Math.min(window.devicePixelRatio || 1, 1.25)
  element.width = Math.round(width * ratio)
  element.height = Math.round(height * ratio)
  ctx = element.getContext('2d', { alpha: true })
  ctx?.setTransform(ratio, 0, 0, ratio, 0, 0)
  const particleReady = Boolean(ctx && buildWord())
  element.parentElement?.classList.toggle('rayler-particle-ready', particleReady)
  paint(performance.now())
  start()
}

function onVisibilityChange() {
  visible = document.visibilityState === 'visible'
  start()
}

onMounted(() => {
  const host = canvas.value?.parentElement
  reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  resize()
  if (host && 'ResizeObserver' in window) {
    resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(host)
  } else {
    window.addEventListener('resize', resize, { passive: true })
  }
  if (host && 'IntersectionObserver' in window) {
    intersectionObserver = new IntersectionObserver((entries) => {
      visible = entries[0]?.isIntersecting ?? true
      start()
    }, { threshold: 0.01 })
    intersectionObserver.observe(host)
  }
  document.addEventListener('visibilitychange', onVisibilityChange)
})

onBeforeUnmount(() => {
  stop()
  resizeObserver?.disconnect()
  intersectionObserver?.disconnect()
  window.removeEventListener('resize', resize)
  document.removeEventListener('visibilitychange', onVisibilityChange)
  canvas.value?.parentElement?.classList.remove('rayler-particle-ready')
  ctx = null
})
</script>
