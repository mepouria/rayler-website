<script setup lang="ts">
/*
 * Jalali date-time picker (the site-wide calendar standard).
 * Built on the project's own dependency-free JalaliDatePicker. The picker
 * emits a Gregorian ISO datetime string so the backend API bodies stay
 * unchanged - the conversion happens transparently on submit.
 */
import { computed, ref, watch } from 'vue'
import { Calendar, X } from 'lucide-vue-next'
import JalaliDatePicker from './JalaliDatePicker.vue'

const props = defineProps<{
  modelValue?: string | null
  label?: string
  clearable?: boolean
}>()

const emit = defineEmits<{ (e: 'update:modelValue', v: string | null): void }>()

const timeValue = ref('00:00')

const parsed = computed<Date | null>(() => {
  if (!props.modelValue) return null
  const d = new Date(props.modelValue)
  return isNaN(d.getTime()) ? null : d
})

watch(parsed, (d) => {
  if (!d) { timeValue.value = '00:00'; return }
  const pad = (n: number) => String(n).padStart(2, '0')
  timeValue.value = `${pad(d.getHours())}:${pad(d.getMinutes())}`
}, { immediate: true })

function onJalaliPick(iso: string | null) {
  if (!iso) { emit('update:modelValue', null); return }
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  timeValue.value = `${pad(d.getHours())}:${pad(d.getMinutes())}`
  emit('update:modelValue', iso)
}

function clearValue() {
  timeValue.value = '00:00'
  emit('update:modelValue', null)
}

const jalaliIso = computed(() => parsed.value ? parsed.value.toISOString() : null)
</script>

<template>
  <div class="dual-calendar">
    <div v-if="label" class="dual-calendar-label">
      <Calendar :size="13" />
      <span>{{ label }}</span>
    </div>
    <div class="dual-calendar-controls">
      <JalaliDatePicker
        class="dual-calendar-picker"
        :model-value="jalaliIso"
        :with-time="true"
        :time-value="timeValue"
        :placeholder="$t('انتخاب تاریخ (شمسی)')"
        @update:model-value="onJalaliPick"
      />
      <button v-if="clearable && modelValue" type="button" class="dual-calendar-clear" @click="clearValue">
        <X :size="13" />
      </button>
    </div>
  </div>
</template>

<style scoped>
.dual-calendar { display: flex; flex-direction: column; gap: 7px; min-width: 0; }
.dual-calendar-label { display: flex; align-items: center; gap: 6px; font-size: 11.5px; font-weight: 600; color: rgba(200, 209, 222, .72); letter-spacing: .04em; }
.dual-calendar-controls { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; min-width: 0; }
.dual-calendar-picker { flex: 1; min-width: 170px; }
.dual-calendar-clear { width: 32px; height: 36px; display: grid; place-items: center; border-radius: 10px; border: 1px solid rgba(190, 205, 225, .14); background: rgba(10, 15, 22, .6); color: rgba(232, 238, 247, .7); cursor: pointer; transition: border-color .15s, color .15s; }
.dual-calendar-clear:hover { border-color: rgba(237, 146, 157, .5); color: #ed929d; }
</style>
