<template>
  <RouterLink :to="`/products?game=${encodeURIComponent(game.slug)}`" class="game-card liquid-glass liquid-glass-hover" :style="{ '--game-color': accent }">
    <div class="game-card-art">
      <img v-if="iconUrl && !iconFailed" :src="iconUrl" :alt="name" loading="lazy" class="game-card-icon" @error="iconFailed = true"/>
      <Gamepad2 v-else :size="34" class="game-card-fallback-icon" stroke-width="1.4"/>
      <span v-if="game.productCount" class="game-card-count">{{ game.productCount }}</span>
    </div>
    <div class="game-card-body">
      <strong class="game-card-name">{{ name }}</strong>
      <span v-if="description" class="game-card-desc">{{ description }}</span>
      <span class="game-card-id" dir="ltr">{{ game.slug }}</span>
    </div>
    <span class="game-card-arrow"><ArrowUpLeft :size="15"/></span>
  </RouterLink>
</template>
<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { ArrowUpLeft, Gamepad2 } from 'lucide-vue-next'
import { apiBase } from '../api/client'
import { locale } from '../i18n'

const props = defineProps<{ game: any }>()
const iconFailed = ref(false)
const name = computed(() => {
  const g = props.game
  return locale.value === 'fa' ? (g.name_fa || g.nameFa || g.name_en || g.nameEn) : (g.name_en || g.nameEn || g.name_fa || g.nameFa)
})
const description = computed(() => {
  const g = props.game
  const raw = locale.value === 'fa' ? (g.description_fa || g.descriptionFa) : (g.description_en || g.descriptionEn)
  return typeof raw === 'string' ? raw.trim() : ''
})
const accent = computed(() => String(props.game?.accent_color || props.game?.accentColor || '#c8f169'))
const iconUrl = computed(() => {
  const raw = props.game?.icon_url || props.game?.iconUrl
  if (!raw) return ''
  return /^https?:/i.test(raw) ? raw : `${apiBase}${raw}`
})
</script>
<style scoped>
.game-card{
  position:relative;display:flex;align-items:center;gap:14px;padding:14px;border-radius:16px;
  color:inherit;min-width:0;
}
.game-card-art{
  position:relative;flex:none;display:grid;place-items:center;width:56px;height:56px;
  border:1px solid color-mix(in srgb,var(--game-color) 35%,transparent);border-radius:15px;
  background:
    radial-gradient(circle at 30% 20%,color-mix(in srgb,var(--game-color) 22%,transparent),transparent 60%),
    rgba(10,15,22,.75);
  box-shadow:inset 0 1px 0 rgba(255,255,255,.08),0 10px 24px -14px color-mix(in srgb,var(--game-color) 40%,transparent);
}
.game-card-icon{width:34px;height:34px;object-fit:contain}
.game-card-fallback-icon{color:color-mix(in srgb,var(--game-color) 80%,#fff)}
.game-card-count{
  position:absolute;bottom:-6px;inset-inline-end:-7px;min-width:21px;height:21px;padding:0 6px;
  display:grid;place-items:center;border-radius:8px;border:1px solid rgba(200,241,105,.4);
  background:linear-gradient(135deg,#c8f169,#9fdd3f);color:#171c0b;font-size:10px;font-weight:900;
}
.game-card-body{display:grid;gap:3px;min-width:0;flex:1}
.game-card-name{color:#f0f4e8;font-size:14px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.game-card-desc{color:#93a1b3;font-size:10px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.game-card-id{color:#66788c;font-size:8.5px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:start}
.game-card-arrow{
  flex:none;display:grid;place-items:center;width:30px;height:30px;border:1px solid rgba(190,205,225,.14);
  border-radius:10px;color:#8b98a9;transition:transform .2s,background .2s,color .2s,border-color .2s;
}
.game-card:hover .game-card-arrow{transform:translate(-2px,-2px);background:var(--game-color);border-color:var(--game-color);color:#11170c}
.game-card:hover .game-card-name{color:color-mix(in srgb,var(--game-color) 70%,#fff)}
</style>
