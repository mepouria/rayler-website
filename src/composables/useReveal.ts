import type { Directive } from 'vue'

type RevealOptions = { delay?: number; y?: number; scale?: number; once?: boolean }

const optionsByElement = new WeakMap<HTMLElement, RevealOptions>()
let observer: IntersectionObserver | null = null

function prefersReduced(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function revealImmediately(el: HTMLElement) {
  el.classList.remove('reveal')
  el.classList.add('reveal-in')
}

function getObserver(): IntersectionObserver | null {
  if (typeof window === 'undefined' || !('IntersectionObserver' in window)) return null
  if (observer) return observer
  observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      const element = entry.target as HTMLElement
      const options = optionsByElement.get(element) || {}
      revealImmediately(element)
      if (options.once !== false) observer?.unobserve(element)
    }
  }, { threshold: 0.08, rootMargin: '0px 0px -7% 0px' })
  return observer
}

/**
 * Shared reveal observer. A single IntersectionObserver replaces the old
 * per-element GSAP ScrollTriggers, which were unnecessarily expensive on
 * long pages and low-powered devices. The same CSS transition is retained.
 */
export const vReveal: Directive<HTMLElement, RevealOptions | number | undefined> = {
  mounted(element, binding) {
    if (prefersReduced()) {
      revealImmediately(element)
      return
    }

    const raw = binding.value
    const options: RevealOptions = typeof raw === 'number' ? { delay: raw } : (raw || {})
    optionsByElement.set(element, options)
    if (options.delay) element.style.setProperty('--reveal-delay', `${Math.max(0, Math.round(options.delay))}ms`)
    if (options.y != null) element.style.setProperty('--reveal-y', `${options.y}px`)
    if (options.scale != null) element.style.setProperty('--reveal-scale', String(options.scale))

    const sharedObserver = getObserver()
    if (!sharedObserver) {
      revealImmediately(element)
      return
    }
    element.classList.add('reveal')
    sharedObserver.observe(element)
  },
  updated(element, binding) {
    if (binding.value === binding.oldValue) return
    const raw = binding.value
    const options: RevealOptions = typeof raw === 'number' ? { delay: raw } : (raw || {})
    optionsByElement.set(element, options)
  },
  unmounted(element) {
    observer?.unobserve(element)
    optionsByElement.delete(element)
  }
}
