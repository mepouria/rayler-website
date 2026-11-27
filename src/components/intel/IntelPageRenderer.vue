<template>
  <div class="intel-renderer" :class="{ 'intel-rendered-frame': true }">
    <div v-if="renderError" class="intel-renderer-error">محتوای این صفحه قابل نمایش نیست.</div>
    <div v-else ref="container" v-html="safeMarkup" />
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import DOMPurify from 'dompurify'
import { apiBase } from '../../api/client'
import { enhancePageVideos, type PageVideosHandle, type VideoAdCreative } from '../media/pageVideos'

type LegacyBlock = { type?: string; text?: string; url?: string; caption?: string; html?: string }
const props = defineProps<{ content?: string | null; /** Optional pre-roll ad for content-embedded videos. */ ad?: VideoAdCreative | null; adContextType?: string; adContextId?: string }>()
const container = ref<HTMLElement | null>(null)
let handle: PageVideosHandle | null = null
const parsed = computed<any>(() => {
  if (!props.content) return null
  try { return JSON.parse(props.content) } catch { return null }
})
const renderError = computed(() => Boolean(props.content) && !parsed.value)
function escapeHtml(value: unknown) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[char] || char))
}
function legacyMarkup(blocks: LegacyBlock[]) {
  return blocks.map((block) => {
    const text = escapeHtml(block.text || '')
    if (block.type === 'heading') return `<h2>${text}</h2>`
    if (block.type === 'paragraph') return `<p>${text.replace(/\n/g, '<br>')}</p>`
    if (block.type === 'quote') return `<blockquote>${text}</blockquote>`
    if (block.type === 'callout') return `<aside class="intel-callout">${text}</aside>`
    if (block.type === 'divider') return '<hr>'
    if (block.type === 'html') return String(block.html || '')
    if (block.type === 'image' && safeUrl(block.url)) return `<figure><img src="${escapeHtml(safeUrl(block.url))}" alt="${escapeHtml(block.caption || '')}"><figcaption>${escapeHtml(block.caption || '')}</figcaption></figure>`
    if (block.type === 'video' && safeUrl(block.url)) return `<figure><video controls playsinline preload="metadata" src="${escapeHtml(safeUrl(block.url))}"></video><figcaption>${escapeHtml(block.caption || '')}</figcaption></figure>`
    return ''
  }).join('\n')
}
function safeUrl(value?: string) {
  if (!value) return ''
  const raw = String(value).trim()
  if (raw.startsWith('/media/') || raw.startsWith('/media-assets/')) return raw
  try { const url = new URL(raw, window.location.origin); return ['http:', 'https:'].includes(url.protocol) ? url.href : '' } catch { return '' }
}
const safeMarkup = computed(() => {
  const data = parsed.value
  if (!data) return ''
  let html = ''
  let css = ''
  if (data.format === 'grapesjs') { html = String(data.html || ''); css = String(data.css || '') }
  else if (data.format === 'legacy' && Array.isArray(data.blocks)) { html = legacyMarkup(data.blocks); css = String(data.css || '') }
  else if (data.format === 'tiptap') { html = String(data.html || ''); css = String(data.css || '') }
  else if (Array.isArray(data)) html = legacyMarkup(data)
  else return ''
  const cleanHtml = DOMPurify.sanitize(html, { ADD_TAGS: ['style', 'video', 'source', 'figure', 'figcaption', 'u', 's', 'mark'], ADD_ATTR: ['controls', 'playsinline', 'preload', 'poster', 'data-intel-video', 'data-intel-callout'] })
  const cleanCss = css.replace(/@import[^;]+;?/gi, '').replace(/expression\s*\(/gi, '').replace(/javascript\s*:/gi, '')
  return `${cleanCss ? `<style>${cleanCss}</style>` : ''}${cleanHtml}`
})

// Upgrade raw <video> tags to the shared native Rayler player controls
// and attach the optional pre-roll ad whenever new markup lands.
function upgrade() {
  handle?.destroy()
  handle = null
  if (!container.value) return
  handle = enhancePageVideos(container.value, apiBase, {
    ad: props.ad || null,
    onAdView: (id) => {
      try { import('../../api/client').then(({ api, endpoints }) => api.post(endpoints.adView(id), { context_type: props.adContextType || 'page', context_id: props.adContextId })) } catch { /* best effort */ }
    },
    onAdClick: (id) => {
      try { import('../../api/client').then(({ api, endpoints }) => api.post(endpoints.adClick(id), { context_type: props.adContextType || 'page', context_id: props.adContextId })) } catch { /* best effort */ }
    },
  })
}
onMounted(upgrade)
watch(() => [safeMarkup.value, props.ad?.id], () => setTimeout(upgrade, 30))
onBeforeUnmount(() => { handle?.destroy(); handle = null })
</script>

<style scoped>
.intel-renderer{width:100%;min-width:0;flex-shrink:0;overflow:hidden;background:transparent;color:inherit}.intel-renderer :deep(p){margin:0 0 1.15em}.intel-renderer :deep(h1),.intel-renderer :deep(h2),.intel-renderer :deep(h3){margin:1.6em 0 .6em}.intel-renderer :deep(h1:first-child),.intel-renderer :deep(h2:first-child),.intel-renderer :deep(h3:first-child){margin-top:0}.intel-renderer :deep(img),.intel-renderer :deep(video){display:block;max-width:100%;height:auto}.intel-renderer :deep(video){width:100%;max-height:720px;background:#05080c;border-radius:14px}.intel-renderer :deep(figure){margin:1.5em 0}.intel-renderer :deep(figcaption){margin-top:8px;color:var(--muted);font-size:11px;text-align:center}.intel-renderer :deep(.intel-callout){padding:14px 17px;border-inline-start:3px solid #c8f169;border-radius:9px;background:#c8f1690d}.intel-renderer :deep(h1){font-size:clamp(27px,4vw,42px);line-height:1.35}.intel-renderer :deep(h2){font-size:clamp(22px,3vw,31px);line-height:1.45}.intel-renderer :deep(h3){font-size:18px}.intel-renderer :deep(ul),.intel-renderer :deep(ol){padding-inline-start:1.7em;line-height:2}.intel-renderer :deep(pre){padding:16px;border-radius:12px;background:#0a1018;color:#dce9f8;overflow:auto;direction:ltr;text-align:left}.intel-renderer :deep(code){font-family:ui-monospace,monospace}.intel-renderer :deep(blockquote){margin:1.4em 0;padding:12px 18px;border-inline-start:3px solid #c8f169;background:#ffffff06;border-radius:8px}.intel-renderer :deep(hr){border:0;border-top:1px solid var(--line);margin:2em 0}.intel-renderer :deep(table){width:100%;border-collapse:collapse;margin:1.4em 0}.intel-renderer :deep(td),.intel-renderer :deep(th){padding:9px 12px;border:1px solid rgba(190,205,225,.16);text-align:start}.intel-renderer :deep(th){background:rgba(200,241,105,.07)}.intel-renderer-error{padding:24px;text-align:center;color:#e7a0a0}
</style>
