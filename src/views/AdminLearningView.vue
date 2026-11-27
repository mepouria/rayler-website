<template>
  <div class="view-stack admin-learning-view">
    <SectionHeading :eyebrow="$t('PRODUCT LEARNING')" :title="$t('صفحات آموزشی محصولات')" :description="$t('برای هر محصول یک صفحه آموزشی مستقل بسازید: متن، تصویر، ویدیو و هر محتوایی که کاربر با لایسنس فعال می‌بیند. لازم نیست هنگام ساخت محصول پر شود.')"/>

    <div class="search-toolbar">
      <div class="search-field"><Search :size="15"/><input v-model.trim="q" :placeholder="$t('جستجوی محصول')"></div>
      <button class="btn btn-outline" @click="load"><RefreshCw :size="14"/> {{ $t('بروزرسانی') }}</button>
    </div>

    <div v-if="loading" class="empty-inline">{{ $t('در حال دریافت...') }}</div>
    <template v-else>
      <div class="learning-admin-grid">
        <article v-for="product in filtered" :key="product.product_id" class="learning-admin-card liquid-glass">
          <span class="la-art"><img v-if="product.icon_url" :src="abs(product.icon_url)" alt=""/><Gamepad2 v-else :size="22"/></span>
          <div class="la-body">
            <b>{{ product.product_name }}</b>
            <span class="la-status" :class="product.learning_status || 'none'">
              <i class="dot"/>{{ statusLabel(product.learning_status) }}
            </span>
          </div>
          <button class="btn btn-outline btn-sm" @click="openEditor(product)"><Pencil :size="13"/> {{ $t('ویرایش صفحه آموزشی') }}</button>
        </article>
      </div>
      <div v-if="!filtered.length" class="empty-inline">{{ $t('محصولی یافت نشد') }}</div>
    </template>

    <AppModal :open="editorOpen" :title="$t('ویرایش صفحه آموزشی')" :subtitle="`${$t('محصول')}: ${editingProduct?.product_name || ''}`" :width="1080" @close="closeEditor">
      <div class="learning-editor-shell">
        <div class="learning-editor-bar">
          <span class="hint">{{ $t('رسانه‌ها روی سرور Rayler ذخیره و استریم می‌شوند؛ تصاویر با کلیک بزرگ می‌شوند.') }}</span>
          <div class="bar-actions">
            <button class="btn btn-outline btn-sm" @click="openPreview"><Eye :size="14"/> {{ $t('پیش‌نمایش صفحه') }}</button>
            <button class="btn btn-quiet btn-sm" :class="{active: draftStatus === 'draft'}" @click="draftStatus='draft'">{{ $t('ذخیره به‌عنوان پیش‌نویس') }}</button>
            <button class="btn btn-quiet btn-sm" :class="{active: draftStatus === 'published'}" @click="draftStatus='published'">{{ $t('انتشار صفحه آموزشی') }}</button>
          </div>
        </div>
        <IntelPageBuilder v-if="editorOpen" :key="builderKey" ref="builderRef" :initial-content="builderInitialContent" :media-upload-url="endpoints.adminLearningMedia"/>
      </div>
      <template #footer>
        <button class="btn btn-quiet" @click="closeEditor">{{ $t('انصراف') }}</button>
        <button class="btn btn-primary" :disabled="saving" @click="save">
          <Loader2 v-if="saving" class="spin" :size="14"/>{{ saving ? $t('در حال ذخیره...') : $t('ذخیره تغییرات') }} <Save :size="14"/>
        </button>
      </template>
    </AppModal>

    <AppModal :open="previewOpen" :title="$t('پیش‌نمایش صفحه آموزشی')" :subtitle="`${$t('محصول')}: ${editingProduct?.product_name || ''}`" :width="1400" @close="previewOpen=false">
      <IntelPageRenderer :content="previewContent" />
      <template #footer><button class="btn btn-outline" @click="previewOpen=false">{{ $t('بستن پیش‌نمایش') }}</button></template>
    </AppModal>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { Gamepad2, Eye, Loader2, Pencil, RefreshCw, Save, Search } from 'lucide-vue-next'
import { api, apiBase, endpoints, notify } from '../api/client'
import { t } from '../i18n'
import SectionHeading from '../components/SectionHeading.vue'
import AppModal from '../components/ui/AppModal.vue'
import IntelPageBuilder from '../components/intel/IntelPageBuilder.vue'
import IntelPageRenderer from '../components/intel/IntelPageRenderer.vue'

type AnyRecord = Record<string, any>
const products = ref<AnyRecord[]>([])
const loading = ref(false)
const q = ref('')
const editorOpen = ref(false)
const editingProduct = ref<AnyRecord | null>(null)
const builderRef = ref<any>(null)
const builderInitialContent = ref('')
const builderKey = ref(0)
const saving = ref(false)
const draftStatus = ref<'draft' | 'published'>('draft')
const previewOpen = ref(false)
const previewContent = ref('')

const filtered = computed(() => {
  const needle = q.value.trim().toLowerCase()
  if (!needle) return products.value
  return products.value.filter((p) => String(p.product_name || '').toLowerCase().includes(needle) || String(p.product_id || '').toLowerCase().includes(needle))
})

function abs(url?: string | null) { return url ? (/^https?:/i.test(url) ? url : `${apiBase}${url}`) : '' }
function statusLabel(status?: string) {
  if (status === 'published') return t('منتشرشده')
  if (status === 'draft') return t('پیش‌نویس')
  return t('بدون صفحه آموزشی')
}

async function load() {
  loading.value = true
  try { products.value = await api.get<any>(endpoints.adminLearning) || [] }
  catch (e: any) { notify(e.message, 'error') }
  finally { loading.value = false }
}

async function openEditor(product: AnyRecord) {
  editingProduct.value = product
  try {
    const data = await api.get<any>(endpoints.adminLearningPage(product.product_id))
    const blocks = data?.blocks_json || JSON.stringify({ format: 'legacy', version: 2, blocks: [
      { type: 'heading', text: `${t('آموزش')} ${product.product_name}` },
      { type: 'paragraph', text: t('محتوای آموزشی این محصول را از اینجا بسازید.') }
    ] })
    builderInitialContent.value = blocks
    draftStatus.value = data?.status === 'published' ? 'published' : 'draft'
    builderKey.value++
    editorOpen.value = true
  } catch (e: any) { notify(e.message, 'error') }
}

function closeEditor() { editorOpen.value = false; previewOpen.value = false }
function openPreview() { previewContent.value = builderRef.value?.getContent?.() || builderInitialContent.value; previewOpen.value = true }

async function save() {
  if (!editingProduct.value || saving.value) return
  saving.value = true
  try {
    const blocksJson = builderRef.value?.getContent?.() || builderInitialContent.value
    await api.put(endpoints.adminLearningPage(editingProduct.value.product_id), { blocks_json: blocksJson, status: draftStatus.value })
    notify(t('صفحه آموزشی ذخیره شد.'))
    closeEditor()
    await load()
  } catch (e: any) { notify(e.message, 'error') }
  finally { saving.value = false }
}

onMounted(load)
</script>

<style scoped>
.admin-learning-view{min-width:0}
.search-toolbar{display:flex;gap:10px;align-items:center;margin-bottom:16px;flex-wrap:wrap}
.search-toolbar .search-field{max-width:320px}
.learning-admin-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(340px,1fr));gap:12px}
.learning-admin-card{display:flex;align-items:center;gap:13px;padding:15px}
.la-art{flex:none;display:grid;place-items:center;width:48px;height:48px;border:1px solid rgba(200,241,105,.22);border-radius:13px;background:rgba(200,241,105,.06);color:#c8f169}
.la-art img{width:26px;height:26px;object-fit:contain}
.la-body{display:grid;gap:5px;flex:1;min-width:0}
.la-body b{color:#eef3ea;font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.la-status{display:inline-flex;align-items:center;gap:7px;color:#8b98a9;font-size:9.5px;font-weight:800}
.la-status .dot{width:8px;height:8px;border-radius:50%;background:#7d8ea1}
.la-status.published .dot{background:#7ed4b0;box-shadow:0 0 8px rgba(126,212,176,.7)}
.la-status.draft .dot{background:#e7bd7a}
.learning-editor-shell{display:grid;gap:12px}
.learning-editor-bar{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:11px 13px;border:1px solid var(--line);border-radius:12px;background:rgba(255,255,255,.02);flex-wrap:wrap}
.learning-editor-bar .hint{font-size:9.5px;color:var(--muted)}
.bar-actions{display:flex;gap:7px}
.bar-actions .btn.active{border-color:rgba(200,241,105,.5);background:rgba(200,241,105,.12);color:#d8f5a4}
.spin{animation:learning-spin 1s linear infinite}
@keyframes learning-spin{to{transform:rotate(360deg)}}
@media(max-width:640px){.learning-admin-grid{grid-template-columns:1fr}.learning-editor-bar{flex-direction:column;align-items:stretch}}
</style>
