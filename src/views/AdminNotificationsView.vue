<template>
  <div class="view-stack">
    <SectionHeading :eyebrow="$t('SYSTEM MESSAGES')" :title="$t('مرکز ارسال اعلان')" :description="$t('یک پیام بسازید و کانال‌های ارسال آن را جداگانه انتخاب کنید.')" />

    <section class="content-panel announce-panel">
      <form class="announce-form" @submit.prevent="send">
        <div class="announce-section-head">
          <span class="announce-number">۰۱</span>
          <div class="announce-head-copy"><span class="announce-kicker">AUDIENCE</span><h3>{{ $t('مخاطبان') }}</h3></div>
          <AppSelect v-model="targetMode" class="target-mode" :options="targetOptions" :searchable="false" />
        </div>

        <div v-if="targetMode === 'selected'" class="recipient-picker">
          <div class="recipient-search">
            <Search :size="17" />
            <input v-model.trim="recipientQuery" :placeholder="$t('جست‌وجوی نام، نام کاربری، ایمیل یا شماره...')" autocomplete="off" @input="searchRecipients" />
            <Loader2 v-if="searchingRecipients" :size="16" class="spin" />
          </div>
          <div v-if="recipientsOpen && recipientQuery.length >= 2" class="recipient-results">
            <button v-for="person in recipientResults" :key="person.id" type="button" class="recipient-result" :disabled="isSelectedRecipient(person.id)" @click="selectRecipient(person)">
              <span class="recipient-avatar">{{ initials(person.display_name || person.username) }}</span>
              <span class="recipient-identity"><b>{{ person.display_name || person.username || `#${person.id}` }}</b><small>@{{ person.username || '—' }} · {{ person.email || person.phone || `#${person.id}` }}</small></span>
              <span class="recipient-channels"><Mail v-if="person.email_enabled" :size="13"/><Smartphone v-if="person.sms_enabled" :size="13"/><Check v-if="isSelectedRecipient(person.id)" :size="15"/></span>
            </button>
            <div v-if="!searchingRecipients && !recipientResults.length" class="recipient-empty">{{ $t('کاربری با این مشخصات پیدا نشد.') }}</div>
          </div>
          <div class="selected-recipients">
            <div class="selected-title"><span>{{ $t('انتخاب‌شده‌ها') }}</span><b>{{ selectedRecipients.length }}</b></div>
            <div v-if="selectedRecipients.length" class="selected-user-list">
              <div v-for="person in selectedRecipients" :key="person.id" class="selected-user-row">
                <span class="selected-user-avatar">
                  <img v-if="person.avatar_url" :src="abs(person.avatar_url)" alt="" />
                  <b v-else>{{ initials(person.display_name || person.username) }}</b>
                </span>
                <span class="selected-user-identity">
                  <b>{{ person.display_name || person.username || `#${person.id}` }}</b>
                  <small dir="ltr">@{{ person.username || '—' }} · {{ person.email || person.phone || `#${person.id}` }}</small>
                </span>
                <span class="recipient-channels">
                  <Mail v-if="person.email_enabled" :size="13" :title="$t('ایمیل فعال')"/>
                  <Smartphone v-if="person.sms_enabled" :size="13" :title="$t('پیامک فعال')"/>
                </span>
                <button type="button" class="selected-user-remove" :aria-label="$t('حذف مخاطب')" @click="removeRecipient(person.id)"><X :size="13"/></button>
              </div>
            </div>
            <p v-else class="recipient-hint">{{ $t('برای افزودن مخاطب حداقل دو حرف جست‌وجو کنید.') }}</p>
          </div>
        </div>
        <div v-else class="all-recipients-note"><UsersRound :size="18"/><span><b>{{ $t('تمام کاربران فعال') }}</b><small>{{ $t('پیام برای تمام حساب‌های فعال ارسال می‌شود؛ ایمیل و پیامک فقط برای کاربرانی ارسال می‌شود که آن کانال را فعال کرده باشند.') }}</small></span></div>

        <div class="announce-divider" />
        <div class="announce-section-head channels-head">
          <span class="announce-number">۰۲</span>
          <div class="announce-head-copy"><span class="announce-kicker">DELIVERY CHANNELS</span><h3>{{ $t('کانال‌های ارسال') }}</h3></div>
          <button type="button" class="token-help-trigger" @click="toggleTokenHelp"><HelpCircle :size="15"/> {{ $t('راهنمای متغیرها') }}</button>
        </div>
        <div class="channel-grid">
          <label class="channel-card" :class="{active: sendInApp}">
            <span class="channel-icon"><Bell :size="17"/></span>
            <span class="channel-copy"><b>{{ $t('اعلان داخل سایت') }}</b><small>{{ $t('دارای عنوان و متن') }}</small></span>
            <input v-model="sendInApp" type="checkbox"/>
          </label>
          <label class="channel-card" :class="{active: sendSms}">
            <span class="channel-icon"><Smartphone :size="17"/></span>
            <span class="channel-copy"><b>{{ $t('پیامک') }}</b><small>{{ $t('عنوان اختیاری · متن آزاد') }}</small></span>
            <input v-model="sendSms" type="checkbox"/>
          </label>
          <label class="channel-card" :class="{active: sendEmail}">
            <span class="channel-icon"><Mail :size="17"/></span>
            <span class="channel-copy"><b>{{ $t('ایمیل') }}</b><small>{{ $t('موضوع و قالب HTML') }}</small></span>
            <input v-model="sendEmail" type="checkbox"/>
          </label>
        </div>

        <div v-if="sendSms" class="sms-options">
          <AppSwitch v-model="smsAppendTitle" :label="$t('چسباندن عنوان به متن پیامک')" />
          <small class="field-hint">{{ $t('عنوان با دو خط فاصله بالای متن پیامک قرار می‌گیرد.') }}</small>
        </div>

        <div v-if="tokenHelpOpen" class="token-help-panel">
          <div class="token-help-head"><div><b>{{ $t('متغیرهای شخصی‌سازی پیام') }}</b><small>{{ $t('مقدار هر متغیر برای هر گیرنده جداگانه جایگزین می‌شود.') }}</small></div><button type="button" @click="tokenHelpOpen = false"><X :size="15"/></button></div>
          <div class="token-grid">
            <button v-for="field in templateFields" :key="field.key" type="button" class="token-item" @click="insertToken(field.token)">
              <code>{{ field.token }}</code><span>{{ field.label }}</span><small>{{ $t('نمونه: {example}', {example: field.example}) }}</small><Copy :size="13"/>
            </button>
          </div>
          <p class="token-help-foot">{{ $t('روی هر متغیر کلیک کنید تا در فیلد فعال درج شود. متغیر ناشناخته بدون تغییر باقی می‌ماند.') }}</p>
        </div>

        <div class="announce-divider" />
        <div class="announce-section-head"><span class="announce-number">۰۳</span><div class="announce-head-copy"><span class="announce-kicker">MESSAGE CONTENT</span><h3>{{ $t('محتوای پیام') }}</h3></div><span class="channel-pill">{{ $t('متغیرها در هر سه کانال پشتیبانی می‌شوند') }}</span></div>
        <div class="form-grid">
          <div v-if="sendInApp" class="form-field full">
            <label>{{ $t('عنوان اعلان') }}</label>
            <input ref="titleInput" v-model.trim="title" class="form-control" maxlength="160" required :placeholder="$t('مثلاً: نسخه جدید Rayler منتشر شد')" @focus="activeField = 'title'" />
          </div>
          <div class="form-field full">
            <label>{{ $t('متن پیام') }}</label>
            <textarea ref="bodyInput" v-model.trim="body" class="form-control" rows="5" maxlength="4000" required :placeholder="$t('متن اصلی پیام را بنویسید. می‌توانید از چند خط و متغیرهای شخصی‌سازی استفاده کنید...')" @focus="activeField = 'body'" />
            <div v-if="foundTokens.length" class="token-hint-bar">
              <span class="token-hint-label"><Braces :size="13"/> {{ $t('متغیرهای پیام') }}</span>
              <div class="token-hint-chips">
                <span v-for="found in foundTokens" :key="found.name" class="token-chip" :class="found.valid ? 'ok' : 'bad'">
                  <code>{{ found.raw }}</code>
                  <small v-if="!found.valid"><TriangleAlert :size="11"/> {{ $t('متغیر نامعتبر') }}</small>
                </span>
              </div>
            </div>
            <small class="field-hint">{{ $t('این متن برای پیامک و نسخه متنی ایمیل نیز استفاده می‌شود.') }}</small>
          </div>
        </div>

        <div v-if="sendEmail" class="email-designer">
          <div class="announce-section-head"><span class="announce-number">۰۴</span><div class="announce-head-copy"><span class="announce-kicker">EMAIL</span><h3>{{ $t('طراح ایمیل') }}</h3></div><span class="channel-pill"><Mail :size="13"/> {{ $t('ارسال با رضایت کاربر') }}</span></div>
          <div class="form-field">
            <label>{{ $t('موضوع ایمیل') }}</label>
            <input ref="subjectInput" v-model.trim="emailSubject" class="form-control dark-control" maxlength="160" :placeholder="title || $t('موضوع ایمیل')" @focus="activeField = 'subject'" />
            <small class="field-hint">{{ $t('موضوع به‌صورت مخفی (Preheader) بالای ایمیل نیز قرار می‌گیرد.') }}</small>
          </div>
          <EmailTemplateBuilder ref="emailBuilder" v-model="emailHtml" :preheader="emailSubject || title" @focus="activeField = 'email-html'" />

          <!-- final email preview -->
          <div class="email-final-preview">
            <div class="preview-final-head">
              <div class="preview-final-title"><Eye :size="15"/><div><b>{{ $t('پیش‌نمایش ایمیل') }}</b><small>{{ $t('نمایش زنده نسخه نهایی که برای گیرندگان ارسال می‌شود') }}</small></div></div>
              <div class="segmented preview-device-toggle">
                <button type="button" :class="{ active: previewDevice === 'mobile' }" @click="previewDevice = 'mobile'"><Smartphone :size="12"/> {{ $t('موبایل') }}</button>
                <button type="button" :class="{ active: previewDevice === 'desktop' }" @click="previewDevice = 'desktop'"><Monitor :size="12"/> {{ $t('دسکتاپ') }}</button>
              </div>
            </div>
            <div class="preview-final-canvas">
              <div class="preview-final-frame" :class="{ mobile: previewDevice === 'mobile' }">
                <div class="preview-subject"><Mail :size="12"/> {{ emailSubject || title || $t('موضوع ایمیل') }}</div>
                <div class="email-preview-final" v-html="finalEmailPreview"></div>
              </div>
            </div>
          </div>
        </div>

        <footer class="announce-footer">
          <div class="delivery-legend">
            <span v-if="sendInApp"><Bell :size="13"/> {{ $t('اعلان داخلی') }}</span>
            <span v-if="sendEmail"><Mail :size="13"/> {{ $t('ایمیل با رضایت') }}</span>
            <span v-if="sendSms"><Smartphone :size="13"/> {{ $t('پیامک با رضایت') }}</span>
          </div>
          <button class="btn btn-primary send-announcement" :disabled="!canSend">
            <Loader2 v-if="sending" class="spin" :size="16"/><Send v-else :size="16"/>
            {{ sending ? $t('در حال ارسال...') : $t('ارسال پیام') }}
          </button>
        </footer>
      </form>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { Bell, Braces, Check, Copy, Eye, HelpCircle, Loader2, Mail, Monitor, Search, Send, Smartphone, TriangleAlert, UsersRound, X } from 'lucide-vue-next'
import { api, apiBase, notify } from '../api/client'
import { t } from '../i18n'
import DOMPurify from 'dompurify'
import SectionHeading from '../components/SectionHeading.vue'
import AppSelect from '../components/ui/AppSelect.vue'
import AppSwitch from '../components/ui/AppSwitch.vue'
import EmailTemplateBuilder from '../components/notifications/EmailTemplateBuilder.vue'

interface TemplateField { key: string; token: string; label: string; example: string }
const targetMode = ref<'all' | 'selected'>('all')
const targetOptions = [{ value: 'all', label: t('تمام کاربران') }, { value: 'selected', label: t('انتخاب مخاطبان') }]
const title = ref(''), body = ref(''), emailSubject = ref(''), emailHtml = ref('')
const sendInApp = ref(true), sendEmail = ref(false), sendSms = ref(false), sending = ref(false)
const recipientQuery = ref(''), recipientResults = ref<any[]>([]), selectedRecipients = ref<any[]>([]), searchingRecipients = ref(false)
const tokenHelpOpen = ref(false), templateFields = ref<TemplateField[]>([])
const smsAppendTitle = ref(true)
const recipientsOpen = ref(false)
const activeField = ref<'title' | 'body' | 'subject' | 'email-html'>('body')
const previewDevice = ref<'mobile' | 'desktop'>('desktop')

/** Server template variables (##field) used for live token validation. */
const FALLBACK_TOKEN_FIELDS: Array<[key: string, label: string, example: string]> = [
  ['username', 'نام کاربری', 'player01'],
  ['display_name', 'نام نمایشی', 'کاربر نمونه'],
  ['name', 'نام مستعار کاربر', 'کاربر نمونه'],
  ['phone', 'شماره موبایل', '09120000000'],
  ['email', 'ایمیل', 'user@example.com'],
  ['user_id', 'شناسه عددی کاربر', '1024'],
  ['external_id', 'شناسه عمومی حساب', 'usr_xxxxxxxx'],
  ['bio', 'درباره من', 'گیمر و عضو Rayler'],
  ['location', 'موقعیت مکانی', 'تهران'],
  ['website_url', 'وب‌سایت', 'https://example.com'],
  ['status', 'وضعیت حساب', 'active'],
  ['role', 'بالاترین نقش حساب', 'user'],
  ['is_admin', 'آیا مدیر است؟', 'true / false'],
  ['is_superuser', 'آیا ابرمدیر است؟', 'true / false'],
  ['is_owner', 'آیا مالک است؟', 'true / false'],
  ['registered_at', 'تاریخ عضویت', '2026-01-01']
]
const TOKEN_PATTERN = /##([A-Za-z][A-Za-z0-9_]*)(##)?/g
const validTokenKeys = computed(() => templateFields.value.length
  ? templateFields.value.map(field => String(field.key || '').trim()).filter(Boolean)
  : FALLBACK_TOKEN_FIELDS.map(([key]) => key))
/** Live parsed ##token## occurrences across body / email subject / email HTML. */
const foundTokens = computed(() => {
  const sources = [body.value, emailSubject.value]
  if (sendEmail.value) sources.push(emailHtml.value)
  const found = new Map<string, { name: string; raw: string; valid: boolean }>()
  for (const source of sources) {
    for (const match of String(source || '').matchAll(TOKEN_PATTERN)) {
      const name = match[1]
      if (name && !found.has(name)) found.set(name, { name, raw: match[0], valid: validTokenKeys.value.includes(name) })
    }
  }
  return [...found.values()]
})
const emailBuilder = ref<any>(null)
const titleInput = ref<HTMLInputElement | null>(null), bodyInput = ref<HTMLTextAreaElement | null>(null), subjectInput = ref<HTMLInputElement | null>(null)
let searchTimer: ReturnType<typeof setTimeout> | null = null
let searchSequence = 0
const canSend = computed(() => !sending.value && body.value.trim().length > 0 && (sendInApp.value || sendEmail.value || sendSms.value) && (!sendInApp.value || title.value.trim().length > 0) && (!sendEmail.value || emailSubject.value.trim().length > 0) && (targetMode.value !== 'selected' || selectedRecipients.value.length > 0))

const SANITIZE_CONFIG = {
  ALLOWED_TAGS: ['html', 'head', 'body', 'meta', 'title', 'style', 'p', 'br', 'strong', 'b', 'em', 'i', 'u', 'ul', 'ol', 'li', 'h1', 'h2', 'h3', 'h4', 'blockquote', 'a', 'span', 'div', 'table', 'tbody', 'thead', 'tfoot', 'tr', 'td', 'th', 'img', 'hr'],
  ALLOWED_ATTR: ['href', 'target', 'rel', 'style', 'src', 'alt', 'width', 'height', 'align', 'valign', 'cellpadding', 'cellspacing', 'border', 'role', 'colspan', 'rowspan', 'lang', 'dir', 'charset', 'name', 'content', 'color']
}
/** Live, sanitized rendering of the email exactly as it will be delivered. */
const finalEmailPreview = computed(() => DOMPurify.sanitize(makeEmailHtml(), SANITIZE_CONFIG))
function initials(value: string) { return String(value || 'R').trim().slice(0, 1).toUpperCase() }
function escapeHtml(value: string) { return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;') }
function abs(url?: string | null) { return url ? (/^https?:/i.test(url) ? url : `${apiBase}${url}`) : '' }
function searchRecipients() {
  if (searchTimer) clearTimeout(searchTimer)
  const sequence = ++searchSequence
  const query = recipientQuery.value.trim()
  if (query.length < 2) { recipientResults.value = []; searchingRecipients.value = false; recipientsOpen.value = false; return }
  recipientsOpen.value = true
  searchTimer = setTimeout(async () => {
    searchingRecipients.value = true
    try {
      const result = await api.get<any>(`/v1/admin/notifications/recipients?q=${encodeURIComponent(query)}`)
      if (sequence === searchSequence) recipientResults.value = result?.items || []
    } catch (error: any) { if (sequence === searchSequence) notify(error.message, 'error') }
    finally { if (sequence === searchSequence) searchingRecipients.value = false }
  }, 250)
}
function isSelectedRecipient(id: number | string) { return selectedRecipients.value.some(person => String(person.id) === String(id)) }
function selectRecipient(person: any) { if (!isSelectedRecipient(person.id)) selectedRecipients.value.push(person); recipientsOpen.value = false }
function removeRecipient(id: number) { selectedRecipients.value = selectedRecipients.value.filter(x => String(x.id) !== String(id)) }
async function loadTemplateFields() {
  if (templateFields.value.length) return
  try {
    const result = await api.get<any>('/v1/admin/notifications/fields')
    templateFields.value = result?.fields || []
  } catch {
    templateFields.value = FALLBACK_TOKEN_FIELDS.map(([key, label, example]) => ({ key, token: `##${key}`, label: t(label), example }))
  }
}
async function toggleTokenHelp() {
  tokenHelpOpen.value = !tokenHelpOpen.value
  if (tokenHelpOpen.value) await loadTemplateFields()
}
async function insertToken(token: string) {
  if (activeField.value === 'email-html' && emailBuilder.value?.insertToken) { emailBuilder.value.insertToken(token); return }
  const field = activeField.value === 'title' ? titleInput.value : activeField.value === 'subject' ? subjectInput.value : bodyInput.value
  if (!field) { await copyToken(token); return }
  const source = activeField.value === 'title' ? title.value : activeField.value === 'subject' ? emailSubject.value : body.value
  const start = field.selectionStart ?? source.length
  const end = field.selectionEnd ?? start
  const updated = source.slice(0, start) + token + source.slice(end)
  if (activeField.value === 'title') title.value = updated
  else if (activeField.value === 'subject') emailSubject.value = updated
  else body.value = updated
  await nextTick()
  field.focus()
  field.setSelectionRange(start + token.length, start + token.length)
}
async function copyToken(token: string) {
  try { await navigator.clipboard.writeText(token); notify(t('متغیر کپی شد.')) }
  catch { notify(token) }
}
function makeEmailHtml() {
  const raw = (emailHtml.value || '').trim()
  // complete document from the block designer: already inline-styled + escaped
  if (raw && (/^\s*<!doctype/i.test(raw) || /<html[\s>]/i.test(raw))) return raw
  // fallback / legacy fragment: sanitize and wrap in the simple Rayler shell
  const content = raw
    ? DOMPurify.sanitize(raw, SANITIZE_CONFIG)
    : `<p>${escapeHtml(body.value).replace(/\n/g, '<br>')}</p>`
  return `<div style="margin:0;padding:32px 12px;background:#0b1017;color:#e8edf4;font-family:Tahoma,Arial,sans-serif;direction:rtl"><div style="max-width:640px;margin:auto;border:1px solid #293545;border-radius:18px;overflow:hidden;background:#121a24"><div style="padding:26px 30px;border-bottom:1px solid #293545;color:#c8f169;font-size:13px;font-weight:900;letter-spacing:3px">RAYLER</div><div style="padding:30px;line-height:2;color:#d8e0ea">${content}</div><div style="padding:16px 30px;border-top:1px solid #293545;color:#8593a5;font-size:11px">Rayler · ${escapeHtml(t('پیام سیستمی'))}</div></div></div>`
}
async function send() {
  if (!canSend.value) return
  sending.value = true
  try {
    const payload: any = {
      title: sendInApp.value ? title.value : '',
      body: body.value,
      email_subject: emailSubject.value,
      send_in_app: sendInApp.value,
      send_email: sendEmail.value,
      send_sms: sendSms.value,
      sms_append_title: smsAppendTitle.value
    }
    if (targetMode.value === 'selected') payload.user_ids = selectedRecipients.value.map(x => x.id)
    else payload.broadcast = true
    if (sendEmail.value) payload.email_html = makeEmailHtml()
    const result = await api.post<any>('/v1/admin/notifications', payload)
    notify(t('پیام برای {n} کاربر پردازش شد.', { n: result?.sent || 0 }))
    title.value = ''; body.value = ''; emailSubject.value = ''; emailHtml.value = ''
    selectedRecipients.value = []; recipientQuery.value = ''; recipientResults.value = []; recipientsOpen.value = false
  } catch (error: any) { notify(error.message, 'error') }
  finally { sending.value = false }
}
onMounted(loadTemplateFields)
onBeforeUnmount(() => { if (searchTimer) clearTimeout(searchTimer); searchSequence++ })
</script>

<style scoped>
.announce-panel{padding:clamp(16px,2.5vw,28px);background:linear-gradient(150deg,rgba(18,26,36,.96),rgba(10,15,22,.98));border-color:rgba(148,163,184,.14)}
.announce-form{display:grid;gap:21px}
.announce-section-head{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:12px 15px;border:1px solid rgba(148,163,184,.16);border-radius:13px;background:linear-gradient(120deg,rgba(255,255,255,.05),rgba(255,255,255,.015)),rgba(11,17,25,.55);backdrop-filter:blur(12px) saturate(140%);-webkit-backdrop-filter:blur(12px) saturate(140%)}
.announce-section-head h3{font-size:15px;margin:3px 0 0;color:var(--text);font-weight:800}
.announce-number{display:grid;place-items:center;flex:none;min-width:36px;height:36px;border:1px solid rgba(200,241,105,.32);border-radius:11px;background:rgba(200,241,105,.08);color:#c8f169;font:800 12px 'JetBrains Mono',monospace}
.announce-head-copy{display:grid;gap:3px;flex:1;min-width:0}
.announce-kicker{font:700 9px 'JetBrains Mono',monospace;letter-spacing:.13em;color:#9eafc2}
.target-mode{min-width:190px}
.announce-divider{height:1px;background:rgba(148,163,184,.14)}
.channels-head{align-items:center}
.token-help-trigger{display:inline-flex;align-items:center;gap:7px;padding:8px 11px;border:1px solid rgba(200,241,105,.25);border-radius:9px;background:rgba(200,241,105,.06);color:#c8f169;font-size:10px;cursor:pointer}
.recipient-picker{position:relative}
.recipient-search{display:flex;align-items:center;gap:10px;padding:0 14px;height:48px;border:1px solid rgba(148,163,184,.23);border-radius:12px;background:#0b1119;color:#9aa9bb}
.recipient-search:focus-within{border-color:rgba(200,241,105,.55);box-shadow:0 0 0 3px rgba(200,241,105,.07)}
.recipient-search input{flex:1;min-width:0;border:0;outline:0;background:transparent;color:#e8edf4;font:inherit;font-size:12px}
.recipient-results{position:absolute;z-index:12;top:54px;left:0;right:0;max-height:260px;overflow:auto;padding:6px;border:1px solid #2a3747;border-radius:12px;background:#111a25;box-shadow:0 18px 40px #0008}
.recipient-result{width:100%;display:flex;align-items:center;gap:10px;padding:9px;border:0;border-radius:8px;background:transparent;color:#e8edf4;text-align:right;cursor:pointer}
.recipient-result:hover:not(:disabled){background:rgba(200,241,105,.07)}
.recipient-result:disabled{opacity:.45;cursor:default}
.recipient-avatar{display:grid;place-items:center;width:34px;height:34px;border-radius:10px;background:#273746;color:#c8f169;font-weight:900}
.recipient-identity{display:grid;gap:3px;flex:1;min-width:0}
.recipient-identity b{font-size:11px}
.recipient-identity small{font-size:9px;color:#8b9aad;direction:ltr;text-align:right}
.recipient-channels{display:flex;gap:6px;color:#9eafc2}
.recipient-empty,.recipient-hint{padding:12px;color:#8b9aad;font-size:10px}
.selected-recipients{margin-top:13px}
.selected-title{display:flex;justify-content:space-between;align-items:center;font-size:10px;color:#aab7c7}
.selected-title b{padding:3px 8px;border-radius:20px;background:rgba(200,241,105,.1);color:#c8f169}
.selected-user-list{display:grid;gap:7px;margin-top:9px}
.selected-user-row{display:flex;align-items:center;gap:10px;padding:8px 10px;border:1px solid rgba(200,241,105,.18);border-radius:11px;background:rgba(200,241,105,.05)}
.selected-user-avatar{display:grid;place-items:center;flex:none;width:34px;height:34px;overflow:hidden;border:1px solid rgba(200,241,105,.22);border-radius:10px;background:rgba(200,241,105,.08);color:#c8f169;font-weight:900}
.selected-user-avatar img{width:100%;height:100%;object-fit:cover}
.selected-user-identity{display:grid;gap:3px;flex:1;min-width:0}
.selected-user-identity b{font-size:11px;color:#e8edf4}
.selected-user-identity small{font-size:9px;color:#8b9aad;direction:ltr;text-align:right;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.selected-user-remove{display:grid;place-items:center;flex:none;width:26px;height:26px;border:1px solid #314052;border-radius:8px;background:transparent;color:#a7b2c1;cursor:pointer}
.selected-user-remove:hover{border-color:rgba(237,146,157,.4);color:#ed929d;background:rgba(237,146,157,.07)}
.all-recipients-note{display:flex;gap:12px;align-items:center;padding:15px;border:1px solid rgba(200,241,105,.18);border-radius:12px;background:rgba(200,241,105,.045);color:#c8f169}
.all-recipients-note span{display:grid;gap:4px}
.all-recipients-note b{font-size:11px;color:#e5edf5}
.all-recipients-note small{font-size:10px;color:#94a4b7;line-height:1.8}
.channel-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.channel-card{display:flex;align-items:center;gap:10px;min-width:0;padding:13px;border:1px solid rgba(148,163,184,.15);border-radius:12px;background:rgba(13,20,30,.6);cursor:pointer;transition:border-color .18s,background .18s}
.channel-card.active{border-color:rgba(200,241,105,.42);background:rgba(200,241,105,.055)}
.channel-icon{display:grid;place-items:center;width:34px;height:34px;flex:0 0 auto;border-radius:10px;background:#1b2938;color:#c8f169}
.channel-copy{display:grid;gap:3px;flex:1;min-width:0}
.channel-copy b{color:#e6edf5;font-size:11px}
.channel-copy small{color:#91a1b4;font-size:9px}
.channel-card input{accent-color:#c8f169}
.token-help-panel{padding:15px;border:1px solid rgba(200,241,105,.22);border-radius:13px;background:#0d151f}
.token-help-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px}
.token-help-head>div{display:grid;gap:4px}
.token-help-head b{font-size:11px;color:#eaf1f8}
.token-help-head small,.token-help-foot{font-size:9px;color:#8fa0b4;line-height:1.8}
.token-help-head button{display:grid;place-items:center;width:28px;height:28px;border:1px solid #314052;border-radius:7px;background:#172331;color:#aebdcd;cursor:pointer}
.token-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}
.token-item{position:relative;display:grid;gap:5px;min-width:0;padding:10px 28px 10px 10px;border:1px solid #283747;border-radius:8px;background:#121d2a;color:#cbd5e1;text-align:right;cursor:pointer}
.token-item code{color:#c8f169;font-size:10px;direction:ltr;text-align:right}
.token-item span{font-size:10px}
.token-item small{overflow:hidden;color:#8495a9;font-size:8px;text-overflow:ellipsis;white-space:nowrap}
.token-item>svg{position:absolute;top:11px;left:9px;color:#8293a7}
.token-help-foot{margin:10px 0 0}
.channel-pill,.delivery-legend span{display:inline-flex;align-items:center;gap:6px;color:#a8b5c5;font-size:9px}
.channel-pill{padding:6px 9px;border:1px solid rgba(200,241,105,.2);border-radius:20px;color:#c8f169;background:rgba(200,241,105,.06)}
.email-designer{display:grid;gap:14px;padding:15px;border:1px solid rgba(148,163,184,.14);border-radius:14px;background:#0b1119}
.dark-control{background:#101a26!important;border-color:#293747!important;color:#e8edf4!important}

/* ───────── final email preview ───────── */
.email-final-preview{display:grid;gap:12px;padding:13px;border:1px solid #263545;border-radius:12px;background:#0d1622}
.preview-final-head{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
.preview-final-title{display:flex;align-items:center;gap:10px;color:#c8f169}
.preview-final-title b{display:block;color:#e5edf5;font-size:11.5px}
.preview-final-title small{display:block;color:#8fa0b3;font-size:9px;font-weight:400}
.preview-device-toggle button{display:inline-flex;align-items:center;gap:5px;padding:5px 10px;font-size:9px}
.preview-final-canvas{padding:14px;border-radius:10px;background:radial-gradient(ellipse at 50% 0%,#1c2a38,#0b1119 72%)}
.preview-final-frame{width:100%;max-width:600px;margin:0 auto;transition:max-width .25s ease}
.preview-final-frame.mobile{max-width:360px}
.preview-subject{display:flex;align-items:center;gap:8px;padding:10px 14px;border:1px solid #263545;border-bottom:0;border-radius:10px 10px 0 0;background:#131c29;color:#c3cfdd;font-size:10.5px;font-weight:700;overflow-wrap:anywhere}
.email-preview-final{white-space:normal;overflow-wrap:anywhere;border:1px solid #263545;border-radius:0 0 10px 10px;overflow:hidden;background:#0d1117}
.email-preview-final :deep(a){color:inherit}
.email-preview-final :deep(img){max-width:100%}

.sms-options{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;padding:12px 14px;border:1px solid rgba(200,241,105,.18);border-radius:12px;background:rgba(200,241,105,.04)}
.sms-options .field-hint{margin:0}
.token-hint-bar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:9px 11px;margin-top:8px;border:1px solid rgba(148,163,184,.16);border-radius:11px;background:rgba(11,17,25,.55)}
.token-hint-label{display:inline-flex;align-items:center;gap:6px;color:#9eafc2;font-size:9px;font-weight:800}
.token-hint-chips{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.token-chip{display:inline-flex;align-items:center;gap:6px;padding:4px 9px;border:1px solid rgba(126,212,176,.3);border-radius:8px;background:rgba(126,212,176,.07);color:#a7dfc6}
.token-chip code{font-size:9.5px;direction:ltr}
.token-chip small{display:inline-flex;align-items:center;gap:4px;font-size:8.5px;font-weight:800}
.token-chip.bad{border-color:rgba(237,146,157,.32);background:rgba(237,146,157,.07);color:#f4b3bb}
.announce-footer{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;padding-top:3px}
.delivery-legend{display:flex;gap:14px;flex-wrap:wrap}
.send-announcement{display:inline-flex;align-items:center;gap:9px;min-width:170px;justify-content:center}
.field-hint{display:block;margin-top:5px;color:#8394a8;font-size:9px}
.spin{animation:spin 1s linear infinite}
@keyframes spin{to{transform:rotate(360deg)}}
@media(max-width:850px){.token-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:650px){.channel-grid{grid-template-columns:1fr}.announce-section-head{flex-wrap:wrap}.announce-section-head .target-mode,.announce-section-head .token-help-trigger,.announce-section-head .channel-pill{flex:1 1 100%;justify-content:center}.sms-options{flex-direction:column;align-items:flex-start;gap:6px}.delivery-legend{gap:9px}.preview-final-head{flex-direction:column;align-items:stretch}.preview-device-toggle{justify-content:center}.preview-final-frame.mobile{max-width:100%}}
@media(max-width:420px){.token-grid{grid-template-columns:1fr}}
</style>
