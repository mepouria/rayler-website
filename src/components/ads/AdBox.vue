<template>
  <!--
    AdBox: a pretty, non-intrusive advertising box for content pages.
    - 4 design variants (the campaign decides; override with "variant" prop)
    - always carries the "تبلیغ" badge so users know it's an ad
    - real visibility tracking: a view counts only after the box is truly
      seen (>= 50% visible for 800ms); clicks are debounced server-side
    - renders nothing when there is no creative
  -->
  <a
    v-if="ad"
    ref="box"
    :href="ad.target_url"
    target="_blank"
    rel="noopener sponsored"
    class="rl-ad-box"
    :class="`rl-ad-variant-${variant}`"
    @click="onClick"
  >
    <span class="rl-ad-badge">{{ t('تبلیغ') }}</span>
    <img v-if="ad.image_url" :src="imageUrl" :alt="t('تبلیغ')" loading="lazy">
    <div v-if="caption || ad.text" class="rl-ad-box-caption">{{ caption || ad.text }}</div>
  </a>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { apiBase } from '../../api/client'
import { t } from '../../i18n'
import type { AdCreative } from '../../composables/useAds'

const props = withDefaults(defineProps<{
  /** The creative to render (null = no ad, box stays hidden). */
  ad?: AdCreative | null
  /** Attribution context (e.g. "intel_post" + slug) for publisher payouts. */
  contextType?: string
  contextId?: string
  /** Force a design variant (1..4); 0 = use the campaign's own. */
  variant?: number
  caption?: string
}>(), { ad: null, contextType: 'page', contextId: undefined, variant: 0, caption: '' })

const box = ref<HTMLElement | null>(null)
let observer: IntersectionObserver | null = null
let viewTimer: number | null = null
const viewSent = new Set<number>()

const variant = computed(() => props.variant || props.ad?.design_variant || 1)

const imageUrl = computed(() => {
  const raw = props.ad?.image_url || ''
  if (raw.startsWith('/media/') || raw.startsWith('/media-assets/')) return `${apiBase}${raw}`
  return raw
})

function watchCreative() {
  observer?.disconnect()
  observer = null
  if (viewTimer !== null) window.clearTimeout(viewTimer)
  viewTimer = null
  if (!props.ad || !box.value || viewSent.has(props.ad.id)) return
  if (!('IntersectionObserver' in window)) return
  const adId = props.ad.id
  observer = new IntersectionObserver((entries) => {
    const entry = entries[0]
    const visible = Boolean(entry?.isIntersecting && entry.intersectionRatio >= 0.5)
    if (!visible) {
      if (viewTimer !== null) window.clearTimeout(viewTimer)
      viewTimer = null
      return
    }
    if (viewTimer !== null || viewSent.has(adId)) return
    viewTimer = window.setTimeout(async () => {
      viewTimer = null
      if (viewSent.has(adId)) return
      viewSent.add(adId)
      observer?.disconnect()
      try {
        const { api, endpoints } = await import('../../api/client')
        await api.post(endpoints.adView(adId), { context_type: props.contextType, context_id: props.contextId })
      } catch { /* tracking is best-effort */ }
    }, 800)
  }, { threshold: [0, 0.5, 1] })
  observer.observe(box.value)
}

async function onClick() {
  if (!props.ad) return
  try {
    const { api, endpoints } = await import('../../api/client')
    await api.post(endpoints.adClick(props.ad.id), { context_type: props.contextType, context_id: props.contextId })
  } catch { /* best effort */ }
}

onMounted(watchCreative)
watch(() => props.ad, watchCreative)
onBeforeUnmount(() => { observer?.disconnect(); if (viewTimer !== null) window.clearTimeout(viewTimer) })
</script>
