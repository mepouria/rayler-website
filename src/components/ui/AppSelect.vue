<script setup lang="ts">
/**
 * Professional searchable select — replaces every raw <select>.
 * Supports plain strings/numbers or {value, label} option objects, keyboard
 * navigation (arrows/enter/esc), free-text search, empty state, RTL-aware.
 */
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { Search, ChevronDown, Check, X } from 'lucide-vue-next'
import { t } from '../../i18n'

export interface SelectOption {
  value: string | number
  label: string
  hint?: string
  color?: string
  /** Optional small icon image shown next to the label (e.g. game icons). */
  image?: string
  disabled?: boolean
}

const props = withDefaults(defineProps<{
  modelValue?: string | number | null
  options?: (string | number | SelectOption)[]
  placeholder?: string
  searchPlaceholder?: string
  disabled?: boolean
  searchable?: boolean
  clearable?: boolean
  size?: 'sm' | 'md'
}>(), {
  modelValue: null,
  options: () => [],
  placeholder: '',
  searchPlaceholder: '',
  disabled: false,
  searchable: true,
  clearable: false,
  size: 'md'
})

const emit = defineEmits<{ (e: 'update:modelValue', value: string | number | null): void }>()

const open = ref(false)
const query = ref('')
const rootEl = ref<HTMLElement | null>(null)
const listEl = ref<HTMLElement | null>(null)
const activeIndex = ref(0)

const normalized = computed<SelectOption[]>(() =>
  (props.options || []).map((option) => {
    if (typeof option === 'string' || typeof option === 'number') return { value: option, label: String(option) }
    return option as SelectOption
  })
)

const filtered = computed(() => {
  const needle = query.value.trim().toLowerCase()
  if (!needle) return normalized.value
  return normalized.value.filter((option) =>
    option.label.toLowerCase().includes(needle) || String(option.value).toLowerCase().includes(needle))
})

const selectedOption = computed(() => normalized.value.find((option) => option.value === props.modelValue) || null)

watch(open, (value) => {
  if (value) {
    query.value = ''
    activeIndex.value = Math.max(0, filtered.value.findIndex((option) => option.value === props.modelValue))
    requestAnimationFrame(() => (listEl.value as HTMLElement | null)?.scrollIntoView?.({ block: 'nearest' }))
  }
})

function toggleOpen() {
  if (props.disabled) return
  open.value = !open.value
}

function choose(option: SelectOption) {
  if (option.disabled) return
  emit('update:modelValue', option.value)
  open.value = false
}

function clear() {
  emit('update:modelValue', null)
  open.value = false
}

function move(step: number) {
  if (!filtered.value.length) return
  for (let i = 1; i <= filtered.value.length; i++) {
    const candidate = (activeIndex.value + step + filtered.value.length) % filtered.value.length
    if (!filtered.value[candidate]?.disabled) { activeIndex.value = candidate; return }
  }
}

function onKeydown(event: KeyboardEvent) {
  if (!open.value) {
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); toggleOpen() }
    return
  }
  if (event.key === 'ArrowDown') { event.preventDefault(); move(1) }
  else if (event.key === 'ArrowUp') { event.preventDefault(); move(-1) }
  else if (event.key === 'Enter') { event.preventDefault(); const option = filtered.value[activeIndex.value]; if (option) choose(option) }
  else if (event.key === 'Escape') { event.preventDefault(); open.value = false }
}

function onOutsideClick(event: MouseEvent) {
  if (rootEl.value && !rootEl.value.contains(event.target as Node)) open.value = false
}

onMounted(() => document.addEventListener('mousedown', onOutsideClick))
onBeforeUnmount(() => document.removeEventListener('mousedown', onOutsideClick))
</script>

<template>
  <div ref="rootEl" class="app-select" :class="{ open, disabled, sm: size === 'sm' }" @keydown="onKeydown">
    <!-- role=combobox wrapper: a <button> cannot legally contain the clear <button> -->
    <div class="app-select-trigger" role="combobox" :aria-expanded="open" :aria-disabled="disabled" :tabindex="disabled ? -1 : 0" @click="toggleOpen">
      <span v-if="selectedOption" class="app-select-value" :style="selectedOption.color ? { '--option-color': selectedOption.color } : undefined">
        <img v-if="selectedOption.image" :src="selectedOption.image" alt="" class="app-select-image" />
        <i v-else-if="selectedOption.color" class="app-select-dot" />{{ selectedOption.label }}
      </span>
      <span v-else class="app-select-placeholder">{{ placeholder || t('انتخاب کنید') }}</span>
      <span class="app-select-icons">
        <button v-if="clearable && selectedOption" type="button" class="app-select-clear" :title="t('پاک کردن')" @click.stop="clear"><X :size="13" /></button>
        <ChevronDown :size="15" class="app-select-chevron" />
      </span>
    </div>
    <transition name="app-pop">
      <div v-if="open" class="app-select-popover">
        <div v-if="searchable" class="app-select-search">
          <Search :size="14" />
          <input v-model="query" type="text" :placeholder="searchPlaceholder || t('جستجو...')" class="app-select-search-input" @keydown.enter.prevent.stop>
        </div>
        <div ref="listEl" class="app-select-list">
          <button v-for="(option, index) in filtered" :key="String(option.value)" type="button"
                  class="app-select-option"
                  :class="{ active: index === activeIndex, selected: option.value === modelValue, disabled: option.disabled }"
                  :style="option.color ? { '--option-color': option.color } : undefined"
                  @mouseenter="activeIndex = index" @click="choose(option)">
            <img v-if="option.image" :src="option.image" alt="" class="app-select-image" />
            <i v-else-if="option.color" class="app-select-dot" />
            <span class="app-select-option-label">{{ option.label }}</span>
            <small v-if="option.hint" class="app-select-option-hint">{{ option.hint }}</small>
            <Check v-if="option.value === modelValue" :size="14" class="app-select-check" />
          </button>
          <div v-if="!filtered.length" class="app-select-empty">{{ t('موردی یافت نشد') }}</div>
        </div>
      </div>
    </transition>
  </div>
</template>
