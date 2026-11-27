<template>
  <div class="view-stack">
    <div class="page-heading-row">
      <div>
        <span class="eyebrow">PRODUCT OPERATIONS</span>
        <h1>{{ $t('محصولات و انتشارها') }}</h1>
        <p>{{ $t('کاتالوگ محصولات، رسانه‌ها و بسته‌های انتشار را مدیریت کنید.') }}</p>
      </div>
      <button v-if="canWrite" class="btn btn-primary" @click="openEditor()">
        <Plus :size="16" />
        {{ $t('محصول جدید') }}
      </button>
    </div>

    <div class="search-toolbar">
      <div class="search-field">
        <Search :size="15" />
        <input v-model="q" :placeholder="$t('جستجو بر اساس نام یا کد محصول')" />
      </div>
      <AppSelect
        v-model="statusFilter"
        :options="statusOptions"
        size="sm"
        :searchable="false"
        :clearable="false"
      />
      <AppSelect
        v-model="categoryFilter"
        :options="categoryOptions"
        size="sm"
        clearable
        :placeholder="$t('همه بازی\u200cها')"
        :search-placeholder="$t('جستجوی بازی')"
      />
      <span class="toolbar-divider"></span>
      <button class="btn btn-outline btn-sm" :disabled="loading" @click="load">
        <RefreshCw :size="14" />
        {{ $t('بروزرسانی') }}
      </button>
    </div>

    <div v-if="loading" class="product-grid" :aria-label="$t('در حال بارگذاری محصولات...')">
      <div v-for="i in 6" :key="`sk-${i}`" class="entity-card product-skeleton" aria-hidden="true">
        <span class="rl-skeleton product-skel-banner"></span>
        <div class="product-skel-body">
          <span class="rl-skeleton product-skel-line"></span>
          <span class="rl-skeleton product-skel-line short"></span>
        </div>
      </div>
    </div>

    <div v-else-if="items.length" class="product-grid">
      <article
        v-for="p in items"
        :key="p.database_id || p.id"
        class="entity-card"
        :class="{ 'card-menu-open': openMenuId === cardKey(p) }"
      >
        <div class="entity-card-banner">
          <button
            v-if="canWrite"
            type="button"
            class="banner-edit-hit"
            :aria-label="$t('ویرایش محصول')"
            @click="openEditor(p)"
          >
            <img v-if="p.banner_url" :src="p.banner_url" :alt="p.display_name" />
            <span v-else class="banner-fallback">
              <Gamepad2 :size="42" :stroke-width="1.3" />
            </span>
            <span class="banner-edit-veil"></span>
            <span class="banner-edit-hint"><Pencil :size="13" /> {{ $t('ویرایش') }}</span>
          </button>
          <template v-else>
            <img v-if="p.banner_url" :src="p.banner_url" :alt="p.display_name" />
            <div v-else class="banner-fallback">
              <Gamepad2 :size="42" :stroke-width="1.3" />
            </div>
          </template>
          <div class="entity-card-banner-gradient"></div>
        </div>
        <div class="entity-card-head">
          <div class="entity-card-logo">
            <img v-if="p.icon_url" :src="p.icon_url" :alt="p.display_name" />
            <span v-else>{{ initials(p.display_name) }}</span>
          </div>
          <div class="entity-card-title">
            <h3>{{ p.display_name }}</h3>
            <div class="card-title-meta">
              <span class="card-code">{{ p.id }}</span>
              <span v-if="p.database_id != null" class="card-db-id" :title="$t('شناسه دیتابیسی محصول')">#{{ p.database_id }}</span>
            </div>
          </div>
        </div>
        <div class="entity-card-body">
          <span
            v-if="p.category"
            class="game-chip"
            :style="{ '--game-color': p.category.accent_color || undefined }"
          >
            <span class="game-dot"></span>
            {{ p.category.name_fa || p.category.name_en }}
          </span>
          <span v-else class="chip">{{ $t('بدون بازی') }}</span>
          <span class="status-pill" :class="p.status === 'active' ? 'status-active' : 'status-hidden'">
            <i></i>
            {{ p.status === 'active' ? $t('فعال') : $t('آرشیوشده') }}
          </span>
        </div>
        <p class="entity-card-desc">{{ p.description || $t('بدون توضیحات') }}</p>
        <div class="entity-card-foot">
          <div class="foot-metrics">
            <span>{{ $t('پلن\u200cها') }} <b>{{ planCount(p) }}</b></span>
            <span>{{ $t('آخرین نسخه') }} <b class="foot-version">{{ latestVersion(p) || '—' }}</b></span>
          </div>
          <div class="entity-card-actions">
            <button v-if="canWrite" class="btn btn-outline btn-xs" @click="openEditor(p)">
              <Pencil :size="13" />
              {{ $t('ویرایش') }}
            </button>
            <div class="card-menu" :class="{ open: openMenuId === cardKey(p) }">
              <button
                type="button"
                class="btn btn-quiet btn-xs card-menu-trigger"
                :aria-label="$t('عملیات بیشتر')"
                :aria-expanded="openMenuId === cardKey(p)"
                @click.stop="toggleCardMenu(p)"
              >
                <MoreVertical :size="14" />
              </button>
              <div v-if="openMenuId === cardKey(p)" class="card-menu-pop" role="menu">
                <button type="button" class="card-menu-item" role="menuitem" @click="closeCardMenu(); openStoryEditor(p)">
                  <FileText :size="14" />
                  {{ $t('توضیحات و داستان') }}
                </button>
                <button type="button" class="card-menu-item" role="menuitem" @click="closeCardMenu(); openProductViewers(p)">
                  <Radio :size="14" />
                  {{ $t('کاربران آنلاین') }}
                </button>
                <button type="button" class="card-menu-item" role="menuitem" @click="closeCardMenu(); openReleases(p)">
                  <GitBranch :size="14" />
                  {{ $t('نسخه\u200cها') }}
                </button>
                <button v-if="canWrite" type="button" class="card-menu-item" role="menuitem" @click="closeCardMenu(); toggleArchive(p)">
                  <Archive :size="14" />
                  {{ p.status === 'active' ? $t('آرشیو') : $t('بازیابی') }}
                </button>
                <button v-if="canWrite" type="button" class="card-menu-item danger" role="menuitem" @click="closeCardMenu(); deleteProduct(p)">
                  <Trash2 :size="14" />
                  {{ $t('حذف') }}
                </button>
              </div>
            </div>
          </div>
        </div>
      </article>
    </div>

    <div v-else class="empty-inline">{{ $t('محصولی یافت نشد. فیلترها را تغییر دهید یا محصول جدیدی بسازید.') }}</div>

    <AppPagination
      v-if="!loading && total > 0"
      :page="page"
      :size="size"
      :total="total"
      @update:page="onPage"
      @update:size="onSize"
    />

    <!-- Product editor -->
    <AppModal
      :open="editorOpen"
      :title="editing ? $t('ویرایش محصول') : $t('محصول جدید')"
      :subtitle="editing ? String(editing.id) : $t('کد، نام و بازی محصول را تعیین کنید.')"
      :width="640"
      @close="editorOpen = false"
    >
      <div class="form-grid">
        <div class="form-section-title full">{{ $t('اطلاعات پایه') }}</div>
        <div v-if="!editing" class="form-field">
          <label>{{ $t('کد محصول') }} <span class="required">*</span></label>
          <input v-model.trim="form.code" class="form-control" dir="ltr" placeholder="rayler_prime" />
          <span class="form-hint">{{ $t('کد یکتا با حروف انگلیسی، عدد یا خط تیره (بدون فاصله).') }}</span>
        </div>
        <div class="form-field">
          <label>{{ $t('نام نمایشی') }} <span class="required">*</span></label>
          <input v-model.trim="form.displayName" class="form-control" maxlength="128" />
        </div>
        <div class="form-field full">
          <label>{{ $t('بازی (دسته\u200cبندی)') }}</label>
          <AppSelect
            v-model="form.categoryId"
            :options="categorySelectOptions"
            clearable
            :placeholder="$t('انتخاب بازی')"
            :search-placeholder="$t('جستجوی بازی')"
          />
          <span class="form-hint">{{ $t('تغییر بازی از طریق همین فیلد و با یک درخواست جداگانه اعمال می\u200cشود.') }}</span>
        </div>
        <div class="form-field full">
          <label>{{ $t('توضیح کوتاه (کارت محصول) — حداکثر ۲۰ کاراکتر') }}</label>
          <textarea v-model.trim="form.description" class="form-control" rows="2" maxlength="20"></textarea>
          <span class="form-hint desc-counter">{{ form.description.length }}/۲۰</span>
          <span class="form-hint">{{ $t('توضیح کامل محصول در ویرایشگر صفحه آموزش محصول مدیریت می‌شود.') }}</span>
        </div>
        <div class="form-field full">
          <label>{{ $t('فیچرهای نسخه trial') }}</label>
          <input v-model.trim="form.trialFeatures" class="form-control" :placeholder="$t('با کاما جدا کنید؛ خالی = دسترسی کامل')" />
          <span class="form-hint">{{ $t('فیچرهایی که لایسنس trial این محصول ارائه می‌دهد؛ مثال: recoil, rapid, hold_rapid — خالی بودن یعنی دسترسی کامل.') }}</span>
        </div>

        <div class="form-field full dev-field">
          <label>{{ $t('توسعه‌دهندگان محصول') }}</label>
          <div class="dev-add-row">
            <div class="dev-input-wrap">
              <Search v-if="!developerSearching" :size="14"/>
              <Loader2 v-else :size="14" class="spin"/>
              <input
                v-model.trim="developerInput"
                class="form-control"
                :placeholder="$t('یوزرنیم حساب یا نام توسعه‌دهنده')"
                @input="searchAccounts"
                @keydown.enter.prevent="addAccountDeveloper"
              />
              <ul v-if="developerSuggestions.length" class="dev-suggestions">
                <li v-for="user in developerSuggestions" :key="String(user.id || user.user_id)" type="button" @click="pickAccountSuggestion(user)">
                  <span class="dev-suggest-avatar"><img v-if="user.avatarUrl || user.avatar_url" :src="String(user.avatarUrl || user.avatar_url)" alt=""><b v-else>{{ String(user.username || 'U').slice(0,1).toUpperCase() }}</b></span>
                  <span class="dev-suggest-meta"><b>{{ user.username }}</b><small>{{ user.displayName || user.display_name || user.username }}</small></span>
                </li>
              </ul>
            </div>
            <button type="button" class="btn btn-outline btn-sm" :disabled="!developerInput" @click="addAccountDeveloper">
              <AtSign :size="14"/> {{ $t('افزودن حساب واقعی') }}
            </button>
            <button type="button" class="btn btn-quiet btn-sm" :disabled="!developerInput" @click="addPlainDeveloper">
              <UserRound :size="14"/> {{ $t('افزودن فقط با نام') }}
            </button>
          </div>
          <div v-if="developerRows.length" class="dev-chip-list">
            <span v-for="(dev, index) in developerRows" :key="`${dev.username || dev.name}-${index}`" class="dev-chip" :class="{ account: dev.hasAccount }">
              <AtSign v-if="dev.hasAccount" :size="12"/>
              <UserRound v-else :size="12"/>
              <b>{{ dev.name }}</b>
              <small v-if="dev.hasAccount" dir="ltr">{{ dev.username }}</small>
              <button type="button" class="dev-chip-remove" :title="$t('حذف')" @click="developerRows.splice(index, 1)"><Trash2 :size="11"/></button>
            </span>
          </div>
          <span class="form-hint">{{ $t('توسعه‌دهنده با حساب واقعی در صفحه محصول به پروفایلش لینک می‌شود؛ توسعه‌دهنده بدون حساب فقط به‌صورت نام نمایش داده می‌شود.') }}</span>
        </div>

        <div class="form-section-title full">{{ $t('رسانه‌های محصول') }}</div>

        <div class="form-field">
          <label>{{ $t('آیکون محصول') }}</label>
          <AppFileInput v-model="iconFile" compact accept="image/png,image/jpeg" :placeholder="$t('PNG یا JPEG')" />
          <span class="form-hint">{{ $t('مربعی و حداقل ۲۵۶ پیکسل توصیه می\u200cشود.') }}</span>
        </div>
        <div class="form-field">
          <label>{{ $t('بنر هدر محصول') }}</label>
          <div class="banner-picker">
            <button type="button" class="banner-pick" :class="{selected: !formBanner && !editing?.banner_url}" @click="pickBanner(null)">{{ $t('بدون بنر') }}</button>
            <button v-for="b in bannerCatalog" :key="b.key" type="button" class="banner-pick art" :class="[`bg-banner-${b.key}`, {selected: formBanner === `catalog:${b.key}`} ]" @click="pickBanner(`catalog:${b.key}`)">
              <span>{{ b.key }}</span>
            </button>
          </div>
          <AppFileInput v-model="bannerFile" compact accept="image/png,image/jpeg" :placeholder="$t('آپلود بنر اختصاصی (PNG)')" />
          <span class="form-hint">{{ $t('بنرهای پیش‌فرض همان بنرهای پروفایل هستند؛ برای بنر اختصاصی تصویر آپلود کنید.') }}</span>
          <button
            v-if="editing?.banner_url && !formBanner"
            class="btn btn-quiet btn-xs remove-banner"
            type="button"
            :disabled="savingProduct"
            @click="removeBanner"
          >
            <Trash2 :size="13" />
            {{ $t('حذف بنر فعلی') }}
          </button>
        </div>
      </div>
      <template #footer>
        <button class="btn btn-quiet" @click="editorOpen = false">{{ $t('انصراف') }}</button>
        <button class="btn btn-primary" :disabled="savingProduct" @click="runSaveProduct">
          <InlineLoader v-if="savingProduct" :px="13" />
          {{ savingProduct ? $t('در حال ذخیره...') : $t('ذخیره محصول') }}
        </button>
      </template>
    </AppModal>

    <!-- Releases panel -->
    <AppModal
      :open="releasesOpen"
      :title="$t('نسخه\u200cهای محصول')"
      :subtitle="releasesTarget ? `${releasesTarget.display_name} · ${releasesTarget.id}` : ''"
      :width="760"
      @close="releasesOpen = false"
    >
      <div v-if="releasesLoading" class="modal-skeleton" :aria-label="$t('در حال دریافت نسخه\u200cها...')">
        <span v-for="i in 3" :key="`rsk-${i}`" class="rl-skeleton modal-skel-row"></span>
      </div>
      <div v-else-if="releases.length" class="table-panel modal-table">
        <table class="data-table">
          <thead>
            <tr>
              <th>{{ $t('نسخه') }}</th>
              <th>{{ $t('کانال') }}</th>
              <th>{{ $t('وضعیت') }}</th>
              <th>{{ $t('هم\u200cزمان') }}</th>
              <th>{{ $t('حجم') }}</th>
              <th>{{ $t('حداقل لانچر') }}</th>
              <th>{{ $t('انتشار') }}</th>
              <th>{{ $t('ایجاد') }}</th>
              <th>{{ $t('عملیات') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="r in releases" :key="r.id">
              <td><span class="release-version">{{ r.version }}</span></td>
              <td><span class="chip" :class="r.channel === 'beta' ? 'chip-cyan' : 'chip-accent'">{{ r.channel }}</span></td>
              <td><span class="status-pill" :class="`status-${r.status}`"><i></i>{{ releaseStatusLabel(r.status) }}</span></td>
              <td>
                <span class="chip chip-green" :title="$t('کاربران هم\u200cزمان')">
                  <span class="chip-dot pulse"></span>
                  {{ r.active_users ?? 0 }}
                </span>
              </td>
              <td>{{ formatBytes(r.size_bytes) }}</td>
              <td><span class="release-mono">{{ r.min_launcher_version || '—' }}</span></td>
              <td>{{ r.published_at ? formatDate(r.published_at) : '—' }}</td>
              <td>{{ formatDate(r.created_at) }}</td>
              <td>
                <div class="cell-actions">
                  <button class="btn btn-outline btn-xs" @click="openReleaseViewers(r)">
                    <Users :size="13" />
                    {{ $t('مشاهده کاربران') }}
                  </button>
                  <button v-if="auth.isSuperuser && r.status === 'draft'" class="btn btn-primary btn-xs" @click="changeReleaseStatus(r, 'published')">
                    <UploadCloud :size="13" />
                    {{ $t('انتشار') }}
                  </button>
                  <template v-else-if="auth.isSuperuser && r.status === 'published'">
                    <button class="btn btn-outline btn-xs" @click="changeReleaseStatus(r, 'withdrawn')">{{ $t('لغو انتشار') }}</button>
                    <button class="btn btn-outline btn-xs" @click="changeReleaseStatus(r, 'deprecated')">{{ $t('منسوخ') }}</button>
                  </template>
                  <button v-else-if="auth.isSuperuser" class="btn btn-primary btn-xs" @click="changeReleaseStatus(r, 'published')">
                    <RotateCcw :size="13" />
                    {{ $t('انتشار مجدد') }}
                  </button>
                  <button v-if="auth.isSuperuser" class="btn btn-outline btn-xs danger-btn" @click="deleteRelease(r)">
                    <Trash2 :size="13" />
                    {{ $t('حذف') }}
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div v-else class="empty-inline">{{ $t('هنوز نسخه\u200cای برای این محصول منتشر نشده است.') }}</div>
      <template #footer>
        <button class="btn btn-quiet" @click="releasesOpen = false">{{ $t('بستن') }}</button>
        <button v-if="auth.isSuperuser" class="btn btn-primary" @click="openReleaseUpload">
          <Plus :size="14" />
          {{ $t('انتشار نسخه جدید') }}
        </button>
      </template>
    </AppModal>

    <!-- Release upload -->
    <AppModal
      :open="releaseUploadOpen"
      :title="$t('انتشار نسخه جدید')"
      :subtitle="releasesTarget ? releasesTarget.display_name : ''"
      :width="560"
      @close="releaseUploadOpen = false"
    >
      <div class="form-grid">
        <div class="form-field">
          <label>{{ $t('شماره نسخه') }} <span class="required">*</span></label>
          <input v-model.trim="releaseForm.version" class="form-control" dir="ltr" placeholder="1.4.2" />
          <span class="form-hint">{{ $t('هر شماره نسخه فقط یک بار برای این محصول قابل انتشار است.') }}</span>
        </div>
        <div class="form-field">
          <label>{{ $t('کانال انتشار') }}</label>
          <AppSelect v-model="releaseForm.channel" :options="channelOptions" :searchable="false" />
        </div>
        <div class="form-field">
          <label>{{ $t('حداقل نسخه لانچر') }}</label>
          <input v-model.trim="releaseForm.min_launcher_version" class="form-control" dir="ltr" placeholder="1.0.0" />
        </div>
        <div class="form-field">
          <label>&nbsp;</label>
          <AppCheckbox v-model="releaseForm.driver_required" :label="$t('نیاز به درایور (Driver)')" />
        </div>
        <div class="form-field full">
          <label>{{ $t('بسته انتشار (ZIP)') }} <span class="required">*</span></label>
          <AppFileInput v-model="releaseForm.file" accept=".zip,application/zip" :placeholder="$t('فایل ZIP بسته را بکشید یا انتخاب کنید')" />
          <span class="form-hint">{{ $t('پس از انتشار، فایل‌های ZIP به‌صورت خودکار فهرست و هش SHA-256 می\u200cشوند.') }}</span>
        </div>
      </div>
      <template #footer>
        <button class="btn btn-quiet" @click="releaseUploadOpen = false">{{ $t('انصراف') }}</button>
        <button class="btn btn-primary" :disabled="uploadingRelease" @click="runUploadRelease">
          <InlineLoader v-if="uploadingRelease" :px="13" />
          {{ uploadingRelease ? $t('در حال بارگذاری...') : $t('انتشار نسخه') }}
        </button>
      </template>
    </AppModal>

    <AppModal :open="viewerOpen" :title="viewerTitle" :subtitle="`${viewerRows.length} ${t('کاربر آنلاین')}`" :width="620" @close="viewerOpen = false">
      <div v-if="!viewerRows.length" class="empty-inline">{{ t('در حال حاضر کاربری آنلاین نیست.') }}</div>
      <div v-else class="table-panel modal-table">
        <table class="data-table">
          <thead>
            <tr>
              <th>{{ t('کاربر') }}</th>
              <th>{{ t('تماس') }}</th>
              <th>{{ t('نسخه') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="viewer in viewerRows"
              :key="viewer.user_id || viewer.username"
              class="viewer-row"
              :class="{ clickable: viewer.user_id != null }"
              :title="viewer.user_id == null ? undefined : t('مشاهده و مدیریت حساب')"
              @click="openViewerAccount(viewer)"
            >
              <td>
                <span class="viewer-cell">
                  <img v-if="viewer.avatar_url" :src="avatarUrl(viewer.avatar_url)" alt="" />
                  <span v-else class="viewer-avatar">{{ String(viewer.display_name || viewer.username || '?').slice(0, 1).toUpperCase() }}</span>
                  <b>{{ viewer.display_name || viewer.username || t('کاربر') }}</b>
                </span>
              </td>
              <td><span class="viewer-contact">{{ viewer.email || viewer.username || '—' }}</span></td>
              <td>
                <span v-if="viewer.version" class="chip chip-green viewer-version"><span class="chip-dot"></span>{{ viewer.version }}</span>
                <span v-else>—</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <template #footer>
        <button class="btn btn-quiet" @click="viewerOpen = false">{{ t('بستن') }}</button>
      </template>
    </AppModal>

    <AdminUserModal :open="viewerAccountOpen" :user-id="viewerAccountId" @close="viewerAccountOpen = false" @updated="refreshViewers" />

    <!-- Product story editor (public pitch page) -->
    <AppModal :open="storyOpen" :title="$t('توضیحات محصول')" :subtitle="`${$t('محصول')}: ${storyTarget?.display_name || ''}`" :width="1080" @close="storyOpen = false">
      <div class="story-editor-bar">
        <span class="hint">{{ $t('این صفحه برای همه باز است و برای ترغیب کاربر به خرید نوشته می‌شود؛ متن، تصویر و ویدیوی نمونه.') }}</span>
        <div class="bar-actions">
          <button class="btn btn-quiet btn-sm" :class="{active: storyStatus === 'draft'}" @click="storyStatus='draft'">{{ $t('پیش‌نویس') }}</button>
          <button class="btn btn-quiet btn-sm" :class="{active: storyStatus === 'published'}" @click="storyStatus='published'">{{ $t('انتشار') }}</button>
        </div>
      </div>
      <IntelPageBuilder v-if="storyOpen" :key="storyBuilderKey" ref="storyBuilderRef" :initial-content="storyInitialContent" media-upload-url="/v1/admin/news/media"/>
      <template #footer>
        <button class="btn btn-quiet" @click="storyOpen = false">{{ $t('انصراف') }}</button>
        <button class="btn btn-primary" :disabled="storySaving" @click="runSaveStory">
          <InlineLoader v-if="storySaving" :px="13"/>
          {{ storySaving ? $t('در حال ذخیره...') : $t('ذخیره توضیحات') }}
        </button>
      </template>
    </AppModal>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  Archive,
  AtSign,
  FileText,
  Gamepad2,
  GitBranch,
  Loader2,
  MoreVertical,
  Pencil,
  Plus,
  Radio,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  UploadCloud,
  UserRound,
  Users
} from 'lucide-vue-next'
import { api, apiBase, askConfirm, endpoints, formatBytes, formatDate, notify } from '../api/client'
import { useAuthStore } from '../stores/auth'
import { t } from '../i18n'
import AppModal from '../components/ui/AppModal.vue'
import AppSelect from '../components/ui/AppSelect.vue'
import AppFileInput from '../components/ui/AppFileInput.vue'
import AppCheckbox from '../components/ui/AppCheckbox.vue'
import AppPagination from '../components/ui/AppPagination.vue'
import AdminUserModal from '../components/admin/AdminUserModal.vue'
import IntelPageBuilder from '../components/intel/IntelPageBuilder.vue'
import InlineLoader from '../components/ui/InlineLoader.vue'
import { useAction } from '../composables/useAction'

// Per-section permission model: the owner-managed map decides who can write.
const permissions = ref<Record<string, string>>({})
const canWrite = computed(() => {
  if (auth.isOwner) return true
  if (!auth.isAdmin) return false
  return permissions.value.products === 'write'
})
async function loadPermissions() {
  if (!auth.isAuthenticated || !auth.isAdmin) return
  try {
    const data = await api.get<any>(endpoints.adminMyPermissions)
    permissions.value = data?.permissions || {}
  } catch { permissions.value = {} }
}

type AnyRecord = Record<string, any>

const auth = useAuthStore()
const items = ref<AnyRecord[]>([])
const categories = ref<AnyRecord[]>([])
const total = ref(0)
const page = ref(0)
const size = ref(12)
const loading = ref(true)

const q = ref('')
const statusFilter = ref('')
const categoryFilter = ref<string | number | null>(null)

const plansRaw = ref<AnyRecord[]>([])
const releasesMap = ref<Record<string, AnyRecord[]>>({})

const statusOptions = computed(() => [
  { value: '', label: t('همه') },
  { value: 'active', label: t('فعال') },
  { value: 'deleted', label: t('حذف\u200cشده') }
])

const categoryOptions = computed(() =>
  categories.value.map((c) => ({
    value: String(c.id),
    label: c.nameFa || c.nameEn || c.slug,
    hint: c.slug,
    color: c.accentColor || undefined
  }))
)

const categorySelectOptions = computed(() => [
  { value: '', label: t('بدون بازی'), hint: t('بدون دسته\u200cبندی') },
  ...categoryOptions.value
])

const channelOptions = [
  { value: 'stable', label: t('پایدار (stable)') },
  { value: 'beta', label: t('بتا (beta)') }
]

// ---------- list ----------

async function load() {
  loading.value = true
  try {
    const data = await api.get<AnyRecord>(endpoints.adminProducts({
      includeArchived: 'true',
      status: statusFilter.value,
      categoryId: categoryFilter.value === null ? undefined : String(categoryFilter.value),
      q: q.value || undefined,
      page: page.value,
      size: size.value
    }))
    items.value = data?.items || []
    total.value = Number(data?.total ?? items.value.length)
    if (page.value > 0 && page.value * size.value >= total.value) {
      page.value = Math.max(0, Math.ceil(total.value / size.value) - 1)
    }
    await loadPlans()
  } catch (e: any) {
    notify(e.message, 'error')
  } finally {
    loading.value = false
  }
}

/** Plan counts (one request). Release lists load lazily when the releases
 *  modal for a product is opened, instead of one request per product card. */
async function loadPlans() {
  if (plansRaw.value.length) return
  try {
    const plans = await api.get<AnyRecord[]>('/v1/admin/plans')
    plansRaw.value = Array.isArray(plans) ? plans : []
  } catch { /* plan count is decorative; ignore */ }
}

function planCount(p: AnyRecord): number {
  const code = String(p.id ?? '')
  const dbId = String(p.database_id ?? '')
  return plansRaw.value.filter((pl) => {
    const planProduct = String(pl.productId ?? pl.product_id ?? '')
    const planDb = String(pl.product_database_id ?? pl.productDatabaseId ?? '')
    return (planProduct && planProduct === code) || (planDb && planDb === dbId)
  }).length
}

function releasesOf(p: AnyRecord): AnyRecord[] {
  return releasesMap.value[String(p.id ?? '')] || []
}

function latestVersion(p: AnyRecord): string {
  const releases = releasesOf(p)
  if (!releases.length) return ''
  const published = releases.find((r) => r.status === 'published')
  return String((published || releases[0]).version || '')
}

function onPage(value: number) { page.value = value; load() }
function onSize(value: number) { size.value = value; page.value = 0; load() }

let qTimer: number | undefined
watch(q, () => {
  window.clearTimeout(qTimer)
  qTimer = window.setTimeout(() => { page.value = 0; load() }, 400)
})
watch([statusFilter, categoryFilter], () => { page.value = 0; load() })
onBeforeUnmount(() => {
  window.clearTimeout(qTimer)
  document.removeEventListener('mousedown', onCardMenuOutside)
})

function initials(name?: string): string {
  if (!name) return '?'
  return name.trim().split(/\s+/).slice(0, 2).map((word) => word.charAt(0)).join('').toUpperCase()
}

// ---------- product card actions dropdown (one open menu across the grid) ----------

const openMenuId = ref<string | null>(null)

function cardKey(p: AnyRecord): string {
  return String(p.database_id ?? p.id ?? '')
}

function toggleCardMenu(p: AnyRecord) {
  const key = cardKey(p)
  openMenuId.value = openMenuId.value === key ? null : key
}

function closeCardMenu() {
  openMenuId.value = null
}

function onCardMenuOutside(event: MouseEvent) {
  const target = event.target
  if (target instanceof HTMLElement && !target.closest('.card-menu')) openMenuId.value = null
}

// ---------- product editor ----------

const editorOpen = ref(false)
const editing = ref<AnyRecord | null>(null)
const iconFile = ref<File | null>(null)
const bannerFile = ref<File | null>(null)

const form = ref({ code: '', displayName: '', description: '', categoryId: '' as string, trialFeatures: '' as string })

type DeveloperRow = { username: string | null; name: string; hasAccount: boolean }
const developerRows = ref<DeveloperRow[]>([])
const developerInput = ref('')
const developerSuggestions = ref<AnyRecord[]>([])
const developerSearching = ref(false)
let developerSearchTimer: ReturnType<typeof setTimeout> | null = null

function clearDeveloperPicker() {
  developerRows.value = []
  developerInput.value = ''
  developerSuggestions.value = []
  developerSearching.value = false
}

/** Debounced live account search — suggestions appear under the input. */
function searchAccounts() {
  if (developerSearchTimer) clearTimeout(developerSearchTimer)
  const term = developerInput.value.trim()
  if (term.length < 2) { developerSuggestions.value = []; return }
  developerSearchTimer = setTimeout(async () => {
    developerSearching.value = true
    try {
      const data = await api.get<AnyRecord>(endpoints.adminAccounts({ q: term, limit: 6 }))
      developerSuggestions.value = (data?.items || []).filter(Boolean)
    } catch { developerSuggestions.value = [] }
    finally { developerSearching.value = false }
  }, 300)
}

function accountLabel(user: AnyRecord) {
  return String(user.displayName || user.display_name || user.username || '')
}

function pushDeveloper(row: DeveloperRow) {
  const duplicate = row.hasAccount
    ? developerRows.value.some(d => d.hasAccount && d.username === row.username)
    : developerRows.value.some(d => !d.hasAccount && d.name === row.name)
  if (duplicate) { notify(t('این توسعه‌دهنده قبلاً اضافه شده است.'), 'error'); return }
  if (developerRows.value.length >= 20) { notify(t('حداکثر ۲۰ توسعه‌دهنده می‌توانید اضافه کنید.'), 'error'); return }
  developerRows.value.push(row)
  developerInput.value = ''
  developerSuggestions.value = []
}

/** Add the typed username as a REAL account credit (validated by search). */
async function addAccountDeveloper() {
  const term = developerInput.value.trim()
  if (!term) return
  developerSearching.value = true
  try {
    const data = await api.get<AnyRecord>(endpoints.adminAccounts({ q: term, limit: 20 }))
    const rows: AnyRecord[] = data?.items || []
    const exact = rows.find(u => String(u.username).toLowerCase() === term.toLowerCase())
    if (!exact) { notify(t('حسابی با این یوزرنیم پیدا نشد؛ ابتدا نام آزاد را امتحان کنید.'), 'error'); return }
    pushDeveloper({ username: String(exact.username), name: accountLabel(exact) || String(exact.username), hasAccount: true })
  } catch (e: any) { notify(e.message, 'error') }
  finally { developerSearching.value = false }
}

function pickAccountSuggestion(user: AnyRecord) {
  pushDeveloper({ username: String(user.username), name: accountLabel(user) || String(user.username), hasAccount: true })
}

/** Add the typed value as a free-text credit without an account link. */
function addPlainDeveloper() {
  const term = developerInput.value.trim()
  if (!term) return
  if (term.length > 96) { notify(t('نام توسعه‌دهنده حداکثر ۹۶ کاراکتر است.'), 'error'); return }
  pushDeveloper({ username: null, name: term, hasAccount: false })
}

function developersPayload() {
  return developerRows.value.map(d => d.hasAccount ? { username: d.username } : { name: d.name })
}

/** Story page editor (public product description, Intel-style). */
const storyOpen = ref(false)
const storyTarget = ref<AnyRecord | null>(null)
const storyBuilderRef = ref<any>(null)
const storyInitialContent = ref('')
const storyBuilderKey = ref(0)
const storyStatus = ref<'draft' | 'published'>('draft')

/** Catalog banner keys shared with profile banners (same gradients). */
const bannerCatalog = [
  { key: 'aurora' }, { key: 'ember' }, { key: 'ocean' }, { key: 'violet' }, { key: 'circuit' },
  { key: 'nebula' }, { key: 'prism' }, { key: 'midnight' }, { key: 'phoenix' }, { key: 'royal' }
]
const formBanner = ref<string | null>(null)
function pickBanner(value: string | null) { formBanner.value = value }

async function openStoryEditor(p: AnyRecord) {
  storyTarget.value = p
  try {
    const data = await api.get<any>(`/v1/admin/products/${encodeURIComponent(String(p.id))}/story`)
    storyInitialContent.value = data?.blocks_json || JSON.stringify({ format: 'legacy', version: 2, blocks: [
      { type: 'heading', text: `${t('درباره')} ${p.display_name}` },
      { type: 'paragraph', text: t('معرفی کوتاه محصول، تصاویر و ویدیوی نمونه را اینجا اضافه کنید.') }
    ] })
    storyStatus.value = data?.status === 'published' ? 'published' : 'draft'
    storyBuilderKey.value++
    storyOpen.value = true
  } catch (e: any) { notify(e.message, 'error') }
}

async function saveStory() {
  if (!storyTarget.value) return
  try {
    const blocksJson = storyBuilderRef.value?.getContent?.() || storyInitialContent.value
    await api.put(`/v1/admin/products/${encodeURIComponent(String(storyTarget.value.id))}/story`, { blocks_json: blocksJson, status: storyStatus.value })
    notify(t('توضیحات محصول ذخیره شد.'))
    storyOpen.value = false
  } catch (e: any) { notify(e.message, 'error') }
}

/** Loads every existing game (category) for the filter + product form combo. */
async function loadCategories() {
  try {
    const data = await api.get<AnyRecord | AnyRecord[]>('/v1/admin/categories')
    categories.value = Array.isArray(data) ? data : (data?.items || [])
  } catch (e: any) {
    // The form still works without categories (game field stays empty),
    // but surface the failure so admins know why the combo is empty.
    notify(e.message, 'error')
  }
}

async function openEditor(p?: AnyRecord) {
  editing.value = p || null
  iconFile.value = null
  bannerFile.value = null
  formBanner.value = null
  clearDeveloperPicker()
  form.value = {
    code: p ? String(p.id ?? '') : '',
    displayName: p ? String(p.display_name ?? '') : '',
    description: p ? String(p.description ?? '') : '',
    categoryId: p?.category?.id != null ? String(p.category.id) : '',
    trialFeatures: p ? (Array.isArray(p.trial_features) ? p.trial_features.join(', ') : String(p.trial_features_json ?? '')) : ''
  }
  if (p && p.database_id != null) {
    // The list row has no developer credits — load them from the detail endpoint.
    try {
      const detail = await api.get<AnyRecord>(`/v1/admin/products/${encodeURIComponent(String(p.database_id))}`)
      developerRows.value = (detail?.developers || []).map((d: AnyRecord) => ({
        username: d.username ? String(d.username) : null,
        name: String(d.name || d.username || ''),
        hasAccount: Boolean(d.has_account)
      }))
    } catch { /* credits stay empty; saving would clear them — bail out instead */ }
  }
  editorOpen.value = true
}

async function saveProduct() {
  if (!form.value.displayName) {
    notify(t('نام نمایشی محصول الزامی است.'), 'error')
    return
  }
  try {
    let code = editing.value ? String(editing.value.id) : ''
    let databaseId = editing.value ? String(editing.value.database_id ?? '') : ''

    if (editing.value) {
      await api.patch(`/v1/admin/products/${databaseId}`, {
        displayName: form.value.displayName,
        description: form.value.description,
        trial_features: String(form.value.trialFeatures || ''),
        developers: developersPayload()
      })
      if (form.value.categoryId !== String(editing.value.category?.id ?? '')) {
        await api.patch(`/v1/admin/products/${databaseId}`, { categoryId: form.value.categoryId || null })
      }
    } else {
      if (!form.value.code) {
        notify(t('کد محصول الزامی است.'), 'error')
        return
      }
      const created = await api.post<AnyRecord>('/v1/admin/products', {
        code: form.value.code,
        displayName: form.value.displayName,
        description: form.value.description,
        categoryId: form.value.categoryId || null,
        trial_features: String(form.value.trialFeatures || ''),
        developers: developersPayload()
      })
      code = String(created?.code || created?.id || form.value.code)
      databaseId = String(created?.database_id ?? '')
    }

    if (iconFile.value) {
      const fd = new FormData()
      fd.append('file', iconFile.value)
      await api.upload(`/v1/admin/products/${encodeURIComponent(code)}/icon`, fd)
    }

    if (bannerFile.value) {
      const fd = new FormData()
      fd.append('file', bannerFile.value)
      await api.upload(endpoints.adminProductBanner(code), fd)
    } else if (formBanner.value) {
      await api.patch(`/v1/admin/products/${databaseId}`, {
        banner_url: formBanner.value
      })
    } else if (editing.value && !editing.value.banner_url) {
      // nothing to change
    }

    editorOpen.value = false
    notify(t('محصول ذخیره شد.'))
    await load()
  } catch (e: any) {
    notify(e.message, 'error')
  }
}

async function removeBanner() {
  const target = editing.value
  if (!target) return
  if (!await askConfirm(t('بنر فعلی این محصول حذف شود؟'), t('حذف بنر'), t('حذف'))) return
  try {
    await api.delete(endpoints.adminProductBanner(String(target.id)))
    target.banner_url = null
    notify(t('بنر محصول حذف شد.'))
    await load()
  } catch (e: any) {
    notify(e.message, 'error')
  }
}

async function toggleArchive(p: AnyRecord) {
  const archiving = p.status === 'active'
  if (!await askConfirm(
    archiving
      ? t('محصول {name} آرشیو می\u200cشود و از فروشگاه پنهان خواهد شد.', { name: p.display_name })
      : t('محصول {name} بازیابی می\u200cشود و دوباره فعال خواهد شد.', { name: p.display_name }),
    archiving ? t('آرشیو محصول') : t('بازیابی محصول'),
    archiving ? t('آرشیو') : t('بازیابی')
  )) return
  try {
    await api.patch(`/v1/admin/products/${p.database_id}`, { status: archiving ? 'deleted' : 'active' })
    notify(archiving ? t('محصول آرشیو شد.') : t('محصول بازیابی شد.'))
    await load()
  } catch (e: any) {
    notify(e.message, 'error')
  }
}

async function deleteProduct(p: AnyRecord) {
  if (!await askConfirm(
    t('محصول {name} برای همیشه حذف می\u200cشود. ادامه می\u200cدهید؟', { name: p.display_name }),
    t('حذف محصول'),
    t('حذف')
  )) return
  try {
    const data = await api.delete<any>(`/v1/admin/products/${encodeURIComponent(String(p.database_id || p.id))}`)
    notify(data?.action === 'purged' ? t('محصول حذف شد؛ سوابق خرید و لایسنس حفظ شدند.') : data?.action === 'archived' ? t('محصول بایگانی شد.') : t('محصول حذف شد.'))
    await load()
  } catch (e: any) {
    notify(e.message, 'error')
  }
}

// ---------- releases ----------

const releasesOpen = ref(false)
const releasesTarget = ref<AnyRecord | null>(null)
const releases = ref<AnyRecord[]>([])
const releasesLoading = ref(false)
const viewerOpen = ref(false)
const viewerTitle = ref('')
const viewerRows = ref<AnyRecord[]>([])
const liveViewersByVersion = ref<Record<string, AnyRecord[]>>({})
const viewerProduct = ref<AnyRecord | null>(null)
const viewerVersion = ref<string | null>(null)
const viewerAccountOpen = ref(false)
const viewerAccountId = ref<string | number | null>(null)

function avatarUrl(url?: string | null) { return url ? (/^https?:/i.test(url) ? url : `${apiBase}${url}`) : '' }

async function openProductViewers(product: AnyRecord) {
  viewerTitle.value = `${t('کاربران آنلاین')} · ${product.display_name || product.id}`
  viewerProduct.value = product
  viewerVersion.value = null
  try {
    const data = await api.get<AnyRecord>(`/v1/admin/products/${encodeURIComponent(String(product.id))}/live/users`)
    viewerRows.value = Array.isArray(data?.items) ? data.items : (Array.isArray(data) ? data : [])
  } catch (error: any) { notify(error.message, 'error'); viewerRows.value = [] }
  viewerOpen.value = true
}
function openReleaseViewers(release: AnyRecord) {
  viewerTitle.value = `${t('کاربران آنلاین نسخه')} ${release.version}`
  viewerProduct.value = releasesTarget.value
  viewerVersion.value = String(release.version ?? '')
  viewerRows.value = liveViewersByVersion.value[String(release.version)] || []
  viewerOpen.value = true
}
function openViewerAccount(viewer: AnyRecord) {
  if (viewer?.user_id == null) return
  viewerAccountId.value = viewer.user_id
  viewerAccountOpen.value = true
}
/** Refresh the presence list after a moderation action from AdminUserModal. */
async function refreshViewers() {
  const product = viewerProduct.value
  if (!product) return
  try {
    const suffix = viewerVersion.value ? `?version=${encodeURIComponent(viewerVersion.value)}` : ''
    const data = await api.get<AnyRecord>(`/v1/admin/products/${encodeURIComponent(String(product.id))}/live/users${suffix}`)
    const rows = Array.isArray(data?.items) ? data.items : []
    if (viewerVersion.value) liveViewersByVersion.value = { ...liveViewersByVersion.value, [viewerVersion.value]: rows }
    viewerRows.value = rows
  } catch { /* presence list is advisory; keep current rows */ }
}

const releaseUploadOpen = ref(false)
const releaseForm = ref({ version: '', channel: 'stable', min_launcher_version: '1.0.0', driver_required: false, file: null as File | null })

function releaseStatusLabel(status: string): string {
  const map: Record<string, string> = {
    draft: t('پیش\u200cنویس'),
    published: t('منتشرشده'),
    withdrawn: t('لغوشده'),
    deprecated: t('منسوخ')
  }
  return map[status] || status
}

async function openReleases(p: AnyRecord) {
  releasesTarget.value = p
  releasesOpen.value = true
  await loadReleases()
}

async function loadReleases() {
  const target = releasesTarget.value
  if (!target) return
  releasesLoading.value = true
  try {
    const [data, live] = await Promise.all([
      api.get<any>(`/v1/admin/products/${encodeURIComponent(String(target.id))}/releases/all`),
      api.get<AnyRecord>(`/v1/admin/products/${encodeURIComponent(String(target.id))}/live`).catch(() => ({}))
    ])
    releases.value = Array.isArray(data) ? data : (data?.items || [])
    liveViewersByVersion.value = Object.fromEntries((Array.isArray((live as AnyRecord | null)?.versions) ? (live as AnyRecord).versions : []).map((item: AnyRecord) => [String(item.version), Array.isArray(item.viewers) ? item.viewers : []]))
    const byVersion = new Map((Array.isArray((live as AnyRecord | null)?.versions) ? (live as AnyRecord).versions : []).map((item: AnyRecord) => [String(item.version), item]))
    releases.value = releases.value.map((release: AnyRecord) => ({ ...release, active_users: Number((byVersion.get(String(release.version)) as AnyRecord)?.online_users || 0) }))
    // Cache for the card "latest version" metric — loaded lazily per product.
    releasesMap.value = { ...releasesMap.value, [String(target.id)]: releases.value }
  } catch (e: any) {
    notify(e.message, 'error')
    releases.value = []
  } finally {
    releasesLoading.value = false
  }
}

async function changeReleaseStatus(r: AnyRecord, next: string) {
  const target = releasesTarget.value
  if (!target) return
  const labels: Record<string, string> = {
    published: t('انتشار'),
    withdrawn: t('لغو انتشار'),
    deprecated: t('منسوخ‌کردن'),
    draft: t('بازگشت به پیش\u200cنویس')
  }
  if (!await askConfirm(
    t('وضعیت نسخه {version} به «{status}» تغییر می\u200cکند.', { version: r.version, status: releaseStatusLabel(next) }),
    t('تغییر وضعیت نسخه'),
    labels[next] || t('ادامه')
  )) return
  try {
    await api.post(
      `/v1/admin/products/${encodeURIComponent(String(target.id))}/releases/${encodeURIComponent(String(r.version))}/status`,
      { status: next }
    )
    notify(t('وضعیت نسخه به\u200cروزرسانی شد.'))
    await loadReleases()
  } catch (e: any) {
    notify(e.message, 'error')
  }
}

async function deleteRelease(r: AnyRecord) {
  const target = releasesTarget.value
  if (!target) return
  if (!await askConfirm(
    t('نسخه {version} و فایل بسته آن برای همیشه حذف می\u200cشود. این عمل قابل بازگشت نیست.', { version: r.version }),
    t('حذف نسخه'),
    t('حذف')
  )) return
  try {
    await api.delete(endpoints.adminReleaseDelete(String(target.id), String(r.version)))
    notify(t('نسخه حذف شد.'))
    await loadReleases()
  } catch (e: any) {
    notify(e.message, 'error')
  }
}

function openReleaseUpload() {
  releaseForm.value = { version: '', channel: 'stable', min_launcher_version: '1.0.0', driver_required: false, file: null }
  releaseUploadOpen.value = true
}

async function uploadRelease() {
  const target = releasesTarget.value
  if (!target) return
  if (!releaseForm.value.version) {
    notify(t('شماره نسخه الزامی است.'), 'error')
    return
  }
  if (!releaseForm.value.file) {
    notify(t('انتخاب فایل بسته (ZIP) الزامی است.'), 'error')
    return
  }
  try {
    const fd = new FormData()
    fd.append('version', releaseForm.value.version)
    fd.append('channel', releaseForm.value.channel)
    fd.append('min_launcher_version', releaseForm.value.min_launcher_version)
    fd.append('driver_required', String(releaseForm.value.driver_required))
    fd.append('package', releaseForm.value.file)
    await api.upload(`/v1/admin/products/${encodeURIComponent(String(target.id))}/releases`, fd)
    releaseUploadOpen.value = false
    notify(t('نسخه جدید با موفقیت ثبت شد.'))
    await loadReleases()
    await load()
  } catch (e: any) {
    notify(e.message, 'error')
  }
}

// ---------- inline action wrappers (loading state on buttons, no double submits) ----------

const saveProductAction = useAction(saveProduct)
const savingProduct = saveProductAction.loading
function runSaveProduct() { void saveProductAction.run() }

const storySaveAction = useAction(saveStory)
const storySaving = storySaveAction.loading
function runSaveStory() { void storySaveAction.run() }

const releaseUploadAction = useAction(uploadRelease)
const uploadingRelease = releaseUploadAction.loading
function runUploadRelease() { void releaseUploadAction.run() }

onMounted(async () => {
  document.addEventListener('mousedown', onCardMenuOutside)
  loadPermissions()
  await loadCategories()
  await load()
})
</script>

<style scoped>
.form-grid .form-section-title {
  grid-column: 1 / -1;
}

.product-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(305px, 1fr));
  gap: 16px;
  align-items: stretch;
}

.foot-version {
  font-family: ui-monospace, monospace;
  font-size: 9.5px;
  letter-spacing: .4px;
  direction: ltr;
  display: inline-block;
}

.card-title-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.card-db-id {
  padding: 2px 7px;
  border: 1px solid rgba(142, 214, 231, .28);
  border-radius: 6px;
  background: rgba(142, 214, 231, .07);
  color: #8ed6e7;
  font-size: 8.5px;
  font-weight: 800;
  letter-spacing: .3px;
  direction: ltr;
}

.desc-counter {
  direction: ltr;
  display: flex;
  justify-content: flex-end;
  font-weight: 800;
}

.remove-banner {
  align-self: flex-start;
  color: #f4b3bb;
}

/* Banner catalog picker: same gradient family as profile banners */
.banner-picker{display:flex;gap:7px;flex-wrap:wrap;margin-bottom:8px}
.banner-pick{display:grid;place-items:center;min-width:58px;height:40px;padding:0 10px;border:1px solid rgba(190,205,225,.16);border-radius:10px;background:rgba(255,255,255,.02);color:#9aa8b9;font:800 9px inherit;cursor:pointer;transition:border-color .16s,transform .16s}
.banner-pick:hover{border-color:rgba(200,241,105,.4);transform:translateY(-1px)}
.banner-pick.art{position:relative;overflow:hidden;border-color:transparent}
.banner-pick.art span{position:relative;z-index:1;padding:3px 8px;border-radius:7px;background:rgba(5,9,15,.55);color:#e6eef8;text-transform:capitalize}
/* selected state comes from the global box-shadow rule (rayler-ui-v2.css) */

/* Story editor bar */
.story-editor-bar{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px;padding:11px 13px;border:1px solid var(--line);border-radius:12px;background:rgba(255,255,255,.02);flex-wrap:wrap}
.story-editor-bar .hint{font-size:9.5px;color:var(--muted)}
.bar-actions{display:flex;gap:7px}
.bar-actions .btn.active{border-color:rgba(200,241,105,.5);background:rgba(200,241,105,.12);color:#d8f5a4}

.release-version {
  font-family: ui-monospace, monospace;
  font-size: 12.5px;
  font-weight: 800;
  color: #e6eaf2;
  direction: ltr;
  letter-spacing: .4px;
}

.release-mono {
  font-family: ui-monospace, monospace;
  font-size: 10px;
  color: #a9c5e8;
  letter-spacing: .4px;
  direction: ltr;
  display: inline-block;
}

/* ---------- modal tables: scroll horizontally on narrow screens ---------- */
.modal-table {
  padding: 0;
}

.modal-table .data-table {
  min-width: 640px;
}

.modal-skeleton {
  display: grid;
  gap: 8px;
}

.modal-skel-row {
  display: block;
  height: 52px;
}

.viewer-row.clickable {
  cursor: pointer;
}

.viewer-row:hover {
  background: rgba(200, 241, 105, .05);
}

.viewer-cell {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.viewer-cell b {
  color: #dfe8f2;
}

.viewer-cell img {
  width: 32px;
  height: 32px;
  border-radius: 10px;
  object-fit: cover;
  flex: none;
}

.viewer-avatar {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border-radius: 10px;
  background: rgba(200, 241, 105, .12);
  color: #c8f169;
  font-weight: 800;
  flex: none;
}

.viewer-contact {
  color: #8fa0b3;
  font-size: 10px;
  font-family: ui-monospace, monospace;
  direction: ltr;
  unicode-bidi: embed;
}

.viewer-version {
  font-family: ui-monospace, monospace;
  direction: ltr;
}

.danger-btn {
  color: #f4b3bb;
  border-color: rgba(237, 146, 157, .3);
}

.danger-btn:hover {
  background: rgba(237, 146, 157, .1);
}

.spin {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.pulse {
  animation: pulse-dot 1.6s ease-in-out infinite;
}

@keyframes pulse-dot {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: .45; transform: scale(.7); }
}

/* ---------- product grid skeletons ---------- */
.product-skeleton {
  pointer-events: none;
}

.product-skel-banner {
  display: block;
  height: 118px;
  border-radius: 16px 16px 0 0;
}

.product-skel-body {
  display: grid;
  gap: 10px;
  padding: 18px 15px 24px;
}

.product-skel-line {
  display: block;
  height: 11px;
  width: 62%;
}

.product-skel-line.short {
  width: 38%;
}

/* ---------- card foot dropdown menu ---------- */
.entity-card {
  overflow: visible;
}

.entity-card-banner {
  border-start-start-radius: 16px;
  border-start-end-radius: 16px;
}

.entity-card-banner-gradient {
  pointer-events: none;
}

.entity-card.card-menu-open {
  z-index: 60;
}

.card-menu {
  position: relative;
}

.card-menu-trigger {
  padding-inline: 9px;
}

.card-menu.open .card-menu-trigger {
  border-color: rgba(200, 241, 105, .45);
  background: rgba(200, 241, 105, .1);
  color: #dff6a8;
}

.card-menu-pop {
  position: absolute;
  bottom: calc(100% + 8px);
  inset-inline-end: 0;
  z-index: var(--z-popover, 300);
  display: grid;
  gap: 2px;
  min-width: 182px;
  padding: 6px;
  border: 1px solid var(--line-strong);
  border-radius: 13px;
  background: #121a27;
  box-shadow: 0 24px 60px rgba(0, 0, 0, .55);
}

.card-menu-item {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 9px 11px;
  border: 0;
  border-radius: 9px;
  background: transparent;
  color: #c9d2df;
  font: inherit;
  font-size: 11px;
  font-weight: 700;
  text-align: start;
  cursor: pointer;
  white-space: nowrap;
  transition: background .14s, color .14s;
}

.card-menu-item:hover {
  background: rgba(200, 241, 105, .09);
  color: #e9f7c7;
}

.card-menu-item.danger {
  color: #f4b3bb;
}

.card-menu-item.danger:hover {
  background: rgba(237, 146, 157, .12);
  color: #ed929d;
}

/* ---------- clickable product banner (opens the editor) ---------- */
.banner-edit-hit {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
  font: inherit;
}

.banner-edit-hit img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: filter .18s;
}

.banner-edit-hit:hover img {
  filter: saturate(1.15) brightness(1.05);
}

.banner-edit-veil {
  position: absolute;
  inset: 0;
  background: linear-gradient(to top, rgba(200, 241, 105, .2), transparent 58%);
  opacity: 0;
  transition: opacity .18s;
}

.banner-edit-hit:hover .banner-edit-veil {
  opacity: 1;
}

.banner-edit-hint {
  position: absolute;
  inset-inline-start: 11px;
  bottom: 11px;
  z-index: 2;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 11px;
  border: 1px solid rgba(200, 241, 105, .42);
  border-radius: 9px;
  background: rgba(8, 12, 7, .78);
  color: #dff6a8;
  font-size: 9.5px;
  font-weight: 800;
  opacity: 0;
  transform: translateY(5px);
  transition: opacity .18s, transform .18s;
  backdrop-filter: blur(6px);
}

.banner-edit-hit:hover .banner-edit-hint {
  opacity: 1;
  transform: none;
}

@media (max-width: 420px) {
  .card-menu-pop {
    min-width: 156px;
  }
}

/* ---------- Developer credits picker ---------- */
.dev-field{min-width:0}
.dev-add-row{display:flex;gap:8px;flex-wrap:wrap;align-items:flex-start}
.dev-input-wrap{position:relative;flex:1;min-width:220px;display:flex;align-items:center;gap:8px;padding:0 12px;border:1px solid var(--line);border-radius:12px;background:rgba(255,255,255,.02);color:var(--muted)}
.dev-input-wrap svg{flex:none}
.dev-input-wrap .form-control{border:0;background:transparent;box-shadow:none;padding-inline:0}
.dev-suggestions{position:absolute;top:calc(100% + 6px);inset-inline:0;z-index:40;list-style:none;margin:0;padding:6px;display:grid;gap:3px;max-height:240px;overflow:auto;border:1px solid var(--line);border-radius:13px;background:#101a27;box-shadow:0 22px 60px #000a}
.dev-suggestions li{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:10px;cursor:pointer;transition:background .14s}
.dev-suggestions li:hover{background:rgba(200,241,105,.09)}
.dev-suggest-avatar{display:grid;place-items:center;width:30px;height:30px;flex:none;border-radius:9px;overflow:hidden;background:rgba(200,241,105,.12);color:#c8f169;font-weight:900}
.dev-suggest-avatar img{width:100%;height:100%;object-fit:cover}
.dev-suggest-meta{display:grid;min-width:0}
.dev-suggest-meta b{color:#dfe8f2;font-size:11px}
.dev-suggest-meta small{color:var(--muted);font-size:9px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dev-chip-list{display:flex;flex-wrap:wrap;gap:7px;margin-top:10px}
.dev-chip{display:inline-flex;align-items:center;gap:7px;padding:6px 9px;border:1px solid var(--line);border-radius:10px;background:rgba(255,255,255,.03);color:#a9b6c5;font-size:10.5px;font-weight:700}
.dev-chip b{color:#d7e1ec;font-weight:850;max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dev-chip small{color:var(--muted);font-family:ui-monospace,monospace}
.dev-chip.account{border-color:rgba(200,241,105,.32);background:rgba(200,241,105,.08);color:#cfe9a2}
.dev-chip.account b{color:#e5f6c2}
.dev-chip-remove{display:grid;place-items:center;width:20px;height:20px;border:0;border-radius:7px;background:transparent;color:#8494a6;cursor:pointer;transition:background .14s,color .14s}
.dev-chip-remove:hover{background:rgba(238,160,166,.14);color:#f0b6bc}

</style>
