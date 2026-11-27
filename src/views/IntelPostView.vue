<template>
  <article class="intel-post-page container view-stack">
    <RouterLink to="/intel" class="intel-back"><ArrowRight :size="15"/> {{ $t('بازگشت به Intel') }}</RouterLink>
    <div v-if="loading" class="content-panel intel-loading">{{ $t('در حال بارگذاری مطلب...') }}</div>
    <template v-else-if="post">
      <header class="intel-post-header">
        <span class="eyebrow">RAYLER INTEL</span>
        <h1>{{ post.title }}</h1>
        <div class="intel-post-publisher">
          <span class="intel-post-avatar"><img v-if="post.publisher?.avatar_url" :src="absoluteUrl(post.publisher.avatar_url)" alt=""/><b v-else>{{ publisherInitial }}</b></span>
          <div class="intel-post-who">
            <span class="intel-post-name">
              {{ post.publisher?.display_name || $t('تیم Rayler') }}
              <i v-if="post.publisher?.owner" class="role-chip owner" title="Owner">★</i>
              <i v-else-if="post.publisher?.superuser" class="role-chip superuser" title="Superuser">S</i>
              <i v-else-if="post.publisher?.admin" class="role-chip admin" title="Admin">A</i>
              <i v-if="post.publisher?.level != null" class="level-chip">Lv {{ post.publisher.level }}</i>
            </span>
            <div class="intel-post-meta">
              <time>{{ formatDate(post.published_at) }}</time>
              <span class="dot"/><span class="stat"><Eye :size="13"/>{{ formatNumber(post.views || 0) }} {{ $t('بازدید') }}</span>
              <span class="dot"/><span class="stat"><MessageCircle :size="13"/>{{ formatNumber(post.comments_count || 0) }} {{ $t('دیدگاه') }}</span>
              <LikeButton target-type="intel_post" :target-id="post.slug" />
            </div>
          </div>
        </div>
        <div v-if="post.games?.length" class="intel-post-games">
          <RouterLink v-for="game in post.games" :key="game.slug" class="intel-game-chip" :to="{ path: '/intel', query: { game: game.slug } }">
            <img v-if="game.icon_url" :src="absoluteUrl(game.icon_url)" alt=""/>{{ gameName(game) }}
          </RouterLink>
        </div>
      </header>

      <div v-if="post.cover_image_url" class="intel-post-cover"><img :src="absoluteUrl(post.cover_image_url)" :alt="post.title" @click="openLightbox(absoluteUrl(post.cover_image_url))"/></div>

      <section class="content-panel intel-post-body" @click="onBodyMediaClick">
        <IntelPageRenderer v-if="isVisualPage" :content="post.blocks_json || ''" :ad="videoAd" ad-context-type="intel_post" :ad-context-id="post.slug" />
        <template v-else-if="contentBlocks.length">
          <template v-for="(block,index) in contentBlocks" :key="index">
            <h2 v-if="block.type==='heading'">{{ block.text }}</h2>
            <p v-else-if="block.type==='paragraph'">{{ block.text }}</p>
            <blockquote v-else-if="block.type==='quote'">{{ block.text }}</blockquote>
            <aside v-else-if="block.type==='callout'" class="intel-post-callout">{{ block.text }}</aside>
            <figure v-else-if="block.type==='image' && safeMediaUrl(block.url)">
              <img :src="safeMediaUrl(block.url)" :alt="block.caption || post.title"/>
              <figcaption v-if="block.caption">{{ block.caption }}</figcaption>
            </figure>
            <figure v-else-if="block.type==='video' && safeMediaUrl(block.url)" class="intel-post-video">
              <RaylerVideoPlayer :src="safeMediaUrl(block.url)" :title="block.caption || post.title" :ad="videoAd" ad-context-type="intel_post" :ad-context-id="post.slug" @ad-view="trackVideoAdView" @ad-click="trackVideoAdClick"/>
              <figcaption v-if="block.caption">{{ block.caption }}</figcaption>
            </figure>
            <hr v-else-if="block.type==='divider'" />
          </template>
        </template>
        <div v-else v-html="renderMarkdownSafe(post.body || '')"></div>
      </section>

      <!-- Inline ad after the content; the view is attributed to this post for publisher payouts -->
      <AdBox v-if="inlineAd" :ad="inlineAd" context-type="intel_post" :context-id="post.slug" class="intel-inline-ad"/>

      <section class="content-panel intel-comments">
        <div class="intel-comments-head"><div><span class="eyebrow">INTEL COMMENTS</span><h2>{{ $t('دیدگاه‌ها') }}</h2></div><span class="count-orb">{{ formatNumber(post.comments?.length || 0) }}</span></div>
        <div v-if="!post.comments_enabled" class="intel-comment-note">{{ $t('ارسال دیدگاه برای این مطلب بسته شده است.') }}</div>
        <template v-else>
          <div v-if="post.comments?.length" class="intel-comment-list">
            <div v-for="comment in post.comments" :key="comment.id" class="intel-comment">
              <RouterLink :to="`/u/${comment.username}`" class="intel-comment-avatar">
                <img v-if="comment.avatar_url" :src="absoluteUrl(comment.avatar_url)" alt=""/><b v-else>{{ String(comment.author || 'R').slice(0,1) }}</b>
              </RouterLink>
              <div class="intel-comment-body">
                <div class="intel-comment-meta">
                  <RouterLink :to="`/u/${comment.username}`" class="author-link"><b>{{ comment.author }}</b></RouterLink>
                  <i v-if="comment.admin" class="role-chip" :class="{ owner: false }">A</i>
                  <i v-if="comment.level != null" class="level-chip">Lv {{ comment.level }}</i>
                  <GamificationBadges v-if="comment.gamification_badges?.length" :badges="comment.gamification_badges" />
                  <time>{{ formatDate(comment.created_at) }}</time>
                </div>
                <p>{{ comment.body }}</p>
                <LikeButton v-if="comment.status === 'approved' || comment.approved === true" target-type="intel_comment" :target-id="comment.id" compact />
              </div>
            </div>
          </div>
          <div v-else class="intel-comment-note">{{ $t('هنوز دیدگاهی برای این مطلب ثبت نشده است.') }}</div>

          <form v-if="auth.isAuthenticated" class="intel-comment-form" @submit.prevent="submitComment">
            <label>{{ $t('دیدگاه شما') }}</label>
            <textarea v-model.trim="commentBody" class="form-control" rows="4" maxlength="3000" :placeholder="$t('نظر یا پرسش خود را بنویسید...')"/>
            <div class="intel-comment-submit">
              <small>{{ $t('دیدگاه‌ها ممکن است پیش از نمایش نیاز به تایید مدیر داشته باشند.') }}</small>
              <button class="btn btn-primary" :disabled="submitting || commentBody.length < 2">{{ submitting ? $t('در حال ارسال...') : $t('ارسال دیدگاه') }} <Send :size="14"/></button>
            </div>
          </form>
          <div v-else class="intel-login-prompt">
            <span>{{ $t('برای ارسال دیدگاه وارد حساب خود شوید.') }}</span>
            <RouterLink :to="{name:'login',query:{next:route.fullPath}}" class="btn btn-outline btn-sm">{{ $t('ورود') }}</RouterLink>
          </div>
        </template>
      </section>
    </template>
    <div v-else class="content-panel intel-loading"><h2>{{ $t('مطلب پیدا نشد') }}</h2><RouterLink to="/intel" class="btn btn-primary">{{ $t('مشاهده Intel') }}</RouterLink></div>

    <MediaLightbox :open="!!lightboxUrl" :url="lightboxUrl || ''" kind="image" @close="lightboxUrl = null"/>
  </article>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { ArrowRight, Eye, MessageCircle, Send } from 'lucide-vue-next'
import { api, apiBase, endpoints, formatDate, notify } from '../api/client'
import { useAuthStore } from '../stores/auth'
import { renderMarkdownSafe } from '../utils/newsMarkdown'
import { locale, t } from '../i18n'
import IntelPageRenderer from '../components/intel/IntelPageRenderer.vue'
import GamificationBadges from '../components/gamification/GamificationBadges.vue'
import LikeButton from '../components/interactions/LikeButton.vue'
import RaylerVideoPlayer from '../components/media/RaylerVideoPlayer.vue'
import MediaLightbox from '../components/support/MediaLightbox.vue'
import AdBox from '../components/ads/AdBox.vue'
import { loadAds, type AdCreative } from '../composables/useAds'

/* The player's exported pre-roll creative type. */
import type { VideoAdCreative } from '../components/media/RaylerVideoPlayer.vue'

const route = useRoute()
const auth = useAuthStore()
const post = ref<any>(null)
const loading = ref(true)
const submitting = ref(false)
const commentBody = ref('')
const lightboxUrl = ref<string | null>(null)

/* Ads: a video pre-roll creative for every embedded player + one inline ad after the body.
   Loaded once per mount; every view/click is attributed to this exact post. */
const videoAd = ref<VideoAdCreative | null>(null)
const inlineAd = ref<AdCreative | null>(null)
let adsLoaded = false

async function fetchAds() {
  if (adsLoaded) return
  adsLoaded = true
  const [videoItems, inlineData] = await Promise.all([
    loadAds('video', 'intel'),
    api.get<any>(endpoints.ads('intel_inline', 'intel')).catch(() => null)
  ])
  const raw: any = videoItems[0] ?? null
  videoAd.value = raw && raw.target_url
    ? {
        id: Number(raw.id),
        type: raw.video_url ? 'video' : 'image',
        image_url: raw.image_url ?? null,
        video_url: raw.video_url ?? null,
        target_url: String(raw.target_url),
        image_duration_seconds: raw.image_duration_seconds ?? null,
        skip_after_seconds: raw.skip_after_seconds ?? null
      }
    : null
  inlineAd.value = inlineData?.items?.[0] || null
}

function adContext(): { context_type: string, context_id: string } {
  return { context_type: 'intel_post', context_id: String(post.value?.slug || '') }
}

function trackVideoAdView(adId: number) {
  api.post(endpoints.adView(adId), adContext()).catch(() => { /* tracking is best-effort */ })
}

function trackVideoAdClick(adId: number) {
  api.post(endpoints.adClick(adId), adContext()).catch(() => { /* tracking is best-effort */ })
}

const parsedContent = computed(() => { try { return JSON.parse(post.value?.blocks_json || '[]') } catch { return null } })
const isVisualPage = computed(() => parsedContent.value?.format === 'grapesjs' || parsedContent.value?.format === 'legacy' || parsedContent.value?.format === 'tiptap')
const contentBlocks = computed(() => Array.isArray(parsedContent.value) ? parsedContent.value : [])
const publisherInitial = computed(() => String(post.value?.publisher?.display_name || post.value?.publisher?.username || 'R').charAt(0).toUpperCase())

function safeMediaUrl(value: string | undefined) {
  if (!value) return ''
  const raw = String(value).trim()
  if (raw.startsWith('/media/') || raw.startsWith('/media-assets/')) return `${apiBase}${raw}`
  try { const url = new URL(raw); return ['http:', 'https:'].includes(url.protocol) ? url.href : '' } catch { return '' }
}
function absoluteUrl(url?: string | null) {
  if (!url) return ''
  return /^https?:/i.test(url) ? url : `${apiBase}${url}`
}
function openLightbox(url: string) { lightboxUrl.value = url }
/* Event delegation: every content image (renderer markup, legacy blocks, markdown body)
   opens the lightbox on click. Player posters and ad creatives are excluded. */
function onBodyMediaClick(event: MouseEvent) {
  const target = event.target as HTMLElement | null
  if (!(target instanceof HTMLImageElement)) return
  if (target.closest('.rayler-player, .rayler-inline-player') || target.closest('.rl-ad-box') || target.closest('a')) return
  const src = target.getAttribute('src') || ''
  if (src) openLightbox(absoluteUrl(src))
}
function gameName(game: any) {
  return locale.value === 'fa' ? (game.name_fa || game.nameFa || game.name_en || game.nameEn) : (game.name_en || game.nameEn || game.name_fa || game.nameFa)
}
function formatNumber(value: number) {
  return new Intl.NumberFormat(locale.value === 'fa' ? 'fa-IR' : 'en-US').format(Number(value ?? 0))
}

async function load() {
  loading.value = true
  try { post.value = await api.get(`/v1/news/${encodeURIComponent(String(route.params.slug))}`) }
  catch { post.value = null }
  finally { loading.value = false }
}

async function submitComment() {
  if (!commentBody.value || submitting.value || !post.value) return
  submitting.value = true
  try {
    const result = await api.post<any>(`/v1/news/${encodeURIComponent(post.value.slug)}/comments`, { body: commentBody.value })
    commentBody.value = ''
    notify(result?.message === 'news_comment_waiting_approval' ? t('دیدگاه شما ثبت شد و پس از تایید مدیر نمایش داده می‌شود.') : t('دیدگاه منتشر شد.'))
    await load()
  } catch (error: any) { notify(error.message, 'error') }
  finally { submitting.value = false }
}

onMounted(() => { load(); fetchAds() })
watch(() => route.params.slug, load)
</script>

<style scoped>
.intel-post-page{max-width:980px;padding-top:20px}
.intel-back{display:inline-flex;align-items:center;gap:8px;color:#c8f169;font-size:11px;font-weight:800}
.intel-post-header{max-width:860px;margin:20px 0 0;text-align:start}
.intel-post-header h1{font-size:clamp(26px,4vw,42px);line-height:1.6;margin:12px 0;letter-spacing:-1px;color:#f2f5f9}
.intel-post-publisher{display:flex;align-items:center;justify-content:flex-start;gap:12px}
.intel-post-avatar{width:46px;height:46px;border-radius:14px;overflow:hidden;display:grid;place-items:center;border:1px solid rgba(200,241,105,.3);background:rgba(200,241,105,.09);color:#c8f169;font-weight:900}
.intel-post-avatar img{width:100%;height:100%;object-fit:cover}
.intel-post-who{display:grid;gap:4px;text-align:start}
.intel-post-name{display:inline-flex;align-items:center;gap:7px;color:#e8eef7;font-size:12.5px;font-weight:800}
.role-chip{display:grid;place-items:center;min-width:17px;height:17px;padding:0 3px;border-radius:5px;background:rgba(200,241,105,.16);color:#d8f5a4;font-size:9px;font-weight:900;font-style:normal}
.role-chip.superuser{background:rgba(142,214,231,.16);color:#8ed6e7}
.role-chip.owner{background:linear-gradient(135deg,#e7bd7a,#d7a84c);color:#241a05}
.level-chip{display:inline-flex;align-items:center;padding:2px 7px;border-radius:6px;border:1px solid rgba(190,205,225,.2);background:rgba(255,255,255,.04);color:#9aa8b9;font-size:9px;font-weight:900;font-style:normal;direction:ltr}
.intel-post-meta{display:flex;align-items:center;gap:9px;flex-wrap:wrap;color:#7d8ea1;font-size:9.5px;font-weight:700}
.intel-post-meta .stat{display:inline-flex;align-items:center;gap:5px}
.intel-post-meta .dot{width:3px;height:3px;border-radius:50%;background:rgba(190,205,225,.3)}
.intel-post-games{display:flex;align-items:center;justify-content:flex-start;gap:7px;flex-wrap:wrap;margin-top:14px}
.intel-game-chip{display:inline-flex;align-items:center;gap:6px;padding:5px 10px;border:1px solid rgba(190,205,225,.16);border-radius:9px;background:rgba(255,255,255,.03);color:#9aa8b9;font-size:10px;font-weight:800;transition:border-color .16s,color .16s}
.intel-game-chip:hover{border-color:rgba(200,241,105,.4);color:#d8f5a4}
.intel-game-chip img{width:14px;height:14px;object-fit:contain}
.intel-post-cover{height:min(440px,55vw);min-height:200px;overflow:hidden;border:1px solid var(--line);border-radius:20px;cursor:zoom-in}
.intel-post-cover img{width:100%;height:100%;object-fit:cover}
.intel-post-body{padding:clamp(22px,5vw,48px);color:#d5dce5;font-size:14px;line-height:2.3;overflow-wrap:anywhere}
.intel-post-body h2{font-size:clamp(20px,3vw,28px);line-height:1.5;color:#f0f3f7;margin:1.8em 0 .6em}
.intel-post-body p{white-space:pre-wrap;margin:0 0 1.2em}
.intel-post-body blockquote,.intel-post-callout{margin:1.5em 0;padding:15px 18px;border-inline-start:3px solid #c8f169;background:rgba(200,241,105,.06);border-radius:10px}
.intel-post-body figure{margin:1.5em 0}
.intel-post-body figure img{display:block;width:100%;max-height:600px;object-fit:contain;border-radius:13px;background:#07080a;cursor:zoom-in}
.intel-post-body figcaption{margin-top:8px;text-align:center;color:var(--muted);font-size:11px}
.intel-post-body hr{border:0;border-top:1px solid var(--line);margin:2em 0}
.intel-post-body :deep(img){cursor:zoom-in}
.intel-inline-ad{margin:0}
.intel-comments{padding:25px}
.intel-comments-head{display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid var(--line);padding-bottom:16px}
.intel-comments-head h2{margin:5px 0 0;font-size:22px}
.count-orb{display:grid;place-items:center;min-width:34px;height:34px;border-radius:10px;background:rgba(200,241,105,.1);color:#c8f169;font-weight:900}
.intel-comment-list{display:grid;gap:18px;padding:22px 0}
.intel-comment{display:grid;grid-template-columns:40px minmax(0,1fr);gap:12px}
.intel-comment-avatar{width:40px;height:40px;border-radius:13px;display:grid;place-items:center;overflow:hidden;background:rgba(200,241,105,.12);border:1px solid rgba(200,241,105,.2);color:#c8f169;font-weight:900}
.intel-comment-avatar img{width:100%;height:100%;object-fit:cover}
.intel-comment-meta{display:flex;gap:9px;align-items:center;flex-wrap:wrap}
.intel-comment-meta .author-link b{font-size:11px;color:#e8eef7}
.intel-comment-meta time{font-size:9px;color:var(--muted)}
.intel-comment-body p{margin:7px 0;color:#bdc7d4;font-size:12px;white-space:pre-wrap;line-height:2}
.intel-comment-note{padding:20px 0;color:var(--muted);font-size:11px}
.intel-comment-form{display:grid;gap:10px;border-top:1px solid var(--line);padding-top:20px}
.intel-comment-form label{font-size:11px;font-weight:800}
.intel-comment-submit{display:flex;align-items:center;justify-content:space-between;gap:12px}
.intel-comment-submit small{font-size:9px;color:var(--muted)}
.intel-login-prompt{display:flex;align-items:center;justify-content:space-between;gap:15px;margin-top:18px;padding:14px;border-radius:12px;background:rgba(255,255,255,.025);color:var(--muted);font-size:11px}
.intel-loading{padding:45px;text-align:center;color:var(--muted)}
@media(max-width:600px){
  .intel-comments{padding:18px}
  .intel-post-header h1{font-size:26px}
  .intel-comment-submit,.intel-login-prompt{align-items:stretch;flex-direction:column}
  .intel-comment-submit .btn{width:100%}
}
.intel-post-body:has(.intel-rendered-frame){overflow:hidden}
</style>
