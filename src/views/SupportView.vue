<template>
  <div class="view-stack support-view">
    <div class="page-heading-row support-hero">
      <div>
        <span class="eyebrow">RAYLER CUSTOMER CARE</span>
        <h1>{{ $t('پشتیبانی Rayler') }}</h1>
        <p>{{ $t('درخواست‌ها و گفتگوهای پشتیبانی خود را از یک مکان پیگیری کنید.') }}</p>
      </div>
      <button class="btn btn-primary" @click="openComposer"><Plus :size="16" /> {{ $t('تیکت جدید') }}</button>
    </div>

    <div class="support-stats">
      <div class="support-stat">
        <LifeBuoy :size="17" />
        <div class="support-stat-text"><b>{{ stats.open }}</b><span>{{ $t('در انتظار بررسی') }}</span></div>
      </div>
      <div class="support-stat">
        <Clock3 :size="17" />
        <div class="support-stat-text"><b>{{ stats.waiting }}</b><span>{{ $t('در جریان') }}</span></div>
      </div>
      <div class="support-stat">
        <CheckCircle2 :size="17" />
        <div class="support-stat-text"><b>{{ stats.resolved }}</b><span>{{ $t('حل‌شده') }}</span></div>
      </div>
    </div>

    <div class="support-layout">
      <aside class="content-panel support-list-panel">
        <div class="support-filters">
          <div class="search-field">
            <Search :size="15" />
            <input v-model.trim="q" :placeholder="$t('جستجوی موضوع یا شماره تیکت')">
          </div>
          <div class="support-filter-row">
            <AppSelect
              v-model="statusFilter"
              :options="statusOptions"
              :searchable="false"
              clearable
              :placeholder="$t('همه وضعیت‌ها')" />
            <AppSelect
              v-model="departmentFilter"
              :options="departmentOptions"
              :searchable="false"
              clearable
              :placeholder="$t('همه دپارتمان‌ها')" />
          </div>
        </div>

        <div v-if="loading" class="empty-inline">{{ $t('در حال دریافت اطلاعات...') }}</div>
        <div v-else-if="filteredTickets.length" class="support-list-items">
          <button
            v-for="ticket in filteredTickets"
            :key="ticket.id"
            type="button"
            class="support-ticket-item"
            :class="{ current: active?.id === ticket.id }"
            @click="openTicket(ticket)">
            <span class="support-item-top">
              <span class="support-ticket-number">{{ ticket.ticketNumber }}</span>
              <span class="status-pill" :class="pillClass(ticket.status)"><i />{{ statusLabel(ticket.status) }}</span>
            </span>
            <b class="support-item-subject">{{ ticket.subject }}</b>
            <span class="support-item-meta">
              <span class="chip">{{ departmentLabel(ticket.department) }}</span>
              <span class="chip chip-accent">{{ ticket.messageCount }} {{ $t('پیام') }}</span>
              <span class="support-item-when">{{ $t('آخرین پیام') }}: {{ formatDate(ticket.lastMessageAt) }}</span>
            </span>
          </button>
        </div>
        <div v-else class="empty-inline">
          {{ q || statusFilter ? $t('تیکتی با این فیلترها پیدا نشد.') : $t('هنوز تیکتی ثبت نکرده‌اید. برای شروع، درخواست پشتیبانی جدید ایجاد کنید.') }}
        </div>
        <AppPagination
          :page="page"
          :size="size"
          :total="total"
          @update:page="page = $event; load()"
          @update:size="size = $event; page = 0; load()" />
      </aside>

      <section class="content-panel support-conversation">
        <template v-if="active">
          <header class="support-thread-head">
            <div class="support-thread-title">
              <div class="support-thread-meta">
                <span class="support-ticket-number">{{ active.ticketNumber }}</span>
                <span class="status-pill" :class="pillClass(active.status)"><i />{{ statusLabel(active.status) }}</span>
                <span class="chip">{{ departmentLabel(active.department) }}</span>
                <span v-if="active.priority" class="chip" :class="priorityChipClass(active.priority)">{{ priorityLabel(active.priority) }}</span>
              </div>
              <h2>{{ active.subject }}</h2>
            </div>
            <button class="btn btn-quiet btn-sm" :title="$t('به‌روزرسانی گفتگو')" @click="openTicket(active, true)">
              <RefreshCw :size="15" />
            </button>
          </header>

          <div ref="messagesEl" class="chat-messages support-messages">
            <template v-for="message in active.messages || []" :key="message.id">
              <div v-if="message.body && message.body.trim() && !message.staffReply" class="chat-bubble user">
                <span class="chat-author">{{ message.author || $t('شما') }}</span>
                <p>{{ message.body }}</p>
                <AttachmentBubble v-if="message.attachmentUrl" :message="message" @preview="showMedia"/>
                <time>{{ formatDate(message.createdAt) }}</time>
              </div>
              <div v-if="message.staffReply" class="chat-bubble admin">
                <span class="chat-author chat-agent-name">{{ message.author || $t('تیم پشتیبانی') }}</span>
                <p v-if="message.body && message.body.trim()">{{ message.body }}</p>
                <AttachmentBubble v-if="message.attachmentUrl" :message="message" @preview="showMedia"/>
                <time>{{ formatDate(message.createdAt) }}</time>
              </div>
            </template>
          </div>

          <form v-if="active.status !== 'closed'" class="chat-composer support-composer" @submit.prevent="sendReply">
            <div class="support-composer-row">
              <textarea
                v-model="replyBody"
                class="form-control support-composer-input"
                rows="2"
                maxlength="8000"
                :placeholder="$t('پیام خود را بنویسید...')" />
              <AppFileInput v-model="replyFile" compact :placeholder="$t('پیوست')" />
              <button type="submit" class="btn btn-primary" :disabled="sending || replyBody.trim().length < 2">
                {{ sending ? $t('در حال ارسال...') : $t('ارسال پیام') }} <Send :size="15" />
              </button>
            </div>
            <small class="support-composer-hint">{{ $t('اطلاعات حساس مثل رمز عبور و کلید لایسنس را ارسال نکنید.') }}</small>
          </form>
          <div v-else class="support-closed-note">
            <LockKeyhole :size="16" />
            {{ $t('این تیکت بسته شده و امکان ارسال پیام جدید وجود ندارد.') }}
          </div>
        </template>
        <div v-else class="support-empty-detail">
          <MessageSquareText :size="34" />
          <b>{{ $t('یک تیکت را انتخاب کنید') }}</b>
          <span>{{ $t('برای مشاهده پیام‌ها، یک درخواست از فهرست انتخاب کنید.') }}</span>
        </div>
      </section>
    </div>

    <AppModal
      :open="composer"
      :width="560"
      :title="$t('ایجاد تیکت پشتیبانی')"
      :subtitle="$t('فرم زیر را کامل کنید؛ تیم پشتیبانی در سریع‌ترین زمان پاسخ می‌دهد.')"
      @close="composer = false">
      <form id="new-ticket-form" class="form-grid" novalidate @submit.prevent="createTicket">
        <div class="form-field full">
          <label>{{ $t('موضوع') }} <span class="required">*</span></label>
          <input v-model.trim="form.subject" class="form-control" maxlength="140" :placeholder="$t('موضوع درخواست را کوتاه و روشن بنویسید')">
        </div>
        <div class="form-field full">
          <label>{{ $t('دپارتمان') }} <span class="required">*</span></label>
          <AppSelect v-model="form.department" :options="departmentOptions" :searchable="false" />
        </div>
        <div class="form-field full">
          <label>{{ $t('شرح درخواست') }} <span class="required">*</span></label>
          <textarea
            v-model.trim="form.body"
            class="form-control"
            rows="6"
            maxlength="8000"
            :placeholder="$t('مشکل خود را با جزئیات توضیح دهید...')" />
          <small class="form-hint">{{ $t('شرح درخواست باید حداقل ۱۰ نویسه باشد.') }}</small>
        </div>
        <div class="form-field full">
          <label>{{ $t('فایل پیوست (اختیاری)') }}</label>
          <AppFileInput v-model="formFile" compact :placeholder="$t('انتخاب فایل پیوست')" />
        </div>
      </form>
      <template #footer>
        <button type="button" class="btn btn-quiet" @click="composer = false">{{ $t('انصراف') }}</button>
        <button type="submit" form="new-ticket-form" class="btn btn-primary" :disabled="creating">
          {{ creating ? $t('در حال ارسال...') : $t('ثبت تیکت') }} <Send :size="15" />
        </button>
      </template>
    </AppModal>
    <MediaLightbox :open="lightbox.open" :url="lightbox.url" :kind="lightbox.kind" @close="lightbox.open = false"/>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { CheckCircle2, Clock3, LifeBuoy, LockKeyhole, MessageSquareText, Plus, RefreshCw, Search, Send } from 'lucide-vue-next'
import { api, endpoints, formatDate, notify, openSse, type SseHandle } from '../api/client'
import { t } from '../i18n'
import AppFileInput from '../components/ui/AppFileInput.vue'
import AppModal from '../components/ui/AppModal.vue'
import AppPagination from '../components/ui/AppPagination.vue'
import AppSelect from '../components/ui/AppSelect.vue'
import AttachmentBubble from '../components/support/AttachmentBubble.vue'
import MediaLightbox from '../components/support/MediaLightbox.vue'

const tickets = ref<any[]>([])
const active = ref<any>(null)
const loading = ref(true)
const q = ref('')
const statusFilter = ref<string | null>(null)
const departmentFilter = ref<string | null>(null)
const page = ref(0)
const size = ref(12)
const total = ref(0)
const composer = ref(false)
const creating = ref(false)
const sending = ref(false)
const replyBody = ref('')
const replyFile = ref<File | null>(null)
const formFile = ref<File | null>(null)
const form = ref({ subject: '', department: 'general', body: '' })
const messagesEl = ref<HTMLElement | null>(null)
const lightbox = ref({ open: false, url: '', kind: 'image' })

function showMedia(payload: { url: string; kind: string }) {
  lightbox.value = { open: true, url: payload.url, kind: payload.kind }
}

const statusOptions = [
  { value: 'open', label: t('باز') },
  { value: 'in_progress', label: t('در حال بررسی') },
  { value: 'waiting_user', label: t('در انتظار شما') },
  { value: 'resolved', label: t('حل‌شده') },
  { value: 'closed', label: t('بسته') }
]
const departmentOptions = [
  { value: 'general', label: t('عمومی') },
  { value: 'billing', label: t('مالی') },
  { value: 'technical', label: t('فنی') },
  { value: 'license', label: t('لایسنس') },
  { value: 'account', label: t('حساب') },
  { value: 'other', label: t('سایر') }
]

const statusLabels: Record<string, string> = {
  open: t('باز'), in_progress: t('در حال بررسی'), waiting_user: t('در انتظار شما'),
  resolved: t('حل‌شده'), closed: t('بسته')
}
const departmentLabels: Record<string, string> = {
  general: t('عمومی'), billing: t('مالی'), technical: t('فنی'),
  license: t('لایسنس'), account: t('حساب'), other: t('سایر')
}
const priorityLabels: Record<string, string> = {
  low: t('کم'), normal: t('معمولی'), medium: t('معمولی'), high: t('بالا'), urgent: t('فوری')
}

function statusLabel(value: string) { return statusLabels[value] || value }
function departmentLabel(value: string) { return departmentLabels[value] || value }
function priorityLabel(value: string) { return priorityLabels[value] || value }
function pillClass(value: string) { return value === 'resolved' ? 'status-active' : `status-${value}` }
function priorityChipClass(value: string) {
  return value === 'low' ? 'chip-green' : value === 'urgent' || value === 'high' ? 'chip-red' : 'chip-amber'
}

const filteredTickets = computed(() =>
  departmentFilter.value
    ? tickets.value.filter((ticket) => ticket.department === departmentFilter.value)
    : tickets.value)

const stats = computed(() => ({
  open: tickets.value.filter((ticket) => ticket.status === 'open').length,
  waiting: tickets.value.filter((ticket) => ticket.status === 'in_progress' || ticket.status === 'waiting_user').length,
  resolved: tickets.value.filter((ticket) => ticket.status === 'resolved' || ticket.status === 'closed').length
}))

let ticketStream: SseHandle | null = null
let fallbackTimer: number | null = null
let debounceTimer: ReturnType<typeof setTimeout> | null = null
watch(q, () => {
  if (debounceTimer) clearTimeout(debounceTimer)
  debounceTimer = setTimeout(() => { page.value = 0; load() }, 400)
})
watch(statusFilter, () => { page.value = 0; load() })
onBeforeUnmount(() => { if (debounceTimer) clearTimeout(debounceTimer); ticketStream?.close(); if (fallbackTimer) window.clearInterval(fallbackTimer) })

async function load() {
  loading.value = true
  try {
    const params = new URLSearchParams({ page: String(page.value), size: String(size.value) })
    if (q.value) params.set('q', q.value)
    if (statusFilter.value) params.set('status', String(statusFilter.value))
    const data = await api.get<any>(`${endpoints.supportTickets}?${params}`)
    tickets.value = data?.items || []
    total.value = Number(data?.total ?? tickets.value.length)
    if (active.value) {
      const fresh = tickets.value.find((ticket) => ticket.id === active.value?.id)
      if (fresh) await openTicket(fresh, true)
      else active.value = null
    }
  } catch (e: any) {
    notify(e.message, 'error')
  } finally {
    loading.value = false
  }
}

async function openTicket(ticket: any, quiet = false) {
  try {
    active.value = await api.get<any>(`/v1/support/tickets/${encodeURIComponent(String(ticket.id))}`)
    replyBody.value = ''
    replyFile.value = null
    if (!quiet) await nextTick()
    scrollToBottom()
  } catch (e: any) {
    notify(e.message, 'error')
  }
}

function scrollToBottom() {
  if (messagesEl.value) messagesEl.value.scrollTop = messagesEl.value.scrollHeight
}

function openComposer() {
  form.value = { subject: '', department: 'general', body: '' }
  formFile.value = null
  composer.value = true
}

async function createTicket() {
  if (!form.value.subject.trim()) { notify(t('موضوع درخواست الزامی است.'), 'error'); return }
  if (form.value.body.trim().length < 10) { notify(t('شرح درخواست باید حداقل ۱۰ نویسه باشد.'), 'error'); return }
  creating.value = true
  try {
    const payload = new FormData()
    payload.append('payload', new Blob([JSON.stringify({
      subject: form.value.subject.trim(),
      department: form.value.department,
      body: form.value.body.trim()
    })], { type: 'application/json' }), 'payload.json')
    if (formFile.value) payload.append('file', formFile.value)
    const created = await api.upload<any>(endpoints.supportTickets, payload)
    composer.value = false
    form.value = { subject: '', department: 'general', body: '' }
    formFile.value = null
    notify(t('تیکت ثبت شد.'))
    page.value = 0
    await load()
    if (created?.id) await openTicket(created)
  } catch (e: any) {
    notify(e.message, 'error')
  } finally {
    creating.value = false
  }
}

async function sendReply() {
  if (!active.value || replyBody.value.trim().length < 2) return
  sending.value = true
  try {
    const payload = new FormData()
    payload.append('body', replyBody.value.trim())
    if (replyFile.value) payload.append('file', replyFile.value)
    await api.upload(endpoints.supportTicketReply(String(active.value.id)), payload)
    replyBody.value = ''
    replyFile.value = null
    notify(t('پیام ارسال شد.'))
    await openTicket(active.value, true)
    await load()
  } catch (e: any) {
    notify(e.message, 'error')
  } finally {
    sending.value = false
  }
}

onMounted(async()=>{await load();ticketStream=openSse('/v1/support/tickets/stream',()=>{void load()});fallbackTimer=window.setInterval(()=>{void load()},15000)})
</script>

<style scoped>
.support-hero p { max-width: 460px; color: #9aa7b8; font-size: 11px; line-height: 2; margin: 8px 0 0 }
.support-stats { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 13px }
.support-stat { display: flex; align-items: center; gap: 12px; padding: 14px 17px; border: 1px solid var(--line); border-radius: 15px; background: linear-gradient(150deg, rgba(20, 27, 39, .96), rgba(13, 18, 27, .98)); color: #c8f169 }
.support-stat-text { display: flex; flex-direction: column; line-height: 1.5 }
.support-stat-text b { color: #f0eaff; font-size: 19px; font-weight: 900 }
.support-stat-text span { color: #8b98a9; font-size: 9.5px }
.support-layout { display: grid; grid-template-columns: 400px minmax(0, 1fr); gap: 17px; align-items: start }
.support-list-panel { display: flex; flex-direction: column; gap: 10px; padding: 14px }
.support-filters { display: flex; flex-direction: column; gap: 9px }
.support-filter-row { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 9px }
.support-list-items { display: flex; flex-direction: column; gap: 8px; max-height: 520px; overflow-y: auto }
.support-ticket-item { display: flex; flex-direction: column; gap: 6px; padding: 12px 14px; border: 1px solid var(--line); border-radius: 13px; background: rgba(255, 255, 255, .02); cursor: pointer; text-align: start; transition: border-color .16s, background .16s }
.support-ticket-item:hover, .support-ticket-item.current { border-color: rgba(200, 241, 105, .45); background: var(--accent-soft) }
.support-item-top { display: flex; align-items: center; justify-content: space-between; gap: 9px; flex-wrap: wrap }
.support-ticket-number { font-family: ui-monospace, monospace; font-size: 9px; color: #a9c5e8; letter-spacing: .5px; padding: 2px 8px; border: 1px solid var(--line-strong); border-radius: 7px; background: rgba(255, 255, 255, .03) }
.support-item-subject { color: #e6eaf2; font-size: 11.5px; font-weight: 800; line-height: 1.7 }
.support-item-meta { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; color: #7c8899; font-size: 9px }
.support-item-when { margin-inline-start: auto }
.support-conversation { display: flex; flex-direction: column; min-height: 560px }
.support-thread-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; padding-bottom: 13px; border-bottom: 1px solid var(--line) }
.support-thread-title { display: flex; flex-direction: column; gap: 7px; min-width: 0 }
.support-thread-meta { display: flex; align-items: center; gap: 7px; flex-wrap: wrap }
.support-thread-title h2 { margin: 0; color: #f0eaff; font-size: 15.5px; font-weight: 900; letter-spacing: -.3px; line-height: 1.6 }
.support-messages { flex: 1; max-height: 440px; min-height: 220px }
.chat-author { color: #8b98a9; font-size: 8.5px; font-weight: 800 }
.chat-bubble p { margin: 0; white-space: pre-wrap; word-break: break-word }
.support-composer { flex-direction: column; align-items: stretch; gap: 8px }
.support-composer-row { display: flex; align-items: flex-start; gap: 8px; flex-wrap: wrap }
.support-composer-input { flex: 1; min-width: 200px; min-height: 60px; padding: 9px 12px; line-height: 1.8; resize: vertical }
.support-composer-hint { color: #697789; font-size: 9px }
.support-closed-note { display: flex; align-items: center; gap: 9px; margin-top: 12px; padding: 12px 15px; border: 1px solid rgba(237, 146, 157, .28); border-radius: 12px; background: rgba(237, 146, 157, .07); color: #f4b3bb; font-size: 10.5px; font-weight: 700 }
.support-empty-detail { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; padding: 40px; color: #697789; text-align: center }
.support-empty-detail b { color: #c9d2df; font-size: 13px }
.support-empty-detail span { font-size: 10.5px; line-height: 1.8 }
/* Softer glass bubbles — user (cyan) vs staff (lime) with gentler radii */
.support-messages .chat-bubble { border-radius: 16px; backdrop-filter: blur(6px) }
.support-messages .chat-bubble.user { border-radius: 16px 16px 16px 5px; border-color: rgba(142, 214, 231, .24); background: linear-gradient(160deg, rgba(142, 214, 231, .13), rgba(142, 214, 231, .045)) }
.support-messages .chat-bubble.admin { border-radius: 16px 16px 5px 16px; border-color: rgba(200, 241, 105, .26); background: linear-gradient(160deg, rgba(200, 241, 105, .13), rgba(200, 241, 105, .045)) }
.support-messages .chat-agent-name { color: #b9e887 }
/* Timestamp as a subtle glass pill instead of bare gray text */
.support-messages .chat-bubble time { display: inline-flex; align-items: center; gap: 5px; margin-top: 7px; padding: 2px 9px; border: 1px solid rgba(255, 255, 255, .07); border-radius: 99px; background: rgba(255, 255, 255, .04); color: #7c8899; font-size: 8px; font-weight: 700; letter-spacing: .3px; align-self: flex-end }
@media (max-width: 980px) {
  .support-layout { grid-template-columns: 1fr }
  .support-list-items { max-height: none }
  .support-stats { grid-template-columns: 1fr }
}
/* Single-column refinements: compact conversation head + shorter message scroll */
@media (max-width: 900px) {
  .support-conversation { min-height: 470px }
  .support-messages { max-height: 380px }
  .support-thread-head { flex-direction: column; align-items: stretch }
  .support-thread-head > .btn-quiet { align-self: flex-start }
}
@media (max-width: 640px) {
  .support-filter-row { grid-template-columns: 1fr }
  .support-composer-row { flex-direction: column; align-items: stretch }
  .support-composer-row .btn { width: 100% }
}
</style>
