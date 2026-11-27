<template>
  <div class="backdrop-fx" aria-hidden="true">
    <div class="bf-grid" />
    <div class="bf-glow bf-glow-a" />
    <div class="bf-glow bf-glow-b" />
    <div class="bf-points" />
  </div>
</template>

<style scoped>
/* Static background only: no canvas, animation loop, blur filter or blend pass. */
.backdrop-fx{position:fixed;inset:0;z-index:0;pointer-events:none;overflow:hidden;background:radial-gradient(ellipse at 13% 8%,rgba(132,102,222,.075),transparent 36%),radial-gradient(ellipse at 88% 36%,rgba(91,190,177,.035),transparent 32%)}
.bf-grid{position:absolute;inset:0;opacity:.18;background-image:linear-gradient(rgba(177,169,218,.045) 1px,transparent 1px),linear-gradient(90deg,rgba(177,169,218,.045) 1px,transparent 1px);background-size:72px 72px;mask-image:radial-gradient(ellipse at 50% 46%,#000 4%,transparent 82%)}
.bf-glow{position:absolute;width:min(42vw,520px);aspect-ratio:1;border-radius:50%;filter:none}
.bf-glow-a{top:-22%;inset-inline-start:-13%;background:radial-gradient(circle,rgba(126,91,205,.105),transparent 69%)}
.bf-glow-b{right:-15%;bottom:-34%;background:radial-gradient(circle,rgba(118,214,189,.045),transparent 70%)}
.bf-points{position:absolute;inset:0;opacity:.18;background-image:radial-gradient(circle at 12% 23%,rgba(196,179,255,.65) 0 1px,transparent 1.7px),radial-gradient(circle at 79% 18%,rgba(118,214,189,.6) 0 1px,transparent 1.7px),radial-gradient(circle at 68% 76%,rgba(190,171,255,.48) 0 1px,transparent 1.7px),radial-gradient(circle at 31% 83%,rgba(118,214,189,.42) 0 1px,transparent 1.7px)}
@media(max-width:760px){.bf-grid{opacity:.12;background-size:58px 58px}.bf-glow{width:70vw;opacity:.72}.bf-points{opacity:.12}}
@media(prefers-reduced-motion:reduce){.bf-grid,.bf-glow,.bf-points{transition:none}}
</style>
