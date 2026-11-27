<template>
  <!--
    UserPicker: search users by username / phone / display name and pick
    from a live result list. Replaces the old raw "type database IDs" inputs.
  -->
  <div class="user-picker" :class="{ 'user-picker-open': open }">
    <div class="app-input-wrap user-picker-search">
      <Search :size="15" />
      <input
        v-model="query"
        type="text"
        :placeholder="placeholder || t('جستجوی کاربر (نام کاربری یا شماره موبایل)')"
        :disabled="disabled"
        @input="onSearch"
        @focus="open = results.length > 0"
      >
      <InlineLoader v-if="searching" :px="13" />
    </div>

    <!-- live results -->
    <div v-if="open && results.length" class="user-picker-results">
      <button
        v-for="user in results"
        :key="user.id"
        type="button"
        class="user-picker-result"
        @click="pick(user)"
      >
        <span class="user-picker-avatar">{{ avatarLetter(user) }}</span>
        <span class="user-picker-info">
          <b>{{ user.username }}</b>
          <small v-if="user.display_name || user.displayName">{{ user.display_name || user.displayName }}</small>
          <small v-if="user.phone" dir="ltr">{{ user.phone }}</small>
        </span>
        <Plus :size="14" />
      </button>
    </div>

    <!-- picked users as chips -->
    <div v-if="model.length" class="user-picker-chips">
      <span v-for="user in model" :key="user.id" class="user-picker-chip">
        <b>{{ user.username }}</b>
        <small v-if="user.phone" dir="ltr">{{ user.phone }}</small>
        <button type="button" :aria-label="t('حذف')" :disabled="disabled" @click="remove(user)"><X :size="12" /></button>
      </span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { Plus, Search, X } from 'lucide-vue-next'
import { api, endpoints } from '../../api/client'
import { t } from '../../i18n'
import InlineLoader from './InlineLoader.vue'

export interface PickedUser {
  id: string
  database_id?: number
  username: string
  display_name?: string | null
  displayName?: string | null
  phone?: string | null
}

const props = withDefaults(defineProps<{
  modelValue: PickedUser[]
  placeholder?: string
  disabled?: boolean
}>(), { placeholder: '', disabled: false })

const emit = defineEmits<{ (e: 'update:modelValue', value: PickedUser[]): void }>()

const query = ref('')
const results = ref<any[]>([])
const searching = ref(false)
const open = ref(false)
let searchTimer: number | null = null

const model = ref<PickedUser[]>([...props.modelValue])

function sync() {
  emit('update:modelValue', [...model.value])
}

function onSearch() {
  if (searchTimer) window.clearTimeout(searchTimer)
  if (query.value.trim().length < 2) {
    results.value = []
    open.value = false
    return
  }
  searchTimer = window.setTimeout(async () => {
    searching.value = true
    try {
      const data = await api.get<any>(endpoints.adminUserSearch(query.value.trim(), 10))
      results.value = Array.isArray(data?.items) ? data.items : []
      open.value = results.value.length > 0
    } catch {
      results.value = []
    } finally {
      searching.value = false
    }
  }, 350)
}

function pick(user: any) {
  const picked: PickedUser = {
    id: user.id,
    database_id: user.database_id,
    username: user.username,
    display_name: user.display_name ?? user.displayName ?? null,
    displayName: user.display_name ?? user.displayName ?? null,
    phone: user.phone ?? null,
  }
  if (model.value.some((existing) => existing.id === picked.id || existing.database_id === picked.database_id)) return
  model.value.push(picked)
  query.value = ''
  results.value = []
  open.value = false
  sync()
}

function remove(user: PickedUser) {
  model.value = model.value.filter((existing) => existing.id !== user.id)
  sync()
}

function avatarLetter(user: any): string {
  const name = String(user.username || '?')
  return name.charAt(0).toUpperCase()
}
</script>

<style scoped>
.user-picker{position:relative;display:grid;gap:8px}
.user-picker-search{z-index:1}
.user-picker-results{position:absolute;top:calc(100% + 6px);inset-inline:0;z-index:var(--z-popover, 300);max-height:250px;overflow:auto;border:1px solid rgba(177,199,220,.14);border-radius:13px;background:#0d1520f5;backdrop-filter:blur(14px);box-shadow:0 20px 44px rgba(0,0,0,.5)}
.user-picker-result{display:flex;align-items:center;gap:10px;width:100%;padding:10px 12px;border:0;background:transparent;color:#dbe4ee;cursor:pointer;text-align:start;font-family:inherit}
.user-picker-result:hover{background:rgba(200,241,105,.07)}
.user-picker-avatar{display:grid;place-items:center;width:32px;height:32px;flex:none;border-radius:50%;background:linear-gradient(135deg,#22303f,#131c27);color:#c8f169;font-size:12px;font-weight:800}
.user-picker-info{flex:1;min-width:0;display:grid;gap:1px}
.user-picker-info b{font-size:11.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.user-picker-info small{color:#7f8fa1;font-size:9px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.user-picker-chips{display:flex;flex-wrap:wrap;gap:6px}
.user-picker-chip{display:inline-flex;align-items:center;gap:7px;padding:5px 7px 5px 11px;border-radius:999px;border:1px solid rgba(200,241,105,.3);background:rgba(200,241,105,.08)}
.user-picker-chip b{color:#dff6a8;font-size:10.5px}
.user-picker-chip small{color:#8fa0b3;font-size:9px}
.user-picker-chip button{display:grid;place-items:center;width:18px;height:18px;border:0;border-radius:50%;background:rgba(237,146,157,.15);color:#ed929d;cursor:pointer}
.user-picker-chip button:hover{background:rgba(237,146,157,.3)}
</style>
