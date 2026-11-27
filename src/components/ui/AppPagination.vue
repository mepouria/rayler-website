<script setup lang="ts">
/** Professional pagination: numbered pages with ellipsis, per-page size, RTL aware. */
import { computed } from 'vue'
import { ChevronRight, ChevronLeft } from 'lucide-vue-next'
import { t, locale } from '../../i18n'

const props = withDefaults(defineProps<{
  page: number
  size: number
  total: number
  sizes?: number[]
}>(), { sizes: () => [12, 24, 48] })

const emit = defineEmits<{
  (e: 'update:page', value: number): void
  (e: 'update:size', value: number): void
}>()

const isRtl = computed(() => locale.value === 'fa')

const pages = computed(() => {
  const totalPages = Math.max(1, Math.ceil(props.total / props.size))
  const current = Math.min(Math.max(1, props.page + 1), totalPages)
  const result: (number | 'ellipsis')[] = []
  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i++) result.push(i)
    return result
  }
  result.push(1)
  const start = Math.max(2, current - 1)
  const end = Math.min(totalPages - 1, current + 1)
  if (start > 2) result.push('ellipsis')
  for (let i = start; i <= end; i++) result.push(i)
  if (end < totalPages - 1) result.push('ellipsis')
  result.push(totalPages)
  return result
})

const isFirst = computed(() => props.page <= 0)
const isLast = computed(() => (props.page + 1) * props.size >= props.total)

function go(pageNumber: number) {
  emit('update:page', pageNumber - 1)
}

const formattedTotal = computed(() => {
  const localeName = locale.value === 'fa' ? 'fa-IR' : 'en-US'
  return t('{total} مورد', { total: new Intl.NumberFormat(localeName).format(props.total) })
})
</script>

<template>
  <div v-if="total > 0" class="app-pagination">
    <span class="app-pagination-total">{{ formattedTotal }}</span>
    <div class="app-pagination-pages">
      <button type="button" class="page-nav" :disabled="isFirst" :title="t('قبلی')" @click="go(page)">
        <ChevronRight :size="15" v-if="isRtl" />
        <ChevronLeft :size="15" v-else />
      </button>
      <template v-for="(item, index) in pages" :key="`${item}-${index}`">
        <span v-if="item === 'ellipsis'" class="page-ellipsis">…</span>
        <button v-else type="button" class="page-number" :class="{ current: item === page + 1 }" @click="go(item)">{{ item }}</button>
      </template>
      <button type="button" class="page-nav" :disabled="isLast" :title="t('بعدی')" @click="go(page + 2)">
        <ChevronLeft :size="15" v-if="isRtl" />
        <ChevronRight :size="15" v-else />
      </button>
    </div>
    <div v-if="sizes.length > 1" class="app-pagination-size">
      <span>{{ t('تعداد در صفحه') }}</span>
      <select :value="size" @change="emit('update:size', Number(($event.target as HTMLSelectElement).value))">
        <option v-for="option in sizes" :key="option" :value="option">{{ option }}</option>
      </select>
    </div>
  </div>
</template>
