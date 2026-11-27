<template>
  <div class="badge-armory" :class="{ compact: props.compact }">
    <article
      v-for="(badge, index) in props.badges"
      :key="badge.id || badge.code || index"
      class="badge-medal-card"
      :style="{ '--badge-accent': badge.color || '#c8f169', '--badge-index': index }"
      :title="badge.equipped ? t('نمایش در پروفایل') : t('نشان کسب‌شده')"
    >
      <div class="medal-stage">
        <span class="medal-wing medal-wing-left"/>
        <span class="medal-wing medal-wing-right"/>
        <svg class="medal-shield" viewBox="0 0 92 104" aria-hidden="true">
          <defs>
            <linearGradient :id="`medal-metal-${uid}-${index}`" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stop-color="#ffffff" stop-opacity=".86"/>
              <stop offset=".34" :stop-color="badge.color || '#c8f169'"/>
              <stop offset="1" stop-color="#17202b"/>
            </linearGradient>
            <linearGradient :id="`medal-face-${uid}-${index}`" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stop-color="#273749"/>
              <stop offset="1" stop-color="#0b111b"/>
            </linearGradient>
            <filter :id="`medal-glow-${uid}-${index}`" x="-60%" y="-60%" width="220%" height="220%">
              <feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
            </filter>
          </defs>
          <path d="M46 4 82 18v30c0 24-13 40-36 52C23 88 10 72 10 48V18L46 4Z" :fill="`url(#medal-metal-${uid}-${index})`" stroke="#ffffff8a" stroke-width="1.2"/>
          <path d="M46 11 75 22v25c0 20-10 33-29 44-19-11-29-24-29-44V22l29-11Z" :fill="`url(#medal-face-${uid}-${index})`" stroke="#ffffff52" stroke-width="1.1"/>
          <path d="M46 18 67 27v20c0 16-7 27-21 36-14-9-21-20-21-36V27l21-9Z" fill="none" stroke="#ffffff2d" stroke-width="1"/>
          <path d="M22 46c-8-8-8-19-2-27m50 27c8-8 8-19 2-27M22 52l-6 3m8 4-5 5m51-12 6 3m-8 4 5 5" fill="none" stroke="#ffffff8b" stroke-width="2" stroke-linecap="round"/>
          <path d="m46 28 6 12 13 2-9.5 9.2L57.8 64 46 57.8 34.2 64l2.3-12.8L27 42l13-2 6-12Z" :fill="badge.color || '#c8f169'" stroke="#ffffffb8" stroke-width="1.2" :filter="`url(#medal-glow-${uid}-${index})`"/>
          <path d="m46 28 0 30m-9.5-16 19 0" stroke="#ffffffaa" stroke-width="1.2"/>
          <path d="M32 91h28l-4 8H36l-4-8Z" :fill="badge.color || '#c8f169'" stroke="#ffffff6b"/>
        </svg>
        <span class="medal-icon"><component :is="iconFor(badge.icon)" :size="props.compact ? 15 : 19" :stroke-width="2.4"/></span>
        <span v-if="badge.equipped" class="medal-equipped"><Check :size="10"/></span>
      </div>
      <div class="medal-copy">
        <small class="medal-overline">{{ badge.equipped ? t('نشان فعال') : t('نشان کسب‌شده') }}</small>
        <b>{{ badgeTitle(badge) }}</b>
        <span v-if="badge.description_fa || badge.description_en" class="medal-description">{{ locale === 'fa' ? (badge.description_fa || badge.description_en) : (badge.description_en || badge.description_fa) }}</span>
        <span v-else class="medal-rarity">{{ badge.equipped ? t('در پروفایل نمایش داده می‌شود') : t('ثبت‌شده در کلکسیون شما') }}</span>
      </div>
      <span class="medal-sheen" aria-hidden="true"/>
    </article>
    <div v-if="!props.badges?.length" class="badge-armory-empty">
      <Award :size="27"/>
      <b>{{ t('کلکسیون شما هنوز خالی است') }}</b>
      <span>{{ t('ماموریت‌ها را کامل کنید و اولین نشان خود را به دست آورید.') }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Award, Check, Crown, Flame, Gamepad2, Gem, Medal, MessageCircle, ShieldCheck, Star, Trophy, Zap } from 'lucide-vue-next'
import { locale, t } from '../i18n'

const props = withDefaults(defineProps<{ badges?: any[]; compact?: boolean }>(), { badges: () => [], compact: false })
const uid = Math.random().toString(36).slice(2, 9)
const iconMap: Record<string, any> = { award: Award, crown: Crown, flame: Flame, gamepad: Gamepad2, gem: Gem, medal: Medal, message: MessageCircle, shield: ShieldCheck, star: Star, trophy: Trophy, zap: Zap }
function iconFor(value: unknown) {
  const key = String(value || '').toLowerCase().replace(/[^a-z]/g, '')
  return iconMap[key] || Award
}
function badgeTitle(badge: any) {
  return String(locale.value === 'fa'
    ? (badge.name_fa || badge.nameFa || badge.name_en || badge.nameEn || t('نشان Rayler'))
    : (badge.name_en || badge.nameEn || badge.name_fa || badge.nameFa || t('Rayler Badge')))
}
</script>

<style scoped>
.badge-armory{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:13px;align-items:stretch}.badge-medal-card{position:relative;isolation:isolate;display:flex;align-items:center;gap:13px;min-width:0;min-height:112px;padding:13px 14px;overflow:hidden;border:1px solid color-mix(in srgb,var(--badge-accent) 33%,#ffffff12);border-radius:17px;background:radial-gradient(circle at 15% 50%,color-mix(in srgb,var(--badge-accent) 13%,transparent),transparent 42%),linear-gradient(135deg,#172332ed,#0a111bf2 78%);box-shadow:inset 0 1px #ffffff12,0 14px 30px #0003;transition:transform .25s,border-color .25s,box-shadow .25s}.badge-medal-card:hover{transform:translateY(-4px);border-color:color-mix(in srgb,var(--badge-accent) 68%,#ffffff22);box-shadow:inset 0 1px #ffffff18,0 18px 42px #0006,0 0 24px color-mix(in srgb,var(--badge-accent) 12%,transparent)}.badge-medal-card:before{content:"";position:absolute;inset:0;z-index:-1;opacity:.28;background:linear-gradient(115deg,transparent 22%,color-mix(in srgb,var(--badge-accent) 12%,transparent),transparent 74%)}.medal-stage{position:relative;display:grid;place-items:center;flex:0 0 78px;width:78px;height:88px;filter:drop-shadow(0 9px 12px #0008)}.medal-shield{position:absolute;inset:0;width:100%;height:100%;overflow:visible}.medal-wing{position:absolute;top:20px;width:14px;height:39px;border:1px solid color-mix(in srgb,var(--badge-accent) 78%,white);opacity:.7}.medal-wing-left{left:0;clip-path:polygon(100% 0,0 18%,35% 100%,100% 84%);background:linear-gradient(135deg,var(--badge-accent),#263344)}.medal-wing-right{right:0;transform:scaleX(-1);clip-path:polygon(100% 0,0 18%,35% 100%,100% 84%);background:linear-gradient(135deg,var(--badge-accent),#263344)}.medal-icon{position:relative;display:grid;place-items:center;color:var(--badge-accent);filter:drop-shadow(0 0 7px color-mix(in srgb,var(--badge-accent) 55%,transparent));transform:translateY(-1px)}.medal-equipped{position:absolute;right:2px;bottom:10px;display:grid;place-items:center;width:19px;height:19px;border:1px solid #d8ff9c;border-radius:50%;background:#8dbc36;color:#10190a;box-shadow:0 0 13px #a8dd5b88}.medal-copy{display:grid;gap:4px;min-width:0;position:relative;z-index:2}.medal-overline{font:800 8px ui-monospace,monospace;letter-spacing:.12em;color:var(--badge-accent);text-transform:uppercase}.medal-copy b{color:#f3f6fa;font-size:11px;font-weight:900;line-height:1.7}.medal-description,.medal-rarity{color:#91a0b2;font-size:9px;line-height:1.8}.medal-sheen{position:absolute;z-index:1;top:-70%;bottom:-70%;left:-45%;width:27%;transform:rotate(25deg);background:linear-gradient(90deg,transparent,#fff2,transparent);transition:left .85s}.badge-medal-card:hover .medal-sheen{left:130%}.badge-armory-empty{grid-column:1/-1;display:grid;place-items:center;gap:8px;padding:28px 16px;border:1px dashed #ffffff22;border-radius:16px;color:#91a0b2;text-align:center}.badge-armory-empty svg{color:#c8f169}.badge-armory-empty b{color:#e7edf4;font-size:11px}.badge-armory-empty span{font-size:9px}.compact{grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:8px}.compact .badge-medal-card{min-height:80px;padding:8px 9px;gap:8px;border-radius:12px}.compact .medal-stage{width:54px;height:61px;flex-basis:54px}.compact .medal-wing{top:14px;height:27px;width:10px}.compact .medal-copy b{font-size:9px}.compact .medal-overline,.compact .medal-description,.compact .medal-rarity{font-size:7px}@media(prefers-reduced-motion:reduce){.badge-medal-card{transition:none}}
</style>
