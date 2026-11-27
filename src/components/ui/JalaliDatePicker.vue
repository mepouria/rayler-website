<template>
  <div class="jalali-picker" ref="rootEl">
    <button type="button" class="form-control jalali-input" dir="ltr" @click="open = !open">
      <span v-if="displayDate">{{ displayDate }}</span>
      <span v-else class="jalali-placeholder">{{ placeholder || t('انتخاب تاریخ (شمسی)') }}</span>
      <CalendarDays :size="14" class="jalali-icon" />
    </button>

    <transition name="jalali-pop">
      <div v-if="open" class="jalali-panel" dir="rtl">
        <div class="jalali-head">
          <button type="button" class="jalali-nav" :title="t('ماه قبل')" @click="stepMonth(-1)"><ChevronRight :size="15" /></button>
          <div class="jalali-title">
            <select v-model.number="viewMonth" class="jalali-month-select">
              <option v-for="(name, index) in monthNames" :key="index" :value="index">{{ name }}</option>
            </select>
            <strong>{{ viewYear }}</strong>
          </div>
          <button type="button" class="jalali-nav" :title="t('ماه بعد')" @click="stepMonth(1)"><ChevronLeft :size="15" /></button>
        </div>

        <div class="jalali-grid">
          <span v-for="day in weekDays" :key="day" class="jalali-weekday">{{ day }}</span>
          <span v-for="blank in leadingBlanks" :key="'b' + blank" class="jalali-day is-blank"></span>
          <button
            v-for="day in monthLength"
            :key="day"
            type="button"
            class="jalali-day"
            :class="{ 'is-today': isToday(day), 'is-selected': isSelected(day) }"
            @click="pick(day)"
          >{{ toPersianDigits(day) }}</button>
        </div>

        <div v-if="withTime" class="jalali-time">
          <span class="jalali-time-label">{{ t('ساعت') }}</span>
          <input type="time" class="jalali-time-input" dir="ltr" :value="timeValue || '00:00'" @input="onTimeInput" />
        </div>

        <div class="jalali-foot">
          <button type="button" class="btn btn-quiet btn-xs" @click="clear">{{ t('پاک کردن') }}</button>
          <button type="button" class="btn btn-primary btn-xs" @click="open = false">{{ t('تأیید') }}</button>
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-vue-next'
import { t } from '../../i18n'

/**
 * Jalali (Solar Hijri / Iranian) date picker.
 * Pure algorithmic conversion (no dependency) and emits a Gregorian ISO
 * datetime string compatible with the backend (`expires_at` fields).
 */

const props = defineProps<{
  modelValue?: string | null
  placeholder?: string
  /** Optional maximum selectable ISO date. */
  max?: string | null
  /** Show the time-of-day field inside the panel (used by the dual calendar). */
  withTime?: boolean
  /** Current time-of-day (HH:MM) owned by the parent when withTime is on. */
  timeValue?: string
}>()
const emit = defineEmits<{
  (e: 'update:modelValue', value: string | null): void
  (e: 'timeChange', value: string): void
}>()

const rootEl = ref<HTMLElement | null>(null)
const open = ref(false)
const viewYear = ref(1404)
const viewMonth = ref(0)

const monthNames = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند']
const weekDays = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج']

// ---------------------------------------------------------------- jalaali core
// Exact port of the jalaali-js conversion algorithms (MIT, well tested).
function div(a: number, b: number) { return ~~(a / b) }
function mod(a: number, b: number) { return a - ~~(a / b) * b }

function jalCal(jy: number) {
  const breaks = [-61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 1701, 1749, 2033, 2064, 2250]
  let jump = 0, leapJ = -14, jp = breaks[0], n = 0
  for (let i = 1; i < breaks.length; i += 1) {
    const jm = breaks[i]
    jump = jm - jp
    if (jy < jm) break
    leapJ += div(jump, 33) * 8 + div(mod(jump, 33), 4)
    jp = jm
    n = jy - jp
  }
  jump = jy - jp
  leapJ += div(jump, 33) * 8 + div(mod(jump, 33) + 3, 4)
  if (mod(jump, 33) === 4 && jump - n === 4) leapJ += 1
  const leapG = div(jy + 621, 4) - div(jy + 621, 100) + div(jy + 621, 400) - 150
  const march = 20 + leapJ - leapG
  if (jump - n < 6) n = n - jump + div(jump + 4, 33) * 33
  let leap = mod(mod(n + 1, 33) - 1, 4)
  if (leap === -1) leap = 4
  return { leap, gy: jy + 621, march }
}

function g2d(gy: number, gm: number, gd: number) {
  let d = div((gy + div(gm - 8, 6) + 100100) * 1461, 4)
      + div(153 * mod(gm + 9, 12) + 2, 5) + gd - 34840408
  d = d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752
  return d
}

function d2g(jdn: number) {
  let j = 4 * jdn + 139361631
  j = j + div(div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908
  const i = div(mod(j, 1461), 4) * 5 + 308
  const gd = div(mod(i, 153), 5) + 1
  const gm = mod(div(i, 153), 12) + 1
  const gy = div(j, 1461) - 100100 + div(8 - gm, 6)
  return { gy, gm, gd }
}

function j2d(jy: number, jm: number, jd: number) {
  const r = jalCal(jy)
  return g2d(r.gy, 3, r.march) + (jm - 1) * 31 - div(jm, 7) * (jm - 7) + jd - 1
}

function d2j(jdn: number) {
  const gy = d2g(jdn).gy
  let jy = gy - 621
  const r = jalCal(jy)
  const jdn1f = g2d(gy, 3, r.march)
  let jd, jm, k
  k = jdn - jdn1f
  if (k >= 0) {
    if (k <= 185) {
      jm = 1 + div(k, 31)
      jd = mod(k, 31) + 1
      return { jy, jm, jd }
    }
    k -= 186
  } else {
    jy -= 1
    k += 179
    if (r.leap === 1) k += 1
  }
  jm = 7 + div(k, 30)
  jd = mod(k, 30) + 1
  return { jy, jm, jd }
}

function toJalali(gy: number, gm: number, gd: number) { return d2j(g2d(gy, gm, gd)) }
function toGregorian(jy: number, jm: number, jd: number) { return d2g(j2d(jy, jm, jd)) }
function isLeapJalaliYear(jy: number) { return jalCal(jy).leap === 0 }
function jalaliMonthLength(jy: number, jm: number) {
  if (jm <= 6) return 31
  if (jm <= 11) return 30
  return isLeapJalaliYear(jy) ? 30 : 29
}

// ------------------------------------------------------------------ view state
const selected = ref<{ jy: number; jm: number; jd: number } | null>(null)

const nowJalali = computed(() => {
  const now = new Date()
  return toJalali(now.getFullYear(), now.getMonth() + 1, now.getDate())
})

const monthLength = computed(() => jalaliMonthLength(viewYear.value, viewMonth.value + 1))
const leadingBlanks = computed(() => {
  const { gy, gm, gd } = toGregorian(viewYear.value, viewMonth.value + 1, 1)
  const weekday = new Date(gy, gm - 1, gd).getDay() // 0=Sunday
  return (weekday + 1) % 7 // Saturday-first layout
})

const displayDate = computed(() => {
  if (!selected.value) return ''
  const { jy, jm, jd } = selected.value
  return `${toPersianDigits(jy)}/${toPersianDigits(String(jm).padStart(2, '0'))}/${toPersianDigits(String(jd).padStart(2, '0'))}`
})

function toPersianDigits(value: string | number) {
  return String(value).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])
}

function isToday(day: number) {
  const today = nowJalali.value
  return today.jy === viewYear.value && today.jm === viewMonth.value + 1 && today.jd === day
}
function isSelected(day: number) {
  const s = selected.value
  return Boolean(s && s.jy === viewYear.value && s.jm === viewMonth.value + 1 && s.jd === day)
}

function stepMonth(delta: number) {
  let month = viewMonth.value + delta
  let year = viewYear.value
  if (month < 0) { month = 11; year -= 1 }
  if (month > 11) { month = 0; year += 1 }
  viewMonth.value = month
  viewYear.value = year
}

function pick(day: number) {
  selected.value = { jy: viewYear.value, jm: viewMonth.value + 1, jd: day }
  const g = toGregorian(viewYear.value, viewMonth.value + 1, day)
  let hour = 23, minute = 59
  if (props.withTime && props.timeValue) {
    const [hh, mm] = props.timeValue.split(':').map(Number)
    if (!Number.isNaN(hh)) hour = hh
    if (!Number.isNaN(mm)) minute = mm
  }
  // Without a time the day ends at 23:59 so codes expire at end of the chosen day.
  const iso = new Date(g.gy, g.gm - 1, g.gd, hour, minute, 59).toISOString()
  emit('update:modelValue', iso)
  if (!props.withTime) open.value = false
}

function onTimeInput(event: Event) {
  const value = (event.target as HTMLInputElement).value
  emit('timeChange', value)
  if (selected.value) {
    const { jy, jm, jd } = selected.value
    const g = toGregorian(jy, jm, jd)
    const [hh, mm] = value.split(':').map(Number)
    const iso = new Date(g.gy, g.gm - 1, g.gd, hh || 0, mm || 0, 0).toISOString()
    emit('update:modelValue', iso)
  }
}

function clear() {
  selected.value = null
  emit('update:modelValue', null)
  open.value = false
}

watch(() => props.modelValue, (value) => {
  if (!value) { selected.value = null; return }
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) { selected.value = null; return }
  selected.value = toJalali(date.getFullYear(), date.getMonth() + 1, date.getDate())
  viewYear.value = selected.value.jy
  viewMonth.value = selected.value.jm - 1
}, { immediate: true })

watch(open, (value) => {
  if (value) {
    if (selected.value) { viewYear.value = selected.value.jy; viewMonth.value = selected.value.jm - 1 }
    else { viewYear.value = nowJalali.value.jy; viewMonth.value = nowJalali.value.jm - 1 }
  }
})

function onDocumentClick(event: MouseEvent) {
  if (open.value && rootEl.value && !rootEl.value.contains(event.target as Node)) open.value = false
}
onMounted(() => document.addEventListener('mousedown', onDocumentClick))
onBeforeUnmount(() => document.removeEventListener('mousedown', onDocumentClick))
</script>

<style scoped>
.jalali-picker { position: relative }
.jalali-input { display: flex; align-items: center; justify-content: space-between; gap: 8px; text-align: start; cursor: pointer; font-family: inherit }
.jalali-placeholder { color: #8b98a9 }
.jalali-icon { color: #8b98a9; flex: none }
.jalali-panel {
  position: absolute; z-index: 60; top: calc(100% + 6px); inset-inline-start: 0;
  width: 268px; padding: 13px; border: 1px solid rgba(205,190,238,.18); border-radius: 14px;
  background: linear-gradient(150deg,#161d2c,#0e1420); box-shadow: 0 22px 60px rgba(0,0,0,.5);
}
.jalali-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 9px }
.jalali-title { display: flex; align-items: center; gap: 7px; font-size: 12px; color: #efffc9 }
.jalali-title strong { font-size: 12.5px }
.jalali-month-select { border: 1px solid rgba(200,241,105,.22); background: rgba(255,255,255,.04); color: #efffc9; border-radius: 8px; padding: 3px 8px; font-size: 11.5px; font-family: inherit; cursor: pointer }
.jalali-nav { display: grid; place-items: center; width: 27px; height: 27px; border: 1px solid rgba(200,241,105,.2); border-radius: 9px; background: none; color: #d5f58d; cursor: pointer; transition: .16s }
.jalali-nav:hover { background: rgba(200,241,105,.12); color: #fff }
.jalali-grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 2px }
.jalali-weekday { text-align: center; font-size: 9.5px; font-weight: 800; color: #8b98a9; padding: 4px 0 }
.jalali-day {
  display: grid; place-items: center; height: 30px; border: 1px solid transparent; border-radius: 8px;
  background: none; color: #d7dfeb; font-size: 11px; font-weight: 700; cursor: pointer; transition: .14s
}
.jalali-day:hover { background: rgba(200,241,105,.14); color: #fff }
.jalali-day.is-today { border-color: rgba(200,241,105,.4) }
.jalali-day.is-selected { background: linear-gradient(135deg,#a9d94a,#a9d94a); color: #11160c }
.jalali-day.is-blank { pointer-events: none }
.jalali-foot { display: flex; justify-content: space-between; margin-top: 10px }
.jalali-time { display: flex; align-items: center; gap: 8px; margin-top: 10px; padding: 7px 9px; border: 1px solid rgba(190,205,225,.12); border-radius: 9px; background: rgba(255,255,255,.03) }
.jalali-time-label { font-size: 10.5px; font-weight: 700; color: #8b98a9 }
.jalali-time-input { flex: 1; border: 0; background: transparent; color: #e8eef7; font-family: inherit; font-size: 12px; color-scheme: dark }
.jalali-pop-enter-active, .jalali-pop-leave-active { transition: opacity .14s, transform .14s }
.jalali-pop-enter-from, .jalali-pop-leave-to { opacity: 0; transform: translateY(-5px) }
</style>
