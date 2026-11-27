<script setup lang="ts">
/** Toggle switch for boolean settings. */
const props = withDefaults(defineProps<{
  modelValue?: boolean
  label?: string
  disabled?: boolean
}>(), { modelValue: false, disabled: false })

const emit = defineEmits<{ (e: 'update:modelValue', value: boolean): void }>()

function toggle() {
  if (!props.disabled) emit('update:modelValue', !props.modelValue)
}
</script>

<template>
  <button type="button" class="app-switch" :class="{ on: modelValue, disabled }" role="switch" :aria-checked="modelValue" :disabled="disabled" @click="toggle">
    <span class="app-switch-track"><span class="app-switch-thumb" /></span>
    <span v-if="label" class="app-switch-label">{{ label }}</span>
  </button>
</template>
