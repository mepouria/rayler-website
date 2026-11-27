<template>
  <div class="view-stack admin-system-view">
    <!-- Header -->
    <div class="page-heading-row">
      <div>
        <span class="eyebrow">SYSTEM CORE</span>
        <h1>{{ $t('سیستم و دیتابیس') }}</h1>
        <p>{{ $t('مرور موجودیت‌ها و ردیف‌های دیتابیس رایلر و اجرای مستقیم کوئری SQL روی سرور.') }}</p>
      </div>
      <span class="owner-badge">
        <ShieldAlert :size="14" />
        {{ $t('فقط مالک') }}
      </span>
    </div>

    <div class="segmented sys-tabs">
      <button type="button" :class="{ active: tab === 'entities' }" @click="tab = 'entities'">
        <Database :size="14" /> {{ $t('موجودیت‌ها') }}
      </button>
      <button type="button" :class="{ active: tab === 'sql' }" @click="tab = 'sql'">
        <Terminal :size="14" /> {{ $t('کنسول SQL') }}
      </button>
      <button v-if="auth.isOwner" type="button" :class="{ active: tab === 'sqltasks' }" @click="tab = 'sqltasks'; openSqlTasksTab()">
        <ListChecks :size="14" /> {{ $t('تسک‌های SQL (آرنا)') }}
      </button>
    </div>

    <!-- ============ TAB 1: entity browser ============ -->
    <section v-if="tab === 'entities'" class="sys-layout">
      <aside class="entity-sidebar content-panel">
        <div class="sidebar-head">
          <span class="eyebrow">ENTITIES</span>
          <div class="search-field sidebar-search">
            <Search :size="14" />
            <input v-model.trim="entityQuery" :placeholder="$t('جستجوی موجودیت...')">
          </div>
        </div>

        <div v-if="entitiesLoading" class="sidebar-skeletons">
          <div v-for="n in 9" :key="n" class="rl-skeleton side-sk"></div>
        </div>
        <div v-else class="entity-list">
          <button
            v-for="ent in filteredEntities"
            :key="ent.name"
            type="button"
            class="entity-item"
            :class="{ active: ent.name === entityName }"
            @click="selectEntity(ent.name)"
          >
            <span class="entity-item-name">{{ ent.name }}</span>
            <code class="entity-item-table">{{ ent.table || '—' }}</code>
          </button>
          <div v-if="!filteredEntities.length" class="sidebar-empty">{{ $t('موجودیتی با این نام پیدا نشد.') }}</div>
        </div>
      </aside>

      <div class="entity-main">
        <div v-if="!entityName" class="empty-inline content-panel">{{ $t('برای شروع، یک موجودیت را از فهرست کنار انتخاب کنید.') }}</div>

        <div v-else class="content-panel entity-browser">
          <div class="panel-heading browser-head">
            <div>
              <span class="eyebrow">TABLE DATA</span>
              <h2>{{ activeEntity?.name || entityName }}</h2>
              <p>
                <code class="table-code" dir="ltr">{{ activeEntity?.table || '—' }}</code>
                · {{ faNum(totalRows) }} {{ $t('ردیف') }} · {{ faNum(allFields.length) }} {{ $t('فیلد') }}
              </p>
            </div>
            <button class="btn btn-outline btn-xs" :disabled="rowsLoading" @click="loadRows">
              <RefreshCw :size="13" :class="{ spin: rowsLoading }" /> {{ $t('بروزرسانی') }}
            </button>
          </div>

          <div class="rows-toolbar">
            <div class="search-field rows-search">
              <Search :size="14" />
              <input v-model.trim="rowsQuery" :placeholder="$t('جستجو در فیلدهای متنی این موجودیت...')">
            </div>
            <span class="chip chip-accent">
              {{ $t('ستون‌ها') }}: {{ faNum(visibleFieldNames.length) }}/{{ faNum(allFields.length) }}
            </span>
          </div>

          <div class="fields-chips">
            <button
              v-for="f in allFields"
              :key="f.name"
              type="button"
              class="field-chip"
              :class="{ off: !isVisible(f.name) }"
              :title="fieldTooltip(f)"
              @click="toggleField(f.name)"
            >
              {{ f.name }}<em v-if="f.collection"> []</em>
            </button>
          </div>

          <div class="table-panel entity-table-wrap">
            <div class="data-scroll">
              <table class="data-table">
                <thead>
                  <tr>
                    <th
                      v-for="f in visibleFields"
                      :key="f.name"
                      class="th-sortable"
                      :class="{ sorted: sortField === f.name }"
                      :title="$t('مرتب‌سازی بر اساس {name}', { name: f.name })"
                      @click="toggleSort(f.name)"
                    >
                      <span class="th-inner" dir="ltr">
                        {{ f.name }}
                        <ArrowUp v-if="sortField === f.name && !sortDesc" :size="11" />
                        <ArrowDown v-else-if="sortField === f.name" :size="11" />
                      </span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-if="rowsLoading">
                    <td :colspan="Math.max(1, visibleFields.length)">
                      <div class="table-skeletons">
                        <div v-for="n in 6" :key="n" class="rl-skeleton row-sk"></div>
                      </div>
                    </td>
                  </tr>
                  <tr v-else-if="!rows.length">
                    <td :colspan="Math.max(1, visibleFields.length)" class="table-empty">{{ $t('ردیفی برای این موجودیت پیدا نشد.') }}</td>
                  </tr>
                  <tr v-else v-for="(row, index) in rows" :key="index">
                    <td
                      v-for="f in visibleFields"
                      :key="f.name"
                      class="cell"
                      :class="{ 'cell-id': f.name === 'id' || f.name === 'database_id' }"
                      :data-label="f.name"
                      :title="cellText(row[f.name])"
                    >
                      <span class="cell-text" dir="ltr">{{ cellText(row[f.name]) }}</span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <AppPagination
            :page="rowsPage"
            :size="rowsSize"
            :total="totalRows"
            :sizes="[25]"
            @update:page="rowsPage = $event; loadRows()"
          />
        </div>
      </div>
    </section>

    <!-- ============ TAB 2: SQL console ============ -->
    <section v-else-if="tab === 'sql'" class="content-panel sql-console">
      <div class="sql-warning">
        <AlertTriangle :size="16" />
        <p>{{ $t('این ابزار مستقیماً روی دیتابیس اجرا می‌شود و فقط برای مالک سایت است. یک کوئری در هر اجرا.') }}</p>
      </div>

      <div class="sql-editor-zone">
        <textarea
          v-model="sql"
          class="sql-editor"
          dir="ltr"
          rows="10"
          spellcheck="false"
          placeholder="SELECT * FROM users LIMIT 10;"
        ></textarea>
        <div class="sql-editor-foot">
          <span class="sql-shortcut" dir="ltr">F9 / Ctrl+Enter</span>
          <div class="sql-run-zone">
            <template v-if="needsConfirm">
              <span class="sql-confirm-note">{{ $t('این کوئری داده‌ها را تغییر می‌دهد. برای تایید اجرا دوباره بزنید') }}</span>
              <button type="button" class="btn btn-sm sql-confirm-btn" :disabled="sqlRunning" @click="runSql(true)">
                <Loader2 v-if="sqlRunning" :size="14" class="spin" />
                <ShieldAlert v-else :size="14" />
                {{ $t('اجرا با تایید') }}
              </button>
            </template>
            <button v-else type="button" class="btn btn-primary" :disabled="sqlRunning" @click="runSql(false)">
              <Loader2 v-if="sqlRunning" :size="14" class="spin" />
              <Play v-else :size="14" />
              {{ sqlRunning ? $t('در حال اجرا...') : $t('اجرای کوئری') }}
            </button>
          </div>
        </div>
      </div>

      <div v-if="sqlError" class="sql-error">
        <AlertTriangle :size="15" />
        <pre dir="ltr">{{ sqlError }}</pre>
      </div>

      <div v-if="sqlResult" class="sql-result">
        <template v-if="sqlResult.statement === 'select'">
          <div class="sql-result-meta">
            <span class="chip chip-green"><Table2 :size="12" /> {{ faNum(sqlResult.row_count) }} {{ $t('ردیف') }}</span>
            <span class="chip"><Timer :size="12" /> {{ faNum(sqlResult.elapsed_ms) }} {{ $t('میلی‌ثانیه') }}</span>
            <span v-if="sqlResult.truncated" class="chip chip-amber">
              <AlertTriangle :size="12" /> {{ $t('نمایش به ۵۰۰ ردیف اول محدود شد') }}
            </span>
          </div>
          <div class="table-panel sql-result-wrap">
            <div v-if="selectRows.length" class="data-scroll">
              <table class="data-table sql-table">
                <thead>
                  <tr>
                    <th v-for="c in selectColumns" :key="c" dir="ltr">{{ c }}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="(row, index) in selectRows" :key="index">
                    <td v-for="c in selectColumns" :key="c" :data-label="c" :title="cellText(row[c])">
                      <span class="cell-text" dir="ltr">{{ cellText(row[c]) }}</span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div v-else class="empty-inline">{{ $t('این کوئری نتیجه‌ای برنگرداند.') }}</div>
          </div>
        </template>
        <div v-else class="sql-update-result">
          <CheckCircle2 :size="20" />
          <p><b>{{ faNum(sqlResult.updated ?? 0) }}</b> {{ $t('ردیف تغییر کرد') }}</p>
          <span class="chip"><Timer :size="12" /> {{ faNum(sqlResult.elapsed_ms) }} {{ $t('میلی‌ثانیه') }}</span>
        </div>
      </div>

      <div v-if="history.length" class="sql-history">
        <div class="history-head">
          <span class="eyebrow">HISTORY</span>
          <button type="button" class="btn btn-quiet btn-xs" @click="clearHistory">
            <Trash2 :size="12" /> {{ $t('پاک کردن تاریخچه') }}
          </button>
        </div>
        <div class="history-chips">
          <button
            v-for="(item, index) in history"
            :key="`${index}-${item.slice(0, 12)}`"
            type="button"
            class="history-chip"
            :title="item"
            @click="useHistory(item)"
          >
            <code dir="ltr">{{ shortSql(item) }}</code>
          </button>
        </div>
      </div>
    </section>

    <!-- ============ TAB 3: SQL task jobs (owner-only arena payouts) ============ -->
    <section v-else class="sqltasks-section">
      <div class="content-panel sqltasks-contract">
        <span class="contract-ico"><Info :size="16" /></span>
        <div class="contract-copy">
          <b>{{ $t('قرارداد تسک‌های SQL') }}</b>
          <p>{{ $t('کوئری هر تسک باید یک SELECT تکی باشد و ستون user_id را برگرداند. به هر کاربرِ نتیجه دقیقاً یک‌بار XP/RP تعلق می‌گیرد؛ اجراهای بعدی هیچ‌وقت پاداش تکراری نمی‌دهند.') }}</p>
        </div>
      </div>

      <div class="sqltasks-toolbar">
        <span class="chip chip-accent"><ListChecks :size="12" /> {{ faNum(sqlTasks.length) }} {{ $t('تسک') }}</span>
        <span class="toolbar-spacer"></span>
        <button type="button" class="btn btn-outline btn-sm" :disabled="sqlTasksLoading" @click="loadSqlTasks">
          <RefreshCw :size="13" :class="{ spin: sqlTasksLoading }" /> {{ $t('بروزرسانی') }}
        </button>
        <button type="button" class="btn btn-primary btn-sm" @click="openSqlTaskEditor()">
          <Plus :size="13" /> {{ $t('تسک جدید') }}
        </button>
      </div>

      <div v-if="sqlTasksLoading" class="sqltask-grid">
        <div v-for="n in 3" :key="n" class="rl-skeleton sqltask-skel"></div>
      </div>

      <div v-else-if="sqlTasks.length" class="sqltask-grid">
        <article
          v-for="job in sqlTasks"
          :key="taskIdOf(job)"
          class="content-panel sqltask-card"
          :class="{ off: !job.enabled }"
        >
          <header class="sqltask-head">
            <div class="sqltask-title">
              <b>{{ job.title || $t('بی‌نام') }}</b>
              <small class="mono-id" dir="ltr">#{{ job.id }}</small>
            </div>
            <AppSwitch
              :model-value="!!job.enabled"
              :disabled="busyTaskId === taskIdOf(job)"
              @update:model-value="toggleSqlTask(job, $event)"
            />
          </header>

          <code class="sqltask-query" dir="ltr">{{ shortSql(String(job.query || '')) }}</code>

          <div class="sqltask-chips">
            <span class="chip chip-accent">XP {{ faNum(job.xp) }}</span>
            <span class="chip chip-cyan">RP {{ faNum(job.rp) }}</span>
            <span class="chip"><Clock :size="11" /> {{ $t('هر') }} {{ faNum(job.interval_minutes) }} {{ $t('دقیقه') }}</span>
            <span class="chip"><Repeat :size="11" /> {{ faNum(job.run_count) }} {{ $t('بار اجرا') }}</span>
          </div>

          <div class="sqltask-last">
            <span v-if="job.last_run_at" class="chip" :class="String(job.last_status) === 'ok' ? 'chip-green' : 'chip-red'">
              <CheckCircle2 v-if="String(job.last_status) === 'ok'" :size="11" />
              <AlertTriangle v-else :size="11" />
              {{ String(job.last_status) === 'ok' ? $t('آخرین اجرا موفق') : $t('آخرین اجرا با خطا') }}
            </span>
            <span v-else class="chip">{{ $t('هنوز اجرا نشده') }}</span>
            <span class="chip"><Users :size="11" /> {{ faNum(job.last_rows) }} {{ $t('ردیف') }} · {{ faNum(job.last_granted) }} {{ $t('بازانده') }}</span>
          </div>
          <code v-if="job.last_message" class="sqltask-message" dir="ltr">{{ job.last_message }}</code>
          <small v-if="job.last_run_at" class="sqltask-when">{{ $t('آخرین اجرا') }}: {{ formatDate(job.last_run_at) }}</small>

          <footer class="sqltask-actions">
            <button type="button" class="btn btn-outline btn-xs" :disabled="busyTaskId === taskIdOf(job)" @click="runSqlTaskNow(job)">
              <InlineLoader v-if="busyTaskId === taskIdOf(job)" :px="12" />
              <Play v-else :size="12" />
              {{ $t('اجرای فوری') }}
            </button>
            <button type="button" class="btn btn-quiet btn-xs" @click="openRuns(job)">{{ $t('تاریخچه اجراها') }}</button>
            <button type="button" class="btn btn-quiet btn-xs" @click="openGrants(job)">{{ $t('بازاندها') }}</button>
            <button type="button" class="btn btn-quiet btn-xs" @click="openSqlTaskEditor(job)"><Pencil :size="12" /> {{ $t('ویرایش') }}</button>
            <button type="button" class="btn btn-quiet btn-xs sqltask-delete" @click="deleteSqlTask(job)"><Trash2 :size="12" /> {{ $t('حذف') }}</button>
          </footer>
        </article>
      </div>

      <div v-else class="empty-inline">{{ $t('هنوز تسک SQL نساخته‌اید. با «تسک جدید» پاداش دوره‌ای آرنا را تعریف کنید.') }}</div>
    </section>

    <!-- ═════════ SQL task editor ═════════ -->
    <AppModal
      :open="sqlTaskModalOpen"
      :title="editingSqlTask ? $t('ویرایش تسک SQL') : $t('تسک SQL جدید')"
      :subtitle="editingSqlTask ? String(editingSqlTask.title || '') : $t('پاداش دوره‌ای بر اساس نتیجه یک کوئری')"
      :width="680"
      @close="sqlTaskModalOpen = false"
    >
      <div class="form-stack">
        <div class="form-grid-two">
          <div class="form-field">
            <label>{{ $t('عنوان') }}</label>
            <input v-model.trim="sqlTaskForm.title" class="form-control" maxlength="120" :placeholder="$t('مثلاً: پاداش فعال‌ترین‌های هفته')" />
          </div>
          <div class="form-field">
            <label>{{ $t('فاصله اجرا (دقیقه)') }}</label>
            <input v-model.number="sqlTaskForm.interval_minutes" type="number" min="5" class="form-control" dir="ltr" />
            <small class="form-hint">{{ $t('حداقل ۵ دقیقه — اجرای خودکار هر بازه.') }}</small>
          </div>
        </div>

        <div class="form-field">
          <label>{{ $t('کوئری — SELECT تکی با ستون user_id') }}</label>
          <textarea
            v-model="sqlTaskForm.query"
            class="form-control sqltask-query-input"
            dir="ltr"
            rows="7"
            spellcheck="false"
            placeholder="SELECT user_id FROM ..."
          ></textarea>
        </div>

        <div class="form-grid-two">
          <div class="form-field">
            <label>XP</label>
            <input v-model.number="sqlTaskForm.xp" type="number" min="0" class="form-control" dir="ltr" />
          </div>
          <div class="form-field">
            <label>RP</label>
            <input v-model.number="sqlTaskForm.rp" type="number" min="0" class="form-control" dir="ltr" />
          </div>
        </div>

        <div class="modal-switch-row">
          <div>
            <b>{{ $t('فعال') }}</b>
            <small>{{ $t('تسک غیرفعال اجرا نمی‌شود و پاداشی پرداخت نمی‌کند.') }}</small>
          </div>
          <AppSwitch v-model="sqlTaskForm.enabled" />
        </div>

        <div class="sqltask-contract-inline">
          <Info :size="13" />
          <span>{{ $t('قرارداد: کوئری باید SELECT تکی باشد و ستون user_id را برگرداند؛ هر کاربرِ نتیجه فقط یک‌بار پاداش می‌گیرد حتی اگر دوباره در اجرای بعدی ظاهر شود.') }}</span>
        </div>
      </div>
      <template #footer>
        <button type="button" class="btn btn-quiet" @click="sqlTaskModalOpen = false">{{ $t('انصراف') }}</button>
        <button type="button" class="btn btn-primary" :disabled="sqlTaskSaving" @click="saveSqlTask">
          <InlineLoader v-if="sqlTaskSaving" :px="13" />
          {{ sqlTaskSaving ? $t('در حال ذخیره...') : (editingSqlTask ? $t('ذخیره تغییرات') : $t('ایجاد تسک')) }}
        </button>
      </template>
    </AppModal>

    <!-- ═════════ run history ═════════ -->
    <AppModal
      :open="runsModalOpen"
      :title="$t('تاریخچه اجراها')"
      :subtitle="runsTask ? String(runsTask.title || '') : ''"
      :width="680"
      @close="runsModalOpen = false"
    >
      <div v-if="runsLoading" class="modal-inline-loading"><InlineLoader :px="14" /> {{ $t('در حال دریافت...') }}</div>
      <template v-else>
        <div v-if="runRows.length" class="runs-list">
          <div v-for="(run, index) in runRows" :key="`${String(run.id)}-${index}`" class="run-row">
            <div class="run-row-top">
              <span class="chip" :class="run.status === 'ok' ? 'chip-green' : 'chip-red'">
                <CheckCircle2 v-if="run.status === 'ok'" :size="11" />
                <AlertTriangle v-else :size="11" />
                {{ run.status === 'ok' ? $t('موفق') : $t('خطا') }}
              </span>
              <span class="chip"><Table2 :size="11" /> {{ faNum(run.rows) }} {{ $t('ردیف') }}</span>
              <span class="chip chip-accent">{{ faNum(run.granted) }} {{ $t('بازانده') }}</span>
              <span class="chip"><Timer :size="11" /> {{ faNum(run.duration) }} {{ $t('میلی‌ثانیه') }}</span>
            </div>
            <code v-if="run.message" class="sqltask-message" dir="ltr">{{ run.message }}</code>
            <small class="run-when" dir="ltr">{{ formatDate(run.created_at) }}</small>
          </div>
        </div>
        <div v-else class="empty-inline">{{ $t('هنوز اجرایی برای این تسک ثبت نشده است.') }}</div>
      </template>
    </AppModal>

    <!-- ═════════ grants ═════════ -->
    <AppModal
      :open="grantsModalOpen"
      :title="$t('بازاندهای تسک')"
      :subtitle="grantsTask ? String(grantsTask.title || '') : ''"
      :width="620"
      @close="grantsModalOpen = false"
    >
      <div v-if="grantsLoading" class="modal-inline-loading"><InlineLoader :px="14" /> {{ $t('در حال دریافت...') }}</div>
      <template v-else>
        <div v-if="grantRows.length" class="grants-list">
          <div v-for="(grant, index) in grantRows" :key="`${String(grant.user_id)}-${index}`" class="grant-row">
            <span class="grant-user mono-id" dir="ltr">user_id: {{ grant.user_id }}</span>
            <span class="chip chip-accent">+{{ faNum(grant.xp) }} XP</span>
            <span class="chip chip-cyan">+{{ faNum(grant.rp) }} RP</span>
            <small class="run-when">{{ formatDate(grant.created_at) }}</small>
          </div>
        </div>
        <div v-else class="empty-inline">{{ $t('هنوز بازاندی برای این تسک پرداخت نشده است.') }}</div>
      </template>
    </AppModal>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { AlertTriangle, ArrowDown, ArrowUp, CheckCircle2, Clock, Database, Info, ListChecks, Loader2, Pencil, Play, Plus, RefreshCw, Repeat, Search, ShieldAlert, Table2, Terminal, Timer, Trash2, Users } from 'lucide-vue-next'
import { api, askConfirm, endpoints, formatDate, notify } from '../api/client'
import { locale, t } from '../i18n'
import { useAuthStore } from '../stores/auth'
import AppModal from '../components/ui/AppModal.vue'
import AppSwitch from '../components/ui/AppSwitch.vue'
import AppPagination from '../components/ui/AppPagination.vue'
import InlineLoader from '../components/ui/InlineLoader.vue'

const auth = useAuthStore()

type AnyRecord = Record<string, any>

interface EntityField { name: string; type?: string; collection?: boolean | string; association?: string }
interface EntityMeta { name: string; table?: string; fields?: EntityField[] }

const tab = ref<'entities' | 'sql' | 'sqltasks'>('entities')

function faNum(value: number | string | null | undefined) {
  const n = Number(value ?? 0)
  return new Intl.NumberFormat(locale.value === 'fa' ? 'fa-IR' : 'en-US').format(Number.isFinite(n) ? n : 0)
}

/** Server renders cell values as safe strings; objects fall back to compact JSON. */
function cellText(value: unknown): string {
  if (value === null || value === undefined) return '—'
  if (typeof value === 'object') {
    try {
      const serialized = JSON.stringify(value)
      return !serialized || serialized === '{}' || serialized === '[]' ? '—' : serialized
    } catch {
      return '—'
    }
  }
  const text = String(value)
  return text === '' ? '—' : text
}

/* ================= TAB 1: entity browser ================= */

const entities = ref<EntityMeta[]>([])
const entitiesLoading = ref(true)
const entityQuery = ref('')
const entityName = ref('')

const filteredEntities = computed(() => {
  const needle = entityQuery.value.trim().toLowerCase()
  if (!needle) return entities.value
  return entities.value.filter((ent) =>
    ent.name.toLowerCase().includes(needle) || String(ent.table || '').toLowerCase().includes(needle))
})

const activeEntity = computed<EntityMeta | null>(() =>
  entities.value.find((ent) => ent.name === entityName.value) || null)

const allFields = computed<EntityField[]>(() => {
  const fields = activeEntity.value?.fields
  if (!Array.isArray(fields)) return []
  return fields.filter((f): f is EntityField => !!f && typeof f.name === 'string')
})

const visibleFieldNames = ref<string[]>([])

const visibleFields = computed<EntityField[]>(() =>
  visibleFieldNames.value
    .map((name) => allFields.value.find((f) => f.name === name))
    .filter((f): f is EntityField => !!f))

const rows = ref<AnyRecord[]>([])
const rowsLoading = ref(false)
const totalRows = ref(0)
const rowsQuery = ref('')
const rowsPage = ref(0)
const rowsSize = ref(25)
const sortField = ref('')
const sortDesc = ref(false)

const FIELDS_STORAGE_PREFIX = 'rayler.entityFields.'

function loadStoredFields(name: string, fields: EntityField[]): string[] {
  const fallback = fields.slice(0, 8).map((f) => f.name)
  try {
    const raw = localStorage.getItem(FIELDS_STORAGE_PREFIX + name)
    if (!raw) return fallback
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return fallback
    const valid = new Set(fields.map((f) => f.name))
    const kept = parsed.filter((v): v is string => typeof v === 'string' && valid.has(v))
    return kept.length ? kept : fallback
  } catch {
    return fallback
  }
}

function persistFields() {
  if (!entityName.value) return
  try {
    localStorage.setItem(FIELDS_STORAGE_PREFIX + entityName.value, JSON.stringify(visibleFieldNames.value))
  } catch { /* storage unavailable — ignore */ }
}

function isVisible(name: string) {
  return visibleFieldNames.value.includes(name)
}

function toggleField(name: string) {
  if (isVisible(name)) {
    if (visibleFieldNames.value.length <= 1) {
      notify(t('حداقل یک ستون باید نمایش داده شود.'), 'error')
      return
    }
    visibleFieldNames.value = visibleFieldNames.value.filter((v) => v !== name)
  } else {
    visibleFieldNames.value = [...visibleFieldNames.value, name]
  }
  persistFields()
  loadRows()
}

function fieldTooltip(f: EntityField) {
  const parts = [f.name]
  if (f.type) parts.push(String(f.type))
  if (f.collection) parts.push('collection')
  if (f.association) parts.push(String(f.association))
  return parts.join(' · ')
}

let suppressQueryWatch = false

function selectEntity(name: string) {
  if (entityName.value === name) return
  entityName.value = name
  if (rowsQuery.value) {
    suppressQueryWatch = true
    rowsQuery.value = ''
  }
  rowsPage.value = 0
  sortField.value = ''
  sortDesc.value = false
  rows.value = []
  totalRows.value = 0
  const fields = entities.value.find((e) => e.name === name)?.fields
  visibleFieldNames.value = loadStoredFields(name, Array.isArray(fields) ? fields : [])
  loadRows()
}

function toggleSort(name: string) {
  if (sortField.value === name) {
    if (!sortDesc.value) sortDesc.value = true
    else { sortField.value = ''; sortDesc.value = false }
  } else {
    sortField.value = name
    sortDesc.value = false
  }
  rowsPage.value = 0
  loadRows()
}

async function loadRows() {
  if (!entityName.value || !visibleFieldNames.value.length) return
  rowsLoading.value = true
  try {
    // fields travel as repeated `fields=` params, so the query is built by hand.
    const params = new URLSearchParams()
    params.set('page', String(rowsPage.value))
    params.set('size', String(rowsSize.value))
    const needle = rowsQuery.value.trim()
    if (needle) params.set('q', needle)
    if (sortField.value) {
      params.set('sort', sortField.value)
      params.set('desc', sortDesc.value ? 'true' : 'false')
    }
    visibleFieldNames.value.forEach((field) => params.append('fields', field))
    const data = await api.get<AnyRecord>(`${endpoints.adminEntityRows(entityName.value)}?${params.toString()}`)
    rows.value = Array.isArray(data?.items) ? data.items : []
    totalRows.value = Number(data?.total ?? 0)
  } catch (e: any) {
    notify(e?.message || t('خطا'), 'error')
  } finally {
    rowsLoading.value = false
  }
}

let rowsDebounce: ReturnType<typeof setTimeout> | null = null
watch(rowsQuery, () => {
  if (suppressQueryWatch) { suppressQueryWatch = false; return }
  if (rowsDebounce) clearTimeout(rowsDebounce)
  rowsDebounce = setTimeout(() => { rowsPage.value = 0; loadRows() }, 350)
})

async function loadEntities() {
  entitiesLoading.value = true
  try {
    const data = await api.get<AnyRecord>(endpoints.adminEntities)
    entities.value = Array.isArray(data?.items) ? data.items : []
  } catch (e: any) {
    notify(e?.message || t('خطا'), 'error')
  } finally {
    entitiesLoading.value = false
  }
}

/* ================= TAB 2: SQL console ================= */

const sql = ref('')
const sqlRunning = ref(false)
const sqlResult = ref<AnyRecord | null>(null)
const sqlError = ref('')
const needsConfirm = ref(false)

const selectRows = computed<AnyRecord[]>(() => {
  const raw = sqlResult.value?.rows
  return Array.isArray(raw) ? raw : []
})

const selectColumns = computed<string[]>(() => {
  const raw = sqlResult.value?.columns
  if (!Array.isArray(raw)) return []
  return raw.map((column) => String(column))
})

const HISTORY_KEY = 'rayler.sqlHistory'
const history = ref<string[]>([])

function loadHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_KEY)
    const parsed: unknown = raw ? JSON.parse(raw) : []
    history.value = Array.isArray(parsed)
      ? parsed.filter((v): v is string => typeof v === 'string').slice(0, 20)
      : []
  } catch {
    history.value = []
  }
}

function pushHistory(query: string) {
  const trimmed = query.trim().replace(/;\s*$/, '')
  if (!trimmed) return
  history.value = [trimmed, ...history.value.filter((h) => h !== trimmed)].slice(0, 20)
  try { localStorage.setItem(HISTORY_KEY, JSON.stringify(history.value)) } catch { /* ignore */ }
}

function useHistory(query: string) {
  sql.value = query
  needsConfirm.value = false
  sqlError.value = ''
}

function clearHistory() {
  history.value = []
  try { localStorage.removeItem(HISTORY_KEY) } catch { /* ignore */ }
}

function shortSql(query: string) {
  const compact = query.replace(/\s+/g, ' ').trim()
  return compact.length > 60 ? `${compact.slice(0, 60)}…` : compact
}

// Editing the query always drops any pending confirm state — never auto-confirm.
watch(sql, () => {
  needsConfirm.value = false
  if (sqlError.value) sqlError.value = ''
})

async function runSql(confirm: boolean) {
  const query = sql.value.trim()
  if (!query) {
    notify(t('یک کوئری SQL وارد کنید.'), 'error')
    return
  }
  if (sqlRunning.value) return
  sqlRunning.value = true
  sqlError.value = ''
  try {
    const result = await api.post<AnyRecord>(endpoints.adminSql, { sql: query, confirm })
    sqlResult.value = result
    needsConfirm.value = false
    pushHistory(query)
  } catch (e: any) {
    sqlResult.value = null
    const message = String(e?.message || '')
    const code = String(e?.code || '')
    if (message.includes('sql_confirm_required') || code.includes('sql_confirm_required')) {
      needsConfirm.value = true
    } else {
      needsConfirm.value = false
      sqlError.value = message || t('اجرای کوئری ناموفق بود.')
    }
  } finally {
    sqlRunning.value = false
  }
}

function onWindowKeydown(event: KeyboardEvent) {
  if (tab.value !== 'sql') return
  if (event.key === 'F9' || ((event.ctrlKey || event.metaKey) && event.key === 'Enter')) {
    event.preventDefault()
    runSql(needsConfirm.value)
  }
}

onMounted(async () => {
  loadHistory()
  window.addEventListener('keydown', onWindowKeydown)
  await loadEntities()
  const first = entities.value[0]
  if (first) selectEntity(first.name)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onWindowKeydown)
  if (rowsDebounce) clearTimeout(rowsDebounce)
})

/* ================= TAB 3: SQL task jobs (owner-only) ================= */

const sqlTasks = ref<AnyRecord[]>([])
const sqlTasksLoading = ref(false)
const sqlTasksLoaded = ref(false)
const busyTaskId = ref<string | null>(null)

function taskIdOf(task: AnyRecord): string {
  return String(task?.id ?? '')
}

function openSqlTasksTab() {
  if (!sqlTasksLoaded.value) void loadSqlTasks()
}

async function loadSqlTasks() {
  sqlTasksLoading.value = true
  try {
    const data = await api.get<AnyRecord>(endpoints.adminSqlTasks)
    sqlTasks.value = Array.isArray(data?.items) ? data.items : []
    sqlTasksLoaded.value = true
  } catch (e: any) {
    notify(e?.message || t('خطا در دریافت تسک‌های SQL'), 'error')
  } finally {
    sqlTasksLoading.value = false
  }
}

function buildSqlTaskBody(source: AnyRecord, enabled: boolean): Record<string, unknown> {
  return {
    title: String(source.title || '').trim(),
    query: String(source.query || '').trim(),
    xp: Number(source.xp ?? 0),
    rp: Number(source.rp ?? 0),
    interval_minutes: Math.max(5, Math.round(Number(source.interval_minutes ?? 5) || 5)),
    enabled
  }
}

/* editor */
const sqlTaskModalOpen = ref(false)
const editingSqlTask = ref<AnyRecord | null>(null)
const sqlTaskSaving = ref(false)
const sqlTaskForm = reactive({ title: '', query: '', xp: 0, rp: 0, interval_minutes: 60, enabled: true })

function openSqlTaskEditor(task?: AnyRecord) {
  editingSqlTask.value = task || null
  sqlTaskForm.title = String(task?.title || '')
  sqlTaskForm.query = String(task?.query || '')
  sqlTaskForm.xp = Number(task?.xp ?? 0)
  sqlTaskForm.rp = Number(task?.rp ?? 0)
  sqlTaskForm.interval_minutes = Number(task?.interval_minutes ?? 60)
  sqlTaskForm.enabled = task ? !!task.enabled : true
  sqlTaskModalOpen.value = true
}

/** Server contract: a single SELECT statement whose result includes a user_id column. */
function validateSqlTaskQuery(query: string): string | null {
  const trimmed = query.trim().replace(/;+\s*$/, '')
  if (!trimmed) return t('کوئری را وارد کنید.')
  if (!/^\s*(select|with)\b/i.test(trimmed)) return t('کوئری باید یک SELECT تکی باشد.')
  if (trimmed.includes(';')) return t('کوئری باید تک‌دستوری باشد؛ «;» اضافه را حذف کنید.')
  if (!/\buser_id\b/i.test(trimmed)) return t('نتیجه کوئری باید ستون user_id را شامل شود.')
  return null
}

async function saveSqlTask() {
  if (sqlTaskSaving.value) return
  if (!sqlTaskForm.title.trim()) {
    notify(t('عنوان تسک را وارد کنید.'), 'error')
    return
  }
  const queryError = validateSqlTaskQuery(sqlTaskForm.query)
  if (queryError) {
    notify(queryError, 'error')
    return
  }
  if (!(Number(sqlTaskForm.interval_minutes) >= 5)) {
    notify(t('فاصله اجرا باید حداقل ۵ دقیقه باشد.'), 'error')
    return
  }
  sqlTaskSaving.value = true
  try {
    const body = buildSqlTaskBody(sqlTaskForm, sqlTaskForm.enabled)
    if (editingSqlTask.value) {
      await api.put(endpoints.adminSqlTask(taskIdOf(editingSqlTask.value)), body)
      notify(t('تسک SQL بروزرسانی شد.'))
    } else {
      await api.post(endpoints.adminSqlTasks, body)
      notify(t('تسک SQL ساخته شد.'))
    }
    sqlTaskModalOpen.value = false
    editingSqlTask.value = null
    await loadSqlTasks()
  } catch (e: any) {
    notify(e?.message || t('خطا در ذخیره تسک SQL'), 'error')
  } finally {
    sqlTaskSaving.value = false
  }
}

async function toggleSqlTask(task: AnyRecord, next: boolean) {
  const id = taskIdOf(task)
  if (!id || busyTaskId.value) return
  busyTaskId.value = id
  try {
    await api.put(endpoints.adminSqlTask(id), buildSqlTaskBody(task, next))
    task.enabled = next
    notify(next ? t('تسک فعال شد.') : t('تسک غیرفعال شد.'))
  } catch (e: any) {
    notify(e?.message || t('خطا در تغییر وضعیت تسک'), 'error')
  } finally {
    busyTaskId.value = null
  }
}

async function runSqlTaskNow(task: AnyRecord) {
  const id = taskIdOf(task)
  if (!id || busyTaskId.value) return
  busyTaskId.value = id
  try {
    const result = await api.post<AnyRecord>(endpoints.adminSqlTaskRun(id))
    notify(t('اجرای فوری انجام شد: {rows} ردیف · {users} کاربر · {granted} بازانده', {
      rows: faNum(result?.rows),
      users: faNum(result?.users),
      granted: faNum(result?.granted)
    }))
    await loadSqlTasks()
  } catch (e: any) {
    notify(e?.message || t('اجرای فوری ناموفق بود.'), 'error')
  } finally {
    busyTaskId.value = null
  }
}

async function deleteSqlTask(task: AnyRecord) {
  const id = taskIdOf(task)
  if (!id || busyTaskId.value) return
  const ok = await askConfirm(`${t('تسک')} «${String(task?.title || '')}» ${t('برای همیشه حذف شود؟')}`)
  if (!ok) return
  busyTaskId.value = id
  try {
    await api.delete(endpoints.adminSqlTask(id))
    notify(t('تسک حذف شد.'))
    await loadSqlTasks()
  } catch (e: any) {
    notify(e?.message || t('خطا در حذف تسک'), 'error')
  } finally {
    busyTaskId.value = null
  }
}

/* run history modal */
const runsModalOpen = ref(false)
const runsTask = ref<AnyRecord | null>(null)
const runsLoading = ref(false)
const runRows = ref<AnyRecord[]>([])

async function openRuns(task: AnyRecord) {
  runsTask.value = task
  runsModalOpen.value = true
  runsLoading.value = true
  runRows.value = []
  try {
    const data = await api.get<AnyRecord>(endpoints.adminSqlTaskRuns(taskIdOf(task), 0, 30))
    const items = Array.isArray(data?.items) ? data.items : []
    runRows.value = items.map((row: AnyRecord) => ({
      id: row?.id ?? '',
      status: String(row?.status ?? (row?.ok === false ? 'error' : 'ok')),
      rows: Number(row?.rows_found ?? row?.rows ?? 0),
      granted: Number(row?.users_granted ?? row?.granted ?? 0),
      duration: Number(row?.duration_ms ?? row?.duration ?? row?.elapsed_ms ?? 0),
      message: String(row?.message ?? ''),
      created_at: row?.created_at ?? null
    }))
  } catch (e: any) {
    notify(e?.message || t('خطا در دریافت تاریخچه اجراها'), 'error')
  } finally {
    runsLoading.value = false
  }
}

/* grants modal */
const grantsModalOpen = ref(false)
const grantsTask = ref<AnyRecord | null>(null)
const grantsLoading = ref(false)
const grantRows = ref<AnyRecord[]>([])

async function openGrants(task: AnyRecord) {
  grantsTask.value = task
  grantsModalOpen.value = true
  grantsLoading.value = true
  grantRows.value = []
  try {
    const data = await api.get<AnyRecord>(endpoints.adminSqlTaskGrants(taskIdOf(task), 0, 50))
    const items = Array.isArray(data?.items) ? data.items : []
    grantRows.value = items.map((row: AnyRecord) => ({
      user_id: row?.user_id ?? row?.userId ?? '—',
      xp: Number(row?.xp ?? 0),
      rp: Number(row?.rp ?? 0),
      created_at: row?.created_at ?? null
    }))
  } catch (e: any) {
    notify(e?.message || t('خطا در دریافت بازاندها'), 'error')
  } finally {
    grantsLoading.value = false
  }
}
</script>

<style scoped>
.admin-system-view { min-width: 0; }

.owner-badge {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 9px 15px;
  border-radius: 12px;
  border: 1px solid rgba(237, 146, 157, .32);
  background: rgba(237, 146, 157, .08);
  color: #f4b3bb;
  font-size: 10.5px;
  font-weight: 800;
  white-space: nowrap;
}

.sys-tabs { align-self: flex-start; }

/* ================= entity browser ================= */
.sys-layout {
  display: grid;
  grid-template-columns: 256px minmax(0, 1fr);
  gap: 16px;
  align-items: start;
}

.entity-sidebar {
  padding: 13px;
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.sidebar-head {
  display: flex;
  flex-direction: column;
  gap: 9px;
}

.entity-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
  max-height: 430px;
  overflow-y: auto;
  padding-inline-end: 2px;
}

.entity-item {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  padding: 8px 11px;
  border-radius: 10px;
  border: 1px solid transparent;
  background: transparent;
  cursor: pointer;
  text-align: start;
  transition: background .16s, border-color .16s;
}

.entity-item:hover {
  background: rgba(255, 255, 255, .04);
  border-color: var(--line);
}

.entity-item.active {
  background: rgba(200, 241, 105, .09);
  border-color: rgba(200, 241, 105, .3);
}

.entity-item-name {
  color: #e8eef7;
  font-size: 11.5px;
  font-weight: 800;
}

.entity-item.active .entity-item-name { color: #dcf593; }

.entity-item-table {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 8.5px;
  color: #77839a;
  direction: ltr;
}

.sidebar-empty {
  padding: 18px 6px;
  color: #697789;
  font-size: 10px;
  text-align: center;
}

.sidebar-skeletons {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.side-sk { height: 40px; border-radius: 10px; }

.entity-main { min-width: 0; }

.entity-browser {
  padding: 17px 18px;
  display: flex;
  flex-direction: column;
  gap: 13px;
  min-width: 0;
}

.browser-head { margin-bottom: 0; }

.table-code {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 10px;
  color: #a9c5e8;
}

.rows-toolbar {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.rows-search { flex: 1; min-width: 200px; }

.fields-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.field-chip {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 4px 9px;
  border-radius: 8px;
  border: 1px solid rgba(142, 214, 231, .25);
  background: rgba(142, 214, 231, .07);
  color: #a8dcea;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 9px;
  font-weight: 800;
  cursor: pointer;
  direction: ltr;
  transition: border-color .15s, opacity .15s;
}

.field-chip em { font-style: normal; color: #77839a; }

.field-chip:hover { border-color: rgba(142, 214, 231, .5); }

/* hidden columns are dimmed, one click brings them back */
.field-chip.off {
  border-color: var(--line);
  background: transparent;
  color: #5d6a7c;
  opacity: .5;
}

.entity-table-wrap {
  border: 1px solid var(--line);
  border-radius: 13px;
}

.entity-table-wrap .data-table { min-width: 720px; }

/* scrollable result area with sticky header (entity browser + SQL console) */
.data-scroll {
  max-height: 460px;
  overflow: auto;
  overscroll-behavior: contain;
  border-radius: inherit;
}

.data-scroll .data-table thead th {
  position: sticky;
  top: 0;
  z-index: 2;
  background: #131a26;
}

.th-sortable { cursor: pointer; user-select: none; }

.th-sortable:hover { color: #d7e4f2; }

.th-inner {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  direction: ltr;
}

th.sorted .th-inner { color: #d9f49d; }

.cell { max-width: 260px; }

.cell-text {
  display: inline-block;
  max-width: 240px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  vertical-align: bottom;
}

.cell-id .cell-text {
  color: #c8f169;
  font-weight: 800;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
}

.table-empty {
  text-align: center;
  color: #697789;
  padding: 26px 10px;
  font-size: 10.5px;
}

.table-skeletons {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px 4px;
}

.row-sk { height: 12px; border-radius: 6px; }

/* ================= SQL console ================= */
.sql-console {
  padding: 17px 18px;
  display: flex;
  flex-direction: column;
  gap: 15px;
  min-width: 0;
}

.sql-warning {
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 12px 15px;
  border-radius: 13px;
  border: 1px solid rgba(237, 146, 157, .35);
  background: linear-gradient(120deg, rgba(237, 146, 157, .13), rgba(237, 146, 157, .05));
  color: #f4b3bb;
}

.sql-warning p {
  margin: 0;
  font-size: 11px;
  font-weight: 700;
  line-height: 1.9;
}

.sql-editor-zone {
  border: 1px solid rgba(177, 199, 220, .16);
  border-radius: 14px;
  background: #06080d;
  overflow: hidden;
  transition: border-color .18s, box-shadow .18s;
}

.sql-editor-zone:focus-within {
  border-color: rgba(200, 241, 105, .45);
  box-shadow: 0 0 0 3px rgba(200, 241, 105, .07);
}

.sql-editor {
  width: 100%;
  min-height: 230px;
  resize: vertical;
  padding: 15px 17px;
  border: 0;
  border-radius: 0;
  background: transparent;
  color: #d7e4f2;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12.5px;
  line-height: 2;
  direction: ltr;
  text-align: left;
  outline: none;
}

.sql-editor::placeholder { color: #52627a; }

.sql-editor-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  padding: 9px 13px;
  border-top: 1px solid rgba(177, 199, 220, .12);
  background: rgba(255, 255, 255, .02);
}

.sql-shortcut {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 9px;
  color: #5d6a7c;
  letter-spacing: .5px;
  font-weight: 700;
}

.sql-run-zone {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.sql-confirm-note {
  color: #e7bd7a;
  font-size: 10px;
  font-weight: 800;
}

.sql-confirm-btn {
  color: #ffb3bd;
  border-color: rgba(237, 146, 157, .45);
  background: rgba(237, 146, 157, .12);
}

.sql-confirm-btn:hover { background: rgba(237, 146, 157, .2); }

.sql-error {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 12px 14px;
  border-radius: 13px;
  border: 1px solid rgba(237, 146, 157, .4);
  background: rgba(237, 146, 157, .08);
  color: #f4b3bb;
}

.sql-error pre {
  margin: 0;
  flex: 1;
  min-width: 0;
  white-space: pre-wrap;
  word-break: break-word;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11px;
  line-height: 1.9;
  color: #f4b3bb;
}

.sql-result {
  display: flex;
  flex-direction: column;
  gap: 11px;
  min-width: 0;
}

.sql-result-meta {
  display: flex;
  align-items: center;
  gap: 7px;
  flex-wrap: wrap;
}

.sql-table { min-width: 640px; }

/* ================= SQL task jobs (owner) ================= */
.sqltasks-section { display: flex; flex-direction: column; gap: 14px; min-width: 0; }

.sqltasks-contract {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 14px 16px;
  border-color: rgba(142, 214, 231, .22);
  background: linear-gradient(120deg, rgba(142, 214, 231, .06), rgba(255, 255, 255, .015));
}

.contract-ico {
  flex: none;
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 10px;
  border: 1px solid rgba(142, 214, 231, .3);
  background: rgba(142, 214, 231, .08);
  color: #8ed6e7;
}

.contract-copy b { font-size: 12px; color: #eef3f8; }

.contract-copy p {
  margin: 4px 0 0;
  color: #8fa0b3;
  font-size: 10.5px;
  line-height: 1.9;
}

.sqltasks-toolbar { display: flex; align-items: center; gap: 9px; flex-wrap: wrap; }

.sqltasks-toolbar .toolbar-spacer { flex: 1; }

.sqltask-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 12px;
}

.sqltask-skel { height: 215px; border-radius: 17px; }

.sqltask-card {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 16px 17px;
  min-width: 0;
}

.sqltask-card.off { opacity: .62; }

.sqltask-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; }

.sqltask-title { display: grid; gap: 3px; min-width: 0; }

.sqltask-title b { color: #eef3f8; font-size: 12.5px; overflow-wrap: anywhere; }

.mono-id {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 9px;
  color: #77839a;
}

.sqltask-query {
  display: block;
  padding: 9px 11px;
  border-radius: 10px;
  border: 1px solid rgba(177, 199, 220, .14);
  background: #06080d;
  color: #a9c5e8;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 9.5px;
  line-height: 1.8;
  white-space: pre-wrap;
  word-break: break-word;
  max-height: 104px;
  overflow: hidden;
}

.sqltask-chips, .sqltask-last { display: flex; flex-wrap: wrap; gap: 6px; }

.sqltask-message {
  display: block;
  color: #e7bd7a;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 9px;
  line-height: 1.8;
  word-break: break-word;
}

.sqltask-when { color: #697789; font-size: 9px; }

.sqltask-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: auto;
  padding-top: 10px;
  border-top: 1px solid var(--line);
}

.sqltask-delete { color: #f4b3bb; }

.sqltask-contract-inline {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  padding: 10px 12px;
  border-radius: 11px;
  border: 1px dashed rgba(142, 214, 231, .3);
  background: rgba(142, 214, 231, .05);
  color: #8fa0b3;
  font-size: 10px;
  line-height: 1.9;
}

.sqltask-contract-inline svg { flex: none; color: #8ed6e7; margin-top: 3px; }

.sqltask-query-input {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  direction: ltr;
  text-align: left;
  font-size: 12px;
  line-height: 1.9;
}

.modal-switch-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 11px 13px;
  border: 1px solid rgba(190, 205, 225, .12);
  border-radius: 11px;
  background: rgba(255, 255, 255, .02);
}

.modal-switch-row b { color: #dfe7f1; font-size: 11px; }
.modal-switch-row small { display: block; color: #7d8ea1; font-size: 9px; line-height: 1.7; }

.modal-inline-loading {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  padding: 26px;
  color: #8fa0b3;
  font-size: 11px;
}

.runs-list, .grants-list {
  display: grid;
  gap: 9px;
  max-height: 55vh;
  overflow-y: auto;
  padding-inline-end: 2px;
}

.run-row {
  display: grid;
  gap: 7px;
  padding: 11px 13px;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: rgba(255, 255, 255, .02);
}

.run-row-top { display: flex; flex-wrap: wrap; gap: 6px; }
.run-when { color: #697789; font-size: 9px; }

.grant-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  padding: 10px 13px;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: rgba(255, 255, 255, .02);
}

.grant-user { font-size: 10.5px; color: #c8f169; font-weight: 800; }

.sql-update-result {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  padding: 16px 18px;
  border-radius: 13px;
  border: 1px solid rgba(126, 212, 176, .3);
  background: rgba(126, 212, 176, .07);
  color: #a4e5c8;
}

.sql-update-result p { margin: 0; font-size: 12.5px; font-weight: 800; }
.sql-update-result b { color: #d3f5e4; font-size: 15px; }

.sql-history {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding-top: 14px;
  border-top: 1px solid var(--line);
}

.history-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.history-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.history-chip {
  max-width: 100%;
  padding: 5px 10px;
  border-radius: 9px;
  border: 1px solid var(--line);
  background: rgba(255, 255, 255, .025);
  cursor: pointer;
  transition: border-color .15s, background .15s;
}

.history-chip:hover {
  border-color: rgba(200, 241, 105, .35);
  background: rgba(200, 241, 105, .06);
}

.history-chip code {
  display: inline-block;
  max-width: 420px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 9.5px;
  color: #a9c5e8;
  vertical-align: bottom;
}

.spin { animation: sys-spin 1s linear infinite; }

@keyframes sys-spin {
  to { transform: rotate(360deg); }
}

/* ================= responsive ================= */
@media (max-width: 980px) {
  .sys-layout { grid-template-columns: 1fr; }
  .entity-list { max-height: 250px; }
}

@media (max-width: 720px) {
  /* stacked-card fallback for data tables */
  .data-scroll .data-table { min-width: 0; }
  .data-scroll .data-table thead { display: none; }
  .data-scroll .data-table,
  .data-scroll .data-table tbody {
    display: block;
    width: 100%;
  }
  .data-scroll .data-table tbody tr {
    display: block;
    width: 100%;
    margin: 0 0 9px;
    padding: 9px 11px;
    border: 1px solid var(--line);
    border-radius: 12px;
    background: rgba(255, 255, 255, .02);
  }
  .data-scroll .data-table tbody tr:last-child { margin-bottom: 0; }
  .data-scroll .data-table td {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
    padding: 4px 2px;
    border: 0;
  }
  .data-scroll .data-table td::before {
    content: attr(data-label);
    flex: none;
    color: #7d8ea1;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 8.5px;
    font-weight: 800;
    direction: ltr;
  }
  .data-scroll .data-table td.cell { max-width: none; }
  .data-scroll .data-table td .cell-text { max-width: 100%; }
  .sqltask-grid { grid-template-columns: 1fr; }
}

@media (max-width: 760px) {
  .fields-chips {
    flex-wrap: nowrap;
    overflow-x: auto;
    padding-bottom: 5px;
  }
  .field-chip { flex: none; }
  .cell-text { max-width: 170px; }
  .sql-editor { min-height: 180px; }
  .history-chip code { max-width: 200px; }
  .sql-shortcut { display: none; }
  .sqltasks-contract { flex-direction: column; }
}
</style>
