# Rayler Website — تغییرات این نسخه

## ۱) ورود و نشست (رفع باگ مهم)
- توکن‌ها از `sessionStorage` به **`localStorage`** منتقل شدند؛ دیگر با باز کردن تب جدید از شما خواسته نمی‌شود دوباره لاگین کنید.
- **همگام‌سازی بین تب‌ها**: لاگین/خروج در یک تب، بقیه تب‌ها را هم به‌روز می‌کند.

## ۲) تقویم ایرانی (جلالی)
- کامپوننت جدید `JalaliDatePicker` (بدون وابستگی خارجی؛ تبدیل دقیق jalaali) — در **ساخت کد تخفیف** و هر تاریخ‌گیری دیگری استفاده می‌شود.
- همه‌ی نمایش تاریخ‌ها با `formatDate` / `formatDateOnly` روی تقویم شمسی است.

## ۳) واحد پول
- همه‌ی مبالغ با `formatMoney` به **ریال** نمایش داده می‌شوند؛ تومان/دلار از UI حذف شد (پلن‌ها و کد تخفیف فقط IRR).

## ۴) پنل ادمین — دسترسی‌ها
- بخش‌های «انتشارهای لانچر»، «گزارش فعالیت‌ها» و «تنظیمات سایت» فقط برای ابرمدیر/مالک رندر می‌شوند (روت‌ها هم محافظت شده‌اند) و دکمه‌های ساخت/ویرایش محصول، پلن و ریلیز برای ادمین عادی مخفی‌اند.
- **مدیریت لایسنس‌ها**: نمایش کلید با ماسک/نمایش کامل + کپی + جستجوی کلید فعلی و قبلی + **تاریخچه کلیدهای قبلی (فقط ادمین)** + دکمه «تولید کلید جدید».
- **حساب‌های کاربری**: تیک طلایی «★ مالک سیستم»، برچسب «محافظت‌شده» برای مالک، دکمه **انتقال مالکیت** (فقط خود مالک)، توضیح قاعده‌ی قدامت ابرمدیرها.

## ۵) بج‌های نقش در کامیونیتی
- پست‌ها و پاسخ‌ها: بج **★ مالک** (طلایی)، **ابرمدیر** (آبی)، **مدیر** (بنفش) — از دیتای سرور (`owner/superuser/admin`).

## ۶) صفحه اصلی و دانلود
- بخش جدید **«لانچر رسمی Rayler»** در صفحه اصلی + دکمه «دانلود لانچر» در هیرو.
- صفحه `/download` بازنویسی شد: **همیشه آخرین نسخه** دانلود می‌شود (`version=latest`) و **لیست نسخه‌ها حذف شد**؛ راهنمای نصب اضافه شد.
- بخش «بازی موردنظرت را انتخاب کن»: **جستجوی زنده بین بازی‌ها** + آیکون هر بازی.

## ۷) فروشگاه
- فیلتر «همه بازی‌ها» در فروشگاه الان **آیکون‌دار** است (کامپوننت `AppSelect` از خروجی `image` پشتیبانی می‌کند).

## ۸) چت آنلاین Realtime
- ویجت پشتیبانی و پنل «چت آنلاین» ادمین به **SSE** وصل شده‌اند؛ پیام‌ها بدون تاخیر می‌آیند (polling فقط fallback).

## ۹) UI/UX
- **بک‌گراند گرید پررنگ‌تر** شد (opacity و شدت خط‌ها بیشتر شد).
- همه‌ی صفحات عمومی **padding بالا** دارند و به nav نمی‌چسبند (`site-main`).
- دکمه‌ی **حذف در کارت محصول ادمین** دیگر بیرون نمی‌زند (چیدمان کارت‌ها wrap می‌شود).
- ریزترجمه‌های فارسی/انگلیسی برای تمام متن‌های جدید اضافه شد.

## GSAP motion engine (2026-11-25)

- Added GSAP 3.15.1 and the official ScrollTrigger plugin through a pinned, asynchronous CDN loader with jsDelivr/unpkg fallback.
- Integrated scroll-scrubbed parallax and layered motion on the home page.
- Added continuous console-orbit animation, ambient light motion and scroll-triggered catalog UI animation.
- Added launcher orbital rings, floating preview, animated status bar and scroll-triggered content reveals.
- Upgraded the shared reveal directive to use GSAP + ScrollTrigger when available, retaining the CSS/IntersectionObserver fallback and reduced-motion support.
- Added lifecycle-scoped GSAP contexts so route changes revert tweens and ScrollTriggers instead of leaking them.
