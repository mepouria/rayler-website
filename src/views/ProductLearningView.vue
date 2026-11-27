<template>
  <section class="container section-block product-learning-page">
    <RouterLink :to="`/products/${encodeURIComponent(productCode)}`" class="learning-back"><ArrowRight :size="15"/> {{ $t('بازگشت به محصول') }}</RouterLink>

    <div v-if="loading" class="content-panel learning-loading"><Loader2 :size="18" class="spin"/> {{ $t('در حال دریافت...') }}</div>

    <template v-else-if="page">
      <header class="learning-hero content-panel">
        <span class="learning-hero-art">
          <img v-if="page.icon_url" :src="abs(page.icon_url)" alt=""/>
          <GraduationCap v-else :size="26"/>
        </span>
        <div class="learning-hero-copy">
          <span class="eyebrow">RAYLER LEARNING</span>
          <h1>{{ $t('آموزش') }} {{ page.product_name }}</h1>
          <p>{{ $t('آخرین به‌روزرسانی') }}: {{ formatDate(page.updated_at) }}</p>
        </div>
      </header>
      <section class="content-panel learning-body">
        <IntelPageRenderer v-if="lessonContent" :content="lessonContent" :ad="videoAd" ad-context-type="learning" :ad-context-id="productCode"/>
        <div v-else class="learning-empty">{{ $t('محتوای این صفحه هنوز تکمیل نشده است.') }}</div>
      </section>
    </template>

    <div v-else-if="denied" class="content-panel learning-denied">
      <Lock :size="26"/>
      <h2>{{ $t('دسترسی آموزش محدود است') }}</h2>
      <p>{{ $t('برای مشاهده آموزش این محصول باید لایسنس فعال داشته باشید.') }}</p>
      <RouterLink :to="`/products/${encodeURIComponent(productCode)}`" class="btn btn-primary btn-sm">{{ $t('مشاهده پلن‌های محصول') }}</RouterLink>
    </div>

    <div v-else class="content-panel learning-denied">
      <BookOpen :size="26"/>
      <h2>{{ $t('صفحه آموزشی موجود نیست') }}</h2>
      <p>{{ $t('هنوز صفحه آموزشی برای این محصول منتشر نشده است.') }}</p>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { ArrowRight, BookOpen, GraduationCap, Loader2, Lock } from 'lucide-vue-next'
import { api, apiBase, endpoints, formatDate } from '../api/client'
import { loadAds, type AdCreative } from '../composables/useAds'
import type { VideoAdCreative } from '../components/media/RaylerVideoPlayer.vue'
import IntelPageRenderer from '../components/intel/IntelPageRenderer.vue'

const route = useRoute()
const productCode = computed(() => String(route.params.code || ''))
const page = ref<any>(null)
const loading = ref(true)
const denied = ref(false)
const videoAd = ref<VideoAdCreative | null>(null)

/**
 * HTML-template contract: JSON payloads with format tiptap/grapesjs/legacy (or
 * a legacy block array) pass straight to IntelPageRenderer; a plain HTML body
 * is wrapped into the tiptap contract instead of being dropped. Lesson videos
 * inside the markup are upgraded to the Rayler player by the renderer.
 */
const lessonContent = computed(() => normalizePageContent(page.value?.blocks_json || page.value?.content || ''))

function normalizePageContent(raw: unknown): string {
  const text = String(raw ?? '').trim()
  if (!text) return ''
  try {
    const parsed = JSON.parse(text)
    if (parsed && typeof parsed === 'object') return text
  } catch { /* not JSON */ }
  return JSON.stringify({ format: 'tiptap', version: 2, html: text, css: '' })
}

function abs(url?: string | null) { return url ? (/^https?:/i.test(url) ? url : `${apiBase}${url}`) : '' }

async function load() {
  loading.value = true
  denied.value = false
  page.value = null
  try {
    const [lesson, creatives] = await Promise.all([
      api.get<any>(endpoints.productLearning(productCode.value)),
      loadAds('video', 'learning')
    ])
    page.value = lesson
    const selected = creatives.find((creative: AdCreative) => Boolean(creative.video_url || creative.image_url))
    videoAd.value = selected ? {
      id: selected.id,
      type: selected.video_url ? 'video' : 'image',
      video_url: selected.video_url,
      image_url: selected.image_url,
      target_url: selected.target_url,
      image_duration_seconds: selected.image_duration_seconds,
      skip_after_seconds: selected.skip_after_seconds
    } : null
  } catch (error: any) {
    if (error?.code === 'learning_license_required') denied.value = true
  } finally { loading.value = false }
}

onMounted(load)
watch(productCode, load)
</script>

<style scoped>
.product-learning-page{max-width:1020px}
.learning-back{display:inline-flex;align-items:center;gap:8px;color:#c8f169;font-size:11px;font-weight:800}
.learning-loading{display:flex;align-items:center;gap:10px;padding:34px;color:var(--muted)}
.learning-hero{display:flex;align-items:center;gap:18px;padding:26px;margin:16px 0}
.learning-hero-art{flex:none;display:grid;place-items:center;width:62px;height:62px;border:1px solid rgba(200,241,105,.28);border-radius:16px;background:rgba(200,241,105,.08);color:#c8f169}
.learning-hero-art img{width:34px;height:34px;object-fit:contain}
.learning-hero-copy .eyebrow{color:#c8f169;font-size:9.5px;font-weight:900;letter-spacing:.2em}
.learning-hero-copy h1{margin:8px 0 6px;font-size:clamp(20px,3vw,28px);color:#f2f5f9}
.learning-hero-copy p{margin:0;color:#8b98a9;font-size:10.5px}
.learning-body{padding:clamp(24px,5vw,54px);min-height:220px;color:#d5dce5;font-size:14px;line-height:2.3;overflow-wrap:anywhere}
.learning-empty,.learning-denied{display:flex;flex-direction:column;align-items:center;gap:10px;padding:46px 22px;color:#8b98a9;text-align:center}
.learning-denied h2{margin:0;color:#e8eef7;font-size:16px}
.learning-denied p{margin:0;font-size:11.5px;line-height:2}
.spin{animation:learning-spin 1s linear infinite}
@keyframes learning-spin{to{transform:rotate(360deg)}}
.learning-body:has(.intel-rendered-frame){overflow:hidden}
</style>
