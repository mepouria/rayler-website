<template>
  <button type="button" class="like-button" :class="{ liked, compact, 'is-loading': loading }" :disabled="loading" :aria-pressed="liked" :title="t('پسند')" :aria-label="t('پسند')" @click.stop.prevent="toggle">
    <Heart :size="compact ? 14 : 16" :fill="liked ? 'currentColor' : 'none'" />
    <span>{{ count.toLocaleString(locale === 'fa' ? 'fa-IR' : 'en-US') }}</span>
  </button>
</template>

<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { Heart } from 'lucide-vue-next'
import { api, notify } from '../../api/client'
import { locale, t } from '../../i18n'
import { useAuthStore } from '../../stores/auth'

const props = withDefaults(defineProps<{ targetType: 'community_thread' | 'community_reply' | 'intel_post' | 'intel_comment'; targetId: string | number; compact?: boolean }>(), { compact: false })
const router = useRouter()
const auth = useAuthStore()
const count = ref(0)
const liked = ref(false)
const loading = ref(false)
const endpoint = () => `/v1/interactions/${encodeURIComponent(props.targetType)}/${encodeURIComponent(String(props.targetId))}`
async function load() {
  try {
    const result = await api.get<any>(endpoint())
    count.value = Number(result?.count || 0)
    liked.value = Boolean(result?.liked)
  } catch { /* Interactions are supplemental; the content remains readable. */ }
}
async function toggle() {
  if (!auth.isAuthenticated) {
    notify(t('برای پسندیدن محتوا وارد حساب خود شوید.'), 'error')
    await router.push({ name: 'login', query: { next: router.currentRoute.value.fullPath } })
    return
  }
  if (loading.value) return
  loading.value = true
  try {
    const result = await api.post<any>(endpoint(), {})
    count.value = Number(result?.count || 0)
    liked.value = Boolean(result?.liked)
  } catch (error: any) { notify(error?.message || t('ثبت واکنش ناموفق بود.'), 'error') }
  finally { loading.value = false }
}
onMounted(load)
watch(() => [props.targetType, props.targetId], load)
</script>

<style scoped>
/* Matches the .chip stat style used for view/reply/star counts. */
.like-button{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:31px;padding:6px 11px;border:1px solid var(--line);border-radius:999px;background:rgba(255,255,255,.025);color:var(--muted);font:inherit;font-size:10px;font-weight:800;cursor:pointer;transition:color .18s,border-color .18s,background .18s,transform .18s}
.like-button:hover{color:#ff8b9d;border-color:rgba(255,125,151,.38);background:rgba(255,125,151,.07);transform:translateY(-1px)}
.like-button.liked{color:#ff829a;border-color:rgba(255,125,151,.3);background:rgba(255,125,151,.09)}
.like-button:disabled{opacity:.65;cursor:wait}
.like-button.compact{min-height:27px;padding:4px 9px;gap:5px}
</style>
