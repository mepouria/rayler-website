<template>
  <div class="stat-card">
    <div class="stat-icon" :class="tone"><component :is="icon" :size="19"/></div>
    <div class="stat-copy">
      <span>{{ label }}</span>
      <strong>{{ value }}</strong>
      <small v-if="hint">{{ hint }}</small>
    </div>
  </div>
</template>
<script setup lang="ts">
defineProps<{
  label: string
  value: string | number
  hint?: string
  icon: any
  tone?: string
}>()
</script>
