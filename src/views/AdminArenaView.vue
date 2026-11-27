<template>
  <div class="view-stack admin-arena-view">
    <SectionHeading
      :eyebrow="$t('RAYLER ARENA')"
      :title="$t('کنسول آرنا')"
      :description="$t('موتور رنک و XP، نشان‌ها، جوایز نقطه عطف، تسک‌ها، Bad Sport و دعوت دوستان — همه از این کنسول مدیریت می‌شوند.')"/>

    <nav class="segmented arena-tabs" :aria-label="$t('بخش‌های کنسول آرنا')">
      <button v-for="item in TABS" :key="item.id" type="button" :class="{ active: tab === item.id }" @click="setTab(item.id)">
        <component :is="item.icon" :size="13"/> {{ item.label }}
      </button>
    </nav>

    <!-- ═══════════════════ TAB 1 · OVERVIEW ═══════════════════ -->
    <template v-if="tab === 'overview'">
      <div v-if="overviewLoading" class="arena-stats">
        <div v-for="i in 5" :key="i" class="rl-skeleton stat-skel"/>
      </div>
      <template v-else-if="overview">
        <div class="arena-stats">
          <StatCard :label="$t('کاربران دارای پیشرفت')" :value="fa(countOf(overview.users_with_progress))" :icon="Users"/>
          <StatCard :label="$t('مجموع XP اعطاشده')" :value="fa(countOf(overview.total_xp))" :icon="Zap" tone="violet"/>
          <StatCard :label="$t('نشان‌های تعریف‌شده')" :value="fa(countOf(overview.badges))" :icon="Medal" tone="amber"/>
          <StatCard :label="$t('تسک‌های تعریف‌شده')" :value="fa(countOf(overview.tasks))" :icon="ListChecks" tone="green"/>
          <StatCard :label="$t('قوانین جایزه')" :value="fa(countOf(overview.rewards))" :icon="Gift" tone="blue"/>
        </div>

        <section class="content-panel">
          <div class="panel-heading">
            <div>
              <span class="eyebrow">RANK DISTRIBUTION</span>
              <h2>{{ $t('پراکندگی رنک کاربران') }}</h2>
              <p>{{ $t('تعداد کاربران در هر رنک بر اساس امتیاز رنک (RP).') }}</p>
            </div>
            <button class="btn btn-outline btn-xs" :disabled="overviewLoading" @click="loadOverview"><RefreshCw :size="13"/> {{ $t('بروزرسانی') }}</button>
          </div>
          <div v-if="rankDistribution.length" class="dist-list">
            <div v-for="row in rankDistribution" :key="row.key || row.index || row.name_fa" class="dist-row">
              <RankCrest class="dist-crest" :index="Number(row.index) || 1" :rank="String(row.name_fa || RANK_FA_ALL[Number(row.index)] || '')"/>
              <div class="dist-track">
                <i :style="{ width: distPercent(row.users) + '%', background: row.color || '#9aa7b8', boxShadow: '0 0 10px ' + (row.color || '#9aa7b8') + '55' }"/>
              </div>
              <span class="dist-count">{{ fa(countOf(row.users)) }} <small>{{ $t('کاربر') }}</small></span>
            </div>
          </div>
          <EmptyState v-else :icon="Trophy" :title="$t('رنکی ثبت نشده')" :description="$t('هنوز کاربری به رنک نرسیده یا داده‌ای موجود نیست.')"/>
        </section>
      </template>
      <EmptyState v-else :icon="Gauge" :title="$t('داده‌ای دریافت نشد')" :description="$t('با دکمه زیر دوباره تلاش کنید.')">
        <button class="btn btn-outline btn-sm" @click="loadOverview"><RefreshCw :size="14"/> {{ $t('تلاش دوباره') }}</button>
      </EmptyState>
    </template>

    <!-- ═══════════════════ TAB 2 · BADGES ═══════════════════ -->
    <template v-else-if="tab === 'badges'">
      <div class="arena-toolbar">
        <button class="btn btn-outline btn-sm" :disabled="badgesLoading" @click="loadBadges"><RefreshCw :size="14"/> {{ $t('بروزرسانی') }}</button>
        <button class="btn btn-primary btn-sm" @click="openBadgeEditor()"><Plus :size="14"/> {{ $t('نشان جدید') }}</button>
      </div>
      <div v-if="badgesLoading" class="skel-stack">
        <div v-for="i in 4" :key="i" class="rl-skeleton skel-row"/>
      </div>
      <div v-else class="table-panel">
        <table v-if="badges.length" class="data-table arena-table">
          <thead>
            <tr>
              <th>{{ $t('نشان') }}</th>
              <th>{{ $t('کلید') }}</th>
              <th>{{ $t('شرط باز شدن') }}</th>
              <th>{{ $t('جایزه') }}</th>
              <th>{{ $t('ترتیب') }}</th>
              <th>{{ $t('وضعیت') }}</th>
              <th>{{ $t('عملیات') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="badge in badges" :key="rowId(badge)" :class="{ 'row-muted': !badge.active }">
              <td>
                <div class="badge-cell">
                  <span class="badge-ico"><component :is="badgeIcon(badge.icon_key)" :size="15"/></span>
                  <div class="badge-copy">
                    <b>{{ badge.title || '—' }}</b>
                    <small v-if="badge.description">{{ badge.description }}</small>
                  </div>
                </div>
              </td>
              <td><span class="mono">{{ badge.badge_key }}</span></td>
              <td>
                <div class="stack-cell">
                  <span>{{ triggerLabel(badge.trigger_key) }}</span>
                  <small class="mono">{{ thresholdLabel(badge) }}</small>
                </div>
              </td>
              <td><span :class="['grant-text', String(badge.reward_type) === 'none' ? 'is-none' : '']">{{ badgeRewardSummary(badge) }}</span></td>
              <td>{{ fa(Number(badge.sort_order ?? 0)) }}</td>
              <td><AppSwitch :model-value="!!badge.active" :disabled="actions.badgeToggle.loading" @update:model-value="actions.badgeToggle.run({ badge, active: $event })"/></td>
              <td>
                <div class="row-actions">
                  <button class="btn btn-quiet btn-xs" :title="$t('ویرایش')" @click="openBadgeEditor(badge)"><Pencil :size="13"/></button>
                  <button class="btn btn-quiet btn-xs row-danger" :disabled="actions.badgeDelete.loading" :title="$t('حذف')" @click="actions.badgeDelete.run(badge)"><Trash2 :size="13"/></button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
        <EmptyState v-else :icon="Medal" :title="$t('نشانی تعریف نشده است')" :description="$t('اولین نشان آرنا را با دکمه «نشان جدید» بسازید؛ نشان‌ها با رسیدن به آستانه شرط خودکار باز می‌شوند.')"/>
      </div>
    </template>

    <!-- ═══════════════════ TAB 3 · REWARDS ═══════════════════ -->
    <template v-else-if="tab === 'rewards'">
      <div class="arena-toolbar">
        <button class="btn btn-outline btn-sm" :disabled="rewardsLoading" @click="loadRewards"><RefreshCw :size="14"/> {{ $t('بروزرسانی') }}</button>
        <button class="btn btn-primary btn-sm" @click="openRewardEditor()"><Plus :size="14"/> {{ $t('قانون جایزه جدید') }}</button>
      </div>
      <div v-if="rewardsLoading" class="skel-stack">
        <div v-for="i in 4" :key="i" class="rl-skeleton skel-row"/>
      </div>
      <div v-else class="table-panel">
        <table v-if="rewards.length" class="data-table arena-table">
          <thead>
            <tr>
              <th>{{ $t('قانون') }}</th>
              <th>{{ $t('عنوان') }}</th>
              <th>{{ $t('جایزه') }}</th>
              <th>{{ $t('تاریخ ثبت') }}</th>
              <th>{{ $t('وضعیت') }}</th>
              <th>{{ $t('عملیات') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="reward in rewards" :key="rowId(reward)" :class="{ 'row-muted': !reward.active }">
              <td>
                <div class="stack-cell">
                  <span class="chip" :class="ruleChipClass(reward.rule_type)">{{ ruleLabel(reward.rule_type) }}</span>
                  <small class="mono">{{ ruleKeyLabel(reward) }}</small>
                </div>
              </td>
              <td><b class="cell-title">{{ reward.title || '—' }}</b></td>
              <td>
                <div class="stack-cell">
                  <span class="chip" :class="grantChipClass(reward.grant_type)">{{ grantLabel(reward.grant_type) }}</span>
                  <small>{{ rewardGrantSummary(reward) }}</small>
                </div>
              </td>
              <td><small class="cell-sub">{{ formatDate(reward.created_at) }}</small></td>
              <td><AppSwitch :model-value="!!reward.active" :disabled="actions.rewardToggle.loading" @update:model-value="actions.rewardToggle.run({ reward, active: $event })"/></td>
              <td>
                <div class="row-actions">
                  <button class="btn btn-quiet btn-xs" :title="$t('ویرایش')" @click="openRewardEditor(reward)"><Pencil :size="13"/></button>
                  <button class="btn btn-quiet btn-xs row-danger" :disabled="actions.rewardDelete.loading" :title="$t('حذف')" @click="actions.rewardDelete.run(reward)"><Trash2 :size="13"/></button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
        <EmptyState v-else :icon="Gift" :title="$t('قانون جایزه‌ای ثبت نشده است')" :description="$t('جوایز رسیدن به لول، رنک یا نشان را اینجا تعریف کنید؛ لایسنس با جزئیات کامل یا کد تخفیف.')"/>
      </div>
    </template>

    <!-- ═══════════════════ TAB 4 · TASKS ═══════════════════ -->
    <template v-else-if="tab === 'tasks'">
      <div class="arena-toolbar">
        <button class="btn btn-outline btn-sm" :disabled="tasksLoading" @click="loadTasks"><RefreshCw :size="14"/> {{ $t('بروزرسانی') }}</button>
        <button class="btn btn-primary btn-sm" @click="openTaskEditor()"><Plus :size="14"/> {{ $t('تسک جدید') }}</button>
      </div>
      <div v-if="tasksLoading" class="skel-stack">
        <div v-for="i in 4" :key="i" class="rl-skeleton skel-row"/>
      </div>
      <div v-else class="table-panel">
        <table v-if="tasks.length" class="data-table tasks-table">
          <thead>
            <tr>
              <th>{{ $t('تسک') }}</th>
              <th>{{ $t('کلید') }}</th>
              <th>{{ $t('نوع') }}</th>
              <th>{{ $t('رویداد') }}</th>
              <th>{{ $t('هدف') }}</th>
              <th>XP</th>
              <th>RP</th>
              <th>{{ $t('وضعیت') }}</th>
              <th>{{ $t('عملیات') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="task in tasks" :key="rowId(task)" :class="{ 'row-muted': !task.active }">
              <td>
                <div class="stack-cell">
                  <b class="cell-title">{{ task.title || '—' }}</b>
                  <small v-if="task.description" class="cell-sub">{{ task.description }}</small>
                </div>
              </td>
              <td><span class="mono">{{ task.task_key }}</span></td>
              <td><span class="chip" :class="taskTypeChipClass(task.task_type)">{{ taskTypeLabel(task.task_type) }}</span></td>
              <td>{{ eventLabel(task.event_key) }}</td>
              <td>{{ fa(Number(task.target_count ?? 0)) }}</td>
              <td><span class="xp-pill">{{ fa(Number(task.xp_reward ?? 0)) }}</span></td>
              <td><span class="rp-pill">{{ fa(Number(task.rp_reward ?? 0)) }}</span></td>
              <td><AppSwitch :model-value="!!task.active" :disabled="actions.taskToggle.loading" @update:model-value="actions.taskToggle.run({ task, active: $event })"/></td>
              <td>
                <div class="row-actions">
                  <button class="btn btn-quiet btn-xs" :title="$t('ویرایش')" @click="openTaskEditor(task)"><Pencil :size="13"/></button>
                  <button class="btn btn-quiet btn-xs row-danger" :disabled="actions.taskDelete.loading" :title="$t('حذف')" @click="actions.taskDelete.run(task)"><Trash2 :size="13"/></button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
        <EmptyState v-else :icon="ListChecks" :title="$t('تسکی تعریف نشده است')" :description="$t('تسک‌های یک‌باره، روزانه، هفتگی و ماهانه بسازید تا کاربران با انجام فعالیت‌ها XP و RP بگیرند.')"/>
      </div>
    </template>

    <!-- ═══════════════════ TAB 5 · ENGINE SETTINGS ═══════════════════ -->
    <template v-else-if="tab === 'engine'">
      <div v-if="settingsLoading" class="skel-stack">
        <div v-for="i in 5" :key="i" class="rl-skeleton skel-row"/>
      </div>
      <div v-else class="engine-grid">
        <!-- a) level curve -->
        <section class="content-panel engine-card">
          <div class="panel-heading">
            <div>
              <span class="eyebrow">LEVEL CURVE</span>
              <h2>{{ $t('منحنی لول') }}</h2>
              <p>{{ $t('XP لازم هر لول از پایه و توان این منحنی محاسبه می‌شود.') }}</p>
            </div>
          </div>
          <label v-for="field in CURVE_FIELDS" :key="field.key" class="setting-row">
            <span class="setting-copy">
              <b>{{ field.label }}</b>
              <small v-if="field.hint">{{ field.hint }}</small>
            </span>
            <input v-model.number="numericDraft[field.key]" type="number" min="0" class="form-control setting-input" dir="ltr"/>
          </label>
          <div class="engine-card-footer">
            <span v-if="savedGroup === 'curve'" class="chip chip-green save-flash"><Check :size="11"/> {{ $t('ذخیره شد') }}</span>
            <button class="btn btn-primary btn-sm" :disabled="actions.saveCurve.loading" @click="actions.saveCurve.run()">
              <InlineLoader v-if="actions.saveCurve.loading" :px="12"/> {{ $t('ذخیره') }}
            </button>
          </div>
        </section>

        <!-- b) ranks + live ladder -->
        <section class="content-panel engine-card engine-card-wide">
          <div class="panel-heading">
            <div>
              <span class="eyebrow">RANK LADDER</span>
              <h2>{{ $t('آستانه‌های رنک (RP)') }}</h2>
              <p>{{ $t('حداقل امتیاز رنک برای هر پله؛ تازه‌کار همیشه صفر است. پیش‌نمایش زنده نردبان پایین کارت به‌روز می‌شود.') }}</p>
            </div>
          </div>
          <div class="rank-fields-grid">
            <label v-for="field in RANK_FIELDS" :key="field.key" class="setting-row">
              <span class="setting-copy">
                <b>{{ field.label }}</b>
                <small class="mono-key">{{ field.hint }}</small>
              </span>
              <input v-model.number="numericDraft[field.key]" type="number" min="0" class="form-control setting-input" dir="ltr"/>
            </label>
          </div>
          <div class="ladder-preview">
            <div v-for="row in ladderPreview" :key="row.index" class="ladder-row">
              <RankCrest class="ladder-crest" :index="row.index" :rank="row.name"/>
              <div class="ladder-track"><i :style="{ width: row.pct + '%', background: row.color, boxShadow: '0 0 9px ' + row.color + '44' }"/></div>
              <span class="ladder-rp">{{ fa(row.rp) }} RP</span>
            </div>
          </div>
          <div class="engine-card-footer">
            <span v-if="savedGroup === 'ranks'" class="chip chip-green save-flash"><Check :size="11"/> {{ $t('ذخیره شد') }}</span>
            <button class="btn btn-primary btn-sm" :disabled="actions.saveRanks.loading" @click="actions.saveRanks.run()">
              <InlineLoader v-if="actions.saveRanks.loading" :px="12"/> {{ $t('ذخیره') }}
            </button>
          </div>
        </section>

        <!-- c) xp points -->
        <section class="content-panel engine-card">
          <div class="panel-heading">
            <div>
              <span class="eyebrow">XP POINTS</span>
              <h2>{{ $t('امتیازهای XP') }}</h2>
              <p>{{ $t('XP دریافتی کاربر برای هر فعالیت.') }}</p>
            </div>
          </div>
          <label v-for="field in XP_FIELDS" :key="field.key" class="setting-row">
            <span class="setting-copy"><b>{{ field.label }}</b></span>
            <input v-model.number="numericDraft[field.key]" type="number" min="0" class="form-control setting-input" dir="ltr"/>
          </label>
          <div class="engine-card-footer">
            <span v-if="savedGroup === 'xp'" class="chip chip-green save-flash"><Check :size="11"/> {{ $t('ذخیره شد') }}</span>
            <button class="btn btn-primary btn-sm" :disabled="actions.saveXp.loading" @click="actions.saveXp.run()">
              <InlineLoader v-if="actions.saveXp.loading" :px="12"/> {{ $t('ذخیره') }}
            </button>
          </div>
        </section>

        <!-- d) rp points -->
        <section class="content-panel engine-card">
          <div class="panel-heading">
            <div>
              <span class="eyebrow">RP POINTS</span>
              <h2>{{ $t('امتیازهای RP') }}</h2>
              <p>{{ $t('امتیاز رنک دریافتی برای هر فعالیت و گام استفاده.') }}</p>
            </div>
          </div>
          <label v-for="field in RP_FIELDS" :key="field.key" class="setting-row">
            <span class="setting-copy"><b>{{ field.label }}</b></span>
            <input v-model.number="numericDraft[field.key]" type="number" min="0" class="form-control setting-input" dir="ltr"/>
          </label>
          <div class="engine-card-footer">
            <span v-if="savedGroup === 'rp'" class="chip chip-green save-flash"><Check :size="11"/> {{ $t('ذخیره شد') }}</span>
            <button class="btn btn-primary btn-sm" :disabled="actions.saveRp.loading" @click="actions.saveRp.run()">
              <InlineLoader v-if="actions.saveRp.loading" :px="12"/> {{ $t('ذخیره') }}
            </button>
          </div>
        </section>

        <!-- e) unlocks -->
        <section class="content-panel engine-card">
          <div class="panel-heading">
            <div>
              <span class="eyebrow">UNLOCKS</span>
              <h2>{{ $t('باز کردن قفل‌ها') }}</h2>
              <p>{{ $t('لول مورد نیاز برای قفل‌های ویژه پروفایل.') }}</p>
            </div>
          </div>
          <label v-for="field in UNLOCK_FIELDS" :key="field.key" class="setting-row">
            <span class="setting-copy">
              <b>{{ field.label }}</b>
              <small v-if="field.hint">{{ field.hint }}</small>
            </span>
            <input v-model.number="numericDraft[field.key]" type="number" min="0" class="form-control setting-input" dir="ltr"/>
          </label>
          <div class="engine-card-footer">
            <span v-if="savedGroup === 'unlocks'" class="chip chip-green save-flash"><Check :size="11"/> {{ $t('ذخیره شد') }}</span>
            <button class="btn btn-primary btn-sm" :disabled="actions.saveUnlocks.loading" @click="actions.saveUnlocks.run()">
              <InlineLoader v-if="actions.saveUnlocks.loading" :px="12"/> {{ $t('ذخیره') }}
            </button>
          </div>
        </section>

        <!-- f) community rules -->
        <section class="content-panel engine-card engine-card-wide">
          <div class="panel-heading">
            <div>
              <span class="eyebrow">COMMUNITY RULES</span>
              <h2>{{ $t('قوانین کامیونیتی') }}</h2>
              <p>{{ $t('شرایط هر تیر، فاصله ایجاد گفتگو و حداقل تیر برای ستاره دادن.') }}</p>
            </div>
          </div>
          <div v-if="communityRows.length" class="rank-fields-grid">
            <label v-for="entry in communityRows" :key="entry.key" class="setting-row">
              <span class="setting-copy">
                <b>{{ entry.label }}</b>
                <small class="mono-key">{{ entry.key }}</small>
              </span>
              <input v-model.number="communityDraft[entry.key]" type="number" min="0" class="form-control setting-input" dir="ltr"/>
            </label>
          </div>
          <p v-else class="form-hint">{{ $t('سرور هنوز کلیدی برای قوانین کامیونیتی برنگردانده است.') }}</p>
          <div class="engine-card-footer">
            <span v-if="savedGroup === 'community'" class="chip chip-green save-flash"><Check :size="11"/> {{ $t('ذخیره شد') }}</span>
            <button class="btn btn-primary btn-sm" :disabled="actions.saveCommunity.loading" @click="actions.saveCommunity.run()">
              <InlineLoader v-if="actions.saveCommunity.loading" :px="12"/> {{ $t('ذخیره') }}
            </button>
          </div>
        </section>

        <!-- g) texts -->
        <section class="content-panel engine-card engine-card-wide">
          <div class="panel-heading">
            <div>
              <span class="eyebrow">TEXTS &amp; CODES</span>
              <h2>{{ $t('متن‌ها و کدها') }}</h2>
              <p>{{ $t('کدهای مخفی و متن‌های پیش‌فرض موتور آرنا.') }}</p>
            </div>
          </div>
          <div class="form-field">
            <label>{{ $t('کد ایستر اگ آرنا') }}</label>
            <input v-model.trim="textDraft['arena.easter_egg_code']" class="form-control mono-input" dir="ltr" maxlength="60" placeholder="blackice"/>
            <small class="form-hint">{{ $t('با وارد کردن این کد در صفحه آرنا، نشان مخفی برای کاربر باز می‌شود.') }}</small>
          </div>
          <div class="form-field">
            <label>{{ $t('متن پیش‌فرض اشتراک‌گذاری دعوت') }}</label>
            <textarea v-model.trim="textDraft['referral.share_message']" class="form-control" rows="3" maxlength="400"/>
            <small class="form-hint">{{ $t('متغیرها: ##code (کد دعوت) و ##link (لینک دعوت)') }}</small>
          </div>
          <div class="engine-card-footer">
            <span v-if="savedGroup === 'texts'" class="chip chip-green save-flash"><Check :size="11"/> {{ $t('ذخیره شد') }}</span>
            <button class="btn btn-primary btn-sm" :disabled="actions.saveTexts.loading" @click="actions.saveTexts.run()">
              <InlineLoader v-if="actions.saveTexts.loading" :px="12"/> {{ $t('ذخیره') }}
            </button>
          </div>
        </section>

        <!-- h) level guide -->
        <section class="content-panel engine-card engine-card-wide">
          <div class="panel-heading">
            <div>
              <span class="eyebrow">LEVEL GUIDE</span>
              <h2>{{ $t('راهنمای لول‌ها') }}</h2>
              <p>{{ $t('نمونه‌ای از منحنی XP: هر پله چقدر سخت‌تر می‌شود و هر منبع XP چه وزنی دارد.') }}</p>
            </div>
            <button class="btn btn-outline btn-xs" :disabled="levelGuideLoading" @click="loadLevelGuide"><RefreshCw :size="13"/> {{ $t('بروزرسانی') }}</button>
          </div>
          <template v-if="levelGuide">
            <div class="guide-note">
              <p>{{ $t('برای چیدن تسک‌ها: XPهای روزانه را کوچک نگه دارید تا ورود روزانه معنا پیدا کند؛ XPهای هفتگی را متوسط بدهید و XPهای درشت را برای رویدادهای بزرگ مثل خرید، دعوت دوستان و جشنواره‌ها نگه دارید. منحنی لول نمایی است، پس در لول‌های بالا فاصله XPها طبیعتاً بیشتر می‌شود — اگر کاربران در میانه راه گیر کردند، پایه یا شیب منحنی را ملایم‌تر کنید.') }}</p>
            </div>
            <div class="guide-sources">
              <span v-for="src in xpSourceChips" :key="src.key" class="chip" :class="src.cls">
                {{ src.label }} <b class="src-xp" dir="ltr">{{ fa(src.value) }} XP</b>
              </span>
            </div>
            <div class="table-panel guide-table-wrap">
              <div class="guide-scroll">
                <table class="data-table guide-table">
                  <thead>
                    <tr>
                      <th>{{ $t('لول') }}</th>
                      <th>{{ $t('XP تجمعی') }}</th>
                      <th>{{ $t('XP این پله') }}</th>
                      <th>{{ $t('سختی نسبت به پله قبل') }}</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="row in sampledLevels" :key="row.level">
                      <td><b class="lv-badge">{{ fa(row.level) }}</b></td>
                      <td class="num-cell">{{ fa(row.cumulative_xp) }}</td>
                      <td class="num-cell">{{ fa(row.level_span_xp) }}</td>
                      <td><span class="chip" :class="growthClass(row.growth_factor)">×{{ fa(growthLabel(row.growth_factor)) }}</span></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
            <small class="form-hint" dir="ltr">base: {{ fa(levelGuide.base) }} · exponent: {{ fa(growthLabel(levelGuide.exponent)) }}</small>
          </template>
          <div v-else class="empty-inline">{{ $t('راهنمای لول‌ها هنوز دریافت نشده است؛ دکمه بروزرسانی را بزنید.') }}</div>
        </section>

        <!-- i) code hunt (easter egg) -->
        <section class="content-panel engine-card">
          <div class="panel-heading">
            <div>
              <span class="eyebrow">CODE HUNT</span>
              <h2>{{ $t('شکارچی کد (Easter Egg)') }}</h2>
              <p>{{ $t('یک کد مخفی برای شکارچی‌های سایت بگذارید و جمله راهنما را هوشمندانه بنویسید.') }}</p>
            </div>
            <span v-if="easterEgg" class="chip chip-accent claimed-chip"><Trophy :size="12"/> {{ fa(easterEgg.claimed) }} {{ $t('برنده تاکنون') }}</span>
          </div>
          <div v-if="easterEggLoading" class="skel-stack">
            <div v-for="i in 3" :key="i" class="rl-skeleton skel-row"/>
          </div>
          <template v-else>
            <div class="form-field">
              <label>{{ $t('کد مخفی') }}</label>
              <input v-model.trim="easterEggDraft.code" class="form-control mono-input" dir="ltr" maxlength="60" :placeholder="$t('مثلاً BLACKICE')"/>
              <small class="form-hint">{{ $t('کاربر این کد را در صفحه آرنا وارد می‌کند تا جایزه را بگیرد.') }}</small>
            </div>
            <div class="form-field">
              <label>{{ $t('جمله راهنما') }}</label>
              <textarea v-model.trim="easterEggDraft.hint" class="form-control" rows="2" maxlength="200" :placeholder="$t('جمله‌ای که به شکارچی‌ها نشان داده می‌شود...')"/>
              <small class="form-hint">{{ $t('همین جمله به‌عنوان سرنخ در صفحه آرنا دیده می‌شود.') }}</small>
            </div>
            <div class="hunt-limited-row">
              <AppCheckbox v-model="easterEggDraft.limited" :label="$t('محدود به چند نفر')"/>
              <input v-if="easterEggDraft.limited" v-model.number="easterEggDraft.max_claims" type="number" min="1" class="form-control hunt-count" dir="ltr"/>
              <small v-else class="form-hint">{{ $t('بدون محدودیت — مقدار ۰ یعنی نامحدود.') }}</small>
            </div>
            <div class="form-grid-two">
              <div class="form-field">
                <label>{{ $t('جایزه XP') }}</label>
                <input v-model.number="easterEggDraft.reward_xp" type="number" min="0" class="form-control" dir="ltr"/>
              </div>
              <div class="form-field">
                <label>{{ $t('جایزه RP') }}</label>
                <input v-model.number="easterEggDraft.reward_rp" type="number" min="0" class="form-control" dir="ltr"/>
              </div>
            </div>
            <div class="engine-card-footer">
              <button class="btn btn-primary btn-sm" :disabled="actions.easterEggSave.loading" @click="actions.easterEggSave.run()">
                <InlineLoader v-if="actions.easterEggSave.loading" :px="12"/> {{ $t('ذخیره شکارچی کد') }}
              </button>
            </div>
          </template>
        </section>
      </div>
    </template>

    <!-- ═══════════════════ TAB 6 · BAD SPORT ═══════════════════ -->
    <template v-else-if="tab === 'badsport'">
      <!-- word list -->
      <section class="content-panel">
        <div class="panel-heading">
          <div>
            <span class="eyebrow">WORD LIST</span>
            <h2>{{ $t('واژه‌های ممنوعه') }}</h2>
            <p>{{ $t('اگر این واژه‌ها در محتوای کامیونیتی ظاهر شوند، به‌صورت خودکار برای آن کاربر رکورد Bad Sport ثبت می‌شود.') }}</p>
          </div>
          <button class="btn btn-outline btn-xs" :disabled="wordsLoading" @click="loadWords"><RefreshCw :size="13"/> {{ $t('بروزرسانی') }}</button>
        </div>
        <div class="word-add-row">
          <input v-model.trim="newWord" class="form-control" maxlength="80" :placeholder="$t('واژه جدید...')" @keydown.enter.prevent="actions.wordAdd.run()"/>
          <button class="btn btn-primary btn-sm" :disabled="actions.wordAdd.loading" @click="actions.wordAdd.run()">
            <InlineLoader v-if="actions.wordAdd.loading" :px="12"/><Plus :size="14"/> {{ $t('افزودن') }}
          </button>
        </div>
        <div v-if="wordsLoading" class="skel-stack">
          <div v-for="i in 2" :key="i" class="rl-skeleton skel-row"/>
        </div>
        <div v-else-if="words.length" class="word-cloud">
          <span v-for="word in words" :key="rowId(word)" class="word-chip">
            {{ word.word }}
            <button type="button" :disabled="actions.wordDelete.loading" :aria-label="$t('حذف واژه')" @click="actions.wordDelete.run(word)"><X :size="12"/></button>
          </span>
        </div>
        <EmptyState v-else :icon="ShieldAlert" :title="$t('فهرست واژه‌ها خالی است')" :description="$t('هنوز واژه‌ای برای شناسایی خودکار ثبت نشده است.')"/>
      </section>

      <!-- incident history -->
      <section class="content-panel">
        <div class="panel-heading">
          <div>
            <span class="eyebrow">INCIDENT HISTORY</span>
            <h2>{{ $t('تاریخچه تخطیف‌ها') }}</h2>
            <p>{{ $t('رکوردهای Bad Sport خودکار و دستی، با اقدام اعمال‌شده روی هر کدام.') }}</p>
          </div>
        </div>
        <div v-if="incidentsLoading" class="skel-stack">
          <div v-for="i in 3" :key="i" class="rl-skeleton skel-row"/>
        </div>
        <template v-else>
          <div v-if="incidents.length" class="table-panel incidents-table-wrap">
            <table class="data-table incidents-table">
              <thead>
                <tr>
                  <th>{{ $t('کاربر') }}</th>
                  <th>{{ $t('منبع') }}</th>
                  <th>{{ $t('دلیل') }}</th>
                  <th>{{ $t('اقدام') }}</th>
                  <th>{{ $t('تاریخ') }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="incident in incidents" :key="rowId(incident)">
                  <td :data-label="$t('کاربر')"><span class="mono">#{{ fa(incident.user_id) }}</span></td>
                  <td :data-label="$t('منبع')"><span class="chip" :class="String(incident.source) === 'manual' ? 'chip-amber' : 'chip-cyan'">{{ sourceLabel(incident.source) }}</span></td>
                  <td :data-label="$t('دلیل')"><span class="reason-cell">{{ incident.reason || '—' }}</span></td>
                  <td :data-label="$t('اقدام')">
                    <div class="stack-cell">
                      <span class="chip" :class="actionChipClass(incident.action)">{{ actionLabel(incident.action) }}</span>
                      <small v-if="incident.expires_at && String(incident.action) !== 'permanent'" class="cell-sub">{{ $t('تا') }} {{ formatDate(incident.expires_at) }}</small>
                    </div>
                  </td>
                  <td :data-label="$t('تاریخ')"><small class="cell-sub">{{ formatDate(incident.created_at) }}</small></td>
                </tr>
              </tbody>
            </table>
          </div>
          <EmptyState v-else :icon="ShieldAlert" :title="$t('پرونده‌ای ثبت نشده است')" :description="$t('هنوز هیچ کاربر Bad Sport نشده است.')"/>
          <AppPagination
            v-if="incidentsTotal > 0"
            :page="incidentsPage"
            :size="incidentsSize"
            :total="incidentsTotal"
            @update:page="incidentsPage = $event; loadIncidents()"
            @update:size="incidentsSize = $event; incidentsPage = 0; loadIncidents()"/>
        </template>
      </section>

      <!-- escalation explainer -->
      <section class="content-panel">
        <div class="panel-heading">
          <div>
            <span class="eyebrow">ESCALATION LADDER</span>
            <h2>{{ $t('نردبانی شدت اقدام') }}</h2>
            <p>{{ $t('هر تخطیف جدید، بسته به سابقه کاربر، یک پله بالاتر می‌رود؛ رکوردهای دستی ادمین هم از همین نردبان پیروی می‌کنند.') }}</p>
          </div>
        </div>
        <div class="escalade-row">
          <template v-for="(step, index) in ESCALATION_STEPS" :key="step.label">
            <div class="escalade-step" :class="step.tone">
              <component :is="index === ESCALATION_STEPS.length - 1 ? ShieldAlert : AlertTriangle" :size="15"/>
              <b>{{ step.label }}</b>
              <small>{{ step.note }}</small>
            </div>
            <ChevronLeft v-if="index < ESCALATION_STEPS.length - 1" class="escalade-arrow" :size="15"/>
          </template>
        </div>
      </section>
    </template>

    <!-- ═══════════════════ TAB 7 · REFERRAL ═══════════════════ -->
    <template v-else-if="tab === 'referral'">
      <div v-if="referralLoading" class="skel-stack">
        <div v-for="i in 3" :key="i" class="rl-skeleton skel-row"/>
      </div>
      <section v-else class="content-panel referral-panel">
        <div class="panel-heading">
          <div>
            <span class="eyebrow">INVITE ENGINE</span>
            <h2>{{ $t('تنظیمات دعوت دوستان') }}</h2>
            <p>{{ $t('پاداش دعوت فقط زمانی ثبت می‌شود که فرد دعوت‌شده سفارش واجدشرط ثبت کند؛ هر کاربر فقط یک بار واجد شرایط می‌شود.') }}</p>
          </div>
          <span v-if="referralSaved" class="chip chip-green save-flash"><Check :size="11"/> {{ $t('ذخیره شد') }}</span>
        </div>
        <div class="referral-grid">
          <div class="form-field">
            <label>{{ $t('مبلغ کد تخفیف دعوت (ریال)') }}</label>
            <input v-model.number="referralDraft['referral.discount_amount']" type="number" min="0" class="form-control" dir="ltr"/>
            <small class="form-hint">{{ $t('صفر یعنی کد تخفیف ساخته نشود و فقط XP داده شود.') }}</small>
          </div>
          <div class="form-field">
            <label>{{ $t('هر چند دعوت واجدشرط، یک بار XP') }}</label>
            <input v-model.number="referralDraft['referral.xp_every_qualified']" type="number" min="1" class="form-control" dir="ltr"/>
            <small class="form-hint">{{ $t('مثلاً ۳ یعنی به ازای هر ۳ دعوت واجدشرط یک بار پاداش داده شود.') }}</small>
          </div>
          <div class="form-field">
            <label>{{ $t('XP هر چرخه دعوت') }}</label>
            <input v-model.number="referralDraft['referral.xp_reward']" type="number" min="0" class="form-control" dir="ltr"/>
          </div>
          <div class="form-field">
            <label>{{ $t('حداقل مبلغ سفارش واجدشرط (ریال)') }}</label>
            <input v-model.number="referralDraft['referral.min_order_amount']" type="number" min="0" class="form-control" dir="ltr"/>
            <small class="form-hint">{{ $t('سفارش فرد دعوت‌شده باید حداقل این مبلغ را داشته باشد.') }}</small>
          </div>
          <div class="form-field full">
            <label>{{ $t('متن پیام اشتراک‌گذاری دعوت') }}</label>
            <textarea v-model.trim="referralDraft['referral.share_message']" class="form-control" rows="3" maxlength="400" :placeholder="$t('سلام! با کد دعوت من ثبت‌نام کن...')"/>
            <small class="form-hint">{{ $t('متغیرها: ##code (کد دعوت) و ##link (لینک دعوت)') }}</small>
          </div>
        </div>
        <div class="engine-card-footer">
          <button class="btn btn-primary btn-sm" :disabled="actions.referralSave.loading" @click="actions.referralSave.run()">
            <InlineLoader v-if="actions.referralSave.loading" :px="12"/> {{ $t('ذخیره تنظیمات دعوت') }}
          </button>
        </div>
      </section>
    </template>

    <!-- ═══════════════════ BADGE EDITOR ═══════════════════ -->
    <AppModal :open="badgeModalOpen" :title="editingBadge ? $t('ویرایش نشان') : $t('نشان جدید')" :subtitle="editingBadge ? String(editingBadge.badge_key || '') : ''" icon="award" :width="640" @close="closeBadgeEditor">
      <div class="form-stack">
        <div class="form-grid-two">
          <div class="form-field">
            <label>{{ $t('عنوان') }}</label>
            <input v-model.trim="badgeForm.title" class="form-control" maxlength="120" :placeholder="$t('مثلاً: اولین قدم')"/>
          </div>
          <div class="form-field">
            <label>{{ $t('ترتیب نمایش') }}</label>
            <input v-model.number="badgeForm.sort_order" type="number" min="0" class="form-control" dir="ltr"/>
          </div>
        </div>
        <div class="form-field">
          <label>{{ $t('توضیح') }}</label>
          <textarea v-model.trim="badgeForm.description" class="form-control" rows="2" maxlength="300" :placeholder="$t('توضیح کوتاهی که روی پروفایل دیده می‌شود')"/>
        </div>
        <div class="form-grid-two">
          <div class="form-field">
            <label>{{ $t('آیکن') }}</label>
            <div class="icon-pick-row">
              <AppSelect v-model="badgeForm.icon_key" :options="iconOptions" :searchable="false"/>
              <span class="badge-ico"><component :is="badgeIcon(badgeForm.icon_key)" :size="15"/></span>
            </div>
          </div>
          <div class="form-field">
            <label>{{ $t('شرط باز شدن') }}</label>
            <AppSelect v-model="badgeForm.trigger_key" :options="triggerOptions" :searchable="false"/>
          </div>
        </div>
        <div class="form-grid-two">
          <div class="form-field">
            <label>{{ $t('آستانه شرط') }}</label>
            <input v-model.number="badgeForm.trigger_threshold" type="number" min="1" class="form-control" dir="ltr"/>
            <small class="form-hint">{{ triggerUnitHint(badgeForm.trigger_key) }}</small>
          </div>
          <div class="form-field">
            <label>{{ $t('جایزه') }}</label>
            <AppSelect v-model="badgeForm.reward_type" :options="rewardTypeOptions" :searchable="false"/>
          </div>
        </div>
        <div v-if="badgeForm.reward_type === 'license'" class="form-grid-two">
          <div class="form-field">
            <label>{{ $t('شناسه محصول لایسنس') }}</label>
            <input v-model.number="badgeForm.reward_product_id" type="number" min="1" class="form-control" dir="ltr" placeholder="product_id"/>
            <small class="form-hint">{{ productHint(badgeForm.reward_product_id) || $t('شناسه عددی محصول از پنل محصولات') }}</small>
          </div>
          <div class="form-field">
            <label>{{ $t('مدت لایسنس (روز)') }}</label>
            <input v-model.number="badgeForm.reward_duration_days" type="number" min="1" max="3650" class="form-control" dir="ltr"/>
          </div>
        </div>
        <div v-else-if="badgeForm.reward_type === 'discount_percent'" class="form-field">
          <label>{{ $t('درصد تخفیف') }}</label>
          <input v-model.number="badgeForm.reward_percent_off" type="number" min="1" max="100" class="form-control" dir="ltr"/>
        </div>
        <div v-else-if="badgeForm.reward_type === 'discount_amount'" class="form-field">
          <label>{{ $t('مبلغ تخفیف (ریال)') }}</label>
          <input v-model.number="badgeForm.reward_amount_off" type="number" min="1" class="form-control" dir="ltr"/>
        </div>
        <div class="modal-switch-row">
          <div>
            <b>{{ $t('فعال') }}</b>
            <small>{{ $t('نشان‌های غیرفعال برای کاربران قابل کسب نیستند.') }}</small>
          </div>
          <AppSwitch v-model="badgeForm.active"/>
        </div>
      </div>
      <template #footer>
        <button class="btn btn-quiet" @click="closeBadgeEditor">{{ $t('انصراف') }}</button>
        <button class="btn btn-primary" :disabled="actions.badgeSave.loading || !badgeForm.title.trim()" @click="actions.badgeSave.run()">
          <InlineLoader v-if="actions.badgeSave.loading" :px="13"/>
          {{ editingBadge ? $t('ذخیره تغییرات') : $t('ایجاد نشان') }}
        </button>
      </template>
    </AppModal>

    <!-- ═══════════════════ REWARD EDITOR ═══════════════════ -->
    <AppModal :open="rewardModalOpen" :title="editingReward ? $t('ویرایش جایزه') : $t('قانون جایزه جدید')" :subtitle="editingReward ? String(editingReward.title || '') : ''" icon="gift" :width="700" @close="closeRewardEditor">
      <div class="form-stack">
        <div class="form-grid-two">
          <div class="form-field">
            <label>{{ $t('نوع قانون') }}</label>
            <AppSelect v-model="rewardForm.rule_type" :options="ruleTypeOptions" :searchable="false" @update:model-value="onRuleTypeChange"/>
          </div>
          <div class="form-field">
            <label>{{ $t('شرط دریافت') }}</label>
            <AppSelect v-if="rewardForm.rule_type === 'rank'" v-model="rewardForm.rule_key" :options="rankSelectOptions" :searchable="false"/>
            <input v-else-if="rewardForm.rule_type === 'level'" v-model.number="rewardForm.rule_key" type="number" min="2" class="form-control" dir="ltr" :placeholder="$t('شماره لول (۲ و بالاتر)')"/>
            <input v-else v-model.trim="rewardForm.rule_key" class="form-control mono-input" dir="ltr" maxlength="80" :placeholder="$t('کلید نشان، مثلاً night-owl')"/>
          </div>
        </div>
        <div class="form-field">
          <label>{{ $t('عنوان جایزه') }}</label>
          <input v-model.trim="rewardForm.title" class="form-control" maxlength="120" :placeholder="$t('مثلاً: ۷ روز لایسنس رایگان')"/>
        </div>
        <div class="form-field">
          <label>{{ $t('نوع جایزه') }}</label>
          <AppSelect v-model="rewardForm.grant_type" :options="grantTypeOptions" :searchable="false"/>
        </div>

        <!-- full license configuration -->
        <template v-if="rewardForm.grant_type === 'license'">
          <div class="license-box">
            <span class="eyebrow">LICENSE GRANT</span>
            <div class="form-grid-two">
              <div class="form-field">
                <label>{{ $t('محصول') }}</label>
                <AppSelect v-model="rewardForm.product_id" :options="productOptions" :placeholder="productOptions.length ? $t('انتخاب محصول') : $t('فهرست خالی — شناسه را دستی وارد کنید')" searchable/>
              </div>
              <div class="form-field">
                <label>{{ $t('شناسه محصول (product_id)') }}</label>
                <input v-model.number="rewardForm.product_id" type="number" min="1" class="form-control" dir="ltr" placeholder="1"/>
                <small class="form-hint">{{ productHint(rewardForm.product_id) || $t('اگر محصول در فهرست نیست، شناسه عددی را دستی وارد کنید.') }}</small>
              </div>
            </div>
            <div class="form-grid-two">
              <div class="form-field">
                <label>{{ $t('مدت لایسنس (روز)') }}</label>
                <input v-model.number="rewardForm.duration_days" type="number" min="1" max="3650" class="form-control" dir="ltr"/>
              </div>
              <div class="form-field">
                <label>{{ $t('تعداد صندلی (seat)') }}</label>
                <input v-model.number="rewardForm.seat_quantity" type="number" min="1" max="50" class="form-control" dir="ltr"/>
              </div>
            </div>
            <div class="form-field">
              <label>{{ $t('امکانات لایسنس (JSON — اختیاری)') }}</label>
              <textarea v-model.trim="rewardForm.features_text" class="form-control mono-input" rows="3" spellcheck="false" placeholder='["hwid_reset", "beta_access"]'/>
              <small class="form-hint">{{ $t('آرایه JSON از کدهای امکانات؛ خالی بگذارید تا پیش‌فرض محصول اعمال شود.') }}</small>
            </div>
          </div>
        </template>

        <div v-else-if="rewardForm.grant_type === 'discount_percent'" class="form-grid-two">
          <div class="form-field">
            <label>{{ $t('درصد تخفیف') }}</label>
            <input v-model.number="rewardForm.percent_off" type="number" min="1" max="100" class="form-control" dir="ltr"/>
          </div>
          <div class="form-field">
            <label>{{ $t('اعتبار کد (روز)') }}</label>
            <input v-model.number="rewardForm.code_valid_days" type="number" min="1" max="730" class="form-control" dir="ltr"/>
          </div>
        </div>
        <div v-else-if="rewardForm.grant_type === 'discount_amount'" class="form-grid-two">
          <div class="form-field">
            <label>{{ $t('مبلغ تخفیف (ریال)') }}</label>
            <input v-model.number="rewardForm.amount_off" type="number" min="1" class="form-control" dir="ltr"/>
          </div>
          <div class="form-field">
            <label>{{ $t('اعتبار کد (روز)') }}</label>
            <input v-model.number="rewardForm.code_valid_days" type="number" min="1" max="730" class="form-control" dir="ltr"/>
          </div>
        </div>

        <div class="modal-switch-row">
          <div>
            <b>{{ $t('فعال') }}</b>
            <small>{{ $t('جوایز غیرفعال به کاربران تعلق نمی‌گیرند.') }}</small>
          </div>
          <AppSwitch v-model="rewardForm.active"/>
        </div>
      </div>
      <template #footer>
        <button class="btn btn-quiet" @click="closeRewardEditor">{{ $t('انصراف') }}</button>
        <button class="btn btn-primary" :disabled="actions.rewardSave.loading || !rewardForm.title.trim()" @click="actions.rewardSave.run()">
          <InlineLoader v-if="actions.rewardSave.loading" :px="13"/>
          {{ editingReward ? $t('ذخیره تغییرات') : $t('ایجاد جایزه') }}
        </button>
      </template>
    </AppModal>

    <!-- ═══════════════════ TASK EDITOR ═══════════════════ -->
    <AppModal :open="taskModalOpen" :title="editingTask ? $t('ویرایش تسک') : $t('تسک جدید')" :subtitle="editingTask ? String(editingTask.task_key || '') : ''" icon="create" :width="640" @close="closeTaskEditor">
      <div class="form-stack">
        <div class="form-grid-two">
          <div class="form-field">
            <label>{{ $t('عنوان') }}</label>
            <input v-model.trim="taskForm.title" class="form-control" maxlength="120" :placeholder="$t('مثلاً: ورود روزانه')"/>
          </div>
          <div class="form-field">
            <label>{{ $t('کلید تسک') }}</label>
            <input v-model.trim="taskForm.task_key" class="form-control mono-input" dir="ltr" maxlength="60" placeholder="daily-login"/>
            <small class="form-hint">{{ $t('حروف کوچک، عدد و خط تیره؛ باید یکتا باشد.') }}</small>
          </div>
        </div>
        <div class="form-field">
          <label>{{ $t('توضیح') }}</label>
          <textarea v-model.trim="taskForm.description" class="form-control" rows="2" maxlength="300"/>
        </div>
        <div class="form-grid-two">
          <div class="form-field">
            <label>{{ $t('نوع') }}</label>
            <AppSelect v-model="taskForm.task_type" :options="taskTypeOptions" :searchable="false"/>
          </div>
          <div class="form-field">
            <label>{{ $t('رویداد شمارش') }}</label>
            <AppSelect v-model="taskForm.event_key" :options="eventOptions" :searchable="false"/>
          </div>
        </div>
        <div class="form-grid-two">
          <div class="form-field">
            <label>{{ $t('هدف (تعداد)') }}</label>
            <input v-model.number="taskForm.target_count" type="number" min="1" class="form-control" dir="ltr"/>
            <small class="form-hint">{{ $t('حداقل ۱ — چند بار رویداد باید رخ دهد تا تسک کامل شود.') }}</small>
          </div>
          <div class="form-field">
            <label>{{ $t('ترتیب نمایش') }}</label>
            <input v-model.number="taskForm.sort_order" type="number" min="0" class="form-control" dir="ltr"/>
          </div>
        </div>
        <div class="form-grid-two">
          <div class="form-field">
            <label>{{ $t('پاداش XP') }}</label>
            <input v-model.number="taskForm.xp_reward" type="number" min="0" class="form-control" dir="ltr"/>
          </div>
          <div class="form-field">
            <label>{{ $t('پاداش RP') }}</label>
            <input v-model.number="taskForm.rp_reward" type="number" min="0" class="form-control" dir="ltr"/>
          </div>
        </div>
        <div class="modal-switch-row">
          <div>
            <b>{{ $t('فعال') }}</b>
            <small>{{ $t('تسک‌های غیرفعال در صفحه آرنا دیده نمی‌شوند.') }}</small>
          </div>
          <AppSwitch v-model="taskForm.active"/>
        </div>
      </div>
      <template #footer>
        <button class="btn btn-quiet" @click="closeTaskEditor">{{ $t('انصراف') }}</button>
        <button class="btn btn-primary" :disabled="actions.taskSave.loading || !taskForm.title.trim()" @click="actions.taskSave.run()">
          <InlineLoader v-if="actions.taskSave.loading" :px="13"/>
          {{ editingTask ? $t('ذخیره تغییرات') : $t('ایجاد تسک') }}
        </button>
      </template>
    </AppModal>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import {
  AlertTriangle, Bird, Check, ChevronLeft, Crown, Flame, Gauge, Ghost, Gift, Heart, HeartHandshake,
  Landmark, ListChecks, Medal, MessageSquare, Newspaper, Pencil, Plus, RefreshCw, Rocket, ShieldAlert,
  SlidersHorizontal, Star, Trash2, Trophy, Users, Wallet, X, Zap,
  type LucideIcon
} from 'lucide-vue-next'
import { api, askConfirm, endpoints, formatDate, formatMoney, notify } from '../api/client'
import { t } from '../i18n'
import { useAction } from '../composables/useAction'
import SectionHeading from '../components/SectionHeading.vue'
import RankCrest from '../components/RankCrest.vue'
import StatCard from '../components/StatCard.vue'
import EmptyState from '../components/EmptyState.vue'
import AppModal from '../components/ui/AppModal.vue'
import AppSelect from '../components/ui/AppSelect.vue'
import AppSwitch from '../components/ui/AppSwitch.vue'
import AppCheckbox from '../components/ui/AppCheckbox.vue'
import AppPagination from '../components/ui/AppPagination.vue'
import InlineLoader from '../components/ui/InlineLoader.vue'

/* ─────────────────────────── helpers ─────────────────────────── */

const fa = (value: number | string | null | undefined): string =>
  String(value ?? '—').replace(/\d/g, (digit) => '۰۱۲۳۴۵۶۷۸۹'[Number(digit)])

function countOf(value: unknown): number {
  if (Array.isArray(value)) return value.length
  const n = Number(value ?? 0)
  return Number.isFinite(n) ? n : 0
}

function rowId(row: any): string | number {
  return row?.id ?? row?.database_id ?? row?.word ?? ''
}

/* ─────────────────────────── labels & catalogs ─────────────────────────── */

type TabId = 'overview' | 'badges' | 'rewards' | 'tasks' | 'engine' | 'badsport' | 'referral'

const TABS: { id: TabId; label: string; icon: LucideIcon }[] = [
  { id: 'overview', label: t('نمای کلی'), icon: Gauge },
  { id: 'badges', label: t('نشان‌ها'), icon: Medal },
  { id: 'rewards', label: t('جوایز'), icon: Gift },
  { id: 'tasks', label: t('تسک‌ها'), icon: ListChecks },
  { id: 'engine', label: t('تنظیمات موتور'), icon: SlidersHorizontal },
  { id: 'badsport', label: 'Bad Sport', icon: ShieldAlert },
  { id: 'referral', label: t('دعوت'), icon: Users }
]

const BADGE_ICONS: Record<string, LucideIcon> = {
  rocket: Rocket, message: MessageSquare, pillar: Landmark, hands: HeartHandshake,
  intel: Newspaper, critic: Star, heart: Heart, wallet: Wallet, owl: Bird,
  flame: Flame, loyal: Crown, secret: Ghost, medal: Medal
}
const ICON_LABELS: Record<string, string> = {
  rocket: t('موشک'), message: t('پیام'), pillar: t('ستون'), hands: t('دست‌های کمک'),
  intel: 'Intel', critic: t('منتقد'), heart: t('قلب'), wallet: t('کیف پول'), owl: t('جغد'),
  flame: t('شعله'), loyal: t('وفاداری'), secret: t('رمز'), medal: t('مدال')
}
const iconOptions = Object.keys(BADGE_ICONS).map((key) => ({ value: key, label: ICON_LABELS[key] || key }))
function badgeIcon(key: string | number | null | undefined) {
  return BADGE_ICONS[String(key || '')] || Medal
}

const TRIGGER_LABELS: Record<string, string> = {
  purchases: t('تعداد خرید'), threads: t('تعداد تاپیک'), replies: t('پاسخ‌ها'),
  intel_comments: t('دیدگاه‌های Intel'), reviews: t('نقدها'), likes_received: t('لایک‌های دریافتی'),
  total_spent: t('مجموع خرید (ریال)'), night_activity: t('فعالیت شبانه'),
  login_streak: t('روزهای ورود پیوسته'), account_age_days: t('سن حساب (روز)'),
  referral_count: t('دعوت‌ها'), easter_egg: 'easter egg'
}
const triggerOptions = Object.entries(TRIGGER_LABELS).map(([value, label]) => ({ value, label }))
function triggerLabel(key: string | number | null | undefined): string {
  return TRIGGER_LABELS[String(key || '')] || String(key || '—')
}
function triggerUnitHint(key: string | number | null | undefined): string {
  switch (String(key)) {
    case 'total_spent': return t('آستانه به ریال محاسبه می‌شود.')
    case 'night_activity': return t('تعداد فعالیت در بازه ۰۰ تا ۰۶ بامداد.')
    case 'login_streak': return t('تعداد روزهای پیوسته ورود.')
    case 'account_age_days': return t('تعداد روز از ساخت حساب.')
    case 'easter_egg': return t('برای این شرط مقدار ۱ کافی است.')
    default: return t('تعداد تکرار لازم برای باز شدن نشان.')
  }
}

const RULE_TYPE_LABELS: Record<string, string> = { level: t('لول'), rank: t('رنک'), badge: t('نشان') }
const GRANT_TYPE_LABELS: Record<string, string> = {
  license: t('لایسنس'), discount_percent: t('درصد تخفیف'),
  discount_amount: t('مبلغ تخفیف'), none: t('بدون جایزه')
}
const TASK_TYPE_LABELS: Record<string, string> = {
  one_time: t('یک‌باره'), daily: t('روزانه'), weekly: t('هفتگی'), monthly: t('ماهانه')
}
const EVENT_LABELS: Record<string, string> = {
  login: t('ورود'), thread: t('تاپیک'), reply: t('پاسخ'), comment: t('دیدگاه'),
  review: t('نقد'), purchase: t('خرید'), usage_minutes: t('دقایق استفاده'),
  like_received: t('لایک دریافتی'), referral: t('دعوت')
}
const INCIDENT_ACTION_LABELS: Record<string, string> = {
  warning: t('هشدار'), week: t('یک هفته'), month: t('یک ماه'),
  permanent: t('دائمی'), removed: t('برداشته شد')
}
const INCIDENT_SOURCE_LABELS: Record<string, string> = { auto: t('خودکار'), manual: t('دستی') }

const RANK_FA_ALL: Record<number, string> = {
  1: 'تازه‌کار', 2: 'اپراتور', 3: 'متخصص', 4: 'کهنه‌کار', 5: 'نخبه', 6: 'شبح', 7: 'اسطوره'
}
const RANK_COLORS: Record<number, string> = {
  1: '#9aa7b8', 2: '#8ed6e7', 3: '#7ed4b0', 4: '#c8f169', 5: '#e7bd7a', 6: '#af8bfa', 7: '#ed8bc9'
}

const ruleTypeOptions = Object.entries(RULE_TYPE_LABELS).map(([value, label]) => ({ value, label }))
const grantTypeOptions = Object.entries(GRANT_TYPE_LABELS).map(([value, label]) => ({ value, label }))
const rewardTypeOptions = grantTypeOptions
const taskTypeOptions = Object.entries(TASK_TYPE_LABELS).map(([value, label]) => ({ value, label }))
const eventOptions = Object.entries(EVENT_LABELS).map(([value, label]) => ({ value, label }))
const rankSelectOptions = [2, 3, 4, 5, 6, 7].map((index) => ({
  value: index,
  label: `${RANK_FA_ALL[index] || `رنک ${index}`} — ${t('رنک')} ${fa(index)}`
}))

function ruleLabel(type: string | null | undefined): string { return RULE_TYPE_LABELS[String(type || '')] || String(type || '—') }
function grantLabel(type: string | null | undefined): string { return GRANT_TYPE_LABELS[String(type || '')] || String(type || '—') }
function taskTypeLabel(type: string | null | undefined): string { return TASK_TYPE_LABELS[String(type || '')] || String(type || '—') }
function eventLabel(key: string | null | undefined): string { return EVENT_LABELS[String(key || '')] || String(key || '—') }
function actionLabel(action: string | null | undefined): string { return INCIDENT_ACTION_LABELS[String(action || '')] || String(action || '—') }
function sourceLabel(source: string | null | undefined): string { return INCIDENT_SOURCE_LABELS[String(source || '')] || String(source || '—') }

function ruleChipClass(type: string | null | undefined): string {
  switch (String(type)) {
    case 'level': return 'chip-cyan'
    case 'rank': return 'chip-amber'
    case 'badge': return 'chip-accent'
    default: return ''
  }
}
function grantChipClass(type: string | null | undefined): string {
  switch (String(type)) {
    case 'license': return 'chip-accent'
    case 'discount_percent': return 'chip-cyan'
    case 'discount_amount': return 'chip-green'
    default: return ''
  }
}
function taskTypeChipClass(type: string | null | undefined): string {
  switch (String(type)) {
    case 'daily': return 'chip-accent'
    case 'weekly': return 'chip-cyan'
    case 'monthly': return 'chip-green'
    case 'one_time': return 'chip-amber'
    default: return ''
  }
}
function actionChipClass(action: string | null | undefined): string {
  switch (String(action)) {
    case 'warning': return 'chip-amber'
    case 'week': return 'chip-cyan'
    case 'month': return 'chip-green'
    case 'permanent': return 'chip-red'
    default: return ''
  }
}

const ESCALATION_STEPS: { label: string; note: string; tone: string }[] = [
  { label: t('هشدار'), note: t('تخطیف اول؛ فقط یادآوری ثبت می‌شود.'), tone: 'amber' },
  { label: t('یک هفته'), note: t('تخطیف دوم؛ یک هفته محدودیت.'), tone: 'cyan' },
  { label: t('یک ماه'), note: t('تخطیف سوم؛ یک ماه محدودیت.'), tone: 'violet' },
  { label: t('دائمی'), note: t('تخطیف چهارم؛ محدودیت دائمی.'), tone: 'red' }
]

/* ─────────────────────────── tab engine ─────────────────────────── */

const tab = ref<TabId>('overview')
const loadedTabs = reactive<Record<string, boolean>>({})

function setTab(id: TabId) {
  if (tab.value === id) return
  tab.value = id
  if (!loadedTabs[id]) {
    loadedTabs[id] = true
    void loadTab(id)
  }
}

async function loadTab(id: TabId) {
  if (id === 'overview') await loadOverview()
  else if (id === 'badges') await loadBadges()
  else if (id === 'rewards') await loadRewards()
  else if (id === 'tasks') await loadTasks()
  else if (id === 'engine') await Promise.all([loadSettings(), loadLevelGuide(), loadEasterEgg()])
  else if (id === 'badsport') await Promise.all([loadWords(), loadIncidents()])
  else if (id === 'referral') await loadReferral()
}

/* ─────────────────────────── overview ─────────────────────────── */

const overview = ref<any>(null)
const overviewLoading = ref(false)

async function loadOverview() {
  overviewLoading.value = true
  try {
    overview.value = await api.get<any>(endpoints.adminArenaOverview)
  } catch (e: any) {
    overview.value = null
    notify(e?.message || t('خطا در دریافت نمای کلی'), 'error')
  } finally {
    overviewLoading.value = false
  }
}

const rankDistribution = computed(() =>
  Array.isArray(overview.value?.rank_distribution) ? overview.value.rank_distribution : [])

function distPercent(users: unknown): number {
  const max = rankDistribution.value.reduce((acc: number, row: any) => Math.max(acc, Number(row?.users ?? 0)), 0)
  if (max <= 0) return 0
  return Math.max(2, Math.round((Number(users || 0) / max) * 100))
}

/* ─────────────────────────── badges ─────────────────────────── */

const badges = ref<any[]>([])
const badgesLoading = ref(false)
const badgeModalOpen = ref(false)
const editingBadge = ref<any>(null)

const badgeForm = reactive({
  title: '',
  description: '',
  icon_key: 'rocket' as string | number | null,
  trigger_key: 'purchases' as string | number | null,
  trigger_threshold: 1,
  reward_type: 'none' as string | number | null,
  reward_product_id: null as number | null,
  reward_duration_days: 7,
  reward_percent_off: 10,
  reward_amount_off: 50000,
  sort_order: 10,
  active: true
})

async function loadBadges() {
  badgesLoading.value = true
  try {
    const data = await api.get<any>(endpoints.adminArenaBadges)
    badges.value = Array.isArray(data?.items) ? data.items : []
  } catch (e: any) {
    notify(e?.message || t('خطا در دریافت نشان‌ها'), 'error')
  } finally {
    badgesLoading.value = false
  }
}

function openBadgeEditor(badge?: any) {
  editingBadge.value = badge || null
  badgeForm.title = String(badge?.title || '')
  badgeForm.description = String(badge?.description || '')
  badgeForm.icon_key = String(badge?.icon_key || 'rocket')
  badgeForm.trigger_key = String(badge?.trigger_key || 'purchases')
  badgeForm.trigger_threshold = Number(badge?.trigger_threshold ?? 1)
  badgeForm.reward_type = String(badge?.reward_type || 'none')
  badgeForm.reward_product_id = badge?.reward_product_id == null ? null : Number(badge.reward_product_id)
  badgeForm.reward_duration_days = Number(badge?.reward_duration_days ?? 7)
  badgeForm.reward_percent_off = Number(badge?.reward_percent_off ?? 10)
  badgeForm.reward_amount_off = Number(badge?.reward_amount_off ?? 50000)
  badgeForm.sort_order = Number(badge?.sort_order ?? 10)
  badgeForm.active = badge ? !!badge.active : true
  badgeModalOpen.value = true
  void ensureProducts()
}

function closeBadgeEditor() {
  badgeModalOpen.value = false
  editingBadge.value = null
}

function badgeRewardSummary(badge: any): string {
  const type = String(badge?.reward_type || 'none')
  if (type === 'license') {
    const parts: string[] = []
    if (badge.reward_product_id) parts.push(`${t('محصول')} #${fa(badge.reward_product_id)}`)
    if (badge.reward_duration_days) parts.push(`${fa(badge.reward_duration_days)} ${t('روز')}`)
    return parts.length ? parts.join(' · ') : t('لایسنس')
  }
  if (type === 'discount_percent') return `${fa(Number(badge.reward_percent_off ?? 0))}٪ ${t('کد تخفیف')}`
  if (type === 'discount_amount') return `${fa(Number(badge.reward_amount_off ?? 0))} ${t('ریال کد تخفیف')}`
  return t('بدون جایزه')
}

function thresholdLabel(badge: any): string {
  const n = Number(badge?.trigger_threshold ?? 0)
  if (String(badge?.trigger_key) === 'total_spent') return formatMoney(n)
  return fa(n)
}

/* ─────────────────────────── rewards ─────────────────────────── */

const rewards = ref<any[]>([])
const rewardsLoading = ref(false)
const rewardModalOpen = ref(false)
const editingReward = ref<any>(null)

const rewardForm = reactive({
  rule_type: 'level' as string | number | null,
  rule_key: 2 as string | number | null,
  title: '',
  grant_type: 'none' as string | number | null,
  product_id: null as number | string | null,
  duration_days: 7,
  seat_quantity: 1,
  features_text: '',
  percent_off: 10,
  amount_off: 50000,
  code_valid_days: 30,
  active: true
})

async function loadRewards() {
  rewardsLoading.value = true
  try {
    const data = await api.get<any>(endpoints.adminArenaRewards)
    rewards.value = Array.isArray(data?.items) ? data.items : []
  } catch (e: any) {
    notify(e?.message || t('خطا در دریافت جوایز'), 'error')
  } finally {
    rewardsLoading.value = false
  }
}

function parseFeatures(value: any): any[] | null {
  if (value == null) return null
  if (Array.isArray(value)) return value
  const str = String(value).trim()
  if (!str) return null
  try {
    const parsed = JSON.parse(str)
    return Array.isArray(parsed) ? parsed : null
  } catch {
    return null
  }
}

function featuresToText(value: any): string {
  const parsed = parseFeatures(value)
  if (parsed) return JSON.stringify(parsed, null, 2)
  const str = String(value ?? '').trim()
  return str && str !== 'null' ? str : ''
}

function openRewardEditor(reward?: any) {
  editingReward.value = reward || null
  rewardForm.rule_type = String(reward?.rule_type || 'level')
  if (reward?.rule_type === 'badge') rewardForm.rule_key = String(reward.rule_key ?? '')
  else if (reward) rewardForm.rule_key = Number(reward.rule_key)
  else rewardForm.rule_key = 2
  rewardForm.title = String(reward?.title || '')
  rewardForm.grant_type = String(reward?.grant_type || 'none')
  rewardForm.product_id = reward?.product_id == null ? null : Number(reward.product_id)
  rewardForm.duration_days = Number(reward?.duration_days ?? 7)
  rewardForm.seat_quantity = Number(reward?.seat_quantity ?? 1)
  rewardForm.features_text = featuresToText(reward?.features_json)
  rewardForm.percent_off = Number(reward?.percent_off ?? 10)
  rewardForm.amount_off = Number(reward?.amount_off ?? 50000)
  rewardForm.code_valid_days = Number(reward?.code_valid_days ?? 30)
  rewardForm.active = reward ? !!reward.active : true
  rewardModalOpen.value = true
  void ensureProducts()
}

function closeRewardEditor() {
  rewardModalOpen.value = false
  editingReward.value = null
}

function onRuleTypeChange() {
  if (rewardForm.rule_type === 'badge') rewardForm.rule_key = ''
  else rewardForm.rule_key = 2
}

function ruleKeyLabel(reward: any): string {
  if (String(reward?.rule_type) === 'rank') {
    const n = Number(reward.rule_key)
    const name = RANK_FA_ALL[n]
    return name ? `${name} (${fa(n)})` : fa(n)
  }
  return fa(String(reward?.rule_key ?? '—'))
}

function rewardGrantSummary(reward: any): string {
  const type = String(reward?.grant_type || 'none')
  if (type === 'license') {
    const parts: string[] = []
    if (reward.product_id) parts.push(`${t('محصول')} #${fa(reward.product_id)}`)
    if (reward.duration_days) parts.push(`${fa(reward.duration_days)} ${t('روز')}`)
    if (reward.seat_quantity) parts.push(`${fa(reward.seat_quantity)} ${t('صندلی')}`)
    const features = parseFeatures(reward.features_json)
    if (features && features.length) parts.push(`${fa(features.length)} ${t('امکانات')}`)
    return parts.length ? parts.join(' · ') : t('لایسنس')
  }
  if (type === 'discount_percent') {
    let text = `${fa(Number(reward.percent_off ?? 0))}٪ ${t('تخفیف')}`
    if (reward.code_valid_days) text += ` · ${fa(reward.code_valid_days)} ${t('روز اعتبار')}`
    return text
  }
  if (type === 'discount_amount') {
    let text = `${fa(Number(reward.amount_off ?? 0))} ${t('ریال تخفیف')}`
    if (reward.code_valid_days) text += ` · ${fa(reward.code_valid_days)} ${t('روز اعتبار')}`
    return text
  }
  return t('بدون جایزه')
}

function buildRewardBody(source: any, active: boolean): Record<string, unknown> {
  return {
    rule_type: String(source.rule_type || 'level'),
    rule_key: String(source.rule_key ?? '').trim(),
    title: String(source.title || '').trim(),
    grant_type: String(source.grant_type || 'none'),
    product_id: source.product_id == null ? null : Number(source.product_id),
    duration_days: Number(source.duration_days ?? 0),
    seat_quantity: Number(source.seat_quantity ?? 1),
    features_json: source.features_json == null ? null : source.features_json,
    percent_off: Number(source.percent_off ?? 0),
    amount_off: Number(source.amount_off ?? 0),
    code_valid_days: Number(source.code_valid_days ?? 0),
    active
  }
}

/* ─────────────────────────── tasks ─────────────────────────── */

const tasks = ref<any[]>([])
const tasksLoading = ref(false)
const taskModalOpen = ref(false)
const editingTask = ref<any>(null)

const taskForm = reactive({
  title: '',
  description: '',
  task_key: '',
  task_type: 'daily' as string | number | null,
  event_key: 'login' as string | number | null,
  target_count: 1,
  xp_reward: 20,
  rp_reward: 10,
  sort_order: 10,
  active: true
})

async function loadTasks() {
  tasksLoading.value = true
  try {
    const data = await api.get<any>(endpoints.adminArenaTasks)
    tasks.value = Array.isArray(data?.items) ? data.items : []
  } catch (e: any) {
    notify(e?.message || t('خطا در دریافت تسک‌ها'), 'error')
  } finally {
    tasksLoading.value = false
  }
}

function openTaskEditor(task?: any) {
  editingTask.value = task || null
  taskForm.title = String(task?.title || '')
  taskForm.description = String(task?.description || '')
  taskForm.task_key = String(task?.task_key || '')
  taskForm.task_type = String(task?.task_type || 'daily')
  taskForm.event_key = String(task?.event_key || 'login')
  taskForm.target_count = Number(task?.target_count ?? 1)
  taskForm.xp_reward = Number(task?.xp_reward ?? 0)
  taskForm.rp_reward = Number(task?.rp_reward ?? 0)
  taskForm.sort_order = Number(task?.sort_order ?? 10)
  taskForm.active = task ? !!task.active : true
  taskModalOpen.value = true
}

function closeTaskEditor() {
  taskModalOpen.value = false
  editingTask.value = null
}

function buildTaskBody(source: any, active: boolean): Record<string, unknown> {
  return {
    title: String(source.title || '').trim(),
    description: String(source.description || ''),
    task_key: String(source.task_key || '').trim(),
    task_type: String(source.task_type || 'daily'),
    event_key: String(source.event_key || 'login'),
    target_count: Number(source.target_count ?? 0),
    xp_reward: Number(source.xp_reward ?? 0),
    rp_reward: Number(source.rp_reward ?? 0),
    sort_order: Number(source.sort_order ?? 0),
    active
  }
}

/* ─────────────────────────── engine settings ─────────────────────────── */

interface SettingField { key: string; label: string; hint?: string }

const CURVE_FIELDS: SettingField[] = [
  { key: 'arena.level_base', label: t('XP پایه هر لول'), hint: t('XP لازم برای لول ۲؛ پایه محاسبه منحنی') },
  { key: 'arena.level_exponent', label: t('شیب منحنی لول'), hint: t('۱۲۵ یعنی توان ۱٫۲۵ — بالاتر یعنی لول‌های بعدی سخت‌تر') },
  { key: 'arena.level_code_percent', label: t('درصد کد تخفیف هر ۱۰۰ لول'), hint: t('با هر ۱۰۰ لول یک کد تخفیف خودکار صادر می‌شود') },
  { key: 'arena.level_code_valid_days', label: t('اعتبار کد تخفیف لول (روز)'), hint: '' }
]
const RANK_FIELDS: SettingField[] = [2, 3, 4, 5, 6, 7].map((index) => ({
  key: `arena.rank.${index}`,
  label: `${RANK_FA_ALL[index] || `رنک ${index}`} — ${t('آستانه RP')}`,
  hint: `arena.rank.${index}`
}))
const XP_FIELDS: SettingField[] = [
  { key: 'xp.purchase', label: t('خرید محصول') },
  { key: 'xp.thread', label: t('ایجاد تاپیک') },
  { key: 'xp.reply', label: t('ثبت پاسخ') },
  { key: 'xp.comment', label: t('دیدگاه Intel') },
  { key: 'xp.review', label: t('نقد محصول') },
  { key: 'xp.comment_like', label: t('لایک دریافت‌شده روی دیدگاه') },
  { key: 'xp.referral', label: t('دعوت واجدشرط') }
]
const RP_FIELDS: SettingField[] = [
  { key: 'rp.purchase', label: t('خرید محصول') },
  { key: 'rp.referral', label: t('دعوت واجدشرط') },
  { key: 'rp.usage_step', label: t('پاداش هر گام استفاده') },
  { key: 'arena.usage_step_hours', label: t('طول هر گام استفاده (ساعت)') }
]
const UNLOCK_FIELDS: SettingField[] = [
  { key: 'banner.custom_level', label: t('لول باز شدن بنر اختصاصی'), hint: t('پیش‌فرض ۱۰۰۰ — از این لول آپلود بنر شخصی فعال می‌شود') }
]
const TEXT_KEYS = ['arena.easter_egg_code', 'referral.share_message']

const COMMUNITY_FIELDS: { key: string; label: string }[] = [
  { key: 'tier1_level', label: t('لول لازم برای شروع گفتگو (تیر ۱)') },
  { key: 'tier2_purchases', label: t('خریدهای لازم برای تیر ۲') },
  { key: 'tier3_xp', label: t('XP لازم برای تیر ۳') },
  { key: 'tier3_purchases', label: t('خریدهای لازم برای تیر ۳') },
  { key: 'tier4_xp', label: t('XP لازم برای تیر ۴') },
  { key: 'tier4_purchases', label: t('خریدهای لازم برای تیر ۴') },
  { key: 'cooldown_tier1_hours', label: t('فاصله ایجاد گفتگو — تیر ۱ (ساعت)') },
  { key: 'cooldown_tier2_hours', label: t('فاصله ایجاد گفتگو — تیر ۲ (ساعت)') },
  { key: 'cooldown_tier3_hours', label: t('فاصله ایجاد گفتگو — تیر ۳ (ساعت)') },
  { key: 'cooldown_tier4_hours', label: t('فاصله ایجاد گفتگو — تیر ۴ (ساعت)') },
  { key: 'star_tier', label: t('حداقل تیر برای ستاره دادن') }
]

const SETTING_GROUPS: Record<string, { map: 'numeric' | 'text' | 'community'; keys: string[] }> = {
  curve: { map: 'numeric', keys: CURVE_FIELDS.map((f) => f.key) },
  ranks: { map: 'numeric', keys: RANK_FIELDS.map((f) => f.key) },
  xp: { map: 'numeric', keys: XP_FIELDS.map((f) => f.key) },
  rp: { map: 'numeric', keys: RP_FIELDS.map((f) => f.key) },
  unlocks: { map: 'numeric', keys: UNLOCK_FIELDS.map((f) => f.key) },
  community: { map: 'community', keys: [] },
  texts: { map: 'text', keys: TEXT_KEYS }
}
const ALL_NUMERIC_KEYS = Array.from(new Set([
  ...CURVE_FIELDS.map((f) => f.key), ...RANK_FIELDS.map((f) => f.key),
  ...XP_FIELDS.map((f) => f.key), ...RP_FIELDS.map((f) => f.key),
  ...UNLOCK_FIELDS.map((f) => f.key)
]))
const NUMERIC_DEFAULTS: Record<string, number> = { 'banner.custom_level': 1000 }

const settings = ref<any>(null)
const settingsLoading = ref(false)
const savedGroup = ref<string | null>(null)
const numericDraft = reactive<Record<string, number | string>>({})
const textDraft = reactive<Record<string, string>>({})
const communityDraft = reactive<Record<string, number | string>>({})

async function loadSettings() {
  settingsLoading.value = true
  try {
    const data = await api.get<any>(endpoints.adminArenaSettings)
    settings.value = data || {}
    const numeric = data?.numeric || {}
    for (const key of ALL_NUMERIC_KEYS) {
      numericDraft[key] = Number(numeric[key] ?? NUMERIC_DEFAULTS[key] ?? 0)
    }
    const text = data?.text || {}
    for (const key of TEXT_KEYS) {
      textDraft[key] = String(text[key] ?? '')
    }
    const community = data?.community || {}
    for (const key of Object.keys(communityDraft)) delete communityDraft[key]
    Object.entries(community).forEach(([key, value]) => {
      communityDraft[key] = Number(value ?? 0)
    })
  } catch (e: any) {
    notify(e?.message || t('خطا در دریافت تنظیمات موتور'), 'error')
  } finally {
    settingsLoading.value = false
  }
}

async function persistSettingGroup(groupId: string) {
  const spec = SETTING_GROUPS[groupId]
  if (!spec) return
  const body: Record<string, unknown> = {}
  if (spec.map === 'numeric') {
    const numeric: Record<string, number> = {}
    for (const key of spec.keys) numeric[key] = Number(numericDraft[key] ?? 0)
    body.numeric = numeric
  } else if (spec.map === 'text') {
    const text: Record<string, string> = {}
    for (const key of spec.keys) text[key] = String(textDraft[key] ?? '')
    body.text = text
  } else {
    const community: Record<string, number> = {}
    Object.entries(communityDraft).forEach(([key, value]) => { community[key] = Number(value ?? 0) })
    body.community = community
  }
  try {
    await api.put(endpoints.adminArenaSettings, body)
    notify(t('تنظیمات ذخیره شد.'))
    savedGroup.value = groupId
    window.setTimeout(() => { if (savedGroup.value === groupId) savedGroup.value = null }, 2600)
    await loadSettings()
  } catch (e: any) {
    notify(e?.message || t('خطا در ذخیره تنظیمات'), 'error')
  }
}

function communityBare(key: string): string {
  return key.startsWith('community.') ? key.slice('community.'.length) : key
}

const communityRows = computed(() => {
  const keys = Object.keys(communityDraft)
  const rows: { key: string; label: string }[] = []
  const known = new Set<string>()
  for (const field of COMMUNITY_FIELDS) {
    const match = keys.find((key) => communityBare(key) === field.key)
    if (match) {
      rows.push({ key: match, label: field.label })
      known.add(match)
    }
  }
  for (const key of keys) {
    if (!known.has(key)) rows.push({ key, label: key })
  }
  return rows
})

const ladderPreview = computed(() => {
  const ladder: any[] = Array.isArray(settings.value?.rank_ladder) ? settings.value.rank_ladder : []
  const rows: { index: number; name: string; color: string; rp: number }[] = []
  for (let i = 1; i <= 7; i++) {
    const fromServer = ladder.find((row: any) => Number(row?.index) === i)
    rows.push({
      index: i,
      name: String(fromServer?.name_fa || RANK_FA_ALL[i] || `رنک ${i}`),
      color: String(fromServer?.color || RANK_COLORS[i] || '#9aa7b8'),
      rp: i === 1 ? 0 : Number(numericDraft[`arena.rank.${i}`] ?? 0)
    })
  }
  const max = Math.max(1, ...rows.map((row) => row.rp))
  return rows.map((row) => ({ ...row, pct: Math.max(4, Math.round((row.rp / max) * 100)) }))
})

/* ─────────────────────────── bad sport ─────────────────────────── */

/* ─────────────────────────── level guide (owner) ─────────────────────────── */

const levelGuide = ref<any>(null)
const levelGuideLoading = ref(false)

async function loadLevelGuide() {
  levelGuideLoading.value = true
  try {
    levelGuide.value = await api.get<any>(endpoints.adminArenaLevelGuide)
  } catch (e: any) {
    levelGuide.value = null
    notify(e?.message || t('خطا در دریافت راهنمای لول‌ها'), 'error')
  } finally {
    levelGuideLoading.value = false
  }
}

const XP_SOURCE_META: { key: string; label: string; cls: string }[] = [
  { key: 'purchase', label: t('خرید'), cls: 'chip-accent' },
  { key: 'thread', label: t('تاپیک'), cls: 'chip-cyan' },
  { key: 'reply', label: t('پاسخ'), cls: 'chip-green' },
  { key: 'comment', label: t('دیدگاه'), cls: 'chip-amber' },
  { key: 'review', label: t('نقد'), cls: 'chip-accent' },
  { key: 'comment_like', label: t('لایک دیدگاه'), cls: 'chip-cyan' },
  { key: 'referral', label: t('دعوت'), cls: 'chip-green' }
]

const xpSourceChips = computed(() => {
  const sources: Record<string, any> = levelGuide.value?.xp_sources || {}
  return XP_SOURCE_META.map((meta) => ({ ...meta, value: Number(sources[meta.key] ?? 0) }))
})

/** Compact sample: first levels + round milestones, so the guide stays readable. */
const sampledLevels = computed(() => {
  const levels: any[] = Array.isArray(levelGuide.value?.levels) ? levelGuide.value.levels : []
  const wanted = new Set<number>()
  for (let l = 1; l <= 12; l++) wanted.add(l)
  for (let l = 20; l <= 100; l += 10) wanted.add(l)
  for (let l = 200; l <= 1000; l += 100) wanted.add(l)
  const maxLevel = levels.reduce((acc: number, row: any) => Math.max(acc, Number(row?.level ?? 0)), 0)
  if (maxLevel > 0) wanted.add(maxLevel)
  return levels
    .filter((row: any) => wanted.has(Number(row?.level ?? -1)))
    .map((row: any) => ({
      level: Number(row?.level ?? 0),
      cumulative_xp: Number(row?.cumulative_xp ?? 0),
      level_span_xp: Number(row?.level_span_xp ?? 0),
      growth_factor: Number(row?.growth_factor ?? 0)
    }))
})

function growthLabel(value: unknown): string {
  const n = Number(value)
  if (!Number.isFinite(n) || n <= 0) return '۰'
  const fixed = n >= 10 ? n.toFixed(0) : n.toFixed(2).replace(/\.?0+$/, '')
  return fixed.replace('.', '٫')
}

function growthClass(value: unknown): string {
  const n = Number(value)
  if (!Number.isFinite(n)) return ''
  if (n >= 1.5) return 'chip-red'
  if (n >= 1.2) return 'chip-amber'
  return 'chip-green'
}

/* ─────────────────────────── code hunt (easter egg) ─────────────────────────── */

const easterEgg = ref<any>(null)
const easterEggLoading = ref(false)
const easterEggDraft = reactive({
  code: '',
  hint: '',
  limited: false,
  max_claims: 10,
  reward_xp: 0,
  reward_rp: 0
})

async function loadEasterEgg() {
  easterEggLoading.value = true
  try {
    const data = await api.get<any>(endpoints.adminArenaEasterEgg)
    easterEgg.value = data || null
    easterEggDraft.code = String(data?.code ?? '')
    easterEggDraft.hint = String(data?.hint ?? '')
    const maxClaims = Number(data?.max_claims ?? 0)
    easterEggDraft.limited = maxClaims > 0
    easterEggDraft.max_claims = maxClaims > 0 ? maxClaims : 10
    easterEggDraft.reward_xp = Number(data?.reward_xp ?? 0)
    easterEggDraft.reward_rp = Number(data?.reward_rp ?? 0)
  } catch (e: any) {
    notify(e?.message || t('خطا در دریافت تنظیمات شکارچی کد'), 'error')
  } finally {
    easterEggLoading.value = false
  }
}

/* ─────────────────────────── bad sport ─────────────────────────── */

const words = ref<any[]>([])
const wordsLoading = ref(false)
const newWord = ref('')

const incidents = ref<any[]>([])
const incidentsLoading = ref(false)
const incidentsTotal = ref(0)
const incidentsPage = ref(0)
const incidentsSize = ref(12)

async function loadWords() {
  wordsLoading.value = true
  try {
    const data = await api.get<any>(endpoints.adminArenaWords)
    words.value = Array.isArray(data?.items) ? data.items : []
  } catch (e: any) {
    notify(e?.message || t('خطا در دریافت واژه‌ها'), 'error')
  } finally {
    wordsLoading.value = false
  }
}

async function loadIncidents() {
  incidentsLoading.value = true
  try {
    const url = `${endpoints.adminArenaIncidents}?page=${incidentsPage.value}&size=${incidentsSize.value}`
    const data = await api.get<any>(url)
    incidents.value = Array.isArray(data?.items) ? data.items : []
    incidentsTotal.value = countOf(data?.total)
  } catch (e: any) {
    notify(e?.message || t('خطا در دریافت تاریخچه'), 'error')
  } finally {
    incidentsLoading.value = false
  }
}

/* ─────────────────────────── referral ─────────────────────────── */

const referralLoading = ref(false)
const referralSaved = ref(false)
const referralDraft = reactive<Record<string, number | string>>({
  'referral.discount_amount': 100000,
  'referral.xp_every_qualified': 3,
  'referral.xp_reward': 150,
  'referral.min_order_amount': 0,
  'referral.share_message': ''
})
const REFERRAL_NUMERIC_KEYS = ['referral.discount_amount', 'referral.xp_every_qualified', 'referral.xp_reward', 'referral.min_order_amount']

async function loadReferral() {
  referralLoading.value = true
  try {
    const data = await api.get<any>(endpoints.adminArenaReferral)
    const map = data || {}
    for (const key of REFERRAL_NUMERIC_KEYS) referralDraft[key] = Number(map[key] ?? 0)
    referralDraft['referral.share_message'] = String(map['referral.share_message'] ?? '')
  } catch (e: any) {
    notify(e?.message || t('خطا در دریافت تنظیمات دعوت'), 'error')
  } finally {
    referralLoading.value = false
  }
}

/* ─────────────────────────── product lookup (hints) ─────────────────────────── */

const products = ref<any[]>([])
let productsRequested = false

async function ensureProducts() {
  if (productsRequested) return
  productsRequested = true
  try {
    const data = await api.get<any>(endpoints.adminProducts({ page: 0, size: 200 }))
    products.value = Array.isArray(data?.items) ? data.items : []
  } catch {
    products.value = []
  }
}

function productValue(product: any): number {
  return Number(product?.database_id ?? product?.databaseId ?? product?.id ?? 0)
}

const productOptions = computed(() => products.value
  .map((product: any) => ({ value: productValue(product), label: String(product?.display_name || product?.displayName || product?.code || `#${productValue(product)}`) }))
  .filter((option: { value: number }) => option.value > 0))

function productHint(id: number | string | null | undefined): string {
  if (id == null || Number(id) <= 0) return ''
  const found = products.value.find((product: any) => productValue(product) === Number(id))
  return found ? String(found?.display_name || found?.displayName || found?.code || '') : ''
}

/* ─────────────────────────── actions (useAction registry) ─────────────────────────── */

const actions = reactive({
  /* badges */
  badgeSave: useAction(async () => {
    if (!badgeForm.title.trim()) { notify(t('عنوان نشان را وارد کنید.'), 'error'); return }
    if (Number(badgeForm.trigger_threshold ?? 0) < 1) { notify(t('آستانه شرط باید حداقل ۱ باشد.'), 'error'); return }
    if (badgeForm.reward_type === 'license') {
      if (badgeForm.reward_product_id == null || Number(badgeForm.reward_product_id) < 1) { notify(t('شناسه محصول لایسنس را وارد کنید.'), 'error'); return }
      if (Number(badgeForm.reward_duration_days ?? 0) < 1) { notify(t('مدت لایسنس باید حداقل ۱ روز باشد.'), 'error'); return }
    } else if (badgeForm.reward_type === 'discount_percent') {
      const percent = Number(badgeForm.reward_percent_off ?? 0)
      if (!(percent >= 1 && percent <= 100)) { notify(t('درصد تخفیف باید بین ۱ تا ۱۰۰ باشد.'), 'error'); return }
    } else if (badgeForm.reward_type === 'discount_amount') {
      if (Number(badgeForm.reward_amount_off ?? 0) < 1) { notify(t('مبلغ تخفیف باید بزرگ‌تر از صفر باشد.'), 'error'); return }
    }
    const body: Record<string, unknown> = {
      title: badgeForm.title.trim(),
      description: String(badgeForm.description || ''),
      icon_key: String(badgeForm.icon_key || 'rocket'),
      trigger_key: String(badgeForm.trigger_key || 'purchases'),
      trigger_threshold: Number(badgeForm.trigger_threshold ?? 0),
      reward_type: String(badgeForm.reward_type || 'none'),
      reward_product_id: badgeForm.reward_product_id == null ? null : Number(badgeForm.reward_product_id),
      reward_duration_days: Number(badgeForm.reward_duration_days ?? 0),
      reward_percent_off: Number(badgeForm.reward_percent_off ?? 0),
      reward_amount_off: Number(badgeForm.reward_amount_off ?? 0),
      sort_order: Number(badgeForm.sort_order ?? 0),
      active: badgeForm.active
    }
    try {
      if (editingBadge.value) {
        await api.put(endpoints.adminArenaBadge(rowId(editingBadge.value)), body)
        notify(t('نشان به‌روزرسانی شد.'))
      } else {
        await api.post(endpoints.adminArenaBadges, body)
        notify(t('نشان ساخته شد.'))
      }
      badgeModalOpen.value = false
      editingBadge.value = null
      await loadBadges()
    } catch (e: any) {
      notify(e?.message || t('خطا در ذخیره نشان'), 'error')
    }
  }),
  badgeDelete: useAction(async (badge: any) => {
    const ok = await askConfirm(`${t('نشان')} «${badge?.title || badge?.badge_key || ''}» ${t('برای همیشه حذف شود؟')}`)
    if (!ok) return
    try {
      await api.delete(endpoints.adminArenaBadge(rowId(badge)))
      notify(t('نشان حذف شد.'))
      await loadBadges()
    } catch (e: any) {
      notify(e?.message || t('خطا در حذف نشان'), 'error')
    }
  }),
  badgeToggle: useAction(async (payload: { badge: any; active: boolean }) => {
    const badge = payload.badge
    try {
      await api.put(endpoints.adminArenaBadge(rowId(badge)), {
        title: String(badge.title || ''),
        description: String(badge.description || ''),
        icon_key: String(badge.icon_key || 'rocket'),
        trigger_key: String(badge.trigger_key || 'purchases'),
        trigger_threshold: Number(badge.trigger_threshold ?? 0),
        reward_type: String(badge.reward_type || 'none'),
        reward_product_id: badge.reward_product_id == null ? null : Number(badge.reward_product_id),
        reward_duration_days: Number(badge.reward_duration_days ?? 0),
        reward_percent_off: Number(badge.reward_percent_off ?? 0),
        reward_amount_off: Number(badge.reward_amount_off ?? 0),
        sort_order: Number(badge.sort_order ?? 0),
        active: payload.active
      })
      badge.active = payload.active
      notify(payload.active ? t('نشان فعال شد.') : t('نشان غیرفعال شد.'))
    } catch (e: any) {
      notify(e?.message || t('خطا در تغییر وضعیت نشان'), 'error')
    }
  }),

  /* rewards */
  rewardSave: useAction(async () => {
    if (!rewardForm.title.trim()) { notify(t('عنوان جایزه را وارد کنید.'), 'error'); return }
    const keyStr = String(rewardForm.rule_key ?? '').trim()
    if (rewardForm.rule_type === 'level') {
      if (!Number.isFinite(Number(keyStr)) || Number(keyStr) < 2) { notify(t('شماره لول باید ۲ یا بیشتر باشد.'), 'error'); return }
    } else if (rewardForm.rule_type === 'rank') {
      const rank = Number(keyStr)
      if (!(rank >= 2 && rank <= 7)) { notify(t('رنک را بین ۲ تا ۷ انتخاب کنید.'), 'error'); return }
    } else if (!keyStr) {
      notify(t('کلید نشان را وارد کنید.'), 'error')
      return
    }
    if (rewardForm.grant_type === 'license') {
      if (rewardForm.product_id == null || Number(rewardForm.product_id) < 1) { notify(t('شناسه محصول لایسنس را وارد کنید.'), 'error'); return }
      if (Number(rewardForm.duration_days ?? 0) < 1) { notify(t('مدت لایسنس باید حداقل ۱ روز باشد.'), 'error'); return }
      if (Number(rewardForm.seat_quantity ?? 0) < 1) { notify(t('تعداد صندلی باید حداقل ۱ باشد.'), 'error'); return }
    } else if (rewardForm.grant_type === 'discount_percent') {
      const percent = Number(rewardForm.percent_off ?? 0)
      if (!(percent >= 1 && percent <= 100)) { notify(t('درصد تخفیف باید بین ۱ تا ۱۰۰ باشد.'), 'error'); return }
    } else if (rewardForm.grant_type === 'discount_amount') {
      if (Number(rewardForm.amount_off ?? 0) < 1) { notify(t('مبلغ تخفیف باید بزرگ‌تر از صفر باشد.'), 'error'); return }
    }
    let featuresJson: string | null = null
    const rawFeatures = String(rewardForm.features_text || '').trim()
    if (rawFeatures) {
      try {
        const parsed = JSON.parse(rawFeatures)
        if (!Array.isArray(parsed)) throw new Error('not-an-array')
        featuresJson = JSON.stringify(parsed)
      } catch {
        notify(t('امکانات لایسنس باید یک آرایه JSON معتبر باشد؛ مثل ["hwid_reset", "beta_access"]'), 'error')
        return
      }
    }
    const body = buildRewardBody({
      rule_type: rewardForm.rule_type,
      rule_key: keyStr,
      title: rewardForm.title,
      grant_type: rewardForm.grant_type,
      product_id: rewardForm.product_id,
      duration_days: rewardForm.duration_days,
      seat_quantity: rewardForm.seat_quantity,
      features_json: featuresJson,
      percent_off: rewardForm.percent_off,
      amount_off: rewardForm.amount_off,
      code_valid_days: rewardForm.code_valid_days,
      active: rewardForm.active
    }, rewardForm.active)
    try {
      if (editingReward.value) {
        await api.put(endpoints.adminArenaReward(rowId(editingReward.value)), body)
        notify(t('جایزه به‌روزرسانی شد.'))
      } else {
        await api.post(endpoints.adminArenaRewards, body)
        notify(t('جایزه ساخته شد.'))
      }
      rewardModalOpen.value = false
      editingReward.value = null
      await loadRewards()
    } catch (e: any) {
      notify(e?.message || t('خطا در ذخیره جایزه'), 'error')
    }
  }),
  rewardDelete: useAction(async (reward: any) => {
    const ok = await askConfirm(`${t('قانون جایزه')} «${reward?.title || ''}» ${t('برای همیشه حذف شود؟')}`)
    if (!ok) return
    try {
      await api.delete(endpoints.adminArenaReward(rowId(reward)))
      notify(t('قانون جایزه حذف شد.'))
      await loadRewards()
    } catch (e: any) {
      notify(e?.message || t('خطا در حذف جایزه'), 'error')
    }
  }),
  rewardToggle: useAction(async (payload: { reward: any; active: boolean }) => {
    const reward = payload.reward
    try {
      await api.put(endpoints.adminArenaReward(rowId(reward)), buildRewardBody(reward, payload.active))
      reward.active = payload.active
      notify(payload.active ? t('جایزه فعال شد.') : t('جایزه غیرفعال شد.'))
    } catch (e: any) {
      notify(e?.message || t('خطا در تغییر وضعیت جایزه'), 'error')
    }
  }),

  /* tasks */
  taskSave: useAction(async () => {
    if (!taskForm.title.trim()) { notify(t('عنوان تسک را وارد کنید.'), 'error'); return }
    const key = String(taskForm.task_key || '').trim()
    if (!/^[a-z0-9][a-z0-9_-]*$/.test(key)) { notify(t('کلید تسک فقط می‌تواند حروف کوچک، عدد و خط تیره باشد.'), 'error'); return }
    if (Number(taskForm.target_count ?? 0) < 1) { notify(t('هدف تسک باید حداقل ۱ باشد.'), 'error'); return }
    try {
      const body = buildTaskBody(taskForm, taskForm.active)
      if (editingTask.value) {
        await api.put(endpoints.adminArenaTask(rowId(editingTask.value)), body)
        notify(t('تسک به‌روزرسانی شد.'))
      } else {
        await api.post(endpoints.adminArenaTasks, body)
        notify(t('تسک ساخته شد.'))
      }
      taskModalOpen.value = false
      editingTask.value = null
      await loadTasks()
    } catch (e: any) {
      notify(e?.message || t('خطا در ذخیره تسک'), 'error')
    }
  }),
  taskDelete: useAction(async (task: any) => {
    const ok = await askConfirm(`${t('تسک')} «${task?.title || ''}» ${t('برای همیشه حذف شود؟')}`)
    if (!ok) return
    try {
      await api.delete(endpoints.adminArenaTask(rowId(task)))
      notify(t('تسک حذف شد.'))
      await loadTasks()
    } catch (e: any) {
      notify(e?.message || t('خطا در حذف تسک'), 'error')
    }
  }),
  taskToggle: useAction(async (payload: { task: any; active: boolean }) => {
    const task = payload.task
    try {
      await api.put(endpoints.adminArenaTask(rowId(task)), buildTaskBody(task, payload.active))
      task.active = payload.active
      notify(payload.active ? t('تسک فعال شد.') : t('تسک غیرفعال شد.'))
    } catch (e: any) {
      notify(e?.message || t('خطا در تغییر وضعیت تسک'), 'error')
    }
  }),

  /* bad sport */
  wordAdd: useAction(async () => {
    const word = String(newWord.value || '').trim()
    if (!word) { notify(t('واژه را وارد کنید.'), 'error'); return }
    try {
      await api.post(endpoints.adminArenaWords, { word })
      newWord.value = ''
      notify(t('واژه به فهرست اضافه شد.'))
      await loadWords()
    } catch (e: any) {
      notify(e?.message || t('خطا در افزودن واژه'), 'error')
    }
  }),
  wordDelete: useAction(async (word: any) => {
    const ok = await askConfirm(`${t('واژه')} «${word?.word || ''}» ${t('از فهرست حذف شود؟')}`)
    if (!ok) return
    try {
      await api.delete(endpoints.adminArenaWord(rowId(word)))
      notify(t('واژه حذف شد.'))
      await loadWords()
    } catch (e: any) {
      notify(e?.message || t('خطا در حذف واژه'), 'error')
    }
  }),

  /* code hunt (easter egg) */
  easterEggSave: useAction(async () => {
    if (!easterEggDraft.code.trim()) { notify(t('کد مخفی را وارد کنید.'), 'error'); return }
    const body: Record<string, unknown> = {
      code: easterEggDraft.code.trim(),
      hint: String(easterEggDraft.hint || '').trim(),
      max_claims: easterEggDraft.limited ? Math.max(1, Math.round(Number(easterEggDraft.max_claims) || 1)) : 0,
      reward_xp: Math.max(0, Math.round(Number(easterEggDraft.reward_xp) || 0)),
      reward_rp: Math.max(0, Math.round(Number(easterEggDraft.reward_rp) || 0))
    }
    try {
      const data = await api.put<any>(endpoints.adminArenaEasterEgg, body)
      easterEgg.value = data || easterEgg.value
      notify(t('تنظیمات شکارچی کد ذخیره شد.'))
      await loadEasterEgg()
    } catch (e: any) {
      notify(e?.message || t('خطا در ذخیره تنظیمات شکارچی کد'), 'error')
    }
  }),

  /* referral */
  referralSave: useAction(async () => {
    try {
      await api.put(endpoints.adminArenaReferral, { ...referralDraft })
      notify(t('تنظیمات دعوت ذخیره شد.'))
      referralSaved.value = true
      window.setTimeout(() => { referralSaved.value = false }, 2600)
      await loadReferral()
    } catch (e: any) {
      notify(e?.message || t('خطا در ذخیره تنظیمات دعوت'), 'error')
    }
  }),

  /* engine setting groups — each PUTs only its own keys (no cross-group overwrite) */
  saveCurve: useAction(() => persistSettingGroup('curve')),
  saveRanks: useAction(() => persistSettingGroup('ranks')),
  saveXp: useAction(() => persistSettingGroup('xp')),
  saveRp: useAction(() => persistSettingGroup('rp')),
  saveUnlocks: useAction(() => persistSettingGroup('unlocks')),
  saveCommunity: useAction(() => persistSettingGroup('community')),
  saveTexts: useAction(() => persistSettingGroup('texts'))
})

/* ─────────────────────────── lifecycle ─────────────────────────── */

onMounted(() => {
  loadedTabs.overview = true
  void loadOverview()
})
</script>

<style scoped>
.admin-arena-view{min-width:0}

/* tabs */
.segmented.arena-tabs{display:flex;flex-wrap:wrap;width:100%}

/* toolbars & skeletons */
.arena-toolbar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.skel-stack{display:grid;gap:9px}
.skel-row{height:54px;border-radius:12px}
.stat-skel{height:92px;border-radius:17px}

/* overview */
.arena-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px}
.panel-heading{display:flex;align-items:center;justify-content:space-between;gap:14px;margin-bottom:15px;flex-wrap:wrap}
.panel-heading h2{margin:6px 0 0;font-size:16px;color:#eef3ea}
.panel-heading p{margin:5px 0 0;color:#8b98a9;font-size:10px;line-height:1.9}
.panel-heading .eyebrow{color:#c8f169;font-size:9px;font-weight:900;letter-spacing:.18em}
.dist-list{display:grid;gap:11px}
.dist-row{display:grid;grid-template-columns:110px 1fr 130px;gap:12px;align-items:center}
.dist-row .dist-crest{width:44px;height:44px}
.dist-track{height:12px;border-radius:999px;background:rgba(255,255,255,.05);border:1px solid rgba(177,199,220,.12);overflow:hidden}
.dist-track i{display:block;height:100%;border-radius:999px;transition:width .5s ease}
.dist-count{font-size:11px;font-weight:850;color:#c9d2df;text-align:left;white-space:nowrap}
.dist-count small{color:#697789;font-weight:600;font-size:9px}

/* tables */
.arena-table{min-width:940px}
.tasks-table{min-width:980px}
.incidents-table-wrap{padding:0;border:0;background:transparent;box-shadow:none}
.incidents-table{min-width:760px}
tr.row-muted td{opacity:.5}
.stack-cell{display:grid;gap:4px;justify-items:start}
.cell-title{color:#eef3ea;font-size:11.5px;font-weight:800}
.cell-sub{display:block;color:#697789;font-size:8.5px;line-height:1.7}
.reason-cell{max-width:280px;font-size:10.5px;color:#b9c3d2}
.row-actions{display:flex;gap:6px}
.row-danger:hover{color:#ed929d;border-color:rgba(237,146,157,.35)}
.grant-text{color:#c9d2df;font-size:10.5px;font-weight:700}
.grant-text.is-none{color:#697789;font-weight:600}
.xp-pill,.rp-pill{display:inline-block;min-width:34px;padding:3px 8px;border-radius:8px;font-size:10px;font-weight:850;direction:ltr;text-align:center}
.xp-pill{background:rgba(200,241,105,.1);color:#d9f49d;border:1px solid rgba(200,241,105,.22)}
.rp-pill{background:rgba(175,139,250,.1);color:#cbb6fd;border:1px solid rgba(175,139,250,.24)}

/* badges */
.badge-cell{display:flex;align-items:center;gap:11px;min-width:210px}
.badge-ico{display:grid;place-items:center;flex:none;width:34px;height:34px;border-radius:11px;border:1px solid rgba(200,241,105,.28);background:rgba(200,241,105,.08);color:#c8f169}
.badge-copy b{display:block;color:#eef3ea;font-size:11.5px}
.badge-copy small{display:block;color:#7d8ea1;font-size:9px;max-width:250px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.icon-pick-row{display:flex;align-items:center;gap:9px}
.icon-pick-row .badge-ico{width:38px;height:38px}

/* engine settings */
.engine-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(330px,1fr));gap:14px;align-items:start}
.engine-card{padding:20px;display:grid;gap:11px}
.engine-card-wide{grid-column:1/-1}
.setting-row{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:10px 13px;border:1px solid rgba(190,205,225,.12);border-radius:11px;background:rgba(255,255,255,.02)}
.setting-copy{display:grid;gap:3px;min-width:0;flex:1}
.setting-copy b{color:#dfe7f1;font-size:11px;font-weight:800;line-height:1.7}
.setting-copy small{color:#71809a;font-size:9px;line-height:1.7}
.mono-key{font-family:ui-monospace,monospace;direction:ltr;text-align:right;color:#5d6b7d!important;letter-spacing:.4px}
.setting-input{width:130px;text-align:center;min-height:38px;flex:none}
.rank-fields-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:9px}
.engine-card-footer{display:flex;align-items:center;justify-content:flex-end;gap:10px;margin-top:3px}
.save-flash{animation:saveFlash 2.5s ease forwards}
@keyframes saveFlash{0%{opacity:0;transform:translateY(3px)}12%{opacity:1;transform:none}78%{opacity:1}100%{opacity:0}}
.ladder-preview{display:grid;gap:8px;margin-top:5px;padding:13px;border:1px dashed rgba(177,199,220,.18);border-radius:13px;background:rgba(255,255,255,.015)}
.ladder-row{display:grid;grid-template-columns:96px 1fr 108px;gap:11px;align-items:center}
.ladder-row .ladder-crest{width:52px;height:52px}
.ladder-track{height:9px;border-radius:999px;background:rgba(255,255,255,.05);overflow:hidden}
.ladder-track i{display:block;height:100%;border-radius:999px;transition:width .4s ease}
.ladder-rp{font-size:9.5px;color:#8fa0b3;font-weight:750;text-align:left;direction:ltr;white-space:nowrap}

/* level guide + code hunt */
.guide-note{padding:12px 14px;border:1px dashed rgba(200,241,105,.3);border-radius:12px;background:rgba(200,241,105,.04)}
.guide-note p{margin:0;color:#b9c3d2;font-size:10.5px;line-height:2.1}
.guide-sources{display:flex;flex-wrap:wrap;gap:7px}
.guide-sources .chip{gap:6px}
.src-xp{color:#d9f49d;font-weight:900}
.guide-table-wrap{border:1px solid var(--line);border-radius:13px;padding:0;background:transparent;box-shadow:none}
.guide-scroll{max-height:340px;overflow:auto}
.guide-scroll .data-table thead th{position:sticky;top:0;z-index:2;background:#131a26}
.guide-table{min-width:520px}
.lv-badge{color:#c8f169;font-weight:900}
.num-cell{direction:ltr;text-align:left;font-variant-numeric:tabular-nums}
.claimed-chip{gap:6px;flex:none}
.hunt-limited-row{display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding:11px 13px;border:1px solid rgba(190,205,225,.12);border-radius:11px;background:rgba(255,255,255,.02)}
.hunt-count{width:110px;text-align:center}

/* bad sport */
.word-add-row{display:flex;gap:9px;margin-bottom:14px}
.word-add-row .form-control{flex:1}
.word-cloud{display:flex;flex-wrap:wrap;gap:8px}
.word-chip{display:inline-flex;align-items:center;gap:7px;padding:6px 8px 6px 12px;border:1px solid rgba(237,146,157,.3);border-radius:999px;background:rgba(237,146,157,.08);color:#f4b3bb;font-size:10.5px;font-weight:750}
.word-chip button{display:grid;place-items:center;width:18px;height:18px;border:0;border-radius:6px;background:rgba(237,146,157,.16);color:#f4b3bb;cursor:pointer;transition:.15s}
.word-chip button:hover{background:#ed929d;color:#16101b}
.escalade-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.escalade-step{flex:1;min-width:160px;display:grid;gap:6px;justify-items:start;padding:14px 15px;border:1px solid rgba(190,205,225,.12);border-radius:13px;background:rgba(255,255,255,.02)}
.escalade-step b{color:#e8eef7;font-size:11.5px}
.escalade-step small{color:#8b98a9;font-size:9px;line-height:1.8}
.escalade-step.amber svg{color:#e7bd7a}
.escalade-step.cyan svg{color:#8ed6e7}
.escalade-step.violet svg{color:#af8bfa}
.escalade-step.red svg{color:#ed929d}
.escalade-arrow{flex:none;color:#5d6b7d}

/* referral */
.referral-panel{padding:20px}
.referral-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px}
.referral-grid .form-field.full{grid-column:1/-1}

/* modals */
.modal-switch-row{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:11px 13px;border:1px solid rgba(190,205,225,.12);border-radius:11px;background:rgba(255,255,255,.02)}
.modal-switch-row b{color:#dfe7f1;font-size:11px}
.modal-switch-row small{display:block;color:#7d8ea1;font-size:9px;line-height:1.7}
.mono-input{font-family:ui-monospace,monospace;direction:ltr}
.license-box{display:grid;gap:13px;padding:14px;border:1px solid rgba(200,241,105,.18);border-radius:13px;background:rgba(200,241,105,.035)}
.license-box .eyebrow{color:#c8f169}

@media (max-width:760px){
  .dist-row{grid-template-columns:56px 1fr 88px;gap:8px}
  .dist-row .dist-crest{width:34px;height:34px}
  .ladder-row{grid-template-columns:64px 1fr 86px;gap:8px}
  .ladder-row .ladder-crest{width:40px;height:40px}
  .escalade-arrow{display:none}
  .escalade-step{min-width:100%}
  .setting-row{flex-wrap:wrap}
  .setting-input{width:110px}
  .word-add-row{flex-direction:column}
  .incidents-table-wrap{padding:0}
}

/* stacked-card fallback for the incidents list on phones */
@media (max-width:720px){
  .incidents-table{min-width:0}
  .incidents-table-wrap .incidents-table thead{display:none}
  .incidents-table-wrap .incidents-table,
  .incidents-table-wrap tbody{display:block;width:100%}
  .incidents-table-wrap tbody tr{display:block;margin:0 0 9px;padding:10px 12px;border:1px solid rgba(190,205,225,.14);border-radius:12px;background:rgba(255,255,255,.02)}
  .incidents-table-wrap tbody tr:last-child{margin-bottom:0}
  .incidents-table-wrap td{display:flex;align-items:baseline;justify-content:space-between;gap:12px;padding:4px 2px;border:0}
  .incidents-table-wrap td::before{content:attr(data-label);flex:none;color:#7d8ea1;font-size:8.5px;font-weight:800;font-family:ui-monospace,monospace;direction:ltr}
  .reason-cell{max-width:none}
}
</style>
