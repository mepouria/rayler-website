<template>
  <div class="view-stack">
    <SectionHeading
      :eyebrow="$t('SITE SETTINGS')"
      :title="$t('تنظیمات سایت')"
      :description="$t('رفتار بخش‌های مختلف سایت را از این‌جا کنترل کنید؛ تغییرها بلافاصله اعمال می‌شوند.')"/>

    <div v-if="loading" class="empty-inline">{{ $t('در حال دریافت اطلاعات...') }}</div>

    <template v-else>
      <section class="content-panel liquid-glass maintenance-panel">
        <div class="panel-heading">
          <div>
            <span class="eyebrow">PLATFORM CONTROL</span>
            <h2>{{ $t('حالت تعمیرات') }}</h2>
            <p>{{ $t('دسترسی کاربران را در زمان نگهداری کنترل کنید. مالک می‌تواند از مسیرهای مدیریتی اضطراری همچنان وارد شود.') }}</p>
          </div>
          <button class="btn btn-primary" :disabled="maintenanceSaving" @click="saveMaintenance">
            <Loader2 v-if="maintenanceSaving" :size="14" class="spin" />
            {{ maintenanceSaving ? $t('در حال ذخیره...') : $t('ذخیره حالت تعمیرات') }}
          </button>
        </div>
        <div class="maintenance-body">
          <div class="segmented maintenance-segmented">
            <button
              v-for="option in maintenanceOptions"
              :key="option.value"
              type="button"
              :class="{active: maintenanceMode === option.value}"
              :disabled="maintenanceSaving"
              @click="maintenanceMode = option.value"
            >
              <component :is="option.icon" :size="13" />
              {{ option.label }}
            </button>
          </div>
          <p class="maintenance-hint">{{ maintenanceHint }}</p>
          <label class="form-field">
            <span>{{ $t('پیام نمایش داده‌شده به کاربران') }}</span>
            <textarea v-model="maintenanceMessage" class="form-control" rows="2" maxlength="500" :disabled="maintenanceSaving" />
          </label>
        </div>
      </section>

      <div class="settings-grid">
        <div
          v-for="item in settingItems"
          :key="item.key"
          class="content-panel liquid-glass liquid-glass-hover settings-card"
          :class="{busy: savingKey === item.key}"
        >
          <span class="settings-icon"><component :is="item.icon" :size="18" :stroke-width="1.8" /></span>
          <div class="settings-card-text">
            <b>{{ item.title }}</b>
            <small>{{ item.description }}</small>
          </div>
          <AppSwitch
            :model-value="Boolean(settings[item.key])"
            :disabled="savingKey !== null"
            @update:model-value="toggleSetting(item.key)"/>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, markRaw, onMounted, reactive, ref, type Component } from 'vue'
import { Eye, Globe, Loader2, MessageCircle, MessagesSquare, Newspaper, Power, Server, ShieldCheck } from 'lucide-vue-next'
import { api, endpoints, notify } from '../api/client'
import { t } from '../i18n'
import SectionHeading from '../components/SectionHeading.vue'
import AppSwitch from '../components/ui/AppSwitch.vue'

const settings = reactive<Record<string, boolean>>({
  reviews_require_approval: false,
  community_require_thread_approval: false,
  support_live_chat_enabled: false,
  news_comments_enabled_by_default: true,
  news_comments_require_approval: true
})
const loading = ref(true)
const savingKey = ref<string | null>(null)
const maintenanceMode = ref<'off'|'website'|'platform'>('off')
type MaintenanceMode = 'off' | 'website' | 'platform'
const maintenanceMessage = ref('در حال انجام به‌روزرسانی برنامه‌ریزی‌شده هستیم. لطفاً کمی بعد مراجعه کنید.')
const maintenanceSaving = ref(false)

const maintenanceOptions = computed<Array<{ value: MaintenanceMode; label: string; hint: string; icon: Component }>>(() => [
  { value: 'off', label: t('خاموش'), hint: t('پلتفرم در دسترس همه کاربران'), icon: markRaw(Power) },
  { value: 'website', label: t('فقط وب‌سایت'), hint: t('رابط عمومی در حالت تعمیرات'), icon: markRaw(Globe) },
  { value: 'platform', label: t('کل پلتفرم (وب‌سایت و API)'), hint: t('مسیرهای API عادی نیز متوقف می‌شوند'), icon: markRaw(Server) }
])

const maintenanceHint = computed(() =>
  maintenanceMode.value === 'off'
    ? t('پلتفرم در دسترس است.')
    : maintenanceMode.value === 'website'
      ? t('فقط رابط وب‌سایت برای کاربران بسته می‌شود.')
      : t('APIهای عادی نیز با پاسخ 503 متوقف می‌شوند.'))

const settingItems = computed(() => [
  {
    key: 'reviews_require_approval',
    icon: markRaw(ShieldCheck),
    title: t('نظرات نیاز به تایید ادمین'),
    description: t('نظرهای جدید پیش از انتشار، در صف تایید مدیر قرار می‌گیرند.')
  },
  {
    key: 'community_require_thread_approval',
    icon: markRaw(MessagesSquare),
    title: t('گفت‌وگوهای جدید نیاز به تایید'),
    description: t('موضوع‌های تازه انجمن تا تایید مدیر برای دیگران نمایش داده نمی‌شوند.')
  },
  {
    key: 'support_live_chat_enabled',
    icon: markRaw(MessageCircle),
    title: t('پشتیبانی آنلاین'),
    description: t('گفت‌وگوی زنده پشتیبانی برای کاربران سایت فعال می‌ماند.')
  },
  {
    key: 'news_comments_enabled_by_default',
    icon: markRaw(Newspaper),
    title: t('فعال بودن پیش‌فرض دیدگاه‌های Intel'),
    description: t('هنگام ساخت مطلب جدید، امکان ثبت دیدگاه به‌صورت پیش‌فرض روشن باشد.')
  },
  {
    key: 'news_comments_require_approval',
    icon: markRaw(Eye),
    title: t('تایید مدیر برای دیدگاه‌های Intel'),
    description: t('دیدگاه‌های جدید تا زمان تایید مدیر در صفحه عمومی نمایش داده نمی‌شوند.')
  }
])

async function load() {
  loading.value = true
  try {
    const data = await api.get<any>(endpoints.adminSettings)
    Object.keys(settings).forEach((key) => { settings[key] = Boolean(data?.[key]) }); maintenanceMode.value = ['off','website','platform'].includes(data?.maintenance_mode) ? data.maintenance_mode : 'off'; maintenanceMessage.value = data?.maintenance_message || maintenanceMessage.value
  } catch (e: any) {
    notify(e.message, 'error')
  } finally {
    loading.value = false
  }
}

async function saveMaintenance(){maintenanceSaving.value=true;try{await api.patch(endpoints.adminSettings,{maintenance_mode:maintenanceMode.value,maintenance_message:maintenanceMessage.value});notify(t('تنظیمات تعمیرات ذخیره شد.'))}catch(e:any){notify(e.message,'error')}finally{maintenanceSaving.value=false}}

async function toggleSetting(key: string) {
  const next = !settings[key]
  const previous = settings[key]
  settings[key] = next
  savingKey.value = key
  try {
    await api.patch(endpoints.adminSettings, { [key]: next })
    notify(t('تنظیمات ذخیره شد.'))
  } catch (e: any) {
    settings[key] = previous
    notify(e.message, 'error')
  } finally {
    savingKey.value = null
  }
}

onMounted(load)
</script>

<style scoped>
.maintenance-panel { margin-bottom: 18px }
.maintenance-body { display: grid; gap: 13px }
.maintenance-segmented { width: fit-content; max-width: 100%; flex-wrap: wrap }
.maintenance-segmented button:disabled { opacity: .55; cursor: default }
.maintenance-hint { margin: 0; color: var(--muted); font-size: 10px }
.maintenance-body .form-field { display: grid; gap: 7px }
.maintenance-body .form-field > span { font-size: 11px; font-weight: 800 }
.settings-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 14px; align-items: stretch }
.settings-card { display: flex; align-items: center; gap: 13px; padding: 16px 17px; transition: opacity .18s }
.settings-card.busy { opacity: .7 }
.settings-icon { display: grid; place-items: center; flex: none; width: 42px; height: 42px; border: 1px solid rgba(200, 241, 105, .26); border-radius: 13px; background: rgba(200, 241, 105, .07); color: #c8f169 }
.settings-card-text { display: flex; flex-direction: column; gap: 4px; flex: 1; min-width: 0 }
.settings-card-text b { color: #e6eaf2; font-size: 12.5px }
.settings-card-text small { color: #7c8899; font-size: 10px; line-height: 1.8 }
.spin { animation: spin 1s linear infinite }
@keyframes spin { to { transform: rotate(360deg) } }
@media (max-width: 560px) {
  .panel-heading { flex-direction: column; align-items: flex-start }
  .maintenance-segmented { width: 100% }
  .maintenance-segmented button { flex: 1; justify-content: center }
}
</style>
