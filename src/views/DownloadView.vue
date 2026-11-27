<template>
  <div class="view-stack container download-view" ref="downloadRoot">
    <!-- ============ Hero: copy + the ONLY download actions + glass release card ============ -->
    <section class="content-panel download-hero">
      <div class="download-hero-copy">
        <span class="eyebrow"><i class="eyebrow-mark"/>{{ $t('RAYLER LAUNCHER') }}</span>
        <h1>{{ $t('دانلود لانچر رسمی Rayler') }}</h1>
        <p class="download-hero-lead">{{ $t('همیشه آخرین نسخه پایدار لانچر را دریافت می‌کنید؛ بسته امضاشده و از نظر یکپارچگی بررسی‌شده است. لازم نیست نسخه‌ای انتخاب کنید.') }}</p>
        <div class="download-hero-actions">
          <button v-if="latestRelease?.has_setup" class="btn btn-primary btn-lg" :disabled="downloading" @click="downloadLatest('setup')">
            <Loader2 v-if="downloading" :size="18" class="animate-spin" />
            <Download v-else :size="18" />
            {{ $t('دریافت نصب‌کننده (Setup)') }}
          </button>
          <button v-if="latestRelease?.has_msi" class="btn btn-outline btn-lg" :disabled="downloading" @click="downloadLatest('msi')">
            {{ $t('دانلود MSI') }}
          </button>
        </div>
        <p v-if="!auth.isAuthenticated" class="download-login-hint">{{ $t('برای دانلود ابتدا وارد حساب خود شوید.') }}</p>
      </div>

      <!-- Launcher console: terminal-style release panel (no glass card) -->
      <aside class="launcher-console" :aria-label="$t('آخرین نسخه پایدار')">
        <header class="lc-head" dir="ltr">
          <span class="lc-dot r"/><span class="lc-dot y"/><span class="lc-dot g"/>
          <b>rayler-launcher · stable</b>
          <span class="lc-live"><i/>{{ $t('آماده دریافت') }}</span>
        </header>
        <div class="lc-body" dir="ltr">
          <p class="lc-line"><span class="lc-key">channel</span><span class="lc-val">stable</span></p>
          <p class="lc-line"><span class="lc-key">version</span><span class="lc-val accent">v{{ latestRelease?.version || '—' }}</span></p>
          <p class="lc-line"><span class="lc-key">platform</span><span class="lc-val">windows · x64</span></p>
          <p class="lc-line"><span class="lc-key">installers</span><span class="lc-val">{{ installersLabel }}</span></p>
          <p class="lc-line"><span class="lc-key">signature</span><span class="lc-val ok">signed ✓ verified</span></p>
          <p class="lc-line lc-last"><span class="lc-key">released</span><span class="lc-val">{{ latestRelease ? formatDate(latestRelease.published_at || latestRelease.created_at) : '—' }}</span></p>
          <p class="lc-cursor">▍<span class="lc-cursor-note">{{ $t('دانلود امن و امضاشده از سرور رسمی Rayler') }}</span></p>
        </div>
      </aside>
    </section>

    <div v-if="loading" class="empty-inline">{{ $t('در حال دریافت اطلاعات نسخه...') }}</div>

    <template v-else>
      <!-- Release details (no download buttons here — the hero owns the only set) -->
      <section v-if="latestRelease" class="content-panel download-latest-panel" v-reveal>
        <div class="download-latest-head">
          <span class="download-launcher-badge"><AppWindow :size="18" /></span>
          <div>
            <span class="download-panel-kicker">{{ $t('جزئیات نسخه') }}</span>
            <h2 class="download-version" dir="ltr">v{{ latestRelease.version }}</h2>
          </div>
          <span class="status-badge published">{{ $t('منتشرشده') }}</span>
        </div>
        <div class="download-meta-grid">
          <div class="download-meta-item">
            <span>{{ $t('نصب‌کننده‌های در دسترس') }}</span>
            <strong>{{ installersLabel }}</strong>
          </div>
          <div class="download-meta-item">
            <span>{{ $t('پلتفرم') }}</span>
            <strong dir="ltr">{{ $t('Windows · x64') }}</strong>
          </div>
          <div class="download-meta-item">
            <span>{{ $t('تاریخ انتشار') }}</span>
            <strong>{{ formatDate(latestRelease.published_at || latestRelease.created_at) }}</strong>
          </div>
        </div>
        <div v-if="!latestRelease?.has_setup && !latestRelease?.has_msi" class="download-unavailable-note">
          {{ $t('برای این نسخه هنوز فایل نصب عمومی بارگذاری نشده است.') }}
        </div>
      </section>

      <div v-else class="empty-inline">{{ $t('هنوز نسخه‌ای برای دانلود منتشر نشده است؛ بعداً دوباره سر بزنید.') }}</div>

      <!-- ============ Install guide: numbered glass steps on a subtle rail ============ -->
      <section class="content-panel download-help-panel" v-reveal>
        <div class="section-heading">
          <div>
            <span class="eyebrow"><i class="eyebrow-mark"/>{{ $t('راهنمای نصب') }}</span>
            <h2>{{ $t('نصب و به‌روزرسانی خودکار') }}</h2>
            <p>{{ $t('چهار قدم ساده تا آماده‌شدن لانچر Rayler.') }}</p>
          </div>
        </div>
        <ol class="download-steps">
          <li class="download-step">
            <span class="download-step-marker liquid-glass"><Download :size="17" /></span>
            <div class="download-step-body">
              <div class="download-step-title">
                <span class="download-step-index" dir="ltr">01</span>
                <b>{{ $t('اجرای فایل Setup') }}</b>
              </div>
              <p>{{ $t('فایل نصب‌کننده (Setup) را دانلود و اجرا کنید؛ نیازی به دسترسی مدیر ویندوز (Administrator) نیست.') }}</p>
            </div>
          </li>
          <li class="download-step">
            <span class="download-step-marker liquid-glass"><PackageOpen :size="17" /></span>
            <div class="download-step-body">
              <div class="download-step-title">
                <span class="download-step-index" dir="ltr">02</span>
                <b>{{ $t('اگر Setup بلافاصله بسته شد') }}</b>
              </div>
              <p>{{ $t('اگر Setup بلافاصله بسته شد، فایل MSI را اجرا کنید — خطای واقعی نصب را نشان می‌دهد؛ یا نسخه قبلی را از تنظیمات ویندوز (Apps) حذف کنید و دوباره نصب کنید.') }}</p>
            </div>
          </li>
          <li class="download-step">
            <span class="download-step-marker liquid-glass"><MonitorSmartphone :size="17" /></span>
            <div class="download-step-body">
              <div class="download-step-title">
                <span class="download-step-index" dir="ltr">03</span>
                <b>{{ $t('نصب در پوشه RaylerLauncher') }}</b>
              </div>
              <p>{{ $t('نصب‌کننده فایل‌ها را در پوشه RaylerLauncher ذخیره می‌کند و میان‌بر Rayler را روی دسکتاپ و منوی استارت می‌سازد.') }}</p>
            </div>
          </li>
          <li class="download-step">
            <span class="download-step-marker liquid-glass"><RefreshCw :size="17" /></span>
            <div class="download-step-body">
              <div class="download-step-title">
                <span class="download-step-index" dir="ltr">04</span>
                <b>{{ $t('به‌روزرسانی خودکار') }}</b>
              </div>
              <p>{{ $t('به‌روزرسانی‌های بعدی به‌صورت خودکار از داخل خود لانچر نصب می‌شوند؛ همیشه آخرین نسخه را دارید.') }}</p>
            </div>
          </li>
        </ol>
      </section>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { AppWindow, Download, Loader2, MonitorSmartphone, PackageOpen, RefreshCw } from 'lucide-vue-next'
import { api, apiBase, formatDate, notify } from '../api/client'
import { useAuthStore } from '../stores/auth'
import { t } from '../i18n'
import { vReveal } from '../composables/useReveal'
import { useGsapMotion, supportsAmbientMotion } from '../composables/gsapMotion'

type AnyRecord = Record<string, any>

const auth = useAuthStore()
const router = useRouter()

const LAUNCHER_CODE = '__launcher__'

const downloadRoot = ref<HTMLElement | null>(null)
const latestInfo = ref<AnyRecord | null>(null)
const loading = ref(true)
const downloading = ref(false)

// Hero motion: one-shot intro plus a very subtle scroll-scrub on the release
// card. No ambient loops, no fake launcher window.
useGsapMotion(
  () => downloadRoot.value,
  (gsap, ScrollTrigger) => {
    const intro = gsap.timeline({ defaults: { ease: 'power3.out' } })
    intro.from('.download-hero-copy > *', { y: 24, autoAlpha: 0, stagger: .09, duration: .7 })
      .from('.launcher-console', { y: 26, autoAlpha: 0, scale: .96, duration: .8 }, '-=.5')
      .from('.lc-line', { x: -14, autoAlpha: 0, stagger: .07, duration: .5 }, '-=.5')
    if (ScrollTrigger && supportsAmbientMotion()) {
      gsap.to('.launcher-console', {
        y: -26,
        transformOrigin: '50% 50%',
        ease: 'none',
        scrollTrigger: { trigger: downloadRoot.value, start: 'top top', end: '+=420', scrub: 1.2 }
      })
    }
  }
)

// Single latest release, resolved server-side — the version list is never shown to users.
const latestRelease = computed<AnyRecord | null>(() => latestInfo.value)

const installersLabel = computed(() => {
  const release = latestRelease.value
  if (!release) return '—'
  return [release.has_setup ? 'Setup' : null, release.has_msi ? 'MSI' : null].filter(Boolean).join(' + ') || '—'
})

async function loadLatest() {
  loading.value = true
  try {
    const data = await api.get<AnyRecord[]>(`/v1/products/${LAUNCHER_CODE}/releases?channel=stable`)
    const list = Array.isArray(data) ? data : ((data as any)?.items || [])
    const published = list.filter((r: AnyRecord) => r.status === 'published')
    latestInfo.value = published.length ? published[0] : (list[0] || null)
  } catch (e: any) {
    notify(e?.message || t('دریافت اطلاعات نسخه ناموفق بود.'), 'error')
    latestInfo.value = null
  } finally {
    loading.value = false
  }
}

async function downloadLatest(kind: 'setup' | 'msi' = 'setup') {
  if (downloading.value) return
  if (kind === 'setup' && !latestRelease.value?.has_setup) return notify(t('فایل Setup برای این نسخه موجود نیست.'), 'error')
  if (kind === 'msi' && !latestRelease.value?.has_msi) return notify(t('فایل MSI برای این نسخه موجود نیست.'), 'error')
  if (!auth.isAuthenticated) {
    router.push({ name: 'login', query: { next: '/download' } })
    return
  }
  downloading.value = true
  try {
    // version=latest resolves to the highest published stable release on the server.
    const ticket = await api.post<AnyRecord>('/v1/download', {
      product_id: LAUNCHER_CODE,
      version: 'latest'
    })
    // The archive is reserved for authenticated in-launcher updates. Public
    // website downloads only expose optional EXE/MSI installers.
    const url = kind === 'setup' ? ticket?.setup_download_url : ticket?.setup_msi_download_url
    if (!url) throw new Error(t('این نوع فایل نصب برای نسخه فعلی موجود نیست.'))
    window.location.href = `${apiBase}${url}`
    notify(t('دانلود آخرین نسخه آغاز شد.'))
  } catch (e: any) {
    notify(e?.message || t('دانلود ناموفق بود.'), 'error')
  } finally {
    downloading.value = false
  }
}

onMounted(loadLatest)
</script>

<style scoped>
/* ---------- Hero: copy + release card, no decorative artwork ---------- */
.download-hero {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(300px, 380px);
  align-items: center;
  gap: clamp(22px, 4vw, 48px);
  padding: clamp(24px, 4vw, 42px);
  perspective: 1000px;
}
.download-hero-copy {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 14px;
  min-width: 0;
}
.download-hero .eyebrow { color: #c8f169; }
.download-hero-copy h1 {
  margin: 0;
  max-width: 640px;
  color: #f2f5fa;
  font-size: clamp(26px, 3.8vw, 40px);
  font-weight: 900;
  line-height: 1.5;
  letter-spacing: -.5px;
}
.download-hero-lead {
  margin: 0;
  max-width: 560px;
  color: #a7b4c6;
  font-size: 12px;
  line-height: 2.2;
}
.download-hero-actions { display: flex; flex-wrap: wrap; gap: 11px; margin-top: 6px; }
.download-login-hint { margin: 2px 0 0; color: #8b98a9; font-size: 10.5px; }

/* ---------- Launcher console (terminal-style release panel) ---------- */
.launcher-console {
  display: flex;
  flex-direction: column;
  width: min(430px, 100%);
  justify-self: center;
  border: 1px solid rgba(190, 205, 225, .14);
  border-radius: 18px;
  background: linear-gradient(170deg, #0c1420, #070c14 78%);
  box-shadow: 0 30px 80px rgba(0, 0, 0, .5), inset 0 1px rgba(255, 255, 255, .05);
  overflow: hidden;
  will-change: transform;
}
.lc-head {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 12px 15px;
  border-bottom: 1px solid rgba(255, 255, 255, .07);
  background: rgba(255, 255, 255, .025);
}
.lc-dot { width: 9px; height: 9px; border-radius: 50%; flex: none; }
.lc-dot.r { background: #ed7171; } .lc-dot.y { background: #ecca6d; } .lc-dot.g { background: #7ed4a0; }
.lc-head b { color: #aebdd0; font: 800 10px ui-monospace, monospace; letter-spacing: .04em; }
.lc-live { display: inline-flex; align-items: center; gap: 6px; margin-inline-start: auto; color: #c8f169; font-size: 8.5px; font-weight: 900; }
.lc-live i { width: 6px; height: 6px; border-radius: 50%; background: #c8f169; box-shadow: 0 0 10px #c8f169; }
.lc-body { padding: 16px 18px 18px; font-family: ui-monospace, monospace; }
.lc-line { display: flex; align-items: baseline; gap: 10px; margin: 0; padding: 5px 0; border-bottom: 1px dashed rgba(255, 255, 255, .05); }
.lc-line.lc-last { border-bottom: 0; }
.lc-key { flex: none; min-width: 92px; color: #5f7185; font-size: 10.5px; }
.lc-key::before { content: "> "; color: #3f5165; }
.lc-val { color: #cdd9e6; font-size: 11.5px; font-weight: 700; letter-spacing: .02em; }
.lc-val.accent { color: #d8f5a4; font-size: 13px; }
.lc-val.ok { color: #7ed4b0; }
.lc-cursor { display: flex; align-items: center; gap: 9px; margin: 14px 0 0; color: #c8f169; font-size: 11px; animation: lc-blink 1.1s steps(2, start) infinite; }
.lc-cursor-note { color: #8b98a9; font-family: inherit; font-size: 9px; font-weight: 700; letter-spacing: 0; }
@media (prefers-reduced-motion: reduce) { .lc-cursor { animation: none; } }
@keyframes lc-blink { 50% { opacity: .25; } }

/* ---------- Release details panel ---------- */
.download-latest-panel { display: flex; flex-direction: column; gap: 16px; }
.download-latest-head { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; }
.download-launcher-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 46px;
  height: 46px;
  border-radius: 14px;
  border: 1px solid var(--nova-line, rgba(190, 205, 225, .16));
  background: rgba(200, 241, 105, .12);
  color: #c8f169;
  flex-shrink: 0;
}
.download-panel-kicker {
  display: block;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: .16em;
  color: var(--nova-muted, #8b98a9);
  text-transform: uppercase;
}
.download-version {
  font-size: 26px;
  font-weight: 800;
  letter-spacing: -.02em;
  margin: 2px 0 0;
  color: #d8f5a4;
}
.download-latest-head .status-badge { margin-inline-start: auto; }
.download-meta-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
  gap: 10px;
}
.download-meta-item {
  border: 1px solid rgba(190, 205, 225, .14);
  border-radius: 12px;
  background: rgba(255, 255, 255, .03);
  padding: 10px 14px;
}
.download-meta-item span {
  display: block;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: .1em;
  color: #8b98a9;
  margin-bottom: 5px;
}
.download-meta-item strong { font-size: 14px; font-weight: 800; color: #eef0f6; }
.download-unavailable-note {
  padding: 12px 14px;
  border: 1px solid rgba(190, 205, 225, .14);
  border-radius: 12px;
  color: #8b98a9;
  font-size: 12px;
}

/* ---------- Install guide: numbered glass steps on a vertical rail ---------- */
.download-help-panel { display: flex; flex-direction: column; gap: 14px; }
.download-help-panel .eyebrow { color: #c8f169; }
.download-steps {
  position: relative;
  margin: 6px 0 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.download-steps::before {
  content: '';
  position: absolute;
  inset-inline-start: 24px;
  top: 26px;
  bottom: 26px;
  width: 1px;
  background: linear-gradient(180deg, rgba(200, 241, 105, .35), rgba(200, 241, 105, .04));
}
.download-step { display: flex; align-items: flex-start; gap: 16px; position: relative; }
.download-step-marker {
  position: relative;
  z-index: 1;
  display: grid;
  place-items: center;
  width: 49px;
  height: 49px;
  flex: none;
  border-radius: 15px;
  color: #d8f5a4;
}
.download-step-body { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 5px; padding-top: 3px; }
.download-step-title { display: flex; align-items: center; gap: 9px; flex-wrap: wrap; }
.download-step-index {
  color: #8b98a9;
  font-family: ui-monospace, monospace;
  font-size: 9.5px;
  font-weight: 800;
  letter-spacing: .14em;
}
.download-step-title b { color: #edf1f6; font-size: 12.5px; font-weight: 850; }
.download-step-body p { margin: 0; color: #a9b6c7; font-size: 11px; line-height: 2.1; }

/* ---------- Loader spin (scoped) ---------- */
.animate-spin { animation: dl-spin .9s linear infinite; }
@keyframes dl-spin { to { transform: rotate(360deg); } }

/* ---------- Responsive ---------- */
@media (max-width: 980px) {
  .download-hero { grid-template-columns: 1fr; }
  .launcher-console { width: 100%; max-width: 460px; }
}
@media (max-width: 640px) {
  .download-hero { padding: 22px 18px; }
  .download-hero-actions,
  .download-hero-actions .btn { width: 100%; }
  .download-hero-actions .btn { justify-content: center; }
  .download-latest-head .status-badge { margin-inline-start: 0; }
  .download-meta-grid { grid-template-columns: 1fr; }
  .download-step { gap: 13px; }
  .download-step-marker { width: 42px; height: 42px; border-radius: 13px; }
  .download-steps::before { inset-inline-start: 21px; }
}
</style>
