import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { api, apiBase, notify } from '../api/client'
import { t } from '../i18n'
import { useAuthStore } from './auth'

/**
 * Guest cart.
 *
 * Browsing (and even building a cart) must never require an account - the
 * register form only appears at checkout. Guests collect items in
 * localStorage; as soon as they log in the local cart is merged into the
 * server cart and cleared. Prices here are display snapshots: the server
 * re-validates everything at checkout.
 */

export interface GuestCartItem {
  planId: string
  productId: string
  productName: string
  planName: string
  productIcon?: string | null
  price: number
  quantity: number
  currency: string
  durationSeconds?: number | null
  addedAt: number
}

const STORAGE_KEY = 'rayler.guest.cart'

function load(): GuestCartItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.filter((x) => x && x.planId) : []
  } catch { return [] }
}

export const useCartStore = defineStore('cart', () => {
  const items = ref<GuestCartItem[]>(load())
  const syncing = ref(false)

  watch(items, (value) => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(value)) } catch { /* storage full/blocked */ }
    window.dispatchEvent(new CustomEvent('rayler:cart-updated'))
  }, { deep: true })

  // As soon as the visitor signs in, merge the guest cart into the account.
  const auth = useAuthStore()
  watch(() => auth.isAuthenticated, (authenticated) => {
    if (authenticated && items.value.length) {
      void syncToServer().then(() => notify(t('سبد شما به حساب شما منتقل شد')))
    }
  })

  const count = computed(() => items.value.reduce((sum, item) => sum + item.quantity, 0))
  const total = computed(() => items.value.reduce((sum, item) => sum + item.price * item.quantity, 0))

  function quantityForPlan(planId: string) {
    return items.value.find((item) => item.planId === planId)?.quantity ?? 0
  }

  function addItem(item: Omit<GuestCartItem, 'addedAt'>, maxCartQuantity = 0) {
    const limit = maxCartQuantity > 0 ? maxCartQuantity : 5
    const existing = items.value.find((x) => x.planId === item.planId)
    const current = existing?.quantity ?? 0
    if (current >= limit) {
      notify(t('به حداکثر مجاز این پلن در سبد رسیده‌اید'), 'error')
      return false
    }
    if (existing) existing.quantity = Math.min(limit, current + 1)
    else items.value.push({ ...item, addedAt: Date.now() })
    return true
  }

  function setQuantity(planId: string, quantity: number, maxCartQuantity = 0) {
    const limit = maxCartQuantity > 0 ? maxCartQuantity : 5
    const item = items.value.find((x) => x.planId === planId)
    if (!item) return
    item.quantity = Math.max(1, Math.min(limit, quantity))
  }

  function removeItem(planId: string) {
    items.value = items.value.filter((x) => x.planId !== planId)
  }

  function clear() { items.value = [] }

  /** After login: push every local item into the server cart, then clear. */
  async function syncToServer(): Promise<boolean> {
    if (!items.value.length) return true
    syncing.value = true
    try {
      for (const item of [...items.value]) {
        try {
          await api.post('/v1/cart/items', { planId: item.planId, quantity: item.quantity })
        } catch {
          // A plan may have become unavailable while the user was a guest -
          // skip it and keep the rest of the checkout flowing.
        }
      }
      clear()
      window.dispatchEvent(new CustomEvent('rayler:cart-updated'))
      return true
    } finally {
      syncing.value = false
    }
  }

  return { items, count, total, syncing, quantityForPlan, addItem, setQuantity, removeItem, clear, syncToServer }
})

/** Absolute media URL helper for product icons in the guest cart. */
export function absoluteMedia(url?: string | null): string {
  if (!url) return ''
  if (/^https?:/i.test(url)) return url
  return `${apiBase}${url}`
}
