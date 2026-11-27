<template>
  <div class="nova-workspace" :class="{'sidebar-open':mobileOpen}"><button v-if="mobileOpen" class="nova-scrim" @click="mobileOpen=false" :aria-label="$t('بستن منو')"></button>
    <aside class="nova-sidebar">
      <div class="nova-sidebar-brand"><RouterLink to="/" class="nova-brand"><span class="nova-brand-mark"><i></i><i></i><i></i></span><span>RAYLER<span>.</span></span></RouterLink><span class="nova-space-tag">{{ $t('فضای کاربری') }}</span></div>
      <div class="nova-nav-label">{{ $t('فضای شخصی') }}</div>
      <nav class="nova-side-nav">
        <RouterLink to="/account/overview"><LayoutDashboard/><span>{{ $t('نمای کلی') }}</span></RouterLink>
        <RouterLink to="/account/arena"><Swords/><span>{{ $t('آرنا — رنک و نشان') }}</span></RouterLink>
        <RouterLink to="/account/wallet"><Wallet/><span>{{ $t('کیف پول') }}</span></RouterLink>
        <RouterLink to="/account/licenses"><KeyRound/><span>{{ $t('لایسنس‌های من') }}</span></RouterLink>
        <RouterLink to="/account/orders"><ReceiptText/><span>{{ $t('سفارش‌ها') }}</span></RouterLink>
        <RouterLink to="/account/learning"><GraduationCap/><span>{{ $t('آموزش محصولات') }}</span></RouterLink>
        <RouterLink to="/account/notifications"><BellRing/><span>{{ $t('اعلان‌ها') }}</span></RouterLink>
        <RouterLink to="/account/profile"><UserRound/><span>{{ $t('پروفایل و امنیت') }}</span></RouterLink>
        <RouterLink to="/account/hwids"><Cpu/><span>{{ $t('دستگاه‌های من (HWID)') }}</span></RouterLink>
        <RouterLink to="/account/support"><LifeBuoy/><span>{{ $t('پشتیبانی') }}</span></RouterLink>
      </nav>
      <div class="nova-nav-label">{{ $t('اکتشاف') }}</div>
      <nav class="nova-side-nav">
        <RouterLink to="/community"><MessagesSquare/><span>{{ $t('کامیونیتی') }}</span></RouterLink>
        <RouterLink to="/cart"><ShoppingBag/><span>{{ $t('سبد خرید') }}</span></RouterLink>
        <RouterLink to="/products"><Store/><span>{{ $t('فروشگاه محصولات') }}</span></RouterLink>
      </nav>
      <div class="nova-sidebar-bottom">
        <div class="nova-help-card"><LifeBuoy/><b>{{ $t('به راهنمایی نیاز داری؟') }}</b><small>{{ $t('تیم پشتیبانی در کنارت است.') }}</small><RouterLink to="/account/support">{{ $t('ارتباط با پشتیبانی') }} <ArrowUpLeft/></RouterLink></div>
        <div class="nova-sidebar-user"><div class="nova-user-avatar">{{ initials }}</div><div><b>{{ auth.user?.username || $t('کاربر Rayler') }}</b><small>{{ auth.user?.email || auth.user?.phone || 'Rayler ID' }}</small></div><button @click="signOut" :title="$t('خروج از حساب')"><LogOut/></button></div>
      </div>
    </aside>
    <main class="nova-work-main">
      <header class="nova-work-topbar">
        <div class="nova-work-heading">
          <button class="nova-mobile-trigger" type="button" @click="mobileOpen=!mobileOpen" :aria-expanded="mobileOpen" :aria-label="mobileOpen ? $t('بستن منو') : $t('باز کردن منو')"><Menu/></button>
          <div><small>RAYLER / ACCOUNT</small><b>{{ $t('فضای شخصی') }}</b></div>
        </div>
        <div class="nova-work-actions">
          <span class="nova-online" :class="{'nova-online-low': !auth.isSecure}"><i></i>{{ auth.isSecure ? $t('حساب امن') : $t('امنیت پایین') }}</span>
          <NotificationBell/>
          <LanguageSwitcher/>
          <RouterLink v-if="auth.isAdmin" to="/admin/overview" class="nova-top-icon" :title="$t('کنسول مدیریت')"><ShieldCheck/></RouterLink>
          <RouterLink to="/" class="nova-top-icon" :title="$t('خانه')"><Home/></RouterLink>
          <div class="nova-user-avatar small">{{ initials }}</div>
        </div>
      </header>
      <div class="nova-work-content"><RouterView/></div>
    </main>
    <LiveChatWidget/>
  </div>
</template>
<script setup lang="ts">
import {computed,ref,watch} from 'vue';import {RouterLink,RouterView,useRoute,useRouter} from 'vue-router';import {ArrowUpLeft,BellRing,Cpu,GraduationCap,Home,KeyRound,LayoutDashboard,LifeBuoy,LogOut,Menu,MessagesSquare,ReceiptText,ShieldCheck,ShoppingBag,Store,Swords,UserRound,Wallet} from 'lucide-vue-next';import {useAuthStore} from '../stores/auth';import LanguageSwitcher from '../components/LanguageSwitcher.vue'
import NotificationBell from '../components/NotificationBell.vue'
import LiveChatWidget from '../components/LiveChatWidget.vue'
const auth=useAuthStore(),router=useRouter(),route=useRoute(),mobileOpen=ref(false);watch(()=>route.fullPath,()=>{mobileOpen.value=false});const initials=computed(()=>String(auth.user?.username||auth.user?.phone||'R').trim().slice(0,1).toUpperCase());async function signOut(){await auth.logout();mobileOpen.value=false;await router.replace('/')}
</script>
