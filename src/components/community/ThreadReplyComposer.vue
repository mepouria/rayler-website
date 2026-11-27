<template>
  <div class="trc" :class="{ 'trc-disabled': disabled }">
    <slot name="target" />
    <RichTextEditor
      ref="editor"
      :model-value="modelValue"
      :rows="rows"
      :max-length="maxLength"
      :disabled="disabled || submitting"
      :placeholder="placeholder"
      @update:model-value="onInput" />
    <div class="trc-actions">
      <small v-if="note" class="trc-note">{{ note }}</small>
      <div class="trc-actions-end">
        <button
          type="button"
          class="btn btn-quiet btn-sm trc-video-btn"
          :disabled="disabled || submitting"
          :title="$t('درج پیوند ویدیو')"
          @click="insertVideoLink">
          <Clapperboard :size="14" /> <span class="trc-video-label">{{ $t('ویدیو') }}</span>
        </button>
        <button
          type="button"
          class="btn btn-primary btn-sm trc-submit"
          :disabled="disabled || submitting || !filled"
          @click="emit('submit')">
          <InlineLoader v-if="submitting" :px="13" />
          {{ submitting ? submittingLabel : submitLabel }} <Send v-if="!submitting" :size="14" />
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
/**
 * ThreadReplyComposer - the single reply/comment composer used on community
 * threads (and reusable on Intel comments). Wraps the shared RichTextEditor so
 * every user (not only publishers) writes with the same rich editor:
 * - inline image upload + drag/drop + paste (handled inside RichTextEditor
 *   through POST /v1/community/media)
 * - video link insertion (rendered as a markdown link)
 * - character/word hint (rendered by the editor toolbar)
 * - submit button with inline loader
 */
import { computed, ref } from 'vue'
import { Clapperboard, Send } from 'lucide-vue-next'
import { notify } from '../../api/client'
import { t } from '../../i18n'
import InlineLoader from '../ui/InlineLoader.vue'
import RichTextEditor from './RichTextEditor.vue'

const props = withDefaults(defineProps<{
  modelValue?: string
  placeholder?: string
  rows?: number
  maxLength?: number
  disabled?: boolean
  submitting?: boolean
  submitLabel?: string
  submittingLabel?: string
  /** Calm moderation hint shown under the editor. */
  note?: string
}>(), {
  modelValue: '',
  placeholder: '',
  rows: 5,
  maxLength: 4000,
  disabled: false,
  submitting: false,
  submitLabel: '',
  submittingLabel: '',
  note: ''
})

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
  (e: 'submit'): void
}>()

const editor = ref<InstanceType<typeof RichTextEditor> | null>(null)
const filled = computed(() => String(props.modelValue || '').trim().length >= 2)

function onInput(value: string) {
  emit('update:modelValue', value)
}

function focus() {
  editor.value?.focus()
}

function clear() {
  emit('update:modelValue', '')
}

/** Inserts a video URL as a markdown link (the safe renderer whitelists http/s). */
function insertVideoLink() {
  const url = window.prompt(t('نشانی ویدیو را وارد کنید (https://)'), 'https://')
  if (!url || !url.trim()) return
  const safe = url.trim()
  if (!/^https?:\/\/\S+$/i.test(safe)) {
    notify(t('نشانی پیوند باید با http یا https شروع شود.'), 'error')
    return
  }
  const base = String(props.modelValue || '')
  const snippet = `[${t('ویدیو')}](${safe})`
  emit('update:modelValue', base ? `${base}\n${snippet}` : snippet)
  editor.value?.focus()
}

defineExpose({ focus, clear })
</script>

<style scoped>
.trc { display: flex; flex-direction: column; gap: 10px }
.trc-disabled { opacity: .75 }
.trc-actions { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap }
.trc-note { flex: 1; min-width: 180px; color: #697789; font-size: 9px; line-height: 1.9 }
.trc-actions-end { display: inline-flex; align-items: center; gap: 7px }
.trc-video-btn { color: #8ed6e7 }
.trc-video-btn:hover:not(:disabled) { color: #bfe9f5 }
.trc-video-label { font-size: 10px; font-weight: 800 }
.trc-submit { min-width: 108px; justify-content: center }
@media (max-width: 480px) {
  .trc-actions { flex-direction: column; align-items: stretch }
  .trc-actions-end { width: 100%; justify-content: space-between }
  .trc-video-label { display: none }
  .trc-submit { flex: 1 }
}
</style>
