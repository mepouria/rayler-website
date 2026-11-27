<template>
  <div class="advertise-page">
    <!-- Hero -->
    <section class="adv-hero">
      <div class="adv-hero-copy">
        <span class="eyebrow">ADVERTISE WITH RAYLER</span>
        <h1>{{ $t('پیامت را جایی بگذار که گیمرها هستند.') }}</h1>
        <p>
          {{ $t('Rayler خانه جامعه گیمرهای ایرانی است؛ ابزارها، کامیونیتی و محتوای Intel. کمپین تو دقیقاً همان‌جایی دیده می‌شود که مخاطب واقعی‌ات وقتش را می‌گذراند - بدون مزاحمت، با شفافیت کامل.') }}
        </p>
        <div class="adv-hero-cta">
          <a :href="contactHref" class="btn btn-primary">{{ $t('درخواست تعرفه تبلیغات') }} <ArrowUpLeft :size="15"/></a>
          <RouterLink to="/about" class="btn btn-quiet">{{ $t('راه‌های ارتباطی') }}</RouterLink>
        </div>
      </div>
      <div class="adv-hero-art" aria-hidden="true">
        <div class="adv-art-card"><Megaphone :size="30"/><b>Top Bar</b><small>{{ $t('نوار بالای سایت') }}</small></div>
        <div class="adv-art-card"><LayoutGrid :size="30"/><b>Ad Boxes</b><small>{{ $t('باکس‌های داخل صفحات') }}</small></div>
        <div class="adv-art-card"><MonitorPlay :size="30"/><b>Video Pre-roll</b><small>{{ $t('پخش قبل از ویدیو') }}</small></div>
      </div>
    </section>

    <!-- Placement showcase -->
    <section class="content-panel adv-section">
      <header class="adv-section-head"><span class="eyebrow">PLACEMENTS</span><h2>{{ $t('جایگاه‌های تبلیغاتی') }}</h2></header>
      <div class="adv-placements">
        <article v-for="item in placements" :key="item.title" class="adv-placement">
          <span class="adv-placement-icon"><component :is="item.icon" :size="22"/></span>
          <b>{{ item.title }}</b>
          <p>{{ item.description }}</p>
          <ul v-if="item.points"><li v-for="point in item.points" :key="point">{{ point }}</li></ul>
        </article>
      </div>
    </section>

    <!-- Why Rayler -->
    <section class="content-panel adv-section">
      <header class="adv-section-head"><span class="eyebrow">WHY RAYLER</span><h2>{{ $t('چرا تبلیغ در Rayler؟') }}</h2></header>
      <div class="adv-why">
        <div class="adv-why-item"><Target :size="20"/><b>{{ $t('مخاطب دقیق') }}</b><p>{{ $t('کاربران ما گیمرهای واقعی و خریداران ابزار هستند؛ تبلیغ تو برای آدم درست نمایش داده می‌شود.') }}</p></div>
        <div class="adv-why-item"><ShieldCheck :size="20"/><b>{{ $t('بدون مزاحمت') }}</b><p>{{ $t('همه تبلیغات با برچسب «تبلیغ» مشخص می‌شوند و هیچ پاپ‌آپ یا لایه مزاحمی وجود ندارد.') }}</p></div>
        <div class="adv-why-item"><BarChart3 :size="20"/><b>{{ $t('گزارش شفاف') }}</b><p>{{ $t('نرخ نمایش و کلیک هر کمپین با شمارش واقع‌بینانه (فقط دیدن واقعی) گزارش می‌شود.') }}</p></div>
        <div class="adv-why-item"><CalendarClock :size="20"/><b>{{ $t('زمان‌بندی دقیق') }}</b><p>{{ $t('روز و ساعت نمایش کمپین را خودت تعیین کن؛ ساعت طلایی مخاطب‌ات دست خودت است.') }}</p></div>
      </div>
    </section>

    <!-- Stats strip -->
    <section class="adv-stats">
      <div class="adv-stat"><b>Intel</b><span>{{ $t('مطبوعات گیمینگ') }}</span></div>
      <div class="adv-stat"><b>Community</b><span>{{ $t('گفتگوی گیمرها') }}</span></div>
      <div class="adv-stat"><b>Store</b><span>{{ $t('فروشگاه ابزار') }}</span></div>
      <div class="adv-stat"><b>Launcher</b><span>{{ $t('لانچر اختصاصی') }}</span></div>
    </section>

    <!-- CTA -->
    <section class="content-panel adv-cta">
      <h2>{{ $t('آماده شروع هستی؟') }}</h2>
      <p>{{ $t('تعرفه‌ها بر اساس جایگاه و مدت زمان کمپین محاسبه می‌شوند. برای دریافت تعرفه و رزرو جایگاه با ما در تماس باش.') }}</p>
      <a :href="contactHref" class="btn btn-primary btn-lg">{{ $t('دریافت تعرفه تبلیغات') }} <ArrowUpLeft :size="16"/></a>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { ArrowUpLeft, BarChart3, CalendarClock, LayoutGrid, Megaphone, MonitorPlay, ShieldCheck, Target } from 'lucide-vue-next'
import { t } from '../i18n'

const placements = [
  {
    icon: Megaphone,
    title: t('نوار بالا (Top Bar)'),
    description: t('یک جمله کوتاه + دکمه، در بالاترین نقطه سایت. بدون اسکرول دیده می‌شود.'),
    points: [t('حداکثر ۶۰ کاراکتر'), t('لینک مستقیم به مقصد شما'), t('در همه صفحات')],
  },
  {
    icon: LayoutGrid,
    title: t('باکس‌های تبلیغاتی'),
    description: t('باکس‌های گرافیکی داخل صفحات Intel و کامیونیتی؛ چند طرح مختلف قابل انتخاب.'),
    points: [t('عکس یا گیف تبلیغاتی'), t('برچسب «تبلیغ» شفاف'), t('چیدمان هم‌خوان با تم سایت')],
  },
  {
    icon: MonitorPlay,
    title: t('تبلیغ ویدیویی (Pre-roll)'),
    description: t('پخش قبل از ویدیوهای سایت؛ تصویری با شمارش معکوس یا ویدیویی با دکمه رد کردن.'),
    points: [t('مثل پخش‌کننده‌های بزرگ'), t('رد کردن بعد از چند ثانیه'), t('تاثیر بصری بالا')],
  },
]

const contactHref = computed(() => '/about#contact')
</script>

<style scoped>
.advertise-page{display:grid;gap:22px}
.adv-hero{position:relative;overflow:hidden;display:grid;grid-template-columns:1.1fr .9fr;gap:34px;align-items:center;padding:clamp(26px,5vw,54px);border-radius:26px;border:1px solid rgba(177,199,220,.12);background:radial-gradient(ellipse at 12% 0%,rgba(200,241,105,.08),transparent 46%),radial-gradient(ellipse at 90% 100%,rgba(88,184,223,.07),transparent 45%),linear-gradient(150deg,#121a26,#0a1017)}
.adv-hero-copy h1{margin:14px 0;font-size:clamp(24px,4vw,40px);line-height:1.5;letter-spacing:-.02em}
.adv-hero-copy p{max-width:560px;color:#93a3b4;font-size:12.5px;line-height:2.2;margin:0 0 20px}
.adv-hero-cta{display:flex;gap:10px;flex-wrap:wrap}
.adv-hero-art{display:grid;gap:10px}
.adv-art-card{display:flex;align-items:center;gap:14px;padding:16px 18px;border:1px solid rgba(177,199,220,.13);border-radius:16px;background:rgba(13,20,29,.7)}
.adv-art-card:nth-child(2){transform:translateX(-18px)}
.adv-art-card:nth-child(3){transform:translateX(-36px)}
.adv-art-card svg{color:#c8f169}
.adv-art-card b{display:block;font-size:12.5px}
.adv-art-card small{color:#7f8fa1;font-size:9.5px}
.adv-section{padding:clamp(20px,3vw,30px)}
.adv-section-head{margin-bottom:20px}
.adv-section-head h2{margin:10px 0 0;font-size:clamp(19px,2.6vw,26px)}
.adv-placements{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:14px}
.adv-placement{display:grid;gap:9px;align-content:start;padding:20px;border:1px solid rgba(177,199,220,.11);border-radius:17px;background:rgba(13,20,29,.55)}
.adv-placement-icon{display:grid;place-items:center;width:44px;height:44px;border-radius:13px;background:rgba(200,241,105,.09);border:1px solid rgba(200,241,105,.28);color:#c8f169}
.adv-placement b{font-size:13.5px}
.adv-placement p{margin:0;color:#8fa0b3;font-size:11px;line-height:2}
.adv-placement ul{margin:0;padding:0;list-style:none;display:grid;gap:5px}
.adv-placement li{position:relative;padding-inline-start:14px;color:#a7b6c5;font-size:10px}
.adv-placement li::before{content:"";position:absolute;inset-inline-start:0;top:7px;width:5px;height:5px;border-radius:50%;background:#c8f169}
.adv-why{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:14px}
.adv-why-item{display:grid;gap:8px;justify-items:start;padding:20px;border-radius:16px;border:1px solid rgba(177,199,220,.1);background:rgba(13,20,29,.5)}
.adv-why-item svg{color:#c8f169}
.adv-why-item b{font-size:12.5px}
.adv-why-item p{margin:0;color:#8fa0b3;font-size:10.5px;line-height:2}
.adv-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:12px}
.adv-stat{display:grid;gap:5px;justify-items:center;padding:22px 14px;border:1px solid rgba(177,199,220,.12);border-radius:18px;background:linear-gradient(150deg,rgba(200,241,105,.06),rgba(13,20,29,.6));text-align:center}
.adv-stat b{font-size:15px;color:#e9f7c8;letter-spacing:.04em}
.adv-stat span{color:#8fa0b3;font-size:10px}
.adv-cta{display:grid;justify-items:center;gap:12px;padding:clamp(26px,5vw,44px);text-align:center;border-color:rgba(200,241,105,.22)}
.adv-cta h2{margin:0;font-size:clamp(20px,3vw,28px)}
.adv-cta p{max-width:520px;margin:0;color:#93a3b4;font-size:12px;line-height:2.1}
@media (max-width:900px){
  .adv-hero{grid-template-columns:1fr}
  .adv-art-card:nth-child(2),.adv-art-card:nth-child(3){transform:none}
}
</style>
