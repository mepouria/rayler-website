<script setup lang="ts">
/**
 * Attachment bubble — renders images inline with a lightbox trigger, videos
 * with the professional RaylerVideoPlayer (plus a big-view lightbox button),
 * and other files as name + size with a download button.
 */
import { computed } from 'vue'
import { Download, FileText, Maximize2 } from 'lucide-vue-next'
import RaylerVideoPlayer from '../media/RaylerVideoPlayer.vue'

const props = withDefaults(defineProps<{
  message: any
  /** Admin chat context: download goes through the ownership-checked endpoint. */
  admin?: boolean
}>(), { admin: false })

const emit = defineEmits<{ (e: 'preview', payload: { url: string; kind: string }): void }>()

const ext = computed(() => {
  const source = String(props.message?.attachmentName || props.message?.attachmentUrl || '')
  return source.includes('.') ? source.slice(source.lastIndexOf('.') + 1).toLowerCase() : ''
})

const kind = computed(() => {
  const mime = String(props.message?.attachmentType || '')
  if (mime.startsWith('image/')) return 'image'
  if (mime.startsWith('video/')) return 'video'
  if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'svg'].includes(ext.value)) return 'image'
  if (['mp4', 'webm', 'mov', 'm4v'].includes(ext.value)) return 'video'
  return 'file'
})

const downloadUrl = computed(() =>
  props.admin && props.message?.id ? `/v1/admin/support/chat/attachments/${props.message.id}` : String(props.message?.attachmentUrl || ''))

const sizeLabel = computed(() => {
  const bytes = Number(props.message?.attachmentSize || 0)
  if (!bytes || bytes < 1) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
})

const name = computed(() => String(props.message?.attachmentName || ''))

function openPreview() {
  if (kind.value === 'file') return
  emit('preview', { url: String(props.message?.attachmentUrl || ''), kind: kind.value })
}
</script>

<template>
  <div class="attach" :class="`attach-${kind}`">
    <img
      v-if="kind === 'image'"
      class="attach-image"
      :src="message.attachmentUrl"
      :alt="name"
      loading="lazy"
      @click="openPreview">
    <div v-else-if="kind === 'video'" class="attach-video">
      <RaylerVideoPlayer :src="message.attachmentUrl" />
    </div>
    <div v-else class="attach-file">
      <span class="attach-file-icon"><FileText :size="16" /></span>
      <span class="attach-file-text">
        <b>{{ name || $t('فایل پیوست') }}</b>
        <small v-if="sizeLabel">{{ sizeLabel }}</small>
      </span>
    </div>
    <div class="attach-actions">
      <a class="attach-download" :href="downloadUrl" :download="name || ''" target="_blank" rel="noreferrer">
        <Download :size="12" /><span>{{ $t('دانلود') }}</span>
      </a>
      <button v-if="kind !== 'file'" type="button" class="attach-expand" :title="$t('نمایش بزرگ')" @click="openPreview">
        <Maximize2 :size="12" />
      </button>
      <span v-if="kind !== 'file' && sizeLabel" class="attach-size">{{ sizeLabel }}</span>
    </div>
  </div>
</template>

<style scoped>
.attach { display: flex; flex-direction: column; gap: 6px; max-width: 240px }
.attach-image { width: 100%; max-height: 180px; object-fit: cover; border-radius: 12px; border: 1px solid var(--line-strong); cursor: zoom-in; transition: filter .15s }
.attach-image:hover { filter: brightness(1.08) }
.attach-video { width: 100%; aspect-ratio: 16 / 9; max-height: 300px; border-radius: 12px; border: 1px solid var(--line-strong); overflow: hidden; background: #05080c }
.attach-video :deep(.rayler-player) { width: 100%; height: 100%; aspect-ratio: 16 / 9; border: 0; border-radius: inherit; box-shadow: none }
.attach-file { display: flex; align-items: center; gap: 9px; padding: 9px 12px; border: 1px solid var(--line-strong); border-radius: 12px; background: rgba(255, 255, 255, .03) }
.attach-file-icon { display: grid; place-items: center; width: 30px; height: 30px; flex: none; border-radius: 9px; background: rgba(200, 241, 105, .14); color: #c8f169 }
.attach-file-text { display: flex; flex-direction: column; min-width: 0; line-height: 1.5 }
.attach-file-text b { color: #e6eaf2; font-size: 10.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis }
.attach-file-text small { color: #8b98a9; font-size: 9px }
.attach-actions { display: flex; align-items: center; gap: 8px }
.attach-download { display: inline-flex; align-items: center; gap: 5px; padding: 4px 10px; border: 1px solid var(--line-strong); border-radius: 9px; background: rgba(163, 230, 53, .1); color: #bef264; font-size: 9.5px; font-weight: 800; text-decoration: none; transition: background .15s }
.attach-download:hover { background: rgba(163, 230, 53, .2) }
.attach-expand { display: grid; place-items: center; width: 26px; height: 26px; padding: 0; border: 1px solid var(--line-strong); border-radius: 9px; background: rgba(255, 255, 255, .04); color: #8ed6e7; cursor: pointer; transition: background .15s, color .15s }
.attach-expand:hover { background: rgba(142, 214, 231, .14); color: #bfe9f5 }
.attach-size { color: #7c8899; font-size: 9px }
</style>
