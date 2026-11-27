<template>
  <RouterLink
    to="/cart"
    class="cart-orb"
    :class="{ 'is-loaded': count > 0, 'is-popping': popping }"
    :aria-label="$t('سبد خرید')"
    :title="$t('سبد خرید')"
  >
    <ShoppingBag :size="17" class="cart-orb-icon" />
    <Transition name="cart-badge-pop">
      <span v-if="count > 0" class="cart-orb-count" :key="count">{{ countLabel }}</span>
    </Transition>
    <span class="cart-orb-glow" aria-hidden="true" />
  </RouterLink>
</template>
<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { ShoppingBag } from 'lucide-vue-next'
import { api } from '../api/client'
import { locale } from '../i18n'
import { useAuthStore } from '../stores/auth'
import { useCartStore } from '../stores/cart'
const auth = useAuthStore()
const guestCart = useCartStore()
const count = ref(0)
const popping = ref(false)
let popTimer: ReturnType<typeof setTimeout> | undefined

const countLabel = computed(() =>
  new Intl.NumberFormat(locale.value === 'fa' ? 'fa-IR' : 'en-US').format(count.value))

async function load() {
  // Guests see their local (browser) cart count; members see the server cart.
  if (!auth.isAuthenticated) { count.value = guestCart.count; return }
  try { const cart = await api.get<any>('/v1/cart'); count.value = Number(cart?.count || cart?.items?.length || 0) } catch { count.value = 0 }
}
function onUpdate() { void load() }
watch(count, (value, previous) => {
  if (value > previous) {
    popping.value = true
    if (popTimer) clearTimeout(popTimer)
    popTimer = setTimeout(() => { popping.value = false }, 520)
  }
})
watch(() => auth.isAuthenticated, load)
watch(() => guestCart.count, () => { if (!auth.isAuthenticated) count.value = guestCart.count })
onMounted(() => { void load(); window.addEventListener('rayler:cart-updated', onUpdate) })
onUnmounted(() => { window.removeEventListener('rayler:cart-updated', onUpdate); if (popTimer) clearTimeout(popTimer) })
</script>
<style scoped>
/* Premium glassy icon-button replacing the default-looking text pill */
.cart-orb{
  position:relative;display:grid;place-items:center;width:40px;height:40px;flex:none;
  border:1px solid var(--line-strong);border-radius:12px;
  background:linear-gradient(150deg,rgba(28,34,50,.85),rgba(15,20,30,.92));
  color:#c9d2df;overflow:visible;
  transition:transform .2s cubic-bezier(.34,1.56,.64,1),border-color .2s,box-shadow .2s,color .2s;
}
.cart-orb:hover{
  transform:translateY(-2px);color:#fff;border-color:rgba(200,241,105,.55);
  box-shadow:0 10px 26px rgba(161,207,79,.32),inset 0 0 16px rgba(200,241,105,.08);
}
.cart-orb:focus-visible{outline:2px solid rgba(200,241,105,.8);outline-offset:3px}
.cart-orb-icon{transition:transform .2s}
.cart-orb:hover .cart-orb-icon{transform:rotate(-8deg) scale(1.08)}
.cart-orb.is-popping .cart-orb-icon{animation:cart-wiggle .52s cubic-bezier(.34,1.56,.64,1)}
@keyframes cart-wiggle{
  0%{transform:rotate(0) scale(1)}
  30%{transform:rotate(-13deg) scale(1.22)}
  55%{transform:rotate(9deg) scale(1.08)}
  78%{transform:rotate(-4deg) scale(1.02)}
  100%{transform:rotate(0) scale(1)}
}
.cart-orb-glow{
  position:absolute;inset:-1px;border-radius:inherit;pointer-events:none;opacity:0;
  background:radial-gradient(circle at 50% 130%,rgba(200,241,105,.35),transparent 60%);
  transition:opacity .25s;
}
.cart-orb:hover .cart-orb-glow,.cart-orb.is-loaded:hover .cart-orb-glow{opacity:1}
.cart-orb-count{
  position:absolute;top:-6px;inset-inline-end:-6px;z-index:1;
  display:grid;place-items:center;min-width:18px;height:18px;padding:0 5px;
  border:1px solid rgba(200,241,105,.5);border-radius:999px;
  background:linear-gradient(135deg,#c8f169,#9fdd3f);color:#171c0b;
  font-size:9px;font-weight:900;line-height:1;
  box-shadow:0 4px 12px rgba(200,241,105,.4);
}
.cart-badge-pop-enter-active{transition:transform .4s cubic-bezier(.34,1.8,.64,1),opacity .2s}
.cart-badge-pop-leave-active{transition:transform .18s ease,opacity .18s ease}
.cart-badge-pop-enter-from{transform:scale(.2);opacity:0}
.cart-badge-pop-leave-to{transform:scale(.4);opacity:0}
@media (max-width:520px){.cart-orb{width:37px;height:37px;border-radius:11px}}
</style>
