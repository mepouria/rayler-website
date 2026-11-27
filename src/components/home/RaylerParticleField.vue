<template>
  <canvas ref="canvas" class="rayler-particle-field" aria-hidden="true" />
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

type Particle = {
  x: number
  y: number
  size: number
  alpha: number
  phase: number
  drift: number
  kind: 'star' | 'cloud'
  color: string
}

const canvas = ref<HTMLCanvasElement | null>(null)
const palette = ['#a18aff', '#6fd8e8', '#c9c7ed', '#ffffff']
let context: CanvasRenderingContext2D | null = null
let particles: Particle[] = []
let frame = 0
let width = 0
let height = 0
let pixelRatio = 1
let visible = true
let lastFrameAt = 0
let pointerX = 0
let pointerY = 0
let resizeObserver: ResizeObserver | null = null
let intersectionObserver: IntersectionObserver | null = null
let reducedMotion = false
let host: HTMLElement | null = null

function makeParticles() {
  const mobile = width < 680 || window.matchMedia('(pointer: coarse)').matches
  const starCount = mobile ? 48 : 118
  const cloudCount = mobile ? 120 : width < 1100 ? 230 : 390
  const next: Particle[] = []

  for (let i = 0; i < starCount; i += 1) {
    next.push({
      x: Math.random() * width,
      y: Math.random() * height,
      size: 0.35 + Math.random() * 0.9,
      alpha: 0.12 + Math.random() * 0.34,
      phase: Math.random() * Math.PI * 2,
      drift: 2 + Math.random() * 8,
      kind: 'star',
      color: palette[Math.floor(Math.random() * palette.length)]
    })
  }

  // A tapered, volumetric particle stream inspired by the reference motion.
  // It is deliberately drawn in 2D so the hero stays light on mobile GPUs.
  for (let i = 0; i < cloudCount; i += 1) {
    const depth = Math.random()
    const vertical = 0.08 + depth * 0.61
    const spread = width * (0.018 + depth * 0.34)
    next.push({
      x: width * 0.5 + (Math.random() * 2 - 1) * spread,
      y: height * vertical + (Math.random() - 0.5) * height * 0.035,
      size: 0.35 + Math.random() * (mobile ? 0.9 : 1.25),
      alpha: 0.12 + (1 - Math.abs(depth - 0.58)) * 0.3 + Math.random() * 0.16,
      phase: Math.random() * Math.PI * 2,
      drift: 1.5 + Math.random() * 10,
      kind: 'cloud',
      color: depth > 0.64 ? '#68d8df' : palette[Math.floor(Math.random() * 3)]
    })
  }
  particles = next
}

function paint(timestamp: number) {
  if (!context || !width || !height) return
  const ctx = context
  ctx.clearRect(0, 0, width, height)
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'

  const centerX = width * 0.5
  const glow = ctx.createRadialGradient(centerX, height * 0.43, 0, centerX, height * 0.43, width * 0.47)
  glow.addColorStop(0, 'rgba(104, 91, 196, 0.105)')
  glow.addColorStop(0.42, 'rgba(50, 126, 151, 0.055)')
  glow.addColorStop(1, 'rgba(8, 12, 24, 0)')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, width, height)

  const driftX = (pointerX - centerX) * 0.012
  const driftY = (pointerY - height * 0.45) * 0.008
  for (const particle of particles) {
    const wave = Math.sin(timestamp * (particle.kind === 'cloud' ? 0.00022 : 0.00012) + particle.phase)
    const x = particle.x + wave * particle.drift + driftX
    const y = particle.y + Math.cos(timestamp * 0.00016 + particle.phase) * (particle.kind === 'cloud' ? 4 : 9) + driftY
    const opacity = particle.alpha * (0.74 + (Math.sin(timestamp * 0.00075 + particle.phase) + 1) * 0.13)
    ctx.globalAlpha = opacity
    ctx.fillStyle = particle.color
    ctx.beginPath()
    ctx.arc(x, y, particle.size, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

function stop() {
  if (frame) cancelAnimationFrame(frame)
  frame = 0
}

function tick(timestamp: number) {
  frame = requestAnimationFrame(tick)
  const mobile = width < 680
  const frameInterval = mobile ? 44 : 31
  if (!visible || timestamp - lastFrameAt < frameInterval) return
  lastFrameAt = timestamp
  paint(timestamp)
}

function start() {
  stop()
  if (!visible) return
  if (reducedMotion) {
    paint(0)
    return
  }
  frame = requestAnimationFrame(tick)
}

function resize() {
  const element = canvas.value
  if (!element) return
  const rect = element.getBoundingClientRect()
  width = Math.max(1, rect.width)
  height = Math.max(1, rect.height)
  pixelRatio = Math.min(window.devicePixelRatio || 1, 1.35)
  element.width = Math.round(width * pixelRatio)
  element.height = Math.round(height * pixelRatio)
  context = element.getContext('2d', { alpha: true })
  context?.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
  makeParticles()
  paint(performance.now())
  start()
}

function onPointerMove(event: PointerEvent) {
  if (event.pointerType === 'touch') return
  const rect = canvas.value?.getBoundingClientRect()
  if (!rect) return
  pointerX = event.clientX - rect.left
  pointerY = event.clientY - rect.top
}

function onVisibilityChange() {
  visible = document.visibilityState === 'visible'
  start()
}

onMounted(() => {
  host = canvas.value?.parentElement ?? null
  reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  resize()
  canvas.value?.addEventListener('pointermove', onPointerMove, { passive: true })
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
    }, { threshold: 0.02 })
    intersectionObserver.observe(host)
  }
  document.addEventListener('visibilitychange', onVisibilityChange)
})

onBeforeUnmount(() => {
  stop()
  resizeObserver?.disconnect()
  intersectionObserver?.disconnect()
  canvas.value?.removeEventListener('pointermove', onPointerMove)
  window.removeEventListener('resize', resize)
  document.removeEventListener('visibilitychange', onVisibilityChange)
  context = null
  host = null
})
</script>
