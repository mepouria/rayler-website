<template>
  <div class="section-heading" :class="{'section-heading-center':center}">
    <div>
      <span v-if="eyebrow" class="eyebrow"><i class="eyebrow-mark"/>{{ eyebrow }}</span>
      <h2>{{ title }}</h2>
      <p v-if="description" class="muted">{{ description }}</p>
    </div>
    <slot/>
  </div>
</template>
<script setup lang="ts">
withDefaults(defineProps<{
  title: string
  description?: string
  eyebrow?: string
  center?: boolean
}>(), {
  center: false
})
</script>
