<template>
  <div class="rte" :class="{ 'rte-disabled': disabled, 'rte-fullscreen': fullscreen }" ref="rteRoot">
    <div class="rte-toolbar" role="toolbar">
      <button type="button" class="rte-btn" :title="$t('ضخیم')" :disabled="disabled" @click="wrap('**', '**')"><Bold :size="14" /></button>
      <button type="button" class="rte-btn" :title="$t('ایتالیک')" :disabled="disabled" @click="wrap('*', '*')"><Italic :size="14" /></button>
      <button type="button" class="rte-btn" :title="$t('زیرخط')" :disabled="disabled" @click="wrap('__', '__')"><Underline :size="14" /></button>
      <span class="rte-sep" />
      <button type="button" class="rte-btn" :title="$t('کد درون‌خطی')" :disabled="disabled" @click="wrap('`', '`')"><Code :size="14" /></button>
      <button type="button" class="rte-btn" :title="$t('بلوک کد')" :disabled="disabled" @click="insertBlock('```\n\n```', 4)"><SquareCode :size="14" /></button>
      <button type="button" class="rte-btn" :title="$t('نقل قول')" :disabled="disabled" @click="toggleLinePrefix('> ')"><TextQuote :size="14" /></button>
      <span class="rte-sep" />
      <button type="button" class="rte-btn" :title="$t('لیست نقطه‌ای')" :disabled="disabled" @click="toggleLinePrefix('- ')"><List :size="14" /></button>
      <button type="button" class="rte-btn" :title="$t('لیست شماره‌دار')" :disabled="disabled" @click="toggleLinePrefix('1. ')"><ListOrdered :size="14" /></button>
      <span class="rte-sep" />
      <button type="button" class="rte-btn" :title="$t('درج پیوند')" :disabled="disabled" @click="insertLink"><Link2 :size="14" /></button>
      <button type="button" class="rte-btn" :title="$t('بارگذاری تصویر')" :disabled="disabled || uploading" @click="pickMedia('image')">
        <LoaderCircle v-if="uploading" :size="14" class="rte-spin" />
        <ImagePlus v-else :size="14" />
      </button>
      <button type="button" class="rte-btn" :title="$t('بارگذاری ویدیو')" :disabled="disabled || uploading" @click="pickMedia('video')">
        <Film v-if="!uploading" :size="14" />
        <LoaderCircle v-else :size="14" class="rte-spin" />
      </button>
      <button type="button" class="rte-btn" :title="$t('درج تصویر از طریق URL')" :disabled="disabled" @click="insertImageByUrl"><Image :size="14" /></button>
      <button type="button" class="rte-btn rte-preview-toggle" :class="{ active: preview }" :title="$t('پیش‌نمایش')" :disabled="disabled" @click="preview = !preview">
        <EyeOff v-if="preview" :size="14" />
        <Eye v-else :size="14" />
      </button>
      <button type="button" class="rte-btn" :class="{ active: fullscreen }" :title="fullscreen ? $t('خروج از تمام‌صفحه') : $t('تمام‌صفحه')" :disabled="disabled" @click="toggleFullscreen">
        <Minimize2 v-if="fullscreen" :size="14" />
        <Maximize2 v-else :size="14" />
      </button>
      <span class="rte-count" :class="{ over: value.length > maxLength }">{{ value.length }}/{{ maxLength }} · {{ wordCount }} {{ $t('کلمه') }}</span>
    </div>

    <textarea
      v-if="!preview"
      ref="area"
      :value="value"
      class="rte-area"
      :rows="rows"
      :disabled="disabled"
      :placeholder="placeholder"
      :maxlength="maxLength"
      @input="onInput"
      @drop.prevent="onDrop"
      @paste="onPaste" />

    <div v-else ref="previewElement" class="rte-preview md-render" v-html="rendered" />

    <div v-if="preview && !rendered" class="rte-preview-empty">{{ $t('چیزی برای پیش‌نمایش نیست.') }}</div>

    <input ref="file" type="file" :accept="mediaAccept" class="rte-file" @change="onFileChosen">
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { Bold, Code, Eye, EyeOff, Film, Image, ImagePlus, Italic, Link2, List, ListOrdered, LoaderCircle, Maximize2, Minimize2, SquareCode, TextQuote, Underline } from 'lucide-vue-next'
import { api, apiBase, notify } from '../../api/client'
import { enhancePageVideos, type PageVideosHandle } from '../media/pageVideos'
import { t } from '../../i18n'
import { renderMarkdown } from './markdown'

const props = withDefaults(defineProps<{
  modelValue?: string
  placeholder?: string
  rows?: number
  disabled?: boolean
  maxLength?: number
}>(), {
  modelValue: '',
  placeholder: '',
  rows: 6,
  disabled: false,
  maxLength: 12000
})

const emit = defineEmits<{ (e: 'update:modelValue', v: string): void }>()

const value = computed(() => props.modelValue ?? '')
const preview = ref(false)
const fullscreen = ref(false)
const rteRoot = ref<HTMLElement | null>(null)
const wordCount = computed(() => value.value.trim() ? value.value.trim().split(/\s+/).length : 0)

function toggleFullscreen() {
  fullscreen.value = !fullscreen.value
  // Keep the caret where the user left it after the layout change.
  nextTick(() => area.value?.focus())
}

function insertImageByUrl() {
  const url = window.prompt(t('آدرس تصویر (https:// یا /media/...)'))
  if (!url || !url.trim()) return
  const safe = url.trim()
  if (!/^(https?:\/\/|\/media\/)/i.test(safe)) { notify(t('آدرس وب‌سایت معتبر نیست؛ از نشانی کامل HTTP یا HTTPS استفاده کنید.'), 'error'); return }
  const snippet = `![${t('تصویر')}](${safe})`
  insertBlock(snippet, snippet.length)
}
const uploading = ref(false)
const area = ref<HTMLTextAreaElement | null>(null)
const file = ref<HTMLInputElement | null>(null)
const mediaKind = ref<'image' | 'video'>('image')
const mediaAccept = computed(() => mediaKind.value === 'video' ? 'video/mp4,video/webm' : 'image/png,image/jpeg')
const rendered = computed(() => renderMarkdown(value.value))
const previewElement = ref<HTMLElement | null>(null)
let previewVideoHandle: PageVideosHandle | null = null

async function upgradePreviewVideos() {
  await nextTick()
  previewVideoHandle?.destroy()
  previewVideoHandle = preview.value ? enhancePageVideos(previewElement.value, apiBase) : null
}
watch([preview, rendered], () => { void upgradePreviewVideos() })
onBeforeUnmount(() => { previewVideoHandle?.destroy(); previewVideoHandle = null })

function setValue(next: string) {
  emit('update:modelValue', next)
}

function onInput(event: Event) {
  setValue((event.target as HTMLTextAreaElement).value)
}

function focus() {
  area.value?.focus()
}

/** Wraps the current selection (or inserts markers at the cursor). */
function wrap(before: string, after: string) {
  const el = area.value
  if (!el) return
  const start = el.selectionStart ?? value.value.length
  const end = el.selectionEnd ?? start
  const selected = value.value.slice(start, end)
  const inner = selected || t('متن')
  const next = value.value.slice(0, start) + before + inner + after + value.value.slice(end)
  setValue(next)
  nextTick(() => {
    el.focus()
    if (selected) el.setSelectionRange(start + before.length, start + before.length + inner.length)
    else el.setSelectionRange(start + before.length + inner.length + after.length, start + before.length + inner.length + after.length)
  })
}

/** Inserts a multi-line block and puts the cursor on the blank middle line. */
function insertBlock(template: string, cursorOffset: number) {
  const el = area.value
  if (!el) return
  const pos = el.selectionStart ?? value.value.length
  const next = value.value.slice(0, pos) + template + value.value.slice(pos)
  setValue(next)
  nextTick(() => { el.focus(); el.setSelectionRange(pos + cursorOffset, pos + cursorOffset) })
}

/** Adds or removes a prefix on every selected line. */
function toggleLinePrefix(prefix: string) {
  const el = area.value
  if (!el) return
  const start = el.selectionStart ?? 0
  const end = el.selectionEnd ?? start
  const lineStart = value.value.lastIndexOf('\n', start - 1) + 1
  const lineEndRaw = value.value.indexOf('\n', end)
  const lineEnd = lineEndRaw === -1 ? value.value.length : lineEndRaw
  const chunk = value.value.slice(lineStart, lineEnd)
  const lines = chunk.split('\n')
  const allHave = lines.every((line) => line.trim().startsWith(prefix) || !line.trim())
  const updated = lines
    .map((line) => (allHave ? line.replace(new RegExp(`^(\\s*)${escapeRegExp(prefix)}`), '$1') : (/^\s*$/.test(line) ? line : prefix + line)))
    .join('\n')
  setValue(value.value.slice(0, lineStart) + updated + value.value.slice(lineEnd))
  nextTick(() => { el.focus(); el.setSelectionRange(lineStart, lineStart + updated.length) })
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function insertAtCursor(snippet: string) {
  const el = area.value
  if (!el) { setValue(value.value + snippet); return }
  const start = el.selectionStart ?? value.value.length
  const end = el.selectionEnd ?? start
  const next = value.value.slice(0, start) + snippet + value.value.slice(end)
  setValue(next)
  nextTick(() => { el.focus(); el.setSelectionRange(start + snippet.length, start + snippet.length) })
}

function insertLink() {
  const url = window.prompt(t('نشانی پیوند را وارد کنید'), 'https://')
  if (!url || !/^https?:\/\//i.test(url.trim())) {
    if (url) notify(t('نشانی پیوند باید با http یا https شروع شود.'), 'error')
    return
  }
  const el = area.value
  const start = el?.selectionStart ?? value.value.length
  const end = el?.selectionEnd ?? start
  const label = value.value.slice(start, end) || t('عنوان پیوند')
  insertAtCursor(`[${label}](${url.trim()})`)
}

function pickMedia(kind: 'image' | 'video') {
  mediaKind.value = kind
  if (file.value) {
    file.value.value = ''
    file.value.click()
  }
}

async function onFileChosen(event: Event) {
  const input = event.target as HTMLInputElement
  const picked = input.files?.[0]
  input.value = ''
  if (picked) await uploadMedia(picked)
}

function extractMedia(files: FileList | null | undefined): File | null {
  if (!files) return null
  for (const candidate of Array.from(files)) {
    if (candidate.type.startsWith('image/') || candidate.type === 'video/mp4' || candidate.type === 'video/webm') return candidate
  }
  return null
}

function onDrop(event: DragEvent) {
  if (props.disabled || uploading.value) return
  const media = extractMedia(event.dataTransfer?.files)
  if (media) void uploadMedia(media)
}

function onPaste(event: ClipboardEvent) {
  if (props.disabled || uploading.value) return
  const media = extractMedia(event.clipboardData?.files)
  if (media) {
    event.preventDefault()
    void uploadMedia(media)
  }
}

async function uploadMedia(media: File) {
  const isVideo = media.type === 'video/mp4' || media.type === 'video/webm'
  const limit = isVideo ? 100 * 1024 * 1024 : 5 * 1024 * 1024
  if (media.size > limit) {
    notify(isVideo ? t('حجم ویدیو باید کمتر از ۱۰۰ مگابایت باشد.') : t('حجم تصویر باید کمتر از ۵ مگابایت باشد.'), 'error')
    return
  }
  uploading.value = true
  try {
    const form = new FormData()
    form.append('file', media)
    const data = await api.upload<{ url: string }>('/v1/community/media', form)
    if (data?.url) {
      const snippet = isVideo ? `\n[video](${data.url})\n` : `\n![image](${data.url})\n`
      insertAtCursor(snippet)
    } else notify(t('بارگذاری رسانه انجام نشد. دوباره تلاش کنید.'), 'error')
  } catch (e: any) {
    notify(e?.message || t('بارگذاری رسانه انجام نشد. دوباره تلاش کنید.'), 'error')
  } finally {
    uploading.value = false
  }
}

defineExpose({ focus })
</script>

<style scoped>
.rte-fullscreen{position:fixed;inset:0;z-index:var(--z-lightbox,350);display:flex;flex-direction:column;background:#0a0f16;padding:14px;border-radius:0}
.rte-fullscreen .rte-area{flex:1;resize:none}
.rte-fullscreen .rte-preview{flex:1;overflow-y:auto}
.rte { display: flex; flex-direction: column; border: 1px solid var(--line-strong); border-radius: 14px; background: rgba(10, 14, 21, .55); overflow: hidden; transition: border-color .18s }
.rte:focus-within { border-color: rgba(200, 241, 105, .55) }
.rte-disabled { opacity: .6 }
.rte-toolbar { display: flex; align-items: center; gap: 3px; flex-wrap: wrap; padding: 7px 9px; border-bottom: 1px solid var(--line); background: rgba(255, 255, 255, .025) }
.rte-btn { display: grid; place-items: center; width: 30px; height: 30px; border: 0; border-radius: 8px; background: none; color: #9aa7b8; cursor: pointer; transition: background .15s, color .15s }
.rte-btn:hover:not(:disabled) { background: rgba(200, 241, 105, .14); color: #efffc9 }
.rte-btn.active { background: rgba(200, 241, 105, .2); color: #e5f7b5 }
.rte-btn:disabled { cursor: not-allowed; opacity: .45 }
.rte-sep { width: 1px; height: 18px; margin: 0 4px; background: var(--line-strong) }
.rte-count { margin-inline-start: auto; padding-inline-start: 8px; color: #697789; font-size: 9px; font-weight: 700; direction: ltr }
.rte-count.over { color: #f4b3bb }
.rte-area { border: 0; border-radius: 0; background: transparent; color: #e6eaf2; font: inherit; font-size: 12px; line-height: 2; padding: 12px 14px; resize: vertical; min-height: 120px; outline: none; width: 100% }
.rte-preview { padding: 12px 14px; min-height: 120px; max-height: 380px; overflow: auto }
.rte-preview-empty { padding: 14px; color: #697789; font-size: 10px }
.rte-file { display: none }
.rte-spin { animation: rte-rotate 1s linear infinite }
@keyframes rte-rotate { to { transform: rotate(360deg) } }
</style>
