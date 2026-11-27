import { t } from '../i18n'
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { api, clearTokens, getAccessToken, getRefreshToken, getSessionId, setTokens, setUnauthorizedHandler, watchSessionChanges } from '../api/client'

export interface UserInfo {
  id: string
  database_id: number
  username?: string | null
  email?: string | null
  phone?: string | null
  avatarUrl?: string | null
  avatar_url?: string | null
  displayName?: string | null
  is_admin?: boolean
  isAdmin?: boolean
  is_superuser?: boolean
  isSuperuser?: boolean
  is_owner?: boolean
  isOwner?: boolean
  status?: string
  email_verified?: boolean
  phone_verified?: boolean
  two_factor_enabled?: boolean
  two_factor_channel?: string
  security_level?: string
  is_publisher?: boolean
  isPublisher?: boolean
  is_verified?: boolean
  isVerified?: boolean
  is_developer?: boolean
  isDeveloper?: boolean
  wallet_balance?: number
  walletBalance?: number
}

function payloadOf(value: any) {
  return value?.response && typeof value.response === 'object' ? value.response : value
}

export const useAuthStore = defineStore('auth', () => {
  const user = ref<UserInfo | null>(null)
  const loading = ref(false)
  const ready = ref(false)
  const accessToken = ref<string | null>(getAccessToken())
  const isAuthenticated = computed(() => Boolean(accessToken.value && user.value))
  const isAdmin = computed(() => Boolean(user.value?.is_admin ?? user.value?.isAdmin))
  const isSuperuser = computed(() => Boolean(user.value?.is_superuser ?? user.value?.isSuperuser))
  const isOwner = computed(() => Boolean(user.value?.is_owner ?? user.value?.isOwner))
  const isSecure = computed(() => Boolean(user.value?.two_factor_enabled))
  const isPublisher = computed(() => Boolean(user.value?.is_publisher ?? user.value?.isPublisher))
  const isVerified = computed(() => Boolean(user.value?.is_verified ?? user.value?.isVerified))
  const isDeveloper = computed(() => Boolean(user.value?.is_developer ?? user.value?.isDeveloper))
  const walletBalance = computed(() => Number(user.value?.wallet_balance ?? user.value?.walletBalance ?? 0))

  function acceptTokens(raw: any) {
    const data = payloadOf(raw)
    const access = data?.accessToken || data?.access_token
    const refresh = data?.refreshToken || data?.refresh_token
    const nextUser = data?.user
    if (!access || !nextUser || typeof nextUser !== 'object') {
      clearTokens()
      accessToken.value = null
      user.value = null
      throw new Error(t('پاسخ ورود سرور کامل نیست؛ توکن یا اطلاعات حساب دریافت نشد.'))
    }
    setTokens(access, refresh, data?.sessionId || data?.session_id)
    accessToken.value = access
    user.value = nextUser
  }

  /**
   * Login with username or phone (email login is disabled by design).
   * When the account has two-factor enabled the server returns a challenge:
   * { two_factor_required: true, challenge_token, channel } — complete it with loginTwoFactor.
   */
  async function login(identifier: string, password: string) {
    loading.value = true
    try {
      const data = await api.post<any>('/v1/auth/login', { identifier: identifier.trim(), password })
      if (data && (data.two_factor_required || data.twoFactorRequired)) {
        ready.value = true
        return { twoFactor: true, challengeToken: data.challenge_token, channel: data.channel }
      }
      acceptTokens(data)
      ready.value = true
      return { twoFactor: false }
    } finally { loading.value = false }
  }

  async function loginTwoFactor(challengeToken: string, code: string) {
    loading.value = true
    try {
      const data = await api.post<any>('/v1/auth/login/2fa', { challengeToken, challenge_token: challengeToken, code })
      acceptTokens(data)
      ready.value = true
      return { twoFactor: false }
    } finally { loading.value = false }
  }

  async function restore(force = false) {
    if (ready.value && !force) return user.value
    const token = getAccessToken()
    accessToken.value = token
    if (!token) {
      user.value = null
      ready.value = true
      return null
    }
    try {
      const data = payloadOf(await api.get<any>('/v1/auth/me'))
      if (!data || typeof data !== 'object') throw new Error('invalid_me_response')
      user.value = data
      accessToken.value = getAccessToken()
      ready.value = true
      return user.value
    } catch {
      clearTokens()
      accessToken.value = null
      user.value = null
      ready.value = true
      return null
    }
  }

  async function register(payload: { registerToken: string; phone: string; username: string; password: string; referralCode?: string }) {
    loading.value = true
    try {
      const data = await api.post<any>('/v1/auth/register', payload)
      acceptTokens(data)
      ready.value = true
      return data
    } finally { loading.value = false }
  }

  async function logout() {
    try {
      await api.post('/v1/auth/logout', {
        all_sessions: false,
        sessionId: getSessionId(),
        refresh_token: getRefreshToken()
      })
    } catch { /* Always clear the local session, even if the API is unavailable. */ }
    clearTokens()
    accessToken.value = null
    user.value = null
    ready.value = true
  }

  async function updateUsername(username: string) {
    const updated = payloadOf(await api.patch<UserInfo>('/v1/auth/profile', { username }))
    user.value = { ...user.value, ...updated } as UserInfo
    return user.value
  }

  /** Refreshes the cached user object (e.g. after enabling 2FA or verifying email). */
  async function refreshUser() {
    try {
      const data = payloadOf(await api.get<any>('/v1/auth/me'))
      if (data && typeof data === 'object') user.value = data
    } catch { /* keep current snapshot */ }
    return user.value
  }

  setUnauthorizedHandler(() => {
    clearTokens()
    accessToken.value = null
    user.value = null
    ready.value = true
  })

  // Cross-tab session sync: when another tab logs in/out this tab follows.
  watchSessionChanges(() => {
    const token = getAccessToken()
    if (token !== accessToken.value) {
      accessToken.value = token
      if (!token) {
        user.value = null
        ready.value = true
      } else {
        void restore(true)
      }
    }
  })

  return {
    user, loading, ready, accessToken, isAuthenticated, isAdmin, isSuperuser, isOwner, isSecure,
    isPublisher, isVerified, isDeveloper, walletBalance,
    login, loginTwoFactor, restore, register, logout, updateUsername, refreshUser
  }
})
