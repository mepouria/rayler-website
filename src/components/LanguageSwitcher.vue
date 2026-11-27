<template>
  <div ref="rootEl" class="lang-switcher">
    <button
        type="button"
        class="lang-toggle"
        @click="open = !open"
        :aria-label="t('تغییر زبان سایت')"
        :aria-expanded="open"
        aria-haspopup="listbox"
    >
      <Globe :size="17" />
    </button>

    <Transition name="lang-pop">
      <div v-if="open" class="lang-menu" role="listbox" dir="rtl">
        <button type="button" role="option" :aria-selected="locale === 'fa'" :class="{ active: locale === 'fa' }" @click="choose('fa')">
          <span class="lang-name">فارسی</span>
          <Check v-if="locale === 'fa'" :size="14" class="lang-check" />
        </button>
        <button type="button" role="option" :aria-selected="locale === 'en'" :class="{ active: locale === 'en' }" @click="choose('en')">
          <span class="lang-name">English</span>
          <Check v-if="locale === 'en'" :size="14" class="lang-check" />
        </button>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { Check, Globe } from 'lucide-vue-next'
import { locale, setLocale, t } from '../i18n'

const open = ref(false)
const rootEl = ref<HTMLElement | null>(null)

function choose(next: 'fa' | 'en') {
  if (locale.value !== next) setLocale(next)
  open.value = false
}

function onDocClick(event: MouseEvent) {
  if (open.value && rootEl.value && !rootEl.value.contains(event.target as Node)) open.value = false
}
onMounted(() => document.addEventListener('mousedown', onDocClick))
onBeforeUnmount(() => document.removeEventListener('mousedown', onDocClick))
</script>

<style scoped>
.lang-switcher { position: relative; display: inline-flex; }
.lang-toggle {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  box-sizing: border-box; width: 42px; height: 42px; padding: 0;
  border: 1px solid rgba(177, 199, 220, .19); border-radius: 13px;
  background: linear-gradient(145deg, #1b2b3c, #0b131e);
  color: #c8d6e3; cursor: pointer;
  transition: transform .22s, border-color .22s, background .22s, color .22s;
}
.lang-toggle:hover {
  transform: translateY(-2px); border-color: rgba(200, 241, 105, .5);
  background: linear-gradient(145deg, rgba(200, 241, 105, .13), rgba(117, 207, 225, .09));
  color: #edffca;
}

.lang-menu {
  position: absolute; top: calc(100% + 8px); inset-inline-end: 0; z-index: var(--z-popover, 300);
  min-width: 128px; padding: 5px; border: 1px solid rgba(190, 205, 225, .16); border-radius: 13px;
  background: rgba(13, 18, 26, .97); backdrop-filter: blur(16px);
  box-shadow: 0 24px 55px rgba(0, 0, 0, .55);
}
.lang-menu button {
  display: flex; align-items: center; justify-content: space-between; gap: 10px; width: 100%;
  padding: 9px 11px; border: 0; border-radius: 9px; background: transparent;
  color: #b8c3d2; font-family: inherit; font-size: 12px; font-weight: 700; cursor: pointer;
  transition: background .15s, color .15s;
}
.lang-menu button:hover { background: rgba(255, 255, 255, .05); color: #fff; }
.lang-menu button.active { color: #d8f5a4; }
.lang-check { color: #c8f169; }
.lang-pop-enter-active, .lang-pop-leave-active { transition: opacity .16s, transform .16s; }
.lang-pop-enter-from, .lang-pop-leave-to { opacity: 0; transform: translateY(-6px); }
@media (max-width: 520px) { .lang-toggle { width: 38px; height: 38px; } }
</style>
