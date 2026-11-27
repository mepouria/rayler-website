import { onMounted, onUnmounted, type Ref } from 'vue'

/**
 * Global parallax engine.
 * On capable desktop layouts it writes CSS custom properties for subtle depth.
 * Touch/light devices keep static positions and do not get a scroll listener.
 *
 * Vars written:
 *   --page-parallax : raw scroll offset in px (0 → positive while scrolling down)
 *   --mx / --my     : normalized pointer position, -1 … 1 (0 = center)
 *
 * Fully disabled when the user prefers reduced motion.
 */
export function useParallax(target: Ref<HTMLElement | null | undefined> | HTMLElement | null = null, options: { mouse?: boolean } = {}) {
  const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  // Root custom-property writes on every scroll are skipped for mobile/tablet.
  // Desktop pointer tracking is also optional and disabled by the app shell.
  const coarse = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches
  const light = typeof window !== 'undefined' && window.matchMedia('(max-width: 980px)').matches
  // Scroll-linked root style writes cost a layout/style pass on every scroll.
  // On touch/mobile layouts the decorative layers use their static positions.
  if (reduced || coarse || light) return () => {}

  let raf = 0
  let lastScrollY = window.scrollY
  let mx = 0
  let my = 0

  const root = (): HTMLElement | null => {
    if (target instanceof HTMLElement) return target
    const el = (target as Ref<HTMLElement | null> | null)?.value
    return el || document.documentElement
  }

  const write = () => {
    raf = 0
    const el = root()
    if (!el) return
    el.style.setProperty('--page-parallax', `${Math.round(lastScrollY)}px`)
    el.style.setProperty('--mx', mx.toFixed(3))
    el.style.setProperty('--my', my.toFixed(3))
  }

  const schedule = () => {
    if (!raf) raf = window.requestAnimationFrame(write)
  }

  const onScroll = () => {
    lastScrollY = window.scrollY
    schedule()
  }

  const onPointer = (event: PointerEvent) => {
    mx = (event.clientX / window.innerWidth) * 2 - 1
    my = (event.clientY / window.innerHeight) * 2 - 1
    schedule()
  }

  onMounted(() => {
    window.addEventListener('scroll', onScroll, { passive: true })
    if (options.mouse !== false && !coarse) window.addEventListener('pointermove', onPointer, { passive: true })
    write()
  })

  onUnmounted(() => {
    if (raf) window.cancelAnimationFrame(raf)
    window.removeEventListener('scroll', onScroll)
    window.removeEventListener('pointermove', onPointer)
  })

  return schedule
}
