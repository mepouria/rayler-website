<template>
  <!--
    Rank insignia v2 - seven operator-style crests (Scout → Legend).
    - Tier is selected by `index` (1..7); the label uses the rank name payload
    - Complexity grows with the tier: pips → wings → crown → orbiting rings
    - No numbers anywhere (the ladder / profile show the crest itself)
  -->
  <span class="rank-insignia" :class="`tier-${tier}`" :title="label" :aria-label="label">
    <svg viewBox="0 0 120 120" aria-hidden="true" class="crest-shell">
      <defs>
        <linearGradient :id="`${uid}-metal`" x1="0" y1="0" x2="1" y2="1"><stop offset="0" class="metal-a"/><stop offset=".5" class="metal-b"/><stop offset="1" class="metal-c"/></linearGradient>
        <linearGradient :id="`${uid}-face`" x1="0" y1="0" x2="0.9" y2="1"><stop offset="0" class="face-a"/><stop offset="1" class="face-b"/></linearGradient>
        <radialGradient :id="`${uid}-core`"><stop offset="0" class="core-a"/><stop offset="1" class="core-b"/></radialGradient>
        <filter :id="`${uid}-glow`" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.6" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>

      <!-- tier 1: scout - single angular pip badge -->
      <g v-if="tier === 1" class="crest-art">
        <path class="crest-plate" :style="{ fill: `url(#${uid}-metal)` }" d="M60 14 96 30v34c0 20-14 34-36 44-22-10-36-24-36-44V30L60 14Z"/>
        <path class="crest-face" :style="{ fill: `url(#${uid}-face)` }" d="M60 22 88 34v28c0 16-11 27-28 35-17-8-28-19-28-35V34L60 22Z"/>
        <path class="crest-pip" :style="{ fill: `url(#${uid}-metal)` , filter:`url(#${uid}-glow)`}" d="M60 38 72 60 60 82 48 60 60 38Z"/>
      </g>

      <!-- tier 2: commando - twin chevrons -->
      <g v-else-if="tier === 2" class="crest-art">
        <path class="crest-plate" :style="{ fill: `url(#${uid}-metal)` }" d="M60 14 96 30v34c0 20-14 34-36 44-22-10-36-24-36-44V30L60 14Z"/>
        <path class="crest-face" :style="{ fill: `url(#${uid}-face)` }" d="M60 22 88 34v28c0 16-11 27-28 35-17-8-28-19-28-35V34L60 22Z"/>
        <path class="crest-pip" :style="{ fill: `url(#${uid}-metal)`, filter:`url(#${uid}-glow)` }" d="M60 34 76 52 60 56 44 52 60 34Z"/>
        <path class="crest-pip dim" :style="{ fill: `url(#${uid}-metal)` }" d="M60 58 74 72 60 86 46 72 60 58Z"/>
      </g>

      <!-- tier 3: ranger - winged pip + hex core -->
      <g v-else-if="tier === 3" class="crest-art">
        <path class="crest-plate" :style="{ fill: `url(#${uid}-metal)` }" d="M60 12 98 29v36c0 21-15 35-38 45-23-10-38-24-38-45V29L60 12Z"/>
        <path class="crest-face" :style="{ fill: `url(#${uid}-face)` }" d="M60 20 90 33v30c0 17-12 29-30 37-18-8-30-20-30-37V33L60 20Z"/>
        <path class="crest-wing" :style="{ stroke: `url(#${uid}-metal)` }" d="M40 56c-10-2-16-9-18-18 9 0 16 4 21 11M80 56c10-2 16-9 18-18-9 0-16 4-21 11"/>
        <path class="crest-pip" :style="{ fill: `url(#${uid}-metal)`, filter:`url(#${uid}-glow)` }" d="M60 40 72 47v14l-12 7-12-7V47l12-7Z"/>
        <circle class="crest-dot" cx="60" cy="54" r="3.5"/>
      </g>

      <!-- tier 4: hunter - crosshair shield + side fins -->
      <g v-else-if="tier === 4" class="crest-art">
        <path class="crest-wing" :style="{ stroke: `url(#${uid}-metal)` }" d="M18 44 4 34l6 24-4 12 24-4M102 44l14-10-6 24 4 12-24-4"/>
        <path class="crest-plate" :style="{ fill: `url(#${uid}-metal)` }" d="M60 12 98 29v36c0 21-15 35-38 45-23-10-38-24-38-45V29L60 12Z"/>
        <path class="crest-face" :style="{ fill: `url(#${uid}-face)` }" d="M60 20 90 33v30c0 17-12 29-30 37-18-8-30-20-30-37V33L60 20Z"/>
        <circle class="crest-ring" cx="60" cy="56" r="17" :style="{ stroke: `url(#${uid}-metal)` }"/>
        <path class="crest-pip" :style="{ fill: `url(#${uid}-metal)`, filter:`url(#${uid}-glow)` }" d="M60 44l3.4 8.6L72 56l-8.6 3.4L60 68l-3.4-8.6L48 56l8.6-3.4L60 44Z"/>
        <path class="crest-line" d="M60 33v9M60 70v9M38 56h9M73 56h9"/>
      </g>

      <!-- tier 5: phantom - spectral orbit + wisp trail -->
      <g v-else-if="tier === 5" class="crest-art">
        <g class="crest-orbit"><path class="crest-orbit-ring" d="M60 8a52 52 0 0 1 0 104 52 52 0 0 1 0-104Z" transform="rotate(-24 60 60) scale(.92) translate(5 5)"/></g>
        <path class="crest-plate" :style="{ fill: `url(#${uid}-metal)` }" d="M60 14 96 30v34c0 20-14 34-36 44-22-10-36-24-36-44V30L60 14Z"/>
        <path class="crest-face" :style="{ fill: `url(#${uid}-face)` }" d="M60 22 88 34v28c0 16-11 27-28 35-17-8-28-19-28-35V34L60 22Z"/>
        <path class="crest-wisp" :style="{ stroke: `url(#${uid}-metal)` }" d="M44 66c-2-12 6-20 16-20 8 0 13 5 13 11 0 7-6 9-11 9"/>
        <circle class="crest-dot" cx="60" cy="47" r="3"/>
        <circle class="crest-dot dim" cx="44" cy="66" r="2.2"/>
        <path class="crest-pip" :style="{ fill: `url(#${uid}-core)`, filter:`url(#${uid}-glow)` }" d="M60 58l6 9-6 12-6-12 6-9Z"/>
      </g>

      <!-- tier 6: raven - winged blades + twin sparks -->
      <g v-else-if="tier === 6" class="crest-art">
        <path class="crest-wing big" :style="{ stroke: `url(#${uid}-metal)` }" d="M26 40 8 26l8 26-6 14 30-6 12-8M94 40l18-14-8 26 6 14-30-6-12-8"/>
        <path class="crest-plate" :style="{ fill: `url(#${uid}-metal)` }" d="M60 12 98 29v36c0 21-15 35-38 45-23-10-38-24-38-45V29L60 12Z"/>
        <path class="crest-face" :style="{ fill: `url(#${uid}-face)` }" d="M60 20 90 33v30c0 17-12 29-30 37-18-8-30-20-30-37V33L60 20Z"/>
        <path class="crest-blade" :style="{ fill: `url(#${uid}-metal)` }" d="M46 52l10 26-14 6-4-20 8-12ZM74 52 64 78l14 6 4-20-8-12Z"/>
        <path class="crest-pip" :style="{ fill: `url(#${uid}-core)`, filter:`url(#${uid}-glow)` }" d="M60 36l7 11-7 15-7-15 7-11Z"/>
        <circle class="crest-spark" cx="34" cy="30" r="2.4"/><circle class="crest-spark d2" cx="88" cy="34" r="2"/>
      </g>

      <!-- tier 7: legend - the full insignia: crown + wings + orbiting rings + core -->
      <g v-else class="crest-art crest-legend">
        <g class="crest-orbit slow"><ellipse class="crest-orbit-ring" cx="60" cy="60" rx="50" ry="20" :style="{ stroke: `url(#${uid}-metal)` }"/></g>
        <g class="crest-orbit reverse"><ellipse class="crest-orbit-ring" cx="60" cy="60" rx="46" ry="26" :style="{ stroke: `url(#${uid}-metal)` }"/></g>
        <path class="crest-wing big" :style="{ stroke: `url(#${uid}-metal)` }" d="M22 38 2 24l10 28-6 16 32-6 12-10M98 38l20-14-10 28 6 16-32-6-12-10"/>
        <path class="crest-plate" :style="{ fill: `url(#${uid}-metal)` }" d="M60 14 98 31v34c0 21-15 36-38 46-23-10-38-25-38-46V31L60 14Z"/>
        <path class="crest-face" :style="{ fill: `url(#${uid}-face)` }" d="M60 22 90 35v30c0 17-12 30-30 38-18-8-30-21-30-38V35L60 22Z"/>
        <path class="crest-crown" :style="{ fill: `url(#${uid}-metal)`, filter:`url(#${uid}-glow)` }" d="M44 40h32l-5 12H49l-5-12Z"/>
        <path class="crest-pip" :style="{ fill: `url(#${uid}-core)` }" d="M60 46l8 12-8 16-8-16 8-12Z"/>
        <circle class="crest-core-glow" cx="60" cy="58" r="6"/>
        <circle class="crest-spark" cx="30" cy="26" r="2.6"/><circle class="crest-spark d2" cx="92" cy="30" r="2.2"/><circle class="crest-spark d3" cx="60" cy="8" r="2"/>
      </g>
    </svg>
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const uid = `rayler-crest-${Math.random().toString(36).slice(2, 11)}`
const props = withDefaults(defineProps<{ rank?: string; index?: number | string; level?: number | string }>(), { rank: '', index: 1, level: 1 })

/** Map legacy keys/names (pre-rebalance) onto the seven tiers. */
const legacy = computed(() => {
  const value = String(props.rank || '').toLowerCase()
  if (value.includes('legend') || value.includes('افسانه') || value.includes('لجند') || value.includes('اسطوره')) return 7
  if (value.includes('champion') || value.includes('قهرمان') || value.includes('raven') || value.includes('ریون')) return 6
  if (value.includes('diamond') || value.includes('الماس') || value.includes('phantom') || value.includes('شبح') || value.includes('فانتوم')) return 5
  if (value.includes('gold') || value.includes('طلایی') || value.includes('elite') || value.includes('نخبه')) return 4
  if (value.includes('silver') || value.includes('نقره') || value.includes('veteran') || value.includes('کهنه')) return 3
  if (value.includes('bronze') || value.includes('برنز') || value.includes('specialist') || value.includes('متخصص') || value.includes('operator') || value.includes('اپراتور')) return 2
  return 1
})

const tier = computed(() => {
  const idx = Number(props.index)
  return Number.isFinite(idx) && idx >= 1 && idx <= 7 ? idx : legacy.value
})
const label = computed(() => `${props.rank || 'Scout'}`)
</script>

<style scoped>
.metal-a{stop-color:var(--metal-a)}.metal-b{stop-color:var(--metal-b)}.metal-c{stop-color:var(--metal-c)}
.face-a{stop-color:var(--face-a)}.face-b{stop-color:var(--face-b)}
.core-a{stop-color:#fff;stop-opacity:.95}.core-b{stop-color:var(--gem-b)}

.rank-insignia{position:relative;display:grid;place-items:center;width:104px;height:104px;flex:none;isolation:isolate;filter:drop-shadow(0 10px 18px #000a);
  --metal-a:#eef4fa;--metal-b:#8295a8;--metal-c:#34485d;--face-a:#34495e;--face-b:#111d2a;--gem-b:#819ebd;color:#eaf3fc}
.crest-shell{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.crest-plate{stroke:#ffffff5e;stroke-width:1.4}
.crest-face{stroke:#ffffff5e;stroke-width:1.2}
.crest-pip{stroke:#ffffff99;stroke-width:1}.crest-pip.dim{opacity:.55}
.crest-wing{fill:none;stroke-width:4.6;stroke-linecap:round;stroke-linejoin:round}
.crest-wing.big{stroke-width:5.4}
.crest-ring{fill:none;stroke-width:2.4}
.crest-line{fill:none;stroke:#ffffff8c;stroke-width:1.6;stroke-linecap:round}
.crest-dot{fill:#fff}.crest-dot.dim{opacity:.6}
.crest-blade{stroke:#ffffff70;stroke-width:1}
.crest-wisp{fill:none;stroke-width:3;stroke-linecap:round}
.crown-none{}
.crest-crown{stroke:#ffffff85;stroke-width:1.1}
.crest-core-glow{fill:var(--metal-a);opacity:.28;animation:rc-breathe 3s ease-in-out infinite}
.crest-orbit-ring{fill:none;stroke-width:1.5;stroke-dasharray:5 9;opacity:.55}
.crest-orbit{transform-origin:60px 60px;animation:rc-spin 9s linear infinite}
.crest-orbit.reverse{animation:rc-spin 12s linear infinite reverse}
.crest-orbit.slow{animation:rc-spin 16s linear infinite}
.crest-spark{fill:var(--metal-a);animation:rc-spark 2.8s ease-in-out infinite}
.crest-spark.d2{animation-delay:.9s}.crest-spark.d3{animation-delay:1.7s}
@keyframes rc-spin{to{transform:rotate(360deg)}}
@keyframes rc-spark{0%,100%{opacity:.25;transform:scale(.7)}50%{opacity:1;transform:scale(1.2)}}
@keyframes rc-breathe{0%,100%{opacity:.16;transform:scale(.92)}50%{opacity:.4;transform:scale(1.08)}}

/* scout - steel */
.tier-1{--metal-a:#eef4fa;--metal-b:#8295a8;--metal-c:#34485d;--face-a:#34495e;--face-b:#111d2a;--gem-b:#819ebd}
/* commando - cold steel */
.tier-2{--metal-a:#f1f5f8;--metal-b:#a6b5c2;--metal-c:#526578;--face-a:#435568;--face-b:#182533;--gem-b:#c2d0db;filter:drop-shadow(0 0 8px #a6b5c226) drop-shadow(0 10px 18px #000a)}
/* ranger - muted field steel */
.tier-3{--metal-a:#e8f0ec;--metal-b:#9ab9aa;--metal-c:#456a5a;--face-a:#315344;--face-b:#10271e;--gem-b:#b1d0bf;filter:drop-shadow(0 0 10px #9ab9aa30) drop-shadow(0 10px 18px #000a)}
/* hunter - amber */
.tier-4{--metal-a:#fff4d6;--metal-b:#e7bd7a;--metal-c:#7a5218;--face-a:#87631f;--face-b:#2f210d;--gem-b:#f2c264;filter:drop-shadow(0 0 12px #e7b13b48) drop-shadow(0 10px 18px #000a)}
/* phantom - gold/amber elite */
.tier-5{--metal-a:#fffbe8;--metal-b:#d7a84c;--metal-c:#6d4b12;--face-a:#8a6a1c;--face-b:#2c2008;--gem-b:#ffd87a;filter:drop-shadow(0 0 14px #d7a84c5c) drop-shadow(0 10px 18px #000a)}
/* raven - gunmetal */
.tier-6{--metal-a:#f0f2f4;--metal-b:#8796a7;--metal-c:#303c4b;--face-a:#273544;--face-b:#0b1119;--gem-b:#d5dde5;filter:drop-shadow(0 0 16px #8796a738) drop-shadow(0 10px 18px #000a)}
/* legend - obsidian and imperial platinum */
.tier-7{--metal-a:#fff9e8;--metal-b:#d8c79d;--metal-c:#65512b;--face-a:#59451f;--face-b:#17130b;--gem-b:#fff1c4;filter:drop-shadow(0 0 20px #d8c79d70) drop-shadow(0 0 42px #a98a4a32) drop-shadow(0 12px 20px #000a)}

@media(max-width:650px){.rank-insignia{width:84px;height:84px}}
@media(prefers-reduced-motion:reduce){.rank-insignia *{animation:none!important}}
</style>
