<template>
  <div class="view-stack">
    <SectionHeading
      :eyebrow="$t('CUSTOMER SUPPORT')"
      :title="$t('مرکز پشتیبانی')"
      :description="$t('درخواست‌های کاربران را مدیریت کنید و پاسخ‌ها را در همان تیکت ارسال کنید.')"/>

    <div class="support-admin-layout">
      <aside class="content-panel support-list-panel" :class="{ collapsed: active }">
        <div class="search-toolbar support-list-toolbar">
          <div class="search-field">
            <Search :size="15"/>
            <input v-model.trim="q" :placeholder="$t('جستجوی موضوع یا شماره تیکت')">
          </div>
          <AppSelect v-model="status" :options="statusOptions" :placeholder="$t('همه وضعیت‌ها')" :searchable="false"/>
          <AppSelect v-model="department" :options="departmentOptions" :placeholder="$t('همه دپارتمان‌ها')" :searchable="false"/>
        </div>
        <div v-if="loading" class="empty-inline">{{ $t('در حال دریافت اطلاعات...') }}</div>
        <div v-else-if="tickets.length" class="support-list-items">
          <div v-for="ticket in sortedTickets" :key="ticket.id" class="support-ticket-wrap" :class="{ pinned: ticket.pinned }">
            <button type="button"
                    class="chat-admin-item support-ticket-row"
                    :class="{ current: active?.id === ticket.id }"
                    @click="openTicket(ticket)">
              <span class="ticket-avatar" @click.stop="openProfile(ticket)">{{ (ticket.owner?.displayName || ticket.owner?.username || '?').slice(0, 1).toUpperCase() }}</span>
              <span class="ticket-row-main">
                <b>{{ ticket.subject }}</b>
                <small>{{ ticket.ticketNumber }} · @{{ ticket.owner?.username || 'user' }}</small>
                <small>{{ $t('آخرین پیام') }}: {{ formatDate(ticket.lastMessageAt) }}</small>
              </span>
              <span class="ticket-row-badges">
                <span class="chip chip-accent">{{ ticket.messageCount }} {{ $t('پیام') }}</span>
                <span class="chip">{{ departmentLabel(ticket.department) }}</span>
                <span class="status-pill" :class="pillClass(ticket.status)"><i/>{{ statusLabel(ticket.status) }}</span>
              </span>
            </button>
            <button type="button" class="pin-button" :class="{ on: ticket.pinned }"
                    :title="ticket.pinned ? $t('برداشتن پین') : $t('پین کردن')"
                    @click="togglePin(ticket)">
              <Pin :size="14"/>
            </button>
          </div>
        </div>
        <div v-else class="empty-inline">{{ $t('تیکتی پیدا نشد. در این فیلتر درخواستی وجود ندارد.') }}</div>
        <AppPagination
          :page="page"
          :size="size"
          :total="total"
          @update:page="page = $event; load()"
          @update:size="size = $event; page = 0; load()"/>
      </aside>

      <section class="content-panel support-conversation-panel">
        <template v-if="active">
          <header class="conversation-head">
            <div class="conversation-owner" role="button" @click="openProfile(active)">
              <span class="ticket-avatar ticket-avatar-lg">{{ (active.owner?.displayName || active.owner?.username || '?').slice(0, 1).toUpperCase() }}</span>
              <div class="conversation-owner-text">
                <b class="owner-link">{{ active.owner?.displayName || active.owner?.username || $t('کاربر') }}</b>
                <small>@{{ active.owner?.username || '—' }} · {{ departmentLabel(active.department) }} · {{ formatDate(active.createdAt) }} · {{ $t('کلیک برای مشاهده پروفایل') }}</small>
              </div>
            </div>
            <div class="conversation-head-actions">
              <button type="button" class="btn btn-quiet btn-sm chat-back-btn" @click="active = null"><ChevronRight :size="14"/> {{ $t('بازگشت به فهرست') }}</button>
              <AppSelect
                :model-value="active.status"
                :options="statusOptions"
                :searchable="false"
                class="conversation-status-select"
                @update:model-value="changeStatus(String($event ?? ''))"/>
            </div>
          </header>

          <div ref="messagesEl" class="chat-messages conversation-messages">
            <template v-for="m in active.messages || []" :key="m.id">
              <div v-if="m.body && m.body.trim() && !m.staffReply" class="chat-bubble user">
                <span v-if="m.author" class="chat-author">{{ m.author }}</span>
                <p>{{ m.body }}</p>
                <AttachmentBubble v-if="m.attachmentUrl" :message="m" @preview="showMedia"/>
                <time>{{ formatDate(m.createdAt) }}</time>
              </div>
              <div v-if="m.staffReply" class="chat-bubble admin">
                <span class="chat-author chat-agent-name">{{ m.author || $t('تیم پشتیبانی') }}</span>
                <p v-if="m.body && m.body.trim()">{{ m.body }}</p>
                <AttachmentBubble v-if="m.attachmentUrl" :message="m" @preview="showMedia"/>
                <time>{{ formatDate(m.createdAt) }}</time>
              </div>
            </template>
          </div>

          <form class="chat-composer support-composer" @submit.prevent="sendReply">
            <AppFileInput v-model="replyFile" compact :placeholder="$t('پیوست')"/>
            <textarea v-model="replyBody" class="form-control support-composer-input" rows="2"
                      maxlength="8000" :placeholder="$t('پاسخ تیم پشتیبانی...')"/>
            <button type="submit" class="btn btn-primary" :disabled="sending || replyBody.trim().length < 2">
              <Send :size="15"/> {{ sending ? $t('در حال ارسال...') : $t('ارسال پاسخ') }}
            </button>
          </form>
        </template>
        <div v-else class="support-empty-detail">
          <MessageSquareText :size="34"/>
          <b>{{ $t('درخواستی را انتخاب کنید') }}</b>
          <span>{{ $t('برای مشاهده گفتگو، یک تیکت را از فهرست انتخاب کنید.') }}</span>
        </div>
      </section>
    </div>

    <UserProfileModal :open="profileOpen" :fetch-url="profileUrl" @close="profileOpen = false"/>
    <MediaLightbox :open="lightbox.open" :url="lightbox.url" :kind="lightbox.kind" @close="lightbox.open = false"/>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ChevronRight, MessageSquareText, Pin, Search, Send } from 'lucide-vue-next'
import { api, endpoints, formatDate, notify, openSse, type SseHandle } from '../api/client'
import { t } from '../i18n'
import SectionHeading from '../components/SectionHeading.vue'
import AppFileInput from '../components/ui/AppFileInput.vue'
import AppPagination from '../components/ui/AppPagination.vue'
import AppSelect from '../components/ui/AppSelect.vue'
import AttachmentBubble from '../components/support/AttachmentBubble.vue'
import MediaLightbox from '../components/support/MediaLightbox.vue'
import UserProfileModal from '../components/support/UserProfileModal.vue'

const tickets = ref<any[]>([])
const active = ref<any>(null)
const loading = ref(true)
const q = ref('')
const status = ref<string | null>('')
const department = ref<string | null>('')
const page = ref(0)
const size = ref(12)
const total = ref(0)
const sending = ref(false)
const replyBody = ref('')
const replyFile = ref<File | null>(null)
const messagesEl = ref<HTMLElement | null>(null)
const profileOpen = ref(false)
const profileUrl = ref<string | null>(null)
const lightbox = ref({ open: false, url: '', kind: 'image' })

const statusOptions = [
  { value: 'open', label: t('باز') },
  { value: 'in_progress', label: t('در حال بررسی') },
  { value: 'waiting_user', label: t('در انتظار کاربر') },
  { value: 'resolved', label: t('حل‌شده') },
  { value: 'closed', label: t('بسته') }
]

const statusLabels: Record<string, string> = {
  open: t('باز'), in_progress: t('در حال بررسی'), waiting_user: t('در انتظار کاربر'),
  resolved: t('حل‌شده'), closed: t('بسته')
}
const departmentLabels: Record<string, string> = {
  general: t('عمومی'), technical: t('فنی'), billing: t('مالی و پرداخت'),
  license: t('لایسنس'), account: t('حساب کاربری'), other: t('سایر')
}

/** Server-side department filter; empty string means "all departments". */
const departmentOptions = [
  { value: '', label: t('همه دپارتمان‌ها') },
  { value: 'general', label: t('عمومی') },
  { value: 'billing', label: t('مالی') },
  { value: 'technical', label: t('فنی') },
  { value: 'license', label: t('لایسنس') },
  { value: 'account', label: t('حساب') },
  { value: 'other', label: t('سایر') }
]

/** Server already sorts pinned-first; keep it stable client-side too. */
const sortedTickets = computed(() =>
  [...tickets.value].sort((a, b) => Number(b.pinned || false) - Number(a.pinned || false)))

function statusLabel(s: string) { return statusLabels[s] || s }
function departmentLabel(s: string) { return departmentLabels[s] || s }
function pillClass(s: string) {
  return s === 'resolved' ? 'status-active' : `status-${s}`
}

function showMedia(payload: { url: string; kind: string }) {
  lightbox.value = { open: true, url: payload.url, kind: payload.kind }
}

function openProfile(ticket: any) {
  if (!ticket?.id) return
  profileUrl.value = `/v1/admin/support/tickets/${encodeURIComponent(String(ticket.id))}/profile`
  profileOpen.value = true
}

async function togglePin(ticket: any) {
  if (!ticket?.id) return
  try {
    await api.patch(`/v1/admin/support/tickets/${encodeURIComponent(String(ticket.id))}/pin`, { pinned: !ticket.pinned })
    ticket.pinned = !ticket.pinned
    if (active.value?.id === ticket.id) active.value = { ...active.value, pinned: ticket.pinned }
    await load()
  } catch (e: any) {
    notify(e.message, 'error')
  }
}

let ticketStream: SseHandle | null = null
let fallbackTimer: number | null = null
let debounceTimer: ReturnType<typeof setTimeout> | null = null
watch(q, () => {
  if (debounceTimer) clearTimeout(debounceTimer)
  debounceTimer = setTimeout(() => { page.value = 0; load() }, 400)
})
watch(status, () => { page.value = 0; load() })
watch(department, () => { page.value = 0; load() })

async function load() {
  loading.value = true
  try {
    const params = new URLSearchParams({ page: String(page.value), size: String(size.value) })
    if (q.value) params.set('q', q.value)
    if (status.value) params.set('status', String(status.value))
    if (department.value) params.set('department', String(department.value))
    const data = await api.get<any>(`${endpoints.adminSupportTickets}?${params}`)
    tickets.value = data?.items || []
    total.value = Number(data?.total ?? tickets.value.length)
    if (active.value) {
      const fresh = tickets.value.find((x) => x.id === active.value?.id)
      if (fresh) await openTicket(fresh, true)
    }
  } catch (e: any) {
    notify(e.message, 'error')
  } finally {
    loading.value = false
  }
}

async function openTicket(ticket: any, keepQuiet = false) {
  try {
    active.value = await api.get<any>(`/v1/admin/support/tickets/${encodeURIComponent(String(ticket.id))}`)
    if (!keepQuiet) await nextTick()
    scrollToBottom()
  } catch (e: any) {
    notify(e.message, 'error')
  }
}

function scrollToBottom() {
  if (messagesEl.value) messagesEl.value.scrollTop = messagesEl.value.scrollHeight
}

async function changeStatus(next: string) {
  if (!active.value || !next || next === active.value.status) return
  try {
    active.value = await api.patch<any>(`/v1/admin/support/tickets/${encodeURIComponent(String(active.value.id))}`, { status: next })
    notify(t('وضعیت تیکت تغییر کرد.'))
    await load()
  } catch (e: any) {
    notify(e.message, 'error')
  }
}

async function sendReply() {
  if (!active.value || replyBody.value.trim().length < 2) return
  sending.value = true
  try {
    const form = new FormData()
    form.append('body', replyBody.value.trim())
    if (replyFile.value) form.append('file', replyFile.value)
    await api.upload(endpoints.adminSupportTicketReply(String(active.value.id)), form)
    replyBody.value = ''
    replyFile.value = null
    notify(t('پاسخ ارسال شد.'))
    await openTicket(active.value, true)
    await load()
  } catch (e: any) {
    notify(e.message, 'error')
  } finally {
    sending.value = false
  }
}

onMounted(async()=>{await load();ticketStream=openSse('/v1/admin/support/tickets/stream',()=>{void load()});fallbackTimer=window.setInterval(()=>{void load()},15000)})
onBeforeUnmount(() => { if (debounceTimer) clearTimeout(debounceTimer); ticketStream?.close(); if(fallbackTimer)clearInterval(fallbackTimer) })
</script>

<style scoped>
.support-admin-layout { display: grid; grid-template-columns: 380px 1fr; gap: 17px; align-items: start }
.support-list-panel { display: flex; flex-direction: column; gap: 10px; padding: 14px }
.support-list-toolbar { flex-direction: column; align-items: stretch; display: flex; gap: 9px }
.support-list-items { display: flex; flex-direction: column; gap: 8px; max-height: 560px; overflow-y: auto }
.support-ticket-wrap { position: relative; display: flex; align-items: stretch }
.support-ticket-wrap .support-ticket-row { flex: 1; min-width: 0 }
.support-ticket-wrap.pinned .support-ticket-row { border-color: rgba(163, 230, 53, .35); background: rgba(163, 230, 53, .05) }
.support-ticket-row { align-items: flex-start }
.ticket-avatar { display: grid; place-items: center; flex: none; width: 34px; height: 34px; border: 1px solid var(--line-strong); border-radius: 10px; background: linear-gradient(140deg, rgba(200,241,105,.18), rgba(35,48,72,.35)); color: #efffc9; font-size: 12px; font-weight: 900; cursor: pointer }
.ticket-avatar-lg { width: 40px; height: 40px }
.ticket-row-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; text-align: start }
.ticket-row-main b { color: #e6eaf2; font-size: 11px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis }
.ticket-row-main small { color: #7c8899; font-size: 9px }
.ticket-row-badges { display: flex; flex-direction: column; align-items: flex-end; gap: 4px; flex: none }
.pin-button { display: grid; place-items: center; flex: none; width: 32px; margin-inline-start: 6px; border: 1px solid var(--line-strong); border-radius: 10px; background: rgba(255, 255, 255, .02); color: #7c8899; cursor: pointer; transition: color .15s, border-color .15s, background .15s }
.pin-button:hover { color: #bef264; border-color: rgba(163, 230, 53, .45) }
.pin-button.on { color: #bef264; border-color: rgba(163, 230, 53, .5); background: rgba(163, 230, 53, .1) }
.support-conversation-panel { display: flex; flex-direction: column; min-height: 560px }
.conversation-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 13px 15px; border-bottom: 1px solid var(--line); flex-wrap: wrap }
.conversation-head-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap }
.conversation-owner { display: flex; align-items: center; gap: 11px; min-width: 0; cursor: pointer }
.conversation-owner-text { display: flex; flex-direction: column; min-width: 0; line-height: 1.5 }
.conversation-owner-text b { color: #f0eaff; font-size: 12.5px }
.owner-link { text-decoration: underline dotted rgba(200,241,105,.4); text-underline-offset: 3px }
.conversation-owner-text small { color: #7c8899; font-size: 9.5px }
.conversation-status-select { min-width: 180px }
.conversation-messages { flex: 1; max-height: 460px }
.chat-author { color: #8b98a9; font-size: 8.5px; font-weight: 800 }
.chat-agent-name { color: rgba(200,241,105,.85) }
.chat-bubble p { margin: 0; white-space: pre-wrap; word-break: break-word }
.support-composer { flex-wrap: wrap }
.support-composer-input { flex: 1; min-width: 220px; min-height: 60px; padding: 9px 12px; line-height: 1.8; resize: vertical }
.support-empty-detail { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; padding: 40px; color: #697789; text-align: center }
.support-empty-detail b { color: #c9d2df; font-size: 13px }
.support-empty-detail span { font-size: 10.5px; line-height: 1.8 }
.chat-back-btn { display: none }
@media (max-width: 980px) {
  .support-admin-layout { grid-template-columns: 1fr }
  .support-list-panel.collapsed { display: none }
  .chat-back-btn { display: inline-flex }
}
</style>
