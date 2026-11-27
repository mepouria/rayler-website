<template>
  <div class="nova-workspace nova-admin-workspace" :class="{'sidebar-open':mobileOpen}"><button v-if="mobileOpen" class="nova-scrim" @click="mobileOpen=false" :aria-label="$t('بستن منو')"></button>
    <aside class="nova-sidebar">
      <div class="nova-sidebar-brand"><RouterLink to="/" class="nova-brand"><span class="nova-brand-mark"><i></i><i></i><i></i></span><span>RAYLER<span>.</span></span></RouterLink><span class="nova-space-tag admin">{{ $t('مدیریت') }}</span></div>
      <div class="nova-nav-label">{{ $t('مرکز کنترل') }}</div>
      <nav class="nova-side-nav">
        <RouterLink v-if="can('overview','read')" to="/admin/overview"><LayoutDashboard/><span>{{ $t('داشبورد') }}</span></RouterLink>
      </nav>
      <div class="nova-nav-label">{{ $t('فروشگاه و دسترسی') }}</div>
      <nav class="nova-side-nav">
        <RouterLink v-if="can('products','read')" to="/admin/products"><Package/><span>{{ $t('محصولات و انتشارها') }}</span></RouterLink>
        <RouterLink v-if="can('launcher','read')" to="/admin/launcher"><Rocket/><span>{{ $t('انتشارهای لانچر') }}</span></RouterLink>
        <RouterLink v-if="can('categories','read')" to="/admin/categories"><Gamepad2/><span>{{ $t('بازی‌ها') }}</span></RouterLink>
        <RouterLink v-if="can('plans','read')" to="/admin/plans"><Layers/><span>{{ $t('پلن‌ها و قیمت‌ها') }}</span></RouterLink>
        <RouterLink v-if="can('licenses','read')" to="/admin/licenses"><KeyRound/><span>{{ $t('لایسنس‌ها') }}</span></RouterLink>
        <RouterLink v-if="can('orders','read')" to="/admin/orders"><ReceiptText/><span>{{ $t('سفارش‌ها و پرداخت‌ها') }}</span></RouterLink>
        <RouterLink v-if="can('discounts','read')" to="/admin/discounts"><TicketPercent/><span>{{ $t('کدهای تخفیف') }}</span></RouterLink>
        <RouterLink v-if="can('gamification','read')" to="/admin/arena"><Swords/><span>{{ $t('آرنا و جوایز') }}</span></RouterLink>
        <RouterLink v-if="can('wallet','read')" to="/admin/wallet"><Wallet/><span>{{ $t('کیف پول کاربران') }}</span></RouterLink>
      </nav>
      <div class="nova-nav-label">{{ $t('کاربران و ارتباطات') }}</div>
      <nav class="nova-side-nav">
        <RouterLink v-if="can('accounts','read')" to="/admin/accounts"><Users/><span>{{ $t('حساب‌های کاربری') }}</span></RouterLink>
        <RouterLink v-if="auth.isOwner" to="/admin/permissions"><ShieldCheck/><span>{{ $t('سطح دسترسی ادمین‌ها') }}</span></RouterLink>
        <RouterLink v-if="can('reviews','read')" to="/admin/reviews"><MessageSquare/><span>{{ $t('نظرات محصولات') }}</span></RouterLink>
        <RouterLink v-if="can('community','read')" to="/admin/community"><MessagesSquare/><span>{{ $t('کامیونیتی') }}</span></RouterLink>
        <RouterLink v-if="can('news','read')" to="/admin/intel"><Newspaper/><span>{{ $t('Intel') }}</span></RouterLink>
        <RouterLink v-if="can('learning','read')" to="/admin/learning"><GraduationCap/><span>{{ $t('صفحات آموزشی') }}</span></RouterLink>
        <RouterLink v-if="can('notifications','read')" to="/admin/notifications"><Bell/><span>{{ $t('ارسال اعلان') }}</span></RouterLink>
        <RouterLink v-if="can('media','read')" to="/admin/media"><FolderOpen/><span>{{ $t('مدیا و استوریج') }}</span></RouterLink>
        <RouterLink v-if="can('ads','read')" to="/admin/ads"><Megaphone/><span>{{ $t('تبلیغات') }}</span></RouterLink>
        <RouterLink v-if="can('support','read')" to="/admin/support"><LifeBuoy/><span>{{ $t('تیکت‌ها') }}</span></RouterLink>
        <RouterLink v-if="can('support','read')" to="/admin/support/live"><Headset/><span>{{ $t('چت آنلاین') }}</span></RouterLink>
        <RouterLink v-if="can('audit','read')" to="/admin/audit"><ScrollText/><span>{{ $t('گزارش فعالیت‌ها') }}</span></RouterLink>
        <RouterLink v-if="can('settings','read')" to="/admin/settings"><Settings2/><span>{{ $t('تنظیمات سایت') }}</span></RouterLink>
        <RouterLink v-if="auth.isOwner" to="/admin/system"><Database/><span>{{ $t('موجودیت‌ها و SQL') }}</span></RouterLink>
      </nav>
      <div class="nova-sidebar-bottom">
        <RouterLink to="/account/overview" class="nova-switch-account"><UserRound/><span>{{ $t('مشاهده حساب کاربری') }}</span><ArrowUpLeft/></RouterLink>
        <div class="nova-sidebar-user"><div class="nova-user-avatar admin">{{ auth.isOwner ? '★' : auth.isSuperuser ? 'S' : 'A' }}</div><div><b>{{ auth.user?.username || $t('مدیر سیستم') }}</b><small>{{ roleLabel }}</small></div><button @click="signOut" :title="$t('خروج از حساب')"><LogOut/></button></div>
      </div>
    </aside>
    <main class="nova-work-main">
      <header class="nova-work-topbar">
        <div class="nova-work-heading">
          <button class="nova-mobile-trigger" type="button" @click="mobileOpen=!mobileOpen" :aria-expanded="mobileOpen" :aria-label="mobileOpen ? $t('بستن منو') : $t('باز کردن منو')"><Menu/></button>
          <div><small>RAYLER / CONTROL CENTER</small><b>{{ $t('کنسول مدیریت') }}</b></div>
        </div>
        <div class="nova-work-actions">
          <span class="nova-online admin"><i></i>{{ roleLabel }}</span>
          <NotificationBell/><LanguageSwitcher/><RouterLink to="/" class="nova-top-icon" :title="$t('خانه')"><Home/></RouterLink>
          <div class="nova-user-avatar small admin">{{ auth.isOwner ? '★' : auth.isSuperuser ? 'S' : 'A' }}</div>
        </div>
      </header>
      <div class="nova-work-content"><RouterView/></div>
    </main>
  </div>
</template>
<script setup lang="ts">
import {computed,ref,watch} from 'vue'
import {RouterLink,RouterView,useRoute,useRouter} from 'vue-router'
import {ArrowUpLeft,Bell,Database,FolderOpen,Gamepad2,GraduationCap,Headset,Home,KeyRound,Layers,LayoutDashboard,LifeBuoy,LogOut,Megaphone,Menu,MessageSquare,MessagesSquare,Newspaper,Package,ReceiptText,Rocket,ScrollText,Settings2,ShieldCheck,Swords,TicketPercent,UserRound,Users,Wallet} from 'lucide-vue-next'
import {useAuthStore} from '../stores/auth'
import LanguageSwitcher from '../components/LanguageSwitcher.vue'
import NotificationBell from '../components/NotificationBell.vue'
import {t} from '../i18n'
import {api, endpoints} from '../api/client'

const auth=useAuthStore(),router=useRouter(),route=useRoute(),mobileOpen=ref(false)
watch(()=>route.fullPath,()=>{mobileOpen.value=false})
async function signOut(){await auth.logout();mobileOpen.value=false;await router.replace('/')}

// Owner-managed per-section permissions: regular admins see only the sections
// granted to them (default = everything, until the owner restricts a map).
const permissions = ref<Record<string,string>>({})
const permissionsLoaded = ref(false)

watch(() => auth.isAuthenticated, async (authenticated) => {
  if (!authenticated || !auth.isAdmin) return
  try {
    const data = await api.get<any>(endpoints.adminMyPermissions)
    permissions.value = data?.permissions || {}
  } catch { permissions.value = {} }
  finally { permissionsLoaded.value = true }
}, { immediate: true })

function can(section: string, level: 'read' | 'write'): boolean {
  if (auth.isOwner) return true
  if (!auth.isAdmin) return false
  // The server always returns the FULL effective map (owner-managed defaults
  // included), so an absent entry simply means "not loaded yet" - keep the
  // menu visible until we know better, then enforce exactly what it says.
  const granted = permissions.value[section]
  if (!granted) return !permissionsLoaded.value ? true : level === 'read'
  return granted === 'write' || (level === 'read' && granted === 'read')
}

const roleLabel=computed(()=>auth.isOwner?t('مالک سیستم'):auth.isSuperuser?t('دسترسی ابرمدیر'):t('دسترسی مدیر'))
</script>
