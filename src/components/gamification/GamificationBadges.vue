<template>
  <span v-if="items.length" class="gamification-badges" :class="{ compact }" :aria-label="`${t('نشان‌ها')}: ${items.map(x => x.name).join('، ')}`">
    <span v-for="badge in items" :key="badge.id" class="gamification-badge" :style="{ '--badge-color': badge.color }" :title="badge.name">
      <span class="badge-medal-mini" aria-hidden="true">
        <svg viewBox="0 0 40 46"><path d="M20 2 36 8v13c0 10-6 17-16 23C10 38 4 31 4 21V8L20 2Z"/><path d="m20 10 4 7 8 1-6 6 1.5 8-7.5-4-7.5 4 1.5-8-6-6 8-1 4-7Z" class="mini-gem"/></svg>
        <component :is="badge.icon" :size="compact ? 10 : 12" :stroke-width="2.6"/>
      </span>
      <span v-if="!compact" class="badge-name">{{ badge.name }}</span>
    </span>
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Award, Crown, Heart, MessageCircle, Newspaper, ShoppingBag, Star, Users, Zap, type LucideIcon } from 'lucide-vue-next'
import { locale, t } from '../../i18n'

type BadgeInput = string | { id?: string; badge_id?: string; code?: string; name?: string; name_fa?: string; name_en?: string; color?: string; icon?: string }
const props = withDefaults(defineProps<{ badges?: BadgeInput[]; compact?: boolean }>(), { badges: () => [], compact: true })
const definitions: Record<string, { fa: string; en: string; color: string; icon: LucideIcon }> = {
  'first-purchase': { fa: 'اولین قدم', en: 'First purchase', color: '#c8f169', icon: ShoppingBag },
  'thread-starter': { fa: 'آغازگر', en: 'Thread starter', color: '#80c9ff', icon: MessageCircle },
  'community-pillar': { fa: 'ستون کامیونیتی', en: 'Community pillar', color: '#b69aff', icon: Users },
  'helping-hand': { fa: 'دست یاری', en: 'Helping hand', color: '#7ed4b0', icon: Heart },
  'intel-voice': { fa: 'صدای Intel', en: 'Intel voice', color: '#f0bd72', icon: Newspaper },
  critic: { fa: 'نقدگر', en: 'Critic', color: '#ff9eaa', icon: Star },
  'crowd-favorite': { fa: 'محبوب جمع', en: 'Crowd favorite', color: '#ff829a', icon: Heart },
  'big-spender': { fa: 'حامی پروژه', en: 'Project backer', color: '#7ed4b0', icon: Zap },
  'night-owl': { fa: 'شب‌زنده‌دار', en: 'Night owl', color: '#8ed6e7', icon: Zap },
  'streak-7': { fa: 'هفته کامل', en: 'Weekly streak', color: '#e7bd7a', icon: Star },
  'loyal-member': { fa: 'عضو وفادار', en: 'Loyal member', color: '#d5a4ff', icon: Crown },
  'code-hunter': { fa: 'شکارچی کد', en: 'Code hunter', color: '#c8f169', icon: Zap },
  legend: { fa: 'رتبه لجند', en: 'Legend rank', color: '#d5a4ff', icon: Crown },
  rainbow: { fa: 'رتبه لجند', en: 'Legend rank', color: '#d5a4ff', icon: Crown }
}
const iconByKey: Record<string, LucideIcon> = {
  rocket: ShoppingBag, message: MessageCircle, pillar: Users, hands: Heart,
  intel: Newspaper, critic: Star, heart: Heart, wallet: Zap, owl: Zap,
  flame: Star, loyal: Crown, secret: Zap, shopping: ShoppingBag,
  'shopping-bag': ShoppingBag, 'message-circle': MessageCircle, users: Users,
  newspaper: Newspaper, star: Star, crown: Crown, zap: Zap, award: Award
}
const items = computed(() => (Array.isArray(props.badges) ? props.badges : []).map((raw) => {
  const item = typeof raw === 'string' ? { id: raw } : (raw || {})
  const id = String(item.id || item.badge_id || item.code || '')
  const definition = definitions[id] || { fa: item.name_fa || item.name || id, en: item.name_en || item.name || id, color: item.color || '#c8f169', icon: Award }
  const icon = item.icon && typeof item.icon === 'string'
    ? iconByKey[item.icon] || definition.icon
    : definition.icon
  return { id: id || definition.fa, name: locale.value === 'fa' ? (item.name_fa || definition.fa) : (item.name_en || definition.en), color: item.color || definition.color, icon }
}).filter(item => item.id))
</script>

<style scoped>
.gamification-badges{display:inline-flex;align-items:center;gap:7px;flex-wrap:wrap;vertical-align:middle;min-width:0}.gamification-badge{position:relative;display:inline-flex;align-items:center;gap:7px;max-width:100%;min-height:31px;padding:3px 10px 3px 4px;border:1px solid color-mix(in srgb,var(--badge-color) 42%,#ffffff16);border-radius:999px;background:linear-gradient(135deg,color-mix(in srgb,var(--badge-color) 14%,#142131),#0c141e 78%);color:var(--badge-color);line-height:1;box-shadow:inset 0 1px #ffffff12,0 5px 15px #0003}.badge-medal-mini{position:relative;display:grid;place-items:center;flex:none;width:25px;height:28px;color:var(--badge-color);filter:drop-shadow(0 0 5px color-mix(in srgb,var(--badge-color) 45%,transparent))}.badge-medal-mini svg{position:absolute;inset:0;width:100%;height:100%;fill:color-mix(in srgb,var(--badge-color) 26%,#152231);stroke:var(--badge-color);stroke-width:1.2}.badge-medal-mini .mini-gem{fill:var(--badge-color);stroke:#fff9;stroke-width:1}.badge-medal-mini :deep(svg:not(:first-child)){position:relative;inset:auto;width:12px;height:12px;stroke:var(--badge-color)}.badge-name{font-size:9px;font-weight:850;white-space:nowrap}.compact .gamification-badge{width:28px;height:31px;justify-content:center;padding:0;border-radius:10px}.compact .badge-medal-mini{width:23px;height:27px}.compact .badge-name{display:none}
</style>
