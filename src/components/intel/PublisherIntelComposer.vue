<template>
  <!--
    Publisher Intel composer: content creators (the "ناشر" role) submit posts
    that go to the admin approval queue. Reuses the IntelPageBuilder with the
    media library in publisher mode.
  -->
  <AppModal :open="open" :title="isEditing ? t('ویرایش پیش‌نویس') : t('انتشار مطلب در Intel')" :subtitle="t('پس از ثبت، مطلب برای بررسی و تایید مدیریت ارسال می‌شود.')" icon="newspaper" :width="1080" @close="$emit('close')">
    <div class="pic-body">
      <div class="pic-meta">
        <div class="form-field">
          <label class="field-label">{{ t('عنوان مطلب') }}</label>
          <input v-model="draft.title" class="form-control" type="text" maxlength="180" :placeholder="t('مثلا: راهنمای کامل تنظیمات ایمن')">
        </div>
        <div class="form-grid-two">
          <div class="form-field">
            <label class="field-label">{{ t('خلاصه (Excerpt)') }}</label>
            <textarea v-model="draft.excerpt" class="form-control" rows="2" maxlength="500" :placeholder="t('یک پاراگراف کوتاه برای کارت مطلب')" />
          </div>
          <div class="form-field">
            <label class="field-label">{{ t('کاور مطلب') }}</label>
            <AppFileInput v-model="coverFile" accept="image/png,image/jpeg" :placeholder="t('PNG یا JPG (از کتابخانه مدیا هم می‌توانی استفاده کنی)')" compact @update:model-value="uploadCover" />
            <p v-if="draft.cover_image_url" class="form-hint">{{ t('کاور انتخاب شد') }} ✓</p>
          </div>
        </div>
      </div>

      <div class="pic-editor">
        <label class="field-label">{{ t('محتوای مطلب') }}</label>
        <IntelPageBuilder ref="builder" publisher-mode />
      </div>
    </div>
    <template #footer>
      <button type="button" class="btn btn-quiet" @click="$emit('close')">{{ t('بستن') }}</button>
      <button type="button" class="btn btn-outline" :disabled="saving" @click="save('draft')">
        <InlineLoader v-if="savingDraft" :px="13" />{{ t('ذخیره پیش‌نویس') }}
      </button>
      <button type="button" class="btn btn-primary" :disabled="saving" @click="save('pending_review')">
        <InlineLoader v-if="savingReview" :px="13" />{{ t('ارسال برای تایید') }}
      </button>
    </template>
  </AppModal>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import AppModal from '../ui/AppModal.vue'
import AppFileInput from '../ui/AppFileInput.vue'
import InlineLoader from '../ui/InlineLoader.vue'
import IntelPageBuilder from './IntelPageBuilder.vue'
import { api, endpoints, apiBase, notify } from '../../api/client'
import { t } from '../../i18n'

const props = defineProps<{ open: boolean; editPost?: any | null }>()
const emit = defineEmits<{ (e: 'close'): void; (e: 'saved'): void }>()

const draft = ref<any>({
  title: '',
  excerpt: '',
  cover_image_url: '',
})
const coverFile = ref<File | null>(null)
const builder = ref<any>(null)
const savingDraft = ref(false)
const savingReview = ref(false)
const saving = ref(false)
const isEditing = ref(false)

watch(() => props.open, async (open) => {
  if (!open) return
  if (props.editPost) {
    isEditing.value = true
    draft.value = {
      title: props.editPost.title || '',
      excerpt: props.editPost.excerpt || '',
      cover_image_url: props.editPost.cover_image_url || '',
    }
  } else {
    isEditing.value = false
    draft.value = { title: '', excerpt: '', cover_image_url: '' }
  }
  coverFile.value = null
})

async function uploadCover(file: File | null) {
  if (!file) return
  const form = new FormData()
  form.append('file', file)
  try {
    const asset = await api.upload<any>(`${endpoints.publisherMedia}?mode=media&access=public&title=cover`, form)
    draft.value.cover_image_url = asset?.url || ''
    notify(t('کاور آپلود شد (پس از تایید نمایش داده می‌شود)'), 'success')
  } catch (error: any) {
    notify(error?.message || t('آپلود کاور ناموفق بود'), 'error')
  }
}

async function save(status: 'draft' | 'pending_review') {
  const title = String(draft.value.title || '').trim()
  if (title.length < 3) {
    notify(t('عنوان مطلب را وارد کن'), 'error')
    return
  }
  // getContent() returns the blocks payload as a JSON string (tiptap format).
  const contentJson = builder.value?.getContent?.() || null
  let blocksJson: string | null = null
  let htmlBody = String(draft.value.excerpt || title)
  if (contentJson) {
    blocksJson = contentJson
    try {
      const parsed = JSON.parse(contentJson)
      htmlBody = parsed?.html || htmlBody
    } catch { /* keep fallback */ }
  }
  const body = {
    title,
    excerpt: String(draft.value.excerpt || '').trim(),
    cover_image_url: draft.value.cover_image_url || null,
    status,
    comments_enabled: true,
    comments_require_approval: true,
    body: htmlBody,
    blocks_json: blocksJson,
  }
  if (status === 'draft') savingDraft.value = true
  else savingReview.value = true
  saving.value = true
  try {
    if (isEditing.value && props.editPost?.database_id) {
      await api.put(endpoints.publisherIntelUpdate(props.editPost.database_id), body)
    } else if (isEditing.value && props.editPost?.id) {
      await api.put(endpoints.publisherIntelUpdate(props.editPost.id), body)
    } else {
      await api.post(endpoints.publisherIntel, body)
    }
    notify(status === 'draft' ? t('پیش‌نویس ذخیره شد') : t('مطلب ارسال شد و پس از تایید مدیریت منتشر می‌شود'), 'success')
    emit('saved')
    emit('close')
  } catch (error: any) {
    notify(error?.message || t('خطا در ذخیره مطلب'), 'error')
  } finally {
    savingDraft.value = false
    savingReview.value = false
    saving.value = false
  }
}

void apiBase
</script>

<style scoped>
.pic-body{display:grid;gap:16px}
.pic-meta{display:grid;gap:12px}
.pic-editor{display:grid;gap:8px}
</style>
