<script setup lang="ts">
/**
 * Custom checkbox — replaces every raw <input type="checkbox"> in the app.
 * Keyboard accessible, animated, RTL-aware.
 */
const props = withDefaults(defineProps<{
  modelValue?: boolean
  label?: string
  disabled?: boolean
  size?: 'sm' | 'md'
}>(), { modelValue: false, disabled: false, size: 'md' })

const emit = defineEmits<{ (e: 'update:modelValue', value: boolean): void }>()

function toggle() {
  if (!props.disabled) emit('update:modelValue', !props.modelValue)
}
</script>

<template>
  <button
    type="button"
    class="app-checkbox"
    :class="{ checked: modelValue, disabled, sm: size === 'sm' }"
    role="checkbox"
    :aria-checked="modelValue"
    :disabled="disabled"
    @click="toggle"
  >
    <span class="app-checkbox-box">
      <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path d="M3 8.4 6.4 11.8 13 4.6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
    </span>
    <span v-if="label || $slots.default" class="app-checkbox-label"><slot>{{ label }}</slot></span>
  </button>
</template>
