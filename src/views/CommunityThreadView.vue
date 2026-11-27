<template>
  <div class="view-stack container community-thread-page">
    <RouterLink to="/community" class="back-link"><ArrowRight :size="16" /> {{ $t('بازگشت به جامعه') }}</RouterLink>

    <div v-if="loading" class="content-panel skeleton-panel thread-skeleton-panel" />

    <template v-else-if="thread">
      <div class="ct-layout">
        <!-- LEFT: author identity rail (narrow aside on desktop, single column on phones) -->
        <aside class="ct-rail">
          <div class="content-panel ct-author-card">
            <div class="cta-banner" :class="authorBannerClass"><span class="cta-banner-grid" aria-hidden="true" /></div>
            <div class="cta-head">
              <span class="cta-avatar-wrap">
                <RouterLink :to="authorRoute" class="cta-avatar">
                  <img v-if="author?.avatarUrl" :src="abs(author.avatarUrl)" alt="">
                  <span v-else class="cta-avatar-fallback">{{ authorInitial }}</span>
                </RouterLink>
                <ProfileFrame v-if="authorFrameKey" :frame-key="authorFrameKey" />
              </span>
              <div class="cta-names">
                <RouterLink :to="authorRoute" class="cta-name">
                  <b>{{ author?.displayName || author?.username }}</b>
                  <BadgeCheck v-if="authorVerified" class="cta-verified" :size="14" :title="$t('حساب تاییدشده')" />
                </RouterLink>
                <small dir="ltr">@{{ author?.username || '—' }}</small>
              </div>
              <span v-if="authorProfileVisible" class="cta-crest" :title="authorRankLabel">
                <RankCrest :rank="authorRankLabel" :index="authorRankIndex" :level="authorLevel ?? 1" />
              </span>
            </div>
            <div class="cta-chips">
              <span v-if="author?.owner" class="cta-role is-owner" :title="$t('مالک')"><Crown :size="12" /></span>
              <span v-else-if="author?.superuser" class="cta-role is-super" :title="$t('ابرمدیر')"><Shield :size="12" /></span>
              <span v-else-if="author?.admin" class="cta-role is-admin" :title="$t('مدیر')"><ShieldCheck :size="12" /></span>
              <span v-if="authorDeveloper" class="cta-dev-chip"><Code2 :size="11" /><span>{{ $t('توسعه‌دهنده') }}</span></span>
              <span v-if="authorProfileVisible && authorLevel != null" class="cta-level-chip" dir="ltr">Lv {{ authorLevel }}</span>
              <BadSportBadge v-if="author?.badSport" label="Bad Sport" :until="author?.badSportUntil || null" />
            </div>
            <GamificationBadges v-if="authorProfileVisible && authorBadgeList.length" :badges="authorBadgeList" compact />
            <p v-else-if="!authorProfileVisible" class="ct-author-hidden"><Lock :size="13" />{{ $t('اطلاعات گیمیفیکیشن این کاربر مخفی است.') }}</p>
            <span v-if="author?.hidden && viewerStaff" class="ct-admin-note">{{ $t('نمای ادمین: اطلاعات مخفی‌شده برای شما باز است.') }}</span>
            <RouterLink :to="authorRoute" class="btn btn-outline btn-sm ct-author-link">{{ $t('مشاهده پروفایل') }} <ArrowUpLeft :size="13" /></RouterLink>
          </div>
        </aside>

        <!-- RIGHT: the conversation itself -->
        <div class="ct-main">
          <article class="content-panel thread-detail">
            <div class="thread-detail-chips">
              <span class="chip" :style="{ '--chip-color': thread.category?.accentColor || thread.category?.accent_color || '#a9d94a' }">
                <i class="chip-dot" />{{ categoryLabel(thread.category) }}
              </span>
              <span v-if="thread.pinned" class="chip chip-amber"><Pin :size="12" /> {{ $t('سنجاق‌شده') }}</span>
              <span v-if="thread.status === 'locked'" class="chip chip-red"><Lock :size="12" /> {{ $t('قفل‌شده') }}</span>
              <span v-if="thread.status === 'pending_approval'" class="status-pill status-pending"><i />{{ $t('در انتظار تایید') }}</span>
              <span v-if="thread.status === 'hidden'" class="status-pill status-hidden"><i />{{ $t('پنهان') }}</span>
              <span class="chip"><Clock3 :size="12" /> {{ formatDate(thread.createdAt) }}</span>
            </div>
            <h1>{{ thread.title }}</h1>
            <div ref="threadBodyElement" class="thread-detail-body md-render" v-html="renderedBody" @click="onBodyClick" />

            <!-- Author self-service: lock/unlock own discussion -->
            <div v-if="showOwnerLockBar" class="thread-owner-bar">
              <span class="thread-owner-label"><Shield :size="13" /> {{ $t('ابزار نویسنده') }}</span>
              <button type="button" class="btn btn-outline btn-sm" :disabled="lockBusy" @click="toggleThreadLock">
                <InlineLoader v-if="lockBusy" :px="13" />
                <Lock v-else-if="thread.status === 'open'" :size="13" />
                <Unlock v-else :size="13" />
                {{ thread.status === 'open' ? $t('قفل کردن گفتگو') : $t('بازکردن گفتگو') }}
              </button>
            </div>

            <div v-if="viewerStaff" class="mod-bar">
              <span class="mod-bar-label"><ShieldCheck :size="13" /> {{ $t('ابزار مدیریت') }}</span>
              <button type="button" class="btn btn-quiet btn-sm" @click="togglePinned">
                <Pin :size="13" /> {{ thread.pinned ? $t('برداشتن سنجاق') : $t('سنجاق') }}
              </button>
              <button type="button" class="btn btn-quiet btn-sm" @click="toggleLock">
                <Lock v-if="thread.status === 'open'" :size="13" /><Unlock v-else :size="13" />
                {{ thread.status === 'open' ? $t('قفل گفتگو') : $t('بازکردن') }}
              </button>
              <button v-if="thread.status === 'pending_approval'" type="button" class="btn btn-primary btn-sm" @click="setThreadStatus('open')">
                <Check :size="13" /> {{ $t('تایید') }}
              </button>
              <button v-if="thread.status !== 'hidden' && thread.status !== 'pending_approval'" type="button" class="btn btn-quiet btn-sm" @click="setThreadStatus('hidden')">
                <EyeOff :size="13" /> {{ $t('مخفی') }}
              </button>
              <button v-else-if="thread.status === 'hidden'" type="button" class="btn btn-quiet btn-sm" @click="setThreadStatus('open')">
                <Eye :size="13" /> {{ $t('نمایش') }}
              </button>
              <button type="button" class="btn btn-quiet btn-sm mod-danger" @click="deleteThreadAsAdmin">
                <Trash2 :size="13" /> {{ $t('حذف') }}
              </button>
            </div>

            <div class="thread-detail-foot">
              <span class="thread-detail-stats">
                <span class="chip"><Eye :size="12" /> {{ formatNumber(thread.views) }}</span>
                <span class="chip"><MessageCircle :size="12" /> {{ formatNumber(replyTotal) }}</span>
                <LikeButton v-if="likeable" target-type="community_thread" :target-id="threadId" />
                <button
                  v-if="likeable && !viewerIsAuthor"
                  type="button"
                  class="chip star-toggle"
                  :class="{ on: thread.starred, allowed: canStar, denied: !canStar && auth.isAuthenticated }"
                  :title="canStar ? $t('ستاره دادن') : $t('برای ستاره دادن باید به سطح اعضای قابل‌اعتماد کامیونیتی برسی.')"
                  :disabled="starring || (!canStar && auth.isAuthenticated)"
                  @click="toggleStar">
                  <Star :size="12" :class="{ filled: thread.starred || thread.stars > 0 }" /> {{ formatNumber(thread.stars || 0) }}
                </button>
              </span>
              <button v-if="canManageThread && !viewerStaff" type="button" class="btn btn-quiet btn-sm thread-delete-btn" @click="deleteThreadAsOwner">
                <Trash2 :size="14" /> {{ $t('حذف گفتگو') }}
              </button>
            </div>
          </article>

          <section class="content-panel thread-replies-panel">
            <div class="replies-heading">
              <span class="eyebrow">COMMUNITY CONVERSATION</span>
              <h2>{{ $t('پاسخ‌ها') }} <small class="chip chip-accent">{{ formatNumber(replyTotal) }}</small></h2>
            </div>

            <div v-if="thread.status === 'locked'" class="thread-notice thread-locked-banner">
              <Lock :size="16" />
              <span class="thread-locked-copy">
                <b>{{ $t('گفتگو قفل است') }}</b>
                <small>{{ viewerStaff ? $t('گفتگو توسط نویسنده یا مدیر قفل شده؛ پاسخ شما به‌عنوان مدیر ثبت می‌شود.') : $t('گفتگو توسط نویسنده یا مدیران بسته شده و امکان ارسال پاسخ جدید نیست.') }}</small>
              </span>
            </div>

            <div v-if="thread.replies?.length" class="reply-list">
              <PostCard
                v-for="reply in thread.replies"
                :key="reply.id"
                :body="reply.body"
                :status="reply.status"
                :author="reply.author"
                :created-at="reply.createdAt"
                :reply-to="reply.parentAuthor ? { username: reply.parentAuthor, excerpt: reply.parentExcerpt } : null"
                @image="openImageLightbox">
                <template #attachments>
                  <AttachmentBubble v-if="reply.attachmentUrl" :message="reply" @preview="openMediaLightbox" />
                </template>
                <template #actions>
                  <LikeButton v-if="reply.status === 'published'" target-type="community_reply" :target-id="reply.id" compact />
                  <button
                    v-if="replyOpenForReplies && auth.isAuthenticated && (reply.status === 'published' || viewerStaff)"
                    type="button"
                    class="btn btn-quiet btn-sm"
                    :title="$t('پاسخ')"
                    @click="quoteReply(reply)">
                    <Reply :size="14" /> {{ $t('پاسخ') }}
                  </button>
                  <template v-if="viewerStaff">
                    <button v-if="reply.status === 'pending_approval' && !isStaffReply(reply)" type="button" class="btn btn-primary btn-sm" @click="approveReply(reply)">
                      <Check :size="13" /> {{ $t('تایید') }}
                    </button>
                    <button v-if="reply.status === 'published'" type="button" class="btn btn-quiet btn-sm" @click="hideReply(reply)">
                      <EyeOff :size="13" /> {{ $t('مخفی') }}
                    </button>
                    <button v-else-if="reply.status === 'hidden'" type="button" class="btn btn-quiet btn-sm" @click="approveReply(reply)">
                      <Eye :size="13" /> {{ $t('نمایش') }}
                    </button>
                    <button type="button" class="btn btn-quiet btn-sm mod-danger" @click="deleteReplyAsAdmin(reply)">
                      <Trash2 :size="13" /> {{ $t('حذف') }}
                    </button>
                  </template>
                  <button
                    v-else-if="canManageReply(reply)"
                    type="button"
                    class="btn btn-quiet btn-sm mod-danger"
                    :title="$t('حذف پاسخ')"
                    @click="deleteReplyAsOwner(reply)">
                    <Trash2 :size="14" /> {{ $t('حذف') }}
                  </button>
                </template>
              </PostCard>
            </div>
            <div v-else class="empty-inline">{{ $t('هنوز پاسخی ثبت نشده. اولین پاسخ را ثبت کن.') }}</div>

            <div v-if="thread.replies?.length && thread.replies.length < replyTotal" class="community-load-more">
              <button class="btn btn-outline btn-sm" :disabled="loadingReplies" @click="loadMoreReplies">
                {{ loadingReplies ? $t('در حال دریافت اطلاعات...') : $t('نمایش پاسخ‌های بیشتر') }} <ArrowDown :size="14" />
              </button>
            </div>

            <div v-if="thread.pendingApproval" class="thread-notice thread-notice-amber">
              <Clock3 :size="16" />
              {{ $t('این گفتگو در انتظار تایید مدیر است و پس از تایید برای همه قابل مشاهده خواهد بود.') }}
            </div>
            <ThreadReplyComposer
              v-else-if="composerVisible"
              ref="composer"
              v-model="replyBody"
              :rows="5"
              :max-length="4000"
              :submitting="sending"
              :placeholder="$t('پاسخ محترمانه و مفید خود را بنویس...')"
              :submit-label="$t('ارسال پاسخ')"
              :submitting-label="$t('در حال ارسال...')"
              :note="composerNote"
              @submit="sendReply">
              <template #target>
                <div v-if="replyTarget" class="reply-target-chip">
                  <Reply :size="13" />
                  <span>{{ $t('در پاسخ به') }} <b>{{ replyTarget.name }}</b></span>
                  <button type="button" :title="$t('لغو پاسخ')" @click="replyTarget = null"><X :size="13" /></button>
                </div>
              </template>
            </ThreadReplyComposer>
            <div v-else-if="thread.status === 'open' && !auth.isAuthenticated" class="thread-notice thread-login-note">
              {{ $t('برای پاسخ به گفتگو وارد حساب خود شوید.') }}
              <RouterLink :to="{ name: 'login', query: { next: `/community/${route.params.id}` } }" class="btn btn-outline btn-sm">{{ $t('ورود') }}</RouterLink>
            </div>
          </section>
        </div><!-- /ct-main -->
      </div><!-- /ct-layout -->

      <section v-if="relatedThreads.length" class="related-threads">
        <span class="eyebrow">{{ $t('گفتگوهای مرتبط') }}</span>
        <div class="related-threads-row">
          <RouterLink
            v-for="related in relatedThreads"
            :key="related.id"
            :to="`/community/${related.id}`"
            class="game-chip related-thread-chip"
            :style="{ '--game-color': related.category?.accentColor || related.category?.accent_color || '#a9d94a' }">
            <span class="game-dot" />
            <MessagesSquare :size="13" />
            <span class="related-thread-title">{{ related.title }}</span>
            <small class="community-cat-count">{{ formatNumber(related.replyCount || 0) }}</small>
          </RouterLink>
        </div>
      </section>
      <section v-if="communityAd" class="ct-ad-slot"><AdBox :ad="communityAd" context-type="community" :context-id="thread?.externalId || thread?.id" /></section>
    </template>

    <div v-else class="community-empty">
      <MessageCircle :size="28" />
      <b>{{ $t('گفتگو پیدا نشد') }}</b>
      <span>{{ $t('ممکن است گفتگو حذف یا پنهان شده باشد.') }}</span>
    </div>

    <MediaLightbox :open="lightbox !== null" :src="lightbox?.src || null" :video="lightbox?.video || false" @close="lightbox = null" />
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, RouterLink, useRouter } from 'vue-router'
import {
  ArrowDown, ArrowRight, ArrowUpLeft, BadgeCheck, Check, Clock3, Code2, Crown, Eye, EyeOff, Lock,
  MessageCircle, MessagesSquare, Pin, Reply, Shield, ShieldCheck, Star, Trash2, Unlock, X
} from 'lucide-vue-next'
import AdBox from '../components/ads/AdBox.vue'
import type { AdCreative } from '../composables/useAds'
import { api, endpoints, apiBase, askConfirm, formatDate, notify } from '../api/client'
import { locale, t } from '../i18n'
import { useAuthStore } from '../stores/auth'
import { renderMarkdown } from '../components/community/markdown'
import { enhancePageVideos, type PageVideosHandle } from '../components/media/pageVideos'
import PostCard from '../components/community/PostCard.vue'
import ThreadReplyComposer from '../components/community/ThreadReplyComposer.vue'
import AttachmentBubble from '../components/support/AttachmentBubble.vue'
import MediaLightbox from '../components/support/MediaLightbox.vue'
import GamificationBadges from '../components/gamification/GamificationBadges.vue'
import ProfileFrame from '../components/gamification/ProfileFrame.vue'
import BadSportBadge from '../components/gamification/BadSportBadge.vue'
import RankCrest from '../components/RankCrest.vue'
import LikeButton from '../components/interactions/LikeButton.vue'
import InlineLoader from '../components/ui/InlineLoader.vue'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()

const thread = ref<any>(null)
const communityAd = ref<AdCreative | null>(null)
const loading = ref(true)
const replyBody = ref('')
const replyTarget = ref<{ id: string | number; name: string } | null>(null)
const sending = ref(false)
const replyPage = ref(0)
const replyTotal = ref(0)
const loadingReplies = ref(false)
const relatedThreads = ref<any[]>([])
const lightbox = ref<{ src: string; video: boolean } | null>(null)
const composer = ref<InstanceType<typeof ThreadReplyComposer> | null>(null)
const lockBusy = ref(false)

const canStar = ref(false)
const starring = ref(false)

const viewerStaff = computed(() => auth.isAdmin || auth.isSuperuser || auth.isOwner)
const threadId = computed(() => String(route.params.id))
const author = computed<any>(() => thread.value?.author || null)
const authorRoute = computed(() => `/u/${encodeURIComponent(String(author.value?.username || ''))}`)
const authorInitial = computed(() => String(author.value?.displayName || author.value?.username || 'R').slice(0, 1).toUpperCase())

/** Author gamification is visible unless the user hid it - staff always sees it. */
const authorProfileVisible = computed(() => viewerStaff.value || !author.value?.hidden)

const authorVerified = computed(() => Boolean(author.value?.verified ?? author.value?.isVerified))
const authorDeveloper = computed(() => Boolean(author.value?.developer ?? author.value?.isDeveloper))
const authorLevel = computed<number | null>(() => {
  if (author.value?.level == null) return null
  const value = Number(author.value.level)
  return Number.isFinite(value) ? value : null
})
const authorFrameKey = computed(() => {
  const value = String(author.value?.frameKey || author.value?.frame_key || '').trim()
  return ['lime-pulse', 'cyber-ring', 'star-crown', 'legend-aura'].includes(value) ? value : ''
})
const authorBannerClass = computed(() => {
  const key = String(author.value?.bannerKey || author.value?.banner_key || 'aurora')
  const known = ['aurora', 'ember', 'ocean', 'violet', 'circuit', 'nebula', 'prism', 'midnight', 'phoenix', 'royal']
  return known.includes(key) ? `bg-banner-${key}` : 'bg-banner-aurora'
})
const authorBadgeList = computed<any[]>(() => {
  const direct = Array.isArray(author.value?.equippedBadges) ? author.value.equippedBadges : []
  if (direct.length) return direct
  const summaries = Array.isArray(author.value?.gamificationBadges) ? author.value.gamificationBadges : []
  return summaries
    .map((item: any) => (typeof item === 'string' ? item : item?.key || item?.badge_key || item?.id))
    .filter(Boolean)
})

// ---- rank crest (index-first, name fallback for both rank catalog generations) ----
const RANK_FA = ['اسکاوت', 'کماندو', 'رینجر', 'هانتر', 'فانتوم', 'ریون', 'لجند']
const RANK_EN = ['Scout', 'Commando', 'Ranger', 'Hunter', 'Phantom', 'Raven', 'Legend']
const RANK_MATCHERS: Array<{ re: RegExp; index: number }> = [
  { re: /legend|لجند|اسطوره|افسانه/i, index: 7 },
  { re: /raven|ریون|ghost|شبح|champion|قهرمان/i, index: 6 },
  { re: /phantom|فانتوم|diamond|الماس|elite|نخبه/i, index: 5 },
  { re: /hunter|هانتر|gold|طلایی|veteran|کهنه/i, index: 4 },
  { re: /ranger|رینجر|specialist|متخصص|silver|نقره/i, index: 3 },
  { re: /commando|کماندو|operator|اپراتور|bronze|برنز/i, index: 2 },
  { re: /scout|اسکاوت|rookie|تازه|seed/i, index: 1 }
]
function rankIndexOf(source: any): number {
  const direct = Number(source?.rankIndex ?? source?.rank_index ?? NaN)
  if (Number.isFinite(direct) && direct >= 1 && direct <= 7) return Math.round(direct)
  const name = String(source?.rank ?? source?.rank_key ?? source?.rankKey ?? '')
  for (const matcher of RANK_MATCHERS) if (matcher.re.test(name)) return matcher.index
  return 1
}
const authorRankIndex = computed(() => rankIndexOf(author.value))
const authorRankLabel = computed(() => {
  const index = authorRankIndex.value
  if (locale.value === 'fa') return String(author.value?.rank || RANK_FA[index - 1] || 'اسکاوت')
  return String(author.value?.rank_en || author.value?.rankEn || RANK_EN[index - 1] || 'Scout')
})

// ---- author / moderation resolution ----
const viewerIsAuthor = computed(() => {
  if (!thread.value || !auth.isAuthenticated) return false
  const authorName = String(author.value?.username || '')
  if (authorName && auth.user?.username && authorName === auth.user.username) return true
  const authorDb = Number(author.value?.database_id ?? author.value?.userId ?? thread.value.userId ?? thread.value.authorUserId ?? NaN)
  const myDb = Number(auth.user?.database_id ?? NaN)
  return Number.isFinite(authorDb) && Number.isFinite(myDb) && authorDb > 0 && authorDb === myDb
})
const canManageThread = computed(() => !!thread.value && (viewerIsAuthor.value || viewerStaff.value))
const likeable = computed(() => ['open', 'locked'].includes(String(thread.value?.status)))
const showOwnerLockBar = computed(() =>
  canManageThread.value && !viewerStaff.value && ['open', 'locked'].includes(String(thread.value?.status)))
const renderedBody = computed(() => renderMarkdown(thread.value?.body || ''))
const threadBodyElement = ref<HTMLElement | null>(null)
let threadVideoHandle: PageVideosHandle | null = null

async function upgradeThreadVideos() {
  await nextTick()
  threadVideoHandle?.destroy()
  threadVideoHandle = enhancePageVideos(threadBodyElement.value, apiBase)
}
onMounted(() => { void upgradeThreadVideos() })
watch(renderedBody, () => { void upgradeThreadVideos() })
onBeforeUnmount(() => { threadVideoHandle?.destroy(); threadVideoHandle = null })

const composerVisible = computed(() => {
  if (!thread.value || !auth.isAuthenticated || thread.value.pendingApproval) return false
  const status = String(thread.value.status)
  if (status === 'open') return true
  // Locked discussions: only staff can still write (server may still refuse).
  return status === 'locked' && viewerStaff.value
})
const composerNote = computed(() => thread.value?.status === 'locked'
  ? t('پاسخ شما به‌عنوان مدیر بدون تایید منتشر می‌شود.')
  : t('از انتشار اطلاعات شخصی یا کلید لایسنس خودداری کن. پاسخ‌های کاربران پیش از نمایش عمومی تایید می‌شوند.'))
const replyOpenForReplies = computed(() => String(thread.value?.status) === 'open')

function isStaffReply(reply: any) {
  return Boolean(reply?.author?.admin || reply?.author?.superuser || reply?.author?.owner)
}

function categoryLabel(category?: any) {
  if (!category) return t('بدون دسته‌بندی')
  return locale.value === 'fa'
    ? (category.nameFa || category.name_fa || category.nameEn || category.name_en)
    : (category.nameEn || category.name_en || category.nameFa || category.name_fa)
}

function formatNumber(value: number) {
  return new Intl.NumberFormat(locale.value === 'fa' ? 'fa-IR' : 'en-US').format(Number(value ?? 0))
}

function abs(url?: string | null) {
  return url ? (/^https?:/i.test(url) ? url : `${apiBase}${url}`) : ''
}

function canManageReply(reply: any) {
  return reply?.author?.username === auth.user?.username || viewerStaff.value
}

function openImageLightbox(src: string) {
  lightbox.value = { src, video: false }
}

function openMediaLightbox(payload: { url: string; kind: string }) {
  lightbox.value = { src: payload.url, video: payload.kind === 'video' }
}

function onBodyClick(event: MouseEvent) {
  const target = event.target as HTMLElement
  if (target.closest('.rayler-inline-player, .rayler-player')) return
  if (target.tagName === 'IMG') {
    event.preventDefault()
    const src = target.getAttribute('src')
    if (src) openImageLightbox(src)
  }
}

async function load() {
  loading.value = true
  replyPage.value = 0
  replyTarget.value = null
  try {
    const [data, adsData] = await Promise.all([
      api.get<any>(`/v1/community/threads/${encodeURIComponent(threadId.value)}?page=0&size=50`),
      api.get<any>(endpoints.ads('community_inline', 'community')).catch(() => null)
    ])
    thread.value = data
    communityAd.value = adsData?.items?.[0] || null
    replyTotal.value = Number(data?.replyTotal ?? data?.replies?.length ?? 0)
    if (data && typeof data.canStar === 'boolean') canStar.value = data.canStar
    if (data && typeof (data as any).starred === 'boolean') thread.value.starred = (data as any).starred
    await loadRelatedThreads()
  } catch {
    thread.value = null
    replyTotal.value = 0
  } finally {
    loading.value = false
  }
}

async function loadMoreReplies() {
  if (loadingReplies.value || !thread.value || (thread.value.replies?.length ?? 0) >= replyTotal.value) return
  loadingReplies.value = true
  const next = replyPage.value + 1
  try {
    const data = await api.get<any>(`/v1/community/threads/${encodeURIComponent(threadId.value)}/replies?page=${next}&size=50`)
    const existing = new Set((thread.value.replies || []).map((item: any) => item.id))
    thread.value.replies = [
      ...(thread.value.replies || []),
      ...(data?.items || []).filter((item: any) => !existing.has(item.id))
    ]
    replyPage.value = next
    replyTotal.value = Number(data?.total ?? replyTotal.value)
  } catch (e: any) {
    notify(e.message, 'error')
  } finally {
    loadingReplies.value = false
  }
}

async function loadRelatedThreads() {
  relatedThreads.value = []
  const categoryId = thread.value?.category?.id
  if (!categoryId) return
  try {
    const data = await api.get<any>(`/v1/community/threads?categoryId=${encodeURIComponent(String(categoryId))}&page=0&size=6&sort=latest`)
    relatedThreads.value = (data?.items || [])
      .filter((item: any) => String(item.id) !== threadId.value)
      .slice(0, 3)
  } catch { /* Related strip is best-effort only. */ }
}

function quoteReply(reply: any) {
  // Pure reply: only the target chip is set, no quoted text is injected into
  // the editor body - nested chains stay clean at any depth.
  const name = reply.author?.displayName || reply.author?.username || ''
  replyTarget.value = { id: reply.id, name }
  setTimeout(() => composer.value?.focus(), 30)
}

function notifyError(e: any) {
  notify(e?.message || t('ارسال پاسخ ناموفق بود.'), 'error')
}

async function sendReply() {
  if (replyBody.value.trim().length < 2 || sending.value) return
  sending.value = true
  try {
    const payload: Record<string, unknown> = { body: replyBody.value.trim() }
    if (replyTarget.value) payload.parentReplyId = replyTarget.value.id
    const created = await api.post<any>(`/v1/community/threads/${encodeURIComponent(threadId.value)}/replies`, payload)
    replyBody.value = ''
    replyTarget.value = null
    if (created?.pendingApproval) notify(t('پاسخ شما ثبت شد و پس از تایید مدیر نمایش داده می‌شود.'))
    else notify(t('پاسخ شما ثبت شد.'))
    await load()
  } catch (e: any) {
    notifyError(e)
  } finally {
    sending.value = false
  }
}

// ---------- author thread lock (PATCH /v1/community/threads/{id}) ----------
async function toggleThreadLock() {
  if (!thread.value || lockBusy.value) return
  const next = thread.value.status === 'open' ? 'locked' : 'open'
  lockBusy.value = true
  try {
    const result = await api.patch<any>(endpoints.communityThreadUpdate(threadId.value), { status: next })
    thread.value.status = String(result?.status || next)
    notify(next === 'locked' ? t('گفتگو قفل شد.') : t('گفتگو باز شد.'))
  } catch (e: any) {
    notify(e?.message || t('تغییر وضعیت گفتگو ناموفق بود.'), 'error')
  } finally {
    lockBusy.value = false
  }
}

async function toggleStar() {
  if (starring.value || !thread.value) return
  starring.value = true
  try {
    const result = await api.post<any>(`/v1/community/threads/${encodeURIComponent(threadId.value)}/star`, {})
    thread.value.starred = Boolean(result?.starred)
    thread.value.stars = Number(result?.stars ?? thread.value.stars ?? 0)
    notify(result?.starred ? t('ستاره گرفتم') : t('ستاره برداشته شد.'))
  } catch (error: any) { notify(error?.message, 'error') }
  finally { starring.value = false }
}

// ---------- owner actions ----------
async function deleteThreadAsOwner() {
  const confirmed = await askConfirm(t('این گفتگو به‌همراه همه پاسخ‌هایش حذف می‌شود. ادامه می‌دهید؟'), t('حذف گفتگو'))
  if (!confirmed) return
  try {
    await api.delete(`/v1/community/threads/${encodeURIComponent(threadId.value)}`)
    notify(t('گفتگو حذف شد.'))
    await router.push('/community')
  } catch (e: any) {
    notify(e.message, 'error')
  }
}

async function deleteReplyAsOwner(reply: any) {
  const confirmed = await askConfirm(t('این پاسخ برای همیشه حذف می‌شود. ادامه می‌دهید؟'), t('حذف پاسخ'))
  if (!confirmed) return
  try {
    await api.delete(`/v1/community/replies/${encodeURIComponent(String(reply.id))}`)
    notify(t('پاسخ حذف شد.'))
    await load()
  } catch (e: any) {
    notify(e.message, 'error')
  }
}

// ---------- admin inline moderation ----------
async function moderateThread(body: Record<string, unknown>, successMessage: string) {
  try {
    await api.patch(`/v1/community/admin/threads/${encodeURIComponent(threadId.value)}`, body)
    notify(successMessage)
    await load()
  } catch (e: any) {
    notify(e.message, 'error')
  }
}

function setThreadStatus(status: string) {
  void moderateThread({ status }, t('وضعیت گفتگو به‌روزرسانی شد.'))
}

function toggleLock() {
  setThreadStatus(thread.value?.status === 'open' ? 'locked' : 'open')
}

function togglePinned() {
  void moderateThread({ status: thread.value?.status, pinned: !thread.value?.pinned }, thread.value?.pinned ? t('سنجاق برداشته شد.') : t('گفتگو سنجاق شد.'))
}

async function deleteThreadAsAdmin() {
  const confirmed = await askConfirm(t('این گفتگو و همه پاسخ‌های آن برای همیشه حذف شود؟'), t('حذف گفتگو'), t('حذف'))
  if (!confirmed) return
  try {
    await api.delete(`/v1/community/admin/threads/${encodeURIComponent(threadId.value)}`)
    notify(t('گفتگو حذف شد.'))
    await router.push('/community')
  } catch (e: any) {
    notify(e.message, 'error')
  }
}

async function moderateReply(reply: any, body: Record<string, unknown>, successMessage: string) {
  try {
    await api.patch(`/v1/community/admin/replies/${encodeURIComponent(String(reply.id))}`, body)
    notify(successMessage)
    await load()
  } catch (e: any) {
    notify(e.message, 'error')
  }
}

function approveReply(reply: any) {
  void moderateReply(reply, { status: 'published' }, t('پاسخ تایید و منتشر شد.'))
}

function hideReply(reply: any) {
  void moderateReply(reply, { status: 'hidden' }, t('پاسخ مخفی شد.'))
}

async function deleteReplyAsAdmin(reply: any) {
  const confirmed = await askConfirm(t('این پاسخ برای همیشه حذف می‌شود. ادامه می‌دهید؟'), t('حذف پاسخ'), t('حذف'))
  if (!confirmed) return
  try {
    await api.delete(`/v1/community/admin/replies/${encodeURIComponent(String(reply.id))}`)
    notify(t('پاسخ حذف شد.'))
    await load()
  } catch (e: any) {
    notify(e.message, 'error')
  }
}

onMounted(load)
watch(() => route.params.id, load)
</script>

<style scoped>
.community-thread-page { display: flex; flex-direction: column; gap: 16px }
.thread-skeleton-panel { min-height: 460px }

/* two-column conversation layout: narrow author rail + wide content */
.ct-layout { display: grid; grid-template-columns: 286px minmax(0, 1fr); gap: 16px; align-items: start }
.ct-rail { position: sticky; top: 86px; display: grid; gap: 14px }
.ct-main { display: grid; gap: 16px; min-width: 0 }

/* ---------- author card ---------- */
.ct-author-card { display: flex; flex-direction: column; gap: 12px; overflow: hidden; padding: 0 16px 16px }
.cta-banner { position: relative; height: 64px; margin: 0 -16px; overflow: hidden }
.cta-banner-grid { position: absolute; inset: 0; background-image: linear-gradient(rgba(255, 255, 255, .07) 1px, transparent 1px), linear-gradient(90deg, rgba(255, 255, 255, .07) 1px, transparent 1px); background-size: 26px 26px; mask-image: linear-gradient(180deg, transparent, #000 65%, transparent); opacity: .5 }
.cta-head { display: flex; align-items: flex-start; gap: 10px; margin-top: -26px; width: 100% }
.cta-avatar-wrap { position: relative; flex: none; width: 56px; height: 56px; border-radius: 17px }
.cta-avatar { position: relative; z-index: 2; display: grid; place-items: center; width: 56px; height: 56px; border-radius: 17px; overflow: hidden; border: 1px solid rgba(177, 199, 220, .28); background: #111722; box-shadow: 0 10px 26px rgba(0, 0, 0, .45); text-decoration: none }
.cta-avatar img { width: 100%; height: 100%; object-fit: cover }
.cta-avatar-fallback { color: #c8f169; font-size: 18px; font-weight: 900 }
.cta-names { display: flex; flex-direction: column; gap: 3px; min-width: 0; padding-top: 28px; flex: 1 }
.cta-name { display: inline-flex; align-items: center; gap: 6px; min-width: 0; color: inherit; text-decoration: none }
.cta-name b { color: #eef3f8; font-size: 13px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap }
.cta-name:hover b { color: #d8f5a4 }
.cta-verified { flex: none; color: #58b6f2; fill: rgba(88, 182, 242, .18) }
.cta-names small { color: #8fa0b3; font-size: 9.5px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap }
.cta-crest { flex: none; margin-top: 26px }
.cta-crest :deep(.rank-insignia) { width: 52px; height: 52px; filter: drop-shadow(0 6px 12px #000a) }
.cta-chips { display: flex; align-items: center; gap: 7px; flex-wrap: wrap }
.cta-role { display: grid; place-items: center; width: 24px; height: 24px; border: 1px solid rgba(177, 199, 220, .2); border-radius: 8px; background: rgba(255, 255, 255, .03) }
.cta-role.is-owner { border-color: rgba(231, 189, 122, .45); background: rgba(231, 189, 122, .12); color: #e7bd7a }
.cta-role.is-super { border-color: rgba(88, 190, 255, .4); background: rgba(88, 190, 255, .1); color: #8fd6ff }
.cta-role.is-admin { border-color: rgba(200, 241, 105, .35); background: rgba(200, 241, 105, .1); color: #d8f5a4 }
.cta-dev-chip { display: inline-flex; align-items: center; gap: 5px; padding: 3px 9px; border: 1px solid rgba(177, 199, 220, .18); border-radius: 7px; background: rgba(255, 255, 255, .04); color: #9fb2c8; font-family: ui-monospace, SFMono-Regular, Consolas, monospace; font-size: 9px; font-weight: 700 }
.cta-level-chip { padding: 3px 8px; border: 1px solid rgba(177, 199, 220, .2); border-radius: 7px; color: #9aa8b9; font-size: 9px; font-weight: 900; letter-spacing: .04em }
.ct-author-hidden { display: flex; align-items: center; gap: 7px; margin: 0; color: #8fa0b3; font-size: 9.5px; line-height: 1.9 }
.ct-admin-note { padding: 7px 10px; border: 1px dashed rgba(231, 189, 122, .35); border-radius: 9px; color: #e7bd7a; font-size: 8.5px; line-height: 1.8 }
.ct-author-link { width: 100%; justify-content: center }

/* ---------- thread detail ---------- */
.thread-detail { display: flex; flex-direction: column; gap: 16px; max-width: 980px; min-height: 380px; padding: clamp(18px, 3vw, 30px) }
.thread-detail-chips { display: flex; align-items: center; gap: 7px; flex-wrap: wrap }
.thread-detail h1 { margin: 0; color: #eef3f8; font-size: clamp(22px, 3vw, 30px); font-weight: 900; letter-spacing: -.5px; line-height: 1.6 }
.thread-detail-body { color: #c4ccda; font-size: 12.5px; line-height: 2.15; word-break: break-word; padding-top: 6px; border-top: 1px solid rgba(177, 199, 220, .13) }
.thread-detail-body :deep(p) { margin: 0 0 10px }
.thread-detail-body :deep(p:last-child) { margin-bottom: 0 }
.thread-detail-body :deep(.md-list) { margin: 4px 0 10px; padding-inline-start: 22px }
.thread-detail-body :deep(.md-quote) { margin: 8px 0; padding: 9px 14px; border-inline-start: 3px solid rgba(200, 241, 105, .5); border-radius: 9px; background: rgba(200, 241, 105, .07); color: #cbbdf5 }
.thread-detail-body :deep(.md-pre) { margin: 10px 0; padding: 12px 14px; border: 1px solid rgba(177, 199, 220, .13); border-radius: 12px; background: rgba(8, 11, 17, .8); overflow-x: auto; direction: ltr; text-align: left }
.thread-detail-body :deep(.md-pre code) { font-family: ui-monospace, 'JetBrains Mono', monospace; font-size: 11.5px; color: #b7e3a6; line-height: 1.9 }
.thread-detail-body :deep(.md-code) { padding: 1px 6px; border: 1px solid rgba(177, 199, 220, .13); border-radius: 6px; background: rgba(8, 11, 17, .7); color: #b7e3a6; font-family: ui-monospace, 'JetBrains Mono', monospace; font-size: 11.5px; direction: ltr; unicode-bidi: embed }
.thread-detail-body :deep(.md-link) { color: #c8f169; text-decoration: underline; text-underline-offset: 3px }
.thread-detail-body :deep(.md-video) { display:block; width:min(100%,720px); max-height:480px; margin:12px 0; border:1px solid rgba(177,199,220,.14); border-radius:14px; background:#05080c }
.thread-detail-body :deep(.md-image) { display: block; max-width: min(100%, 560px); max-height: 440px; border: 1px solid rgba(177, 199, 220, .13); border-radius: 14px; margin: 8px 0; cursor: zoom-in }
.thread-detail-body :deep(.md-image:hover) { border-color: rgba(200, 241, 105, .5) }

/* author lock bar */
.thread-owner-bar { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; padding: 10px 12px; border: 1px solid rgba(142, 214, 231, .25); border-radius: 13px; background: rgba(142, 214, 231, .05) }
.thread-owner-label { display: inline-flex; align-items: center; gap: 6px; color: #bfe9f5; font-size: 10px; font-weight: 900 }

/* staff moderation bar */
.mod-bar { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; padding: 10px 12px; border: 1px solid rgba(200, 241, 105, .22); border-radius: 13px; background: rgba(200, 241, 105, .05) }
.mod-bar-label { display: inline-flex; align-items: center; gap: 6px; margin-inline-end: 4px; color: #e5f7b5; font-size: 10px; font-weight: 900 }
.mod-danger { color: #f4b3bb }
.mod-danger:hover { color: #ed929d }
.thread-detail-foot { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; padding-top: 13px; border-top: 1px solid rgba(177, 199, 220, .13) }
.thread-detail-stats { display: inline-flex; align-items: center; gap: 6px; flex-wrap: wrap }
.star-toggle { cursor: pointer; transition: border-color .15s, background .15s, color .15s }
.star-toggle.allowed:hover { border-color: rgba(231, 189, 122, .55); background: rgba(231, 189, 122, .1) }
.star-toggle.on { border-color: rgba(231, 189, 122, .55); background: rgba(231, 189, 122, .12); color: #e7bd7a }
.star-toggle.denied { opacity: .55; cursor: not-allowed }
.star-toggle svg.filled { fill: rgba(231, 189, 122, .5) }
.thread-delete-btn { color: #f4b3bb }
.thread-delete-btn:hover { color: #ed929d }

/* ---------- replies ---------- */
.thread-replies-panel { display: flex; flex-direction: column; gap: 14px; max-width: 980px; padding: clamp(18px, 3vw, 28px) }
.replies-heading { display: flex; flex-direction: column; gap: 5px }
.replies-heading h2 { margin: 0; color: #eef3f8; font-size: 16px; font-weight: 900 }
.replies-heading .chip { vertical-align: middle }
.reply-list { display: flex; flex-direction: column; gap: 11px }
.community-load-more { display: flex; justify-content: center; padding-top: 6px }
.thread-notice { display: flex; align-items: center; gap: 10px; padding: 13px 16px; border-radius: 13px; font-size: 10.5px; font-weight: 700; line-height: 1.9 }
.thread-notice-amber { border: 1px solid rgba(231, 189, 122, .3); background: rgba(231, 189, 122, .08); color: #eccf9e }
.thread-locked-banner { border: 1px solid rgba(237, 146, 157, .3); background: rgba(237, 146, 157, .07); color: #f4b3bb }
.thread-locked-copy { display: flex; flex-direction: column; gap: 2px }
.thread-locked-copy b { font-size: 11px; font-weight: 900 }
.thread-locked-copy small { font-weight: 600; color: #d9a7b0 }
.thread-login-note { justify-content: space-between; flex-wrap: wrap; border: 1px solid rgba(177, 199, 220, .24); background: rgba(255, 255, 255, .02); color: #b9c3d2 }
.reply-target-chip { display: inline-flex; align-items: center; gap: 9px; align-self: flex-start; padding: 5px 10px; border: 1px solid rgba(200, 241, 105, .35); border-radius: 9px; background: rgba(200, 241, 105, .09); color: #e5f7b5; font-size: 9.5px; font-weight: 700 }
.reply-target-chip button { display: grid; place-items: center; width: 20px; height: 20px; border: 0; border-radius: 6px; background: none; color: #b9c3d2; cursor: pointer }
.reply-target-chip button:hover { color: #ed929d; background: rgba(237, 146, 157, .12) }

.related-threads { display: flex; flex-direction: column; gap: 9px }
.related-threads-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap }
.related-thread-chip { max-width: 320px }
.related-thread-title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap }
.community-empty { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 48px 20px; border: 1px dashed rgba(200, 241, 105, .3); border-radius: 19px; background: rgba(200, 241, 105, .035); color: #aeb9ca; text-align: center }
.community-empty b { color: #e5f7b5; font-size: 13px }
.community-empty span { font-size: 10.5px; line-height: 1.9 }

@media (max-width: 900px) {
  .ct-layout { grid-template-columns: 1fr }
  .ct-rail { position: static }
  .thread-detail, .thread-replies-panel { min-height: 0 }
}
@media (max-width: 480px) {
  .ct-author-card { padding: 0 13px 13px }
  .cta-banner { margin: 0 -13px; height: 56px }
  .cta-avatar-wrap, .cta-avatar { width: 50px; height: 50px }
  .cta-crest :deep(.rank-insignia) { width: 44px; height: 44px }
  .thread-detail { padding: 16px 14px }
  .thread-replies-panel { padding: 15px 13px }
  .thread-detail-stats { width: 100% }
}
</style>
