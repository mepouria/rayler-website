<template>
  <div class="view-stack profile-page">
    <SectionHeading :eyebrow="$t('PROFILE & IDENTITY')" :title="$t('پروفایل کاربری')" :description="$t('هویت عمومی، تأیید ایمیل و تنظیمات امنیتی حساب خود را در Rayler مدیریت کنید.')" />
    <LoadingState v-if="loading" />
    <template v-else>
      <!-- Identity card -->
      <section class="profile-hero content-panel">
        <div class="profile-avatar-editor">
          <img v-if="profile.avatarUrl" :src="profile.avatarUrl" alt="" />
          <span v-else>{{ avatarInitial }}</span>
        </div>
        <div class="profile-hero-copy">
          <span class="eyebrow">RAYLER MEMBER</span>
          <h2>{{ profile.displayName || profile.username }}</h2>
          <p>@{{ profile.username }} <span v-if="profile.location">· {{ profile.location }}</span></p>
          <div class="profile-pills">
            <span class="status-pill" :class="user?.status === 'active' ? 'status-active' : 'status-suspended'"><i></i>{{ user?.status === 'active' ? $t('حساب فعال') : $t('حساب غیرفعال') }}</span>
            <span><CalendarDays :size="13"/> {{ $t('عضویت از {date}', {date: formatDate(profile.createdAt)}) }}</span>
          </div>
          <GamificationBadges v-if="equippedShowcase.length" :badges="equippedShowcase" compact class="profile-hero-badges"/>
        </div>
        <div class="profile-hero-actions">
          <AppFileInput v-model="avatarFile" compact accept="image/png,image/jpeg" :placeholder="$t('تغییر تصویر پروفایل')" :disabled="uploadingAvatar" />
          <button v-if="profile.avatarUrl" class="btn btn-outline btn-sm" :disabled="uploadingAvatar" @click="removeAvatar"><Trash2 :size="14"/> {{ $t('حذف تصویر') }}</button>
        </div>
      </section>

      <!-- Profile banner: unlockable catalog + custom upload (high levels) -->
      <section class="content-panel profile-banner-panel">
        <div class="panel-heading"><div><span class="eyebrow">PROFILE BANNER</span><h2>{{ $t('بنر پروفایل') }}</h2><p>{{ $t('بنر پیش‌فرض همیشه در دسترس است؛ بنرهای بیشتر با بالاتر رفتن لول باز می‌شوند.') }}</p></div><ImageIcon :size="20"/></div>
        <div class="banner-catalog">
          <button
            v-for="banner in bannerCatalog" :key="banner.key"
            type="button"
            class="banner-card"
            :class="[`banner-${banner.key}`, {selected: profile.bannerKey === banner.key, locked: !banner.unlocked}]"
            :disabled="!banner.unlocked"
            @click="selectBanner(banner.key)"
          >
            <span class="banner-art" aria-hidden="true"/>
            <span class="banner-label">
              <b>{{ banner.key }}</b>
              <small>{{ banner.unlocked ? $t('فعال') : `${$t('این بنر در لول')} ${banner.required_level}` }}</small>
            </span>
            <Check v-if="profile.bannerKey === banner.key" :size="15" class="banner-check"/>
            <LockKeyhole v-else-if="!banner.unlocked" :size="14" class="banner-lock"/>
          </button>
          <button
            type="button"
            class="banner-card banner-custom"
            :class="{selected: profile.bannerKey === 'custom', locked: !customBannerUnlocked}"
            :disabled="!customBannerUnlocked"
            @click="selectBanner('custom')"
          >
            <span class="banner-art custom"><Upload :size="18"/></span>
            <span class="banner-label">
              <b>{{ $t('بنر اختصاصی') }}</b>
              <small>{{ customBannerUnlocked ? $t('آپلود بنر') : `${$t('این بنر در لول')} ${customRequiredLevel}` }}</small>
            </span>
          </button>
        </div>
        <div v-if="customBannerUnlocked" class="banner-upload-row">
          <AppFileInput v-model="bannerFile" compact accept="image/png,image/jpeg" :placeholder="$t('آپلود بنر')"/>
          <small class="form-hint">{{ $t('تصویر بنر روی سرور Rayler ذخیره می‌شود.') }}</small>
        </div>
      </section>

      <!-- Moderation summary (owner only): bad-sport restriction + warnings history -->
      <section v-if="moderationFlagged" class="content-panel profile-mod-panel">
        <div class="panel-heading"><div><span class="eyebrow">CONDUCT STATUS</span><h2>{{ $t('وضعیت رفتاری حساب') }}</h2><p>{{ $t('خلاصه‌ی هشدارها و محدودیت‌های ثبت‌شده برای این حساب؛ فقط خودت این بخش را می‌بینی.') }}</p></div><ShieldAlert :size="20"/></div>
        <div v-if="arenaBadSport" class="profile-mod-restrict">
          <BadSportBadge :label="$t('بدرفتار')" :until="arenaBadSportUntil"/>
          <p>
            {{ arenaBadSportReason || $t('به دلیل رفتار نامناسب، ارسال پست و دیدگاه جدید در کامیونیتی برای این حساب محدود شده است.') }}
            <template v-if="arenaBadSportUntil">{{ $t('تا') }} {{ formatDateOnly(arenaBadSportUntil) }}.</template>
            <template v-else>{{ $t('این محدودیت دائمی است.') }}</template>
          </p>
        </div>
        <ul v-if="arenaWarnings.length" class="profile-mod-list">
          <li v-for="(item, index) in arenaWarnings" :key="index" class="profile-mod-row">
            <span class="profile-mod-icon"><ShieldAlert :size="14"/></span>
            <div class="profile-mod-copy">
              <b>{{ item?.reason || $t('تذکر رفتاری') }}</b>
              <small>{{ sourceLabel(item?.source) }} · {{ formatDate(item?.created_at) }}<template v-if="item?.expires_at"> · {{ $t('تا') }} {{ formatDateOnly(item.expires_at) }}</template></small>
            </div>
            <span class="profile-mod-chip" :class="`act-${String(item?.action || 'warning')}`">{{ actionLabel(item?.action) }}</span>
          </li>
        </ul>
        <p v-if="arenaStrikes > 0" class="profile-mod-strikes">{{ $t('امتیاز تخلف فعال') }}: <b dir="ltr">{{ fa(arenaStrikes) }}</b></p>
      </section>

      <!-- Profile customization: animated companion on the banner + avatar frame (Arena unlocks) -->
      <section v-if="companionCatalog.length || frameCatalog.length" class="content-panel profile-customization-panel">
        <div class="panel-heading"><div><span class="eyebrow">PROFILE KIT</span><h2>{{ $t('آدمک و قاب پروفایل') }}</h2><p>{{ $t('آدمک روی بنر پروفایل‌ات می‌نشیند؛ قاب دور آواتارت انیمیت می‌شود. باز شدن‌شان به لول بستگی دارد.') }}</p></div><Sparkles :size="20"/></div>

        <div class="customize-block">
          <div class="customize-block-head"><b>{{ $t('آدمک همراه') }}</b><small>{{ $t('انتخاب تو بلافاصله ذخیره می‌شود؛ با گزینه «بدون آدمک» می‌توانی آن را برداری.') }}</small></div>
          <div class="customize-grid">
            <button v-for="char in companionCatalog" :key="`companion-${char.key}`" type="button" class="customize-tile" :class="{selected: currentCharacterKey === char.key, locked: !char.unlocked}" :disabled="!char.unlocked || characterAction.loading.value" @click="selectCharacter(String(char.key))">
              <span class="customize-stage"><ArenaCharacter :character-key="String(char.key)"/></span>
              <span class="customize-copy"><b>{{ companionName(String(char.key)) }}</b><small>{{ char.unlocked ? (currentCharacterKey === char.key ? $t('انتخاب‌شده') : $t('قابل انتخاب')) : `${$t('باز شدن در لول')} ${char.required_level}` }}</small></span>
              <LockKeyhole v-if="!char.unlocked" :size="14" class="customize-lock"/>
              <Check v-else-if="currentCharacterKey === char.key" :size="15" class="customize-check"/>
            </button>
            <button type="button" class="customize-tile clear-tile" :class="{selected: !currentCharacterKey}" :disabled="characterAction.loading.value" @click="selectCharacter('')">
              <span class="customize-stage customize-none"><X :size="20"/></span>
              <span class="customize-copy"><b>{{ $t('بدون آدمک') }}</b><small>{{ $t('همیشه در دسترس') }}</small></span>
              <Check v-if="!currentCharacterKey" :size="15" class="customize-check"/>
            </button>
          </div>
        </div>

        <div class="customize-block">
          <div class="customize-block-head"><b>{{ $t('قاب پروفایل') }}</b><small>{{ $t('قاب انتخابی دور آواتار شما در سراسر Rayler انیمیت می‌شود.') }}</small></div>
          <div class="customize-grid">
            <button v-for="frame in frameCatalog" :key="`frame-${frame.key}`" type="button" class="customize-tile" :class="{selected: currentFrameKey === frame.key, locked: !frame.unlocked}" :disabled="!frame.unlocked || frameAction.loading.value" @click="selectFrame(String(frame.key))">
              <span class="customize-stage frame-stage"><span class="frame-avatar"><img v-if="profile.avatarUrl" :src="profile.avatarUrl" alt=""><b v-else>{{ avatarInitial }}</b><ProfileFrame :frame-key="String(frame.key)"/></span></span>
              <span class="customize-copy"><b>{{ frameName(String(frame.key)) }}</b><small>{{ frame.unlocked ? (currentFrameKey === frame.key ? $t('انتخاب‌شده') : $t('قابل انتخاب')) : `${$t('باز شدن در لول')} ${frame.required_level}` }}</small></span>
              <LockKeyhole v-if="!frame.unlocked" :size="14" class="customize-lock"/>
              <Check v-else-if="currentFrameKey === frame.key" :size="15" class="customize-check"/>
            </button>
            <button type="button" class="customize-tile clear-tile" :class="{selected: !currentFrameKey}" :disabled="frameAction.loading.value" @click="selectFrame('')">
              <span class="customize-stage frame-stage"><span class="frame-avatar"><b>{{ avatarInitial }}</b></span></span>
              <span class="customize-copy"><b>{{ $t('بدون قاب') }}</b><small>{{ $t('همیشه در دسترس') }}</small></span>
              <Check v-if="!currentFrameKey" :size="15" class="customize-check"/>
            </button>
          </div>
        </div>
      </section>

      <section v-if="earnedBadges.length" class="content-panel profile-badges-panel">
        <div class="panel-heading"><div><span class="eyebrow">SHOWCASE / RAYLER REWARDS</span><h2>{{ $t('نشان‌های نمایشی پروفایل') }}</h2><p>{{ $t('حداکثر دو نشان کسب‌شده را انتخاب کنید؛ این نشان‌ها کنار نام شما در پروفایل، کامیونیتی و دیدگاه‌ها نمایش داده می‌شوند.') }}</p></div><span class="showcase-counter">{{ equippedBadges.length }} / 2</span></div>
        <div class="profile-earned-badges">
          <button v-for="badge in earnedBadges" :key="badge.key" type="button" class="profile-earned-badge" :class="{ selected: equippedBadges.includes(badge.key) }" :title="badge.description || ''" @click="toggleEquippedBadge(badge.key)">
            <span class="profile-earned-icon" :style="{ '--badge-color': badgeColor(badge) }"><component :is="badgeIcon(badge.icon)" :size="20"/></span>
            <span class="profile-earned-copy"><b>{{ badge.title }}</b><small>{{ equippedBadges.includes(badge.key) ? $t('انتخاب‌شده برای نمایش') : $t('نشان کسب‌شده') }}</small></span>
            <Check v-if="equippedBadges.includes(badge.key)" :size="16" class="profile-earned-check"/>
          </button>
        </div>
        <div class="form-actions"><span class="form-hint">{{ $t('انتخاب نشان فقط ظاهر پروفایل را تغییر می‌دهد و روی امتیازها اثری ندارد.') }}</span><button type="button" class="btn btn-primary" :disabled="savingBadges" @click="saveEquippedBadges"><Loader2 v-if="savingBadges" class="spin" :size="15"/><Save v-else :size="15"/>{{ $t('ذخیره نشان‌ها') }}</button></div>
      </section>

      <!-- Active sessions (Mira-backed) -->
      <section class="content-panel profile-sessions-panel">
        <div class="panel-heading"><div><span class="eyebrow">ACTIVE SESSIONS</span><h2>{{ $t('نشست‌های فعال') }}</h2><p>{{ $t('دستگاه‌هایی که الان با حساب شما وارد شده‌اند؛ هر دستگاه را می‌توانید جداگانه خارج کنید.') }}</p></div><MonitorSmartphone :size="20"/></div>
        <div v-if="sessionsLoading" class="empty-inline">{{ $t('در حال دریافت...') }}</div>
        <div v-else-if="sessions.length" class="sessions-list">
          <article v-for="session in sessions" :key="session.id" class="session-row" :class="{current: session.current}">
            <span class="session-device"><component :is="deviceIcon(session)" :size="17"/></span>
            <div class="session-copy">
              <b>{{ session.name || $t('دستگاه ناشناس') }} <span v-if="session.current" class="chip chip-green">{{ $t('این دستگاه') }}</span></b>
              <small>{{ session.platform || '—' }} · {{ session.device || '—' }} · {{ $t('ورود از') }} {{ formatDate(session.created_at) }}</small>
            </div>
            <button class="btn btn-outline btn-xs session-revoke" :disabled="revokingSession === session.id" @click="revokeSession(session)">
              <Loader2 v-if="revokingSession === session.id" :size="12" class="spin"/>
              {{ $t('پایان دادن') }}
            </button>
          </article>
        </div>
        <p v-else class="empty-inline">{{ $t('نشست فعالی یافت نشد.') }}</p>
      </section>

      <div class="profile-management-grid">
        <!-- Public identity -->
        <section class="content-panel profile-edit-panel">
          <div class="panel-heading"><div><span class="eyebrow">PUBLIC IDENTITY</span><h2>{{ $t('اطلاعات نمایشی') }}</h2><p>{{ $t('این اطلاعات در پروفایل و فعالیت‌های کامیونیتی نمایش داده می‌شوند.') }}</p></div><UserRound :size="21"/></div>
          <form class="form-stack" @submit.prevent="saveProfile">
            <div class="form-grid">
              <div class="form-field"><label for="pf-display">{{ $t('نام نمایشی') }}</label><input id="pf-display" v-model.trim="profile.displayName" class="form-control" maxlength="80" :placeholder="profile.username" /></div>
              <div class="form-field"><label for="pf-username">{{ $t('نام کاربری') }}</label><input id="pf-username" v-model.trim="username" class="form-control" maxlength="32" :class="{ invalid: !!errors.username }" autocomplete="off" @blur="validateUsername()" /><span v-if="errors.username" class="field-error">{{ errors.username }}</span></div>
            </div>
            <div class="form-field full"><label for="pf-bio">{{ $t('درباره من') }}</label><textarea id="pf-bio" v-model.trim="profile.bio" class="form-control" rows="4" maxlength="500" :placeholder="$t('کمی درباره خودت و علایقت بنویس...')" /></div>
            <div class="form-grid">
              <div class="form-field"><label for="pf-location">{{ $t('موقعیت') }}</label><input id="pf-location" v-model.trim="profile.location" class="form-control" maxlength="100" :placeholder="$t('مثلاً تهران')" /></div>
              <div class="form-field">
                <label>{{ $t('نمایش پروفایل') }}</label>
                <AppSelect v-model="profile.visibility" :options="visibilityOptions" :clearable="false" :searchable="false" />
              </div>
            </div>
            <div class="profile-toggle-row">
              <label class="toggle-copy">
                <b>{{ $t('نمایش پیشرفت (رنک و لول و نشان‌ها) در پروفایل عمومی') }}</b>
                <small>{{ $t('کنترل دقیق هر بخش در بخش «شخصی‌سازی پروفایل» همین صفحه انجام می‌شود.') }}</small>
              </label>
              <AppSwitch :model-value="gamificationVisible" @update:model-value="gamificationVisible = $event"/>
            </div>
            <div class="form-actions">
              <span class="form-hint">{{ $t('اطلاعات تماس و امنیتی در پروفایل عمومی نمایش داده نمی‌شوند.') }}</span>
              <button class="btn btn-primary" :disabled="saving"><Save :size="16"/> {{ saving ? $t('در حال ذخیره...') : $t('ذخیره پروفایل') }}</button>
            </div>
          </form>
        </section>

        <div class="profile-side-stack">
          <!-- Email & verification -->
          <section class="content-panel profile-contact-panel">
            <div class="panel-heading"><div><span class="eyebrow">EMAIL & VERIFICATION</span><h2>{{ $t('ایمیل و تأیید') }}</h2><p>{{ $t('برای بازیابی حساب و دریافت کدهای ورود دو مرحله‌ای، ایمیل تأییدشده لازم است.') }}</p></div><Mail :size="20"/></div>
            <div class="private-info-row"><Mail :size="16"/><div><small>{{ $t('ایمیل فعلی') }}</small><b>{{ currentEmail || '—' }}</b></div><span class="chip" :class="emailVerified ? 'chip-green' : 'chip-red'"><span class="chip-dot"></span>{{ emailVerified ? $t('تأییدشده') : $t('تأیید نشده') }}</span></div>
            <div class="private-info-row"><Phone :size="16"/><div><small>{{ $t('شماره تلفن') }}</small><b>{{ user?.phone || profile.phone || '—' }}</b></div><span class="chip" :class="phoneVerified ? 'chip-green' : 'chip-red'"><span class="chip-dot"></span>{{ phoneVerified ? $t('تأییدشده') : $t('تأیید نشده') }}</span></div>
            <template v-if="!emailVerified">
              <form class="form-stack email-verify-flow" @submit.prevent="emailStep === 2 ? confirmEmail() : requestEmailCode()">
                <template v-if="emailStep === 1">
                  <div class="form-field">
                    <label for="pf-email">{{ $t(currentEmail ? 'تغییر ایمیل' : 'افزودن ایمیل') }}</label>
                    <input id="pf-email" v-model.trim="emailInput" class="form-control" :class="{ invalid: !!errors.emailInput }" maxlength="254" placeholder="name@example.com" @blur="validateEmail()" />
                    <span v-if="errors.emailInput" class="field-error">{{ errors.emailInput }}</span>
                    <span class="form-hint">{{ $t('یک کد ۵ رقمی به این ایمیل ارسال می‌شود.') }}</span>
                  </div>
                  <button class="btn btn-outline" type="submit" :disabled="emailBusy || emailCooldown > 0"><Send :size="15"/> {{ emailCooldown > 0 ? $t('ارسال مجدد تا {seconds} ثانیه', {seconds: emailCooldown}) : $t('ارسال کد تایید') }}</button>
                </template>
                <template v-else>
                  <div class="form-field">
                    <label for="pf-email-code">{{ $t('کد ارسال‌شده به {email} را وارد کنید.', {email: emailInput}) }}</label>
                    <input id="pf-email-code" v-model.trim="emailCode" class="form-control email-code-input" inputmode="numeric" maxlength="5" :class="{ invalid: !!errors.emailCode }" placeholder="•••••" @blur="validateEmailCode()" />
                    <span v-if="errors.emailCode" class="field-error">{{ errors.emailCode }}</span>
                  </div>
                  <div class="email-flow-actions">
                    <button class="btn btn-primary" type="submit" :disabled="emailBusy"><BadgeCheck :size="15"/> {{ emailBusy ? $t('در حال بررسی...') : $t('تایید') }}</button>
                    <button class="btn btn-quiet" type="button" @click="emailStep = 1">{{ $t('ویرایش ایمیل') }}</button>
                  </div>
                </template>
              </form>
            </template>
            <p v-else class="form-hint">{{ $t('ایمیل شما تأیید شده است؛ برای تغییر، ایمیل جدید را ثبت کنید.') }}</p>
          </section>

          <!-- Security settings -->
          <section class="content-panel profile-security-panel">
            <div class="panel-heading"><div><span class="eyebrow">ACCOUNT SECURITY</span><h2>{{ $t('تنظیمات امنیتی') }}</h2></div><ShieldCheck :size="20"/></div>
            <div class="security-row">
              <span class="security-badge" :class="twoFactorEnabled ? 'high' : 'low'"><component :is="twoFactorEnabled ? ShieldCheck : ShieldAlert" :size="15"/>{{ twoFactorEnabled ? $t('امنیت بالا؛ ورود دو مرحله‌ای فعال است') : $t('امنیت پایین؛ ورود دو مرحله‌ای فعال نیست') }}</span>
              <span v-if="twoFactorEnabled" class="chip chip-cyan"><KeyRound :size="11"/> {{ $t('کانال: {channel}', {channel: twoFactorChannel === 'email' ? $t('ایمیل') : $t('پیامک')}) }}</span>
            </div>
            <p class="form-hint">{{ $t('حساب بدون ورود دو مرحله‌ای امنیت پایینی دارد؛ با فعال‌سازی آن، هر ورود نیازمند کد تأیید خواهد بود.') }}</p>
            <form v-if="!twoFactorEnabled" class="form-stack" @submit.prevent="enableTwoFactor">
              <div class="form-field full">
                <label>{{ $t('کانال دریافت کد') }}</label>
                <div class="app-radio-group">
                  <AppRadio v-model="twoFactorNewChannel" value="phone" :label="$t('پیامک')" :description="$t('کد به شماره {phone} ارسال می‌شود.', {phone: user?.phone || profile.phone || '—'})" :disabled="!phoneVerified" />
                  <AppRadio v-model="twoFactorNewChannel" value="email" :label="$t('ایمیل')" :description="$t('کد به ایمیل تأییدشده ارسال می‌شود.')" :disabled="!emailVerified" />
                </div>
                <span v-if="!emailVerified || !phoneVerified" class="form-hint">{{ $t('گزینه‌هایی که حساب تأییدشده ندارند غیرفعال هستند.') }}</span>
              </div>
              <div class="form-field full"><label for="pf-2fa-pass">{{ $t('رمز عبور فعلی') }}</label><input id="pf-2fa-pass" v-model="twoFactorPassword" class="form-control" type="password" autocomplete="current-password" :class="{ invalid: !!errors.twoFactorPassword }" @blur="validateTwoFactorPassword()" /><span v-if="errors.twoFactorPassword" class="field-error">{{ errors.twoFactorPassword }}</span></div>
              <button class="btn btn-primary" :disabled="twoFactorBusy"><ShieldCheck :size="15"/> {{ twoFactorBusy ? $t('در حال انجام...') : $t('فعال‌سازی ورود دو مرحله‌ای') }}</button>
            </form>
            <form v-else class="form-stack" @submit.prevent="disableTwoFactor">
              <div class="form-field full"><label for="pf-2fa-pass-off">{{ $t('رمز عبور فعلی') }}</label><input id="pf-2fa-pass-off" v-model="twoFactorPassword" class="form-control" type="password" autocomplete="current-password" :class="{ invalid: !!errors.twoFactorPassword }" @blur="validateTwoFactorPassword()" /><span v-if="errors.twoFactorPassword" class="field-error">{{ errors.twoFactorPassword }}</span></div>
              <button class="btn btn-outline" :disabled="twoFactorBusy"><ShieldOff :size="15"/> {{ twoFactorBusy ? $t('در حال انجام...') : $t('غیرفعال‌سازی ورود دو مرحله‌ای') }}</button>
            </form>
          </section>

          <!-- Password change -->
          <section class="content-panel profile-security-panel">
            <div class="panel-heading"><div><span class="eyebrow">PASSWORD</span><h2>{{ $t('تغییر رمز عبور') }}</h2></div><LockKeyhole :size="20"/></div>
            <form class="form-stack" @submit.prevent="changePassword">
              <div class="form-field"><label for="pf-current-pass">{{ $t('رمز عبور فعلی') }}</label><input id="pf-current-pass" v-model="currentPassword" class="form-control" type="password" autocomplete="current-password" :class="{ invalid: !!errors.currentPassword }" @blur="validateCurrentPassword()" /><span v-if="errors.currentPassword" class="field-error">{{ errors.currentPassword }}</span></div>
              <div class="form-field"><label for="pf-new-pass">{{ $t('رمز عبور جدید') }}</label><input id="pf-new-pass" v-model="newPassword" class="form-control" type="password" autocomplete="new-password" :class="{ invalid: !!errors.newPassword }" @blur="validateNewPassword()" /><span v-if="errors.newPassword" class="field-error">{{ errors.newPassword }}</span></div>
              <div class="form-field"><label for="pf-confirm-pass">{{ $t('تکرار رمز عبور جدید') }}</label><input id="pf-confirm-pass" v-model="confirmPassword" class="form-control" type="password" autocomplete="new-password" :class="{ invalid: !!errors.confirmPassword }" @blur="validateConfirmPassword()" /><span v-if="errors.confirmPassword" class="field-error">{{ errors.confirmPassword }}</span></div>
              <button class="btn btn-outline btn-block" :disabled="changing">{{ changing ? $t('در حال تغییر...') : $t('تغییر رمز عبور') }}</button>
            </form>
            <div class="security-warning"><ShieldAlert :size="15"/><span>{{ $t('پس از تغییر رمز، برای اطمینان از همه نشست‌ها خارج می‌شوید و باید دوباره وارد شوید.') }}</span></div>
          </section>
        </div>
      </div>
      <section class="content-panel notification-preferences">
        <div class="panel-heading"><div><span class="eyebrow">NOTIFICATION PREFERENCES</span><h2>{{ $t('تنظیمات دریافت اعلان') }}</h2><p>{{ $t('اعلان‌های داخلی سایت همیشه فعال هستند؛ ایمیل و پیامک اختیاری‌اند.') }}</p></div><Bell :size="20"/></div>
        <div class="notification-pref-row"><div><b>{{ $t('اعلان ایمیلی') }}</b><small>{{ $t('رویدادهای مهم به ایمیل تاییدشده ارسال شوند.') }}</small></div><input v-model="notificationPrefs.email" type="checkbox" @change="saveNotificationPrefs"/></div>
        <div class="notification-pref-row"><div><b>{{ $t('اعلان پیامکی') }}</b><small>{{ $t('در صورت فعال بودن شماره و سرویس پیامک، اعلان‌ها ارسال می‌شوند.') }}</small></div><input v-model="notificationPrefs.sms" type="checkbox" @change="saveNotificationPrefs"/></div>
        <div class="notification-pref-row fixed"><div><b>{{ $t('اعلان داخل سایت') }}</b><small>{{ $t('برای امنیت و اطلاع‌رسانی، این کانال همیشه فعال است.') }}</small></div><span class="status-pill status-active"><i/>{{ $t('همیشه فعال') }}</span></div>
      </section>

      <!-- Profile preferences: what the public profile shows (PATCH /v1/profile/me) -->
      <ProfilePreferences :preferences="profile.preferences" @saved="onPreferencesSaved"/>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { Award, BadgeCheck, Bell, Bug, CalendarDays, Check, Clock, Coins, Crown, Flame, Gamepad2, Gem, Gift, Heart, Image as ImageIcon, KeyRound, Laptop, Loader2, LockKeyhole, Mail, Medal, MessageCircle, Monitor, MonitorSmartphone, Moon, Newspaper, Phone, Rocket, Save, Send, ShieldAlert, ShieldCheck, ShieldOff, ShoppingBag, Smartphone, Sparkles, Star, Target, Trash2, Trophy, Upload, UserRound, Users, X, Zap } from 'lucide-vue-next'
import { api, formatDate, formatDateOnly, notify, endpoints } from '../api/client'
import { t } from '../i18n'
import { useAuthStore } from '../stores/auth'
import SectionHeading from '../components/SectionHeading.vue'
import LoadingState from '../components/LoadingState.vue'
import AppFileInput from '../components/ui/AppFileInput.vue'
import AppSelect from '../components/ui/AppSelect.vue'
import AppSwitch from '../components/ui/AppSwitch.vue'
import AppRadio from '../components/ui/AppRadio.vue'
import ArenaCharacter from '../components/gamification/ArenaCharacter.vue'
import ProfileFrame from '../components/gamification/ProfileFrame.vue'
import GamificationBadges from '../components/gamification/GamificationBadges.vue'
import BadSportBadge from '../components/gamification/BadSportBadge.vue'
import ProfilePreferences from '../components/gamification/ProfilePreferences.vue'
import { useAction } from '../composables/useAction'

const auth = useAuthStore()
const router = useRouter()

const loading = ref(true)
const saving = ref(false)
const uploadingAvatar = ref(false)
const changing = ref(false)

const user = ref<any>(null)
const username = ref('')
const currentPassword = ref('')
const newPassword = ref('')
const confirmPassword = ref('')
const avatarFile = ref<File | null>(null)

const emailInput = ref('')
const emailCode = ref('')
const emailStep = ref<1 | 2>(1)
const emailBusy = ref(false)
const emailCooldown = ref(0)
let cooldownTimer: number | null = null

const twoFactorNewChannel = ref<'phone' | 'email'>('phone')
const twoFactorPassword = ref('')
const twoFactorBusy = ref(false)

// ------------------------------------------------------------------
// Manual (non-native) inline validation. Rules run on submit and blur;
// errors render as small red text under the matching field.
const errors = reactive<Record<string, string>>({})
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const OTP_PATTERN = /^\d{5}$/

function clearError(field: string) { delete errors[field] }

function validateUsername(): boolean {
  if (!username.value.trim()) { errors.username = t('نام کاربری الزامی است.'); return false }
  if (username.value.trim().length < 3) { errors.username = t('نام کاربری باید حداقل ۳ کاراکتر باشد.'); return false }
  clearError('username'); return true
}

function validateEmail(): boolean {
  if (!emailInput.value.trim()) { errors.emailInput = t('ایمیل الزامی است.'); return false }
  if (!EMAIL_PATTERN.test(emailInput.value.trim())) { errors.emailInput = t('فرمت ایمیل صحیح نیست.'); return false }
  clearError('emailInput'); return true
}

function validateEmailCode(): boolean {
  if (!OTP_PATTERN.test(emailCode.value.trim())) { errors.emailCode = t('کد تأیید باید ۵ رقم باشد.'); return false }
  clearError('emailCode'); return true
}

function validateTwoFactorPassword(): boolean {
  if (!twoFactorPassword.value) { errors.twoFactorPassword = t('رمز عبور فعلی را وارد کنید.'); return false }
  clearError('twoFactorPassword'); return true
}

function validateCurrentPassword(): boolean {
  if (!currentPassword.value) { errors.currentPassword = t('رمز عبور فعلی را وارد کنید.'); return false }
  clearError('currentPassword'); return true
}

function validateNewPassword(): boolean {
  if (!newPassword.value) { errors.newPassword = t('رمز عبور جدید الزامی است.'); return false }
  if (newPassword.value.length < 8) { errors.newPassword = t('رمز عبور باید حداقل ۸ کاراکتر باشد.'); return false }
  clearError('newPassword'); return true
}

function validateConfirmPassword(): boolean {
  if (!confirmPassword.value) { errors.confirmPassword = t('تکرار رمز عبور الزامی است.'); return false }
  if (confirmPassword.value !== newPassword.value) { errors.confirmPassword = t('رمز عبور جدید و تکرار آن یکسان نیست.'); return false }
  clearError('confirmPassword'); return true
}

const notificationPrefs = reactive({ email: true, sms: false })
const profile = ref<any>({ displayName: '', bio: '', location: '', websiteUrl: '', visibility: 'public', avatarUrl: null, createdAt: null, email: null, phone: null, emailVerified: false, phoneVerified: false, twoFactorEnabled: false, twoFactorChannel: 'phone' })
const gamificationVisible = ref(true)
const bannerFile = ref<File | null>(null)
const customBannerUnlocked = computed(() => Boolean(profile.value?.banner_catalog?.custom_unlocked))
const customRequiredLevel = computed(() => profile.value?.banner_catalog?.custom_required_level ?? 10)
const bannerCatalog = ref<any[]>([])
const sessions = ref<any[]>([])
const sessionsLoading = ref(false)
const revokingSession = ref('')
const gamification = ref<any>({ badges: [] })
const equippedBadges = ref<string[]>([])
const savingBadges = ref(false)
/* ---- Arena customization (companion character + avatar frame) ---- */
const earnedBadges = computed(() => (Array.isArray(gamification.value?.badges) ? gamification.value.badges : []).filter((badge: any) => badge?.earned && badge?.key))
const companionCatalog = computed(() => (Array.isArray(gamification.value?.characters) ? gamification.value.characters : []).filter((item: any) => item?.key))
const frameCatalog = computed(() => (Array.isArray(gamification.value?.frames) ? gamification.value.frames : []).filter((item: any) => item?.key))
const currentCharacterKey = computed(() => String(gamification.value?.customization?.character_key || ''))
const currentFrameKey = computed(() => String(gamification.value?.customization?.frame_key || ''))
const COMPANION_NAMES: Record<string, string> = { drone: t('پهپاد ناظر'), wisp: t('ویسپ روشن'), mech: t('مک جنگی'), dragonling: t('اژدهای کوچک') }
const FRAME_NAMES: Record<string, string> = { 'lime-pulse': t('تپش لایم'), 'cyber-ring': t('حلقه سایبری'), 'star-crown': t('تاج ستاره'), 'legend-aura': t('هاله اسطوره') }
function companionName(key: string) { return COMPANION_NAMES[key] || key }
function frameName(key: string) { return FRAME_NAMES[key] || key }
function applyCustomization(field: 'character_key' | 'frame_key', value: string) {
  if (!gamification.value.customization) gamification.value.customization = {}
  gamification.value.customization[field] = value
}
const characterAction = useAction(async (key: string) => {
  try {
    await api.post(endpoints.arenaCustomize, { character_key: key })
    applyCustomization('character_key', key)
    notify(key ? t('آدمک همراه ذخیره شد.') : t('آدمک همراه برداشته شد.'))
  } catch (e: any) { notify(e.message, 'error') }
})
const frameAction = useAction(async (key: string) => {
  try {
    await api.post(endpoints.arenaCustomize, { frame_key: key })
    applyCustomization('frame_key', key)
    notify(key ? t('قاب پروفایل ذخیره شد.') : t('قاب پروفایل برداشته شد.'))
  } catch (e: any) { notify(e.message, 'error') }
})
function selectCharacter(key: string) { if (currentCharacterKey.value !== key && !characterAction.loading.value) characterAction.run(key).catch(() => {}) }
function selectFrame(key: string) { if (currentFrameKey.value !== key && !frameAction.loading.value) frameAction.run(key).catch(() => {}) }
const BADGE_PALETTE = ['#c8f169', '#8ed6e7', '#e7bd7a', '#af8bfa', '#ed8bc9', '#7ed4b0']
function badgeColor(badge: any) {
  const index = Array.from(String(badge?.key || '')).reduce((sum, char) => sum + char.charCodeAt(0), 0) % BADGE_PALETTE.length
  return BADGE_PALETTE[index] || '#c8f169'
}
const badgeIconMap: Record<string, any> = { 'shopping-bag': ShoppingBag, 'message-circle': MessageCircle, users: Users, newspaper: Newspaper, star: Star, crown: Crown, rocket: Rocket, flame: Flame, zap: Zap, moon: Moon, shield: ShieldCheck, gem: Gem, trophy: Trophy, medal: Medal, target: Target, heart: Heart, bug: Bug, gamepad: Gamepad2, clock: Clock, coins: Coins, gift: Gift, sparkles: Sparkles, calendar: CalendarDays, verified: BadgeCheck }
function badgeIcon(name: string) { return badgeIconMap[String(name || '').toLowerCase()] || Award }

/* ---- Equipped badges showcase (icon-only chips in the profile header) ---- */
const equippedShowcase = computed(() => earnedBadges.value
  .filter((badge: any) => equippedBadges.value.includes(String(badge.key || '')))
  .map((badge: any) => ({
    id: String(badge.key || ''),
    name: String(badge.title || badge.key || ''),
    icon: String(badge.icon || ''),
    color: badgeColor(badge)
  }))
  .filter((chip: { id: string }) => chip.id))

/* ---- Owner moderation summary (same payload as the Arena hub, via arenaMe) ---- */
const arenaBadSport = computed(() => Boolean(gamification.value?.bad_sport))
const arenaBadSportUntil = computed(() => (typeof gamification.value?.bad_sport_until === 'string' ? gamification.value.bad_sport_until : null))
const arenaBadSportReason = computed(() => String(gamification.value?.bad_sport_reason || ''))
const arenaWarnings = computed<any[]>(() => (Array.isArray(gamification.value?.warnings) ? gamification.value.warnings : []))
const arenaStrikes = computed(() => Number(gamification.value?.strikes || 0))
const moderationFlagged = computed(() => arenaBadSport.value || arenaWarnings.value.length > 0 || arenaStrikes.value > 0)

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

function onPreferencesSaved(preferences: Record<string, boolean>) {
  profile.value.preferences = { ...(profile.value.preferences || {}), ...preferences }
}

const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹'
function fa(value: number | string): string {
  return String(value ?? 0).replace(/\d/g, (digit) => FA_DIGITS[Number(digit)] ?? digit)
}

/** Friendly banner errors - never leak raw server messages to the user. */
function bannerErrorText(error: any): string {
  const code = String(error?.code || error?.message || '')
  if (code.includes('banner_locked')) return t('این بنر هنوز برای لول تو باز نشده است.')
  if (code.includes('banner_custom_locked')) return t('بنر دلخواه با لول فعلی تو قابل استفاده نیست.')
  if (code.includes('banner_key_invalid')) return t('این بنر معتبر نیست؛ یکی دیگر را انتخاب کن.')
  return t('ذخیره بنر ناموفق بود؛ بعداً دوباره تلاش کن.')
}
function toggleEquippedBadge(key: string) {
  if (equippedBadges.value.includes(key)) equippedBadges.value = equippedBadges.value.filter(value => value !== key)
  else if (equippedBadges.value.length < 2) equippedBadges.value.push(key)
  else notify(t('حداکثر دو نشان را می‌توانید انتخاب کنید.'), 'error')
}
async function saveEquippedBadges() {
  savingBadges.value = true
  try { const result = await api.post<any>(endpoints.arenaEquip, { badges: equippedBadges.value }); equippedBadges.value = Array.isArray(result?.equipped) ? [...result.equipped] : (Array.isArray(result?.equipped_badges) ? [...result.equipped_badges] : equippedBadges.value); notify(t('نشان‌های نمایشی ذخیره شدند.')) }
  catch (error: any) { notify(error.message, 'error') }
  finally { savingBadges.value = false }
}

const visibilityOptions = [
  { value: 'public', label: t('عمومی؛ قابل مشاهده برای همه') },
  { value: 'private', label: t('خصوصی؛ فقط خودم') }
]

const avatarInitial = computed(() => String(profile.value.displayName || profile.value.username || 'R').trim().slice(0, 1).toUpperCase())
const currentEmail = computed(() => user.value?.email || profile.value.email || '')
const emailVerified = computed(() => Boolean(user.value?.email_verified || user.value?.emailVerified || profile.value.emailVerified))
const phoneVerified = computed(() => Boolean(user.value?.phone_verified || user.value?.phoneVerified || profile.value.phoneVerified))
const twoFactorEnabled = computed(() => Boolean(user.value?.two_factor_enabled || user.value?.twoFactorEnabled || profile.value.twoFactorEnabled))
const twoFactorChannel = computed(() => String(user.value?.two_factor_channel || user.value?.twoFactorChannel || profile.value.twoFactorChannel || 'phone'))

function startCooldown(seconds: number) {
  emailCooldown.value = Math.max(0, Number(seconds) || 0)
  if (cooldownTimer) window.clearInterval(cooldownTimer)
  cooldownTimer = window.setInterval(() => {
    if (emailCooldown.value > 0) emailCooldown.value -= 1
    else if (cooldownTimer) { window.clearInterval(cooldownTimer); cooldownTimer = null }
  }, 1000)
}

async function load() {
  loading.value = true
  try {
    const [p, u] = await Promise.all([api.get<any>('/v1/profile/me'), api.get<any>('/v1/auth/me')])
    profile.value = { ...profile.value, ...p }
    user.value = u
    try { const g = await api.get<any>(endpoints.arenaMe); gamification.value = g || { badges: [] }; equippedBadges.value = Array.isArray(g?.equipped_badges) ? [...g.equipped_badges] : [] } catch {}
    try { const pref = await api.get<any>('/v1/notifications/preferences'); notificationPrefs.email = Boolean(pref?.email_enabled); notificationPrefs.sms = Boolean(pref?.sms_enabled) } catch {}
    gamificationVisible.value = p?.gamificationVisible !== false
    bannerCatalog.value = p?.banner_catalog?.items || []
    loadSessions()
    username.value = u?.username || p?.username || ''
    if (!emailVerified.value && currentEmail.value) emailInput.value = currentEmail.value
    if (emailVerified.value) twoFactorNewChannel.value = 'email'
    else if (phoneVerified.value) twoFactorNewChannel.value = 'phone'
  } catch (e: any) {
    notify(e.message, 'error')
  } finally {
    loading.value = false
  }
}

const currentSessionId = () => localStorage.getItem('rayler.web.session')

watch(bannerFile, async (file) => {
  if (!file) return
  await uploadBanner(file)
  bannerFile.value = null
})

async function loadSessions() {
  sessionsLoading.value = true
  try {
    const data = await api.get<any>(endpoints.authSessions(currentSessionId()))
    sessions.value = data?.items || []
  } catch { sessions.value = [] }
  finally { sessionsLoading.value = false }
}

async function revokeSession(session: any) {
  if (revokingSession.value) return
  revokingSession.value = String(session.id)
  try {
    await api.post(endpoints.authSessionRevoke(String(session.id)), { refresh_token: localStorage.getItem('rayler.web.refresh') || undefined })
    notify(t('نشست با موفقیت پایان یافت.'))
    if (session.current) { await auth.logout(); await router.replace('/login'); return }
    await loadSessions()
  } catch (e: any) { notify(e.message, 'error') }
  finally { revokingSession.value = '' }
}

function deviceIcon(session: any) {
  const platform = String(session.platform || '').toLowerCase()
  if (platform.includes('windows')) return Monitor
  if (platform.includes('android') || platform.includes('ios')) return Smartphone
  return Laptop
}

async function selectBanner(key: string) {
  try {
    const result = await api.post<any>(endpoints.profileBannerSelect, { bannerKey: key })
    profile.value.bannerKey = result?.bannerKey || key
    notify(t('بنر با موفقیت ذخیره شد.'))
  } catch (e: any) { notify(bannerErrorText(e), 'error') }
}

async function uploadBanner(file?: File | null) {
  if (!file) return
  try {
    const form = new FormData()
    form.append('file', file)
    const result = await api.upload<any>(endpoints.profileBannerUpload, form)
    profile.value.bannerKey = 'custom'
    profile.value.bannerUrl = result?.bannerUrl || null
    notify(t('بنر با موفقیت آپلود شد.'))
  } catch (e: any) { notify(bannerErrorText(e), 'error') }
}

async function saveNotificationPrefs() {
  try { const result = await api.patch<any>('/v1/notifications/preferences', { email_enabled: notificationPrefs.email, sms_enabled: notificationPrefs.sms }); notificationPrefs.email = Boolean(result?.email_enabled); notificationPrefs.sms = Boolean(result?.sms_enabled); notify(t('تنظیمات اعلان ذخیره شد.')) }
  catch (e:any) { notify(e.message, 'error') }
}

async function saveProfile() {
  if (!validateUsername()) return
  saving.value = true
  try {
    await auth.updateUsername(username.value)
    const p = await api.patch<any>('/v1/profile/me', {
      displayName: profile.value.displayName,
      bio: profile.value.bio,
      location: profile.value.location,
      // The website field is intentionally gone: profiles must not become
      // free advertising space. Clear any legacy value server-side too.
      websiteUrl: null,
      visibility: profile.value.visibility,
      gamificationVisible: gamificationVisible.value
    })
    profile.value = { ...profile.value, ...p }
    await auth.refreshUser()
    notify(t('پروفایل ذخیره شد.'))
  } catch (e: any) {
    notify(e.message, 'error')
  } finally {
    saving.value = false
  }
}

watch(avatarFile, async (file) => {
  if (!file) return
  if (file.size > 8 * 1024 * 1024) {
    notify(t('حجم تصویر نباید بیشتر از ۸ مگابایت باشد.'), 'error')
    avatarFile.value = null
    return
  }
  uploadingAvatar.value = true
  try {
    const fd = new FormData()
    fd.append('file', file)
    const result = await api.upload<any>('/v1/profile/avatar', fd)
    profile.value.avatarUrl = result?.avatarUrl ?? result?.avatar_url ?? profile.value.avatarUrl
    notify(t('تصویر پروفایل به‌روزرسانی شد.'))
  } catch (err: any) {
    notify(err.message, 'error')
  } finally {
    uploadingAvatar.value = false
    avatarFile.value = null
  }
})

async function removeAvatar() {
  if (!profile.value.avatarUrl) return
  try {
    await api.delete('/v1/profile/avatar')
    profile.value.avatarUrl = null
    notify(t('تصویر پروفایل حذف شد.'))
  } catch (e: any) {
    notify(e.message, 'error')
  }
}

async function requestEmailCode() {
  if (!validateEmail()) return
  emailBusy.value = true
  try {
    const res = await api.post<any>(endpoints.emailChangeRequest, { email: emailInput.value })
    const debugOtp = res?.debugOtp ?? res?.debug_otp
    if (debugOtp) emailCode.value = String(debugOtp)
    emailStep.value = 2
    startCooldown(res?.cooldownSeconds ?? res?.cooldown_seconds ?? 60)
    notify(t('کد تأیید به ایمیل ارسال شد.'))
  } catch (e: any) {
    notify(e.message, 'error')
  } finally {
    emailBusy.value = false
  }
}

async function confirmEmail() {
  if (!validateEmailCode()) return
  emailBusy.value = true
  try {
    await api.post(endpoints.emailChangeConfirm, { code: emailCode.value })
    await auth.refreshUser()
    emailStep.value = 1
    emailCode.value = ''
    emailCooldown.value = 0
    notify(t('ایمیل با موفقیت تأیید شد.'))
  } catch (e: any) {
    notify(e.message, 'error')
  } finally {
    emailBusy.value = false
  }
}

async function enableTwoFactor() {
  if (!validateTwoFactorPassword()) return
  twoFactorBusy.value = true
  try {
    await api.post(endpoints.twofaEnable, { channel: twoFactorNewChannel.value, password: twoFactorPassword.value })
    twoFactorPassword.value = ''
    await auth.refreshUser()
    notify(t('ورود دو مرحله‌ای فعال شد.'))
  } catch (e: any) {
    notify(e.message, 'error')
  } finally {
    twoFactorBusy.value = false
  }
}

async function disableTwoFactor() {
  if (!validateTwoFactorPassword()) return
  twoFactorBusy.value = true
  try {
    await api.post(endpoints.twofaDisable, { password: twoFactorPassword.value })
    twoFactorPassword.value = ''
    await auth.refreshUser()
    notify(t('ورود دو مرحله‌ای غیرفعال شد.'))
  } catch (e: any) {
    notify(e.message, 'error')
  } finally {
    twoFactorBusy.value = false
  }
}

async function changePassword() {
  const currentOk = validateCurrentPassword()
  const newOk = validateNewPassword()
  const confirmOk = validateConfirmPassword()
  if (!currentOk || !newOk || !confirmOk) return
  changing.value = true
  try {
    await api.post('/v1/auth/password/change', { currentPassword: currentPassword.value, newPassword: newPassword.value })
    notify(t('رمز عبور تغییر کرد. لطفاً دوباره وارد شوید.'))
    await auth.logout()
    router.replace('/login')
  } catch (e: any) {
    notify(e.message, 'error')
  } finally {
    changing.value = false
  }
}

onMounted(load)
onBeforeUnmount(() => { if (cooldownTimer) window.clearInterval(cooldownTimer) })
</script>

<style scoped>
.profile-banner-panel{padding:20px}
.banner-catalog{display:grid;grid-template-columns:repeat(auto-fill,minmax(168px,1fr));gap:10px}
.banner-card{position:relative;display:grid;gap:8px;padding:0;border:1px solid rgba(190,205,225,.14);border-radius:14px;overflow:hidden;cursor:pointer;background:transparent;transition:border-color .16s,transform .16s;font-family:inherit}
.banner-card:hover:not(.locked){transform:translateY(-2px);border-color:rgba(200,241,105,.4)}
.banner-card.selected{border-color:rgba(200,241,105,.65);box-shadow:0 0 0 2px rgba(200,241,105,.15)}
.banner-card.locked{opacity:.5;cursor:not-allowed}
.banner-art{display:block;height:58px}
.banner-card .banner-art.custom{display:grid;place-items:center;background:rgba(255,255,255,.03);color:#8b98a9}
.banner-aurora .banner-art{background:radial-gradient(ellipse at 20% 20%,rgba(169,217,74,.30),transparent 55%),radial-gradient(ellipse at 80% 70%,rgba(88,184,223,.22),transparent 55%),linear-gradient(140deg,#101826,#0a0f18)}
.banner-ember .banner-art{background:radial-gradient(ellipse at 25% 30%,rgba(231,148,90,.32),transparent 55%),linear-gradient(140deg,#1a1410,#0d0a08)}
.banner-ocean .banner-art{background:radial-gradient(ellipse at 30% 25%,rgba(88,184,223,.30),transparent 55%),linear-gradient(140deg,#0c1620,#081018)}
.banner-violet .banner-art{background:radial-gradient(ellipse at 25% 25%,rgba(175,139,250,.30),transparent 55%),linear-gradient(140deg,#151021,#0b0814)}
.banner-circuit .banner-art{background:repeating-linear-gradient(90deg,rgba(200,241,105,.05) 0 2px,transparent 2px 20px),linear-gradient(140deg,#0f1620,#090f16)}
.banner-nebula .banner-art{background:radial-gradient(ellipse at 70% 25%,rgba(237,139,201,.25),transparent 55%),linear-gradient(140deg,#120f1e,#0a0912)}
.banner-prism .banner-art{background:conic-gradient(from 210deg at 60% 40%,rgba(200,241,105,.16),rgba(88,184,223,.16),rgba(175,139,250,.16),rgba(237,139,201,.16),rgba(200,241,105,.16))}
.banner-midnight .banner-art{background:radial-gradient(ellipse at 80% 20%,rgba(120,140,180,.22),transparent 50%),linear-gradient(160deg,#0b0e17,#070910)}
.banner-phoenix .banner-art{background:radial-gradient(ellipse at 30% 75%,rgba(240,120,70,.30),transparent 55%),linear-gradient(140deg,#191008,#0d0906)}
.banner-royal .banner-art{background:radial-gradient(ellipse at 50% 0%,rgba(215,168,76,.28),transparent 55%),linear-gradient(160deg,#171207,#0e0b05)}
.banner-label{display:flex;align-items:center;justify-content:space-between;gap:7px;padding:9px 11px;text-align:start}
.banner-label b{color:#dbe5f0;font-size:10.5px;text-transform:capitalize;direction:ltr}
.banner-label small{color:#8b98a9;font-size:8.5px}
.banner-check{position:absolute;top:9px;inset-inline-end:9px;color:#c8f169;background:rgba(9,12,18,.8);border-radius:7px;padding:3px}
.banner-lock{position:absolute;top:9px;inset-inline-end:9px;color:#8b98a9;background:rgba(9,12,18,.8);border-radius:7px;padding:3px}
.banner-upload-row{display:flex;align-items:center;gap:12px;margin-top:13px;flex-wrap:wrap}
.profile-sessions-panel{padding:20px}
.sessions-list{display:grid;gap:9px}
.session-row{display:flex;align-items:center;gap:13px;padding:12px 14px;border:1px solid rgba(190,205,225,.12);border-radius:12px;background:rgba(255,255,255,.02)}
.session-row.current{border-color:rgba(200,241,105,.35)}
.session-device{display:grid;place-items:center;width:40px;height:40px;border:1px solid rgba(190,205,225,.14);border-radius:12px;color:#c8f169;flex:none}
.session-copy{display:grid;gap:4px;flex:1;min-width:0}
.session-copy b{color:#e8eef7;font-size:11.5px;display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.session-copy small{color:#8b98a9;font-size:9px;direction:ltr;text-align:end}
[dir=rtl] .session-copy small{text-align:start}
.session-revoke{border-color:rgba(237,146,157,.4);color:#ed929d}
.session-revoke:hover{background:rgba(237,146,157,.1)}
.profile-toggle-row{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:13px 15px;border:1px solid rgba(190,205,225,.12);border-radius:12px;background:rgba(255,255,255,.02);flex-wrap:wrap}
.profile-toggle-row .toggle-copy{display:grid;gap:5px}
.profile-toggle-row b{color:#dbe5f0;font-size:11.5px}
.profile-toggle-row small{color:#8b98a9;font-size:9.5px;line-height:1.9}
/* icon-only badge showcase in the profile header */
.profile-hero-badges{margin-top:2px}
/* owner moderation summary */
.profile-mod-panel{padding:20px;border-color:rgba(231,189,122,.28);background:linear-gradient(150deg,rgba(231,189,122,.05),rgba(255,255,255,.012))}
.profile-mod-restrict{display:flex;align-items:flex-start;gap:14px;padding:13px 15px;border:1px solid rgba(231,189,122,.4);border-radius:13px;background:rgba(231,189,122,.07)}
.profile-mod-restrict p{margin:0;color:#c2ad89;font-size:10.5px;line-height:2}
.profile-mod-list{list-style:none;margin:12px 0 0;padding:0;display:grid;gap:8px}
.profile-mod-row{display:flex;align-items:center;gap:12px;padding:11px 13px;border:1px solid rgba(177,199,220,.12);border-radius:12px;background:rgba(255,255,255,.02)}
.profile-mod-icon{display:grid;place-items:center;width:32px;height:32px;flex:none;border-radius:10px;color:#e7bd7a;background:rgba(231,189,122,.1);border:1px solid rgba(231,189,122,.28)}
.profile-mod-copy{display:grid;gap:3px;flex:1;min-width:0}
.profile-mod-copy b{color:#dbe5f0;font-size:11px;overflow-wrap:anywhere}
.profile-mod-copy small{color:#8b98a9;font-size:9px}
.profile-mod-chip{display:inline-flex;align-items:center;padding:4px 10px;border-radius:99px;font-size:8.5px;font-weight:900;border:1px solid;white-space:nowrap}
.profile-mod-chip.act-warning{color:#e7bd7a;border-color:rgba(231,189,122,.4);background:rgba(231,189,122,.08)}
.profile-mod-chip.act-week,.profile-mod-chip.act-month{color:#ed929d;border-color:rgba(237,146,157,.4);background:rgba(237,146,157,.08)}
.profile-mod-chip.act-permanent{color:#ed929d;border-color:rgba(237,146,157,.55);background:rgba(237,146,157,.12)}
.profile-mod-chip.act-removed{color:#af8bfa;border-color:rgba(175,139,250,.4);background:rgba(175,139,250,.08)}
.profile-mod-strikes{margin:12px 0 0;color:#e7bd7a;font-size:10.5px;font-weight:800}
/* Manual inline validation: red border + small error text under the field */
.form-control.invalid { border-color: rgba(237, 146, 157, .65) }
.form-control.invalid:focus { box-shadow: 0 0 0 3px rgba(237, 146, 157, .12) }
.field-error { margin-top: 5px; color: #ed929d; font-size: 9.5px; font-weight: 700 }
.chip-green .chip-dot{background:#7ed4b0;box-shadow:0 0 8px rgba(126,212,176,.6)}
.chip-red .chip-dot{background:#ed929d;box-shadow:0 0 8px rgba(237,146,157,.6)}
.profile-hero-actions{display:flex;flex-direction:column;align-items:flex-end;gap:9px}
.email-verify-flow{padding-top:4px}
.email-code-input{max-width:180px;letter-spacing:6px;text-align:center;font-family:ui-monospace,monospace}
.email-flow-actions{display:flex;align-items:center;gap:9px;flex-wrap:wrap}
.security-row{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.form-stack{display:flex;flex-direction:column;gap:13px}
.form-actions{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
.notification-preferences{padding:20px}.notification-preferences>svg{color:#c8f169}.notification-pref-row{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:13px 0;border-top:1px solid var(--line)}.notification-pref-row>div{display:grid;gap:4px}.notification-pref-row b{font-size:11px}.notification-pref-row small{font-size:9px;color:var(--muted)}.notification-pref-row input{width:17px;height:17px;accent-color:#c8f169}.notification-pref-row.fixed{opacity:.85}
@media (max-width:860px){.profile-hero-actions{align-items:flex-start}}
.profile-badges-panel{border-color:rgba(200,241,105,.17);background:linear-gradient(145deg,rgba(200,241,105,.035),rgba(255,255,255,.012))}.showcase-counter{padding:6px 10px;border-radius:9px;border:1px solid rgba(200,241,105,.25);background:rgba(200,241,105,.08);color:#c8f169;font:800 11px 'JetBrains Mono',monospace}.profile-earned-badges{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:9px;margin:15px 0}.profile-earned-badge{display:flex;align-items:center;gap:10px;min-width:0;padding:11px;border:1px solid var(--border);border-radius:12px;background:rgba(255,255,255,.018);text-align:right;color:var(--text);cursor:pointer;transition:.18s}.profile-earned-badge:hover{border-color:rgba(200,241,105,.3);transform:translateY(-1px)}.profile-earned-badge.selected{border-color:rgba(200,241,105,.52);background:rgba(200,241,105,.07);box-shadow:0 0 0 2px rgba(200,241,105,.06)}.profile-earned-icon{display:grid;place-items:center;flex:0 0 40px;width:40px;height:40px;border:1px solid color-mix(in srgb,var(--badge-color) 44%,transparent);border-radius:12px;background:color-mix(in srgb,var(--badge-color) 13%,transparent);color:var(--badge-color)}.profile-earned-copy{display:grid;gap:4px;min-width:0;flex:1}.profile-earned-copy b{font-size:10px}.profile-earned-copy small{color:var(--muted);font-size:9px}.profile-earned-check{color:#c8f169}.profile-badges-panel .form-actions{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}.spin{animation:spin 1s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}
/* ---- Profile customization: companion character + avatar frame ---- */
.profile-customization-panel{padding:20px}
.customize-block{display:grid;gap:11px}
.customize-block+.customize-block{margin-top:19px;padding-top:17px;border-top:1px solid var(--line)}
.customize-block-head{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}
.customize-block-head b{color:#dbe5f0;font-size:12px}
.customize-block-head small{color:#8b98a9;font-size:9.5px}
.customize-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(158px,1fr));gap:9px}
.customize-tile{position:relative;display:grid;gap:8px;justify-items:center;padding:13px 10px 11px;border:1px solid rgba(190,205,225,.14);border-radius:14px;background:rgba(255,255,255,.02);cursor:pointer;transition:border-color .16s,background .16s,transform .16s;font-family:inherit;text-align:center}
.customize-tile:hover:not(:disabled):not(.locked){border-color:rgba(200,241,105,.4);transform:translateY(-2px)}
.customize-tile.selected{border-color:rgba(200,241,105,.65);background:rgba(200,241,105,.07);box-shadow:0 0 0 2px rgba(200,241,105,.12)}
.customize-tile.locked,.customize-tile:disabled{cursor:not-allowed}
.customize-tile.locked{opacity:.5}
.customize-stage{display:grid;place-items:center;width:100%;height:86px}
.customize-stage.customize-none{border:1px dashed rgba(190,205,225,.2);border-radius:12px;background:rgba(255,255,255,.02);color:#8b98a9}
.frame-stage .frame-avatar{position:relative;display:grid;place-items:center;width:56px;height:56px;border-radius:50%;overflow:visible}
.frame-avatar img,.frame-avatar b{width:50px;height:50px;border-radius:50%;object-fit:cover;display:grid;place-items:center;border:1px solid rgba(190,205,225,.2);background:rgba(255,255,255,.05);color:#c8f169;font-size:15px;font-weight:900;overflow:hidden}
.customize-copy{display:grid;gap:3px;min-width:0;justify-items:center}
.customize-copy b{color:#dbe5f0;font-size:10.5px}
.customize-copy small{color:#8b98a9;font-size:8.5px}
.customize-lock{position:absolute;top:9px;inset-inline-end:9px;color:#8b98a9;background:rgba(9,12,18,.8);border-radius:7px;padding:3px}
.customize-check{position:absolute;top:9px;inset-inline-end:9px;color:#c8f169;background:rgba(9,12,18,.8);border-radius:7px;padding:3px}
@media(max-width:560px){.customize-grid{grid-template-columns:repeat(auto-fill,minmax(126px,1fr))}.customize-stage{height:76px}}
</style>
