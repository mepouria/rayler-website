<script setup lang="ts">
/** Tiny inline number field used by the gamification engine tables. */
import { computed } from 'vue'

const props = defineProps<{ modelValue: number | null | undefined; fallback?: number }>()
const emit = defineEmits<{ (e: 'update:modelValue', v: number): void }>()

const value = computed({
  get: () => (props.modelValue == null || Number.isNaN(props.modelValue) ? (props.fallback ?? 0) : Number(props.modelValue)),
  set: (v: number | string) => emit('update:modelValue', Number(v))
})
</script>

<template>
  <span class="editable-number">
    <input v-model.number="value" type="number" min="0" class="en-input" dir="ltr" />
  </span>
</template>

<style scoped>
.editable-number{display:inline-flex}
.en-input{
  width:76px;padding:6px 9px;border:1px solid rgba(200,241,105,.3);border-radius:8px;
  background:rgba(200,241,105,.06);color:#d8f5a4;font-family:inherit;font-size:11px;font-weight:900;
  text-align:center;transition:border-color .15s,background .15s;
}
.en-input:focus{border-color:rgba(200,241,105,.6);background:rgba(200,241,105,.1)}
</style>
