<script setup lang="ts">
/** Custom radio — pill-style selectable option. */
const props = withDefaults(defineProps<{
  modelValue?: string | number | null
  value?: string | number
  label?: string
  description?: string
  disabled?: boolean
}>(), { modelValue: null, disabled: false })

const emit = defineEmits<{ (e: 'update:modelValue', value: string | number): void }>()

function select() {
  if (!props.disabled && props.value !== undefined) emit('update:modelValue', props.value)
}
</script>

<template>
  <button
    type="button"
    class="app-radio"
    :class="{ checked: modelValue === value, disabled }"
    role="radio"
    :aria-checked="modelValue === value"
    :disabled="disabled"
    @click="select"
  >
    <span class="app-radio-dot" />
    <span class="app-radio-text">
      <b class="app-radio-label"><slot>{{ label }}</slot></b>
      <small v-if="description" class="app-radio-desc">{{ description }}</small>
    </span>
  </button>
</template>
