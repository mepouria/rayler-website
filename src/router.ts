import { createRouter, createWebHistory } from 'vue-router'
import PublicLayout from './layouts/PublicLayout.vue'
import AccountLayout from './layouts/AccountLayout.vue'
import AdminLayout from './layouts/AdminLayout.vue'
import { useAuthStore } from './stores/auth'

/*
 * Every view is lazy-loaded so the first paint only ships the public shell.
 * The admin + account bundles are split into their own chunks and fetched on
 * demand - a major win for the (mostly mobile) audience.
 */
const HomeView = () => import('./views/HomeView.vue')
const ProductsView = () => import('./views/ProductsView.vue')
const ProductDetailView = () => import('./views/ProductDetailView.vue')
const AuthView = () => import('./views/AuthView.vue')
const PurchaseResultView = () => import('./views/PurchaseResultView.vue')
const AccountOverviewView = () => import('./views/AccountOverviewView.vue')
const AccountArenaView = () => import('./views/AccountArenaView.vue')
const AccountNotificationsView = () => import('./views/AccountNotificationsView.vue')
const AccountWalletView = () => import('./views/AccountWalletView.vue')
const LicensesView = () => import('./views/LicensesView.vue')
const OrdersView = () => import('./views/OrdersView.vue')
const ProfileView = () => import('./views/ProfileView.vue')
const LearningView = () => import('./views/LearningView.vue')
const ProductLearningView = () => import('./views/ProductLearningView.vue')
const AdminOverviewView = () => import('./views/AdminOverviewView.vue')
const AdminProductsView = () => import('./views/AdminProductsView.vue')
const AdminPlansView = () => import('./views/AdminPlansView.vue')
const AdminLicensesView = () => import('./views/AdminLicensesView.vue')
const AdminAccountsView = () => import('./views/AdminAccountsView.vue')
const AdminOrdersView = () => import('./views/AdminOrdersView.vue')
const AdminAuditView = () => import('./views/AdminAuditView.vue')
const AdminLauncherView = () => import('./views/AdminLauncherView.vue')
const NotFoundView = () => import('./views/NotFoundView.vue')
const CartView = () => import('./views/CartView.vue')
const DownloadView = () => import('./views/DownloadView.vue')
const CommunityView = () => import('./views/CommunityView.vue')
const CommunityThreadView = () => import('./views/CommunityThreadView.vue')
const SupportView = () => import('./views/SupportView.vue')
const AdminCategoriesView = () => import('./views/AdminCategoriesView.vue')
const AdminReviewsView = () => import('./views/AdminReviewsView.vue')
const AdminSupportView = () => import('./views/AdminSupportView.vue')
const AdminCommunityView = () => import('./views/AdminCommunityView.vue')
const PublicProfileView = () => import('./views/PublicProfileView.vue')
const HwidsView = () => import('./views/HwidsView.vue')
const AdminSettingsView = () => import('./views/AdminSettingsView.vue')
const AdminDiscountsView = () => import('./views/AdminDiscountsView.vue')
const AdminLiveChatView = () => import('./views/AdminLiveChatView.vue')
const IntelView = () => import('./views/IntelView.vue')
const IntelPostView = () => import('./views/IntelPostView.vue')
const AdminIntelView = () => import('./views/AdminIntelView.vue')
const TermsView = () => import('./views/TermsView.vue')
const AboutContactView = () => import('./views/AboutContactView.vue')
const AdminLearningView = () => import('./views/AdminLearningView.vue')
const AdminNotificationsView = () => import('./views/AdminNotificationsView.vue')
const AdminArenaView = () => import('./views/AdminArenaView.vue')
const AdminPermissionsView = () => import('./views/AdminPermissionsView.vue')
const AdvertiseView = () => import('./views/AdvertiseView.vue')
const AdminMediaView = () => import('./views/AdminMediaView.vue')
const AdminAdsView = () => import('./views/AdminAdsView.vue')
const AdminWalletView = () => import('./views/AdminWalletView.vue')
const AdminSystemView = () => import('./views/AdminSystemView.vue')

const router = createRouter({
  history: createWebHistory(),
  scrollBehavior: (to, from, saved) => saved || { top: 0, left: 0 },
  routes: [
    { path: '/', component: PublicLayout, children: [
      { path: '', name: 'home', component: HomeView },
      { path: 'products', name: 'products', component: ProductsView },
      { path: 'products/:code', name: 'product-detail', component: ProductDetailView },
      { path: 'products/:code/learning', name: 'product-learning', component: ProductLearningView, meta: { requiresAuth: true } },
      { path: 'download', name: 'download', component: DownloadView },
      { path: 'terms', name: 'terms', component: TermsView },
      { path: 'about', name: 'about-contact', component: AboutContactView },
      { path: 'advertise', name: 'advertise', component: AdvertiseView },
      { path: 'cart', name: 'cart', component: CartView },
      { path: 'community', name: 'community', component: CommunityView },
      { path: 'intel', name: 'intel', component: IntelView },
      { path: 'intel/:slug', name: 'intel-post', component: IntelPostView },
      // Legacy /news paths keep working with a permanent redirect.
      { path: 'news', redirect: to => ({ path: '/intel', query: to.query }) },
      { path: 'news/:slug', redirect: to => ({ path: `/intel/${to.params.slug}` }) },
      { path: 'community/:id', name: 'community-thread', component: CommunityThreadView },
      { path: 'u/:username', name: 'public-profile', component: PublicProfileView },
      { path: 'purchase/:result', name: 'purchase-result', component: PurchaseResultView, meta: { requiresAuth: true }, props: true },
      { path: '404', name: 'not-found', component: NotFoundView }
    ] },
    { path: '/login', name: 'login', component: AuthView, props: { mode: 'login' }, meta: { guestOnly: true } },
    { path: '/register', name: 'register', component: AuthView, props: { mode: 'register' }, meta: { guestOnly: true } },
    { path: '/forgot-password', name: 'forgot-password', component: AuthView, props: { mode: 'forgot' }, meta: { guestOnly: true } },
    { path: '/account', component: AccountLayout, meta: { requiresAuth: true }, children: [
      { path: '', redirect: { name: 'account-overview' } },
      { path: 'overview', name: 'account-overview', component: AccountOverviewView },
      { path: 'arena', name: 'account-arena', component: AccountArenaView },
      // legacy path keeps working
      { path: 'gamification', redirect: { name: 'account-arena' } },
      { path: 'notifications', name: 'account-notifications', component: AccountNotificationsView },
      { path: 'wallet', name: 'account-wallet', component: AccountWalletView },
      { path: 'licenses', name: 'account-licenses', component: LicensesView },
      { path: 'orders', name: 'account-orders', component: OrdersView },
      { path: 'learning', name: 'account-learning', component: LearningView },
      { path: 'profile', name: 'account-profile', component: ProfileView },
      { path: 'hwids', name: 'account-hwids', component: HwidsView },
      { path: 'support', name: 'account-support', component: SupportView }
    ] },
    { path: '/admin', component: AdminLayout, meta: { requiresAuth: true, requiresAdmin: true }, children: [
      { path: '', redirect: { name: 'admin-overview' } },
      { path: 'overview', name: 'admin-overview', component: AdminOverviewView },
      { path: 'products', name: 'admin-products', component: AdminProductsView },
      { path: 'launcher', name: 'admin-launcher', component: AdminLauncherView, meta: { requiresSuperuser: true } },
      { path: 'plans', name: 'admin-plans', component: AdminPlansView },
      { path: 'licenses', name: 'admin-licenses', component: AdminLicensesView },
      { path: 'accounts', name: 'admin-accounts', component: AdminAccountsView },
      { path: 'permissions', name: 'admin-permissions', component: AdminPermissionsView, meta: { requiresOwner: true } },
      { path: 'orders', name: 'admin-orders', component: AdminOrdersView },
      { path: 'audit', name: 'admin-audit', component: AdminAuditView, meta: { requiresSuperuser: true } },
      { path: 'categories', name: 'admin-categories', component: AdminCategoriesView },
      { path: 'reviews', name: 'admin-reviews', component: AdminReviewsView },
      { path: 'support', name: 'admin-support', component: AdminSupportView },
      { path: 'support/live', name: 'admin-live-chat', component: AdminLiveChatView },
      { path: 'community', name: 'admin-community', component: AdminCommunityView },
      { path: 'intel', name: 'admin-intel', component: AdminIntelView },
      { path: 'learning', name: 'admin-learning', component: AdminLearningView },
      { path: 'settings', name: 'admin-settings', component: AdminSettingsView, meta: { requiresSuperuser: true } },
      { path: 'notifications', name: 'admin-notifications', component: AdminNotificationsView, meta: { requiresSuperuser: true } },
      { path: 'discounts', name: 'admin-discounts', component: AdminDiscountsView },
      { path: 'arena', name: 'admin-arena', component: AdminArenaView, meta: { requiresSuperuser: true } },
      // legacy path keeps working
      { path: 'gamification', redirect: { name: 'admin-arena' } },
      { path: 'media', name: 'admin-media', component: AdminMediaView },
      { path: 'ads', name: 'admin-ads', component: AdminAdsView },
      { path: 'wallet', name: 'admin-wallet', component: AdminWalletView },
      { path: 'system', name: 'admin-system', component: AdminSystemView, meta: { requiresOwner: true } }
    ] },
    { path: '/:pathMatch(.*)*', redirect: '/404' }
  ]
})

router.beforeEach(async (to) => {
  const auth = useAuthStore()
  if (!auth.ready) await auth.restore()
  if (to.matched.some((r) => r.meta.requiresAuth) && !auth.isAuthenticated) {
    return { name: 'login', query: { next: to.fullPath } }
  }
  if (to.matched.some((r) => r.meta.requiresAdmin) && !auth.isAdmin) {
    return auth.isAuthenticated ? { name: 'account-overview' } : { name: 'login', query: { next: to.fullPath } }
  }
  if (to.matched.some((r) => r.meta.requiresSuperuser) && !auth.isSuperuser) {
    return auth.isAuthenticated ? { name: 'admin-overview' } : { name: 'login', query: { next: to.fullPath } }
  }
  if (to.matched.some((r) => r.meta.requiresOwner) && !auth.isOwner) {
    return { name: 'admin-overview' }
  }
  if (to.matched.some((r) => r.meta.guestOnly) && auth.isAuthenticated) {
    return auth.isAdmin ? { name: 'admin-overview' } : { name: 'account-overview' }
  }
  return true
})

export default router
