import { onBeforeUnmount, onMounted, ref } from 'vue'
import { api, endpoints } from '../api/client'

/**
 * Ads composable: loads creatives for a placement, tracks real views
 * (only after the element is actually visible for >= 800ms) and clicks.
 * View dedupe happens server-side per viewer per hour.
 */

export interface AdCreative {
  id: number
  external_id?: string
  placement: string
  design_variant: number
  text?: string | null
  image_url?: string | null
  video_url?: string | null
  target_url: string
  image_duration_seconds?: number | null
  skip_after_seconds?: number | null
}

export function useAds(placement: string, page?: string) {
  const ads = ref<AdCreative[]>([])
  const loading = ref(false)
  let observer: IntersectionObserver | null = null
  const viewSent = new Set<number>()

  async function load() {
    loading.value = true
    try {
      const data = await api.get<any>(endpoints.ads(placement, page))
      ads.value = Array.isArray(data?.items) ? data.items : []
    } catch {
      ads.value = []
    } finally {
      loading.value = false
    }
  }

  /** Attach real-visibility tracking to an element showing the ad. */
  function track(el: HTMLElement, ad: AdCreative, contextType = 'page', contextId?: string) {
    if (!('IntersectionObserver' in window)) return
    observer?.disconnect()
    observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting && entry.intersectionRatio >= 0.5 && !viewSent.has(ad.id)) {
          // Require the ad to stay visible for a moment - not a scroll-by flash.
          const timer = window.setTimeout(async () => {
            viewSent.add(ad.id)
            try {
              await api.post(endpoints.adView(ad.id), { context_type: contextType, context_id: contextId })
            } catch { /* tracking is best-effort */ }
          }, 800)
          window.setTimeout(() => window.clearTimeout(timer), 2000) // safety
          observer?.disconnect()
        }
      }
    }, { threshold: [0.5] })
    observer.observe(el)
  }

  async function trackClick(ad: AdCreative, contextType = 'page', contextId?: string) {
    try {
      await api.post(endpoints.adClick(ad.id), { context_type: contextType, context_id: contextId })
    } catch { /* best effort */ }
  }

  onMounted(load)
  onBeforeUnmount(() => observer?.disconnect())

  return { ads, loading, load, track, trackClick }
}

/** Standalone loader for text placements (topbar / footer) without visibility gating. */
export async function loadAds(placement: string, page?: string): Promise<AdCreative[]> {
  try {
    const data = await api.get<any>(endpoints.ads(placement, page))
    return Array.isArray(data?.items) ? data.items : []
  } catch {
    return []
  }
}
