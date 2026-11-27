<template>
  <section class="not-found-scene">
    <span class="nf-orb nf-orb-a" aria-hidden="true"></span>
    <span class="nf-orb nf-orb-b" aria-hidden="true"></span>
    <span class="nf-grid" aria-hidden="true"></span>
    <div class="container nf-inner" v-reveal>
      <div class="nf-code" aria-hidden="true">
        <span>4</span><span class="nf-zero">0</span><span>4</span>
      </div>
      <span class="eyebrow"><i class="eyebrow-mark" /> {{ $t('PAGE NOT FOUND') }}</span>
      <h1>{{ $t('این مسیر پیدا نشد.') }}</h1>
      <p>{{ $t('ممکن است آدرس تغییر کرده باشد یا صفحه دیگر در دسترس نباشد.') }}</p>
      <div class="nf-actions">
        <RouterLink to="/" class="btn btn-primary">{{ $t('بازگشت به خانه') }} <ArrowLeft /></RouterLink>
        <RouterLink to="/products" class="btn btn-outline">{{ $t('مشاهده محصولات') }}</RouterLink>
      </div>
    </div>
  </section>
</template>
<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { ArrowLeft } from 'lucide-vue-next'
import { vReveal } from '../composables/useReveal'
</script>
<style scoped>
.not-found-scene{position:relative;isolation:isolate;overflow:clip;min-height:72vh;display:flex;align-items:center;padding:110px 0 90px}
.nf-grid{
  position:absolute;inset:0;pointer-events:none;opacity:.5;
  background-image:linear-gradient(rgba(193,209,232,.04) 1px,transparent 1px),linear-gradient(90deg,rgba(193,209,232,.04) 1px,transparent 1px);
  background-size:64px 64px;
  mask-image:radial-gradient(ellipse 60% 60% at 50% 42%,black 25%,transparent 80%);
}
.nf-orb{position:absolute;border-radius:50%;pointer-events:none;filter:blur(2px)}
.nf-orb-a{
  width:440px;height:440px;inset-inline-start:-8%;top:-16%;
  background:radial-gradient(circle,rgba(150,118,235,.26),rgba(150,118,235,.04) 55%,transparent 72%);
  transform:translate3d(calc(var(--mx,0)*34px),calc(var(--page-parallax,0px)*-.2),0);
}
.nf-orb-b{
  width:320px;height:320px;inset-inline-end:-6%;bottom:-30%;
  background:radial-gradient(circle,rgba(121,216,231,.15),transparent 66%);
  transform:translate3d(calc(var(--mx,0)*-24px),calc(var(--page-parallax,0px)*-.12),0);
}
@media (prefers-reduced-motion:reduce){.nf-orb{transform:none!important}}
.nf-inner{position:relative;z-index:1;display:flex;flex-direction:column;align-items:center;text-align:center}
.nf-code{
  display:flex;align-items:center;gap:8px;margin-bottom:18px;
  font-size:clamp(96px,20vw,190px);font-weight:900;letter-spacing:-8px;line-height:1;
  color:transparent;
}
.nf-code span{
  color:rgba(230,225,245,.13);
  text-shadow:0 30px 80px rgba(150,118,235,.25);
  animation:nf-bob 6s ease-in-out infinite;
}
.nf-code .nf-zero{
  background:linear-gradient(150deg,#e2d6ff,#a9d94a 55%,#79d8e7);
  -webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;
  filter:drop-shadow(0 14px 44px rgba(168,135,245,.3));
  animation-delay:-2s;
}
@keyframes nf-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-12px)}}
.nf-inner h1{margin:13px 0 10px;font-size:clamp(26px,4vw,42px);font-weight:900;letter-spacing:-1.4px}
.nf-inner p{max-width:460px;margin:0;color:var(--muted);font-size:12px;line-height:2.1}
.nf-actions{display:flex;align-items:center;gap:11px;flex-wrap:wrap;justify-content:center;margin-top:26px}
@media (max-width:520px){.nf-actions .btn{width:100%;max-width:300px}}
@media (prefers-reduced-motion:reduce){.nf-code span{animation:none!important}}
</style>
