<template>
  <div class="view-stack">
    <SectionHeading
      :eyebrow="$t('LIVE SUPPORT')"
      :title="$t('گفت‌وگوی زنده پشتیبانی')"
      :description="$t('نشست‌های فعال کاربران را ببینید، پاسخ دهید و گفت‌وگوها را ببندید.')"/>

    <div class="chat-admin-toolbar">
      <div class="segmented">
        <button v-for="option in sessionFilters" :key="option.value" type="button"
                :class="{ active: statusFilter === option.value }" @click="statusFilter = option.value">
          {{ option.label }}
        </button>
      </div>
      <div class="search-field chat-admin-search">
        <Search :size="15"/>
        <input v-model.trim="q" :placeholder="$t('جستجوی نام کاربر')">
      </div>
      <button class="btn btn-outline" @click="loadSessions"><RefreshCw :size="15"/> {{ $t('بروزرسانی') }}</button>
    </div>

    <div class="chat-admin-layout">
      <aside class="chat-admin-list" :class="{ collapsed: active }">
        <div v-if="loadingSessions" class="empty-inline">{{ $t('در حال دریافت اطلاعات...') }}</div>
        <template v-else>
          <div v-for="s in sortedSessions" :key="s.id" class="chat-admin-row" :class="{ pinned: s.pinned }">
            <button type="button"
                    class="chat-admin-item chat-session-item"
                    :class="{ current: active?.id === s.id }"
                    @click="selectSession(s)">
              <span class="session-avatar" @click.stop="openProfile(s)">{{ (s.account?.displayName || s.account?.username || '?').slice(0, 1).toUpperCase() }}</span>
              <span class="session-main">
                <b @click.stop="openProfile(s)" class="session-name-link">{{ s.account?.displayName || s.account?.username || $t('کاربر') }}</b>
                <small>@{{ s.account?.username || '—' }}</small>
                <small>{{ $t('آخرین پیام') }}: {{ formatDate(s.lastMessageAt) }}</small>
              </span>
              <span class="session-badges">
                <span class="chip chip-accent">{{ s.messageCount }} {{ $t('پیام') }}</span>
                <span class="status-pill" :class="s.status === 'open' ? 'status-open' : 'status-closed'"><i/>{{ s.status === 'open' ? $t('باز') : $t('بسته') }}</span>
              </span>
            </button>
            <button type="button" class="pin-button" :class="{ on: s.pinned }"
                    :title="s.pinned ? $t('برداشتن پین') : $t('پین کردن')"
                    @click="togglePin(s)">
              <Pin :size="14"/>
            </button>
          </div>
          <div v-if="!sessions.length" class="empty-inline">{{ $t('نشستی در این وضعیت وجود ندارد.') }}</div>
        </template>
      </aside>

      <section class="content-panel chat-conversation-panel">
        <template v-if="active">
          <header class="chat-conversation-head">
            <div class="conversation-owner" role="button" @click="openProfile(active)">
              <span class="session-avatar session-avatar-lg">{{ (active.account?.displayName || active.account?.username || '?').slice(0, 1).toUpperCase() }}</span>
              <div class="conversation-owner-text">
                <b class="owner-link">{{ active.account?.displayName || active.account?.username || $t('کاربر') }}</b>
                <small>@{{ active.account?.username || '—' }} · {{ formatDate(active.createdAt) }} · {{ $t('کلیک برای مشاهده پروفایل') }}</small>
              </div>
            </div>
            <div class="chat-head-actions">
              <button type="button" class="btn btn-quiet btn-sm chat-back-btn" @click="active = null; messages = []"><ChevronRight :size="14"/> {{ $t('بازگشت به فهرست') }}</button>
              <button type="button" class="pin-button pin-button-head" :class="{ on: active.pinned }"
                      :title="active.pinned ? $t('برداشتن پین') : $t('پین کردن')" @click="togglePin(active)">
                <Pin :size="14"/>
              </button>
              <button class="btn btn-outline btn-sm" @click="loadMessages"><RefreshCw :size="14"/> {{ $t('بروزرسانی') }}</button>
              <button v-if="active.status === 'open'" class="btn btn-quiet btn-sm chat-close-btn" @click="setStatus('closed')"><Lock :size="14"/> {{ $t('بستن گفت‌وگو') }}</button>
              <button v-else class="btn btn-outline btn-sm" @click="setStatus('open')"><Unlock :size="14"/> {{ $t('بازگشایی') }}</button>
            </div>
          </header>

          <div ref="messagesEl" class="chat-messages chat-admin-messages">
            <div v-for="m in messages" :key="m.id" class="chat-bubble" :class="m.senderType === 'admin' ? 'admin' : 'user'">
              <span v-if="m.senderType === 'admin'" class="chat-agent-name">{{ agentLabel(m) }}</span>
              <p v-if="m.body && m.body.trim()">{{ m.body }}</p>
              <AttachmentBubble v-if="m.attachmentUrl" :message="m" admin @preview="showMedia"/>
              <time>{{ formatDate(m.createdAt) }}</time>
            </div>
            <div v-if="!messages.length && !polling" class="empty-inline">{{ $t('هنوز پیامی رد و بدل نشده است.') }}</div>
          </div>

          <form v-if="active.status === 'open'" class="chat-composer" @submit.prevent="send">
            <AppFileInput v-model="file" compact :placeholder="$t('پیوست')"/>
            <input v-model="body" class="chat-input" :placeholder="$t('پاسخ به کاربر...')" maxlength="4000">
            <button type="submit" class="btn btn-primary" :disabled="sending || body.trim().length < 1">
              <Send :size="15"/> {{ sending ? $t('در حال ارسال...') : $t('ارسال') }}
            </button>
          </form>
          <div v-else class="chat-closed-note">
            <Lock :size="14"/>
            {{ $t('این گفت‌وگو بسته است؛ برای ارسال پیام ابتدا آن را بازگشایی کنید.') }}
          </div>
        </template>
        <div v-else class="chat-empty-detail">
          <MessagesSquare :size="34"/>
          <b>{{ $t('نشستی را انتخاب کنید') }}</b>
          <span>{{ $t('برای مشاهده و پاسخ به گفت‌وگو، یک نشست را از فهرست انتخاب کنید.') }}</span>
        </div>
      </section>
    </div>

    <UserProfileModal :open="profileOpen" :fetch-url="profileUrl" @close="profileOpen = false"/>
    <MediaLightbox :open="lightbox.open" :url="lightbox.url" :kind="lightbox.kind" @close="lightbox.open = false"/>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { Lock, MessagesSquare, Pin, RefreshCw, Search, Send, Unlock, ChevronRight } from 'lucide-vue-next'
import { api, endpoints, formatDate, notify, openSse, type SseHandle } from '../api/client'
import { t } from '../i18n'
import SectionHeading from '../components/SectionHeading.vue'
import AppFileInput from '../components/ui/AppFileInput.vue'
import AttachmentBubble from '../components/support/AttachmentBubble.vue'
import MediaLightbox from '../components/support/MediaLightbox.vue'
import UserProfileModal from '../components/support/UserProfileModal.vue'

const sessions = ref<any[]>([])
const loadingSessions = ref(true)
const statusFilter = ref<string>('open')
const q = ref('')
const openCount = ref(0)

const active = ref<any>(null)
const messages = ref<any[]>([])
const lastId = ref(0)
const polling = ref(false)
const body = ref('')
const file = ref<File | null>(null)
const sending = ref(false)
const messagesEl = ref<HTMLElement | null>(null)
const profileOpen = ref(false)
const profileUrl = ref<string | null>(null)
const lightbox = ref({ open: false, url: '', kind: 'image' })

const sessionFilters = [
  { value: 'open', label: t('باز') },
  { value: 'closed', label: t('بسته') },
  { value: '', label: t('همه') }
]

let pollTimer: ReturnType<typeof setInterval> | null = null
let listTimer: ReturnType<typeof setInterval> | null = null
let listStream: SseHandle | null = null
let activeStream: SseHandle | null = null
let qTimer: ReturnType<typeof setTimeout> | null = null

const hasActive = computed(() => !!active.value)

/** Pinned sessions first, then most recent activity. */
const sortedSessions = computed(() =>
  [...sessions.value].sort((a, b) => Number(b.pinned || false) - Number(a.pinned || false)))

watch(statusFilter, () => loadSessions())
watch(q, () => {
  if (qTimer) clearTimeout(qTimer)
  qTimer = setTimeout(() => loadSessions(), 400)
})

function agentLabel(m: any) {
  const name = m?.sender?.displayName || m?.sender?.username || ''
  return `${t('پشتیبان')}${name ? `: ${name}` : ''}`
}

function showMedia(payload: { url: string; kind: string }) {
  lightbox.value = { open: true, url: payload.url, kind: payload.kind }
}

function openProfile(session: any) {
  if (!session?.id) return
  profileUrl.value = `/v1/admin/support/chat/${session.id}/profile`
  profileOpen.value = true
}

async function togglePin(session: any) {
  if (!session?.id) return
  try {
    await api.patch(`/v1/admin/support/chat/${session.id}/pin`, { pinned: !session.pinned })
    session.pinned = !session.pinned
    if (active.value?.id === session.id) active.value = { ...active.value, pinned: session.pinned }
    await loadSessions()
  } catch (e: any) {
    notify(e.message, 'error')
  }
}

async function loadSessions() {
  loadingSessions.value = true
  try {
    const params = new URLSearchParams()
    if (statusFilter.value) params.set('status', statusFilter.value)
    if (q.value) params.set('q', q.value)
    const data = await api.get<any>(`${endpoints.adminChatSessions}?${params}`)
    sessions.value = data?.items || []
    openCount.value = Number(data?.openCount ?? 0)
    if (active.value) {
      const fresh = sessions.value.find((s) => s.id === active.value?.id)
      if (fresh) active.value = { ...active.value, ...fresh }
      else if (statusFilter.value !== '') {
        active.value = null
        messages.value = []
      }
    }
  } catch (e: any) {
    notify(e.message, 'error')
  } finally {
    loadingSessions.value = false
  }
}

function selectSession(s: any) {
  active.value = s
  lastId.value = 0
  messages.value = []
  void loadMessages()
}

async function loadMessages() {
  if (!active.value) return
  polling.value = true
  try {
    const data = await api.get<any>(endpoints.adminChatPoll(active.value.id, lastId.value))
    const incoming = data?.messages || []
    if (incoming.length) {
      const seen = new Set(messages.value.map((m) => m.id))
      for (const m of incoming) if (!seen.has(m.id)) messages.value.push(m)
      await nextTick()
      if (messagesEl.value) messagesEl.value.scrollTop = messagesEl.value.scrollHeight
    }
    if (data?.lastId != null) lastId.value = Number(data.lastId)
    if (data?.session) active.value = { ...active.value, ...data.session }
  } catch (e: any) {
    notify(e.message, 'error')
  } finally {
    polling.value = false
  }
}

async function send() {
  if (!active.value || body.value.trim().length < 1) return
  sending.value = true
  try {
    const form = new FormData()
    form.append('body', body.value.trim())
    if (file.value) form.append('file', file.value)
    await api.upload(endpoints.adminChatSend(active.value.id), form)
    body.value = ''
    file.value = null
    await loadMessages()
  } catch (e: any) {
    notify(e.message, 'error')
  } finally {
    sending.value = false
  }
}

async function setStatus(next: 'open' | 'closed') {
  if (!active.value) return
  try {
    await api.patch(endpoints.adminChatStatus(active.value.id), { status: next })
    active.value = { ...active.value, status: next }
    notify(t('وضعیت گفت‌وگو تغییر کرد.'))
    await loadSessions()
  } catch (e: any) {
    notify(e.message, 'error')
  }
}

onMounted(() => {
  loadSessions()
  pollTimer = setInterval(() => { if (hasActive.value && !sending.value) void loadMessages() }, 2500)
  listTimer = setInterval(() => { void loadSessions() }, 10000)
  // Realtime: the sessions dashboard refreshes instantly on any chat activity.
  listStream = openSse(endpoints.adminChatSessionsStream, (name, data) => {
    if (name === 'sessions') void loadSessions()
  })
})

onBeforeUnmount(() => {
  if (pollTimer) clearInterval(pollTimer)
  if (listTimer) clearInterval(listTimer)
  if (qTimer) clearTimeout(qTimer)
  if (listStream) { listStream.close(); listStream = null }
  if (activeStream) { activeStream.close(); activeStream = null }
})
</script>

<style scoped>
.chat-admin-toolbar { display: flex; align-items: center; gap: 10px; flex-wrap: wrap }
.chat-admin-search { max-width: 280px }
.chat-admin-row { position: relative; display: flex; align-items: stretch }
.chat-admin-row .chat-admin-item { flex: 1; min-width: 0 }
.chat-admin-row.pinned .chat-admin-item { border-color: rgba(163, 230, 53, .35); background: rgba(163, 230, 53, .05) }
.pin-button { display: grid; place-items: center; flex: none; width: 32px; margin-inline-start: 6px; border: 1px solid var(--line-strong); border-radius: 10px; background: rgba(255, 255, 255, .02); color: #7c8899; cursor: pointer; transition: color .15s, border-color .15s, background .15s }
.pin-button:hover { color: #bef264; border-color: rgba(163, 230, 53, .45) }
.pin-button.on { color: #bef264; border-color: rgba(163, 230, 53, .5); background: rgba(163, 230, 53, .1) }
.pin-button-head { width: 34px; height: 34px }
.chat-session-item { align-items: flex-start; width: 100% }
.session-avatar { display: grid; place-items: center; flex: none; width: 34px; height: 34px; border: 1px solid var(--line-strong); border-radius: 10px; background: linear-gradient(140deg, rgba(200,241,105,.18), rgba(35,48,72,.35)); color: #efffc9; font-size: 12px; font-weight: 900; cursor: pointer }
.session-avatar-lg { width: 40px; height: 40px }
.session-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; text-align: start }
.session-main b { color: #e6eaf2; font-size: 11px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis }
.session-name-link { cursor: pointer; text-decoration: underline dotted rgba(200,241,105,.4); text-underline-offset: 3px }
.session-main small { color: #7c8899; font-size: 9px }
.session-badges { display: flex; flex-direction: column; align-items: flex-end; gap: 4px; flex: none }
.chat-conversation-panel { display: flex; flex-direction: column; min-height: 520px; overflow: hidden }
.chat-conversation-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 13px 15px; border-bottom: 1px solid var(--line); flex-wrap: wrap }
.conversation-owner { display: flex; align-items: center; gap: 11px; min-width: 0; cursor: pointer }
.conversation-owner-text { display: flex; flex-direction: column; min-width: 0; line-height: 1.5 }
.conversation-owner-text b { color: #f0eaff; font-size: 12.5px }
.owner-link { text-decoration: underline dotted rgba(200,241,105,.4); text-underline-offset: 3px }
.conversation-owner-text small { color: #7c8899; font-size: 9.5px }
.chat-head-actions { display: flex; align-items: center; gap: 7px; flex-wrap: wrap }
.chat-close-btn { color: #f4b3bb }
.chat-admin-messages { flex: 1; max-height: 440px }
.chat-agent-name { display: block; color: rgba(200,241,105,.85); font-size: 8.5px; font-weight: 800; margin-bottom: 3px }
.chat-bubble p { margin: 0; white-space: pre-wrap; word-break: break-word }
.chat-input { flex: 1; min-width: 160px; min-height: 38px; padding: 0 12px; border: 1px solid var(--line-strong); border-radius: 10px; background: rgba(255,255,255,.03); color: #e6eaf2; font-size: 11px; outline: none }
.chat-input:focus { border-color: rgba(200,241,105,.5) }
.chat-closed-note { display: flex; align-items: center; gap: 9px; margin: 10px 14px 14px; padding: 11px 14px; border: 1px solid rgba(237,146,157,.28); border-radius: 12px; background: rgba(237,146,157,.07); color: #f4b3bb; font-size: 10.5px; font-weight: 700 }
.chat-empty-detail { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; padding: 40px; color: #697789; text-align: center }
.chat-empty-detail b { color: #c9d2df; font-size: 13px }
.chat-empty-detail span { font-size: 10.5px; line-height: 1.8; max-width: 320px }
.chat-back-btn { display: none }
@media (max-width: 980px) {
  .chat-back-btn { display: inline-flex }
}
@media (max-width: 980px) {
  .chat-admin-list.collapsed { display: none }
  .chat-admin-list:not(.collapsed) { width: 100% }
}
@media (max-width: 640px) {
  .chat-admin-toolbar { gap: 8px }
  .chat-admin-search { max-width: none; flex: 1 }
  .session-badges { flex-direction: row }
}
</style>
