<template>
  <div class="empty-state">
    <div class="empty-icon"><component :is="icon" :size="23"/></div>
    <strong>{{ title }}</strong>
    <p>{{ description }}</p>
    <slot/>
  </div>
</template>
<script setup lang="ts">
withDefaults(defineProps<{
  title: string
  description: string
  icon?: any
}>(), {
  icon: () => null
})
</script>
