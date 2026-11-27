<template>
  <article class="post-card" :class="{ 'post-pending': status === 'pending_approval', 'post-hidden': status === 'hidden' }">
    <header class="post-head">
      <img v-if="author?.avatarUrl" :src="author.avatarUrl" alt="" class="post-avatar">
      <span v-else class="post-avatar post-avatar-fallback">{{ initial }}</span>
      <div class="post-id">
        <RouterLink v-if="author?.username" :to="`/u/${encodeURIComponent(author.username)}`" class="post-author-link">
          <b>{{ displayName }}</b>
        </RouterLink>
        <b v-else class="post-author-link">{{ displayName }}</b>
        <small v-if="author?.username">@{{ author.username }}</small>
      </div>
      <span v-if="showRank" class="post-crest" :title="rankLabel">
        <RankCrest :rank="rankLabel" :index="rankIndex" :level="author?.level ?? 1" />
      </span>
      <BadgeCheck v-if="authorVerified" class="post-tick" :size="14" :title="$t('حساب تاییدشده')" />
      <span v-if="authorDeveloper" class="post-dev-chip"><Code2 :size="10" /><span>{{ $t('توسعه‌دهنده') }}</span></span>
      <span v-if="author?.owner" class="post-role is-owner" :title="$t('مالک')"><Crown :size="11" /></span>
      <span v-else-if="author?.superuser || author?.isSuperuser" class="post-role is-super" :title="$t('ابرمدیر')"><Shield :size="11" /></span>
      <span v-else-if="author?.admin" class="post-role is-admin" :title="$t('مدیر')"><ShieldCheck :size="11" /></span>
      <GamificationBadges :badges="author?.equippedBadges || []" compact />
      <span v-if="status === 'pending_approval'" class="status-pill status-pending post-pending-pill"><i />{{ $t('در انتظار تایید') }}</span>
      <time class="post-when">{{ formatted }}</time>
      <div v-if="$slots.actions" class="post-actions"><slot name="actions" /></div>
    </header>
    <div v-if="replyTo" class="post-reply-to">
      <Reply :size="12"/>
      <span>{{ $t('در پاسخ به') }} <RouterLink v-if="replyTo.username" :to="`/u/${encodeURIComponent(replyTo.username)}`"><b>@{{ replyTo.username }}</b></RouterLink><b v-else>کاربر</b></span>
      <small v-if="replyTo.excerpt">{{ replyTo.excerpt }}</small>
    </div>
    <div ref="bodyElement" class="post-body md-render" v-html="rendered" @click="onBodyClick" />
    <slot name="attachments" />
  </article>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { BadgeCheck, Code2, Crown, Reply, Shield, ShieldCheck } from 'lucide-vue-next'
import { locale } from '../../i18n'
import { apiBase } from '../../api/client'
import { enhancePageVideos, type PageVideosHandle } from '../media/pageVideos'
import { renderMarkdown } from './markdown'
import GamificationBadges from '../gamification/GamificationBadges.vue'
import RankCrest from '../RankCrest.vue'

const props = withDefaults(defineProps<{
  body?: string
  status?: string
  author?: any
  createdAt?: string | null
  replyTo?: { username?: string; excerpt?: string } | null
}>(), { body: '', status: 'published', author: null, createdAt: null, replyTo: null })

const emit = defineEmits<{ (e: 'image', src: string): void }>()

const initial = computed(() => String(props.author?.displayName || props.author?.username || 'R').slice(0, 1).toUpperCase())
const displayName = computed(() => props.author?.displayName || props.author?.username || 'Rayler user')
const rendered = computed(() => renderMarkdown(props.body))
const bodyElement = ref<HTMLElement | null>(null)
let videoHandle: PageVideosHandle | null = null

async function upgradeVideos() {
  await nextTick()
  videoHandle?.destroy()
  videoHandle = enhancePageVideos(bodyElement.value, apiBase)
}
onMounted(() => { void upgradeVideos() })
watch(rendered, () => { void upgradeVideos() })
onBeforeUnmount(() => { videoHandle?.destroy(); videoHandle = null })
const formatted = computed(() => {
  if (!props.createdAt) return '—'
  const date = new Date(props.createdAt)
  return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('fa-IR-u-ca-persian', { dateStyle: 'medium', timeStyle: 'short' }).format(date)
})

const authorVerified = computed(() => Boolean(props.author?.verified ?? props.author?.isVerified))
const authorDeveloper = computed(() => Boolean(props.author?.developer ?? props.author?.isDeveloper))

// Rank crest: prefer the numeric rank index, fall back to the rank name.
const RANK_MATCHERS: Array<{ re: RegExp; index: number }> = [
  { re: /legend|لجند|اسطوره|افسانه/i, index: 7 },
  { re: /raven|ریون|ghost|شبح|champion|قهرمان/i, index: 6 },
  { re: /phantom|فانتوم|diamond|الماس|elite|نخبه/i, index: 5 },
  { re: /hunter|هانتر|gold|طلایی|veteran|کهنه/i, index: 4 },
  { re: /ranger|رینجر|specialist|متخصص|silver|نقره/i, index: 3 },
  { re: /commando|کماندو|operator|اپراتور|bronze|برنز/i, index: 2 },
  { re: /scout|اسکاوت|rookie|تازه|seed/i, index: 1 }
]
const rankIndex = computed(() => {
  const direct = Number(props.author?.rankIndex ?? props.author?.rank_index ?? NaN)
  if (Number.isFinite(direct) && direct >= 1 && direct <= 7) return Math.round(direct)
  const name = String(props.author?.rank ?? props.author?.rank_key ?? props.author?.rankKey ?? '')
  for (const matcher of RANK_MATCHERS) if (matcher.re.test(name)) return matcher.index
  return 1
})
const RANK_FA = ['اسکاوت', 'کماندو', 'رینجر', 'هانتر', 'فانتوم', 'ریون', 'لجند']
const RANK_EN = ['Scout', 'Commando', 'Ranger', 'Hunter', 'Phantom', 'Raven', 'Legend']
const rankLabel = computed(() => {
  const index = rankIndex.value
  if (locale.value === 'fa') return String(props.author?.rank || RANK_FA[index - 1] || 'اسکاوت')
  return String(props.author?.rank_en || props.author?.rankEn || RANK_EN[index - 1] || 'Scout')
})
const showRank = computed(() => props.author?.rank != null || props.author?.rankIndex != null || props.author?.rank_index != null)

/** Clicking an image inside the rendered markdown opens the shared lightbox. */
function onBodyClick(event: MouseEvent) {
  const target = event.target as HTMLElement | null
  if (target?.closest('.rayler-inline-player, .rayler-player')) return
  const image = target?.closest('img')
  if (!image) return
  const src = image.getAttribute('src') || ''
  if (src) {
    event.preventDefault()
    emit('image', src)
  }
}
</script>

<style scoped>
.post-card { display: flex; flex-direction: column; gap: 10px; padding: 16px 18px; border: 1px solid rgba(177, 199, 220, .13); border-radius: 16px; background: rgba(255, 255, 255, .02); transition: border-color .16s, background .16s }
.post-card:hover { border-color: rgba(200, 241, 105, .28) }
.post-card.post-pending { border-color: rgba(231, 189, 122, .32); background: rgba(231, 189, 122, .05) }
.post-card.post-hidden { opacity: .65; border-style: dashed }
.post-head { display: flex; align-items: center; gap: 10px; flex-wrap: wrap }
.post-avatar { flex: none; width: 34px; height: 34px; border-radius: 11px; object-fit: cover }
.post-avatar-fallback { display: grid; place-items: center; background: linear-gradient(140deg, rgba(200, 241, 105, .18), rgba(35, 48, 72, .35)); color: #efffc9; font-size: 12px; font-weight: 900 }
.post-id { display: flex; flex-direction: column; line-height: 1.5; min-width: 0 }
.post-author-link { color: #e6eaf2; font-size: 11.5px; text-decoration: none }
.post-author-link:hover b { color: #e5f7b5 }
.post-id small { color: #7c8899; font-size: 9px }
.post-crest { display: grid; place-items: center; flex: none; width: 26px; height: 26px }
.post-crest :deep(.rank-insignia) { width: 26px; height: 26px; filter: none }
.post-crest :deep(.crest-orbit) { display: none }
.post-tick { flex: none; color: #58b6f2; fill: rgba(88, 182, 242, .18) }
.post-dev-chip { display: inline-flex; align-items: center; gap: 4px; padding: 2px 7px; border: 1px solid rgba(177, 199, 220, .18); border-radius: 6px; background: rgba(255, 255, 255, .04); color: #9fb2c8; font-family: ui-monospace, SFMono-Regular, Consolas, monospace; font-size: 8.5px; font-weight: 700 }
.post-role { display: grid; place-items: center; flex: none; width: 20px; height: 20px; border-radius: 7px }
.post-role.is-owner { border: 1px solid rgba(231, 189, 122, .45); background: rgba(231, 189, 122, .12); color: #e7bd7a }
.post-role.is-super { border: 1px solid rgba(88, 190, 255, .4); background: rgba(88, 190, 255, .1); color: #8fd6ff }
.post-role.is-admin { border: 1px solid rgba(200, 241, 105, .35); background: rgba(200, 241, 105, .1); color: #d8f5a4 }
.post-pending-pill { flex: none }
.post-when { margin-inline-start: auto; color: #7c8899; font-size: 9px }
.post-actions { display: inline-flex; align-items: center; gap: 5px; flex: none }
.post-reply-to{display:flex;align-items:center;gap:7px;flex-wrap:wrap;padding:8px 12px;border:1px solid rgba(177,199,220,.12);border-radius:10px;background:rgba(255,255,255,.022);color:#8b98a9;font-size:9.5px}
.post-reply-to svg{color:#c8f169;flex:none}
.post-reply-to a{text-decoration:none}
.post-reply-to b{color:#d8f5a4;font-weight:800}
.post-reply-to small{flex-basis:100%;overflow:hidden;color:#7d8ea1;font-size:9px;white-space:nowrap;text-overflow:ellipsis}
.post-body { color: #c4ccda; font-size: 12px; line-height: 2.1; word-break: break-word }
.post-body :deep(p) { margin: 0 0 8px }
.post-body :deep(p:last-child) { margin-bottom: 0 }
.post-body :deep(.md-list) { margin: 4px 0 8px; padding-inline-start: 22px }
.post-body :deep(li) { margin: 3px 0 }
.post-body :deep(.md-quote) { margin: 6px 0; padding: 8px 13px; border-inline-start: 3px solid rgba(200, 241, 105, .5); border-radius: 8px; background: rgba(200, 241, 105, .07); color: #cbbdf5 }
.post-body :deep(.md-pre) { margin: 8px 0; padding: 11px 13px; border: 1px solid rgba(177, 199, 220, .13); border-radius: 11px; background: rgba(8, 11, 17, .8); overflow-x: auto; direction: ltr; text-align: left }
.post-body :deep(.md-pre code) { font-family: ui-monospace, 'JetBrains Mono', monospace; font-size: 11px; color: #b7e3a6; line-height: 1.9 }
.post-body :deep(.md-code) { padding: 1px 6px; border: 1px solid rgba(177, 199, 220, .13); border-radius: 6px; background: rgba(8, 11, 17, .7); color: #b7e3a6; font-family: ui-monospace, 'JetBrains Mono', monospace; font-size: 11px; direction: ltr; unicode-bidi: embed }
.post-body :deep(.md-link) { color: #c8f169; text-decoration: underline; text-underline-offset: 3px }
.post-body :deep(.md-link:hover) { color: #e5f7b5 }
.post-body :deep(.md-image-link) { display: inline-block; max-width: 100% }
.post-body :deep(.md-image) { display: block; max-width: min(100%, 520px); max-height: 420px; border: 1px solid rgba(177, 199, 220, .13); border-radius: 13px; margin: 6px 0; cursor: zoom-in; transition: border-color .16s }
.post-body :deep(.md-image:hover) { border-color: rgba(200, 241, 105, .5) }
@media (max-width: 700px) {
  .post-card { padding: 13px 14px }
  .post-when { display: none }
}
</style>
