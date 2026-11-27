<template>
  <div class="account-arena">
    <!-- ======================= skeleton ======================= -->
    <template v-if="loading">
      <section class="content-panel"><div class="rl-skeleton aa-sk-hero" /></section>
      <section class="content-panel"><div class="rl-skeleton aa-sk-strip" /></section>
      <section class="content-panel">
        <div class="aa-sk-cards">
          <div v-for="n in 4" :key="n" class="rl-skeleton aa-sk-card" />
        </div>
      </section>
    </template>

    <template v-else>
      <!-- ======================= warnings & limits (owner only) ======================= -->
      <section class="content-panel aa-mod" v-reveal>
        <header class="aa-sec-head">
          <div class="aa-sec-copy">
            <span class="eyebrow">CONDUCT &amp; LIMITS</span>
            <h2>{{ $t('هشدارها و محدودیت‌ها') }}</h2>
            <p>{{ $t('سابقه‌ی رفتاری این حساب؛ این بخش فقط برای خودت قابل مشاهده است.') }}</p>
          </div>
          <ShieldCheck v-if="!moderationFlagged" :size="18" class="aa-sec-icon calm"/>
          <ShieldAlert v-else :size="18" class="aa-sec-icon warn"/>
        </header>

        <div v-if="badSport" class="aa-mod-restrict">
          <BadSportBadge :label="$t('بدرفتار')" :until="badSportUntil"/>
          <div class="aa-bs-copy">
            <b>{{ $t('محدودیت فعالیت رفتاری') }}</b>
            <p>
              {{ badSportReason || $t('به دلیل رفتار نامناسب، ارسال پست و دیدگاه جدید در کامیونیتی برای این حساب محدود شده است.') }}
              <template v-if="badSportUntil">{{ $t('تا') }} {{ formatDateOnly(badSportUntil) }}.</template>
              <template v-else>{{ $t('این محدودیت دائمی است.') }}</template>
            </p>
          </div>
        </div>

        <ul v-if="warnings.length" class="aa-warn-list">
          <li v-for="(item, index) in warnings" :key="index" class="aa-warn-row">
            <span class="aa-warn-icon"><ShieldAlert :size="14"/></span>
            <div class="aa-warn-main">
              <b>{{ item?.reason || $t('تذکر رفتاری') }}</b>
              <small>{{ sourceLabel(item?.source) }} · {{ formatDate(item?.created_at) }}<template v-if="item?.expires_at"> · {{ $t('تا') }} {{ formatDateOnly(item.expires_at) }}</template></small>
            </div>
            <span class="aa-action-chip" :class="`act-${String(item?.action || 'warning')}`">{{ actionLabel(item?.action) }}</span>
          </li>
        </ul>

        <p v-if="!warnings.length && !badSport" class="aa-calm">
          <ShieldCheck :size="15"/>
          {{ $t('سابقه‌ی خوب — موردی ثبت نشده.') }}
        </p>
        <p v-else-if="strikes > 0" class="aa-strikes">
          <Flame :size="13"/>
          {{ $t('امتیاز تخلف فعال') }}: <b dir="ltr">{{ fa(strikes) }}</b>
        </p>
      </section>

      <!-- ======================= hero ======================= -->
      <section class="content-panel aa-hero" v-reveal>
        <svg class="aa-hero-bg" aria-hidden="true">
          <defs>
            <pattern id="aaHexPattern" width="56" height="64" patternUnits="userSpaceOnUse">
              <path d="M28 2 L54 18 V46 L28 62 L2 46 V18 Z" fill="none" stroke="rgba(177,199,220,.06)" stroke-width="1" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#aaHexPattern)" />
        </svg>

        <div class="aa-hero-copy">
          <span class="eyebrow"><span class="eyebrow-mark" />RAYLER ARENA / PROGRESSION HUB</span>
          <h1 class="aa-hero-title">
            {{ $t('آرنا') }}
            <span class="aa-hero-sep">/</span>
            <span class="aa-rank-name" :style="{ color: rankColor }">{{ rankName }}</span>
          </h1>
          <p class="aa-hero-sub">{{ $t('مسیر پیشرفت تو در رایِلر؛ XP جمع کن، رنکت را بالا ببر و جایزه‌های مسیر را باز کن.') }}</p>

          <div class="aa-rp-block">
            <div class="aa-bar-head">
              <b>{{ $t('امتیاز رنک (RP)') }}</b>
              <small v-if="maxRank">{{ $t('بالاترین رنک ممکن') }}</small>
              <small v-else><span dir="ltr">{{ fa(rpRemaining) }} RP</span> {{ $t('تا رنک بعدی') }}</small>
            </div>
            <div class="aa-bar">
              <i :style="{ width: rpPercent + '%', background: `linear-gradient(270deg, ${rankColor}, rgba(200,241,105,.95))` }" />
            </div>
            <small class="aa-bar-note">
              <span dir="ltr">{{ fa(rpProgress) }} / {{ fa(rpSpan) }} RP</span>
              {{ $t('در رنک فعلی') }}
            </small>
          </div>

          <div class="aa-hero-chips">
            <span class="aa-chip"><Flame :size="13" />{{ fa(streak) }} {{ $t('روز پیوسته') }}</span>
            <span class="aa-chip"><Heart :size="13" />{{ fa(likes) }} {{ $t('لایک دریافتی') }}</span>
            <span class="aa-chip"><Wallet :size="13" />{{ $t('خرید کل') }}: {{ formatMoney(spent) }}</span>
          </div>
        </div>

        <div class="aa-hero-side">
          <div class="aa-crest-wrap">
            <svg class="aa-crest-ring" viewBox="0 0 200 200" :style="{ color: rankColor }" aria-hidden="true">
              <circle class="ring-track" cx="100" cy="100" r="90" />
              <circle
                class="ring-fill"
                cx="100"
                cy="100"
                r="90"
                :stroke="rankColor"
                :stroke-dasharray="RING_LENGTH"
                :stroke-dashoffset="ringOffset"
              />
            </svg>
            <span class="aa-crest-main"><RankCrest :index="rankIndex" :rank="rankName"/></span>
            <span class="aa-crest-tag">{{ $t('رنک فعلی') }}</span>
          </div>

          <div class="aa-level-card">
            <div class="aa-level-num">
              <small>LEVEL</small>
              <b>{{ fa(level) }}</b>
            </div>
            <div class="aa-level-bar">
              <div class="aa-bar-head">
                <b>{{ $t('تا سطح') }} {{ fa(level + 1) }}</b>
                <small><span dir="ltr">{{ fa(xpProgress) }} / {{ fa(xpSpan) }} XP</span></small>
              </div>
              <div class="aa-bar sm"><i :style="{ width: xpPercent + '%' }" /></div>
              <small class="aa-bar-note"><span dir="ltr">{{ fa(xpTotal) }} XP</span> {{ $t('مجموع') }}</small>
            </div>
          </div>
        </div>
      </section>

      <!-- ======================= rank ladder strip ======================= -->
      <section class="content-panel aa-ladder" v-reveal="{ delay: 60 }">
        <header class="aa-sec-head">
          <div class="aa-sec-copy">
            <span class="eyebrow">RANK LADDER</span>
            <h2>{{ $t('نردبان رنک‌ها') }}</h2>
            <p>{{ $t('هفت رنک آرنا؛ از اسکاوت تا لجند.') }}</p>
          </div>
          <small class="aa-scroll-hint"><MoveHorizontal :size="13" />{{ $t('برای دیدن همه بچرخانید') }}</small>
        </header>
        <div class="aa-ladder-track">
          <article
            v-for="r in ladder"
            :key="String(r?.key || r?.index)"
            class="aa-node"
            :class="{ current: !!r?.current, passed: !!r?.reached && !r?.current }"
          >
            <span class="aa-node-crest" :class="{ 'is-current': !!r?.current }" :style="{ '--rc': String(r?.color || '#c8f169') }">
              <RankCrest :index="Number(r?.index || 1)" :rank="String(r?.name_fa || '')"/>
              <span v-if="r?.current" class="aa-node-live" />
              <span v-else-if="r?.reached" class="aa-node-check"><Check :size="11" /></span>
            </span>
            <b class="aa-node-name" :style="r?.current ? { color: String(r?.color || '#c8f169') } : {}">{{ r?.name_fa }}</b>
            <small class="aa-node-rp" dir="ltr">{{ rankRpLabel(r) }}</small>
            <span class="aa-node-state" :class="{ reached: !!r?.reached }">
              {{ r?.current ? $t('رنک فعلی') : (r?.reached ? $t('کسب شده') : $t('قفل')) }}
            </span>
          </article>
        </div>
      </section>

      <!-- ======================= tasks ======================= -->
      <section class="content-panel aa-tasks" v-reveal="{ delay: 80 }">
        <header class="aa-sec-head">
          <div class="aa-sec-copy">
            <span class="eyebrow">MISSIONS</span>
            <h2>{{ $t('ماموریت‌ها') }}</h2>
            <p>{{ $t('ماموریت‌ها را کامل کن و XP و RP جمع کن.') }}</p>
          </div>
          <span class="chip chip-accent"><ListChecks :size="12" />{{ fa(doneTaskCount) }} / {{ fa(tasks.length) }}</span>
        </header>
        <div v-if="tasks.length" class="aa-task-grid">
          <article v-for="task in tasks" :key="String(task?.key || task?.title)" class="aa-task" :class="{ done: !!task?.completed }">
            <div class="aa-task-top">
              <span class="aa-task-type" :class="`type-${String(task?.type || '')}`">{{ taskTypeLabel(task?.type) }}</span>
              <span v-if="task?.completed" class="aa-task-done"><Check :size="12" />{{ $t('کامل شد') }}</span>
            </div>
            <b class="aa-task-title">{{ task?.title }}</b>
            <p v-if="task?.description" class="aa-task-desc">{{ task?.description }}</p>
            <div class="aa-bar sm"><i :style="{ width: pct(task?.progress, task?.target) + '%' }" /></div>
            <div class="aa-task-foot">
              <small dir="ltr">{{ fa(task?.progress) }} / {{ fa(task?.target) }}</small>
              <span class="aa-task-rewards" dir="ltr">
                <Zap :size="11" />+{{ fa(task?.xp) }} XP <i class="dot">·</i> <TrendingUp :size="11" />+{{ fa(task?.rp) }} RP
              </span>
            </div>
          </article>
        </div>
        <p v-else class="aa-empty">{{ $t('فعلاً ماموریت فعالی وجود ندارد.') }}</p>
      </section>

      <!-- ======================= badges ======================= -->
      <section class="content-panel aa-badges" v-reveal="{ delay: 100 }">
        <header class="aa-sec-head">
          <div class="aa-sec-copy">
            <span class="eyebrow">BADGES</span>
            <h2>{{ $t('نشان‌ها') }}</h2>
            <p>{{ $t('تا دو نشان را برای نمایش روی پروفایلت انتخاب کن. نشان‌های قفل، راز خودشان را دارند.') }}</p>
          </div>
          <div class="aa-sec-actions">
            <span class="chip">{{ fa(earnedCount) }} / {{ fa(badges.length) }} {{ $t('باز شده') }}</span>
            <button type="button" class="btn btn-primary btn-sm" :disabled="!badgesDirty || equipLoading" @click="saveBadges">
              <InlineLoader v-if="equipLoading" :px="13" />{{ $t('ذخیره نشان‌ها') }}
            </button>
          </div>
        </header>
        <div class="aa-badge-grid">
          <article
            v-for="badge in badges"
            :key="String(badge?.key || '')"
            class="aa-badge"
            :class="badgeClass(badge)"
            @click="toggleBadge(badge)"
          >
            <template v-if="badge?.earned">
              <span class="aa-badge-icon"><component :is="badgeIcon(badge?.icon)" :size="20" /></span>
              <b class="aa-badge-title">{{ badge?.title }}</b>
              <p class="aa-badge-desc">{{ badge?.description }}</p>
              <span class="aa-badge-state">
                <template v-if="isBadgeSelected(badge?.key)"><Check :size="11" />{{ $t('برای نمایش روی پروفایل') }}</template>
                <template v-else-if="badge?.equipped">{{ $t('الان روی پروفایل است') }}</template>
                <template v-else>{{ $t('برای انتخاب کلیک کن') }}</template>
              </span>
            </template>
            <template v-else>
              <span class="aa-mystery-glyph">؟</span>
            </template>
          </article>
        </div>

        <!-- compact conduct strip: repeated from the warnings card so the badges tab never hides it -->
        <div v-if="moderationFlagged" class="aa-warn-strip">
          <ShieldAlert :size="14"/>
          <b>{{ $t('سابقه‌ی رفتاری ثبت شده') }}</b>
          <span v-if="badSport" class="aa-strip-chip warn">{{ $t('محدودیت رفتاری فعال') }}</span>
          <span v-if="warnings.length" class="aa-strip-chip">{{ fa(warnings.length) }} {{ $t('هشدار') }}</span>
          <span v-if="strikes > 0" class="aa-strip-chip">{{ fa(strikes) }} {{ $t('امتیاز تخلف') }}</span>
        </div>
      </section>

      <!-- ======================= upcoming rewards ======================= -->
      <section class="content-panel aa-rewards" v-reveal="{ delay: 120 }">
        <header class="aa-sec-head">
          <div class="aa-sec-copy">
            <span class="eyebrow">REWARD PATH</span>
            <h2>{{ $t('جوایز پیش رو') }}</h2>
            <p>{{ $t('با پیشرفت لول، رنک و نشان‌ها، این جوایز به‌صورت خودکار فعال می‌شوند.') }}</p>
          </div>
          <Trophy :size="18" class="aa-sec-icon" />
        </header>
        <div v-if="upcoming.length" class="aa-reward-list">
          <article v-for="reward in upcoming" :key="String(reward?.id || reward?.title)" class="aa-reward" :class="{ reached: !!reward?.reached }">
            <span class="aa-reward-icon" :class="{ reached: !!reward?.reached }">
              <LockOpen v-if="reward?.reached" :size="16" />
              <LockKeyhole v-else :size="16" />
            </span>
            <div class="aa-reward-main">
              <div class="aa-reward-top">
                <b>{{ reward?.title }}</b>
                <span class="aa-grant-chip" :class="grantClass(reward?.grant_type)">{{ grantLabel(reward?.grant_type) }}</span>
              </div>
              <div class="aa-bar sm"><i :style="{ width: rewardPercent(reward) + '%' }" /></div>
              <small class="aa-reward-rule">
                <span class="rule">{{ ruleLabel(reward) }}</span>
                <span v-if="reward?.reached" class="aa-reached">{{ $t('آزاد شد') }}</span>
                <span v-else dir="ltr">{{ fa(rewardPercent(reward)) }}٪</span>
              </small>
            </div>
          </article>
        </div>
        <p v-else class="aa-empty">{{ $t('فعلاً جایزه‌ی بیشتری در مسیر نیست.') }}</p>
        <div class="aa-reward-note">
          <TicketPercent :size="15" />
          <span>{{ $t('هر ۱۰۰ لول یک کد تخفیف روی هر محصول، به‌صورت خودکار برایت ساخته می‌شود.') }}</span>
        </div>
      </section>

      <!-- ======================= reward history ======================= -->
      <section v-if="history.length" class="content-panel aa-history" v-reveal="{ delay: 140 }">
        <header class="aa-sec-head">
          <div class="aa-sec-copy">
            <span class="eyebrow">REWARD LOG</span>
            <h2>{{ $t('تاریخچه جوایز') }}</h2>
            <p>{{ $t('جوایزی که تا حالا گرفته‌ای.') }}</p>
          </div>
        </header>
        <ul class="aa-history-list">
          <li v-for="(entry, i) in history" :key="i" class="aa-history-row">
            <span class="aa-history-icon">
              <TicketPercent v-if="isDiscountGrant(entry?.grant_type)" :size="14" />
              <Key v-else-if="entry?.grant_type === 'license'" :size="14" />
              <Gift v-else :size="14" />
            </span>
            <b>{{ entry?.summary }}</b>
            <small>{{ formatDate(entry?.created_at) }}</small>
          </li>
        </ul>
      </section>

      <!-- ======================= profile customization ======================= -->
      <section class="content-panel aa-kit" v-reveal="{ delay: 160 }">
        <header class="aa-sec-head">
          <div class="aa-sec-copy">
            <span class="eyebrow">PROFILE KIT</span>
            <h2>{{ $t('شخصی‌سازی پروفایل') }}</h2>
            <p>{{ $t('بنر، آدمک همراه و قاب آواتار را انتخاب کن؛ قفل‌ها با بالا رفتن لول باز می‌شوند.') }}</p>
          </div>
        </header>

        <!-- banners -->
        <div class="aa-kit-row">
          <div class="aa-kit-row-head">
            <Image :size="15" />
            <b>{{ $t('بنر پروفایل') }}</b>
            <small>{{ $t('پس‌زمینه‌ی هدر پروفایلت') }}</small>
          </div>
          <div class="aa-banner-grid">
            <button
              v-for="b in bannerItems"
              :key="String(b?.key || '')"
              type="button"
              class="aa-banner"
              :class="[`bg-banner-${String(b?.key || '')}`, { active: selBanner === String(b?.key || ''), locked: !b?.unlocked }]"
              :disabled="!b?.unlocked"
              :title="String(b?.key || '')"
              @click="selBanner = String(b?.key || '')"
            >
              <span v-if="!b?.unlocked" class="aa-tile-lock"><Lock :size="11" />{{ $t('لول') }} {{ fa(b?.required_level) }}</span>
              <Check v-else-if="selBanner === String(b?.key || '')" class="aa-tile-check" :size="15" />
            </button>
            <label v-if="customBannerUnlocked" class="aa-banner custom" :class="{ active: selBanner === 'custom' }">
              <input type="file" accept="image/*" class="aa-file-input" :disabled="bannerUploading" @change="onBannerFile" />
              <img v-if="customBannerUrl" :src="absUrl(customBannerUrl)" :alt="$t('بنر دلخواه')" />
              <span v-else class="aa-banner-upload"><Upload :size="15" />{{ $t('آپلود بنر دلخواه') }}</span>
              <Check v-if="selBanner === 'custom'" class="aa-tile-check" :size="15" />
              <InlineLoader v-if="bannerUploading" :px="14" class="aa-banner-loading" />
            </label>
            <div v-else class="aa-banner custom locked">
              <span class="aa-tile-lock"><Lock :size="11" />{{ $t('لول') }} {{ fa(customRequiredLevel) }}</span>
            </div>
          </div>
        </div>

        <!-- companion characters -->
        <div class="aa-kit-row">
          <div class="aa-kit-row-head">
            <Bot :size="15" />
            <b>{{ $t('آدمک همراه') }}</b>
            <small>{{ $t('روی بنر پروفایلت حرکت می‌کند') }}</small>
          </div>
          <div class="aa-tile-grid">
            <button type="button" class="aa-tile aa-tile-none" :class="{ active: !selCharacter }" @click="selCharacter = ''">
              <span class="aa-none-glyph"><CircleSlash :size="20" /></span>
              <b class="aa-tile-name">{{ $t('بدون همراه') }}</b>
            </button>
            <button
              v-for="c in characters"
              :key="String(c?.key || '')"
              type="button"
              class="aa-tile aa-char"
              :class="{ active: selCharacter === String(c?.key || ''), locked: !c?.unlocked }"
              :disabled="!c?.unlocked"
              @click="selCharacter = String(c?.key || '')"
            >
              <ArenaCharacter :character-key="c?.key" />
              <b class="aa-tile-name">{{ $t(charName(c?.key)) }}</b>
              <span v-if="!c?.unlocked" class="aa-tile-lock"><Lock :size="11" />{{ $t('لول') }} {{ fa(c?.required_level) }}</span>
              <Check v-else-if="selCharacter === String(c?.key || '')" class="aa-tile-check" :size="15" />
            </button>
          </div>
        </div>

        <!-- avatar frames -->
        <div class="aa-kit-row">
          <div class="aa-kit-row-head">
            <Scan :size="15" />
            <b>{{ $t('قاب پروفایل') }}</b>
            <small>{{ $t('حلقه‌ی متحرک دور آواتارت') }}</small>
          </div>
          <div class="aa-tile-grid">
            <button type="button" class="aa-tile aa-tile-none" :class="{ active: !selFrame }" @click="selFrame = ''">
              <span class="aa-none-glyph frame"><CircleSlash :size="20" /></span>
              <b class="aa-tile-name">{{ $t('بدون قاب') }}</b>
            </button>
            <button
              v-for="f in frames"
              :key="String(f?.key || '')"
              type="button"
              class="aa-tile aa-frame"
              :class="{ active: selFrame === String(f?.key || ''), locked: !f?.unlocked }"
              :disabled="!f?.unlocked"
              @click="selFrame = String(f?.key || '')"
            >
              <span class="aa-frame-avatar">
                <ProfileFrame :frame-key="f?.key" />
                <img v-if="avatarSrc" :src="avatarSrc" :alt="$t('آواتار')" />
                <UserRound v-else class="aa-frame-fallback" :size="19" />
              </span>
              <b class="aa-tile-name">{{ $t(frameName(f?.key)) }}</b>
              <span v-if="!f?.unlocked" class="aa-tile-lock"><Lock :size="11" />{{ $t('لول') }} {{ fa(f?.required_level) }}</span>
              <Check v-else-if="selFrame === String(f?.key || '')" class="aa-tile-check" :size="15" />
            </button>
          </div>
        </div>

        <footer class="aa-kit-foot">
          <button type="button" class="btn btn-primary" :disabled="!customDirty || customLoading" @click="saveCustomization">
            <InlineLoader v-if="customLoading" :px="14" />{{ $t('ذخیره شخصی‌سازی') }}
          </button>
          <p class="aa-kit-note">
            <EyeOff :size="13" />
            {{ $t('ترجیح می‌دهی پیشرفتت دیده نشود؟') }}
            <RouterLink to="/account/profile" class="aa-kit-link">{{ $t('از تنظیمات پروفایل مخفی‌اش کن.') }}</RouterLink>
          </p>
        </footer>
      </section>

      <!-- ======================= usage stats ======================= -->
      <section v-if="usage.length" class="content-panel aa-usage" v-reveal="{ delay: 180 }">
        <header class="aa-sec-head">
          <div class="aa-sec-copy">
            <span class="eyebrow">USAGE</span>
            <h2>{{ $t('ساعت استفاده') }}</h2>
            <p>{{ $t('هر ۵۰ ساعت استفاده از هر محصول، RP جایزه دارد.') }}</p>
          </div>
          <Clock :size="18" class="aa-sec-icon" />
        </header>
        <ul class="aa-usage-list">
          <li v-for="u in usage" :key="String(u?.product_code || '')" class="aa-usage-row">
            <span class="aa-usage-icon"><Clock :size="13" /></span>
            <code dir="ltr">{{ u?.product_code }}</code>
            <div class="aa-usage-bar"><i :style="{ width: usagePercent(u) + '%' }" /></div>
            <b>{{ faHours(u?.hours) }} {{ $t('ساعت استفاده') }}</b>
          </li>
        </ul>
      </section>

      <!-- ======================= easter egg hunt ======================= -->
      <section class="content-panel aa-egg" v-reveal="{ delay: 200 }">
        <div class="aa-egg-copy">
          <span class="aa-egg-icon"><Fingerprint :size="19" /></span>
          <div>
            <b>{{ $t('یه راز توی Rayler پنهان شده... شکارچی‌های کد همیشه پیدا می‌کنند.') }}</b>
            <small>{{ $t('اگر کد مخفی را پیدا کردی، همین‌جا امتحانش کن.') }}</small>
          </div>
        </div>
        <form class="aa-egg-form" @submit.prevent="tryEgg">
          <div class="app-input-wrap aa-egg-input">
            <Search :size="14" />
            <input v-model="eggCode" dir="ltr" maxlength="60" :placeholder="$t('کد مخفی...')" />
          </div>
          <button type="submit" class="btn btn-outline btn-sm" :disabled="eggLoading || !eggCode.trim()">
            <InlineLoader v-if="eggLoading" :px="13" />{{ $t('امتحان کن') }}
          </button>
        </form>
      </section>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import {
  Award, BadgeCheck, Bird, Bot, Bookmark, Calendar, Check, CircleSlash, Clock, Code, Coffee, Compass,
  Crosshair, Crown, Dices, EyeOff, Fingerprint, Flame, Gamepad2, Gem, Ghost, Gift, Heart, History,
  Image, Key, ListChecks, Lock, LockKeyhole, LockOpen, Medal, MessageCircle, MessageSquare, MoonStar,
  Moon, MoveHorizontal, Newspaper, PartyPopper, Percent, Puzzle, Radar, Rocket, Scan, Search, Shield,
  ShieldAlert, ShieldCheck, ShoppingBag, ShoppingCart, Skull, Sparkles, Star, Swords, Target, TicketPercent, Timer, TrendingUp, Trophy,
  Upload, UserRound, Users, Wallet, Zap
} from 'lucide-vue-next'
import { api, apiBase, endpoints, formatDate, formatDateOnly, formatMoney, notify } from '../api/client'
import { t } from '../i18n'
import { useAction } from '../composables/useAction'
import InlineLoader from '../components/ui/InlineLoader.vue'
import ArenaCharacter from '../components/gamification/ArenaCharacter.vue'
import ProfileFrame from '../components/gamification/ProfileFrame.vue'
import BadSportBadge from '../components/gamification/BadSportBadge.vue'
import RankCrest from '../components/RankCrest.vue'
import { useAuthStore } from '../stores/auth'

/* ------------------------------------------------------------------ */
/* helpers                                                             */
/* ------------------------------------------------------------------ */

const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹'
const RING_LENGTH = 565.49 // 2 * PI * 90
const USAGE_STEP_HOURS = 50

function fa(value: number | string | null | undefined): string {
  return String(value ?? 0).replace(/\d/g, (d) => FA_DIGITS[Number(d)] ?? d)
}

function faHours(value: any): string {
  const n = Number(value ?? 0)
  if (!Number.isFinite(n) || n <= 0) return '۰'
  const rounded = Math.round(n * 10) / 10
  const text = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1)
  return fa(text).replace('.', '٫')
}

function pct(progress: any, span: any): number {
  const p = Number(progress || 0)
  const s = Number(span || 0)
  if (!Number.isFinite(p) || !Number.isFinite(s) || s <= 0) return 0
  return Math.max(0, Math.min(100, (p / s) * 100))
}

function absUrl(raw?: string | null): string {
  const value = String(raw || '').trim()
  if (!value) return ''
  if (value.startsWith('/media/') || value.startsWith('/media-assets/')) return `${apiBase}${value}`
  return value
}

/* ------------------------------------------------------------------ */
/* catalog labels                                                      */
/* ------------------------------------------------------------------ */

const CHARACTER_NAMES: Record<string, string> = {
  drone: 'پهپاد شناسا',
  wisp: 'شعله‌ی روح',
  mech: 'ربات جنگی',
  dragonling: 'اژدهای کوچک'
}

const FRAME_NAMES: Record<string, string> = {
  'lime-pulse': 'نبض لایم',
  'cyber-ring': 'حلقه سایبری',
  'star-crown': 'تاج ستاره',
  'legend-aura': 'هاله اسطوره'
}

function charName(key: any): string {
  return CHARACTER_NAMES[String(key || '')] || String(key || '')
}

function frameName(key: any): string {
  return FRAME_NAMES[String(key || '')] || String(key || '')
}

const BADGE_ICONS: Record<string, unknown> = {
  rocket: Rocket, owl: Bird, bird: Bird, 'night-owl': MoonStar, moon: Moon, moonstar: MoonStar,
  'shopping-bag': ShoppingBag, 'shopping-cart': ShoppingCart, cart: ShoppingCart, purchase: ShoppingBag,
  'message-circle': MessageCircle, 'message-square': MessageSquare, chat: MessageCircle, comment: MessageSquare,
  users: Users, newspaper: Newspaper, star: Star, crown: Crown, flame: Flame, fire: Flame,
  zap: Zap, trophy: Trophy, gem: Gem, heart: Heart, shield: Shield, ghost: Ghost, skull: Skull,
  target: Target, calendar: Calendar, gift: Gift, code: Code, key: Key, sparkles: Sparkles,
  timer: Timer, wallet: Wallet, money: Wallet, gamepad: Gamepad2, swords: Swords, crosshair: Crosshair,
  medal: Medal, award: Award, bookmark: Bookmark, coffee: Coffee, badge: BadgeCheck, party: PartyPopper,
  dices: Dices, compass: Compass, percent: Percent, radar: Radar, puzzle: Puzzle, login: History,
  streak: Flame, review: Star, thread: MessageSquare, reply: MessageCircle
}

function badgeIcon(icon: any) {
  return (BADGE_ICONS[String(icon || '').toLowerCase()] as any) || Medal
}

function taskTypeLabel(type: any): string {
  const key = String(type || '')
  if (key === 'daily') return t('روزانه')
  if (key === 'weekly') return t('هفتگی')
  if (key === 'monthly') return t('ماهانه')
  if (key === 'one_time') return t('یک‌باره')
  return t('ماموریت')
}

function grantLabel(type: any): string {
  const key = String(type || 'none')
  if (key === 'license') return t('لایسنس')
  if (key === 'discount_percent' || key === 'discount_amount') return t('کد تخفیف')
  return t('تشریفاتی')
}

function grantClass(type: any): string {
  const key = String(type || 'none')
  if (key === 'license') return 'grant-license'
  if (key === 'discount_percent' || key === 'discount_amount') return 'grant-discount'
  return 'grant-cosmetic'
}

function isDiscountGrant(type: any): boolean {
  return String(type || '').startsWith('discount')
}

function ruleLabel(reward: any): string {
  const type = String(reward?.rule_type || '')
  const key = String(reward?.rule_key || '')
  if (type === 'level') return t('لول {n}', { n: fa(key || '0') })
  if (type === 'rank') {
    const row = ladder.value.find((r: any) =>
      String(r?.key) === key || String(r?.index) === key || String(r?.name_fa) === key || String(r?.name_en || '').toLowerCase() === key.toLowerCase())
    return t('رنک {n}', { n: row?.name_fa || key })
  }
  if (type === 'badge') {
    const badge = badges.value.find((b: any) => String(b?.key) === key && b?.earned)
    return badge?.title ? t('کسب نشان {n}', { n: String(badge.title) }) : t('کسب نشان ویژه')
  }
  return key ? fa(key) : ''
}

function rewardPercent(reward: any): number {
  if (reward?.reached) return 100
  const p = Number(reward?.progress || 0)
  if (!Number.isFinite(p)) return 0
  return Math.max(0, Math.min(100, Math.round(p * 100)))
}

function usagePercent(u: any): number {
  const hours = Number(u?.hours || 0)
  if (!Number.isFinite(hours) || hours <= 0) return 0
  return Math.round(((hours % USAGE_STEP_HOURS) / USAGE_STEP_HOURS) * 100)
}

function rankRpLabel(r: any): string {
  const rp = Number(r?.rp || 0)
  return rp > 0 ? `${fa(rp)} RP` : t('نقطه شروع')
}

/* ------------------------------------------------------------------ */
/* state                                                               */
/* ------------------------------------------------------------------ */

const auth = useAuthStore()
const profile = ref<any>(null)
const loading = ref(true)

const selectedBadges = ref<string[]>([])
const initialBadges = ref<string[]>([])
const selBanner = ref('')
const selCharacter = ref('')
const selFrame = ref('')
const customBannerUrl = ref<string | null>(null)
const initialCustom = ref('')
const eggCode = ref('')

/* ---------- derived data ---------- */

const rank = computed<any>(() => (profile.value?.rank && typeof profile.value.rank === 'object' ? profile.value.rank : {}))
const rankColor = computed(() => String(rank.value?.color || '#c8f169'))
const rankName = computed(() => String(rank.value?.name_fa || '—'))
const rankIndex = computed(() => Number(rank.value?.index ?? profile.value?.rank_index ?? 1))
const maxRank = computed(() => rankIndex.value >= 7 || !rank.value?.next_rp)
const rpProgress = computed(() => Number(rank.value?.rp_progress || 0))
const rpSpan = computed(() => Number(rank.value?.rp_span || 0))
const rpRemaining = computed(() => Math.max(0, Number(rank.value?.next_rp || 0) - Number(profile.value?.rank_points || 0)))
const rpPercent = computed(() => (maxRank.value ? 100 : pct(rpProgress.value, rpSpan.value)))
const ringOffset = computed(() => RING_LENGTH * (1 - rpPercent.value / 100))

const level = computed(() => Number(profile.value?.level || 1))
const xpTotal = computed(() => Number(profile.value?.xp || 0))
const xpProgress = computed(() => Number(profile.value?.xp_progress || 0))
const xpSpan = computed(() => Number(profile.value?.xp_level_span || 0))
const xpPercent = computed(() => pct(xpProgress.value, xpSpan.value))

const streak = computed(() => Number(profile.value?.login_streak || 0))
const likes = computed(() => Number(profile.value?.likes_received || 0))
const spent = computed(() => Number(profile.value?.total_spent_rials || 0))

const badSport = computed(() => Boolean(profile.value?.bad_sport))
const badSportUntil = computed(() => (typeof profile.value?.bad_sport_until === 'string' ? profile.value.bad_sport_until : null))
const badSportReason = computed(() => String(profile.value?.bad_sport_reason || ''))

/* ---- conduct log: the user's own moderation history (owner-only payload) ---- */
const warnings = computed<any[]>(() => (Array.isArray(profile.value?.warnings) ? profile.value.warnings : []))
const strikes = computed(() => Number(profile.value?.strikes || 0))
const moderationFlagged = computed(() => badSport.value || warnings.value.length > 0 || strikes.value > 0)

function sourceLabel(source: any): string {
  return String(source || '') === 'manual' ? t('بازبینی مدیر') : t('سیستم')
}

function actionLabel(action: any): string {
  const key = String(action || 'warning')
  if (key === 'week') return t('مسدودی یک‌هفته‌ای')
  if (key === 'month') return t('مسدودی یک‌ماهه')
  if (key === 'permanent') return t('مسدودی دائمی')
  if (key === 'removed') return t('حذف محتوا')
  return t('تذکر')
}

const ladder = computed<any[]>(() => (Array.isArray(profile.value?.rank_ladder) ? profile.value.rank_ladder : []))
const tasks = computed<any[]>(() => (Array.isArray(profile.value?.tasks) ? profile.value.tasks : []))
const badges = computed<any[]>(() => (Array.isArray(profile.value?.badges) ? profile.value.badges : []))
const upcoming = computed<any[]>(() => (Array.isArray(profile.value?.upcoming_rewards) ? profile.value.upcoming_rewards : []))
const history = computed<any[]>(() => (Array.isArray(profile.value?.reward_history) ? profile.value.reward_history : []))
const usage = computed<any[]>(() => (Array.isArray(profile.value?.usage) ? profile.value.usage : []))

const earnedCount = computed(() => badges.value.filter((badge: any) => badge?.earned).length)
const doneTaskCount = computed(() => tasks.value.filter((task: any) => task?.completed).length)

const bannerItems = computed<any[]>(() => (Array.isArray(profile.value?.banners?.items) ? profile.value.banners.items : []))
const customBannerUnlocked = computed(() => Boolean(profile.value?.banners?.custom_unlocked || profile.value?.customization?.banner_custom_unlocked))
const customRequiredLevel = computed(() => Number(profile.value?.banners?.custom_required_level || 1000))
const characters = computed<any[]>(() => (Array.isArray(profile.value?.characters) ? profile.value.characters : []))
const frames = computed<any[]>(() => (Array.isArray(profile.value?.frames) ? profile.value.frames : []))
const avatarSrc = computed(() => absUrl(auth.user?.avatarUrl || auth.user?.avatar_url || ''))

const badgesDirty = computed(() =>
  JSON.stringify([...selectedBadges.value].sort()) !== JSON.stringify([...initialBadges.value].sort()))

const customDirty = computed(() =>
  JSON.stringify([selBanner.value, selCharacter.value, selFrame.value, customBannerUrl.value]) !== initialCustom.value)

/* ------------------------------------------------------------------ */
/* actions                                                             */
/* ------------------------------------------------------------------ */

const equipAction = useAction(async () => {
  return await api.post<any>(endpoints.arenaEquip, { badges: selectedBadges.value })
})

const customizeAction = useAction(async () => {
  const body: Record<string, any> = {
    banner_key: selBanner.value,
    character_key: selCharacter.value,
    frame_key: selFrame.value
  }
  if (selBanner.value === 'custom' && customBannerUrl.value) body.banner_url = customBannerUrl.value
  return await api.post<any>(endpoints.arenaCustomize, body)
})

const eggAction = useAction(async () => {
  return await api.post<any>(endpoints.arenaEasterEgg, { code: eggCode.value.trim() })
})

const bannerUploadAction = useAction(async (file: File) => {
  const form = new FormData()
  form.append('file', file)
  const result = await api.upload<any>(endpoints.profileBannerUpload, form)
  customBannerUrl.value = result?.bannerUrl || result?.banner_url || null
  selBanner.value = 'custom'
  notify(t('بنر دلخواه آپلود شد؛ برای اعمال نهایی، ذخیره کن.'))
})

const equipLoading = equipAction.loading
const customLoading = customizeAction.loading
const eggLoading = eggAction.loading
const bannerUploading = bannerUploadAction.loading

async function saveBadges() {
  try {
    await equipAction.run()
    notify(t('نشان‌های پروفایل ذخیره شد.'))
    await loadProfile(false)
  } catch (error: any) {
    notify(error?.message || t('ذخیره نشان‌ها ناموفق بود.'), 'error')
  }
}

async function saveCustomization() {
  try {
    await customizeAction.run()
    notify(t('شخصی‌سازی پروفایل ذخیره شد.'))
    await loadProfile(false)
  } catch (error: any) {
    notify(error?.message || t('ذخیره شخصی‌سازی ناموفق بود.'), 'error')
  }
}

async function tryEgg() {
  const code = eggCode.value.trim()
  if (!code) return
  try {
    const result = await eggAction.run()
    if (result?.unlocked) {
      notify(t('نشان شکارچی کد باز شد!'))
      eggCode.value = ''
      await loadProfile(false, false)
    } else {
      notify(t('این نبود... جای دیگه بگرد'), 'error')
    }
  } catch (error: any) {
    notify(error?.message || t('خطا'), 'error')
  }
}

function onBannerFile(event: Event) {
  const input = event.target as HTMLInputElement | null
  const file = input?.files?.[0]
  if (input) input.value = ''
  if (!file) return
  void bannerUploadAction.run(file).catch((error: any) => {
    notify(error?.message || t('آپلود بنر ناموفق بود.'), 'error')
  })
}

/* ------------------------------------------------------------------ */
/* badge selection                                                     */
/* ------------------------------------------------------------------ */

function isBadgeSelected(key: any): boolean {
  return selectedBadges.value.includes(String(key || ''))
}

function badgeClass(badge: any): (string | Record<string, boolean>)[] {
  if (!badge?.earned) return ['mystery']
  return [
    'earned',
    {
      selected: isBadgeSelected(badge.key),
      equipped: Boolean(badge.equipped) && !isBadgeSelected(badge.key)
    }
  ]
}

function toggleBadge(badge: any) {
  if (!badge?.earned) return
  const key = String(badge.key || '')
  if (!key) return
  const index = selectedBadges.value.indexOf(key)
  if (index >= 0) {
    selectedBadges.value.splice(index, 1)
    return
  }
  if (selectedBadges.value.length >= 2) {
    notify(t('حداکثر دو نشان می‌توانی انتخاب کنی.'), 'error')
    return
  }
  selectedBadges.value.push(key)
}

/* ------------------------------------------------------------------ */
/* loading                                                             */
/* ------------------------------------------------------------------ */

function hydrateSelections() {
  const data = profile.value || {}
  const equipped = Array.isArray(data.equipped_badges)
    ? data.equipped_badges.filter((key: any): key is string => typeof key === 'string')
    : []
  selectedBadges.value = [...equipped]
  initialBadges.value = [...equipped]
  const customization = data.customization && typeof data.customization === 'object' ? data.customization : {}
  selBanner.value = String(customization.banner_key || '')
  selCharacter.value = String(customization.character_key || '')
  selFrame.value = String(customization.frame_key || '')
  customBannerUrl.value = typeof customization.banner_url === 'string' ? customization.banner_url : null
  initialCustom.value = JSON.stringify([selBanner.value, customBannerUrl.value, selCharacter.value, selFrame.value])
}

async function loadProfile(skeleton = true, rehydrate = true) {
  if (skeleton) loading.value = true
  try {
    const data = await api.get<any>(endpoints.arenaMe)
    profile.value = data && typeof data === 'object' ? data : {}
    if (rehydrate) hydrateSelections()
  } catch (error: any) {
    if (!profile.value) profile.value = {}
    notify(error?.message || t('دریافت اطلاعات آرنا ناموفق بود.'), 'error')
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  void loadProfile()
})
</script>

<style scoped>
.account-arena{display:grid;gap:18px;min-width:0}

/* ---------------- skeletons ---------------- */
.aa-sk-hero{height:240px;border-radius:15px}
.aa-sk-strip{height:150px;border-radius:15px}
.aa-sk-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:12px}
.aa-sk-card{height:150px;border-radius:15px}

/* ---------------- warnings & limits (conduct log) ---------------- */
.aa-mod{display:grid;gap:13px}
.aa-sec-icon.calm{color:#7ed4b0}
.aa-sec-icon.warn{color:#e7bd7a}
.aa-mod-restrict{display:flex;gap:16px;align-items:flex-start;border:1px solid rgba(231,189,122,.42);border-radius:15px;padding:14px 16px;background:linear-gradient(140deg,rgba(231,189,122,.09),rgba(19,26,38,.92))}
.aa-bs-copy{display:grid;gap:5px;min-width:0}
.aa-bs-copy b{color:#f0d9b3;font-size:13px}
.aa-bs-copy p{margin:0;color:#c2ad89;font-size:10.5px;line-height:2}
.aa-warn-list{list-style:none;margin:0;padding:0;display:grid;gap:8px}
.aa-warn-row{display:flex;align-items:center;gap:12px;padding:11px 13px;border:1px solid rgba(177,199,220,.12);border-radius:13px;background:rgba(255,255,255,.02)}
.aa-warn-icon{width:32px;height:32px;flex:none;border-radius:10px;display:grid;place-items:center;color:#e7bd7a;background:rgba(231,189,122,.1);border:1px solid rgba(231,189,122,.28)}
.aa-warn-main{display:grid;gap:3px;flex:1;min-width:0}
.aa-warn-main b{color:#dbe5f0;font-size:11.5px;overflow-wrap:anywhere}
.aa-warn-main small{color:#8fa0b3;font-size:9.5px}
.aa-action-chip{display:inline-flex;align-items:center;padding:4px 10px;border-radius:99px;font-size:8.5px;font-weight:900;border:1px solid;white-space:nowrap}
.aa-action-chip.act-warning{color:#e7bd7a;border-color:rgba(231,189,122,.4);background:rgba(231,189,122,.08)}
.aa-action-chip.act-week,.aa-action-chip.act-month{color:#ed929d;border-color:rgba(237,146,157,.4);background:rgba(237,146,157,.08)}
.aa-action-chip.act-permanent{color:#ed929d;border-color:rgba(237,146,157,.55);background:rgba(237,146,157,.12)}
.aa-action-chip.act-removed{color:#af8bfa;border-color:rgba(175,139,250,.4);background:rgba(175,139,250,.08)}
.aa-calm{display:flex;align-items:center;gap:9px;margin:2px 0 0;padding:13px 15px;border-radius:13px;border:1px dashed rgba(126,212,176,.32);background:rgba(126,212,176,.05);color:#8fc4ab;font-size:10.5px;font-weight:800}
.aa-calm svg{color:#7ed4b0;flex:none}
.aa-strikes{display:flex;align-items:center;gap:8px;margin:2px 0 0;color:#e7bd7a;font-size:10.5px;font-weight:800}
.aa-strikes b{color:#f0d9b3}

/* ---------------- hero ---------------- */
.aa-hero{position:relative;overflow:hidden;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:26px;align-items:center}
.aa-hero-bg{position:absolute;inset:0;width:100%;height:100%;z-index:0;pointer-events:none;-webkit-mask-image:radial-gradient(130% 120% at 88% -10%,#000 25%,transparent 72%);mask-image:radial-gradient(130% 120% at 88% -10%,#000 25%,transparent 72%)}
.aa-hero-copy{position:relative;z-index:1;display:grid;gap:12px;min-width:0;justify-items:start}
.aa-hero-copy .eyebrow{color:#c8f169}
.aa-hero-title{margin:0;font-size:clamp(21px,2.6vw,27px);color:#f2f5f9;display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;font-weight:900}
.aa-hero-sep{color:#3d4a5c;font-weight:400}
.aa-rank-name{font-weight:900;text-shadow:0 0 26px rgba(200,241,105,.14)}
.aa-hero-sub{margin:0;color:#8fa0b3;font-size:11.5px;line-height:2;max-width:56ch}
.aa-hero-chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:2px}
.aa-chip{display:inline-flex;align-items:center;gap:6px;padding:7px 12px;border-radius:11px;border:1px solid rgba(177,199,220,.16);background:rgba(255,255,255,.03);color:#c6d2e0;font-size:10.5px;font-weight:800}
.aa-chip svg{color:#c8f169;flex:none}

.aa-rp-block{display:grid;gap:7px;margin-top:4px;width:100%;max-width:520px}
.aa-bar-head{display:flex;align-items:baseline;justify-content:space-between;gap:10px}
.aa-bar-head b{font-size:11px;color:#dbe4ee}
.aa-bar-head small{font-size:9.5px;color:#8fa0b3;font-weight:700}
.aa-bar-note{font-size:9px;color:#6d7d90}

.aa-bar{position:relative;height:8px;border-radius:99px;background:rgba(255,255,255,.07);overflow:hidden;box-shadow:inset 0 1px 3px rgba(0,0,0,.4)}
.aa-bar.sm{height:6px}
.aa-bar i{position:absolute;inset-block-start:0;inset-inline-start:0;height:100%;min-width:2px;border-radius:inherit;background:linear-gradient(270deg,#a9d94a,#c8f169);transition:width .7s cubic-bezier(.22,1,.36,1)}

.aa-hero-side{position:relative;z-index:1;display:flex;align-items:center;gap:22px}
.aa-crest-wrap{position:relative;width:184px;height:198px;flex:none;animation:aa-float 5.6s ease-in-out infinite}
.aa-crest-ring{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%) rotate(-90deg);width:184px;height:184px;overflow:visible}
.aa-crest-ring .ring-track{fill:none;stroke:rgba(177,199,220,.13);stroke-width:5}
.aa-crest-ring .ring-fill{fill:none;stroke-width:5;stroke-linecap:round;transition:stroke-dashoffset 1.1s cubic-bezier(.22,1,.36,1);filter:drop-shadow(0 0 6px currentColor)}
.aa-crest-main{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);display:grid;place-items:center}
.aa-crest-main :deep(.rank-insignia){width:128px;height:128px}
.aa-crest-tag{position:absolute;bottom:-4px;left:50%;transform:translateX(-50%);padding:4px 12px;border-radius:99px;background:#0b1119;border:1px solid rgba(177,199,220,.22);color:#c8f169;font-size:9px;font-weight:900;white-space:nowrap;box-shadow:0 4px 14px rgba(0,0,0,.45)}

.aa-level-card{display:flex;flex-direction:column;gap:11px;padding:15px 17px;border-radius:16px;border:1px solid rgba(177,199,220,.15);background:linear-gradient(150deg,rgba(200,241,105,.06),rgba(10,14,20,.55));min-width:196px}
.aa-level-num{display:flex;align-items:baseline;gap:9px}
.aa-level-num small{font-size:8.5px;font-weight:900;letter-spacing:.18em;color:#8fa0b3;font-family:ui-monospace,SFMono-Regular,monospace}
.aa-level-num b{font-size:36px;font-weight:900;color:#eef3f8;line-height:1;text-shadow:0 0 24px rgba(200,241,105,.22)}
.aa-level-bar{display:grid;gap:7px}

@keyframes aa-float{50%{transform:translateY(-5px)}}

/* ---------------- section heads ---------------- */
.aa-sec-head{display:flex;align-items:flex-start;justify-content:space-between;gap:14px;flex-wrap:wrap;margin-bottom:15px}
.aa-sec-copy{min-width:0}
.aa-sec-copy .eyebrow{color:#c8f169}
.aa-sec-copy h2{margin:7px 0 5px;font-size:16px;color:#eef3f8;font-weight:800}
.aa-sec-copy p{margin:0;color:#8fa0b3;font-size:10.5px;line-height:1.9}
.aa-sec-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.aa-sec-icon{color:#5f6f81;flex:none;margin-top:6px}
.aa-empty{margin:6px 0 2px;color:#71828f;font-size:11px}

/* ---------------- rank ladder ---------------- */
.aa-ladder-track{display:flex;gap:10px;overflow-x:auto;padding:8px 2px 12px;scroll-snap-type:x proximity;scrollbar-width:thin}
.aa-node{flex:1 0 104px;display:flex;flex-direction:column;align-items:center;gap:7px;scroll-snap-align:start;min-width:0;text-align:center}
.aa-node.passed{opacity:.78}
.aa-node-crest{position:relative;display:grid;place-items:center;flex:none}
.aa-node-crest :deep(.rank-insignia){width:58px;height:58px}
.aa-node-crest.is-current{animation:aa-crest-pulse 2.4s ease-in-out infinite}
.aa-node-live{position:absolute;top:0;inset-inline-end:0;width:8px;height:8px;border-radius:50%;background:#c8f169;box-shadow:0 0 9px #c8f169;animation:aa-blink 1.6s ease-in-out infinite;z-index:2}
.aa-node-check{position:absolute;top:-3px;inset-inline-end:-3px;width:18px;height:18px;border-radius:50%;background:#c8f169;color:#10160c;display:grid;place-items:center;box-shadow:0 2px 8px rgba(0,0,0,.45);z-index:2}
.aa-node-name{font-size:11px;color:#dbe4ee;font-weight:800;white-space:nowrap}
.aa-node-rp{font-size:8.5px;color:#71828f;font-weight:800;letter-spacing:.04em;white-space:nowrap}
.aa-node-state{padding:2px 9px;border-radius:99px;border:1px solid rgba(177,199,220,.22);color:#71828f;font-size:8px;font-weight:900;letter-spacing:.02em;white-space:nowrap}
.aa-node-state.reached{color:#c8f169;border-color:rgba(200,241,105,.4);background:rgba(200,241,105,.07)}

@keyframes aa-crest-pulse{0%,100%{filter:drop-shadow(0 0 3px var(--rc,#c8f169))}50%{filter:drop-shadow(0 0 14px var(--rc,#c8f169))}}
@keyframes aa-blink{0%,100%{opacity:1}50%{opacity:.35}}

/* ---------------- tasks ---------------- */
.aa-task-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(232px,1fr));gap:12px}
.aa-task{display:flex;flex-direction:column;gap:8px;padding:15px;border-radius:15px;border:1px solid rgba(177,199,220,.13);background:linear-gradient(150deg,rgba(255,255,255,.025),rgba(255,255,255,.005));min-width:0;transition:border-color .18s,transform .18s}
.aa-task:hover{transform:translateY(-2px);border-color:rgba(200,241,105,.3)}
.aa-task.done{border-color:rgba(126,212,176,.35);background:linear-gradient(150deg,rgba(126,212,176,.07),rgba(255,255,255,.005))}
.aa-task-top{display:flex;align-items:center;justify-content:space-between;gap:8px}
.aa-task-type{padding:3px 9px;border-radius:99px;font-size:8.5px;font-weight:900;border:1px solid;white-space:nowrap}
.type-daily{color:#8ed6e7;border-color:rgba(142,214,231,.35);background:rgba(142,214,231,.07)}
.type-weekly{color:#e7bd7a;border-color:rgba(231,189,122,.35);background:rgba(231,189,122,.07)}
.type-monthly{color:#af8bfa;border-color:rgba(175,139,250,.35);background:rgba(175,139,250,.07)}
.type-one_time{color:#7ed4b0;border-color:rgba(126,212,176,.35);background:rgba(126,212,176,.07)}
.aa-task-done{display:inline-flex;align-items:center;gap:4px;color:#7ed4b0;font-size:9.5px;font-weight:900;white-space:nowrap}
.aa-task-title{font-size:12.5px;color:#eef3f8}
.aa-task-desc{margin:0;font-size:10px;color:#8fa0b3;line-height:1.9}
.aa-task-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:2px}
.aa-task-foot>small{color:#8fa0b3;font-size:9.5px;font-weight:700}
.aa-task-rewards{display:inline-flex;align-items:center;gap:5px;color:#c8f169;font-size:9.5px;font-weight:800;white-space:nowrap}
.aa-task-rewards .dot{color:#5f6f81;font-style:normal}

/* ---------------- badges ---------------- */
.aa-badge-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(148px,1fr));gap:12px}
.aa-badge{display:flex;flex-direction:column;gap:7px;padding:16px 14px;border-radius:16px;border:1px solid rgba(177,199,220,.13);background:linear-gradient(150deg,rgba(255,255,255,.025),rgba(255,255,255,.004));min-height:172px;min-width:0;text-align:start;cursor:default;transition:border-color .18s,transform .18s,box-shadow .18s;overflow:hidden;position:relative}
.aa-badge.earned{cursor:pointer}
.aa-badge.earned:hover{transform:translateY(-2px);border-color:rgba(200,241,105,.38)}
.aa-badge.selected{border-color:rgba(200,241,105,.75);box-shadow:0 0 0 1px rgba(200,241,105,.4),0 10px 28px rgba(200,241,105,.09);background:linear-gradient(150deg,rgba(200,241,105,.07),rgba(255,255,255,.004))}
.aa-badge.equipped{border-color:rgba(200,241,105,.5);box-shadow:0 0 0 1px rgba(200,241,105,.18)}
.aa-badge-icon{width:44px;height:44px;border-radius:13px;display:grid;place-items:center;background:rgba(200,241,105,.09);border:1px solid rgba(200,241,105,.28);color:#c8f169;flex:none}
.aa-badge-title{font-size:12px;color:#eef3f8;overflow-wrap:anywhere}
.aa-badge-desc{margin:0;font-size:9.5px;color:#8fa0b3;line-height:1.9;overflow-wrap:anywhere}
.aa-badge-state{display:inline-flex;align-items:center;gap:5px;margin-top:auto;padding-top:6px;font-size:8.5px;font-weight:900;color:#71828f}
.aa-badge.selected .aa-badge-state{color:#c8f169}
.aa-badge.equipped .aa-badge-state{color:#c8f169}
.aa-badge.mystery{align-items:center;justify-content:center;cursor:default;background:repeating-linear-gradient(115deg,rgba(255,255,255,.014) 0 12px,transparent 12px 24px),#0c1119}
.aa-mystery-glyph{font-size:46px;font-weight:900;color:#3a4757;line-height:1;text-shadow:0 0 26px rgba(200,241,105,.14);animation:aa-mystery 3.6s ease-in-out infinite;user-select:none}
.aa-badge.mystery::after{content:'';position:absolute;inset:0;background:linear-gradient(105deg,transparent 32%,rgba(177,199,220,.07) 50%,transparent 68%);transform:translateX(-110%);animation:aa-shimmer 3s ease-in-out infinite;pointer-events:none}

/* compact conduct strip inside the badges tab */
.aa-warn-strip{display:flex;align-items:center;gap:9px;flex-wrap:wrap;margin-top:14px;padding:11px 14px;border-radius:13px;border:1px solid rgba(231,189,122,.35);background:rgba(231,189,122,.06);color:#e7bd7a;font-size:10px;font-weight:800}
.aa-warn-strip svg{flex:none}
.aa-strip-chip{display:inline-flex;align-items:center;padding:3px 10px;border-radius:99px;border:1px solid rgba(231,189,122,.35);background:rgba(231,189,122,.08);color:#f0d9b3;font-size:8.5px;font-weight:900;white-space:nowrap}
.aa-strip-chip.warn{color:#ed929d;border-color:rgba(237,146,157,.4);background:rgba(237,146,157,.08)}

@keyframes aa-mystery{0%,100%{opacity:.5;transform:translateY(0)}50%{opacity:1;transform:translateY(-4px)}}
@keyframes aa-shimmer{55%,100%{transform:translateX(110%)}}

/* ---------------- upcoming rewards ---------------- */
.aa-reward-list{display:grid;gap:10px}
.aa-reward{display:flex;gap:14px;align-items:flex-start;padding:13px 14px;border:1px solid rgba(177,199,220,.12);border-radius:15px;background:rgba(255,255,255,.02)}
.aa-reward.reached{border-color:rgba(200,241,105,.42);background:rgba(200,241,105,.05)}
.aa-reward-icon{width:38px;height:38px;flex:none;border-radius:12px;display:grid;place-items:center;color:#8fa0b3;border:1px solid rgba(177,199,220,.15);background:rgba(255,255,255,.03)}
.aa-reward-icon.reached{color:#10160c;background:#c8f169;border-color:#c8f169;box-shadow:0 0 16px rgba(200,241,105,.35)}
.aa-reward-main{flex:1;min-width:0;display:grid;gap:8px}
.aa-reward-top{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.aa-reward-top b{font-size:12.5px;color:#eef3f8}
.aa-reward-rule{display:flex;align-items:center;gap:12px;color:#71828f;font-size:9.5px}
.aa-reward-rule .rule{color:#aebccd;font-weight:800}
.aa-reached{color:#c8f169;font-weight:900}
.aa-grant-chip{display:inline-flex;align-items:center;padding:3px 10px;border-radius:99px;font-size:8.5px;font-weight:900;border:1px solid;white-space:nowrap}
.aa-grant-chip.grant-license{color:#8ed6e7;border-color:rgba(142,214,231,.4);background:rgba(142,214,231,.08)}
.aa-grant-chip.grant-discount{color:#e7bd7a;border-color:rgba(231,189,122,.4);background:rgba(231,189,122,.08)}
.aa-grant-chip.grant-cosmetic{color:#b9c6d6;border-color:rgba(177,199,220,.3);background:rgba(177,199,220,.06)}
.aa-reward-note{display:flex;align-items:center;gap:10px;margin-top:14px;padding:11px 14px;border-radius:13px;border:1px dashed rgba(231,189,122,.35);background:rgba(231,189,122,.06);color:#e7bd7a;font-size:10.5px;font-weight:700;line-height:1.9}
.aa-reward-note svg{flex:none}

/* ---------------- reward history ---------------- */
.aa-history-list{list-style:none;margin:0;padding:0;display:grid;gap:8px}
.aa-history-row{display:flex;align-items:center;gap:12px;padding:11px 13px;border-radius:13px;border:1px solid rgba(177,199,220,.1);background:rgba(255,255,255,.02)}
.aa-history-icon{width:32px;height:32px;flex:none;border-radius:10px;display:grid;place-items:center;color:#c8f169;background:rgba(200,241,105,.08);border:1px solid rgba(200,241,105,.22)}
.aa-history-row b{flex:1;min-width:0;font-size:11.5px;color:#dbe4ee;font-weight:700;overflow-wrap:anywhere}
.aa-history-row small{color:#8fa0b3;font-size:9.5px;white-space:nowrap}

/* ---------------- customization kit ---------------- */
.aa-kit-row{display:grid;gap:12px;padding:15px 0}
.aa-kit-row + .aa-kit-row{border-top:1px dashed rgba(177,199,220,.12)}
.aa-kit-row-head{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.aa-kit-row-head svg{color:#c8f169;flex:none}
.aa-kit-row-head b{font-size:12.5px;color:#eef3f8}
.aa-kit-row-head small{color:#8fa0b3;font-size:10px}

.aa-banner-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:10px}
.aa-banner{position:relative;height:62px;border-radius:12px;border:1px solid rgba(177,199,220,.16);cursor:pointer;overflow:hidden;transition:border-color .18s,box-shadow .18s;padding:0;background-color:#0c1119}
.aa-banner.active{border-color:rgba(200,241,105,.75);box-shadow:0 0 0 1px rgba(200,241,105,.35)}
.aa-banner.locked{cursor:not-allowed;filter:grayscale(.75) brightness(.55)}
.aa-banner.custom{display:grid;place-items:center;border-style:dashed;color:#8fa0b3;font-size:9.5px;font-weight:800;cursor:pointer}
.aa-banner.custom.locked{cursor:not-allowed;filter:none;opacity:.85}
.aa-banner.custom img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.aa-banner-upload{display:inline-flex;align-items:center;gap:6px}
.aa-banner-loading{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%)}
.aa-file-input{position:absolute;inset-inline-start:-9999px;width:1px;height:1px;opacity:0;overflow:hidden}
.aa-tile-lock{position:absolute;inset:0;display:flex;flex-direction:column;gap:4px;align-items:center;justify-content:center;background:rgba(5,8,13,.66);color:#cfd9e4;font-size:9px;font-weight:800;z-index:2}
.aa-tile-check{position:absolute;top:6px;inset-inline-start:6px;width:20px;height:20px;border-radius:50%;background:#c8f169;color:#10160c;display:grid;place-items:center;box-shadow:0 2px 8px rgba(0,0,0,.45);z-index:2}

.aa-tile-grid{display:flex;flex-wrap:wrap;gap:10px}
.aa-tile{position:relative;display:flex;flex-direction:column;align-items:center;gap:7px;padding:12px 14px;min-width:114px;border-radius:14px;border:1px solid rgba(177,199,220,.15);background:rgba(255,255,255,.02);cursor:pointer;transition:border-color .18s,box-shadow .18s,transform .18s;color:inherit;font:inherit}
.aa-tile:hover:not(:disabled){border-color:rgba(200,241,105,.35);transform:translateY(-2px)}
.aa-tile.active{border-color:rgba(200,241,105,.75);box-shadow:0 0 0 1px rgba(200,241,105,.35),0 10px 26px rgba(200,241,105,.07);background:rgba(200,241,105,.05)}
.aa-tile:disabled{cursor:not-allowed}
.aa-tile-name{font-size:10.5px;font-weight:800;color:#c6d2e0;white-space:nowrap}
.aa-none-glyph{width:72px;height:72px;display:grid;place-items:center;color:#5f6f81;flex:none}
.aa-none-glyph.frame{width:60px;height:60px}
.aa-char.locked :deep(.arena-character){filter:grayscale(.85) brightness(.5)}
.aa-frame-avatar{position:relative;width:56px;height:56px;border-radius:50%;background:#182430;display:grid;place-items:center;flex:none;margin:2px 0;overflow:visible;border:1px solid rgba(177,199,220,.18)}
.aa-frame-avatar img{position:absolute;inset:0;width:100%;height:100%;border-radius:50%;object-fit:cover}
.aa-frame-fallback{color:#5f6f81}

.aa-kit-foot{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;margin-top:4px;padding-top:16px;border-top:1px solid rgba(177,199,220,.12)}
.aa-kit-note{display:flex;align-items:center;gap:7px;margin:0;color:#8fa0b3;font-size:10.5px;line-height:1.9;flex-wrap:wrap}
.aa-kit-note svg{flex:none}
.aa-kit-link{color:#8ed6e7;text-decoration:none;border-bottom:1px dashed rgba(142,214,231,.45)}
.aa-kit-link:hover{border-bottom-style:solid}

/* ---------------- usage ---------------- */
.aa-usage-list{list-style:none;margin:0;padding:0;display:grid;gap:2px}
.aa-usage-row{display:flex;align-items:center;gap:12px;padding:10px 2px;border-bottom:1px dashed rgba(177,199,220,.1)}
.aa-usage-row:last-child{border-bottom:0}
.aa-usage-icon{width:28px;height:28px;flex:none;border-radius:9px;display:grid;place-items:center;color:#8ed6e7;background:rgba(142,214,231,.08);border:1px solid rgba(142,214,231,.22)}
.aa-usage-row code{font-size:10.5px;font-weight:800;letter-spacing:.04em;color:#aebccd;font-family:ui-monospace,SFMono-Regular,monospace}
.aa-usage-bar{flex:1;min-width:64px;height:5px;border-radius:99px;background:rgba(255,255,255,.07);overflow:hidden}
.aa-usage-bar i{display:block;height:100%;border-radius:inherit;background:linear-gradient(270deg,#8ed6e7,#c8f169)}
.aa-usage-row b{font-size:10.5px;color:#e2e9f1;white-space:nowrap;font-weight:800}

/* ---------------- easter egg ---------------- */
.aa-egg{display:flex;flex-direction:column;gap:14px;position:relative;overflow:hidden;border-style:dashed}
.aa-egg::before{content:'؟';position:absolute;inset-inline-end:-8px;bottom:-46px;font-size:130px;font-weight:900;color:rgba(177,199,220,.05);line-height:1;pointer-events:none;user-select:none}
.aa-egg-copy{display:flex;gap:14px;align-items:flex-start;position:relative;z-index:1}
.aa-egg-icon{width:42px;height:42px;flex:none;border-radius:13px;display:grid;place-items:center;color:#af8bfa;border:1px solid rgba(175,139,250,.32);background:rgba(175,139,250,.08);animation:aa-egg-glow 3.2s ease-in-out infinite}
.aa-egg-copy b{display:block;font-size:12px;color:#e6dcfb;line-height:1.9}
.aa-egg-copy small{display:block;color:#8fa0b3;font-size:10px;margin-top:2px}
.aa-egg-form{display:flex;gap:8px;width:100%;max-width:430px;position:relative;z-index:1}
.aa-egg-input{flex:1;opacity:.6;border-style:dashed;transition:opacity .2s}
.aa-egg-input:focus-within{opacity:1}

@keyframes aa-egg-glow{0%,100%{box-shadow:0 0 6px rgba(175,139,250,.15)}50%{box-shadow:0 0 20px rgba(175,139,250,.4)}}

/* ---------------- responsive ---------------- */
@media (max-width:900px){
  .aa-hero{grid-template-columns:1fr;justify-items:start}
  .aa-hero-side{justify-self:center}
}

@media (max-width:560px){
  .aa-hero-side{flex-direction:column}
  .aa-level-card{width:100%;max-width:320px}
  .aa-sec-actions{width:100%;justify-content:space-between}
  .aa-banner-grid{grid-template-columns:repeat(auto-fill,minmax(92px,1fr))}
  .aa-kit-foot{flex-direction:column;align-items:stretch}
  .aa-kit-foot .btn{width:100%}
  .aa-egg-form{max-width:none}
  .aa-egg-input input{min-width:0}
  .aa-usage-row{flex-wrap:wrap}
  .aa-usage-bar{order:3;flex-basis:100%}
  .aa-task-grid{grid-template-columns:1fr}
}

@media (prefers-reduced-motion:reduce){
  .aa-crest-wrap,.aa-node-crest.is-current,.aa-node-live,.aa-mystery-glyph,.aa-badge.mystery::after,
  .aa-egg-icon{animation:none!important}
  .aa-bar i{transition:none}
}
</style>
