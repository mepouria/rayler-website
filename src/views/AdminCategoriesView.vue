<template>
  <div class="view-stack">
    <div class="page-heading-row">
      <div>
        <span class="eyebrow">GAME LIBRARY</span>
        <h1>{{ $t('بازی\u200cها') }}</h1>
        <p>{{ $t('هویت بصری بازی\u200cها، آیکون‌ها و اتصال آن\u200cها به محصولات را مدیریت کنید.') }}</p>
      </div>
      <button class="btn btn-primary" @click="openEditor()">
        <Plus :size="16" />
        {{ $t('بازی جدید') }}
      </button>
    </div>

    <div class="search-toolbar">
      <span class="chip chip-accent">
        <span class="chip-dot"></span>
        {{ games.length }} {{ $t('بازی ثبت\u200cشده') }}
      </span>
      <span class="toolbar-divider"></span>
      <button class="btn btn-outline btn-sm" :disabled="loading" @click="load">
        <RefreshCw :size="14" />
        {{ $t('بروزرسانی') }}
      </button>
    </div>

    <div v-if="loading" class="empty-inline">{{ $t('در حال بارگذاری بازی\u200cها...') }}</div>

    <div v-else-if="games.length" class="games-grid">
      <article
        v-for="g in games"
        :key="g.id"
        class="game-card content-panel liquid-glass liquid-glass-hover"
        :style="{ '--game-color': g.accentColor || '#7385a6' }"
      >
        <div class="game-card-head">
          <div class="game-icon">
            <img v-if="g.iconUrl" :src="g.iconUrl" :alt="g.nameEn || g.slug" />
            <Gamepad2 v-else :size="26" :stroke-width="1.5" />
          </div>
          <div class="game-names">
            <h3>{{ g.nameFa || g.nameEn || g.slug }}</h3>
            <span>{{ g.nameEn || '—' }}</span>
          </div>
          <span class="status-pill" :class="g.active ? 'status-active' : 'status-hidden'">
            <i></i>
            {{ g.active ? $t('فعال') : $t('غیرفعال') }}
          </span>
        </div>

        <p class="game-desc" :title="g.descriptionFa || g.descriptionEn || ''">{{ g.descriptionFa || g.descriptionEn || $t('بدون توضیحات') }}</p>

        <div class="game-card-foot">
          <div class="game-chips">
            <span class="game-chip"><span class="game-dot"></span>{{ g.slug }}</span>
            <span class="chip chip-accent">
              <Package :size="12" />
              {{ g.productCount ?? 0 }} {{ $t('محصول') }}
            </span>
            <span class="chip">
              {{ $t('ترتیب') }}: <b>{{ g.sortOrder ?? 0 }}</b>
            </span>
          </div>
          <div class="game-actions">
            <button class="btn btn-outline btn-xs" @click="openEditor(g)">
              <Pencil :size="13" />
              {{ $t('ویرایش') }}
            </button>
            <button class="btn btn-quiet btn-xs delete-btn" @click="removeGame(g)">
              <Trash2 :size="13" />
              {{ $t('حذف') }}
            </button>
          </div>
        </div>
      </article>
    </div>

    <div v-else class="empty-inline">{{ $t('هنوز بازی\u200cای ثبت نشده است. اولین بازی را بسازید.') }}</div>

    <!-- Game editor -->
    <AppModal
      :open="editorOpen"
      :title="editing ? $t('ویرایش بازی') : $t('بازی جدید')"
      :subtitle="editing ? editing.slug : $t('شناسه، نام، رنگ و آیکون بازی را تعیین کنید.')"
      :width="660"
      @close="editorOpen = false"
    >
      <div class="form-grid">
        <div class="form-field">
          <label>{{ $t('شناسه یکتا (Slug)') }} <span class="required">*</span></label>
          <input
            v-model.trim="form.slug"
            class="form-control"
            dir="ltr"
            placeholder="battlefield"
            :disabled="!!editing"
          />
          <span v-if="editing" class="form-hint">{{ $t('شناسه بازی پس از ایجاد قابل تغییر نیست.') }}</span>
        </div>
        <div class="form-field">
          <label>{{ $t('ترتیب نمایش') }}</label>
          <input v-model.number="form.sortOrder" class="form-control" type="number" min="0" max="9999" />
        </div>
        <div class="form-field">
          <label>{{ $t('نام فارسی') }} <span class="required">*</span></label>
          <input v-model.trim="form.nameFa" class="form-control" maxlength="100" />
        </div>
        <div class="form-field">
          <label>{{ $t('نام انگلیسی') }} <span class="required">*</span></label>
          <input v-model.trim="form.nameEn" class="form-control" dir="ltr" maxlength="100" />
        </div>
        <div class="form-field full">
          <label>{{ $t('توضیح کوتاه فارسی (کارت بازی)') }}</label>
          <textarea v-model.trim="form.descriptionFa" class="form-control" rows="2" maxlength="20"></textarea>
          <span class="form-hint desc-counter">{{ form.descriptionFa.length }}/۲۰</span>
        </div>
        <div class="form-field full">
          <label>{{ $t('توضیح کوتاه انگلیسی (کارت بازی)') }}</label>
          <textarea v-model.trim="form.descriptionEn" class="form-control" rows="2" dir="ltr" maxlength="20"></textarea>
          <span class="form-hint desc-counter">{{ form.descriptionEn.length }}/۲۰</span>
        </div>
        <div class="form-field">
          <label>{{ $t('رنگ شاخص بازی') }}</label>
          <div class="color-row">
            <input v-model="form.accentColor" class="color-input" type="color" />
            <code class="color-code">{{ form.accentColor }}</code>
          </div>
        </div>
        <div class="form-field">
          <label>{{ $t('آیکون بازی') }}</label>
          <AppFileInput v-model="iconFile" compact accept="image/png,image/jpeg" :placeholder="$t('PNG یا JPEG')" />
          <span class="form-hint">{{ $t('آیکون انتخاب\u200cشده پس از ذخیره بارگذاری می\u200cشود.') }}</span>
        </div>
        <div class="form-field full">
          <AppSwitch v-model="form.active" :label="$t('این بازی در فروشگاه فعال باشد')" />
        </div>
      </div>
      <template #footer>
        <button class="btn btn-quiet" @click="editorOpen = false">{{ $t('انصراف') }}</button>
        <button class="btn btn-primary" :disabled="saving" @click="save">
          <Loader2 v-if="saving" :size="14" class="spin" />
          {{ saving ? $t('در حال ذخیره...') : $t('ذخیره بازی') }}
        </button>
      </template>
    </AppModal>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { Gamepad2, Loader2, Package, Pencil, Plus, RefreshCw, Trash2 } from 'lucide-vue-next'
import { api, askConfirm, notify } from '../api/client'
import { t } from '../i18n'
import AppModal from '../components/ui/AppModal.vue'
import AppFileInput from '../components/ui/AppFileInput.vue'
import AppSwitch from '../components/ui/AppSwitch.vue'

type AnyRecord = Record<string, any>

const games = ref<AnyRecord[]>([])
const loading = ref(true)

const editorOpen = ref(false)
const editing = ref<AnyRecord | null>(null)
const saving = ref(false)
const iconFile = ref<File | null>(null)

const emptyForm = () => ({
  slug: '',
  nameFa: '',
  nameEn: '',
  descriptionFa: '',
  descriptionEn: '',
  accentColor: '#7385a6',
  sortOrder: 0,
  active: true
})

const form = ref<AnyRecord>(emptyForm())

async function load() {
  loading.value = true
  try {
    const data = await api.get<AnyRecord[]>('/v1/admin/categories')
    const list = Array.isArray(data) ? data : []
    games.value = [...list].sort((a, b) => Number(a.sortOrder ?? 0) - Number(b.sortOrder ?? 0))
  } catch (e: any) {
    notify(e.message, 'error')
  } finally {
    loading.value = false
  }
}

function openEditor(g?: AnyRecord) {
  editing.value = g || null
  iconFile.value = null
  form.value = g
    ? {
        slug: String(g.slug ?? ''),
        nameFa: String(g.nameFa ?? ''),
        nameEn: String(g.nameEn ?? ''),
        descriptionFa: String(g.descriptionFa ?? ''),
        descriptionEn: String(g.descriptionEn ?? ''),
        accentColor: String(g.accentColor || '#7385a6'),
        sortOrder: Number(g.sortOrder ?? 0),
        active: Boolean(g.active)
      }
    : emptyForm()
  editorOpen.value = true
}

async function save() {
  if (!form.value.slug || !form.value.nameFa || !form.value.nameEn) {
    notify(t('شناسه و نام فارسی و انگلیسی بازی الزامی هستند.'), 'error')
    return
  }
  saving.value = true
  try {
    const body = {
      slug: form.value.slug,
      nameFa: form.value.nameFa,
      nameEn: form.value.nameEn,
      descriptionFa: form.value.descriptionFa,
      descriptionEn: form.value.descriptionEn,
      accentColor: form.value.accentColor,
      sortOrder: Number(form.value.sortOrder) || 0,
      active: Boolean(form.value.active)
    }

    let result: AnyRecord
    if (editing.value) {
      result = await api.patch<AnyRecord>(`/v1/admin/categories/${editing.value.id}`, body)
    } else {
      result = await api.post<AnyRecord>('/v1/admin/categories', body)
    }

    const gameId = result?.id ?? editing.value?.id
    if (iconFile.value && gameId != null) {
      const fd = new FormData()
      fd.append('file', iconFile.value)
      await api.upload(`/v1/admin/categories/${gameId}/icon`, fd)
    }

    editorOpen.value = false
    notify(t('بازی ذخیره شد.'))
    await load()
  } catch (e: any) {
    notify(e.message, 'error')
  } finally {
    saving.value = false
  }
}

async function removeGame(g: AnyRecord) {
  if (!await askConfirm(
    t('بازی {name} حذف شود؟ بازی\u200cای که محصول دارد قابل حذف نیست.', { name: g.nameFa || g.slug }),
    t('حذف بازی'),
    t('حذف')
  )) return
  try {
    await api.delete(`/v1/admin/categories/${g.id}`)
    notify(t('بازی حذف شد.'))
    await load()
  } catch (e: any) {
    notify(e.message, 'error')
  }
}

onMounted(load)
</script>

<style scoped>
.games-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 16px;
  align-items: stretch;
}

.game-card {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 15px 16px;
  border-radius: 17px;
  border-inline-start: 3px solid var(--game-color);
  transition: border-color .2s, transform .2s, box-shadow .2s;
}

.game-card:hover {
  border-color: color-mix(in srgb, var(--game-color) 55%, var(--line));
  transform: translateY(-3px);
  box-shadow: 0 16px 38px rgba(0, 0, 0, .35);
}

.game-card-head {
  display: flex;
  align-items: center;
  gap: 11px;
}

.game-icon {
  display: grid;
  place-items: center;
  flex: none;
  width: 46px;
  height: 46px;
  border: 1px solid var(--line-strong);
  border-radius: 13px;
  background: color-mix(in srgb, var(--game-color) 14%, rgba(255, 255, 255, .03));
  color: var(--game-color);
  overflow: hidden;
}

.game-icon img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.game-names {
  flex: 1;
  min-width: 0;
}

.game-names h3 {
  margin: 0;
  font-size: 13.5px;
  font-weight: 900;
  color: #f0eaff;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.game-names span {
  color: #697789;
  font-size: 9.5px;
  font-weight: 700;
  direction: ltr;
  display: inline-block;
}

.game-desc {
  margin: 0;
  color: #8b98a9;
  font-size: 10px;
  line-height: 1.9;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.game-card-foot {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding-top: 11px;
  border-top: 1px solid var(--line);
}

.game-chips {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.game-chips .chip b {
  color: #c9d2df;
}

.game-actions {
  display: flex;
  align-items: center;
  gap: 6px;
}

.game-actions .btn:first-child {
  flex: 1;
}

.delete-btn {
  color: #f4b3bb;
  border-color: rgba(237, 146, 157, .3);
}

.delete-btn:hover {
  background: rgba(237, 146, 157, .1);
}

.color-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.color-input {
  flex: none;
  width: 46px;
  height: 40px;
  padding: 3px;
  border: 1px solid var(--line-strong);
  border-radius: 11px;
  background: rgba(255, 255, 255, .03);
  cursor: pointer;
}

.color-code {
  color: #a9c5e8;
  font-family: ui-monospace, monospace;
  font-size: 10.5px;
  direction: ltr;
}

.desc-counter {
  direction: ltr;
  text-align: end;
  font-weight: 800;
}

.spin {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}
</style>
