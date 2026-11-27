<template>
  <div class="view-stack admin-community-view">
    <SectionHeading
      :eyebrow="$t('COMMUNITY MODERATION')"
      :title="$t('مدیریت کامیونیتی')"
      :description="$t('گفتگوها و پاسخ‌ها را تایید یا رد کنید، دسترسی کاربران را مدیریت کنید و دسته‌بندی‌ها را ویرایش کنید.')">
      <div class="pending-chips">
        <span v-if="pendingCount > 0" class="status-chip sc-pending"><i class="dot"/>{{ pendingCount }} {{ $t('گفت‌وگو در انتظار تایید') }}</span>
        <span v-if="pendingReplyCount > 0" class="status-chip sc-pending"><i class="dot"/>{{ pendingReplyCount }} {{ $t('پاسخ در انتظار تایید') }}</span>
      </div>
    </SectionHeading>

    <!-- ============ unified toolbar (tabs + filters left, actions right, counts) ============ -->
    <div class="content-panel admin-toolbar">
      <div class="toolbar-top">
        <div class="segmented toolbar-tabs">
          <button type="button" :class="{ active: tab === 'threads' }" @click="switchTab('threads')">
            {{ $t('گفت‌وگوها') }}
            <small v-if="pendingCount > 0" class="tab-badge">{{ pendingCount }}</small>
          </button>
          <button type="button" :class="{ active: tab === 'replies' }" @click="switchTab('replies')">
            {{ $t('پاسخ‌ها') }}
            <small v-if="pendingReplyCount > 0" class="tab-badge">{{ pendingReplyCount }}</small>
          </button>
          <button type="button" :class="{ active: tab === 'permissions' }" @click="switchTab('permissions')">{{ $t('دسترسی کاربران') }}</button>
          <button type="button" :class="{ active: tab === 'categories' }" @click="switchTab('categories')">{{ $t('دسته‌بندی‌ها') }}</button>
        </div>
        <div class="toolbar-metrics">
          <span v-if="tab === 'threads'" class="metric-chip"><MessagesSquare :size="13"/>{{ total }} {{ $t('گفت‌وگو') }}</span>
          <span v-else-if="tab === 'replies'" class="metric-chip"><MessageCircle :size="13"/>{{ replyTotal }} {{ $t('پاسخ') }}</span>
          <span v-else-if="tab === 'permissions'" class="metric-chip"><Shield :size="13"/>{{ permTotal }} {{ $t('کاربر') }}</span>
          <span v-else class="metric-chip"><LayoutGrid :size="13"/>{{ categories.length }} {{ $t('دسته‌بندی') }}</span>
        </div>
      </div>

      <!-- threads toolbar -->
      <template v-if="tab === 'threads'">
        <div class="toolbar-row">
          <div class="toolbar-filters">
            <div class="search-field community-admin-search">
              <Search :size="15"/>
              <input v-model.trim="threadQuery" :placeholder="$t('جستجوی گفتگوها')"/>
            </div>
            <div class="search-field community-admin-search">
              <UserSearch :size="15"/>
              <input v-model.trim="threadAuthorQuery" :placeholder="$t('جستجو بر اساس نویسنده')"/>
            </div>
            <AppSelect v-model="threadGameFilter" :options="gameFilterOptions" :placeholder="$t('همه بازی‌ها')" clearable class="community-admin-select" @update:model-value="page=0; clearThreadSelection(); loadThreads()"/>
          </div>
          <div class="toolbar-actions">
            <button class="btn btn-outline" :disabled="loading" @click="loadAll"><RefreshCw :size="15"/> {{ $t('بروزرسانی') }}</button>
            <button class="btn btn-primary" @click="openThreadComposer"><Plus :size="15"/> {{ $t('ایجاد گفتگو') }}</button>
          </div>
        </div>
        <div class="status-count-row">
          <button v-for="option in threadCountChips" :key="option.value || 'all'" type="button"
                  class="count-chip" :class="[statusChipClass(option.value), { active: status === option.value }]"
                  @click="status = option.value">
            <i class="dot"/><span>{{ option.label }}</span><b>{{ option.count }}</b>
          </button>
          <small class="count-hint">{{ $t('آمار بر اساس نتایج بارگذاری‌شده') }}</small>
        </div>
      </template>

      <!-- replies toolbar -->
      <template v-else-if="tab === 'replies'">
        <div class="toolbar-row">
          <div class="toolbar-filters">
            <AppSelect v-model="replyThreadFilter" :options="threadOptions" :placeholder="$t('همه گفتگوها')" clearable searchable class="community-admin-select" @update:model-value="replyPage=0; loadReplies()"/>
          </div>
          <div class="toolbar-actions">
            <button class="btn btn-outline" :disabled="repliesLoading" @click="loadAll"><RefreshCw :size="15"/> {{ $t('بروزرسانی') }}</button>
          </div>
        </div>
        <div class="status-count-row">
          <button v-for="option in replyCountChips" :key="option.value || 'all'" type="button"
                  class="count-chip" :class="[statusChipClass(option.value), { active: replyStatus === option.value }]"
                  @click="replyStatus = option.value">
            <i class="dot"/><span>{{ option.label }}</span><b>{{ option.count }}</b>
          </button>
          <small class="count-hint">{{ $t('آمار بر اساس نتایج بارگذاری‌شده') }}</small>
        </div>
      </template>

      <!-- permissions toolbar -->
      <template v-else-if="tab === 'permissions'">
        <div class="toolbar-row">
          <div class="toolbar-filters">
            <div class="search-field perm-search">
              <Search :size="14" />
              <input v-model.trim="permQuery" :placeholder="$t('جستجوی کاربر (نام کاربری، ایمیل، شماره)...')">
            </div>
          </div>
          <div class="toolbar-actions">
            <button class="btn btn-outline" :disabled="permLoading" @click="loadAll"><RefreshCw :size="15"/> {{ $t('بروزرسانی') }}</button>
          </div>
        </div>
      </template>

      <!-- categories toolbar -->
      <template v-else>
        <div class="toolbar-row">
          <div class="toolbar-filters">
            <p class="toolbar-note">{{ $t('ترتیب، شناسه و فعال‌بودن دسته‌بندی‌های انجمن را مدیریت کنید.') }}</p>
          </div>
          <div class="toolbar-actions">
            <button class="btn btn-outline" :disabled="categoriesLoading" @click="loadAll"><RefreshCw :size="15"/> {{ $t('بروزرسانی') }}</button>
            <button class="btn btn-primary" @click="openCategoryEditor(null)"><Plus :size="15"/> {{ $t('دسته‌بندی جدید') }}</button>
          </div>
        </div>
      </template>
    </div>

    <!-- ================= threads ================= -->
    <template v-if="tab === 'threads'">
      <!-- bulk moderation bar -->
      <div v-if="selectedThreadIds.length" class="content-panel bulk-bar">
        <div class="bulk-info">
          <ListChecks :size="16"/>
          <b>{{ selectedThreadIds.length }}</b>
          <span>{{ $t('مورد انتخاب شده') }}</span>
          <template v-if="bulkLoading">
            <InlineLoader :px="13"/>
            <small class="bulk-progress">{{ bulkProgress.done }} / {{ bulkProgress.total }}</small>
          </template>
          <button type="button" class="bulk-clear" :disabled="bulkLoading" @click="clearThreadSelection"><X :size="13"/> {{ $t('لغو انتخاب') }}</button>
        </div>
        <div class="bulk-actions">
          <button class="btn btn-primary btn-sm" :disabled="bulkLoading" @click="runBulk('open', 'تایید')"><Check :size="14"/> {{ $t('تایید') }}</button>
          <button class="btn btn-outline btn-sm" :disabled="bulkLoading" @click="runBulk('open', 'باز کردن')"><Unlock :size="14"/> {{ $t('باز کردن') }}</button>
          <button class="btn btn-outline btn-sm" :disabled="bulkLoading" @click="runBulk('locked', 'قفل')"><Lock :size="14"/> {{ $t('قفل') }}</button>
          <button class="btn btn-outline btn-sm" :disabled="bulkLoading" @click="runBulk('hidden', 'مخفی')"><EyeOff :size="14"/> {{ $t('مخفی') }}</button>
          <button class="btn btn-quiet btn-sm bulk-delete" :disabled="bulkLoading" @click="runBulk('delete', 'حذف')"><Trash2 :size="14"/> {{ $t('حذف') }}</button>
        </div>
      </div>

      <div v-if="loading" class="thread-skeletons">
        <div v-for="n in 3" :key="n" class="rl-skeleton skeleton-thread"></div>
      </div>
      <template v-else>
        <div v-if="threads.length" class="admin-thread-list">
          <div class="content-panel list-head">
            <AppCheckbox size="sm" :model-value="allVisibleSelected" @update:model-value="toggleSelectAll">
              {{ $t('انتخاب همه گفت‌وگوهای این صفحه') }}
            </AppCheckbox>
            <span class="list-head-meta">{{ threads.length }} {{ $t('گفت‌وگو در این صفحه') }}</span>
          </div>
          <article v-for="thread in threads" :key="thread.id" class="content-panel thread-card"
                   :class="{ selected: isThreadSelected(thread.id), 'is-pending': thread.status === 'pending_approval' }">
            <div class="thread-select">
              <AppCheckbox size="sm" :model-value="isThreadSelected(thread.id)" :disabled="bulkLoading" @update:model-value="toggleThreadSelect(thread.id)"/>
            </div>
            <div class="thread-main">
              <header class="thread-card-head">
                <span v-if="thread.category" class="chip thread-category-chip" :style="{ '--chip-color': '#c8f169' }">
                  <i class="chip-dot"/>{{ categoryLabel(thread.category) }}
                </span>
                <span v-if="thread.pinned" class="status-chip pinned-chip"><Pin :size="10"/> {{ $t('سنجاق‌شده') }}</span>
                <span class="status-chip" :class="statusChipClass(thread.status)"><i class="dot"/>{{ threadStatusLabel(thread.status) }}</span>
              </header>
              <h3 class="thread-title">{{ thread.title }}</h3>
              <p class="thread-body">{{ plainExcerpt(thread.body) }}</p>
              <footer class="thread-meta">
                <span class="thread-author">
                  <span class="thread-avatar">{{ (thread.author?.displayName || thread.author?.username || '?').slice(0, 1).toUpperCase() }}</span>
                  @{{ thread.author?.username || '—' }}
                  <span v-if="thread.author?.admin" class="chip chip-amber">{{ $t('مدیر') }}</span>
                </span>
                <span class="thread-meta-items">
                  <span class="chip">{{ thread.replyCount }} {{ $t('پاسخ') }}</span>
                  <span class="chip">{{ thread.views }} {{ $t('بازدید') }}</span>
                  <span class="chip">{{ formatDate(thread.updatedAt || thread.createdAt) }}</span>
                </span>
              </footer>
              <footer class="thread-actions">
                <button v-if="thread.status === 'pending_approval'" class="btn btn-primary btn-sm" @click="setStatus(thread, 'open')"><Check :size="14"/> {{ $t('تایید') }}</button>
                <button v-if="thread.status !== 'pending_approval'" class="btn btn-quiet btn-sm" @click="toggleLock(thread)">
                  <Lock v-if="thread.status === 'open'" :size="14"/><Unlock v-else :size="14"/>
                  {{ thread.status === 'open' ? $t('قفل گفتگو') : $t('بازکردن') }}
                </button>
                <button v-if="thread.status !== 'pending_approval'" class="btn btn-quiet btn-sm" @click="togglePinned(thread)">
                  <Pin :size="14"/> {{ thread.pinned ? $t('برداشتن سنجاق') : $t('سنجاق') }}
                </button>
                <button v-if="thread.status !== 'hidden' && thread.status !== 'pending_approval'" class="btn btn-quiet btn-sm" @click="setStatus(thread, 'hidden')"><EyeOff :size="14"/> {{ $t('مخفی') }}</button>
                <button v-else-if="thread.status === 'hidden'" class="btn btn-quiet btn-sm" @click="setStatus(thread, 'open')"><Eye :size="14"/> {{ $t('نمایش') }}</button>
                <button class="btn btn-quiet btn-sm thread-delete" @click="removeThread(thread)"><Trash2 :size="14"/> {{ $t('حذف') }}</button>
              </footer>
            </div>
          </article>
        </div>
        <div v-else class="empty-inline">{{ $t('گفتگویی پیدا نشد. با تغییر وضعیت می‌توانید موارد دیگر را بررسی کنید.') }}</div>
        <div class="table-panel">
          <AppPagination
            :page="page"
            :size="size"
            :total="total"
            @update:page="page = $event; clearThreadSelection(); loadThreads()"
            @update:size="size = $event; page = 0; clearThreadSelection(); loadThreads()"/>
        </div>
      </template>
    </template>

    <!-- ================= replies queue ================= -->
    <template v-else-if="tab === 'replies'">
      <div v-if="repliesLoading" class="thread-skeletons">
        <div v-for="n in 3" :key="n" class="rl-skeleton skeleton-thread"></div>
      </div>
      <template v-else>
        <div v-if="adminReplies.length" class="admin-reply-list">
          <article v-for="reply in adminReplies" :key="reply.id" class="content-panel reply-card"
                   :class="{ 'is-pending': reply.status === 'pending_approval' }">
            <header class="reply-card-head">
              <span class="status-chip" :class="statusChipClass(reply.status)"><i class="dot"/>{{ threadStatusLabel(reply.status) }}</span>
              <RouterLink v-if="reply.threadId" :to="`/community/${reply.threadId}`" class="reply-thread-link">
                <MessageCircle :size="12" /> {{ reply.threadTitle || $t('گفتگو') }}
              </RouterLink>
              <time class="reply-when">{{ formatDate(reply.createdAt) }}</time>
            </header>
            <p class="reply-body">{{ plainExcerpt(reply.body, 320) }}</p>
            <footer class="reply-card-foot">
              <span class="thread-author">
                <span class="thread-avatar">{{ (reply.author?.displayName || reply.author?.username || '?').slice(0, 1).toUpperCase() }}</span>
                @{{ reply.author?.username || '—' }}
                <span v-if="reply.author?.admin" class="chip chip-amber">{{ $t('مدیر') }}</span>
              </span>
              <span class="reply-actions">
                <button v-if="reply.status === 'pending_approval'" class="btn btn-primary btn-sm" @click="moderateReplyAction(reply, 'published')"><Check :size="14"/> {{ $t('تایید') }}</button>
                <button v-if="reply.status === 'pending_approval'" class="btn btn-outline btn-sm reply-reject" @click="moderateReplyAction(reply, 'hidden')"><EyeOff :size="14"/> {{ $t('رد') }}</button>
                <button v-else-if="reply.status === 'hidden'" class="btn btn-outline btn-sm" @click="moderateReplyAction(reply, 'published')"><Eye :size="14"/> {{ $t('نمایش') }}</button>
                <button v-if="reply.status === 'published'" class="btn btn-quiet btn-sm" @click="moderateReplyAction(reply, 'hidden')"><EyeOff :size="14"/> {{ $t('رد / مخفی') }}</button>
                <button class="btn btn-quiet btn-sm thread-delete" @click="removeReply(reply)"><Trash2 :size="14"/> {{ $t('حذف') }}</button>
              </span>
            </footer>
          </article>
        </div>
        <div v-else class="empty-inline">{{ $t('پاسخی در این وضعیت پیدا نشد.') }}</div>
        <div class="table-panel">
          <AppPagination
            :page="replyPage"
            :size="replySize"
            :total="replyTotal"
            @update:page="replyPage = $event; loadReplies()"
            @update:size="replySize = $event; replyPage = 0; loadReplies()"/>
        </div>
      </template>
    </template>

    <!-- ================= user permissions ================= -->
    <template v-else-if="tab === 'permissions'">
      <div v-if="permLoading" class="thread-skeletons">
        <div v-for="n in 4" :key="n" class="rl-skeleton skeleton-thread skeleton-row"></div>
      </div>
      <template v-else>
        <div class="perm-hint content-panel">
          <Shield :size="15" />
          <span>{{ $t('لغو دسترسی، حتی برای مدیران، فقط توسط سوپر ادمین امکان‌پذیر است. کاربران بدون خرید محصول به‌صورت پیش‌فرض اجازه ارسال مطلب ندارند.') }}</span>
        </div>
        <div v-if="permUsers.length" class="perm-list">
          <UserPermissionRow
            v-for="user in permUsers"
            :key="user.userId"
            :user="user"
            :busy="permBusyId === user.userId"
            @toggle="togglePermission" />
        </div>
        <div v-else class="empty-inline">{{ $t('کاربری پیدا نشد.') }}</div>
        <div class="table-panel">
          <AppPagination
            :page="permPage"
            :size="permSize"
            :total="permTotal"
            @update:page="permPage = $event; loadPermissions()"
            @update:size="permSize = $event; permPage = 0; loadPermissions()"/>
        </div>
      </template>
    </template>

    <!-- ================= categories ================= -->
    <template v-else>
      <div v-if="categoriesLoading" class="thread-skeletons">
        <div v-for="n in 4" :key="n" class="rl-skeleton skeleton-thread skeleton-row"></div>
      </div>
      <template v-else>
        <div v-if="categories.length" class="category-grid">
          <article v-for="c in categories" :key="c.id" class="content-panel category-card" :class="{ inactive: !c.active }">
            <header class="category-card-head">
              <i class="category-dot" :style="{ background: categoryAccent(c), boxShadow: '0 0 10px ' + categoryAccent(c) }"/>
              <div class="category-id">
                <b>{{ c.nameFa || c.nameEn }}</b>
                <small>{{ c.nameEn }}</small>
              </div>
              <AppSwitch :model-value="Boolean(c.active)" @update:model-value="toggleCategoryActive(c)"/>
            </header>
            <p v-if="c.description" class="category-desc">{{ c.description }}</p>
            <footer class="category-card-foot">
              <span class="chip mono">{{ c.slug || c.id }}</span>
              <span class="chip">{{ c.threadCount ?? c.count ?? 0 }} {{ $t('گفت‌وگو') }}</span>
              <span class="chip">{{ $t('ترتیب') }} {{ c.sortOrder ?? 0 }}</span>
              <button class="btn btn-quiet btn-sm" @click="openCategoryEditor(c)"><Pencil :size="13"/> {{ $t('ویرایش') }}</button>
            </footer>
          </article>
        </div>
        <div v-else class="empty-inline">{{ $t('هنوز دسته‌بندی‌ای ساخته نشده است.') }}</div>
      </template>
    </template>

    <!-- The SAME composer normal users see on the site (games + product
         attachment included), just flagged as admin to bypass cooldowns. -->
    <ThreadComposerModal :open="threadModal" :categories="categories.filter((item:any)=>item.active)" :games="games" :is-admin="true" @close="threadModal = false" @submitted="onSharedThreadCreated"/>

    <AppModal :open="categoryModal" :title="editingCategory ? $t('ویرایش دسته‌بندی') : $t('دسته‌بندی جدید')"
              :subtitle="$t('اطلاعات دسته‌بندی را تکمیل کنید.')" :width="620" @close="categoryModal = false">
      <div class="form-grid">
        <div class="form-field">
          <label>{{ $t('نام فارسی') }} <span class="required">*</span></label>
          <input v-model.trim="catForm.nameFa" class="form-control" :placeholder="$t('مثلاً بحث‌های عمومی')">
        </div>
        <div class="form-field">
          <label>{{ $t('نام انگلیسی') }} <span class="required">*</span></label>
          <input v-model.trim="catForm.nameEn" class="form-control" :placeholder="$t('مثلاً General Talk')">
        </div>
        <div class="form-field">
          <label>Slug</label>
          <input v-model.trim="catForm.slug" class="form-control" :placeholder="$t('به‌صورت خودکار از نام انگلیسی ساخته می‌شود')">
          <small class="form-hint">{{ $t('شناسه یکتای لاتین؛ خالی بگذارید تا از نام انگلیسی ساخته شود.') }}</small>
        </div>
        <div class="form-field">
          <label>{{ $t('ترتیب نمایش') }}</label>
          <input v-model.number="catForm.sortOrder" type="number" class="form-control" min="0">
        </div>
        <div class="form-field">
          <label>{{ $t('کلید آیکون') }}</label>
          <input v-model.trim="catForm.iconKey" class="form-control" :placeholder="$t('مثلاً messages-square')">
        </div>
        <div class="form-field full">
          <label>{{ $t('رنگ دسته‌بندی') }}</label>
          <div class="swatch-row">
            <button
              v-for="preset in COLOR_PRESETS"
              :key="preset"
              type="button"
              class="swatch"
              :class="{ on: catForm.accentColor.toLowerCase() === preset.toLowerCase() }"
              :style="{ background: preset }"
              :title="preset"
              :aria-label="$t('انتخاب رنگ') + ' ' + preset"
              @click="catForm.accentColor = preset"
            />
            <input v-model="catForm.accentColor" type="color" class="swatch-native" :title="$t('رنگ دلخواه')"/>
            <span class="swatch-hex" dir="ltr">{{ catForm.accentColor }}</span>
          </div>
          <span class="form-hint">{{ $t('از پالت اصلی سایت انتخاب کنید یا با انتخابگر، رنگ دلخواه بسازید؛ این رنگ به‌عنوان نقطه دسته‌بندی و لهجه چیپ‌ها استفاده می‌شود.') }}</span>
        </div>
        <div class="form-field full">
          <label>{{ $t('توضیحات') }}</label>
          <textarea v-model.trim="catForm.description" class="form-control" rows="3" :placeholder="$t('توضیح کوتاه درباره موضوع این دسته‌بندی')"/>
        </div>
      </div>
      <template #footer>
        <button class="btn btn-quiet" @click="categoryModal = false">{{ $t('انصراف') }}</button>
        <button class="btn btn-primary" :disabled="catSaving || !catForm.nameFa || !catForm.nameEn"
                @click="saveCategory">{{ catSaving ? $t('در حال ذخیره...') : $t('ذخیره') }}</button>
      </template>
    </AppModal>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { Check, Eye, EyeOff, LayoutGrid, ListChecks, Lock, MessageCircle, MessagesSquare, Pencil, Pin, Plus, RefreshCw, Search, Shield, Trash2, Unlock, UserSearch, X } from 'lucide-vue-next'
import { api, askConfirm, endpoints, formatDate, notify } from '../api/client'
import { locale, t } from '../i18n'
import { useAction } from '../composables/useAction'
import SectionHeading from '../components/SectionHeading.vue'
import ThreadComposerModal from '../components/community/ThreadComposerModal.vue'
import AppModal from '../components/ui/AppModal.vue'
import AppCheckbox from '../components/ui/AppCheckbox.vue'
import AppPagination from '../components/ui/AppPagination.vue'
import AppSwitch from '../components/ui/AppSwitch.vue'
import InlineLoader from '../components/ui/InlineLoader.vue'
import UserPermissionRow from '../components/community/UserPermissionRow.vue'

const tab = ref<'threads' | 'replies' | 'permissions' | 'categories'>('threads')
const threadQuery = ref('')
const threadAuthorQuery = ref('')
const threadGameFilter = ref<string | number | null>(null)
const replyThreadFilter = ref<string | number | null>(null)
const games = ref<any[]>([])
const threadOptions = ref<any[]>([])
const gameFilterOptions = computed(() => games.value.map((g: any) => ({ value: g.slug, label: locale.value === 'fa' ? (g.nameFa || g.name_fa || g.nameEn || g.name_en) : (g.nameEn || g.name_en || g.nameFa || g.name_fa), image: g.iconUrl || g.icon_url })))

// threads state
const threads = ref<any[]>([])
const loading = ref(true)
const status = ref('')
const page = ref(0)
const size = ref(12)
const total = ref(0)
const pendingCount = ref(0)
const pendingReplyCount = ref(0)
const serverStatusCounts = ref<Record<string, number> | null>(null)
const pageStatusCounts = ref<Record<string, number> | null>(null)

// replies queue state
const adminReplies = ref<any[]>([])
const repliesLoading = ref(true)
const replyStatus = ref('pending_approval')
const replyPage = ref(0)
const replySize = ref(12)
const replyTotal = ref(0)
const replyPageCounts = ref<Record<string, number> | null>(null)

// permissions state
const permUsers = ref<any[]>([])
const permLoading = ref(true)
const permQuery = ref('')
const permPage = ref(0)
const permSize = ref(12)
const permTotal = ref(0)
const permBusyId = ref<number | null>(null)

// categories state
const categories = ref<any[]>([])
const categoriesLoading = ref(true)
const categoryModal = ref(false)
const threadModal = ref(false)
const editingCategory = ref<any>(null)
const catSaving = ref(false)
const slugTouched = ref(false)
const catForm = ref(emptyCatForm())

// bulk moderation state
const selectedThreadIds = ref<string[]>([])
const bulkProgress = ref({ done: 0, total: 0 })

function emptyCatForm() {
  return { nameFa: '', nameEn: '', slug: '', description: '', iconKey: '', accentColor: '#c8f169', sortOrder: 0 }
}

/** Theme palette presets for category accent colors. */
const COLOR_PRESETS = ['#c8f169', '#8ed6e7', '#7ed4b0', '#e7bd7a', '#af8bfa', '#ed8bc9', '#9aa7b8']

function categoryAccent(c: any): string {
  const color = String(c?.accentColor || c?.accent_color || '').trim()
  return /^#[0-9a-fA-F]{3,8}$/.test(color) ? color : '#c8f169'
}

let threadDebounce: ReturnType<typeof setTimeout> | null = null
watch(threadQuery, () => {
  if (threadDebounce) clearTimeout(threadDebounce)
  threadDebounce = setTimeout(() => { page.value = 0; clearThreadSelection(); loadThreads() }, 400)
})
watch(threadAuthorQuery, () => {
  if (threadDebounce) clearTimeout(threadDebounce)
  threadDebounce = setTimeout(() => { page.value = 0; clearThreadSelection(); loadThreads() }, 400)
})
watch(status, () => { page.value = 0; clearThreadSelection(); loadThreads() })
watch(replyStatus, () => { replyPage.value = 0; loadReplies() })

let permDebounce: ReturnType<typeof setTimeout> | null = null
watch(permQuery, () => {
  if (permDebounce) clearTimeout(permDebounce)
  permDebounce = setTimeout(() => { permPage.value = 0; if (tab.value === 'permissions') loadPermissions() }, 400)
})
onBeforeUnmount(() => { if (permDebounce) clearTimeout(permDebounce) })

function switchTab(next: 'threads' | 'replies' | 'permissions' | 'categories') {
  tab.value = next
  if (next === 'replies') loadReplies()
  if (next === 'permissions') loadPermissions()
  if (next === 'categories') loadCategories()
}

function categoryLabel(c: any) { return locale.value === 'fa' ? (c.nameFa || c.nameEn) : (c.nameEn || c.nameFa) }

function threadStatusLabel(s: string) {
  return ({ open: t('باز'), locked: t('قفل'), hidden: t('مخفی'), pending_approval: t('در انتظار تایید'), published: t('منتشرشده') } as any)[s] || s
}

function statusChipClass(s: string) {
  if (!s) return ''
  return ({ open: 'sc-open', locked: 'sc-locked', hidden: 'sc-hidden', pending_approval: 'sc-pending', published: 'sc-published' } as any)[s] || 'sc-open'
}

function plainExcerpt(value: string, max = 200) {
  return String(value || '').replace(/```[\s\S]*?```/g, ' ').replace(/!\[[^\]]*\]\([^)]*\)/g, ' ').replace(/\s+/g, ' ').slice(0, max)
}

/** Status count chips: prefer server-provided counts, else snapshot of the loaded (unfiltered) page. */
const threadCountChips = computed(() => {
  const source: Record<string, number> = serverStatusCounts.value || pageStatusCounts.value || {}
  return [
    { value: '', label: t('همه'), count: total.value },
    { value: 'pending_approval', label: t('در انتظار تایید'), count: Number(source.pending_approval ?? 0) },
    { value: 'open', label: t('باز'), count: Number(source.open ?? 0) },
    { value: 'locked', label: t('قفل'), count: Number(source.locked ?? 0) },
    { value: 'hidden', label: t('مخفی'), count: Number(source.hidden ?? 0) }
  ]
})

const replyCountChips = computed(() => {
  const source: Record<string, number> = replyPageCounts.value || {}
  return [
    { value: 'pending_approval', label: t('در انتظار تایید'), count: replyStatus.value === 'pending_approval' ? replyTotal.value : Number(source.pending_approval ?? 0) },
    { value: 'published', label: t('منتشرشده'), count: replyStatus.value === 'published' ? replyTotal.value : Number(source.published ?? 0) },
    { value: 'hidden', label: t('مخفی'), count: replyStatus.value === 'hidden' ? replyTotal.value : Number(source.hidden ?? 0) },
    { value: '', label: t('همه'), count: replyTotal.value }
  ]
})

function snapshotCounts(items: any[], keys: string[]) {
  const counts: Record<string, number> = {}
  for (const key of keys) counts[key] = 0
  for (const item of items) {
    const s = String(item?.status || '')
    if (counts[s] !== undefined) counts[s]++
  }
  return counts
}

// ─────────────────────────── bulk selection ───────────────────────────
function isThreadSelected(id: string | number) { return selectedThreadIds.value.includes(String(id)) }

function toggleThreadSelect(id: string | number) {
  const key = String(id)
  const index = selectedThreadIds.value.indexOf(key)
  if (index >= 0) selectedThreadIds.value.splice(index, 1)
  else selectedThreadIds.value.push(key)
}

const allVisibleSelected = computed(() => threads.value.length > 0 && threads.value.every((item: any) => selectedThreadIds.value.includes(String(item.id))))

function toggleSelectAll() {
  if (allVisibleSelected.value) selectedThreadIds.value = []
  else selectedThreadIds.value = threads.value.map((item: any) => String(item.id))
}

function clearThreadSelection() { selectedThreadIds.value = [] }

const bulkActionRef = useAction(async (mode: 'open' | 'locked' | 'hidden' | 'delete', label: string) => {
  const ids = new Set(selectedThreadIds.value)
  const targets = threads.value.filter((item: any) => ids.has(String(item.id)))
  if (!targets.length) return
  bulkProgress.value = { done: 0, total: targets.length }
  let okCount = 0
  let failCount = 0
  for (const thread of targets) {
    try {
      if (mode === 'delete') {
        await api.delete(endpoints.adminCommunityDeleteThread(thread.id))
      } else {
        await api.patch(`/v1/community/admin/threads/${encodeURIComponent(String(thread.id))}`, { status: mode, pinned: !!thread.pinned })
      }
      okCount++
    } catch {
      failCount++
    }
    bulkProgress.value = { done: bulkProgress.value.done + 1, total: targets.length }
  }
  clearThreadSelection()
  await loadThreads()
  if (failCount > 0) {
    notify(t('{ok} مورد «{label}» شد و {fail} مورد با خطا مواجه شد.', { ok: okCount, label, fail: failCount }), 'error')
  } else {
    notify(t('{ok} گفتگو با موفقیت «{label}» شد.', { ok: okCount, label }))
  }
})

const bulkLoading = computed(() => bulkActionRef.loading.value)
const runBulkAction = bulkActionRef.run

async function runBulk(mode: 'open' | 'locked' | 'hidden' | 'delete', label: string) {
  if (!selectedThreadIds.value.length) return
  if (mode === 'delete') {
    const confirmed = await askConfirm(t('همه گفت‌وگوهای انتخاب‌شده و پاسخ‌های آن‌ها برای همیشه حذف شوند؟'), t('حذف گروهی'), t('حذف'))
    if (!confirmed) return
  }
  await runBulkAction(mode, label)
}

// ─────────────────────────── data loading ───────────────────────────
async function loadThreads() {
  loading.value = true
  try {
    const params = new URLSearchParams({ page: String(page.value), size: String(size.value) })
    if (status.value) params.set('status', String(status.value))
    if (threadQuery.value.trim()) params.set('q', threadQuery.value.trim())
    if (threadAuthorQuery.value.trim()) params.set('author', threadAuthorQuery.value.trim())
    if (threadGameFilter.value) params.set('game', String(threadGameFilter.value))
    const data = await api.get<any>(`/v1/community/admin/threads?${params}`)
    threads.value = data?.items || []
    total.value = Number(data?.total ?? threads.value.length)
    pendingCount.value = Number(data?.pendingCount ?? 0)
    pendingReplyCount.value = Number(data?.pendingReplyCount ?? 0)
    const serverCounts = data?.statusCounts
    serverStatusCounts.value = serverCounts && typeof serverCounts === 'object' ? serverCounts : null
    if (!status.value) pageStatusCounts.value = snapshotCounts(threads.value, ['pending_approval', 'open', 'locked', 'hidden'])
  } catch (e: any) {
    notify(e.message, 'error')
  } finally {
    loading.value = false
  }
}

async function loadReplies() {
  repliesLoading.value = true
  try {
    const params = new URLSearchParams({ page: String(replyPage.value), size: String(replySize.value) })
    if (replyStatus.value) params.set('status', String(replyStatus.value))
    if (replyThreadFilter.value) params.set('threadId', String(replyThreadFilter.value))
    const data = await api.get<any>(`/v1/community/admin/replies?${params}`)
    adminReplies.value = data?.items || []
    replyTotal.value = Number(data?.total ?? adminReplies.value.length)
    pendingReplyCount.value = Number(data?.pendingCount ?? pendingReplyCount.value)
    if (!replyStatus.value) replyPageCounts.value = snapshotCounts(adminReplies.value, ['pending_approval', 'published', 'hidden'])
  } catch (e: any) {
    notify(e.message, 'error')
  } finally {
    repliesLoading.value = false
  }
}

async function loadPermissions() {
  permLoading.value = true
  try {
    const params = new URLSearchParams({ page: String(permPage.value), size: String(permSize.value) })
    if (permQuery.value) params.set('q', permQuery.value)
    const data = await api.get<any>(`/v1/community/admin/permissions?${params}`)
    permUsers.value = data?.items || []
    permTotal.value = Number(data?.total ?? permUsers.value.length)
  } catch (e: any) {
    notify(e.message, 'error')
  } finally {
    permLoading.value = false
  }
}

async function togglePermission(user: any) {
  permBusyId.value = user.userId
  try {
    const data = await api.put<any>(`/v1/community/admin/permissions/${encodeURIComponent(String(user.userId))}`, { allowed: !user.allowed })
    const target = permUsers.value.find((item: any) => item.userId === user.userId)
    if (target) {
      target.allowed = Boolean(data?.allowed ?? !user.allowed)
      target.explicit = true
    }
    notify(user.allowed ? t('دسترسی کاربر لغو شد.') : t('دسترسی کاربر اعطا شد.'))
  } catch (e: any) {
    notify(e.message, 'error')
  } finally {
    permBusyId.value = null
  }
}

async function loadCategories() {
  categoriesLoading.value = true
  try {
    const data = await api.get<any>('/v1/community/admin/categories')
    categories.value = Array.isArray(data) ? data : (data?.items || [])
  } catch (e: any) {
    notify(e.message, 'error')
  } finally {
    categoriesLoading.value = false
  }
}

function loadAll() {
  loadThreads()
  if (tab.value === 'replies') loadReplies()
  if (tab.value === 'categories') loadCategories()
  if (tab.value === 'permissions') loadPermissions()
}

// ─────────────────────────── single moderation ───────────────────────────
async function moderate(thread: any, body: Record<string, unknown>) {
  try {
    await api.patch(`/v1/community/admin/threads/${encodeURIComponent(String(thread.id))}`, body)
    notify(t('وضعیت گفتگو به‌روزرسانی شد.'))
    await loadThreads()
  } catch (e: any) {
    notify(e.message, 'error')
  }
}

function setStatus(thread: any, next: string) {
  void moderate(thread, { status: next, pinned: !!thread.pinned })
}

function toggleLock(thread: any) {
  setStatus(thread, thread.status === 'open' ? 'locked' : 'open')
}

function togglePinned(thread: any) {
  void moderate(thread, { status: thread.status, pinned: !thread.pinned })
}

async function removeThread(thread: any) {
  if (!await askConfirm(t('این گفتگو و همه پاسخ‌های آن برای همیشه حذف شود؟'), t('حذف گفتگو'), t('حذف'))) return
  try {
    await api.delete(endpoints.adminCommunityDeleteThread(thread.id))
    notify(t('گفتگو حذف شد.'))
    await loadThreads()
  } catch (e: any) {
    notify(e.message, 'error')
  }
}

async function moderateReplyAction(reply: any, next: string) {
  try {
    await api.patch(`/v1/community/admin/replies/${encodeURIComponent(String(reply.id))}`, { status: next })
    notify(next === 'published' ? t('پاسخ تایید و منتشر شد.') : t('پاسخ مخفی شد.'))
    await loadReplies()
    await loadThreads()
  } catch (e: any) {
    notify(e.message, 'error')
  }
}

async function removeReply(reply: any) {
  if (!await askConfirm(t('این پاسخ برای همیشه حذف می‌شود. ادامه می‌دهید؟'), t('حذف پاسخ'), t('حذف'))) return
  try {
    await api.delete(endpoints.adminCommunityDeleteReply(reply.id))
    notify(t('پاسخ حذف شد.'))
    await loadReplies()
    await loadThreads()
  } catch (e: any) {
    notify(e.message, 'error')
  }
}

async function toggleCategoryActive(c: any) {
  const next = !c.active
  try {
    await api.patch(`/v1/community/admin/categories/${encodeURIComponent(String(c.id))}`, { active: next })
    c.active = next
    notify(t('دسته‌بندی به‌روزرسانی شد.'))
  } catch (e: any) {
    notify(e.message, 'error')
  }
}

function openThreadComposer() {
  if (!categories.value.some((item:any)=>item.active)) void loadCategories()
  threadModal.value = true
}

function onSharedThreadCreated() {
  threadModal.value = false
  status.value = ''
  page.value = 0
  loadThreads()
}

function openCategoryEditor(c: any | null) {
  editingCategory.value = c
  catForm.value = c
    ? { nameFa: c.nameFa || '', nameEn: c.nameEn || '', slug: c.slug || '', description: c.description || '', iconKey: c.iconKey || '', accentColor: categoryAccent(c), sortOrder: Number(c.sortOrder ?? 0) }
    : emptyCatForm()
  slugTouched.value = !!c && !!catForm.value.slug && catForm.value.slug !== slugify(catForm.value.nameEn)
  categoryModal.value = true
}

watch(() => catForm.value.nameEn, (value) => {
  if (!slugTouched.value) catForm.value.slug = slugify(value)
})

watch(() => catForm.value.slug, (value) => {
  if (value !== slugify(catForm.value.nameEn)) slugTouched.value = true
})

function slugify(value: string) {
  return value.trim().toLowerCase().replace(/[^a-z0-9\u200c]+/g, '-').replace(/^-+|-+$/g, '')
}

async function saveCategory() {
  const form = catForm.value
  const payload = {
    nameFa: form.nameFa,
    nameEn: form.nameEn,
    slug: form.slug || slugify(form.nameEn),
    description: form.description,
    iconKey: form.iconKey,
    accentColor: categoryAccent({ accentColor: form.accentColor }),
    sortOrder: Number(form.sortOrder ?? 0)
  }
  catSaving.value = true
  try {
    if (editingCategory.value) {
      await api.patch(`/v1/community/admin/categories/${encodeURIComponent(String(editingCategory.value.id))}`, payload)
    } else {
      await api.post('/v1/community/admin/categories', payload)
    }
    notify(t('دسته‌بندی ذخیره شد.'))
    categoryModal.value = false
    await loadCategories()
  } catch (e: any) {
    notify(e.message, 'error')
  } finally {
    catSaving.value = false
  }
}

onMounted(() => {
  loadThreads(); loadReplies(); loadCategories()
  // game filter list + thread picker (for the replies filter)
  api.get<any>('/v1/categories').then((rows) => { games.value = Array.isArray(rows) ? rows : (rows?.items || []) }).catch(() => {})
  api.get<any>('/v1/community/admin/thread-options?limit=50').then((rows) => { threadOptions.value = Array.isArray(rows) ? rows : [] }).catch(() => {})
})
</script>

<style scoped>
.admin-community-view { display: flex; flex-direction: column; gap: 16px }
.pending-chips { display: inline-flex; align-items: center; gap: 7px; flex-wrap: wrap }

/* ─────────── status chips (open=green · locked=amber · hidden=red · pending=amber pulsing) ─────────── */
.status-chip { display: inline-flex; align-items: center; gap: 6px; flex: none; padding: 4px 10px; border: 1px solid var(--line-strong); border-radius: 999px; background: rgba(255, 255, 255, .03); color: #b9c3d2; font-size: 9.5px; font-weight: 800; line-height: 1.6 }
.status-chip .dot { width: 6px; height: 6px; border-radius: 50%; background: currentColor }
.sc-open { border-color: rgba(126, 212, 176, .38); background: rgba(126, 212, 176, .09); color: #7ed4b0 }
.sc-open .dot { box-shadow: 0 0 8px rgba(126, 212, 176, .75) }
.sc-locked { border-color: rgba(231, 189, 122, .38); background: rgba(231, 189, 122, .09); color: #e7bd7a }
.sc-locked .dot { box-shadow: 0 0 8px rgba(231, 189, 122, .7) }
.sc-hidden { border-color: rgba(237, 146, 157, .38); background: rgba(237, 146, 157, .09); color: #ed929d }
.sc-hidden .dot { box-shadow: 0 0 8px rgba(237, 146, 157, .7) }
.sc-pending { border-color: rgba(231, 189, 122, .45); background: rgba(231, 189, 122, .11); color: #eccf9e }
.sc-pending .dot { animation: chip-pulse 1.5s ease-in-out infinite }
.sc-published { border-color: rgba(142, 214, 231, .38); background: rgba(142, 214, 231, .09); color: #8ed6e7 }
.pinned-chip { border-color: rgba(200, 241, 105, .4); background: rgba(200, 241, 105, .1); color: #c8f169 }
@keyframes chip-pulse { 0%, 100% { opacity: 1; box-shadow: 0 0 0 0 rgba(231, 189, 122, .5) } 50% { opacity: .45; box-shadow: 0 0 0 4px rgba(231, 189, 122, 0) } }

/* ─────────── unified toolbar ─────────── */
.admin-toolbar { display: flex; flex-direction: column; gap: 13px; padding: 14px 16px }
.toolbar-top { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap }
.toolbar-tabs { flex-wrap: wrap }
.tab-badge { display: inline-grid; place-items: center; min-width: 16px; padding: 0 5px; margin-inline-start: 5px; border-radius: 999px; background: rgba(231, 189, 122, .22); color: #eccf9e; font-size: 8.5px; font-weight: 900 }
.toolbar-metrics { display: inline-flex; align-items: center; gap: 8px; flex-wrap: wrap }
.metric-chip { display: inline-flex; align-items: center; gap: 7px; padding: 6px 11px; border: 1px solid rgba(200, 241, 105, .22); border-radius: 999px; background: rgba(200, 241, 105, .05); color: #c8f169; font-size: 10px; font-weight: 800 }
.toolbar-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; padding-top: 12px; border-top: 1px solid var(--line) }
.toolbar-filters { display: flex; align-items: center; gap: 9px; flex-wrap: wrap; flex: 1; min-width: 0 }
.toolbar-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap }
.toolbar-note { margin: 0; color: #8fa0b3; font-size: 10.5px; line-height: 1.9 }
.community-admin-search { max-width: 250px; min-width: 190px }
.community-admin-select { min-width: 180px }

/* ─────────── status count chips row ─────────── */
.status-count-row { display: flex; align-items: center; gap: 7px; flex-wrap: wrap }
.count-chip { display: inline-flex; align-items: center; gap: 7px; padding: 5.5px 11px; border: 1px solid var(--line-strong); border-radius: 999px; background: rgba(255, 255, 255, .025); color: #aeb9c8; font-size: 10px; font-weight: 700; cursor: pointer; transition: border-color .16s, background .16s, transform .16s }
.count-chip .dot { width: 6px; height: 6px; border-radius: 50%; background: currentColor }
.count-chip b { padding: 0 6px; border-radius: 999px; background: rgba(255, 255, 255, .06); color: #dfe7f0; font-size: 9.5px; font-variant-numeric: tabular-nums }
.count-chip:hover { border-color: rgba(200, 241, 105, .35); transform: translateY(-1px) }
.count-chip.active { border-color: rgba(200, 241, 105, .55); background: rgba(200, 241, 105, .1); color: #d9f99d }
.count-chip.active b { background: rgba(200, 241, 105, .18); color: #eafbc2 }
.count-hint { color: #66788d; font-size: 8.5px }

/* ─────────── bulk moderation bar ─────────── */
.bulk-bar { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; padding: 12px 16px; border-color: rgba(200, 241, 105, .35); background: linear-gradient(120deg, rgba(200, 241, 105, .08), rgba(13, 20, 30, .85)); box-shadow: 0 0 24px rgba(200, 241, 105, .06) }
.bulk-info { display: inline-flex; align-items: center; gap: 9px; color: #dfe9d4; font-size: 11px }
.bulk-info b { color: #c8f169; font-size: 14px }
.bulk-info svg { color: #c8f169 }
.bulk-progress { color: #c8f169; font-size: 10px; font-variant-numeric: tabular-nums }
.bulk-clear { display: inline-flex; align-items: center; gap: 5px; padding: 5px 9px; border: 1px solid var(--line-strong); border-radius: 8px; background: transparent; color: #9aa9bb; font-size: 9.5px; cursor: pointer }
.bulk-clear:hover { border-color: rgba(237, 146, 157, .4); color: #ed929d }
.bulk-actions { display: flex; align-items: center; gap: 7px; flex-wrap: wrap }
.bulk-delete { color: #f4b3bb }

/* ─────────── thread list ─────────── */
.list-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; padding: 10px 16px }
.list-head-meta { color: #7c8899; font-size: 9.5px }
.admin-thread-list { display: flex; flex-direction: column; gap: 12px }
.thread-card { display: flex; align-items: flex-start; gap: 13px; padding: 16px 18px; transition: border-color .18s, box-shadow .18s }
.thread-card:hover { border-color: rgba(200, 241, 105, .28) }
.thread-card.selected { border-color: rgba(200, 241, 105, .55); background: linear-gradient(120deg, rgba(200, 241, 105, .06), rgba(255, 255, 255, .015)); box-shadow: 0 0 0 1px rgba(200, 241, 105, .12), 0 12px 30px rgba(0, 0, 0, .25) }
.thread-card.is-pending { border-color: rgba(231, 189, 122, .3) }
.thread-select { flex: none; padding-top: 3px }
.thread-main { display: flex; flex-direction: column; gap: 9px; flex: 1; min-width: 0 }
.thread-card-head { display: flex; align-items: center; gap: 7px; flex-wrap: wrap }
.thread-category-chip { color: #e6eadf }
.thread-title { margin: 0; color: #e8eaef; font-size: 13.5px; font-weight: 900; line-height: 1.6 }
.thread-body { margin: 0; color: #a7b2c2; font-size: 10.5px; line-height: 1.9; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden }
.thread-meta { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap }
.thread-author { display: inline-flex; align-items: center; gap: 8px; color: #b9c3d2; font-size: 10px; font-weight: 700 }
.thread-avatar { display: grid; place-items: center; width: 26px; height: 26px; border: 1px solid var(--line-strong); border-radius: 8px; background: linear-gradient(140deg, rgba(200, 241, 105, .18), rgba(255, 255, 255, .035)); color: #efffc9; font-size: 10px; font-weight: 900 }
.thread-meta-items { display: inline-flex; gap: 6px; flex-wrap: wrap }
.thread-actions { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; padding-top: 10px; border-top: 1px solid var(--line) }
.thread-delete { color: #f4b3bb }

/* ─────────── replies ─────────── */
.admin-reply-list { display: flex; flex-direction: column; gap: 12px }
.reply-card { display: flex; flex-direction: column; gap: 9px; padding: 15px 18px }
.reply-card.is-pending { border-color: rgba(231, 189, 122, .32); background: linear-gradient(140deg, rgba(231, 189, 122, .045), rgba(255, 255, 255, .01)) }
.reply-card-head { display: flex; align-items: center; gap: 9px; flex-wrap: wrap }
.reply-thread-link { display: inline-flex; align-items: center; gap: 6px; color: #c8f169; font-size: 10.5px; font-weight: 700; text-decoration: none; overflow: hidden; text-overflow: ellipsis; white-space: nowrap }
.reply-thread-link:hover { color: #e5f7b5 }
.reply-when { margin-inline-start: auto; color: #7c8899; font-size: 9px }
.reply-body { margin: 0; color: #b9c3d2; font-size: 11px; line-height: 1.95; white-space: pre-wrap; word-break: break-word }
.reply-card-foot { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap }
.reply-actions { display: inline-flex; align-items: center; gap: 7px; flex-wrap: wrap }
.reply-reject { color: #f4b3bb }

/* ─────────── permissions ─────────── */
.perm-search { max-width: 420px }
.perm-hint { display: flex; align-items: center; gap: 11px; padding: 13px 17px; border: 1px solid rgba(200, 241, 105, .25); background: rgba(200, 241, 105, .05); color: #b9c3d2; font-size: 10.5px; line-height: 1.9 }
.perm-hint svg { flex: none }
.perm-list { display: flex; flex-direction: column; gap: 9px }

/* ─────────── categories grid ─────────── */
.category-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px }
.category-card { display: flex; flex-direction: column; gap: 10px; padding: 16px 18px; transition: border-color .18s, transform .18s }
.category-card:hover { border-color: rgba(200, 241, 105, .3); transform: translateY(-2px) }
.category-card.inactive { opacity: .62 }
.category-card-head { display: flex; align-items: center; gap: 11px }
.category-dot { flex: none; width: 10px; height: 10px; border-radius: 50%; background: var(--accent); box-shadow: 0 0 10px var(--accent) }

/* accent color picker (category modal) */
.swatch-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap }
.swatch { width: 30px; height: 30px; padding: 0; border: 2px solid rgba(255, 255, 255, .14); border-radius: 10px; cursor: pointer; transition: transform .15s, border-color .15s, box-shadow .15s }
.swatch:hover { transform: translateY(-2px) }
.swatch.on { border-color: #fff; box-shadow: 0 0 0 2px rgba(255, 255, 255, .12), 0 0 10px currentColor }
.swatch-native { width: 34px; height: 32px; padding: 2px; border: 1px solid var(--line-strong); border-radius: 10px; background: rgba(255, 255, 255, .03); cursor: pointer }
.swatch-hex { padding: 5px 10px; border: 1px solid var(--line); border-radius: 8px; background: rgba(255, 255, 255, .02); color: #aeb9c8; font: 800 10px ui-monospace, monospace; direction: ltr }
.category-id { display: flex; flex-direction: column; gap: 2px; flex: 1; min-width: 0 }
.category-id b { color: #e6eaf2; font-size: 12.5px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap }
.category-id small { color: #7c8899; font-size: 9px }
.category-desc { margin: 0; color: #8fa0b3; font-size: 10px; line-height: 1.9; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden }
.category-card-foot { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin-top: auto; padding-top: 10px; border-top: 1px solid var(--line) }
.category-card-foot .btn { margin-inline-start: auto }

/* ─────────── skeletons ─────────── */
.thread-skeletons { display: flex; flex-direction: column; gap: 12px }
.skeleton-thread { height: 132px; border-radius: 18px }
.skeleton-row { height: 64px; border-radius: 14px }

.color-input { padding: 4px; height: 42px; cursor: pointer }

/* form controls inside modals (category editor) */
.admin-community-view .form-control { width: 100%; padding: 11px 12px; border: 1px solid var(--line-strong); border-radius: 11px; background: #0b131d; color: var(--text); font: inherit; font-size: 11px; outline: 0 }
.admin-community-view .form-control:focus { border-color: rgba(200, 241, 105, .5); box-shadow: 0 0 0 3px rgba(200, 241, 105, .07) }

/* ─────────── responsive ─────────── */
@media (max-width: 980px) {
  .reply-when { display: none }
  .category-grid { grid-template-columns: 1fr }
}
@media (max-width: 700px) {
  .admin-toolbar { padding: 12px 13px }
  .toolbar-top, .toolbar-row { flex-direction: column; align-items: stretch }
  .toolbar-filters, .toolbar-actions { width: 100% }
  .community-admin-search, .community-admin-select, .perm-search { max-width: none; width: 100%; flex: 1 1 100% }
  .toolbar-actions > * { flex: 1; justify-content: center }
  .status-count-row { width: 100% }
  .count-hint { display: none }
  .bulk-bar { flex-direction: column; align-items: stretch }
  .bulk-info { flex-wrap: wrap }
  .bulk-actions > * { flex: 1; justify-content: center }
  .thread-card { flex-direction: column; gap: 10px; padding: 14px }
  .thread-select { padding-top: 0 }
  .thread-meta, .reply-card-foot { flex-direction: column; align-items: flex-start }
  .toolbar-metrics { width: 100% }
}
</style>
