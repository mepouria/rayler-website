<template>
  <section ref="detailRoot" class="container section-block product-detail-page">
    <button type="button" class="back-link" @click="router.push('/products')">
      <ArrowRight :size="15" />
      {{ $t('بازگشت به محصولات') }}
    </button>

    <LoadingState v-if="loading" />

    <template v-else-if="product">
      <!-- ============ HERO ============ -->
      <div class="detail-hero content-panel" :class="[heroBannerClass, { 'has-custom-banner': !!bannerImage }]">
        <div v-if="heroBannerKey" class="detail-hero-banner-art" :class="heroBannerClass"/>
        <img v-else-if="bannerImage" :src="bannerImage" alt="" class="detail-hero-banner-img"/>
        <div class="detail-hero-overlay" />
        <div class="detail-hero-inner">
          <div class="detail-hero-main">
            <div class="detail-hero-logo">
              <img v-if="iconUrl && !iconFailed" :src="iconUrl" :alt="name" @error="iconFailed = true" />
              <span v-else>{{ initials }}</span>
            </div>
            <div class="detail-hero-copy">
              <div class="detail-hero-chips">
                <span v-if="category" class="game-chip" :style="{ '--game-color': accent }">
                  <img v-if="categoryIcon" :src="categoryIcon" :alt="categoryName" />
                  {{ categoryName }}
                </span>
                <span v-if="product.has_access" class="chip chip-green"><CheckCircle2 :size="12" /> {{ $t('در کتابخانه شما') }}</span>
              </div>
              <h1>{{ name }}</h1>
              <span class="detail-hero-code">{{ code }}</span>
              <p v-if="description">{{ description }}</p>
            </div>
          </div>
          <div class="detail-hero-side">
            <div class="hero-side-item">
              <span class="hero-side-label"><Gamepad2 :size="13"/>{{ $t('بازی') }}</span>
              <b>{{ categoryName }}</b>
            </div>
            <div class="hero-side-item">
              <span class="hero-side-label"><GitBranch :size="13"/>{{ $t('آخرین نسخه') }}</span>
              <b dir="ltr">{{ latestVersion ? `v${latestVersion}` : '—' }}</b>
            </div>
            <div class="hero-side-item">
              <span class="hero-side-label"><Layers3 :size="13"/>{{ $t('پلن دسترسی') }}</span>
              <b>{{ formatNumber(plans.length) }}</b>
            </div>
            <div class="hero-side-item" :class="product.has_access ? 'ok' : 'off'">
              <span class="hero-side-label"><KeyRound :size="13"/>{{ $t('وضعیت دسترسی') }}</span>
              <b>{{ $t(product.has_access ? 'فعال' : 'بدون دسترسی') }}</b>
            </div>
          </div>
        </div>
      </div>

      <!-- ============ RELATED GAMES ============ -->
      <div v-if="category" class="detail-game-card content-panel liquid-glass">
        <div class="detail-game-title">
          <span class="eyebrow"><i class="eyebrow-mark" /> {{ $t('بازی‌های مرتبط') }}</span>
        </div>
        <RouterLink :to="{ path: '/products', query: { game: category.slug || category.id } }" class="detail-game-link">
          <span class="dg-art" :style="{ '--game-color': accent }">
            <img v-if="categoryIcon" :src="categoryIcon" :alt="categoryName"/>
            <Gamepad2 v-else :size="24"/>
          </span>
          <span class="dg-meta">
            <b>{{ categoryName }}</b>
            <small>{{ categoryDescription || $t('محصولات این بازی را در فروشگاه ببین.') }}</small>
          </span>
          <span class="dg-arrow"><ArrowUpLeft :size="16"/></span>
        </RouterLink>
      </div>

      <div class="detail-layout">
        <div class="detail-main">
          <!-- ============ LEARNING / STORY SECTION ============ -->
          <section class="content-panel learning-section">
            <SectionHeading :title="$t('توضیحات و آموزش محصول')" :eyebrow="$t('LEARN & EXPLORE')" :description="$t('معرفی کامل، تصاویر، ویدیوها و راهنمای گام‌به‌گام این محصول')"/>
            <div class="learning-cta" :class="{locked: !product.has_access}">
              <span class="learning-cta-icon"><BookOpen v-if="product.has_access" :size="20"/><Lock v-else :size="20"/></span>
              <div class="learning-cta-copy">
                <b>{{ product.has_access ? $t('صفحه آموزشی محصول') : $t('آموزش اختصاصی این محصول') }}</b>
                <small>{{ product.has_access
                  ? $t('معرفی کامل، تصاویر، ویدیوها و راهنمای گام‌به‌گام - با لایسنس فعال شما باز است.')
                  : $t('پس از خرید و فعال‌سازی لایسنس، صفحه آموزشی کامل این محصول برایتان باز می‌شود.') }}</small>
              </div>
              <RouterLink v-if="product.has_access && product.has_learning_page" :to="`/products/${encodeURIComponent(code)}/learning`" class="btn btn-primary btn-sm">
                {{ $t('آموزش این محصول') }} <ArrowLeft :size="14"/>
              </RouterLink>
              <span v-else-if="product.has_access" class="learning-note">{{ $t('هنوز صفحه آموزشی برای این محصول منتشر نشده است.') }}</span>
              <span v-else class="learning-note">{{ $t('نیاز به لایسنس فعال') }}</span>
            </div>
          </section>

          <!-- ============ PLANS ============ -->
          <section class="content-panel">
            <SectionHeading :title="$t('پلن‌های دسترسی')" :eyebrow="$t('AVAILABLE PLANS')" :description="$t('پلن مناسب را انتخاب کن؛ می‌توانی چند محصول را در سبد خریدت نگه داری.')" />
            <LoadingState v-if="plansLoading" />
            <div v-else-if="plans.length" class="plans-list">
              <article v-for="plan in plans" :key="String(plan.id)" class="plan-card plan-card-store" :class="{'is-popular': plan === popularPlan}">
                <span v-if="plan === popularPlan" class="plan-popular-tag"><Sparkles :size="12"/>{{ $t('محبوب‌ترین') }}</span>
                <div class="plan-card-top">
                  <div>
                    <h3>{{ planDisplayName(plan) }}</h3>
                    <p class="plan-meta-line">
                      <Clock3 :size="12"/>{{ durationLabel(plan.durationSeconds) }}
                      <i/><Users :size="12"/>{{ formatNumber(plan.seatQuantity ?? 1) }} {{ $t('کاربر هم‌زمان') }}
                      <i/><MonitorSmartphone :size="12"/>{{ formatNumber(plan.maxHwid ?? 1) }} {{ $t('دستگاه (HWID)') }}
                    </p>
                  </div>
                  <div class="plan-price">
                    <small v-if="plan.on_sale" class="plan-sale-label"><BadgePercent :size="12"/> {{ plan.discount_percent }}٪ {{ plan.discount_note || $t('تخفیف') }}</small>
                    <del v-if="plan.on_sale">{{ formatMoney(plan.priceAmount, plan.currency || 'IRR') }}</del>
                    <strong>{{ formatMoney(plan.sale_price ?? plan.priceAmount, plan.currency || 'IRR') }}</strong>
                    <small>{{ durationLabel(plan.durationSeconds) }}</small>
                  </div>
                </div>
                <ul v-if="planFeatures(plan).length" class="plan-features">
                  <li v-for="feature in planFeatures(plan)" :key="feature" :class="{'plan-exclusive': exclusiveFeatures.has(feature)}">
                    <Check :size="14" /> {{ feature }}
                    <em v-if="exclusiveFeatures.has(feature)">{{ $t('ویژه این پلن') }}</em>
                  </li>
                </ul>
                <p class="purchase-terms">{{ $t('با ادامه خرید،') }} <RouterLink to="/terms" target="_blank">{{ $t('قوانین و شرایط استفاده') }}</RouterLink> {{ $t('را می‌پذیرید.') }}</p>
                <div class="plan-actions">
                  <button type="button" class="btn btn-outline" :disabled="adding === String(plan.id) || planInCart(plan)" @click="addToCart(plan)">
                    <ShoppingCart :size="15" />
                    <template v-if="adding === String(plan.id)">{{ $t('در حال افزودن...') }}</template>
                    <template v-else-if="planInCart(plan)"><Check :size="14"/> {{ $t('در سبد خرید شماست') }}</template>
                    <template v-else>{{ $t('افزودن به سبد') }}</template>
                  </button>
                  <button type="button" class="btn btn-primary" :disabled="buying === String(plan.id)" @click="buyNow(plan)">
                    <template v-if="buying === String(plan.id)">{{ $t('در حال اتصال به درگاه...') }}</template>
                    <template v-else>{{ paymentsEnabled ? $t('خرید و پرداخت') : $t('نهایی کردن خرید') }}</template>
                    <ArrowLeft :size="15" />
                  </button>
                </div>
              </article>
            </div>
            <EmptyState v-else :title="$t('پلن فعالی منتشر نشده است')" :description="$t('برای این محصول در حال حاضر پلن عمومی قابل خرید وجود ندارد.')" :icon="Layers3" />
          </section>

          <!-- ============ PRODUCT STORY (admin-written pitch, public) ============ -->
          <section v-if="storyBlocks" class="content-panel product-story-panel">
            <SectionHeading :title="$t('توضیحات محصول')" :eyebrow="$t('ABOUT THIS PRODUCT')" :description="$t('معرفی کامل، تصاویر و ویدیوهای نمونه از خود محصول')"/>
            <IntelPageRenderer :content="storyBlocks" :ad="storyAd" ad-context-type="product" :ad-context-id="code"/>
          </section>

          <!-- ============ REVIEWS ============ -->
          <section class="content-panel">
            <SectionHeading :title="$t('نظرات کاربران')" :eyebrow="$t('REVIEWS')" />

            <div v-if="reviewsLoading" class="empty-inline">{{ $t('در حال دریافت نظرات...') }}</div>
            <div v-else-if="reviews.length" class="reviews-list">
              <article v-for="review in reviews" :key="String(review.id)" class="review-item">
                <div class="review-avatar">
                  <img v-if="review.avatarUrl" :src="review.avatarUrl" :alt="review.author || review.username" />
                  <span v-else>{{ reviewInitial(review) }}</span>
                </div>
                <div class="review-body">
                  <div class="review-head">
                    <b>{{ review.author || review.username || $t('کاربر ناشناس') }}</b>
                    <span v-if="review.level != null" class="level-chip">Lv {{ review.level }}</span>
                    <i v-if="review.badSport" class="bad-sport-chip">Bad Sport</i>
                    <time>{{ formatDate(review.createdAt) }}</time>
                  </div>
                  <h4 v-if="review.title">{{ review.title }}</h4>
                  <p>{{ review.body }}</p>
                </div>
              </article>
            </div>
            <div v-else class="empty-inline">{{ $t('هنوز نظری برای این محصول ثبت نشده است.') }}</div>

            <AppPagination
              v-if="reviewsTotal > reviewsSize"
              :page="reviewsPage"
              :size="reviewsSize"
              :total="reviewsTotal"
              :sizes="[reviewsSize]"
              @update:page="onReviewsPage"
            />

            <div v-if="auth.isAuthenticated" class="review-composer">
              <div class="form-field">
                <label>{{ $t('عنوان (اختیاری)') }}</label>
                <input v-model.trim="reviewTitle" type="text" class="form-control" :placeholder="$t('عنوان نظر')" maxlength="120" />
              </div>
              <div class="form-field">
                <label>{{ $t('متن نظر') }} <span class="required">*</span></label>
                <textarea v-model="reviewBody" class="form-control" rows="4" :placeholder="$t('تجربه‌ات از این محصول را بنویس (۱۰ تا ۲۰۰۰ نویسه)')" />
                <span class="form-hint">{{ $t('{count} / ۲۰۰۰ نویسه', { count: formatNumber(reviewBody.length) }) }}</span>
              </div>
              <p v-if="reviewsRequireApproval" class="form-hint approval-hint">{{ $t('نظرات پیش از نمایش عمومی توسط مدیر بررسی می‌شوند.') }}</p>
              <div class="review-composer-actions">
                <button type="button" class="btn btn-primary" :disabled="submittingReview || !reviewValid" @click="submitReview">
                  {{ submittingReview ? $t('در حال ارسال...') : $t('ثبت نظر') }}
                </button>
              </div>
            </div>
            <div v-else class="review-login-hint">
              {{ $t('برای ثبت نظر وارد شوید') }}
              <RouterLink :to="{ name: 'login', query: { next: route.fullPath } }" class="text-link">
                {{ $t('ورود به حساب') }}
                <ArrowUpLeft :size="14" />
              </RouterLink>
            </div>
          </section>

          <!-- ============ INLINE AD (end of main column) ============ -->
          <AdBox v-if="inlineAd" :ad="inlineAd" context-type="page" :context-id="code" class="detail-inline-ad"/>
        </div>

        <!-- ============ ASIDE ============ -->
        <aside class="detail-aside">
          <div class="content-panel detail-facts liquid-glass">
            <span class="eyebrow">PRODUCT INFORMATION</span>
            <div class="info-row"><span class="info-label"><Fingerprint :size="13"/>{{ $t('شناسه محصول') }}</span><b dir="ltr">{{ code }}</b></div>
            <div v-if="latestVersion" class="info-row"><span class="info-label"><GitBranch :size="13"/>{{ $t('آخرین نسخه') }}</span><b dir="ltr">v{{ latestVersion }}</b></div>
            <div v-if="categoryName" class="info-row"><span class="info-label"><Gamepad2 :size="13"/>{{ $t('بازی') }}</span><b>{{ categoryName }}</b></div>
            <div class="info-row"><span class="info-label"><Layers3 :size="13"/>{{ $t('تعداد پلن‌ها') }}</span><b>{{ formatNumber(plans.length) }}</b></div>
            <div class="info-row"><span class="info-label"><KeyRound :size="13"/>{{ $t('وضعیت دسترسی') }}</span><b :class="product.has_access ? 'has-access' : 'no-access'">{{ $t(product.has_access ? 'دارای دسترسی' : 'بدون دسترسی') }}</b></div>
            <div v-if="product.created_at" class="info-row"><span class="info-label"><CalendarDays :size="13"/>{{ $t('تاریخ انتشار') }}</span><b>{{ formatDate(product.created_at) }}</b></div>
            <div v-if="product.driver_required || product.driverRequired" class="info-row"><span class="info-label"><Cpu :size="13"/>{{ $t('نیاز به درایور') }}</span><b>{{ $t('بله') }}</b></div>
            <div v-if="product.trial_features?.length" class="info-row info-row-feature"><span class="info-label"><FlaskConical :size="13"/>{{ $t('ویژگی‌های نسخه آزمایشی') }}</span><b>{{ product.trial_features.join('، ') }}</b></div>
            <RouterLink v-if="product.has_access" to="/account/licenses" class="btn btn-outline btn-block">{{ $t('مشاهده لایسنس‌ها') }}</RouterLink>
          </div>

          <!-- ============ DEVELOPERS CAROUSEL (auto-advancing, pauses on hover) ============ -->
          <div v-if="developers.length" class="detail-devs content-panel liquid-glass" @mouseenter="devPaused = true" @mouseleave="devPaused = false">
            <div class="detail-devs-head">
              <span class="eyebrow"><i class="eyebrow-mark" /> {{ $t('توسعه‌دهندگان') }}</span>
              <small class="detail-devs-count">{{ formatNumber(developers.length) }}</small>
            </div>
            <div class="dev-carousel">
              <button v-if="developers.length > 1" type="button" class="dev-nav" :aria-label="$t('توسعه‌دهنده قبلی')" @click="prevDev">
                <ChevronRight :size="14"/>
              </button>
              <div class="dev-viewport">
                <Transition name="dev-slide" mode="out-in">
                  <div :key="devIndex" class="dev-card-wrap">
                    <RouterLink v-if="currentDev.link" :to="currentDev.link" class="dev-card linked">
                      <span class="dev-avatar"><img v-if="currentDev.avatarUrl" :src="currentDev.avatarUrl" :alt="currentDev.name"><b v-else>{{ currentDev.initial }}</b></span>
                      <span class="dev-meta">
                        <b>{{ currentDev.name }}</b>
                        <small v-if="currentDev.username" dir="ltr">@{{ currentDev.username }}</small>
                        <small v-else>{{ $t('بدون حساب کاربری') }}</small>
                      </span>
                      <ArrowUpLeft :size="14" class="dev-arrow"/>
                    </RouterLink>
                    <div v-else class="dev-card">
                      <span class="dev-avatar"><img v-if="currentDev.avatarUrl" :src="currentDev.avatarUrl" :alt="currentDev.name"><b v-else>{{ currentDev.initial }}</b></span>
                      <span class="dev-meta">
                        <b>{{ currentDev.name }}</b>
                        <small>{{ $t('بدون حساب کاربری') }}</small>
                      </span>
                    </div>
                  </div>
                </Transition>
              </div>
              <button v-if="developers.length > 1" type="button" class="dev-nav" :aria-label="$t('توسعه‌دهنده بعدی')" @click="nextDev">
                <ChevronLeft :size="14"/>
              </button>
            </div>
            <div v-if="developers.length > 1" class="dev-dots">
              <button
                v-for="(dev, index) in developers"
                :key="`${dev.username || dev.name}-${index}`"
                type="button"
                class="dev-dot"
                :class="{ active: index === devIndex }"
                :aria-label="$t('نمایش توسعه‌دهنده {n}', { n: formatNumber(index + 1) })"
                @click="goToDev(index)"
              />
            </div>
            <!-- autoplay progress: pauses on hover, restarts on every slide -->
            <div v-if="developers.length > 1" class="dev-progress-track" aria-hidden="true">
              <span :key="devIndex" class="dev-progress" :style="{ animationPlayState: devPaused ? 'paused' : 'running' }"/>
            </div>
          </div>

          <div class="help-card liquid-glass">
            <ShieldCheck :size="22" />
            <b>{{ $t('دریافت امن') }}</b>
            <p>{{ $t('فایل‌های هر محصول از طریق لانچر Rayler قابل دریافت و دانلود خواهد بود.') }}</p>
            <p>{{ $t('پس از خرید، لایسنس خود را از پنل کاربری کپی کنید و در لانچر برای فعال‌سازی وارد کنید.') }}</p>
            <div class="help-links">
              <RouterLink to="/download" class="text-link">{{ $t('دانلود لانچر') }} <ArrowUpLeft :size="13"/></RouterLink>
              <RouterLink v-if="auth.isAuthenticated" to="/account/licenses" class="text-link">{{ $t('لایسنس‌های من') }} <ArrowUpLeft :size="13"/></RouterLink>
            </div>
          </div>
        </aside>
      </div>
    </template>

    <EmptyState v-else :title="$t('محصول پیدا نشد')" :description="$t('این محصول وجود ندارد یا برای انتشار عمومی فعال نیست.')" :icon="PackageX" />
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import {
  ArrowLeft, ArrowRight, ArrowUpLeft, BadgePercent, BookOpen, CalendarDays, Check, CheckCircle2, ChevronLeft, ChevronRight, Clock3, Cpu, Fingerprint, FlaskConical, Gamepad2, GitBranch, KeyRound, Layers3, Lock, MonitorSmartphone, PackageX, ShieldCheck, ShoppingCart, Sparkles, Users
} from 'lucide-vue-next'
import SectionHeading from '../components/SectionHeading.vue'
import LoadingState from '../components/LoadingState.vue'
import EmptyState from '../components/EmptyState.vue'
import AppPagination from '../components/ui/AppPagination.vue'
import AdBox from '../components/ads/AdBox.vue'
import { loadAds, type AdCreative } from '../composables/useAds'
import IntelPageRenderer from '../components/intel/IntelPageRenderer.vue'
import type { VideoAdCreative } from '../components/media/RaylerVideoPlayer.vue'
import { api, apiBase, endpoints, formatDate, formatMoney, notify } from '../api/client'
import { locale, t } from '../i18n'
import { useAuthStore } from '../stores/auth'
import { useCartStore } from '../stores/cart'
import { useGsapMotion } from '../composables/gsapMotion'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const guestCart = useCartStore()
const detailRoot = ref<HTMLElement | null>(null)
const product = ref<any>(null)

// One cheap intro timeline (no infinite ambient loops, no orbit rings).
useGsapMotion(
  () => detailRoot.value,
  (gsap) => {
    const intro = gsap.timeline({ defaults: { ease: 'power3.out' } })
    intro.from('.detail-hero-logo', { y: 30, scale: .8, opacity: 0, duration: .8 })
      .from('.detail-hero-chips > *', { y: 16, opacity: 0, stagger: .06, duration: .5 }, '-=.5')
      .from('.detail-hero-copy h1', { y: 26, opacity: 0, duration: .65 }, '-=.45')
      .from('.detail-hero-copy p, .detail-hero-code', { y: 12, opacity: 0, stagger: .07, duration: .5 }, '-=.4')
  }
)

const plans = ref<any[]>([])
const loading = ref(true)
const plansLoading = ref(false)
const buying = ref('')
const adding = ref('')
const iconFailed = ref(false)
const paymentsEnabled = ref(true)

const reviews = ref<any[]>([])
const reviewsTotal = ref(0)
const reviewsPage = ref(0)
const reviewsSize = 6
const reviewsRequireApproval = ref(false)
const reviewsLoading = ref(false)
const reviewTitle = ref('')
const reviewBody = ref('')
const submittingReview = ref(false)

const story = ref<any>(null)
const storyBlocks = computed(() => {
  if (!story.value?.has_story) return ''
  // Pass the content field through untouched (tiptap / grapesjs / legacy JSON
  // contract); raw HTML is wrapped so the renderer never strips it.
  return normalizePageContent(story.value?.blocks_json || story.value?.content || story.value?.html || '')
})

/**
 * HTML-template contract: JSON payloads with format tiptap/grapesjs/legacy (or
 * a legacy block array) pass straight to IntelPageRenderer. Anything that is
 * not JSON (plain HTML body) is wrapped into the tiptap contract so the page
 * renders instead of erroring.
 */
function normalizePageContent(raw: unknown): string {
  const text = String(raw ?? '').trim()
  if (!text) return ''
  try {
    const parsed = JSON.parse(text)
    if (parsed && typeof parsed === 'object') return text
  } catch { /* not JSON */ }
  return JSON.stringify({ format: 'tiptap', version: 2, html: text, css: '' })
}

/* Pre-roll ad for videos embedded in the product story (placement 'video', page 'product'). */
const storyAd = ref<VideoAdCreative | null>(null)
async function loadStoryAd() {
  const items = await loadAds('video', 'products')
  const raw: any = items[0] ?? null
  storyAd.value = raw && raw.target_url
    ? {
        id: Number(raw.id),
        type: raw.video_url ? 'video' : 'image',
        image_url: raw.image_url ?? null,
        video_url: raw.video_url ?? null,
        target_url: String(raw.target_url),
        image_duration_seconds: raw.image_duration_seconds ?? null,
        skip_after_seconds: raw.skip_after_seconds ?? null
      }
    : null
}

const productCode = computed(() => String(route.params.code || ''))
const name = computed(() => String(product.value?.display_name || product.value?.displayName || ''))
const code = computed(() => String(product.value?.code || productCode.value))
const description = computed(() => String(product.value?.description || ''))
const bannerUrl = computed(() => product.value?.banner_url || product.value?.bannerUrl || null)
const iconUrl = computed(() => absoluteUrl(product.value?.icon_url || product.value?.iconUrl))
const latestVersion = computed(() => product.value?.latest_version || product.value?.latestVersion || null)
const developers = computed(() => {
  const rows = product.value?.developers
  if (!Array.isArray(rows)) return []
  return rows.map((row: any) => ({
    name: String(row?.name || row?.username || ''),
    username: row?.username ? String(row.username) : null,
    hasAccount: Boolean(row?.has_account || row?.hasAccount || row?.username),
    avatarUrl: null
  })).filter((row: any) => row.name)
})

/* ---------- developers carousel state ---------- */
const devIndex = ref(0)
const devPaused = ref(false)
let devTimer: number | undefined

const currentDev = computed(() => {
  const rows = developers.value
  const dev = rows[devIndex.value] || rows[0]
  if (!dev) return { name: '', username: null as string | null, initial: '', avatarUrl: null as string | null, link: null as string | null }
  return {
    name: String(dev.name || ''),
    username: dev.username ? String(dev.username) : null,
    initial: String(dev.name || 'R').slice(0, 1).toUpperCase(),
    avatarUrl: dev.avatarUrl || null,
    link: dev.hasAccount && dev.username ? `/u/${dev.username}` : null
  }
})

function nextDev() {
  if (developers.value.length < 2) return
  devIndex.value = (devIndex.value + 1) % developers.value.length
}
function prevDev() {
  if (developers.value.length < 2) return
  devIndex.value = (devIndex.value - 1 + developers.value.length) % developers.value.length
}
function goToDev(index: number) {
  if (developers.value.length < 2) return
  devIndex.value = ((index % developers.value.length) + developers.value.length) % developers.value.length
}

watch(developers, () => { devIndex.value = 0 })

onMounted(() => {
  // Auto-advance every 4s; pauses while the user hovers the panel.
  devTimer = window.setInterval(() => {
    if (devPaused.value || developers.value.length < 2) return
    nextDev()
  }, 4000)
})
onBeforeUnmount(() => { if (devTimer) window.clearInterval(devTimer) })

/* ---------- inline ad (after reviews) ---------- */
const inlineAd = ref<AdCreative | null>(null)
async function loadInlineAd() {
  try {
    const data = await api.get<any>(endpoints.ads('products_inline', 'products'))
    const rows = Array.isArray(data?.items) ? data.items : []
    inlineAd.value = rows[0] ?? null
  } catch { inlineAd.value = null }
}
const category = computed(() => product.value?.category || null)
const categoryIcon = computed(() => absoluteUrl(category.value?.icon_url || category.value?.iconUrl))
const accent = computed(() => String(category.value?.accent_color || category.value?.accentColor || '#a9d94a'))
const categoryName = computed(() => {
  const c = category.value
  if (!c) return '—'
  return (locale.value === 'fa' ? (c.name_fa || c.nameFa || c.name_en || c.nameEn) : (c.name_en || c.nameEn || c.name_fa || c.nameFa)) || '—'
})
const categoryDescription = computed(() => {
  const c = category.value
  if (!c) return ''
  return locale.value === 'fa' ? (c.description_fa || c.descriptionFa || c.description_en || c.descriptionEn || '') : (c.description_en || c.descriptionEn || c.description_fa || c.descriptionFa || '')
})
const initials = computed(() =>
  name.value.trim().split(/\s+/).slice(0, 2).map((word) => word[0] ?? '').join('').toUpperCase() || 'R')

const reviewValid = computed(() => reviewBody.value.trim().length >= 10 && reviewBody.value.trim().length <= 2000)

/** Uploaded banner image (absolute URL) — catalog gradients are handled by classes. */
const bannerImage = computed(() => {
  const banner = bannerUrl.value || ''
  if (!banner || banner.startsWith('catalog:')) return null
  return /^https?:/i.test(banner) ? banner : `${apiBase}${banner}`
})

/** Catalog banner key (aurora, ember, ...) or null. */
const heroBannerKey = computed(() => {
  const banner = bannerUrl.value || ''
  return banner.startsWith('catalog:') ? banner.slice('catalog:'.length) : null
})
const heroBannerClass = computed(() => heroBannerKey.value ? `bg-banner-${heroBannerKey.value}` : '')

/** The plan most buyers pick (cheapest published) gets a "popular" marker. */
const popularPlan = computed(() => {
  if (plans.value.length < 2) return null
  return [...plans.value].sort((a, b) => Number(a.sale_price ?? a.priceAmount ?? 0) - Number(b.sale_price ?? b.priceAmount ?? 0))[0]
})

/** Features that only some plans offer - highlighted so users can compare. */
const exclusiveFeatures = computed(() => {
  const counts = new Map<string, number>()
  plans.value.forEach((plan) => {
    planFeatures(plan).forEach((feature) => counts.set(feature, (counts.get(feature) || 0) + 1))
  })
  const set = new Set<string>()
  counts.forEach((count, feature) => { if (count < plans.value.length) set.add(feature) })
  return set
})

function absoluteUrl(url?: string | null) {
  if (!url) return ''
  return /^https?:/i.test(url) ? url : `${apiBase}${url}`
}

function formatNumber(value: number) {
  return new Intl.NumberFormat(locale.value === 'fa' ? 'fa-IR' : 'en-US').format(Number(value ?? 0))
}

function planDisplayName(plan: any) {
  const fa = plan.displayNameFa || plan.display_name_fa
  const en = plan.displayNameEn || plan.display_name_en
  const fallback = plan.displayName || plan.display_name || plan.name || t('پلن دسترسی')
  return String(locale.value === 'fa' ? (fa || fallback) : (en || fallback))
}

function planFeatures(plan: any): string[] {
  try {
    const parsed = typeof plan.featuresJson === 'string' ? JSON.parse(plan.featuresJson) : plan.featuresJson
    return Array.isArray(parsed) ? parsed.map(String).filter(Boolean) : []
  } catch { return [] }
}

/** Has this plan already reached the per-plan cart limit (server maxCartQuantity, usually 1)? */
function planInCart(plan: any): boolean {
  const limit = Number(plan.maxCartQuantity ?? 0) > 0 ? Number(plan.maxCartQuantity) : 5
  const key = String(plan.database_id || plan.id)
  if (auth.isAuthenticated) {
    return cartPlanIds.value.has(key) && (cartPlanCounts.value.get(key) || 0) >= limit
  }
  return guestCart.quantityForPlan(key) >= limit
}

const cartPlanIds = ref(new Set<string>())
const cartPlanCounts = ref(new Map<string, number>())
const cartLoaded = ref(false)

async function loadCartState() {
  if (!auth.isAuthenticated) { cartLoaded.value = true; return }
  try {
    const cart = await api.get<any>('/v1/cart')
    const ids = new Set<string>()
    const counts = new Map<string, number>()
    for (const item of cart?.items || []) {
      const key = String(item.planId ?? item.plan_id ?? '')
      if (key) { ids.add(key); counts.set(key, Number(item.quantity || 0)) }
    }
    cartPlanIds.value = ids
    cartPlanCounts.value = counts
  } catch { /* plan buttons fall back to enabled */ }
  finally { cartLoaded.value = true }
}

function durationLabel(seconds: number | null | undefined) {
  if (!seconds) return t('دائمی')
  const days = Math.round(Number(seconds) / 86400)
  if (days >= 365) return t('{count} سال', { count: formatNumber(Math.round(days / 365)) })
  if (days >= 30) return t('{count} ماه', { count: formatNumber(Math.round(days / 30)) })
  return t('{count} روز', { count: formatNumber(days) })
}

function reviewInitial(review: any) {
  return String(review.author || review.username || '؟').trim().slice(0, 1).toUpperCase()
}

async function loadStory() {
  try {
    story.value = await api.get<any>(`/v1/products/${encodeURIComponent(productCode.value)}/story`)
  } catch { story.value = null }
}

async function load() {
  loading.value = true
  iconFailed.value = false
  plansLoading.value = true
  try {
    const data = await api.get<any>(`/v1/products/${encodeURIComponent(productCode.value)}`)
    const detail = data?.product || data
    if (!detail || !detail.code && !detail.id) throw new Error(t('محصول موردنظر پیدا نشد.'))
    product.value = detail
    plans.value = Array.isArray(data?.plans) ? data.plans : (Array.isArray(detail.plans) ? detail.plans : [])
    if (auth.isAuthenticated) {
      try {
        const mine = await api.get<any>('/v1/products/mine')
        const rows = Array.isArray(mine) ? mine : (mine?.items || [])
        const match = rows.find((row: any) => String(row.code || row.id || row.product_id) === code.value)
        product.value = { ...product.value, has_access: Boolean(match?.has_access) }
      } catch { /* keep server-side access flag */ }
    }
    await Promise.all([loadReviews(0), loadPaymentsConfig(), loadCartState(), loadStory(), loadInlineAd(), loadStoryAd()])
  } catch (error: any) {
    product.value = null
    plans.value = []
    if (error?.status === 404) {
      notify(t('محصول موردنظر پیدا نشد.'), 'error')
      router.push('/404')
    } else {
      notify(error?.message || t('دریافت اطلاعات محصول ناموفق بود.'), 'error')
    }
  } finally {
    loading.value = false
    plansLoading.value = false
  }
}

async function loadPaymentsConfig() {
  try {
    const config = await api.get<any>(endpoints.publicConfig)
    paymentsEnabled.value = Boolean(config?.payments_enabled)
  } catch { paymentsEnabled.value = false }
}

async function loadReviews(page = 0) {
  reviewsLoading.value = true
  try {
    const data = await api.get<any>(`/v1/products/${encodeURIComponent(productCode.value)}/reviews?page=${page}&size=${reviewsSize}`)
    reviews.value = data?.items || []
    reviewsTotal.value = Number(data?.total ?? reviews.value.length)
    reviewsPage.value = Number(data?.page ?? page)
    reviewsRequireApproval.value = Boolean(data?.requireApproval)
  } catch {
    reviews.value = []
    reviewsTotal.value = 0
  } finally {
    reviewsLoading.value = false
  }
}

function onReviewsPage(page: number) {
  loadReviews(page)
}

async function submitReview() {
  if (!reviewValid.value || submittingReview.value) return
  submittingReview.value = true
  try {
    const payload: Record<string, string> = { body: reviewBody.value.trim() }
    if (reviewTitle.value) payload.title = reviewTitle.value
    const created = await api.post<any>(`/v1/products/${encodeURIComponent(productCode.value)}/reviews`, payload)
    reviewTitle.value = ''
    reviewBody.value = ''
    const pending = reviewsRequireApproval.value || String(created?.status || '') === 'pending'
    notify(pending ? t('نظر شما پس از تایید مدیر نمایش داده می‌شود') : t('نظر شما با موفقیت ثبت شد.'))
    await loadReviews(0)
  } catch (error: any) {
    notify(error?.message || t('ثبت نظر ناموفق بود.'), 'error')
  } finally {
    submittingReview.value = false
  }
}

/**
 * Guest checkout: browsing (and the cart) never requires an account. Guests
 * add to their local cart and are asked to register only at checkout time.
 */
async function addToCart(plan: any, silent = false) {
  const key = String(plan.database_id || plan.id)
  if (!auth.isAuthenticated) {
    const added = guestCart.addItem({
      planId: key,
      productId: code.value,
      productName: name.value,
      planName: planDisplayName(plan),
      productIcon: iconUrl.value || null,
      price: Number(plan.sale_price ?? plan.priceAmount ?? 0),
      quantity: 1,
      currency: plan.currency || 'IRR',
      durationSeconds: plan.durationSeconds ?? null
    }, Number(plan.maxCartQuantity ?? 0))
    if (added && !silent) notify(t('پلن به سبد خرید اضافه شد.'))
    return added
  }
  adding.value = key
  try {
    sessionStorage.removeItem('rayler.cart.checkout.idempotency')
    await api.post('/v1/cart/items', { planId: key, quantity: 1 })
    window.dispatchEvent(new CustomEvent('rayler:cart-updated'))
    await loadCartState()
    if (!silent) notify(t('پلن به سبد خرید اضافه شد.'))
    return true
  } catch (error: any) {
    notify(error?.message || t('افزودن به سبد ناموفق بود.'), 'error')
    return false
  } finally {
    adding.value = ''
  }
}

/**
 * "Buy & checkout": adds the plan and immediately moves the buyer forward.
 * Guests land on the register form first (with a return path to the cart);
 * signed-in users go straight to the cart to finalize the order.
 */
async function buyNow(plan: any) {
  const key = String(plan.database_id || plan.id)
  const added = await addToCart(plan, true)
  if (!added) return
  if (!auth.isAuthenticated) {
    await router.push({ name: 'login', query: { next: '/cart', register: '1' } })
    return
  }
  if (paymentsEnabled.value) {
    // Direct one-plan checkout keeps its own idempotency key.
    buying.value = key
    try {
      const result = await api.post<any>('/v1/checkout', {
        plan_id: key,
        idempotency_key: crypto.randomUUID()
      })
      if (result?.payment_url) {
        notify(t('سفارش شما ثبت شد؛ در حال انتقال به درگاه پرداخت'))
        window.location.assign(result.payment_url)
        return
      }
    } catch (error: any) {
      notify(error?.message || t('شروع پرداخت ناموفق بود.'), 'error')
    } finally { buying.value = '' }
  }
  await router.push('/cart')
}

onMounted(load)
watch(productCode, load)
</script>

<style scoped>
.product-detail-page{max-width:1240px}
.back-link{display:inline-flex;align-items:center;gap:8px;color:#c8f169;font-size:11px;font-weight:800;background:none;border:0;cursor:pointer;font-family:inherit;padding:0}
.back-link:hover{text-decoration:underline}

/* hero — balanced two-column layout: identity + quick facts, banner-aware.
   min-height:0 overrides the old global .detail-hero{min-height:350px} rule. */
.detail-hero{position:relative;overflow:hidden;min-height:0;padding:clamp(20px,3vw,30px);border-radius:22px;background:linear-gradient(160deg,#151d2b,#0d1320);isolation:isolate}
.detail-hero-banner-art{position:absolute;inset:0;pointer-events:none;opacity:.62}
.detail-hero-banner-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none}
.detail-hero-overlay{position:absolute;inset:0;pointer-events:none;background:linear-gradient(to top,rgba(9,12,18,.94) 4%,rgba(9,12,18,.55) 46%,rgba(9,12,18,.18) 78%),linear-gradient(to left,rgba(9,12,18,.72),transparent 55%)}
.detail-hero-inner{position:relative;display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:clamp(18px,3vw,34px)}
.detail-hero-main{display:flex;align-items:center;gap:clamp(16px,2.4vw,26px);min-width:0;flex-wrap:wrap}
.detail-hero-logo{flex:none;display:grid;place-items:center;width:clamp(72px,8vw,92px);height:clamp(72px,8vw,92px);border:1px solid rgba(255,255,255,.22);border-radius:24px;background:rgba(10,15,22,.85);box-shadow:0 18px 45px rgba(0,0,0,.5);overflow:hidden;color:#c8f169;font-size:26px;font-weight:900}
.detail-hero-logo img{width:100%;height:100%;object-fit:contain;padding:10px}
.detail-hero-copy{min-width:0}
.detail-hero-chips{display:flex;flex-wrap:wrap;gap:7px;margin-bottom:10px}
.detail-hero-chips .chip{display:inline-flex;align-items:center;gap:6px}
.detail-hero-copy h1{margin:0 0 8px;font-size:clamp(24px,3.6vw,36px);color:#f4f7fb;line-height:1.4;letter-spacing:-.5px}
.detail-hero-code{display:inline-block;padding:4px 10px;border:1px dashed rgba(190,205,225,.3);border-radius:8px;color:#9aa8b9;font-size:10px;letter-spacing:.12em;direction:ltr}
.detail-hero-copy p{margin:12px 0 0;max-width:600px;color:#c3cedd;font-size:12px;line-height:2.1;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
/* quick facts column fills the end side — no more empty space */
.detail-hero-side{display:grid;gap:9px;min-width:172px;padding:16px 18px;border:1px solid rgba(190,205,225,.16);border-radius:16px;background:rgba(10,15,22,.66);backdrop-filter:blur(10px)}
.hero-side-item{display:flex;align-items:center;justify-content:space-between;gap:14px}
.hero-side-item + .hero-side-item{border-top:1px solid rgba(190,205,225,.1);padding-top:9px}
.hero-side-label{display:inline-flex;align-items:center;gap:6px;color:#8b98a9;font-size:9.5px;font-weight:800}
.hero-side-label svg{color:#c8f169}
.hero-side-item b{color:#eef3ea;font-size:11.5px;font-weight:900}
.hero-side-item.ok b{color:#a9e47f}
.hero-side-item.off b{color:#e9c78d}

/* related game card */
.detail-game-card{padding:16px 18px;margin-top:14px}

/* developers carousel (aside, between PRODUCT INFORMATION and the help card) */
.detail-devs{padding:14px 16px}
.detail-devs-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px}
.detail-devs-count{display:grid;place-items:center;min-width:24px;height:20px;padding:0 7px;border:1px solid rgba(200,241,105,.3);border-radius:7px;background:rgba(200,241,105,.08);color:#c8f169;font-size:9px;font-weight:900}
.dev-carousel{display:flex;align-items:stretch;gap:8px}
.dev-viewport{flex:1;min-width:0;overflow:hidden}
.dev-card-wrap{min-height:64px}
.dev-card{display:flex;align-items:center;gap:11px;min-height:64px;padding:10px 12px;border:1px solid rgba(190,205,225,.14);border-radius:13px;background:rgba(255,255,255,.025);color:inherit;text-decoration:none;min-width:0}
.dev-card.linked{cursor:pointer;transition:border-color .18s,background .18s,transform .18s}
.dev-card.linked:hover{transform:translateY(-2px);border-color:rgba(200,241,105,.42);background:rgba(200,241,105,.07)}
.dev-avatar{display:grid;place-items:center;width:40px;height:40px;flex:none;border:1px solid rgba(200,241,105,.28);border-radius:50%;background:rgba(200,241,105,.1);color:#c8f169;font-size:14px;font-weight:900;overflow:hidden}
.dev-avatar img{width:100%;height:100%;object-fit:cover}
.dev-meta{display:grid;gap:2px;min-width:0}
.dev-meta b{color:#dfe8f2;font-size:12px;font-weight:850;max-width:160px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dev-meta small{color:#7f90a3;font-size:9px;font-family:ui-monospace,monospace;overflow:hidden;text-overflow:ellipsis}
.dev-arrow{flex:none;color:#8b98a9;transition:color .18s}
.dev-card.linked:hover .dev-arrow{color:#dcf6a8}
.dev-nav{flex:none;display:grid;place-items:center;width:26px;border:1px solid rgba(190,205,225,.14);border-radius:10px;background:rgba(255,255,255,.025);color:#8b98a9;cursor:pointer;transition:border-color .18s,color .18s,background .18s;font:inherit;padding:0}
.dev-nav:hover{border-color:rgba(200,241,105,.4);color:#d8f5a4;background:rgba(200,241,105,.07)}
.dev-dots{display:flex;align-items:center;justify-content:center;gap:6px;margin-top:10px}
.dev-progress-track{height:2px;margin-top:8px;border-radius:99px;background:rgba(190,205,225,.12);overflow:hidden}
.dev-progress{display:block;height:100%;width:0;border-radius:inherit;background:linear-gradient(270deg,#c8f169,#8ed6e7);animation:dev-progress 4s linear forwards}
@keyframes dev-progress{from{width:0}to{width:100%}}
.dev-dot{width:6px;height:6px;padding:0;border:0;border-radius:50%;background:rgba(190,205,225,.25);cursor:pointer;transition:background .18s,transform .18s}
.dev-dot.active{background:#c8f169;transform:scale(1.3)}
.dev-slide-enter-active,.dev-slide-leave-active{transition:transform .32s cubic-bezier(.2,.75,.2,1),opacity .26s}
.dev-slide-enter-from{transform:translateX(16px);opacity:0}
.dev-slide-leave-to{transform:translateX(-16px);opacity:0}
.detail-inline-ad{display:block;border-radius:14px;overflow:hidden}
.detail-game-title{margin-bottom:12px}
.eyebrow{display:inline-flex;align-items:center;gap:8px;color:#c8f169;font-size:9.5px;font-weight:900;letter-spacing:.18em}
.eyebrow-mark{width:17px;height:2px;border-radius:2px;background:linear-gradient(90deg,#c8f169,transparent)}
.detail-game-link{display:flex;align-items:center;gap:14px;color:inherit;text-decoration:none;min-width:0}
.dg-art{flex:none;display:grid;place-items:center;width:54px;height:54px;border:1px solid color-mix(in srgb,var(--game-color) 38%,transparent);border-radius:15px;background:radial-gradient(circle at 30% 20%,color-mix(in srgb,var(--game-color) 20%,transparent),rgba(10,15,22,.7));color:color-mix(in srgb,var(--game-color) 80%,#fff)}
.dg-art img{width:32px;height:32px;object-fit:contain}
.dg-meta{display:grid;gap:4px;flex:1;min-width:0}
.dg-meta b{color:#eef3ea;font-size:14px}
.dg-meta small{color:#8b98a9;font-size:10.5px}
.dg-arrow{flex:none;display:grid;place-items:center;width:34px;height:34px;border:1px solid rgba(190,205,225,.16);border-radius:11px;color:#8b98a9;transition:transform .2s,background .2s,color .2s}
.detail-game-link:hover .dg-arrow{transform:translate(-3px,-3px);background:var(--game-color);color:#11170c}

/* learning section */
.learning-cta{display:flex;align-items:center;gap:14px;padding:16px;border:1px solid rgba(200,241,105,.25);border-radius:15px;background:radial-gradient(circle at 0 0,rgba(200,241,105,.09),transparent 45%),rgba(255,255,255,.02);flex-wrap:wrap}
.learning-cta.locked{border-color:rgba(190,205,225,.16)}
.learning-cta-icon{flex:none;display:grid;place-items:center;width:46px;height:46px;border:1px solid rgba(200,241,105,.3);border-radius:13px;background:rgba(200,241,105,.08);color:#c8f169}
.learning-cta.locked .learning-cta-icon{border-color:rgba(190,205,225,.2);background:rgba(255,255,255,.04);color:#8b98a9}
.learning-cta-copy{display:grid;gap:5px;flex:1;min-width:220px}
.learning-cta-copy b{color:#eef3ea;font-size:13px}
.learning-cta-copy small{color:#8b98a9;font-size:10.5px;line-height:1.9}
.learning-note{padding:8px 12px;border-radius:10px;background:rgba(255,255,255,.04);color:#8b98a9;font-size:10px;font-weight:800}

/* layout */
.detail-layout{display:grid;grid-template-columns:minmax(0,1fr) 320px;gap:16px;align-items:start;margin-top:14px}
.detail-main{display:grid;gap:16px;min-width:0}
.detail-aside{position:sticky;top:88px;display:grid;gap:14px}

/* plans */
.plans-list{display:grid;gap:14px}
.plan-card-store{position:relative;padding:18px;border:1px solid rgba(190,205,225,.13);border-radius:16px;background:rgba(255,255,255,.02)}
.plan-card-store.is-popular{border-color:rgba(200,241,105,.45);box-shadow:0 0 34px rgba(200,241,105,.07)}
.plan-popular-tag{position:absolute;top:-11px;inset-inline-start:16px;display:inline-flex;align-items:center;gap:5px;padding:5px 11px;border-radius:9px;background:linear-gradient(135deg,#d6f68d,#a9d94a);color:#11160c;font-size:9px;font-weight:900}
.plan-card-top{display:flex;align-items:flex-start;justify-content:space-between;gap:14px;flex-wrap:wrap}
.plan-card-top h3{margin:0 0 7px;font-size:15.5px;color:#f0f4e8}
.plan-meta-line{display:flex;align-items:center;flex-wrap:wrap;gap:7px;margin:0;color:#8b98a9;font-size:9.5px;font-weight:700}
.plan-meta-line i{width:3px;height:3px;border-radius:50%;background:rgba(190,205,225,.3)}
.plan-meta-line svg{color:#c8f169}
.plan-price{display:grid;gap:3px;justify-items:end;text-align:end}
.plan-sale-label{display:inline-flex;align-items:center;gap:5px;color:#ffe0a5;font-size:9px;font-weight:800}
.plan-price del{color:#788596;font-size:10px}
.plan-price strong{color:#f4f7fb;font-size:17px;font-weight:900}
.plan-price small{color:#8998aa;font-size:9px}
.plan-features{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px;margin:16px 0;padding:15px 0;border-top:1px solid rgba(190,205,225,.1);border-bottom:1px solid rgba(190,205,225,.1);list-style:none}
.plan-features li{display:flex;align-items:center;gap:11px;min-height:44px;padding:10px 13px;border:1px solid rgba(190,205,225,.11);border-radius:12px;background:rgba(255,255,255,.022);color:#c5d0de;font-size:12px;font-weight:700;line-height:1.8;transition:border-color .18s,background .18s}
.plan-features li:hover{border-color:rgba(200,241,105,.3);background:rgba(200,241,105,.045)}
.plan-features li svg{color:#7ed4b0;flex:none;width:16px;height:16px}
.plan-features li.plan-exclusive{border-color:rgba(200,241,105,.35);background:rgba(200,241,105,.06);color:#dbe9c4}
.plan-features li.plan-exclusive em{font-style:normal;padding:3px 8px;border-radius:7px;background:rgba(200,241,105,.14);color:#c8f169;font-size:8.5px;font-weight:900;margin-inline-start:auto;white-space:nowrap}
.product-story-panel{padding:clamp(22px,4vw,42px);color:#d5dce5;font-size:14px;line-height:2.3;overflow-wrap:anywhere}
.purchase-terms{margin:0 0 13px;color:#7d8ea1;font-size:9.5px}
.purchase-terms a{color:#c8f169}
.plan-actions{display:flex;gap:9px;flex-wrap:wrap}
.plan-actions .btn{flex:1;min-width:150px}

/* reviews */
.reviews-list{display:grid;gap:13px;margin-bottom:14px}
.review-item{display:grid;grid-template-columns:42px minmax(0,1fr);gap:12px;padding:13px;border:1px solid rgba(190,205,225,.1);border-radius:13px;background:rgba(255,255,255,.02)}
.review-avatar{width:42px;height:42px;border-radius:13px;overflow:hidden;display:grid;place-items:center;background:rgba(200,241,105,.1);border:1px solid rgba(200,241,105,.2);color:#c8f169;font-weight:900}
.review-avatar img{width:100%;height:100%;object-fit:cover}
.review-head{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.review-head b{font-size:11.5px;color:#e8eef7}
.review-head time{font-size:9px;color:#7d8ea1}
.level-chip{display:inline-flex;padding:2px 7px;border-radius:6px;border:1px solid rgba(190,205,225,.2);background:rgba(255,255,255,.04);color:#9aa8b9;font-size:8.5px;font-weight:900;direction:ltr}
.bad-sport-chip{display:inline-flex;padding:2px 7px;border-radius:6px;background:rgba(231,189,122,.14);color:#e7bd7a;font-size:8.5px;font-weight:900;font-style:normal}
.review-body h4{margin:8px 0 4px;font-size:12.5px;color:#e8eef7}
.review-body p{margin:0;color:#b8c3d2;font-size:11.5px;line-height:2.1;white-space:pre-wrap}
.review-composer{display:grid;gap:12px;margin-top:16px;padding-top:16px;border-top:1px solid rgba(190,205,225,.12)}
.review-composer-actions{display:flex;justify-content:flex-end}
.review-login-hint{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:14px;padding:13px;border-radius:12px;background:rgba(255,255,255,.025);color:#8b98a9;font-size:11px;flex-wrap:wrap}

/* aside */
.detail-facts{padding:18px;display:grid;gap:10px}
.detail-facts .eyebrow{color:#c8f169;font-size:9px;letter-spacing:.2em;margin-bottom:4px}
.info-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border:1px solid rgba(190,205,225,.09);border-radius:11px;background:rgba(255,255,255,.018)}
.info-label{display:inline-flex;align-items:center;gap:7px;color:#8b98a9;font-size:10px;font-weight:700}
.info-label svg{color:#c8f169}
.info-row b{color:#e0e7f0;font-size:11px;text-align:end;overflow-wrap:anywhere}
.info-row b.has-access{color:#c8f169}
.info-row b.no-access{color:#9aa8b9}
.info-row-feature{flex-direction:column;align-items:stretch}
.info-row-feature b{text-align:start}

.help-card{display:grid;gap:9px;padding:18px;justify-items:start;color:#8b98a9}
.help-card svg{color:#7ed4b0}
.help-card b{color:#e8eef7;font-size:12.5px}
.help-card p{margin:0;font-size:10.5px;line-height:2.1}
.help-links{display:flex;gap:14px;flex-wrap:wrap;margin-top:4px}
.text-link{display:inline-flex;align-items:center;gap:5px;color:#c8f169;font-size:10.5px;font-weight:800}

@media (prefers-reduced-motion:reduce){
  .dev-slide-enter-active,.dev-slide-leave-active{transition:none}
  .dev-progress{animation:none;width:0}
}

@media (max-width:980px){
  .detail-layout{grid-template-columns:1fr}
  .detail-aside{position:static}
  .detail-hero-inner{grid-template-columns:1fr}
  .detail-hero-side{grid-template-columns:repeat(2,1fr);min-width:0}
  .hero-side-item{flex-direction:column;align-items:flex-start;gap:5px}
  .hero-side-item + .hero-side-item{border-top:none;padding-top:0}
}
@media (max-width:640px){
  .plan-actions{flex-direction:column}
  .plan-actions .btn{width:100%}
  .plan-price{justify-items:start;text-align:start;width:100%}
  .detail-hero-side{grid-template-columns:1fr}
}
</style>
