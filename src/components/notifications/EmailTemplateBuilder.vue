<template>
  <section class="email-template-builder">
    <header class="etb-toolbar">
      <div class="etb-label">
        <b>EMAIL DESIGNER</b>
        <small>{{ $t('ایمیل را بلوک به بلوک طراحی کنید؛ دکمه، تصویر و چیدمان واقعی داشته باشد.') }}</small>
      </div>
      <div class="segmented etb-mode-toggle">
        <button type="button" :class="{ active: mode === 'blocks' }" @click="switchMode('blocks')"><LayoutList :size="13"/> {{ $t('حالت بلوکی') }}</button>
        <button type="button" :class="{ active: mode === 'code' }" @click="switchMode('code')"><Code2 :size="13"/> {{ $t('ویرایش کد HTML') }}</button>
      </div>
    </header>

    <div class="etb-workspace">
      <!-- right side (RTL): block list / raw code editor -->
      <div class="etb-editor">
        <template v-if="mode === 'blocks'">
          <div class="etb-add-row">
            <span class="etb-add-label"><Plus :size="13"/> {{ $t('افزودن بلوک') }}</span>
            <div class="etb-add-buttons">
              <button v-for="kind in blockKinds" :key="kind.type" type="button" @click="addBlock(kind.type)">
                <component :is="blockIcon(kind.type)" :size="12"/> {{ kind.label }}
              </button>
            </div>
          </div>

          <div v-if="blocks.length" class="etb-blocks">
            <article v-for="(block, index) in blocks" :key="block.id" class="etb-block">
              <header class="etb-block-head" @click="toggleBlock(block)">
                <span class="etb-block-icon"><component :is="blockIcon(block.type)" :size="13"/></span>
                <span class="etb-block-name">{{ blockName(block.type) }}</span>
                <span v-if="blockTeaser(block)" class="etb-block-teaser">{{ blockTeaser(block) }}</span>
                <span class="etb-block-tools" @click.stop>
                  <button type="button" :aria-label="$t('انتقال به بالا')" :disabled="index === 0" @click="moveBlock(index, -1)"><ArrowUp :size="12"/></button>
                  <button type="button" :aria-label="$t('انتقال به پایین')" :disabled="index === blocks.length - 1" @click="moveBlock(index, 1)"><ArrowDown :size="12"/></button>
                  <button type="button" class="danger" :aria-label="$t('حذف بلوک')" @click="removeBlock(index)"><Trash2 :size="12"/></button>
                </span>
              </header>
              <div v-show="block.open" class="etb-block-body" @click.stop>
                <template v-if="block.type === 'heading'">
                  <div class="etb-field">
                    <label>{{ $t('متن عنوان') }}</label>
                    <input v-model="block.text" class="etb-input" :placeholder="$t('مثلاً: نسخه جدید Rayler منتشر شد')" @focus="rememberInput">
                  </div>
                </template>
                <template v-else-if="block.type === 'text'">
                  <div class="etb-field">
                    <label>{{ $t('متن') }}</label>
                    <textarea v-model="block.text" class="etb-input etb-textarea" rows="4" :placeholder="$t('متن اصلی ایمیل...')" @focus="rememberInput"></textarea>
                    <small class="etb-hint">{{ $t('متغیرهایی مثل ##username بدون تغییر برای هر گیرنده جایگزین می‌شوند.') }}</small>
                  </div>
                </template>
                <template v-else-if="block.type === 'button'">
                  <div class="etb-field">
                    <label>{{ $t('متن دکمه') }}</label>
                    <input v-model="block.label" class="etb-input" :placeholder="$t('مثلاً: مشاهده جزئیات')" @focus="rememberInput">
                  </div>
                  <div class="etb-field">
                    <label>{{ $t('لینک دکمه') }}</label>
                    <input v-model="block.url" class="etb-input etb-ltr" dir="ltr" placeholder="https://..." @focus="rememberInput">
                  </div>
                  <div class="etb-field">
                    <label>{{ $t('رنگ دکمه') }}</label>
                    <div class="segmented etb-color-select">
                      <button type="button" :class="{ active: block.color === 'lime' }" @click="block.color = 'lime'"><i class="sw sw-lime"/>{{ $t('لایم') }}</button>
                      <button type="button" :class="{ active: block.color === 'dark' }" @click="block.color = 'dark'"><i class="sw sw-dark"/>{{ $t('سرمه‌ای') }}</button>
                      <button type="button" :class="{ active: block.color === 'cyan' }" @click="block.color = 'cyan'"><i class="sw sw-cyan"/>{{ $t('فیروزه‌ای') }}</button>
                    </div>
                  </div>
                </template>
                <template v-else-if="block.type === 'image'">
                  <div class="etb-field">
                    <label>{{ $t('آدرس تصویر') }}</label>
                    <input v-model="block.url" class="etb-input etb-ltr" dir="ltr" placeholder="https://.../image.png" @focus="rememberInput">
                  </div>
                  <div class="etb-field">
                    <label>{{ $t('متن جایگزین (alt)') }}</label>
                    <input v-model="block.alt" class="etb-input" :placeholder="$t('توضیح کوتاه تصویر')" @focus="rememberInput">
                  </div>
                  <small class="etb-hint">{{ $t('تصویر با حداکثر عرض ۴۸۰ پیکسل و گوشه‌های گرد نمایش داده می‌شود.') }}</small>
                </template>
                <template v-else-if="block.type === 'spacer'">
                  <div class="etb-field">
                    <label>{{ $t('ارتفاع فاصله (پیکسل)') }}</label>
                    <input v-model.number="block.height" class="etb-input etb-ltr" type="number" min="4" max="220" dir="ltr" @focus="rememberInput">
                  </div>
                </template>
                <template v-else>
                  <small class="etb-hint">{{ $t('جداکننده افقی با رنگ هماهنگ قالب؛ نیازی به تنظیم ندارد.') }}</small>
                </template>
              </div>
            </article>
          </div>
          <div v-else class="etb-empty">
            <Layers :size="18"/>
            <b>{{ $t('هنوز بلوکی ندارید') }}</b>
            <small>{{ $t('از دکمه‌های بالا بلوک عنوان، متن، دکمه یا تصویر اضافه کنید.') }}</small>
          </div>
          <p class="etb-hint etb-foot-hint">{{ $t('ترتیب بلوک‌ها با فلش‌های بالا و پایین تغییر می‌کند و نتیجه همزمان در پیش‌نمایش ساخته می‌شود.') }}</p>
        </template>

        <template v-else>
          <textarea ref="codeArea" v-model="rawCode" class="etb-code" dir="ltr" spellcheck="false"
                    :placeholder="'<!DOCTYPE html>...'" @focus="emit('focus')"></textarea>
          <p class="etb-hint etb-foot-hint">{{ $t('کد HTML نهایی ایمیل؛ همه استایل‌ها باید inline باشند تا سرویس‌های ایمیل درست نمایش دهند.') }}</p>
        </template>
      </div>

      <!-- left side (RTL): live preview -->
      <aside class="etb-preview">
        <div class="etb-preview-head">
          <span class="etb-preview-title"><Eye :size="14"/> {{ $t('پیش‌نمایش زنده') }}<i class="live-dot"/></span>
          <div class="segmented etb-device-toggle">
            <button type="button" :class="{ active: device === 'mobile' }" @click="device = 'mobile'"><Smartphone :size="12"/> {{ $t('موبایل') }}</button>
            <button type="button" :class="{ active: device === 'desktop' }" @click="device = 'desktop'"><Monitor :size="12"/> {{ $t('دسکتاپ') }}</button>
          </div>
        </div>
        <div class="etb-preview-canvas">
          <div class="etb-preview-frame" :class="{ mobile: device === 'mobile' }">
            <div class="email-preview" v-html="previewHtml"></div>
          </div>
        </div>
      </aside>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch, type Component } from 'vue'
import { ArrowDown, ArrowUp, Code2, Eye, Heading as HeadingIcon, Image as ImageIcon, Layers, LayoutList, Minus, Monitor, MousePointerClick, MoveVertical, Plus, Smartphone, Trash2, Type } from 'lucide-vue-next'
import DOMPurify from 'dompurify'
import { askConfirm } from '../../api/client'
import { t } from '../../i18n'

type BlockType = 'heading' | 'text' | 'button' | 'image' | 'divider' | 'spacer'

interface EmailBlock {
  id: number
  type: BlockType
  text: string
  label: string
  url: string
  alt: string
  color: 'lime' | 'dark' | 'cyan'
  height: number
  open: boolean
}

const props = withDefaults(defineProps<{
  /** Final email HTML — v-model compatible. */
  modelValue?: string
  /** Short summary shown hidden at the very top of the email (inbox preview text). */
  preheader?: string
}>(), { modelValue: '', preheader: '' })

const emit = defineEmits<{ (event: 'update:modelValue', value: string): void; (event: 'focus'): void }>()

const mode = ref<'blocks' | 'code'>('blocks')
const blocks = ref<EmailBlock[]>([])
const rawCode = ref('')
const device = ref<'mobile' | 'desktop'>('desktop')
const codeArea = ref<HTMLTextAreaElement | null>(null)

let blockSeq = 0
let emitTimer: ReturnType<typeof setTimeout> | null = null
let lastEmitted = ''
let lastInputEl: HTMLInputElement | HTMLTextAreaElement | null = null

const FONT = "Tahoma,'Iranian Sans',Arial,sans-serif"

const blockKinds: Array<{ type: BlockType; label: string }> = [
  { type: 'heading', label: t('عنوان') },
  { type: 'text', label: t('متن') },
  { type: 'button', label: t('دکمه') },
  { type: 'image', label: t('تصویر') },
  { type: 'divider', label: t('جداکننده') },
  { type: 'spacer', label: t('فاصله') }
]

const BLOCK_ICONS: Record<BlockType, Component> = {
  heading: HeadingIcon, text: Type, button: MousePointerClick, image: ImageIcon, divider: Minus, spacer: MoveVertical
}
const BLOCK_NAMES: Record<BlockType, string> = {
  heading: t('عنوان'), text: t('متن'), button: t('دکمه'), image: t('تصویر'), divider: t('جداکننده'), spacer: t('فاصله')
}

function blockIcon(type: BlockType): Component { return BLOCK_ICONS[type] || Type }
function blockName(type: BlockType): string { return BLOCK_NAMES[type] || type }

function blockTeaser(block: EmailBlock): string {
  if (block.type === 'heading' || block.type === 'text') return String(block.text || '').replace(/\s+/g, ' ').slice(0, 46)
  if (block.type === 'button') return block.label || block.url
  if (block.type === 'image') return block.alt || block.url
  if (block.type === 'spacer') return `${block.height}px`
  return ''
}

// ─────────────────────────── block CRUD ───────────────────────────
function makeBlock(type: BlockType): EmailBlock {
  const block: EmailBlock = { id: ++blockSeq, type, text: '', label: '', url: '', alt: '', color: 'lime', height: 24, open: true }
  if (type === 'heading') block.text = t('عنوان ایمیل شما')
  if (type === 'text') block.text = t('متن پیام خود را اینجا بنویسید. می‌توانید از متغیرهایی مثل ##username و ##display_name استفاده کنید.')
  if (type === 'button') { block.label = t('مشاهده در ری‌لر'); block.url = 'https://rayler.ir' }
  return block
}

function defaultBlocks(): EmailBlock[] {
  const heading = makeBlock('heading')
  const text = makeBlock('text')
  const button = makeBlock('button')
  heading.open = false
  text.open = true
  button.open = false
  return [heading, text, button]
}

function addBlock(type: BlockType) { blocks.value.push(makeBlock(type)) }

function removeBlock(index: number) { blocks.value.splice(index, 1) }

function moveBlock(index: number, direction: -1 | 1) {
  const target = index + direction
  if (target < 0 || target >= blocks.value.length) return
  const list = blocks.value
  const [moved] = list.splice(index, 1)
  if (moved) list.splice(target, 0, moved)
}

function toggleBlock(block: EmailBlock) { block.open = !block.open }

// ─────────────────────────── HTML generation ───────────────────────────
function escapeHtml(value: string) {
  return String(value || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
}

/** Escapes HTML but keeps ##variable tokens intact (they never contain markup). */
function renderText(value: string) {
  return escapeHtml(value).replace(/\r\n|\r|\n/g, '<br>')
}

function buttonPalette(color: string) {
  if (color === 'dark') return { bg: '#1d2939', fg: '#eef3f8', border: '#33415a' }
  if (color === 'cyan') return { bg: '#8ed6e7', fg: '#0c1b21', border: '#8ed6e7' }
  return { bg: '#c8f169', fg: '#101609', border: '#c8f169' }
}

function renderBlock(block: EmailBlock): string {
  if (block.type === 'heading') {
    return `<h1 style="margin:0 0 14px;padding:0;font-family:${FONT};font-size:21px;line-height:1.7;font-weight:800;color:#eef3f8;text-align:right;direction:rtl">${renderText(block.text)}</h1>`
  }
  if (block.type === 'text') {
    return `<p style="margin:0 0 14px;padding:0;font-family:${FONT};font-size:13.5px;line-height:2.05;color:#c3cdd9;text-align:right;direction:rtl">${renderText(block.text)}</p>`
  }
  if (block.type === 'button') {
    const palette = buttonPalette(block.color)
    const href = block.url.trim() || '#'
    return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:8px auto 18px"><tbody><tr><td style="border-radius:12px;background:${palette.bg};border:1px solid ${palette.border};text-align:center"><a href="${escapeHtml(href)}" target="_blank" style="display:inline-block;padding:13px 34px;font-family:${FONT};font-size:13px;font-weight:bold;color:${palette.fg};text-decoration:none;border-radius:12px">${renderText(block.label || t('مشاهده'))}</a></td></tr></tbody></table>`
  }
  if (block.type === 'image') {
    if (!block.url.trim()) return ''
    return `<p style="margin:0 0 14px;padding:0;text-align:center;font-family:${FONT}"><img src="${escapeHtml(block.url.trim())}" alt="${escapeHtml(block.alt)}" width="480" style="display:block;margin:0 auto;max-width:480px;width:100%;height:auto;border-radius:12px;border:1px solid #232f42" /></p>`
  }
  if (block.type === 'divider') {
    return `<div style="height:1px;line-height:1px;font-size:0;background:#232f42;margin:20px 0">&nbsp;</div>`
  }
  const height = Math.max(4, Math.min(220, Number(block.height) || 24))
  return `<div style="height:${height}px;line-height:${height}px;font-size:1px">&nbsp;</div>`
}

/** Builds the complete, responsive, inline-styled dark-theme RTL email document. */
function generateHtml(list: EmailBlock[]): string {
  const content = list.map(renderBlock).filter(Boolean).join('\n')
  const preheader = escapeHtml(String(props.preheader || '').trim().slice(0, 140))
  return `<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark">
<title>RAYLER</title>
</head>
<body style="margin:0;padding:0;background:#0d1117">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;font-size:1px;line-height:1px;color:#0d1117">${preheader}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;background:#0d1117">
<tbody>
<tr><td align="center" style="padding:28px 10px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background:#161d28;border:1px solid #232f42;border-radius:18px">
<tbody>
<tr><td style="padding:22px 28px;border-bottom:1px solid #232f42">
<div style="font-family:${FONT};font-size:17px;font-weight:900;letter-spacing:5px;color:#c8f169">RAYLER</div>
</td></tr>
<tr><td style="padding:28px 28px 24px">
${content}
</td></tr>
<tr><td style="padding:16px 28px;border-top:1px solid #232f42">
<div style="font-family:${FONT};font-size:11px;line-height:1.9;color:#77839a;direction:rtl">© Rayler · ${escapeHtml(t('شما این ایمیل را دریافت کردید چون اعلان‌های ایمیلی فعال است'))}</div>
</td></tr>
</tbody>
</table>
</td></tr>
</tbody>
</table>
</body>
</html>`
}

// ─────────────────────────── emitting (debounced 300ms) ───────────────────────────
function clearEmitTimer() { if (emitTimer) { clearTimeout(emitTimer); emitTimer = null } }

function currentHtml() { return mode.value === 'code' ? rawCode.value : generateHtml(blocks.value) }

function scheduleEmit() {
  clearEmitTimer()
  emitTimer = setTimeout(() => {
    const html = currentHtml()
    if (html !== lastEmitted) {
      lastEmitted = html
      emit('update:modelValue', html)
    }
  }, 300)
}

function emitNow() {
  clearEmitTimer()
  lastEmitted = currentHtml()
  emit('update:modelValue', lastEmitted)
}

// only content changes (add/remove/edit/reorder) trigger regeneration — not expand/collapse
const blocksSignature = computed(() => blocks.value.map(block => [block.type, block.text, block.label, block.url, block.alt, block.color, block.height].join('|')).join('§'))
watch(blocksSignature, () => { if (mode.value === 'blocks') scheduleEmit() })
watch(rawCode, () => { if (mode.value === 'code') scheduleEmit() })
watch(() => props.preheader, () => {
  // keep the hidden preheader in sync with the subject when blocks own the document
  if (mode.value === 'blocks' && lastEmitted) emitNow()
})

// ─────────────────────────── mode switching ───────────────────────────
async function switchMode(next: 'blocks' | 'code') {
  if (next === mode.value) return
  if (next === 'code') {
    // seed the raw editor with what the blocks currently produce
    if (mode.value === 'blocks') rawCode.value = generateHtml(blocks.value)
    mode.value = 'code'
    return
  }
  // back to blocks: blocks mode regenerates the HTML, so confirm if custom code gets replaced
  const generated = generateHtml(blocks.value)
  if (rawCode.value.trim() && rawCode.value !== generated) {
    const confirmed = await askConfirm(
      t('بازگشت به حالت بلوکی، کد HTML فعلی را با خروجی بلوک‌ها بازنویسی می‌کند. ادامه می‌دهید؟'),
      t('تغییر حالت ویرایش'),
      t('ادامه')
    )
    if (!confirmed) return
  }
  mode.value = 'blocks'
  emitNow()
}

// ─────────────────────────── external model sync ───────────────────────────
function resetToDefaults() {
  clearEmitTimer()
  blocks.value = defaultBlocks()
  rawCode.value = ''
  lastEmitted = ''
  mode.value = 'blocks'
}

watch(() => props.modelValue, (value) => {
  if (value === lastEmitted) return
  if (!value) { resetToDefaults(); return }
  // external HTML we did not generate: keep it as-is in code mode
  clearEmitTimer()
  rawCode.value = value
  mode.value = 'code'
})

onMounted(() => {
  if (props.modelValue && props.modelValue.trim()) {
    // previous session HTML: keep it untouched, edit through the raw code mode
    rawCode.value = props.modelValue
    mode.value = 'code'
  } else {
    blocks.value = defaultBlocks()
    // no initial emit — email_html stays empty until the admin actually designs something
  }
})

onBeforeUnmount(clearEmitTimer)

// ─────────────────────────── token insertion (parent token helper) ───────────────────────────
function rememberInput(event: Event) {
  lastInputEl = event.target as HTMLInputElement | HTMLTextAreaElement | null
  emit('focus')
}

function insertAtCaret(el: HTMLInputElement | HTMLTextAreaElement, text: string) {
  const start = el.selectionStart ?? el.value.length
  const end = el.selectionEnd ?? start
  el.value = el.value.slice(0, start) + text + el.value.slice(end)
  const caret = start + text.length
  el.focus()
  el.setSelectionRange(caret, caret)
}

function insertToken(token: string) {
  if (mode.value === 'code') {
    const area = codeArea.value
    if (!area) { rawCode.value = rawCode.value + token; scheduleEmit(); return }
    insertAtCaret(area, token)
    rawCode.value = area.value
    scheduleEmit()
    return
  }
  const el = lastInputEl
  if (el && el.isConnected) {
    insertAtCaret(el, token)
    el.dispatchEvent(new Event('input', { bubbles: true }))
  }
}

defineExpose({ insertToken })

// ─────────────────────────── live preview ───────────────────────────
const previewHtml = computed(() => {
  const html = currentHtml()
  if (!html.trim()) {
    return `<div style="padding:36px 20px;text-align:center;font-family:${FONT};font-size:11px;color:#77839a">${escapeHtml(t('برای شروع، یک بلوک اضافه کنید یا متن بلوک‌ها را ویرایش کنید.'))}</div>`
  }
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS: ['html', 'head', 'body', 'meta', 'title', 'style', 'div', 'p', 'br', 'strong', 'b', 'em', 'i', 'u', 'ul', 'ol', 'li', 'h1', 'h2', 'h3', 'h4', 'blockquote', 'a', 'span', 'table', 'tbody', 'thead', 'tfoot', 'tr', 'td', 'th', 'img', 'hr'],
    ALLOWED_ATTR: ['href', 'target', 'rel', 'style', 'src', 'alt', 'width', 'height', 'align', 'valign', 'cellpadding', 'cellspacing', 'border', 'role', 'colspan', 'rowspan', 'lang', 'dir', 'charset', 'name', 'content', 'color']
  })
})
</script>

<style scoped>
.email-template-builder { display: flex; flex-direction: column; gap: 13px; padding: 14px; border: 1px solid #263545; border-radius: 12px; background: #101925 }

/* toolbar */
.etb-toolbar { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap }
.etb-label { display: grid; gap: 3px }
.etb-label b { font: 800 9px ui-monospace, monospace; letter-spacing: .12em; color: #c8f169 }
.etb-label small { font-size: 9px; color: #91a1b4 }
.etb-mode-toggle { flex-wrap: wrap }
.etb-mode-toggle button { display: inline-flex; align-items: center; gap: 6px }

/* workspace: editor right, preview left (RTL grid order) */
.etb-workspace { display: grid; grid-template-columns: minmax(0, 1.05fr) minmax(300px, .95fr); gap: 13px; align-items: start }

/* editor column */
.etb-editor { display: flex; flex-direction: column; gap: 10px; min-width: 0 }
.etb-add-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; padding: 10px 12px; border: 1px dashed #33445a; border-radius: 11px; background: rgba(255, 255, 255, .015) }
.etb-add-label { display: inline-flex; align-items: center; gap: 6px; color: #c8f169; font-size: 10px; font-weight: 800 }
.etb-add-buttons { display: flex; align-items: center; gap: 6px; flex-wrap: wrap }
.etb-add-buttons button { display: inline-flex; align-items: center; gap: 6px; padding: 7px 11px; border: 1px solid #344253; border-radius: 8px; background: #172331; color: #cbd5e1; font-size: 10px; cursor: pointer; transition: border-color .16s, color .16s, background .16s }
.etb-add-buttons button:hover { border-color: rgba(200, 241, 105, .5); color: #d9f99d; background: rgba(200, 241, 105, .07) }

.etb-blocks { display: flex; flex-direction: column; gap: 8px }
.etb-block { border: 1px solid #2b3a4c; border-radius: 11px; background: #0d1520; overflow: hidden; transition: border-color .16s }
.etb-block:hover { border-color: #384a5e }
.etb-block-head { display: flex; align-items: center; gap: 9px; padding: 10px 12px; cursor: pointer; user-select: none }
.etb-block-icon { display: grid; place-items: center; flex: none; width: 28px; height: 28px; border-radius: 8px; background: rgba(200, 241, 105, .09); color: #c8f169 }
.etb-block-name { flex: none; color: #e5edf5; font-size: 11px; font-weight: 800 }
.etb-block-teaser { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: #7d8ea1; font-size: 9.5px; direction: rtl }
.etb-block-tools { display: inline-flex; align-items: center; gap: 5px; flex: none; margin-inline-start: auto }
.etb-block-tools button { display: grid; place-items: center; width: 26px; height: 26px; border: 1px solid #334254; border-radius: 7px; background: transparent; color: #9fb0c2; cursor: pointer }
.etb-block-tools button:hover:not(:disabled) { border-color: rgba(200, 241, 105, .5); color: #d9f99d }
.etb-block-tools button:disabled { opacity: .35; cursor: default }
.etb-block-tools button.danger:hover { border-color: rgba(237, 146, 157, .5); color: #ed929d }
.etb-block-body { display: flex; flex-direction: column; gap: 10px; padding: 12px; border-top: 1px solid #243244; background: #0b121c }
.etb-field { display: flex; flex-direction: column; gap: 6px }
.etb-field > label { color: #93a5b8; font-size: 9.5px; font-weight: 800 }
.etb-input { width: 100%; padding: 9px 11px; border: 1px solid #2d3d50; border-radius: 9px; background: #0e1722; color: #e8edf4; font: inherit; font-size: 11px; line-height: 1.8; outline: 0; transition: border-color .16s, box-shadow .16s }
.etb-input:focus { border-color: rgba(200, 241, 105, .55); box-shadow: 0 0 0 3px rgba(200, 241, 105, .08) }
.etb-input::placeholder { color: #5d707f }
.etb-textarea { resize: vertical; min-height: 84px }
.etb-ltr { direction: ltr; text-align: left }
.etb-hint { margin: 0; color: #748899; font-size: 8.5px; line-height: 1.8 }
.etb-foot-hint { padding: 0 2px }
.etb-color-select { flex-wrap: wrap }
.etb-color-select button { display: inline-flex; align-items: center; gap: 6px }
.sw { width: 9px; height: 9px; border-radius: 3px }
.sw-lime { background: #c8f169 }
.sw-dark { background: #1d2939; border: 1px solid #33415a }
.sw-cyan { background: #8ed6e7 }
.etb-empty { display: flex; flex-direction: column; align-items: center; gap: 7px; padding: 30px 16px; border: 1px dashed #33445a; border-radius: 11px; color: #8296a9; text-align: center }
.etb-empty svg { color: #5f7385 }
.etb-empty b { font-size: 11px; color: #aebdcd }
.etb-empty small { font-size: 9.5px; line-height: 1.9 }
.etb-code { width: 100%; min-height: 380px; padding: 13px; border: 1px solid #2d3d50; border-radius: 10px; background: #0a1119; color: #b6c5d4; font: 11px/1.9 ui-monospace, 'JetBrains Mono', monospace; outline: 0; resize: vertical }
.etb-code:focus { border-color: rgba(200, 241, 105, .45) }

/* preview column */
.etb-preview { display: flex; flex-direction: column; min-width: 0; border: 1px solid #263545; border-radius: 12px; overflow: hidden; background: #101925; position: sticky; top: 14px }
.etb-preview-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; padding: 10px 12px; border-bottom: 1px solid #263545; background: #152231 }
.etb-preview-title { display: inline-flex; align-items: center; gap: 7px; color: #b9c6d4; font-size: 10px; font-weight: 800 }
.live-dot { width: 7px; height: 7px; border-radius: 50%; background: #9fd34e; box-shadow: 0 0 9px #9fd34e; animation: etb-blink 2s ease-in-out infinite }
@keyframes etb-blink { 0%, 100% { opacity: 1 } 50% { opacity: .35 } }
.etb-device-toggle button { display: inline-flex; align-items: center; gap: 5px; padding: 5px 9px; font-size: 9px }
.etb-preview-canvas { padding: 14px; background: radial-gradient(ellipse at 50% 0%, #1c2a38, #0b1119 72%) }
.etb-preview-frame { width: 100%; max-width: 480px; margin: 0 auto; border-radius: 14px; overflow: hidden; box-shadow: 0 16px 38px rgba(0, 0, 0, .45); transition: max-width .25s ease }
.etb-preview-frame.mobile { max-width: 360px }
.email-preview { width: 100%; max-width: 480px; white-space: normal; overflow-wrap: anywhere; background: #0d1117 }
.email-preview :deep(a) { color: inherit }
.email-preview :deep(img) { max-width: 100% }

@media (max-width: 900px) {
  .etb-workspace { grid-template-columns: 1fr }
  .etb-preview { position: static }
}
@media (max-width: 520px) {
  .etb-toolbar { flex-direction: column; align-items: stretch }
  .etb-add-row { flex-direction: column; align-items: stretch }
  .etb-add-buttons button { flex: 1; justify-content: center }
  .etb-preview-frame.mobile { max-width: 100% }
}
</style>
