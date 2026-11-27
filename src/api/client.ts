import { locale, t } from '../i18n'
const apiBase = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')
export { apiBase }
// Tokens live in localStorage so the login survives new tabs and browser restarts.
// (sessionStorage is per-tab, which forced a re-login on every new tab.)
const ACCESS_KEY = 'rayler.web.access'
const REFRESH_KEY = 'rayler.web.refresh'
const SESSION_KEY = 'rayler.web.session'
let refreshing: Promise<boolean> | null = null
let noticeHandler: ((message: string, type: 'success' | 'error') => void) | null = null
let confirmHandler: ((message: string, title?: string, confirmLabel?: string) => Promise<boolean>) | null = null
let unauthorizedHandler: (() => void) | null = null

export class ApiError extends Error {
  status: number
  code: string
  constructor(message: string, status = 0, code = 'request_failed') {
    super(message); this.name = 'ApiError'; this.status = status; this.code = code
  }
}

export function setNoticeHandler(handler: typeof noticeHandler) { noticeHandler = handler }
export function notify(message: string, type: 'success' | 'error' = 'success') { noticeHandler?.(message, type) }
export function setConfirmHandler(handler: typeof confirmHandler) { confirmHandler = handler }
export function askConfirm(message: string, title = t('تأیید عملیات'), confirmLabel = t('ادامه')) {
  return confirmHandler ? confirmHandler(message, title, confirmLabel) : Promise.resolve(false)
}
export function setUnauthorizedHandler(handler: (() => void) | null) { unauthorizedHandler = handler }
export const getAccessToken = () => localStorage.getItem(ACCESS_KEY)
export const getRefreshToken = () => localStorage.getItem(REFRESH_KEY)
export const getSessionId = () => localStorage.getItem(SESSION_KEY)
export function setTokens(access: string, refresh?: string, sessionId?: string) {
  localStorage.setItem(ACCESS_KEY, access)
  if (refresh) localStorage.setItem(REFRESH_KEY, refresh)
  if (sessionId) localStorage.setItem(SESSION_KEY, sessionId)
  window.dispatchEvent(new CustomEvent('rayler:session-updated'))
}
export function clearTokens() {
  localStorage.removeItem(ACCESS_KEY); localStorage.removeItem(REFRESH_KEY); localStorage.removeItem(SESSION_KEY)
  window.dispatchEvent(new CustomEvent('rayler:session-updated'))
}
/** Cross-tab single sign-out: a logout in any tab clears every other tab too. */
export function watchSessionChanges(handler: () => void) {
  window.addEventListener('storage', (event) => {
    if (event.key === ACCESS_KEY || event.key === null) handler()
  })
}

function unwrap(value: any): any {
  if (value && typeof value === 'object' && 'response' in value && 'msg' in value) return value.response
  return value
}

async function refreshAccess(): Promise<boolean> {
  const refreshToken = getRefreshToken()
  if (!refreshToken) return false
  if (refreshing) return refreshing
  refreshing = (async () => {
    try {
      const response = await fetch(`${apiBase}/v1/auth/refresh`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ refresh_token: refreshToken })
      })
      if (!response.ok) throw new Error('refresh_failed')
      const data = unwrap(await response.json())
      const access = data?.accessToken || data?.access_token
      const nextRefresh = data?.refreshToken || data?.refresh_token
      if (!access) throw new Error('invalid_refresh_response')
      setTokens(access, nextRefresh, data?.sessionId || data?.session_id)
      return true
    } catch {
      clearTokens(); unauthorizedHandler?.(); return false
    } finally { refreshing = null }
  })()
  return refreshing
}

function translateError(code: string, status: number): string {
  const messages: Record<string, string> = {
    invalid_credentials: t('شماره تلفن یا رمز عبور صحیح نیست.'),
    unauthorized: t('نشست شما منقضی شده است. دوباره وارد شوید.'),
    admin_required: t('این بخش فقط برای مدیران قابل دسترسی است.'),
    account_not_active: t('حساب کاربری فعال نیست.'),
    invalid_otp: t('کد تأیید صحیح نیست یا منقضی شده است.'),
    otp_cooldown: t('برای دریافت کد جدید کمی صبر کنید.'),
    account_already_exists: t('این شماره قبلاً ثبت شده است.'),
    phone_or_username_already_exists: t('شماره یا نام کاربری قبلاً ثبت شده است.'),
    invalid_username: t('نام کاربری باید با حرف انگلیسی شروع شود و ۳ تا ۳۲ کاراکتر باشد.'),
    password_too_short: t('رمز عبور باید حداقل ۸ کاراکتر باشد.'),
    payment_provider_not_configured: t('درگاه پرداخت هنوز در تنظیمات سرور فعال نشده است.'),
    plan_not_available: t('این طرح در حال حاضر قابل خرید نیست.'),
    plan_inactive: t('این طرح غیرفعال است.'),
    product_not_found: t('محصول موردنظر پیدا نشد.'),
    license_not_found: t('لایسنس موردنظر پیدا نشد.'),
    username_already_exists: t('این نام کاربری قبلاً انتخاب شده است.'),
    user_not_found: t('حساب کاربری پیدا نشد.'),
    package_too_large: t('حجم فایل بیشتر از محدودیت مجاز است.'),
    release_version_already_exists: t('این نسخه قبلاً منتشر شده است.'),
    product_icon_must_be_uploaded: t('آیکون محصول باید از طریق فایل تصویر بارگذاری شود.'),
    category_slug_exists: t('این شناسه دسته‌بندی قبلاً استفاده شده است.'),
    review_already_exists: t('برای این محصول قبلاً نظر ثبت کرده‌اید.'),
    cart_empty: t('سبد خرید خالی است.'),
    cart_quantity_out_of_range: t('تعداد هر پلن باید بین ۱ تا ۵ باشد.'),
    mixed_currency_cart_not_supported: t('امکان ترکیب ارزهای متفاوت در یک سبد وجود ندارد.'),
    mixed_currency_checkout_not_supported: t('امکان پرداخت هم‌زمان با ارزهای متفاوت وجود ندارد.'),
    profile_not_found: t('پروفایل پیدا نشد یا خصوصی است.'),
    invalid_image_file: t('فایل انتخاب‌شده تصویر معتبر نیست.'),
    image_format_not_supported: t('فرمت تصویر پشتیبانی نمی‌شود. فقط PNG و JPEG مجاز هستند.'),
    image_dimensions_invalid: t('ابعاد تصویر بیش از حد مجاز است.'),
    ticket_closed: t('این تیکت بسته شده است.'),
    discount_code_belongs_to_other_person: t('این کد تخفیف برای شماره دیگری صادر شده است.'),
    discount_code_product_required: t('این کد تخفیف فقط برای محصول یا محصولات مشخص‌شده قابل استفاده است.'),
    discount_code_product_not_allowed: t('این کد تخفیف برای یکی از محصولات سبد خرید معتبر نیست.'),
    invalid_discount_product_code: t('کد یکی از محصولات انتخاب‌شده معتبر نیست.'),
    license_member_not_found: t('عضو این لایسنس پیدا نشد.'),
    invalid_member_status: t('وضعیت انتخاب‌شده برای عضو معتبر نیست.'),
    license_owner_member_cannot_be_suspended: t('مالک اصلی لایسنس را از این قسمت نمی‌توان تعلیق کرد؛ برای محدودکردن دستگاه از فعال‌سازی همان دستگاه استفاده کنید.'),
    license_member_already_removed: t('این عضو قبلاً از لایسنس حذف شده است.'),
    news_post_not_found: t('این مطلب پیدا نشد.'),
    news_comments_closed: t('ثبت دیدگاه برای این مطلب بسته شده است.'),
    news_comment_length_invalid: t('متن دیدگاه باید بین ۲ تا ۳۰۰۰ نویسه باشد.'),
    news_title_invalid: t('عنوان مطلب الزامی است و باید حداکثر ۱۸۰ نویسه باشد.'),
    news_body_invalid: t('متن مطلب الزامی است یا از حد مجاز طولانی‌تر است.'),
    news_status_invalid: t('وضعیت انتخاب‌شده برای مطلب معتبر نیست.'),
    news_comment_waiting_approval: t('دیدگاه ثبت شد و پس از تایید مدیر نمایش داده می‌شود.'),
    news_comment_published: t('دیدگاه شما ثبت شد.'),
    news_comment_status_invalid: t('وضعیت انتخاب‌شده برای دیدگاه معتبر نیست.'),
    news_comment_not_found: t('دیدگاه پیدا نشد.'),
    invalid_license_features: t('فهرست قابلیت‌های لایسنس معتبر نیست؛ هر قابلیت باید یک شناسه کوتاه لاتین باشد.'),
    invalid_activation_status: t('وضعیت فعال‌سازی انتخاب‌شده معتبر نیست.'),
    license_activation_not_found: t('فعال‌سازی یا دستگاه موردنظر برای این لایسنس پیدا نشد.'),
    license_activation_already_released: t('این فعال‌سازی قبلاً آزاد شده و قابل فعال‌سازی مجدد نیست.'),
    launcher_presence_instance_invalid: t('شناسه اجرای لانچر معتبر نیست.'),
    launcher_presence_version_invalid: t('نسخه لانچر معتبر نیست.'),
    category_has_products: t('ابتدا محصولات این دسته‌بندی را به دسته دیگری منتقل کنید.'),
    system_product_cannot_be_deleted: t('محصول سیستمی قابل حذف نیست.'),
    thread_locked: t('این گفتگو قفل شده و امکان ارسال پاسخ ندارد.'),
    cart_item_limit_reached: t('سبد خرید نمی‌تواند بیش از ۲۰ ردیف داشته باشد.'),
    invalid_website_url: t('آدرس وب‌سایت معتبر نیست؛ از نشانی کامل HTTP یا HTTPS استفاده کنید.'),
    image_too_large: t('حجم تصویر از محدودیت مجاز بیشتر است.'),
    image_upload_failed: t('بارگذاری تصویر انجام نشد. فایل را بررسی و دوباره تلاش کنید.'),
    invalid_product_code: t('کد محصول معتبر نیست.'),
    invalid_product_display_name: t('نام نمایشی محصول الزامی است و نباید بیش از ۱۲۸ نویسه باشد.'),
    product_description_too_long: t('توضیحات محصول بیش از حد مجاز است.'),
    thread_content_too_short: t('عنوان یا متن گفتگو کوتاه‌تر از حد مجاز است.'),
    review_body_length_invalid: t('متن نظر باید بین ۱۰ تا ۲۰۰۰ نویسه باشد.'),
    ticket_message_too_short: t('متن پیام تیکت خیلی کوتاه است.'),
    ticket_message_length_invalid: t('متن پیام باید بین ۲ تا ۸۰۰۰ نویسه باشد.'),
    product_not_active: t('این محصول در حال حاضر فعال نیست.'),
    plan_not_active: t('این پلن در حال حاضر فعال نیست.'),
    unsupported_currency: t('واحد پول این پلن پشتیبانی نمی‌شود.'),
    checkout_item_limit_exceeded: t('تعداد اقلام سفارش از حد مجاز بیشتر است.'),
    upload_too_large: t('حجم فایل از محدودیت آپلود سرور بیشتر است.')
  }
  if (messages[code]) return messages[code]
  if (status === 403) return t('اجازه انجام این عملیات را ندارید.')
  if (status === 404) return t('اطلاعات درخواستی پیدا نشد.')
  if (status >= 500) return t('خطای داخلی سرور رخ داد. شناسه خطا را در گزارش سرور بررسی کنید.')
  return t('خطای ناشناخته سرور: {code}', {
    code: code.replace(/_/g, ' ')
  })
}

async function request<T = any>(path: string, init: RequestInit = {}, canRefresh = true): Promise<T> {
  const headers = new Headers(init.headers || {})
  if (!(init.body instanceof FormData) && init.body !== undefined && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json')
  headers.set('Accept', 'application/json')
  const token = getAccessToken()
  if (token) headers.set('Authorization', `Bearer ${token}`)
  let response: Response
  try { response = await fetch(`${apiBase}${path}`, { ...init, headers }) }
  catch { throw new ApiError(t('ارتباط با سرور برقرار نشد. اتصال شبکه و وضعیت Backend را بررسی کنید.'), 0, 'network_error') }
  if (response.status === 401) {
    if (canRefresh && getRefreshToken()) {
      if (await refreshAccess()) return request<T>(path, init, false)
    } else if (token) {
      clearTokens()
      unauthorizedHandler?.()
    }
  }
  if (response.status === 204) return undefined as T
  const text = await response.text()
  let data: any = null
  if (text) { try { data = JSON.parse(text) } catch { data = text } }
  if (!response.ok) {
    const code = typeof data === 'object' && data !== null ? (data.detail || data.error || data.code || data.msg || 'request_failed') : 'request_failed'
    const raw = String(code)
    // The server now sends Persian sentences straight from messages.properties.
    // Snake_case codes are still translated client-side for older payloads.
    const message = /^[a-z0-9_.-]+$/.test(raw) ? translateError(raw, response.status) : t(raw)
    throw new ApiError(message, response.status, raw)
  }
  return unwrap(data) as T
}

export const api = {
  get: <T = any>(path: string) => request<T>(path),
  post: <T = any>(path: string, body?: unknown) => request<T>(path, { method: 'POST', body: body === undefined ? undefined : JSON.stringify(body) }),
  patch: <T = any>(path: string, body?: unknown) => request<T>(path, { method: 'PATCH', body: JSON.stringify(body ?? {}) }),
  put: <T = any>(path: string, body?: unknown) => request<T>(path, { method: 'PUT', body: JSON.stringify(body ?? {}) }),
  delete: <T = any>(path: string) => request<T>(path, { method: 'DELETE' }),
  upload: <T = any>(path: string, form: FormData) => request<T>(path, { method: 'POST', body: form })
}

// ---------------------------------------------------------------------------
// Realtime (SSE) — fetch-based stream reader that carries the Bearer header.
// Falls back gracefully: callers keep polling when the stream cannot connect.
// ---------------------------------------------------------------------------

export interface SseHandle { close: () => void }

export function openSse(path: string, onEvent: (name: string, data: string) => void): SseHandle {
  const controller = new AbortController()
  let closed = false
  ;(async () => {
    const headers = new Headers({ Accept: 'text/event-stream' })
    const token = getAccessToken()
    if (token) headers.set('Authorization', `Bearer ${token}`)
    try {
      const response = await fetch(`${apiBase}${path}`, { headers, signal: controller.signal })
      if (!response.ok || !response.body) { closed = true; return }
      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''
      let eventName = 'message'
      for (;;) {
        const { done, value } = await reader.read()
        if (done || closed) break
        buffer += decoder.decode(value, { stream: true })
        const chunks = buffer.split('\n\n')
        buffer = chunks.pop() || ''
        for (const chunk of chunks) {
          for (const line of chunk.split('\n')) {
            if (line.startsWith('event:')) eventName = line.slice(6).trim()
            else if (line.startsWith('data:')) onEvent(eventName, line.slice(5).trim())
            else if (line.startsWith(':')) continue
          }
          eventName = 'message'
        }
      }
    } catch { /* aborted or network failure — caller falls back to polling */ }
  })()
  return { close: () => { closed = true; controller.abort() } }
}

export function formatMoney(amount: number | string | null | undefined, currency = 'IRR') {
  const n = Number(amount ?? 0)
  if (!Number.isFinite(n)) return '—'
  // Everything is priced in Rial (IRR). Legacy toman/dollar rows still render as Rial.
  return `${new Intl.NumberFormat(locale.value === 'fa' ? 'fa-IR' : 'en-US').format(n)} ${t('ریال')}`
}

export function formatDate(value?: string | null) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  // Persian (Jalali) calendar everywhere a date is shown.
  const localeName = locale.value === 'fa' ? 'fa-IR-u-ca-persian' : 'en-GB'
  return new Intl.DateTimeFormat(localeName, { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

export function formatDateOnly(value?: string | null) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  const localeName = locale.value === 'fa' ? 'fa-IR-u-ca-persian' : 'en-GB'
  return new Intl.DateTimeFormat(localeName, { dateStyle: 'medium' }).format(date)
}

export function formatBytes(bytes?: number | null) {
  if (bytes == null || !Number.isFinite(Number(bytes)) || Number(bytes) <= 0) return '—'
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  let value = Number(bytes)
  let index = 0
  while (value >= 1024 && index < units.length - 1) { value /= 1024; index++ }
  const digitsLocale = locale.value === 'fa' ? 'fa-IR' : 'en-US'
  return `${new Intl.NumberFormat(digitsLocale, { maximumFractionDigits: 1 }).format(value)} ${units[index]}`
}

// ---------------------------------------------------------------------
// Endpoint catalogue (all backend-driven features)
// ---------------------------------------------------------------------

export const endpoints = {
  // auth
  login: '/v1/auth/login',
  login2fa: '/v1/auth/login/2fa',
  twofaEnable: '/v1/auth/2fa/enable',
  twofaDisable: '/v1/auth/2fa/disable',
  // profile
  emailChangeRequest: '/v1/profile/email/change-request',
  emailChangeConfirm: '/v1/profile/email/change-confirm',
  myHwids: '/v1/profile/me/hwids',
  // products (server-side search)
  products: (params: Record<string, string | number | undefined>) => {
    const usp = new URLSearchParams()
    Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== null && String(v) !== '') usp.set(k, String(v)) })
    return `/v1/products${usp.toString() ? `?${usp.toString()}` : ''}`
  },
  adminProducts: (params: Record<string, string | number | boolean | undefined>) => {
    const usp = new URLSearchParams()
    Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== null && String(v) !== '') usp.set(k, String(v)) })
    return `/v1/admin/products${usp.toString() ? `?${usp.toString()}` : ''}`
  },
  adminProductBanner: (productId: string | number) => `/v1/admin/products/${productId}/banner`,
  adminReleaseDelete: (productId: string | number, version: string) => `/v1/admin/products/${productId}/releases/${encodeURIComponent(version)}`,
  // reviews
  reviewsModeration: '/v1/admin/settings',
  publicConfig: '/v1/public/config',
  // discounts
  discountValidate: (code: string, amount: number, currency?: string, productIds: string[] = []) =>
    `/v1/discounts/validate?code=${encodeURIComponent(code)}&amount=${amount}${currency ? `&currency=${encodeURIComponent(currency)}` : ''}${productIds.length ? `&product_ids=${encodeURIComponent(productIds.join(','))}` : ''}`,
  adminDiscounts: '/v1/admin/discounts',
  adminDiscountToggle: (id: number | string) => `/v1/admin/discounts/${id}`,
  // settings / accounts
  adminSettings: '/v1/admin/settings',
  adminAccountRole: (id: string | number) => `/v1/admin/accounts/${id}/role`,
  adminPurchasedSeats: (licenseId: string | number) => `/v1/admin/licenses/${licenseId}/purchased-seats`,
  // community
  communityMyThreads: '/v1/community/my-threads',
  adminCommunityDeleteThread: (id: string | number) => `/v1/community/admin/threads/${id}`,
  adminCommunityDeleteReply: (id: string | number) => `/v1/community/admin/replies/${id}`,
  // support (multipart)
  supportTickets: '/v1/support/tickets',
  supportTicketReply: (id: string) => `/v1/support/tickets/${id}/messages`,
  adminSupportTickets: '/v1/admin/support/tickets',
  adminSupportTicketReply: (id: string) => `/v1/admin/support/tickets/${id}/messages`,
  // live chat
  chatOpen: '/v1/support/chat',
  chatMy: '/v1/support/chat/my',
  chatSend: '/v1/support/chat/messages',
  chatPoll: (afterId: number) => `/v1/support/chat/messages?afterId=${afterId}`,
  chatClose: '/v1/support/chat/close',
  adminChatSessions: '/v1/admin/support/chat',
  adminChatPoll: (id: number | string, afterId: number) => `/v1/admin/support/chat/${id}/messages?afterId=${afterId}`,
  adminChatSend: (id: number | string) => `/v1/admin/support/chat/${id}/messages`,
  adminChatStatus: (id: number | string) => `/v1/admin/support/chat/${id}`,
  // realtime chat streams (SSE)
  chatStream: '/v1/support/chat/stream',
  adminChatStream: (id: number | string) => `/v1/admin/support/chat/${id}/stream`,
  adminChatSessionsStream: '/v1/admin/support/chat/stream',
  // license key rotation (admin)
  adminLicenseRotateKey: (id: string | number) => `/v1/admin/licenses/${id}/rotate-key`,
  // owner transfer (owner only)
  adminTransferOwnership: (id: string | number) => `/v1/admin/accounts/${id}/transfer-ownership`,

  // ------------------------------------------------------------------
  // v2 endpoints (community engine, Intel, learning, sessions, permissions)
  // ------------------------------------------------------------------
  // community posting policy + stars
  communityPostingInfo: '/v1/community/posting-info',
  communityThreadStar: (id: string) => `/v1/community/threads/${id}/star`,
  adminCommunityThreadOptions: (q = '', limit = 20) => `/v1/community/admin/thread-options?q=${encodeURIComponent(q)}&limit=${limit}`,
  adminCommunityThreads: (params: Record<string, string | number | undefined>) => {
    const usp = new URLSearchParams()
    Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== null && String(v) !== '') usp.set(k, String(v)) })
    return `/v1/community/admin/threads${usp.toString() ? `?${usp.toString()}` : ''}`
  },
  adminCommunityReplies: (params: Record<string, string | number | undefined>) => {
    const usp = new URLSearchParams()
    Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== null && String(v) !== '') usp.set(k, String(v)) })
    return `/v1/community/admin/replies${usp.toString() ? `?${usp.toString()}` : ''}`
  },
  // Intel (news) with filters
  intel: (params: Record<string, string | number | undefined>) => {
    const usp = new URLSearchParams()
    Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== null && String(v) !== '') usp.set(k, String(v)) })
    return `/v1/news${usp.toString() ? `?${usp.toString()}` : ''}`
  },
  intelPost: (slug: string) => `/v1/news/${encodeURIComponent(slug)}`,
  intelComments: (slug: string) => `/v1/news/${encodeURIComponent(slug)}/comments`,
  adminIntelComments: (params: Record<string, string | number | undefined>) => {
    const usp = new URLSearchParams()
    Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== null && String(v) !== '') usp.set(k, String(v)) })
    return `/v1/admin/news/comments${usp.toString() ? `?${usp.toString()}` : ''}`
  },
  // learning pages (redesigned tutorials)
  learningProducts: '/v1/learning/products',
  productLearning: (code: string) => `/v1/learning/products/${encodeURIComponent(code)}`,
  adminLearning: '/v1/admin/learning',
  adminLearningPage: (code: string) => `/v1/admin/learning/${encodeURIComponent(code)}`,
  adminLearningMedia: '/v1/admin/learning/media',
  // active sessions (profile security panel)
  authSessions: (current?: string | null) => `/v1/auth/sessions${current ? `?current=${encodeURIComponent(current)}` : ''}`,
  authSessionRevoke: (sessionId: string) => `/v1/auth/sessions/${encodeURIComponent(sessionId)}/revoke`,
  // profile banner
  profileBannerSelect: '/v1/profile/banner',
  profileBannerUpload: '/v1/profile/banner/upload',
  // gamification engine settings + banners
  gamificationBanners: '/v1/gamification/banners',
  adminEngineSettings: '/v1/gamification/admin/engine-settings',
  // admin accounts v2
  adminAccounts: (params: Record<string, string | number | undefined>) => {
    const usp = new URLSearchParams()
    Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== null && String(v) !== '') usp.set(k, String(v)) })
    return `/v1/admin/accounts${usp.toString() ? `?${usp.toString()}` : ''}`
  },
  adminAccountBadSport: (id: string | number) => `/v1/admin/accounts/${id}/bad-sport`,
  // admin permissions (owner)
  adminPermissions: '/v1/admin/admin-permissions',
  adminMyPermissions: '/v1/admin/my-permissions',
  adminPermissionsUpdate: (userId: string | number) => `/v1/admin/admin-permissions/${userId}`,

  // ------------------------------------------------------------------
  // v3 endpoints (Arena, notifications center, wallet, ads, media, publisher, owner tools)
  // ------------------------------------------------------------------
  // notifications center (paginated)
  notifications: (params: Record<string, string | number | boolean | undefined> = {}) => {
    const usp = new URLSearchParams()
    Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== null && String(v) !== '') usp.set(k, String(v)) })
    return `/v1/notifications${usp.toString() ? `?${usp.toString()}` : ''}`
  },
  notificationsStream: '/v1/notifications/stream',

  // Arena (the progression hub)
  arenaMe: '/v1/gamification/me',
  arenaCatalog: '/v1/gamification/catalog',
  arenaFeed: (after?: number) => `/v1/gamification/feed${after ? `?after=${after}` : ''}`,
  arenaEquip: '/v1/gamification/equip',
  arenaCustomize: '/v1/gamification/customize',
  arenaEasterEgg: '/v1/gamification/easter-egg',

  // admin arena console
  adminArenaOverview: '/v1/admin/gamification/overview',
  adminArenaBadges: '/v1/admin/gamification/badges',
  adminArenaBadge: (id: number | string) => `/v1/admin/gamification/badges/${id}`,
  adminArenaRewards: '/v1/admin/gamification/rewards',
  adminArenaReward: (id: number | string) => `/v1/admin/gamification/rewards/${id}`,
  adminArenaTasks: '/v1/admin/gamification/tasks',
  adminArenaTask: (id: number | string) => `/v1/admin/gamification/tasks/${id}`,
  adminArenaSettings: '/v1/admin/gamification/settings',
  adminArenaWords: '/v1/admin/gamification/words',
  adminArenaWord: (id: number | string) => `/v1/admin/gamification/words/${id}`,
  adminArenaIncidents: '/v1/admin/gamification/incidents',
  adminArenaReferral: '/v1/admin/gamification/referral-settings',

  // wallet
  wallet: '/v1/wallet',
  walletCharge: '/v1/wallet/charge',
  walletWithdraw: '/v1/wallet/withdraw',
  adminWalletTransactions: (params: Record<string, string | number | undefined> = {}) => {
    const usp = new URLSearchParams()
    Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== null && String(v) !== '') usp.set(k, String(v)) })
    return `/v1/admin/wallet/transactions${usp.toString() ? `?${usp.toString()}` : ''}`
  },
  adminWalletAdjust: '/v1/admin/wallet/adjust',
  adminWalletWithdrawalComplete: (txId: string) => `/v1/admin/wallet/withdrawals/${encodeURIComponent(txId)}/complete`,
  adminWalletWithdrawalReject: (txId: string) => `/v1/admin/wallet/withdrawals/${encodeURIComponent(txId)}/reject`,

  // ads (public)
  ads: (placement: string, page?: string) => `/v1/ads?placement=${encodeURIComponent(placement)}${page ? `&page=${encodeURIComponent(page)}` : ''}`,
  adView: (id: number) => `/v1/ads/${id}/view`,
  adClick: (id: number) => `/v1/ads/${id}/click`,
  // ads (admin)
  adminAds: '/v1/admin/ads',
  adminAd: (externalId: string) => `/v1/admin/ads/${encodeURIComponent(externalId)}`,

  // media & storage
  adminMedia: (params: Record<string, string | number | undefined> = {}) => {
    const usp = new URLSearchParams()
    Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== null && String(v) !== '') usp.set(k, String(v)) })
    return `/v1/admin/media${usp.toString() ? `?${usp.toString()}` : ''}`
  },
  adminMediaUpdate: (externalId: string) => `/v1/admin/media/${encodeURIComponent(externalId)}`,
  adminMediaApprove: (externalId: string) => `/v1/admin/media/${encodeURIComponent(externalId)}/approve`,
  publisherMedia: '/v1/publisher/media',
  publisherIntel: '/v1/publisher/intel',
  publisherIntelUpdate: (id: number | string) => `/v1/publisher/intel/${id}`,

  // bulk discount distribution
  adminDiscountsBulkSend: '/v1/admin/discounts/bulk-send',
  adminDiscountsList: (source?: string) => `/v1/admin/discounts${source && source !== 'all' ? `?source=${encodeURIComponent(source)}` : ''}`,
  adminProductDiscounts: '/v1/admin/product-discounts',
  adminProductDiscount: (id: number | string) => `/v1/admin/product-discounts/${id}`,

  // admin account tags
  adminAccountVerified: (id: string | number) => `/v1/admin/accounts/${id}/verified`,
  adminAccountDeveloper: (id: string | number) => `/v1/admin/accounts/${id}/developer`,
  adminAccountPublisher: (id: string | number) => `/v1/admin/accounts/${id}/publisher`,

  // ads placement switches (admin) - each surface can be toggled independently
  adminAdsPlacementConfig: '/v1/admin/ads/placement-config',

  // arena admin: level curve guide + easter-egg hunt + staff bad-sport policy
  adminArenaLevelGuide: '/v1/admin/gamification/level-guide',
  adminArenaEasterEgg: '/v1/admin/gamification/easter-egg',
  adminArenaBadSportPolicy: '/v1/admin/gamification/badsport-policy',

  // owner-only SQL task jobs (Arena tasks driven by SELECT queries)
  adminSqlTasks: '/v1/admin/sql-tasks',
  adminSqlTask: (externalId: string) => `/v1/admin/sql-tasks/${encodeURIComponent(externalId)}`,
  adminSqlTaskRun: (externalId: string) => `/v1/admin/sql-tasks/${encodeURIComponent(externalId)}/run`,
  adminSqlTaskRuns: (externalId: string, page = 0, size = 20) => `/v1/admin/sql-tasks/${encodeURIComponent(externalId)}/runs?page=${page}&size=${size}`,
  adminSqlTaskGrants: (externalId: string, page = 0, size = 50) => `/v1/admin/sql-tasks/${encodeURIComponent(externalId)}/grants?page=${page}&size=${size}`,

  // community author thread controls (lock/unlock)
  communityThreadUpdate: (id: string | number) => `/v1/community/threads/${id}`,

  // owner system tools
  adminEntities: '/v1/admin/system/entities',
  adminEntityRows: (name: string, params: Record<string, string | number | boolean | undefined> = {}) => {
    const usp = new URLSearchParams()
    Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== null && String(v) !== '') usp.set(k, String(v)) })
    return `/v1/admin/system/entities/${encodeURIComponent(name)}/rows${usp.toString() ? `?${usp.toString()}` : ''}`
  },
  adminSql: '/v1/admin/system/sql',

  // user search (pickers)
  adminUserSearch: (q: string, limit = 20) => `/v1/admin/accounts/search?q=${encodeURIComponent(q)}&limit=${limit}`
}
