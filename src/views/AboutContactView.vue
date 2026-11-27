<template>
  <section class="container section-block about-page">
    <header class="about-hero content-panel"><span class="eyebrow">MEET RAYLER</span><h1>{{ $t('درباره Rayler') }}</h1><p>{{ $t('یک تجربه یکپارچه برای کشف، خرید و مدیریت ابزارهای دیجیتال و گیمینگ.') }}</p></header>
    <div class="about-grid">
      <article class="content-panel about-card"><span class="about-icon"><Gamepad2 :size="22"/></span><h2>{{ $t('ماموریت ما') }}</h2><p>{{ $t('Rayler بستری برای دسترسی شفاف، امن و ساده به ابزارهای دیجیتال و محصولات تخصصی گیمینگ است. این متن نمونه است و می‌توانید داستان و ارزش‌های برند را جایگزین کنید.') }}</p></article>
      <article class="content-panel about-card"><span class="about-icon"><ShieldCheck :size="22"/></span><h2>{{ $t('اعتماد و امنیت') }}</h2><p>{{ $t('تمرکز ما بر مدیریت امن حساب، لایسنس‌های قابل پیگیری، پرداخت مطمئن و پشتیبانی پاسخ‌گو است. جزئیات سیاست‌ها را می‌توانید در نسخه نهایی تکمیل کنید.') }}</p></article>
    </div>
    <section class="content-panel contact-panel"><div><span class="eyebrow">CONTACT</span><h2>{{ $t('تماس با ما') }}</h2><p>{{ $t('برای پرسش، پیشنهاد یا پیگیری سفارش از راه‌های ارتباطی زیر استفاده کنید.') }}</p></div><div class="contact-methods"><a href="mailto:support@example.com"><Mail :size="17"/><span><small>{{ $t('ایمیل پشتیبانی') }}</small><b>support@example.com</b></span></a><a href="/account/support"><LifeBuoy :size="17"/><span><small>{{ $t('مرکز پشتیبانی') }}</small><b>{{ $t('ثبت درخواست پشتیبانی') }}</b></span></a></div></section>
  </section>
</template>
<script setup lang="ts">
import { Gamepad2, LifeBuoy, Mail, ShieldCheck } from 'lucide-vue-next'
</script>
<style scoped>
.about-page{max-width:1080px}.about-hero{padding:clamp(28px,5vw,52px);background:radial-gradient(ellipse at 82% 18%,rgba(200,241,105,.13),transparent 43%),var(--panel)}.about-hero h1{margin:12px 0;font-size:clamp(28px,4vw,44px)}.about-hero p,.about-card p,.contact-panel p{color:var(--muted);font-size:12px;line-height:2.1}.about-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin:16px 0}.about-card{padding:24px}.about-icon{display:grid;place-items:center;width:44px;height:44px;border:1px solid rgba(200,241,105,.25);border-radius:13px;background:rgba(200,241,105,.08);color:var(--accent)}.about-card h2,.contact-panel h2{margin:16px 0 8px;font-size:17px}.contact-panel{display:grid;grid-template-columns:1fr 1fr;gap:20px;padding:24px}.contact-methods{display:grid;gap:10px}.contact-methods a{display:flex;gap:12px;align-items:center;padding:13px;border:1px solid var(--line);border-radius:12px;color:var(--text);text-decoration:none}.contact-methods a>svg{color:var(--accent)}.contact-methods span{display:grid;gap:3px}.contact-methods small{color:var(--muted)}@media(max-width:650px){.about-grid,.contact-panel{grid-template-columns:1fr}}
</style>
