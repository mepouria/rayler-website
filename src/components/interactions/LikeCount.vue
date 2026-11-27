<script setup lang="ts">
/**
 * Read-only like count (used in list views where the like action itself is
 * intentionally disabled - only the post detail page allows liking).
 */
import { onMounted, ref, watch } from 'vue'
import { api } from '../../api/client'

const props = defineProps<{ targetType: string; targetId: string | number }>()
const count = ref(0)
const failed = ref(false)

async function load() {
  failed.value = false
  try {
    const data = await api.get<any>(`/v1/interactions/${encodeURIComponent(props.targetType)}/${encodeURIComponent(String(props.targetId))}`)
    count.value = Number(data?.count ?? 0)
  } catch { failed.value = true }
}

onMounted(load)
watch(() => [props.targetType, props.targetId], load)
</script>

<template>
  <span class="like-count">{{ failed ? '—' : new Intl.NumberFormat('fa-IR').format(count) }}</span>
</template>

<style scoped>
.like-count { display: inline-flex; }
</style>
