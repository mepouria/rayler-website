<script setup lang="ts">
/**
 * Custom file input — the native "choose file" button is never visible.
 * Shows a dropzone / trigger chip, the chosen file name, and a preview for images.
 */
import { computed, ref } from 'vue'
import { UploadCloud, FileText, X } from 'lucide-vue-next'
import { t } from '../../i18n'

const props = withDefaults(defineProps<{
  accept?: string
  placeholder?: string
  disabled?: boolean
  modelValue?: File | null
  compact?: boolean
}>(), { placeholder: '', disabled: false, modelValue: null, compact: false })

const emit = defineEmits<{ (e: 'update:modelValue', value: File | null): void }>()

const inputEl = ref<HTMLInputElement | null>(null)
const dragging = ref(false)
const previewUrl = ref<string | null>(null)

const file = computed(() => props.modelValue)

const isImage = computed(() => !!file.value && /^image\/(png|jpe?g|webp|gif)$/i.test(file.value.type))

function acceptFile(candidate: File | null | undefined) {
  if (!candidate) return
  if (previewUrl.value) { URL.revokeObjectURL(previewUrl.value); previewUrl.value = null }
  if (/^image\//i.test(candidate.type)) previewUrl.value = URL.createObjectURL(candidate)
  emit('update:modelValue', candidate)
}

function onPick(event: Event) {
  const target = event.target as HTMLInputElement
  acceptFile(target.files?.[0])
}

function onDrop(event: DragEvent) {
  dragging.value = false
  acceptFile(event.dataTransfer?.files?.[0])
}

function clearFile() {
  if (previewUrl.value) { URL.revokeObjectURL(previewUrl.value); previewUrl.value = null }
  if (inputEl.value) inputEl.value.value = ''
  emit('update:modelValue', null)
}

function browse() { inputEl.value?.click() }
</script>

<template>
  <div class="app-file" :class="{ dragging, compact, disabled }"
       @dragover.prevent="dragging = true" @dragleave="dragging = false" @drop.prevent="onDrop">
    <input ref="inputEl" type="file" class="app-file-input" :accept="accept" :disabled="disabled" @change="onPick">
    <template v-if="file">
      <div class="app-file-selected">
        <img v-if="previewUrl" :src="previewUrl" class="app-file-preview" alt="">
        <span v-else class="app-file-icon"><FileText :size="18" /></span>
        <span class="app-file-meta">
          <b>{{ file.name }}</b>
          <small>{{ (file.size / 1024).toFixed(0) }} KB</small>
        </span>
        <button type="button" class="app-file-remove" :title="t('حذف فایل')" @click="clearFile"><X :size="13" /></button>
        <button type="button" class="btn btn-outline btn-xs app-file-replace" @click="browse">{{ t('تغییر') }}</button>
      </div>
    </template>
    <template v-else>
      <button v-if="compact" type="button" class="app-file-trigger-compact" :disabled="disabled" @click="browse">
        <UploadCloud :size="14" /><span>{{ placeholder || t('انتخاب فایل') }}</span>
      </button>
      <button v-else type="button" class="app-file-dropzone" :disabled="disabled" @click="browse">
        <UploadCloud :size="20" />
        <b>{{ placeholder || t('فایل را بکشید یا کلیک کنید') }}</b>
        <small>{{ t('PNG ، JPG و فایل‌های مجاز تا ۸ مگابایت') }}</small>
      </button>
    </template>
  </div>
</template>
