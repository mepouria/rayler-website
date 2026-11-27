<template>
  <div class="perm-row" :class="{ revoked: !user.allowed }">
    <img v-if="user.avatarUrl" :src="user.avatarUrl" alt="" class="perm-avatar">
    <span v-else class="perm-avatar perm-avatar-fallback">{{ initial }}</span>
    <div class="perm-id">
      <b>{{ user.displayName || user.username || '—' }}</b>
      <small v-if="user.username">@{{ user.username }}</small>
    </div>
    <div class="perm-chips">
      <span v-if="user.superuser" class="chip chip-amber">{{ $t('سوپر ادمین') }}</span>
      <span v-else-if="user.admin" class="chip chip-accent">{{ $t('مدیر') }}</span>
      <span v-if="!user.allowed" class="chip chip-red">{{ $t('دسترسی لغو شده') }}</span>
      <span v-else-if="user.allowed && user.explicit && !user.admin" class="chip chip-green">{{ $t('دسترسی صریح') }}</span>
      <span v-else-if="!user.hasPurchase && !user.admin" class="chip">{{ $t('بدون خرید') }}</span>
      <span v-else-if="user.hasPurchase && !user.admin" class="chip">{{ $t('خریدار') }}</span>
    </div>
    <div class="perm-actions">
      <button
        type="button"
        class="btn btn-sm"
        :class="user.allowed ? 'btn-quiet perm-revoke' : 'btn-primary'"
        :disabled="busy"
        @click="$emit('toggle', user)">
        <ShieldOff v-if="user.allowed" :size="13" />
        <ShieldCheck v-else :size="13" />
        {{ user.allowed ? $t('لغو دسترسی') : $t('اعطای دسترسی') }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { ShieldCheck, ShieldOff } from 'lucide-vue-next'

const props = withDefaults(defineProps<{ user: any; busy?: boolean }>(), { user: null, busy: false })

defineEmits<{ (e: 'toggle', user: any): void }>()

const initial = computed(() => String(props.user?.displayName || props.user?.username || 'R').slice(0, 1).toUpperCase())
</script>

<style scoped>
.perm-row { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; padding: 13px 16px; border: 1px solid var(--line); border-radius: 14px; background: rgba(255, 255, 255, .02); transition: border-color .16s }
.perm-row:hover { border-color: rgba(200, 241, 105, .3) }
.perm-row.revoked { border-color: rgba(237, 146, 157, .3); background: rgba(237, 146, 157, .045) }
.perm-avatar { flex: none; width: 36px; height: 36px; border-radius: 11px; object-fit: cover }
.perm-avatar-fallback { display: grid; place-items: center; background: linear-gradient(140deg, rgba(200, 241, 105, .18), rgba(35, 48, 72, .35)); color: #efffc9; font-size: 12px; font-weight: 900 }
.perm-id { display: flex; flex-direction: column; line-height: 1.5; min-width: 0 }
.perm-id b { color: #e6eaf2; font-size: 12px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap }
.perm-id small { color: #7c8899; font-size: 9px }
.perm-chips { display: inline-flex; align-items: center; gap: 6px; flex-wrap: wrap }
.perm-actions { margin-inline-start: auto }
.perm-revoke { color: #f4b3bb }
.perm-revoke:hover { color: #ed929d }
@media (max-width: 700px) {
  .perm-actions { margin-inline-start: 0; width: 100% }
}
</style>
