<template>
  <div class="site-shell nova-public">
    <BackdropFX />
    <CompanionCameo />
    <!-- Top-bar ad slot: served by the ads engine; falls back to the default tagline. -->
    <div v-if="topbarAd" class="rl-ad-topbar">
      <span class="rl-ad-badge">{{ $t('تبلیغ') }}</span>
      <span class="rl-ad-topbar-text">{{ topbarAd.text }}</span>
      <a :href="topbarAd.target_url" target="_blank" rel="noopener sponsored" @click="trackTopbarClick">{{ $t('مشاهده') }} <ArrowUpLeft :size="13"/></a>
    </div>
    <div v-else class="nova-announcement"><span class="nova-pulse"></span>{{ $t('فروشگاه رسمی نرم‌افزارهای Rayler') }}<RouterLink to="/products">{{ $t('کشف محصولات') }} <ArrowUpLeft :size="14"/></RouterLink></div>
    <header class="nova-header">
      <div class="nova-header-inner container">
        <RouterLink to="/" class="nova-brand"><span class="nova-brand-mark"><i></i><i></i><i></i></span><span>RAYLER<span>.</span></span></RouterLink>

        <button class="nova-mobile-trigger" type="button" @click="mobileOpen=!mobileOpen" :aria-label="mobileOpen ? $t('بستن منو') : $t('باز کردن منو')" :aria-expanded="mobileOpen" aria-controls="public-mobile-nav"><Menu v-if="!mobileOpen"/><X v-else/></button>

        <nav id="public-mobile-nav" class="nav-clean" :class="{'is-open':mobileOpen}">
          <RouterLink to="/" exact-active-class="nav-current" @click="mobileOpen=false">
            <Home :size="15"/><span>{{ $t('خانه') }}</span>
          </RouterLink>
          <RouterLink to="/products" active-class="nav-current" @click="mobileOpen=false">
            <Package :size="15"/><span>{{ $t('محصولات') }}</span>
          </RouterLink>
          <RouterLink to="/download" active-class="nav-current" @click="mobileOpen=false">
            <Download :size="15"/><span>{{ $t('دانلود لانچر') }}</span>
          </RouterLink>
          <RouterLink to="/intel" active-class="nav-current" @click="mobileOpen=false">
            <Newspaper :size="15"/><span>{{ $t('Intel') }}</span>
          </RouterLink>
          <RouterLink to="/community" active-class="nav-current" @click="mobileOpen=false">
            <MessagesSquare :size="15"/><span>{{ $t('کامیونیتی') }}</span>
          </RouterLink>
          <RouterLink to="/account/support" active-class="nav-current" @click="mobileOpen=false">
            <LifeBuoy :size="15"/><span>{{ $t('پشتیبانی') }}</span>
          </RouterLink>
          <span class="nav-mobile-sep" aria-hidden="true"></span>
          <RouterLink to="/cart" class="nav-mobile-only" active-class="nav-current" @click="mobileOpen=false">
            <ShoppingBag :size="15"/><span>{{ $t('سبد خرید') }}</span>
          </RouterLink>
          <template v-if="auth.isAuthenticated">
            <RouterLink to="/account/overview" class="nav-mobile-only" active-class="nav-current" @click="mobileOpen=false">
              <UserRound :size="15"/><span>{{ $t('حساب من') }}</span>
            </RouterLink>
            <RouterLink v-if="auth.isAdmin" to="/admin/overview" class="nav-mobile-only" active-class="nav-current" @click="mobileOpen=false">
              <ShieldCheck :size="15"/><span>{{ $t('کنسول مدیریت') }}</span>
            </RouterLink>
          </template>
          <template v-else>
            <RouterLink to="/login" class="nav-mobile-only" active-class="nav-current" @click="mobileOpen=false">
              <LogIn :size="15"/><span>{{ $t('ورود') }}</span>
            </RouterLink>
            <RouterLink to="/register" class="nav-mobile-only nav-mobile-register" @click="mobileOpen=false">
              <UserPlus :size="15"/><span>{{ $t('ساخت حساب') }}</span>
            </RouterLink>
          </template>
        </nav>

        <div class="nav-actions">
          <CartBadge class="nav-action-cart"/>
          <NotificationBell v-if="auth.isAuthenticated" class="nav-action-notifications"/>
          <LanguageSwitcher class="nav-action-language"/>
          <template v-if="auth.isAuthenticated">
            <RouterLink to="/admin/overview" v-if="auth.isAdmin" class="nav-admin-link"><ShieldCheck :size="15"/><span>{{ $t('کنسول مدیریت') }}</span></RouterLink>
            <RouterLink to="/account/overview" class="nav-account-btn">
              <span class="nav-avatar" :class="{'has-image':!!avatarUrl}">
                <img v-if="avatarUrl" :src="avatarUrl" alt="" referrerpolicy="no-referrer"/>
                <template v-else>{{ avatarLetter }}</template>
              </span>
              <span class="nav-account-text">{{ $t('حساب من') }}</span>
            </RouterLink>
          </template>
          <template v-else>
            <RouterLink to="/login" class="nav-login-btn"><LogIn :size="15"/>{{ $t('ورود') }}</RouterLink>
            <RouterLink to="/register" class="nav-register-btn"><UserPlus :size="15"/>{{ $t('ساخت حساب') }}</RouterLink>
          </template>
        </div>
      </div>
    </header>
    <main class="site-main"><RouterView/></main>

    <footer class="nova-footer">
      <div class="footer-glow" aria-hidden="true"></div>
      <div class="container nova-footer-main">
        <div class="footer-brand-col">
          <RouterLink to="/" class="nova-brand"><span class="nova-brand-mark"><i></i><i></i><i></i></span><span>RAYLER<span>.</span></span></RouterLink>
          <p class="footer-blurb">{{ $t('بازار نرم‌افزارهای Rayler؛ انتخاب، خرید و مدیریت دسترسی در یک تجربه یکپارچه.') }}</p>
          <div class="footer-status pill-live"><span class="dot"></span>{{ $t('سرویس‌ها فعال') }} · Windows · x64</div>
        </div>

        <div class="footer-col">
          <b>{{ $t('فروشگاه') }}</b>
          <RouterLink to="/products">{{ $t('همه محصولات') }}</RouterLink>
          <RouterLink to="/download">{{ $t('دانلود لانچر') }}</RouterLink>
          <RouterLink to="/community">{{ $t('کامیونیتی') }}</RouterLink>
          <RouterLink to="/intel">{{ $t('Intel') }}</RouterLink>
        </div>

        <div class="footer-col">
          <b>{{ $t('حساب کاربری') }}</b>
          <RouterLink to="/account/orders">{{ $t('سفارش‌های من') }}</RouterLink>
          <RouterLink to="/account/learning">{{ $t('آموزش محصولات') }}</RouterLink>
          <RouterLink to="/account/support">{{ $t('پشتیبانی') }}</RouterLink>
          <RouterLink to="/terms">{{ $t('قوانین و شرایط') }}</RouterLink>
          <RouterLink to="/about">{{ $t('درباره ما و تماس با ما') }}</RouterLink>
        </div>

        <div class="nova-footer-cta liquid-glass">
          <span class="cta-kicker">RAYLER ECOSYSTEM</span>
          <h3>{{ $t('ابزار مناسب کارت را پیدا کن.') }}</h3>
          <p>{{ $t('لایسنس امن، به‌روزرسانی خودکار و پشتیبانی واقعی - همه در یک لانچر.') }}</p>
          <RouterLink to="/products" class="cta-btn">{{ $t('رفتن به فروشگاه') }} <ArrowUpLeft :size="15"/></RouterLink>
        </div>
      </div>
      <div v-if="footerAd" class="rl-ad-topbar rl-ad-footer">
        <span class="rl-ad-badge">{{ $t('تبلیغ') }}</span>
        <span class="rl-ad-topbar-text">{{ footerAd.text }}</span>
        <a :href="footerAd.target_url" target="_blank" rel="noopener sponsored" @click="trackFooterClick">{{ $t('مشاهده') }} <ArrowUpLeft :size="13"/></a>
      </div>
      <div class="container nova-footer-bottom">
        <span>© {{ new Date().getFullYear() }} Rayler · {{ $t('تمامی حقوق محفوظ است.') }}</span>
        <div class="footer-bottom-links">
          <RouterLink to="/advertise" class="footer-ad-link">{{ $t('تبلیغات در Rayler') }}</RouterLink>
          <span class="footer-motto">PLAY SMART · STAY SECURE</span>
        </div>
      </div>
    </footer>

    <LiveChatWidget v-if="auth.isAuthenticated"/>
  </div>
</template>
<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, RouterView, useRoute } from 'vue-router'
import { ArrowUpLeft, Download, Home, LifeBuoy, LogIn, Menu, MessagesSquare, Newspaper, Package, ShieldCheck, ShoppingBag, UserPlus, UserRound, X } from 'lucide-vue-next'
import { useAuthStore } from '../stores/auth'
import LanguageSwitcher from '../components/LanguageSwitcher.vue'
import CartBadge from '../components/CartBadge.vue'
import LiveChatWidget from '../components/LiveChatWidget.vue'
import NotificationBell from '../components/NotificationBell.vue'
import { api, apiBase, endpoints } from '../api/client'
import type { AdCreative } from '../composables/useAds'
import BackdropFX from '../components/backdrop/BackdropFX.vue'
import CompanionCameo from '../components/gamification/CompanionCameo.vue'

const auth = useAuthStore()

// ---- Ads engine: topbar + footer text placements ----
const topbarAd = ref<AdCreative | null>(null)
const footerAd = ref<AdCreative | null>(null)

async function loadPlacementAds() {
  try {
    const data = await api.get<any>(endpoints.ads('topbar'))
    const items: AdCreative[] = Array.isArray(data?.items) ? data.items : []
    topbarAd.value = items[0] || null
  } catch { topbarAd.value = null }
  try {
    const data = await api.get<any>(endpoints.ads('footer'))
    const items: AdCreative[] = Array.isArray(data?.items) ? data.items : []
    footerAd.value = items[0] || null
  } catch { footerAd.value = null }
}
function trackTopbarClick() { if (topbarAd.value) void api.post(endpoints.adClick(topbarAd.value.id), { context_type: 'page' }).catch(() => {}) }
function trackFooterClick() { if (footerAd.value) void api.post(endpoints.adClick(footerAd.value.id), { context_type: 'page' }).catch(() => {}) }
onMounted(loadPlacementAds)

const mobileOpen = ref(false)
const route = useRoute()

// Closing the mobile drawer is the only route-change side effect needed here.
// Page content uses the shared IntersectionObserver reveal instead of loading
// GSAP for every navigation.
watch(() => route.fullPath, () => {
  mobileOpen.value = false
  document.body.classList.remove('nav-drawer-open')
})

watch(mobileOpen, (open) => {
  document.body.classList.toggle('nav-drawer-open', open)
})

const avatarLetter = computed(() => (auth.user?.username || auth.user?.email || 'R').charAt(0).toUpperCase())
const avatarUrl = computed(() => {
  const raw = (auth.user as unknown as { avatarUrl?: string } | null)?.avatarUrl
  if (!raw) return ''
  if (/^https?:/i.test(raw)) return raw
  return `${apiBase}${raw}`
})
</script>
<style scoped>
/* ------------------------------------------------------------------ */
/* Header stacking: the header owns a z-index ABOVE the page content.  */
/* Before, header/main/footer all had z-index:1 and the later-in-DOM    */
/* .site-main/.nova-footer painted OVER the opened mobile dropdown -    */
/* the menu "opened somewhere invisible".                                */
/* ------------------------------------------------------------------ */
.nova-header { position: sticky; top: 0; z-index: var(--z-nav, 60) !important; }
.site-main, .nova-footer { position: relative; z-index: 1; }
.nova-announcement { position: relative; z-index: calc(var(--z-nav, 60) + 1); }

/* Navigation */
.nav-clean{display:flex;align-items:center;gap:5px;margin-inline:auto}
.nav-clean a{display:inline-flex;align-items:center;gap:8px;min-height:40px;padding-inline:12px;border:1px solid transparent;border-radius:12px;color:#98a4b5;font-size:11px;font-weight:700;transition:.18s}
.nav-clean a svg{width:15px;height:15px;flex:none;opacity:.9;stroke-width:1.8}
.nav-clean a:hover{color:#f0f4e8;background:rgba(255,255,255,.05);transform:translateY(-1px)}
.nav-clean a.nav-current{color:#efffc9;background:rgba(200,241,105,.1);border-color:rgba(200,241,105,.24);box-shadow:inset 0 0 18px rgba(200,241,105,.06)}
.nav-clean a.nav-current svg{opacity:1;color:#c8f169}
.nav-clean .nav-mobile-only{display:none}
.nav-mobile-sep{display:none}

.nav-actions{display:flex;align-items:center;gap:8px;flex-wrap:nowrap;flex:none}
.nav-actions :deep(.cart-orb),.nav-actions :deep(.notification-trigger),.nav-actions :deep(.lang-toggle){
  box-sizing:border-box;width:42px;min-width:42px;height:42px;min-height:42px;padding:0;
  display:grid;place-items:center;border:1px solid rgba(177,199,220,.19);border-radius:13px;
  background:linear-gradient(145deg,#1b2b3c,#0b131e);color:#c8d6e3;
  box-shadow:inset 0 1px rgba(255,255,255,.07),0 7px 20px rgba(0,0,0,.25);
  transition:transform .22s,border-color .22s,background .22s,color .22s,box-shadow .22s;
}
.nav-actions :deep(.cart-orb svg),.nav-actions :deep(.notification-trigger svg),.nav-actions :deep(.lang-toggle svg){width:17px;height:17px;stroke-width:1.9}
.nav-actions :deep(.cart-orb:hover),.nav-actions :deep(.notification-trigger:hover),.nav-actions :deep(.lang-toggle:hover){
  transform:translateY(-2px);border-color:rgba(200,241,105,.5);
  background:linear-gradient(145deg,rgba(200,241,105,.13),rgba(117,207,225,.09));color:#edffca;
}
.nav-actions :deep(.lang-toggle){position:relative;font-size:0}

.nav-avatar{display:grid;place-items:center;width:29px;height:29px;border-radius:9px;background:linear-gradient(135deg,#d6f68d,#a9d94a);color:#11160c;font-size:12px;font-weight:900;overflow:hidden}
.nav-avatar img{width:100%;height:100%;object-fit:cover;display:block}
.nav-account-btn,.nav-admin-link,.nav-login-btn,.nav-register-btn{
  box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:8px;
  min-height:42px;border-radius:13px;padding-inline:13px;font-size:10.5px;font-weight:850;white-space:nowrap;
  border:1px solid rgba(177,199,220,.19);background:linear-gradient(145deg,#1b2b3c,#0b131e);color:#dce6ef;
  transition:transform .22s,border-color .22s,background .22s,color .22s;
}
.nav-account-btn svg,.nav-admin-link svg,.nav-login-btn svg,.nav-register-btn svg{width:15px;height:15px;flex:none}
.nav-account-btn:hover,.nav-admin-link:hover,.nav-login-btn:hover{transform:translateY(-2px);border-color:rgba(200,241,105,.46);background:linear-gradient(145deg,rgba(200,241,105,.11),rgba(117,207,225,.07));color:#efffcf}
.nav-admin-link{border-color:rgba(200,241,105,.26);background:rgba(200,241,105,.07);color:#d8f49a}
.nav-register-btn{border-color:rgba(200,241,105,.5);background:linear-gradient(135deg,#d6f68d,#a9d94a);color:#11160c;box-shadow:0 8px 24px rgba(169,217,74,.16)}
.nav-register-btn:hover{transform:translateY(-2px);color:#11160c;box-shadow:0 12px 30px rgba(169,217,74,.3)}

/* ------------------------------------------------------------------ */
/* Mobile drawer: anchored to the header (which is now above content). */
/* ------------------------------------------------------------------ */
@media (max-width:980px){
  .nova-header-inner{gap:10px}
  .nova-mobile-trigger{display:grid;flex:none;width:39px;height:39px}
  .nav-clean{
    position:absolute;top:100%;inset-inline:0;z-index:var(--z-drawer,70);box-sizing:border-box;
    display:none;flex-direction:column;align-items:stretch;gap:4px;
    max-height:calc(100dvh - 130px);overflow-y:auto;
    padding:12px 16px 18px;
    border-bottom:1px solid rgba(190,205,225,.16);
    background:rgba(9,12,18,.97);backdrop-filter:blur(20px);
    box-shadow:0 26px 50px rgba(0,0,0,.5);
  }
  .nav-clean.is-open{display:flex}
  .nav-clean a{min-height:46px;padding-inline:13px;font-size:12.5px}
  .nav-clean .nav-mobile-only{display:flex}
  .nav-clean .nav-mobile-sep{display:block;height:1px;margin:8px 4px;background:rgba(190,205,225,.12)}
  .nav-clean .nav-mobile-register{background:linear-gradient(135deg,#d6f68d,#a9d94a);color:#11160c}
  .nav-account-text{display:none}
  .nav-actions>.nav-account-btn,.nav-actions>.nav-admin-link,.nav-actions>.nav-login-btn,.nav-actions>.nav-register-btn{display:none}
  .nav-actions{gap:6px;margin-inline-start:auto}
  .nav-actions :deep(.cart-orb),.nav-actions :deep(.notification-trigger),.nav-actions :deep(.lang-toggle){width:38px;min-width:38px;height:38px;min-height:38px}
}
@media (max-width:520px){
  .nova-announcement{height:30px;padding-inline:9px;gap:6px;font-size:8px;white-space:nowrap;overflow:hidden}
  .nova-announcement a{margin-inline-start:3px;flex:none}
  .nova-header-inner{height:64px}
  .nova-brand{gap:7px;font-size:16px;letter-spacing:1.1px}
  .nova-brand-mark{width:29px;height:29px;border-radius:9px}
  .nav-actions{gap:5px}
}
@media (max-width:390px){
  .nav-actions>.nav-action-cart{display:none}
  .nova-header-inner{gap:7px}
}

/* Shared background is rendered by the static, CSS-only BackdropFX layer. */

/* ------------------------------------------------------------------ */
/* Footer - redesigned: glass CTA card, status pill, cleaner columns    */
/* ------------------------------------------------------------------ */
.nova-footer{position:relative;overflow:hidden;margin-top:64px;border-top:1px solid rgba(190,205,225,.10);background:linear-gradient(180deg,rgba(10,14,20,.4),rgba(6,9,14,.92))}
.footer-glow{
  position:absolute;inset-inline-start:8%;top:-160px;width:520px;height:320px;pointer-events:none;
  border-radius:50%;filter:blur(60px);
  background:radial-gradient(circle,rgba(200,241,105,.10),rgba(117,207,225,.05) 55%,transparent 72%);
}
.nova-footer-main{display:grid;grid-template-columns:1.35fr .8fr .8fr 1.15fr;gap:34px;padding-block:44px 30px;position:relative}
.footer-brand-col{display:flex;flex-direction:column;gap:12px;align-items:flex-start}
.footer-blurb{max-width:300px;font-size:12px;line-height:2;color:#8b98a9}
.footer-col{display:flex;flex-direction:column;gap:4px}
.footer-col b{font-size:10.5px;letter-spacing:.14em;color:#e8eef7;margin-bottom:8px}
.footer-col a{font-size:12px;color:#8b98a9;transition:color .16s,transform .16s;min-height:30px;display:inline-flex;align-items:center}
.footer-col a:hover{color:#d8f5a4;transform:translateX(-3px)}
[dir=rtl] .footer-col a:hover{transform:translateX(3px)}
.footer-status{display:inline-flex;align-items:center;gap:7px;padding:6px 12px;border:1px solid rgba(126,212,176,.25);border-radius:99px;background:rgba(126,212,176,.07);color:#9fe3c4;font-size:10.5px;font-weight:700}
.footer-status .dot{width:7px;height:7px;border-radius:50%;background:#7ed4b0;box-shadow:0 0 8px rgba(126,212,176,.38)}
.nova-footer-cta{display:flex;flex-direction:column;gap:9px;padding:22px;border-radius:18px}
.cta-kicker{font-size:9px;letter-spacing:.22em;font-weight:900;color:rgba(200,241,105,.85)}
.nova-footer-cta h3{font-size:16.5px;line-height:1.7;color:#f0f4e8;margin:0}
.nova-footer-cta p{font-size:11.5px;line-height:2;color:#8b98a9;margin:0}
.cta-btn{display:inline-flex;align-items:center;gap:7px;margin-top:6px;padding:10px 16px;border-radius:12px;align-self:flex-start;border:1px solid rgba(200,241,105,.5);background:linear-gradient(135deg,#d6f68d,#a9d94a);color:#11160c;font-size:11px;font-weight:900;transition:transform .2s,box-shadow .2s}
.cta-btn:hover{transform:translateY(-2px);box-shadow:0 14px 30px rgba(169,217,74,.28)}
.nova-footer-bottom{display:flex;align-items:center;justify-content:space-between;gap:14px;padding-block:16px;border-top:1px solid rgba(190,205,225,.08);font-size:10.5px;color:#6d7889;flex-wrap:wrap}
.footer-motto{letter-spacing:.18em;font-weight:800}
@media (max-width:1050px){.nova-footer-main{grid-template-columns:1fr 1fr;gap:26px}}
@media (max-width:620px){
  .nova-footer-main{grid-template-columns:1fr;gap:22px;padding-block:30px 20px}
  .nova-footer-cta{padding:18px}
  .nova-footer-bottom{justify-content:center;text-align:center}
}

/* Footer ad strip + bottom links */
.rl-ad-footer{margin:0 auto;max-width:960px;border-radius:14px;border:1px solid rgba(200,241,105,.16);margin-bottom:18px}
.footer-bottom-links{display:flex;align-items:center;gap:16px;flex-wrap:wrap}
.footer-ad-link{color:#9db58a;font-weight:700;transition:color .16s}
.footer-ad-link:hover{color:#d8f5a4}
.rl-ad-topbar-text{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}

@media (prefers-reduced-motion:reduce){
  .footer-status .dot{box-shadow:none}
}
</style>
