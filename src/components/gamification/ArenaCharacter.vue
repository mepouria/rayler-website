<template>
  <!--
    Arena companion characters v2 - gamer-styled animated pets with a small
    "scenario" loop (idle -> move -> emote) instead of a single looping bob.
    drone | wisp | mech | dragonling
  -->
  <div class="arena-character" :class="`arena-character-${key}`" aria-hidden="true">
    <!-- drone: recon drone - patrols, scans, rolls -->
    <svg v-if="key === 'drone'" viewBox="0 0 72 72" fill="none">
      <ellipse class="ac-shadow" cx="36" cy="63" rx="14" ry="3.5" fill="rgba(0,0,0,.45)"/>
      <g class="ac-drone">
        <g class="ac-drone-tilt">
          <rect x="25" y="27" width="22" height="13" rx="6" fill="#1d2b3a" stroke="#8ed6e7" stroke-width="1.6"/>
          <rect x="28" y="30" width="16" height="5" rx="2.5" fill="#0b1420"/>
          <circle cx="33" cy="32.5" r="1.9" fill="#8ed6e7" class="ac-blink"/>
          <circle cx="40" cy="32.5" r="1.9" fill="#c8f169" class="ac-blink ac-d2"/>
          <path class="ac-visor-glint" d="M29 31h6" stroke="#ffffff88" stroke-width="1" stroke-linecap="round"/>
          <line x1="25" y1="30" x2="15" y2="21" stroke="#8ed6e7" stroke-width="1.6"/>
          <line x1="47" y1="30" x2="57" y2="21" stroke="#8ed6e7" stroke-width="1.6"/>
          <g class="ac-rotor ac-rotor-l"><ellipse cx="13" cy="19" rx="10" ry="2.2" fill="#8ed6e7" opacity=".7"/><ellipse cx="13" cy="19" rx="4" ry="1" fill="#fff" opacity=".8"/></g>
          <g class="ac-rotor ac-rotor-r"><ellipse cx="59" cy="19" rx="10" ry="2.2" fill="#8ed6e7" opacity=".7"/><ellipse cx="59" cy="19" rx="4" ry="1" fill="#fff" opacity=".8"/></g>
          <path class="ac-scan" d="M36 41 L26 57 M36 41 L46 57" stroke="#c8f169" stroke-width="1.1"/>
          <path class="ac-thrust" d="M33 42 L33 50 M39 42 L39 50" stroke="#8ed6e7" stroke-width="1.4" stroke-linecap="round" opacity=".5"/>
        </g>
      </g>
    </svg>

    <!-- wisp: arcade spirit - floats, spins, throws sparks -->
    <svg v-else-if="key === 'wisp'" viewBox="0 0 72 72" fill="none">
      <ellipse class="ac-shadow" cx="36" cy="63" rx="11" ry="3" fill="rgba(0,0,0,.4)"/>
      <g class="ac-wisp">
        <g class="ac-wisp-bob">
          <path class="ac-wisp-tail" d="M36 44c-5 6-2 12 1 15M40 44c3 5 2 9 0 12" stroke="#af8bfa" stroke-width="1.4" stroke-linecap="round" opacity=".6"/>
          <circle cx="36" cy="32" r="13" fill="rgba(175,139,250,.16)" stroke="#af8bfa" stroke-width="1.5"/>
          <path class="ac-wisp-crest" d="M36 17l3 6-3 3-3-3 3-6Z" fill="#c8f169"/>
          <circle cx="31" cy="29" r="2.3" fill="#e9defc"/><circle cx="41" cy="29" r="2.3" fill="#e9defc"/>
          <circle cx="31" cy="29" r="1" fill="#2b1d4a"/><circle cx="41" cy="29" r="1" fill="#2b1d4a"/>
          <path class="ac-wisp-smile" d="M32 36 Q36 39.5 40 36" stroke="#e9defc" stroke-width="1.6" stroke-linecap="round"/>
        </g>
        <circle class="ac-spark" cx="18" cy="22" r="2.2" fill="#c8f169"/>
        <circle class="ac-spark ac-d2" cx="55" cy="18" r="1.8" fill="#8ed6e7"/>
        <circle class="ac-spark ac-d3" cx="58" cy="40" r="1.5" fill="#af8bfa"/>
      </g>
    </svg>

    <!-- mech: compact battle mech - stomps, scans, fires -->
    <svg v-else-if="key === 'mech'" viewBox="0 0 72 72" fill="none">
      <ellipse class="ac-shadow" cx="36" cy="63" rx="15" ry="3.5" fill="rgba(0,0,0,.45)"/>
      <g class="ac-mech">
        <g class="ac-mech-body">
          <rect x="23" y="17" width="26" height="19" rx="6" fill="#1f2b39" stroke="#e7bd7a" stroke-width="1.6"/>
          <rect x="28" y="22" width="16" height="7" rx="3" fill="#0b131d"/>
          <line class="ac-mech-eye" x1="29" y1="25.5" x2="43" y2="25.5" stroke="#c8f169" stroke-width="1.6" stroke-linecap="round"/>
          <path class="ac-mech-horn" d="M45 17l4-5 2 3-3 3" fill="#e7bd7a"/>
          <rect x="18" y="37" width="11" height="15" rx="4" fill="#182330" stroke="#e7bd7a" stroke-width="1.3"/>
          <g class="ac-mech-arm-r">
            <rect x="43" y="37" width="11" height="15" rx="4" fill="#182330" stroke="#e7bd7a" stroke-width="1.3"/>
            <rect x="45.5" y="33" width="6" height="6" rx="2" fill="#0b131d" stroke="#c8f169" stroke-width="1"/>
          </g>
          <circle class="ac-muzzle" cx="48.5" cy="33" r="3" fill="#c8f169"/>
          <rect x="25" y="53" width="9" height="9" rx="3" fill="#1f2b39" stroke="#e7bd7a" stroke-width="1.2"/>
          <rect x="38" y="53" width="9" height="9" rx="3" fill="#1f2b39" stroke="#e7bd7a" stroke-width="1.2"/>
          <g class="ac-mech-antenna"><line x1="26" y1="17" x2="22" y2="9" stroke="#e7bd7a" stroke-width="1.4"/><circle cx="21.5" cy="8" r="1.9" fill="#c8f169" class="ac-blink"/></g>
        </g>
      </g>
    </svg>

    <!-- dragonling: mini dragon - hovers, flaps, puffs fire -->
    <svg v-else-if="key === 'dragonling'" viewBox="0 0 72 72" fill="none">
      <ellipse class="ac-shadow" cx="36" cy="63" rx="13" ry="3" fill="rgba(0,0,0,.4)"/>
      <g class="ac-dragon">
        <g class="ac-dragon-bob">
          <path class="ac-dragon-wing-l" d="M30 28 Q14 17 10 30 Q19 33 30 37 Z" fill="rgba(237,139,201,.32)" stroke="#ed8bc9" stroke-width="1.3"/>
          <path class="ac-dragon-wing-r" d="M42 28 Q58 17 62 30 Q53 33 42 37 Z" fill="rgba(237,139,201,.32)" stroke="#ed8bc9" stroke-width="1.3"/>
          <ellipse cx="36" cy="34" rx="9.5" ry="12.5" fill="#241a26" stroke="#ed8bc9" stroke-width="1.5"/>
          <path class="ac-dragon-horn" d="M32 22l-1.5-5M40 22l1.5-5" stroke="#ed8bc9" stroke-width="1.3" stroke-linecap="round"/>
          <circle cx="32.5" cy="28" r="1.9" fill="#ffd7ef"/><circle cx="39.5" cy="28" r="1.9" fill="#ffd7ef"/>
          <circle cx="32.5" cy="28" r=".8" fill="#5c1f3d"/><circle cx="39.5" cy="28" r=".8" fill="#5c1f3d"/>
          <path d="M33 40 Q36 43 39 40" stroke="#ffd7ef" stroke-width="1.3" stroke-linecap="round"/>
          <path class="ac-dragon-tail" d="M36 46 Q35 53 39 57" stroke="#ed8bc9" stroke-width="1.6" stroke-linecap="round" fill="none"/>
          <g class="ac-fire"><path d="M42 44 q5 3 8 1 q-2 4 -8 3 Z" fill="#c8f169" opacity=".9"/><path d="M42 44 q6 1 9 -2 q-1 5 -9 5 Z" fill="#8ed6e7" opacity=".55"/></g>
        </g>
        <circle class="ac-spark" cx="16" cy="16" r="1.7" fill="#c8f169"/>
        <circle class="ac-spark ac-d2" cx="57" cy="15" r="1.4" fill="#ed8bc9"/>
      </g>
    </svg>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ characterKey?: string | null }>()

const key = computed(() => {
  const value = String(props.characterKey || '').trim()
  return ['drone', 'wisp', 'mech', 'dragonling'].includes(value) ? value : ''
})
</script>

<style scoped>
.arena-character{width:72px;height:72px;pointer-events:none;flex:none}
.arena-character svg{width:100%;height:100%;overflow:visible}
.ac-shadow{transform-origin:36px 63px;animation:ac-shadow 3.4s ease-in-out infinite}
@keyframes ac-shadow{0%,100%{transform:scaleX(1);opacity:.45}50%{transform:scaleX(.8);opacity:.28}}

/* shared blink + sparks */
.ac-blink{animation:ac-blink 1.7s ease-in-out infinite}
.ac-d2{animation-delay:.8s}.ac-d3{animation-delay:1.5s}
@keyframes ac-blink{0%,92%,100%{opacity:1}96%{opacity:.1}}
.ac-spark{animation:ac-spark 2.6s ease-in-out infinite}
@keyframes ac-spark{0%,100%{opacity:.2;transform:scale(.7)}50%{opacity:1;transform:scale(1.25)}}

/* drone: patrol + roll scenario (8s cycle) */
.ac-drone{transform-origin:36px 34px;animation:ac-patrol 8s ease-in-out infinite}
@keyframes ac-patrol{
  0%{transform:translate(0,0) rotate(0)}
  18%{transform:translate(0,-5px) rotate(0)}
  40%{transform:translate(10px,-3px) rotate(4deg)}
  58%{transform:translate(-8px,-6px) rotate(-5deg)}
  78%{transform:translate(0,-4px) rotate(360deg)}
  100%{transform:translate(0,0) rotate(360deg)}
}
.ac-rotor{transform-origin:center;animation:ac-rotor .32s linear infinite}
.ac-rotor-r{animation-duration:.27s}
@keyframes ac-rotor{from{transform:scaleX(1)}50%{transform:scaleX(.3)}to{transform:scaleX(1)}}
.ac-scan{animation:ac-scan 2.2s ease-in-out infinite}
@keyframes ac-scan{0%,100%{opacity:.12}50%{opacity:.8}}
.ac-thrust{animation:ac-thrust 8s ease-in-out infinite}
@keyframes ac-thrust{0%,20%,80%,100%{opacity:.45}50%{opacity:.05}}
.ac-visor-glint{animation:ac-glint 3.6s linear infinite}
@keyframes ac-glint{0%,86%,100%{opacity:0;transform:translateX(-4px)}92%{opacity:.9;transform:translateX(3px)}}

/* wisp: bob + spin + tail wave (7s cycle) */
.ac-wisp-bob{transform-origin:36px 32px;animation:ac-wisp-live 7s ease-in-out infinite}
@keyframes ac-wisp-live{
  0%{transform:translateY(0) rotate(0)}
  22%{transform:translateY(-6px) rotate(-3deg)}
  45%{transform:translateY(-2px) rotate(0)}
  60%{transform:translateY(-7px) rotate(360deg)}
  80%{transform:translateY(-3px) rotate(360deg)}
  100%{transform:translateY(0) rotate(360deg)}
}
.ac-wisp-tail{transform-origin:36px 44px;animation:ac-tail 2.4s ease-in-out infinite}
@keyframes ac-tail{0%,100%{transform:translateX(0)}50%{transform:translateX(2.5px)}}
.ac-wisp-smile{animation:ac-smile 5s ease-in-out infinite}
@keyframes ac-smile{0%,70%,100%{opacity:1}80%{opacity:.2}}

/* mech: stomp + eye sweep + fire burst (9s cycle) */
.ac-mech-body{transform-origin:36px 58px;animation:ac-stomp 9s ease-in-out infinite}
@keyframes ac-stomp{
  0%,100%{transform:translateY(0)}
  30%{transform:translateY(-2.5px)}
  46%{transform:translateY(1.5px)}
  62%{transform:translateY(-2px)}
}
.ac-mech-eye{animation:ac-eye 3.2s ease-in-out infinite}
@keyframes ac-eye{0%,100%{transform:translateX(0)}50%{transform:translateX(3px)}}
.ac-mech-arm-r{transform-origin:48px 40px;animation:ac-arm 9s ease-in-out infinite}
@keyframes ac-arm{0%,55%,100%{transform:rotate(0)}66%{transform:rotate(-38deg)}72%{transform:rotate(-30deg)}80%{transform:rotate(-36deg)}}
.ac-muzzle{transform-origin:48px 33px;opacity:0;animation:ac-muzzle 9s linear infinite}
@keyframes ac-muzzle{0%,70%,78%,100%{opacity:0}72%{opacity:1;transform:scale(1.7)}74%{opacity:.6;transform:scale(1.1)}76%{opacity:.9;transform:scale(1.5)}}
.ac-mech-antenna{transform-origin:26px 17px;animation:ac-antenna 3.4s ease-in-out infinite}
@keyframes ac-antenna{0%,100%{transform:rotate(-5deg)}50%{transform:rotate(6deg)}}

/* dragonling: hover + flap + fire puff (6.5s cycle) */
.ac-dragon-bob{transform-origin:36px 34px;animation:ac-dragon-live 6.5s ease-in-out infinite}
@keyframes ac-dragon-live{
  0%{transform:translate(0,0) rotate(0)}
  25%{transform:translate(4px,-6px) rotate(2deg)}
  50%{transform:translate(-3px,-3px) rotate(-2deg)}
  70%{transform:translate(0,-5px) rotate(0)}
  100%{transform:translate(0,0) rotate(0)}
}
.ac-dragon-wing-l{transform-origin:36px 33px;animation:ac-flap-l .85s ease-in-out infinite}
.ac-dragon-wing-r{transform-origin:36px 33px;animation:ac-flap-r .85s ease-in-out infinite}
@keyframes ac-flap-l{0%,100%{transform:rotate(0)}50%{transform:rotate(-17deg)}}
@keyframes ac-flap-r{0%,100%{transform:rotate(0)}50%{transform:rotate(17deg)}}
.ac-dragon-tail{transform-origin:36px 46px;animation:ac-tail 2s ease-in-out infinite}
.ac-fire{opacity:0;transform-origin:42px 44px;animation:ac-fire 6.5s linear infinite}
@keyframes ac-fire{0%,74%,86%,100%{opacity:0;transform:scale(.6)}80%{opacity:1;transform:scale(1.15)}}

@media (prefers-reduced-motion:reduce){
  .arena-character *{animation:none!important}
}
</style>
