import { onBeforeUnmount, onMounted } from 'vue'

export type GsapApi = typeof import('gsap').default
type ScrollTriggerApi = typeof import('gsap/ScrollTrigger').ScrollTrigger
type GsapModules = { gsap: GsapApi; ScrollTrigger: ScrollTriggerApi }

let modulesPromise: Promise<GsapModules> | null = null

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** Phones/tablets use the CSS/IntersectionObserver fallbacks and skip GSAP. */
export function isLightDevice(): boolean {
  if (typeof window === 'undefined') return true
  return window.matchMedia('(max-width: 980px)').matches || window.matchMedia('(pointer: coarse)').matches
}

/** Repeating ambient motion is intentionally disabled across the site. */
export function supportsAmbientMotion(): boolean {
  return !prefersReducedMotion() && !isLightDevice()
}

async function importGsapModules(): Promise<GsapModules> {
  if (!modulesPromise) {
    modulesPromise = Promise.all([import('gsap'), import('gsap/ScrollTrigger')]).then(([gsapModule, scrollModule]) => {
      const gsap = gsapModule.default
      const ScrollTrigger = scrollModule.ScrollTrigger
      gsap.registerPlugin(ScrollTrigger)
      return { gsap, ScrollTrigger }
    }).catch((error) => {
      modulesPromise = null
      throw error
    })
  }
  return modulesPromise
}

/** Optional lazy loader for a page that genuinely needs a GSAP timeline. */
export async function loadGsap(): Promise<GsapApi | null> {
  if (typeof window === 'undefined' || prefersReducedMotion() || isLightDevice()) return null
  try { return (await importGsapModules()).gsap } catch { return null }
}

/** Kept for compatibility; now preloads only when explicitly called. */
export function warmupGsap(): void {
  if (supportsAmbientMotion()) void importGsapModules().catch(() => {})
}

/**
 * Per-page isolated GSAP context, loaded only on capable desktop devices.
 * Mobile and reduced-motion users keep the CSS/IntersectionObserver fallback.
 */
export function useGsapMotion(
  getScope: () => Element | null,
  setup: (engine: GsapApi, scrollTrigger: ScrollTriggerApi | undefined) => void
): void {
  let context: { revert: () => void } | null = null
  let disposed = false

  onMounted(async () => {
    if (prefersReducedMotion() || isLightDevice()) return
    const scope = getScope()
    if (!scope) return
    try {
      const { gsap, ScrollTrigger } = await importGsapModules()
      if (disposed || !scope.isConnected) return
      document.documentElement.classList.add('gsap-active')
      context = gsap.context(() => setup(gsap, ScrollTrigger), scope)
      ScrollTrigger.refresh()
    } catch {
      // GSAP is progressive enhancement; the page remains fully usable in CSS.
    }
  })

  onBeforeUnmount(() => {
    disposed = true
    context?.revert()
    context = null
    document.documentElement.classList.remove('gsap-active')
  })
}

export function isReducedMotion(): boolean { return prefersReducedMotion() }
