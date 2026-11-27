<script setup lang="ts">
/**
 * Live support chat widget — REALTIME via Server-Sent Events with a 5s polling
 * fallback. Image/file attachments, session open/close. Shown on every public
 * page for logged-in users.
 * Session state always syncs with the server: closing resets to a clean
 * "conversation closed" screen and sending transparently recovers by
 * starting a fresh session when the old one is gone/closed.
 */
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { Headset, MessageSquare, Paperclip, Plus, Send, X } from 'lucide-vue-next'
import { api, endpoints, formatDate, notify, openSse, type SseHandle } from '../api/client'
import { t } from '../i18n'
import RaylerVideoPlayer from './media/RaylerVideoPlayer.vue'

interface ChatMessage {
  id: number; body: string; senderType: string; senderUserId?: number
  sender?: { username?: string; displayName?: string } | null
  attachmentUrl?: string | null; attachmentName?: string | null; attachmentType?: string | null
  createdAt?: string
}

const open = ref(false)
const onlineAdmins = ref<any[]>([])
async function loadOnlineAdmins(){try{const data=await api.get<any>('/v1/support/chat/online-admins');onlineAdmins.value=(data?.items||[]).slice(0,3)}catch{onlineAdmins.value=[]}}
function adminInitial(admin:any){return String(admin?.display_name||'R').trim().slice(0,1).toUpperCase()}
const messages = ref<ChatMessage[]>([])
const draft = ref('')
const file = ref<File | null>(null)
const lastId = ref(0)
const sending = ref(false)
const sessionStatus = ref<string | null>(null)
const messagesEl = ref<HTMLElement | null>(null)
const fileInputEl = ref<HTMLInputElement | null>(null)
let timer: number | null = null
let stream: SseHandle | null = null

const isImage = (message: ChatMessage) => {
  const mime = String(message.attachmentType || '')
  if (mime.startsWith('image/')) return true
  const source = String(message.attachmentName || message.attachmentUrl || '')
  return /\.(png|jpe?g|gif|webp)$/i.test(source)
}

const isVideo = (message: ChatMessage) => {
  const mime = String(message.attachmentType || '')
  if (mime.startsWith('video/')) return true
  const source = String(message.attachmentName || message.attachmentUrl || '')
  return /\.(mp4|webm|mov)$/i.test(source)
}

const senderLabel = (message: ChatMessage) => {
  if (message.senderType !== 'admin') return ''
  const name = message.sender?.displayName || message.sender?.username || ''
  return `${t('پشتیبان')}${name ? `: ${name}` : ''}`
}

const isClosed = () => sessionStatus.value === 'closed'

/** Fetches the current (latest) session — open or closed — to sync widget state. */
async function syncSession() {
  try {
    const data = await api.get<any>(endpoints.chatMy)
    resetFromServer(data)
  } catch { /* widget stays silent */ }
}

function resetFromServer(data: any) {
  const status = data?.session?.status || null
  if (!data?.session) {
    sessionStatus.value = null
    return
  }
  if (sessionStatus.value === 'closed' && status !== 'open') {
    sessionStatus.value = 'closed'
    return
  }
  if (status === 'open' && isClosed()) {
    // server says a fresh open session exists — adopt it
    messages.value = []
    lastId.value = 0
  }
  sessionStatus.value = status
  ingest(data)
}

function ingest(data: any) {
  const incoming: ChatMessage[] = data?.messages || []
  if (incoming.length) {
    const seen = new Set(messages.value.map((m) => m.id))
    for (const message of incoming) if (!seen.has(message.id)) messages.value.push(message)
    lastId.value = Math.max(lastId.value, Number(data?.lastId || lastId.value))
    requestAnimationFrame(scrollDown)
  }
  if (data?.session?.status) sessionStatus.value = data.session.status
}

/** Realtime message from the SSE stream. */
function ingestEvent(raw: string) {
  try {
    const event = JSON.parse(raw)
    if (event?.body === undefined) return
    const message: ChatMessage = {
      id: Number(event.id),
      body: event.body,
      senderType: event.senderType,
      senderUserId: event.senderUserId,
      attachmentUrl: event.attachmentUrl,
      attachmentName: event.attachmentName,
      attachmentType: event.attachmentType,
      createdAt: event.createdAt
    }
    if (messages.value.some((m) => m.id === message.id)) return
    messages.value.push(message)
    requestAnimationFrame(scrollDown)
  } catch { /* malformed event */ }
}

/** Opens the realtime SSE stream; the lightweight poll loop stays as a fallback. */
function connectStream() {
  if (stream) { stream.close(); stream = null }
  stream = openSse(endpoints.chatStream, (name, data) => {
    if (name === 'ready') return
    if (name === 'message') ingestEvent(data)
    else if (name === 'session') void syncSession()
  })
}

async function poll() {
  if (!open.value) return
  try {
    const data = await api.get<any>(endpoints.chatPoll(lastId.value))
    if (!data?.session) {
      if (!messages.value.length) sessionStatus.value = null
      return
    }
    const status = data.session.status
    if (status === 'closed' && sessionStatus.value !== 'closed') {
      sessionStatus.value = 'closed'
      await syncSession()
      return
    }
    if (status === 'open' && isClosed()) {
      messages.value = []
      lastId.value = 0
      sessionStatus.value = 'open'
    }
    ingest(data)
  } catch { /* transient */ }
}

function scrollDown() {
  const el = messagesEl.value
  if (el) el.scrollTop = el.scrollHeight
}

async function toggle() {
  open.value = !open.value
  if (open.value) {
    // Opening the panel is read-only. A support thread is created by the
    // server only when the customer sends their first message.
    await Promise.all([syncSession(),loadOnlineAdmins()])
    connectStream()
    requestAnimationFrame(scrollDown)
  }
}

function pickFile(event: Event) {
  const input = event.target as HTMLInputElement
  file.value = input.files?.[0] || null
}

function clearFile() {
  file.value = null
  if (fileInputEl.value) fileInputEl.value.value = ''
}

function sessionGone(error: any) {
  const text = String(error?.message || '')
  return text.includes('chat_not_found') || text.includes('chat_session_closed') || text.includes('گفت‌وگو یافت نشد')
}

async function send() { return sendMessage(true) }

async function sendMessage(retry = true) {
  const body = draft.value.trim()
  if (!body && !file.value) return
  if (sending.value) return
  sending.value = true
  try {
    const form = new FormData()
    if (body) form.set('body', body)
    if (file.value) form.set('file', file.value)
    const data = await api.upload<any>(endpoints.chatSend, form)
    ingest(data)
    draft.value = ''
    clearFile()
  } catch (error: any) {
    if (retry && sessionGone(error)) {
      // The message endpoint creates/reopens a session atomically. Retrying
      // the message is sufficient; do not create an empty admin-visible chat.
      messages.value = []
      lastId.value = 0
      sessionStatus.value = null
      return sendMessage(false)
    }
    notify(error?.message || t('ارسال پیام انجام نشد.'), 'error')
  } finally { sending.value = false }
}

async function startNewConversation() {
  // Keep the next conversation lazy: it becomes an admin-visible session
  // only after the first actual user message reaches the server.
  messages.value = []
  lastId.value = 0
  sessionStatus.value = null
}

async function closeChat() {
  try { await api.post(endpoints.chatClose) } catch { /* ignore */ }
  sessionStatus.value = 'closed'
  // server state is authoritative; local state resets to the closed screen
}

onMounted(() => {
  timer = window.setInterval(poll, 2500)
  // Connect the realtime stream immediately (widget is mounted once auth is ready).
  connectStream()
})
onBeforeUnmount(() => {
  if (timer) window.clearInterval(timer)
  if (stream) { stream.close(); stream = null }
})
</script>

<template>
  <div v-if="open" class="chat-window">
    <div class="chat-window-head">
      <span class="chat-head-avatar"><Headset :size="17" /></span>
      <div style="flex:1;min-width:0">
        <b>{{ $t('پشتیبانی آنلاین Rayler') }}</b>
        <small>{{ isClosed() ? $t('گفت‌وگو پایان یافته است') : $t('پاسخگویی در چند دقیقه') }}</small>
      </div>
      <button type="button" class="app-modal-close" @click="open = false"><X :size="15" /></button>
    </div>
    <div class="chat-online-team"><div class="chat-online-avatars"><span v-for="(admin,index) in onlineAdmins" :key="admin.id || index" class="chat-online-avatar" :title="admin.display_name"><img v-if="admin.avatar_url" :src="admin.avatar_url" :alt="admin.display_name"/><b v-else>{{ adminInitial(admin) }}</b></span><span v-if="!onlineAdmins.length" class="chat-online-avatar fallback"><Headset :size="13"/></span></div><div><b>{{ $t('تیم پشتیبانی آنلاین') }}</b><small>{{ onlineAdmins.length ? $t('{count} مدیر آنلاین', {count:onlineAdmins.length}) : $t('پیام شما ثبت می‌شود و پاسخ ارسال خواهد شد.') }}</small></div><i></i></div>
    <div ref="messagesEl" class="chat-messages">
      <div v-if="!messages.length" class="empty-inline">{{ $t('سلام! سوال خود را بپرسید؛ همکاران ما به‌زودی پاسخ می‌دهند.') }}</div>
      <div v-for="message in messages" :key="message.id" class="chat-bubble" :class="message.senderType === 'admin' ? 'admin' : 'user'">
        <span v-if="senderLabel(message)" class="chat-agent-name">{{ senderLabel(message) }}</span>
        <template v-if="message.body && message.body !== ' '">{{ message.body }}</template>
        <img v-if="message.attachmentUrl && isImage(message)" :src="message.attachmentUrl" alt="">
        <RaylerVideoPlayer v-else-if="message.attachmentUrl && isVideo(message)" class="chat-video" :src="message.attachmentUrl" />
        <a v-else-if="message.attachmentUrl" class="chat-attachment" :href="message.attachmentUrl" target="_blank" rel="noreferrer">
          <Paperclip :size="12" />{{ message.attachmentName || $t('فایل پیوست') }}
        </a>
        <time>{{ formatDate(message.createdAt) }}</time>
      </div>
    </div>
    <template v-if="!isClosed()">
      <div class="chat-composer">
        <button type="button" class="icon-button" :title="$t('پیوست فایل')" @click="fileInputEl?.click()"><Paperclip :size="15" /></button>
        <input ref="fileInputEl" type="file" class="app-file-input" @change="pickFile">
        <span v-if="file" class="chip chip-accent" style="max-width:120px;overflow:hidden">{{ file.name }} <button type="button" style="background:none;border:0;color:inherit;cursor:pointer" @click="clearFile">✕</button></span>
        <input v-model="draft" type="text" :placeholder="$t('پیام خود را بنویسید...')" @keydown.enter="send">
        <button type="button" class="btn btn-primary btn-sm" :disabled="sending || (!draft.trim() && !file)" @click="send"><Send :size="14" /></button>
      </div>
    </template>
    <div v-else class="chat-closed-panel">
      <p>{{ $t('گفت‌وگو بسته شد') }}</p>
      <small>{{ $t('این گفت‌وگو پایان یافته است؛ برای ادامه گفت‌وگوی جدیدی شروع کنید.') }}</small>
      <button type="button" class="btn btn-primary btn-sm" :disabled="sending" @click="startNewConversation">
        <Plus :size="14" /> {{ $t('شروع گفت‌وگوی جدید') }}
      </button>
    </div>
  </div>
  <button type="button" class="chat-fab" :title="$t('پشتیبانی آنلاین')" @click="toggle">
    <MessageSquare v-if="open" :size="22" />
    <Headset v-else :size="23" />
  </button>
</template>
<style scoped>
.chat-online-team{display:flex;align-items:center;gap:10px;padding:10px 14px;border-bottom:1px solid var(--line);background:rgba(200,241,105,.035)}.chat-online-avatars{display:flex;align-items:center;padding-inline-start:4px}.chat-online-avatar{width:29px;height:29px;margin-inline-start:-5px;display:grid;place-items:center;overflow:hidden;border:2px solid #11151b;border-radius:50%;background:#29313a;color:#d8edaa;font-size:10px;font-weight:900}.chat-online-avatar img{width:100%;height:100%;object-fit:cover}.chat-online-avatar.fallback{color:#c8f169}.chat-online-team>div:nth-child(2){display:grid;gap:2px;min-width:0}.chat-online-team>div:nth-child(2) b{font-size:9.5px;color:#e8ebef}.chat-online-team>div:nth-child(2) small{font-size:8px;color:var(--muted)}.chat-online-team>i{width:7px;height:7px;margin-inline-start:auto;border-radius:50%;background:#8ddb59;box-shadow:0 0 9px rgba(141,219,89,.65)}
.chat-head-avatar{display:grid;place-items:center;width:36px;height:36px;border-radius:11px;background:linear-gradient(135deg,#a9d94a,#a9d94a);color:#11160c}
.chat-agent-name{display:block;color:rgba(200,241,105,.85);font-size:8.5px;font-weight:800;margin-bottom:3px}
.chat-video{width:100%;max-width:250px;aspect-ratio:16/9;max-height:300px;border-radius:10px;border:1px solid var(--line-strong);overflow:hidden;margin:4px 0;background:#05080c}
.chat-closed-panel{display:flex;flex-direction:column;align-items:center;gap:6px;padding:14px 16px;border-top:1px solid var(--line);text-align:center}
.chat-closed-panel p{margin:0;color:#f0eaff;font-size:12px;font-weight:900}
.chat-closed-panel small{color:#8b98a9;font-size:9.5px;line-height:1.8}
.chat-closed-panel .btn{margin-top:4px}
</style>
