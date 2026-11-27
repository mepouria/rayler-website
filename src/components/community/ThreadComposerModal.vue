<template>
  <AppModal :open="open" :title="t('گفتگوی جدید')" :subtitle="t('موضوع، متن و بازی‌های مرتبط را بنویس؛ پس از تایید منتشر می‌شود.')" :width="680" @close="$emit('close')">
    <form id="new-thread-form" class="thread-composer" @submit.prevent="submit">
      <div class="form-grid">
        <div class="form-field">
          <label>{{ t('دسته‌بندی') }} <span class="required">*</span></label>
          <AppSelect v-model="categoryId" :options="categoryOptions" :searchable="false" :placeholder="t('انتخاب دسته‌بندی')"/>
        </div>
        <div class="form-field">
          <label>{{ t('عنوان') }} <span class="required">*</span></label>
          <input v-model.trim="title" class="form-control" maxlength="160" :placeholder="t('عنوان گفتگو (حداقل ۸ کاراکتر)')"/>
          <span class="form-hint">{{ title.length }}/۱۶۰</span>
        </div>
      </div>

      <div class="form-field">
        <label>{{ t('متن گفتگو') }} <span class="required">*</span></label>
        <RichTextEditor ref="editorRef" v-model="body" :max-length="12000" :placeholder="t('حداقل ۲۰ کاراکتر بنویس...')"/>
      </div>

      <div class="form-field">
        <label>{{ t('اتصال به بازی‌ها') }} <small class="hint-inline">{{ t('محدود به ۵ بازی') }}</small></label>
        <div class="composer-games">
          <button v-for="game in games" :key="game.slug" type="button" class="game-pick" :class="{selected: selectedGames.has(game.slug)}" @click="toggleGame(game.slug)">
            <img v-if="game.icon_url || game.iconUrl" :src="abs(game.icon_url || game.iconUrl)" alt=""/>{{ gameName(game) }}
          </button>
          <small v-if="!games.length" class="form-hint">{{ t('هنوز بازی‌ای ثبت نشده است.') }}</small>
        </div>
      </div>

      <div v-if="productOptions.length" class="form-field">
        <label>{{ t('گفتگو درباره‌ی محصول') }} <small class="hint-inline">{{ t('برای شروع گفتگو درباره‌ی یک محصول باید آن را خریده باشید.') }}</small></label>
        <AppSelect v-model="productCode" :options="productOptions" :placeholder="t('بدون محصول خاص')" clearable :searchable="true"/>
        <span class="form-hint">{{ t('هر کاربر فقط یک گفتگو برای هر محصول می‌تواند بسازد.') }}</span>
      </div>

      <div v-if="postingInfo && !postingInfo.can_post" class="composer-lock">
        <LockKeyhole :size="14"/>
        <span>{{ lockReason }}</span>
      </div>
    </form>
    <template #footer>
      <button type="button" class="btn btn-quiet" @click="$emit('close')">{{ t('انصراف') }}</button>
      <button type="submit" form="new-thread-form" class="btn btn-primary" :disabled="submitting || !valid">
        <Loader2 v-if="submitting" :size="14" class="spin"/>
        {{ submitting ? t('در حال انتشار...') : t('انتشار گفتگو') }}
      </button>
    </template>
  </AppModal>
</template>

<script setup lang="ts">
/**
 * Shared community thread composer - the exact same modal is used by normal
 * users on the site and by admins inside the admin panel.
 */
import { computed, ref, watch } from 'vue'
import { Loader2, LockKeyhole } from 'lucide-vue-next'
import { api, apiBase, notify } from '../../api/client'
import { locale, t } from '../../i18n'
import AppModal from '../ui/AppModal.vue'
import AppSelect from '../ui/AppSelect.vue'
import RichTextEditor from '../community/RichTextEditor.vue'

const props = defineProps<{
  open: boolean
  categories: any[]
  games: any[]
  /** admins may attach any product and bypass cooldowns */
  isAdmin?: boolean
}>()
const emit = defineEmits<{ (e: 'close'): void; (e: 'submitted', thread: any): void }>()

const categoryId = ref<string | number | null>(null)
const title = ref('')
const body = ref('')
const productCode = ref<string | number | null>(null)
const selectedGames = ref(new Set<string>())
const submitting = ref(false)
const postingInfo = ref<any>(null)
const editorRef = ref<any>(null)
const ownedProducts = ref<any[]>([])

const categoryOptions = computed(() => props.categories.map((c) => ({ value: c.id, label: locale.value === 'fa' ? (c.nameFa || c.name_fa) : (c.nameEn || c.name_en) })))

/** Normal users may only attach products they have bought; admins see all. */
const productOptions = computed(() => {
  return ownedProducts.value.map((p: any) => ({ value: p.code || p.id, label: p.display_name || p.displayName || p.code }))
})

const valid = computed(() => {
  if (!categoryId.value || title.value.trim().length < 8 || body.value.trim().length < 20) return false
  if (postingInfo.value && !postingInfo.value.can_post && !props.isAdmin) return false
  return true
})

const lockReason = computed(() => {
  const info = postingInfo.value
  if (!info) return ''
  if (info.bad_sport) return t('کاربر در وضعیت Bad Sport است.')
  if (info.reason === 'cooldown') return t('فاصله بین گفتگوهای جدید رعایت نشده')
  if (info.reason === 'revoked') return t('دسترسی شما به ایجاد گفتگو توسط مدیریت سلب شده است.')
  return t('برای ایجاد گفتگو باید محصولی خریده باشید یا به سطح لازم برسید.')
})

function abs(url?: string | null) { return url ? (/^https?:/i.test(url) ? url : `${apiBase}${url}`) : '' }
function gameName(game: any) { return locale.value === 'fa' ? (game.name_fa || game.nameFa || game.name_en || game.nameEn) : (game.name_en || game.nameEn || game.name_fa || game.nameFa) }

function toggleGame(slug: string) {
  const next = new Set(selectedGames.value)
  if (next.has(slug)) next.delete(slug)
  else if (next.size >= 5) { notify(t('محدود به ۵ بازی'), 'error'); return }
  else next.add(slug)
  selectedGames.value = next
}

watch(() => props.open, async (open) => {
  if (!open) return
  title.value = ''
  body.value = ''
  productCode.value = null
  selectedGames.value = new Set()
  categoryId.value = props.categories[0]?.id ?? null
  if (!props.isAdmin) {
    try { postingInfo.value = await api.get<any>('/v1/community/posting-info') } catch { postingInfo.value = null }
    try {
      const mine = await api.get<any>('/v1/products/mine')
      const rows = Array.isArray(mine) ? mine : (mine?.items || [])
      ownedProducts.value = rows.filter((row: any) => row.has_access)
    } catch { ownedProducts.value = [] }
  } else {
    postingInfo.value = null
    try {
      const all = await api.get<any>('/v1/products?page=0&size=50')
      ownedProducts.value = Array.isArray(all) ? all : (all?.items || [])
    } catch { ownedProducts.value = [] }
  }
})

async function submit() {
  if (!valid.value || submitting.value) return
  submitting.value = true
  try {
    const payload: Record<string, unknown> = {
      categoryId: categoryId.value,
      title: title.value.trim(),
      body: body.value.trim(),
      games: [...selectedGames.value]
    }
    if (productCode.value) payload.productCode = String(productCode.value)
    const thread = await api.post<any>('/v1/community/threads', payload)
    notify(thread?.pendingApproval ? t('گفتگو ثبت شد و پس از تایید مدیر منتشر می‌شود.') : t('گفتگو منتشر شد.'))
    emit('submitted', thread)
  } catch (error: any) {
    notify(error?.message || t('ایجاد گفتگو ناموفق بود.'), 'error')
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
.thread-composer{display:grid;gap:14px}
.composer-games{display:flex;flex-wrap:wrap;gap:7px}
.game-pick{display:inline-flex;align-items:center;gap:7px;padding:8px 12px;border:1px solid rgba(190,205,225,.16);border-radius:10px;background:rgba(255,255,255,.02);color:#9aa8b9;font-size:10.5px;font-weight:800;cursor:pointer;font-family:inherit;transition:border-color .15s,background .15s,color .15s}
.game-pick:hover{border-color:rgba(200,241,105,.4)}
.game-pick.selected{border-color:rgba(200,241,105,.55);background:rgba(200,241,105,.12);color:#d8f5a4}
.game-pick img{width:16px;height:16px;object-fit:contain}
.hint-inline{color:#7d8ea1;font-weight:600;margin-inline-start:6px}
.composer-lock{display:flex;align-items:center;gap:9px;padding:11px 13px;border:1px solid rgba(231,189,122,.35);border-radius:11px;background:rgba(231,189,122,.06);color:#e7bd7a;font-size:10.5px;line-height:1.9}
.spin{animation:tc-spin 1s linear infinite}
@keyframes tc-spin{to{transform:rotate(360deg)}}
</style>
