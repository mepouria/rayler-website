<template>
  <section class="container section-block legal-page">
    <header class="legal-hero content-panel"><span class="eyebrow">RAYLER / LEGAL</span><h1>{{ $t('قوانین و شرایط استفاده') }}</h1><p>{{ $t('آخرین به‌روزرسانی: ۴ آذر ۱۴۰۵') }}</p></header>
    <div class="legal-content content-panel">
      <section><h2>{{ $t('۱. پذیرش شرایط') }}</h2><p>{{ $t('با ایجاد حساب، استفاده از وب‌سایت یا خرید هر محصول، موافقت خود را با این شرایط اعلام می‌کنید. در صورت نپذیرفتن هر بخش، از سرویس مربوط استفاده نکنید.') }}</p></section>
      <section><h2>{{ $t('۲. حساب کاربری و امنیت') }}</h2><p>{{ $t('مسئولیت نگهداری اطلاعات ورود، صحت اطلاعات پروفایل و فعالیت‌های انجام‌شده از طریق حساب بر عهده صاحب حساب است. هرگونه دسترسی مشکوک را از مسیر پشتیبانی گزارش کنید.') }}</p></section>
      <section><h2>{{ $t('۳. خرید، لایسنس و تمدید') }}</h2><p>{{ $t('هر پلن، مدت، ظرفیت و قابلیت‌های اعلام‌شده در صفحه همان محصول را دارد. لایسنس به حساب و محصول مشخص متصل است و انتقال یا اشتراک‌گذاری آن فقط در صورت ارائه قابلیت رسمی و تأیید سامانه مجاز است.') }}</p></section>
      <section><h2>{{ $t('۴. استفاده مجاز و وضعیت Bad Sport') }}</h2><p>{{ $t('استفاده از سرویس برای نقض قوانین، دسترسی غیرمجاز، مهندسی معکوس مخرب، توزیع غیرمجاز فایل‌ها یا آسیب به زیرساخت ممنوع است. Rayler می‌تواند در برابر سوءاستفاده، دسترسی را محدود یا تعلیق کند.') }}</p><p>{{ $t('برخلاف بن، وضعیت Bad Sport حساب را کاملاً نمی‌بندد؛ اما ارسال پست و دیدگاه در کامیونیتی، Intel و محصولات را محدود می‌کند. این وضعیت توسط مدیریت فعال یا غیرفعال می‌شود.') }}</p></section>
      <section><h2>{{ $t('۵. پرداخت و بازپرداخت') }}</h2><p>{{ $t('وضعیت نهایی سفارش بر اساس پاسخ معتبر درگاه و ثبت سرور تعیین می‌شود. درخواست‌های مربوط به پرداخت، تمدید یا بازپرداخت باید همراه شماره سفارش از طریق پشتیبانی پیگیری شوند. شرایط هر کمپین یا محصول ممکن است جزئیات تکمیلی داشته باشد.') }}</p></section>
      <section><h2>{{ $t('۶. تغییرات و پشتیبانی') }}</h2><p>{{ $t('ممکن است برای بهبود امنیت یا عملکرد، ویژگی‌ها و این شرایط به‌روزرسانی شوند. نسخه جاری در همین صفحه منتشر می‌شود و کانال پشتیبانی رسمی در دسترس کاربران قرار دارد.') }}</p></section>
      <p class="legal-placeholder">{{ $t('این متن نمونه و قابل ویرایش است؛ پیش از انتشار نهایی، آن را با متن حقوقی مورد تأیید خود جایگزین کنید.') }}</p>
    </div>
  </section>
</template>
<style scoped>
.legal-page{max-width:980px}.legal-hero{position:relative;overflow:hidden;padding:clamp(24px,5vw,48px);background:radial-gradient(ellipse at 80% 10%,rgba(200,241,105,.12),transparent 48%),var(--panel)}.legal-hero h1{margin:12px 0 6px;font-size:clamp(26px,4vw,42px);letter-spacing:-1.3px}.legal-hero p{color:var(--muted);font-size:11px}.legal-content{display:grid;gap:24px;margin-top:16px;padding:clamp(20px,4vw,38px)}.legal-content section{padding-bottom:20px;border-bottom:1px solid var(--line)}.legal-content h2{margin:0 0 10px;font-size:16px}.legal-content p{margin:0;color:#aab5c4;font-size:12px;line-height:2.2}.legal-placeholder{padding:13px;border:1px dashed rgba(200,241,105,.3);border-radius:12px;color:#d5e6ad!important;background:rgba(200,241,105,.04)}
</style>
