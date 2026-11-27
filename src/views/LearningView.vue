<template>
  <div class="view-stack learning-view">
    <SectionHeading :eyebrow="$t('PRODUCT LEARNING')" :title="$t('آموزش محصولات')" :description="$t('محصولاتی که خریده‌اید را اینجا می‌بینید؛ برای هر محصول یک صفحه آموزشی اختصاصی با متن، تصویر و ویدیو فعال است.')"/>

    <div class="learning-toolbar">
      <div class="search-field">
        <Search :size="16"/>
        <input v-model.trim="query" type="search" :placeholder="$t('جستجوی محصول...')"/>
      </div>
      <button class="btn btn-outline" @click="load"><RefreshCw :size="14"/> {{ $t('بروزرسانی') }}</button>
    </div>

    <div v-if="loading" class="learning-grid">
      <span v-for="n in 4" :key="n" class="learning-skeleton skeleton-blink"/>
    </div>
    <template v-else>
      <div v-if="filtered.length" class="learning-grid">
        <article v-for="product in filtered" :key="product.product_id" class="learning-card liquid-glass" :class="{disabled: !product.has_learning_page}">
          <span class="learning-art">
            <img v-if="product.icon_url" :src="abs(product.icon_url)" alt=""/>
            <Gamepad2 v-else :size="26" stroke-width="1.3"/>
          </span>
          <div class="learning-body">
            <b class="learning-name">{{ product.product_name }}</b>
            <span class="learning-status">
              <span class="status-dot" :class="product.learning_status || 'none'"/>
              {{ statusLabel(product) }}
            </span>
          </div>
          <button v-if="product.has_learning_page" class="btn btn-primary btn-sm" @click="openLearning(product)">
            {{ $t('آموزش این محصول') }} <BookOpen :size="14"/>
          </button>
          <RouterLink v-else-if="product.learning_status === 'draft'" :to="`/products/${product.product_id}`" class="btn btn-outline btn-sm">{{ $t('مشاهده محصول') }}</RouterLink>
        </article>
      </div>
      <div v-else class="learning-empty">
        <BookOpen :size="30"/>
        <p>{{ $t('هنوز محصولی با لایسنس فعال ندارید.') }}</p>
        <RouterLink to="/products" class="btn btn-outline btn-sm">{{ $t('رفتن به فروشگاه') }}</RouterLink>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { BookOpen, Gamepad2, RefreshCw, Search } from 'lucide-vue-next'
import { api, apiBase, endpoints } from '../api/client'
import { t } from '../i18n'
import SectionHeading from '../components/SectionHeading.vue'

const router = useRouter()
const products = ref<any[]>([])
const loading = ref(false)
const query = ref('')

const filtered = computed(() => {
  const needle = query.value.trim().toLowerCase()
  if (!needle) return products.value
  return products.value.filter((p) => String(p.product_name || '').toLowerCase().includes(needle) || String(p.product_id || '').toLowerCase().includes(needle))
})

function abs(url?: string | null) { return url ? (/^https?:/i.test(url) ? url : `${apiBase}${url}`) : '' }
function statusLabel(product: any) {
  if (product.has_learning_page) return t('صفحه آموزشی فعال')
  if (product.learning_status === 'draft') return t('آموزش در حال آماده‌سازی است')
  return t('هنوز صفحه آموزشی ندارد')
}
function openLearning(product: any) {
  router.push(`/products/${encodeURIComponent(product.product_id)}/learning`)
}

async function load() {
  loading.value = true
  try {
    const rows = await api.get<any>(endpoints.learningProducts)
    products.value = Array.isArray(rows) ? rows : (rows?.items || [])
  } catch { products.value = [] }
  finally { loading.value = false }
}
onMounted(load)
</script>

<style scoped>
.learning-view{min-width:0}
.learning-toolbar{display:flex;gap:10px;align-items:center;margin-bottom:16px;flex-wrap:wrap}
.learning-toolbar .search-field{max-width:320px}
.learning-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:12px}
.learning-card{display:flex;align-items:center;gap:14px;padding:16px}
.learning-card.disabled{opacity:.72}
.learning-art{flex:none;display:grid;place-items:center;width:54px;height:54px;border:1px solid rgba(200,241,105,.25);border-radius:14px;background:rgba(200,241,105,.07);color:#c8f169}
.learning-art img{width:30px;height:30px;object-fit:contain}
.learning-body{display:grid;gap:6px;flex:1;min-width:0}
.learning-name{color:#eef3ea;font-size:13px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.learning-status{display:inline-flex;align-items:center;gap:7px;color:#8b98a9;font-size:10px;font-weight:700}
.status-dot{width:8px;height:8px;border-radius:50%;background:#7d8ea1}
.status-dot.published{background:#7ed4b0;box-shadow:0 0 9px rgba(126,212,176,.7)}
.status-dot.draft{background:#e7bd7a}
.learning-empty{display:flex;flex-direction:column;align-items:center;gap:12px;padding:50px 20px;border:1px dashed rgba(190,205,225,.16);border-radius:18px;color:#7d8ea1}
.learning-skeleton{height:88px;border-radius:16px;border:1px solid rgba(190,205,225,.08);background:rgba(255,255,255,.025)}
.skeleton-blink{animation:skeleton-blink 1.4s ease-in-out infinite}
@keyframes skeleton-blink{0%,100%{opacity:.55}50%{opacity:1}}
@media(max-width:640px){.learning-grid{grid-template-columns:1fr}}
</style>
