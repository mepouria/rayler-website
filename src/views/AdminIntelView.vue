<template>
  <div class="view-stack admin-intel-view">
    <SectionHeading :eyebrow="$t('RAYLER INTEL')" :title="$t('مدیریت Intel')" :description="$t('صفحه‌های حرفه‌ای، مقاله‌ها، راهنماها و اطلاعیه‌های رسمی Rayler را طراحی و منتشر کنید.')">
      <button class="btn btn-primary" @click="newPost"><Plus :size="15"/> {{ $t('صفحه جدید') }}</button>
    </SectionHeading>

    <div class="intel-admin-tabs">
      <button :class="{active:tab==='posts'}" @click="tab='posts'">{{ $t('نوشته‌ها') }} <span>{{ totalPosts }}</span></button>
      <button :class="{active:tab==='comments'}" @click="tab='comments';loadComments()">{{ $t('دیدگاه‌ها') }} <span v-if="pendingCount != null">{{ pendingCount }}</span></button>
    </div>

    <template v-if="tab==='posts'">
      <div class="search-toolbar">
        <div class="search-field"><Search :size="15"/><input v-model.trim="q" :placeholder="$t('جستجوی عنوان نوشته')"></div>
        <div class="search-field"><UserSearch :size="15"/><input v-model.trim="publisherQuery" :placeholder="$t('جستجوی ناشر')"></div>
        <AppSelect v-model="statusFilter" :options="statusOptions" :placeholder="$t('همه وضعیت‌ها')" :clearable="true" :searchable="false" @update:model-value="loadPosts"/>
        <button class="btn btn-outline" @click="loadPosts"><RefreshCw :size="14"/> {{ $t('بروزرسانی') }}</button>
      </div>
      <div v-if="loading" class="empty-inline">{{ $t('در حال دریافت نوشته‌ها...') }}</div>
      <div v-else class="table-panel intel-table-wrap">
        <table v-if="posts.length" class="data-table">
          <thead><tr><th>{{ $t('عنوان') }}</th><th>{{ $t('ناشر') }}</th><th>{{ $t('بازی‌ها') }}</th><th>{{ $t('وضعیت') }}</th><th>{{ $t('بازدید') }}</th><th>{{ $t('دیدگاه') }}</th><th>{{ $t('تاریخ انتشار') }}</th><th>{{ $t('عملیات') }}</th></tr></thead>
          <tbody><tr v-for="post in posts" :key="post.id" :class="{'row-pending-review':post.status==='pending_review'}">
            <td><b>{{ post.title }}</b><small class="table-sub">/{{ post.slug }}</small></td>
            <td>
              <RouterLink v-if="post.publisher?.username" :to="`/u/${post.publisher.username}`" class="intel-publisher-cell" :class="{pending:post.status==='pending_review'}">
                <span class="intel-publisher-avatar"><img v-if="post.publisher.avatarUrl || post.publisher.avatar_url" :src="abs(post.publisher.avatarUrl || post.publisher.avatar_url)" alt=""><b v-else>{{ String(post.publisher.username).slice(0,1).toUpperCase() }}</b></span>
                <span class="intel-publisher-name">{{ post.publisher.displayName || post.publisher.username }}</span>
                <span v-if="post.status==='pending_review'" class="intel-publisher-flag">{{ $t('نیازمند تایید') }}</span>
              </RouterLink>
              <small v-else class="table-sub">—</small>
            </td>
            <td>
              <div v-if="post.games?.length" class="intel-admin-games">
                <span v-for="game in post.games.slice(0,3)" :key="game.slug" class="mini-chip"><img v-if="game.icon_url" :src="abs(game.icon_url)" alt=""/>{{ gameName(game) }}</span>
                <span v-if="post.games.length > 3" class="mini-chip more">+{{ post.games.length - 3 }}</span>
              </div>
              <small v-else class="table-sub">—</small>
            </td>
            <td><span class="news-status" :class="post.status">{{ statusLabel(post.status) }}</span></td>
            <td>{{ formatNumber(post.views || 0) }}</td>
            <td>{{ post.comments_count || 0 }} <small class="table-sub">{{ post.comments_enabled ? $t('باز') : $t('بسته') }}</small></td>
            <td>{{ post.published_at ? formatDate(post.published_at) : '—' }}</td>
            <td><div class="table-actions"><RouterLink class="btn btn-quiet btn-xs" :to="post.status==='published' ? `/intel/${post.slug}` : '/intel'" target="_blank"><ExternalLink :size="13"/></RouterLink><button class="btn btn-quiet btn-xs" @click="editPost(post)"><Pencil :size="13"/> {{ $t('ویرایش') }}</button><template v-if="post.status==='pending_review'"><button class="btn btn-primary btn-xs" :disabled="statusAction.loading.value" @click="statusAction.run(post,'published')"><Check :size="13"/> {{ $t('تایید و انتشار') }}</button><button class="btn btn-outline btn-xs row-reject" :disabled="statusAction.loading.value" @click="statusAction.run(post,'draft')"><X :size="13"/> {{ $t('رد') }}</button></template><button v-else-if="post.status!=='published'" class="btn btn-quiet btn-xs" :disabled="statusAction.loading.value" @click="statusAction.run(post,'published')"><Send :size="13"/> {{ $t('انتشار') }}</button><button v-else class="btn btn-quiet btn-xs" :disabled="statusAction.loading.value" @click="statusAction.run(post,'draft')">{{ $t('پیش‌نویس') }}</button><button class="btn btn-quiet btn-xs row-revoke" @click="removePost(post)"><Trash2 :size="13"/></button></div></td>
          </tr></tbody>
        </table>
        <div v-else class="empty-inline">{{ $t('هنوز نوشته‌ای ایجاد نشده است.') }}</div>
      </div>
    </template>

    <template v-else>
      <div class="news-comment-filters">
        <AppSelect v-model="commentStatus" :options="commentStatusOptions" :placeholder="$t('همه دیدگاه‌ها')" :searchable="false" :clearable="true" @update:model-value="loadComments()"/>
        <button class="btn btn-outline" @click="loadComments()"><RefreshCw :size="14"/> {{ $t('بروزرسانی') }}</button>
      </div>
      <div v-if="commentsLoading" class="empty-inline">{{ $t('در حال دریافت دیدگاه‌ها...') }}</div>
      <div v-else class="news-admin-comments">
        <article v-for="comment in comments" :key="comment.id" class="content-panel news-admin-comment">
          <div class="news-admin-comment-head">
            <div class="comment-identity">
              <RouterLink :to="`/u/${comment.username}`" class="comment-avatar"><img v-if="comment.avatar_url" :src="abs(comment.avatar_url)" alt=""/><b v-else>{{ String(comment.author || 'R').slice(0,1) }}</b></RouterLink>
              <div><b>{{ comment.author || $t('کاربر') }}</b><i v-if="comment.admin" class="role-chip">{{ comment.admin ? 'A' : '' }}</i><small>{{ comment.post_title }} · {{ formatDate(comment.created_at) }}</small></div>
            </div>
            <span class="news-status" :class="comment.status">{{ commentStatusLabel(comment.status) }}</span>
          </div>
          <p>{{ comment.body }}</p>
          <div class="news-admin-comment-actions"><button class="btn btn-outline btn-xs" @click="moderate(comment,'approved')"><Check :size="13"/> {{ $t('تایید و نمایش') }}</button><button class="btn btn-outline btn-xs" @click="moderate(comment,'rejected')"><X :size="13"/> {{ $t('رد دیدگاه') }}</button><button class="btn btn-quiet btn-xs" @click="moderate(comment,'pending')">{{ $t('بازگردانی به انتظار') }}</button><RouterLink v-if="comment.post_slug" :to="`/intel/${comment.post_slug}`" target="_blank" class="btn btn-quiet btn-xs">{{ $t('مشاهده مطلب') }} <ExternalLink :size="12"/></RouterLink></div>
        </article>
        <div v-if="!comments.length" class="content-panel news-admin-empty">{{ $t('دیدگاهی با این وضعیت پیدا نشد.') }}</div>
        <div v-if="commentsHasMore" class="comments-more"><button class="btn btn-ghost btn-sm" :disabled="commentsLoading" @click="loadComments(commentsPage + 1)">{{ $t('نوشته‌های بیشتر') }}</button></div>
      </div>
    </template>

    <AppModal :open="editorOpen" :title="editingId ? $t('ویرایش صفحه Intel') : $t('ساخت صفحه Intel')" :subtitle="$t('یک صفحه کامل طراحی کنید؛ چیدمان، متن، تصویر، ویدیو، رنگ، فاصله‌ها و واکنش‌گرایی را مستقیماً روی بوم تنظیم کنید.')" :width="1080" @close="closeEditor">
      <div class="intel-editor-shell">
        <div class="intel-meta-panel">
          <div class="form-grid">
            <div class="form-field full"><label>{{ $t('عنوان صفحه') }}</label><input v-model.trim="form.title" class="form-control" maxlength="180" :placeholder="$t('عنوان اصلی مطلب')"/></div>
            <div class="form-field"><label>{{ $t('شناسه / Slug') }}</label><input v-model.trim="form.slug" class="form-control" dir="ltr" placeholder="rayler-update"/></div>
            <div class="form-field full intel-cover-field">
              <label>{{ $t('تصویر کاور') }} <small class="hint-inline">{{ $t('بارگذاری مستقیم فایل از سیستم — PNG یا JPG') }}</small></label>
              <div v-if="form.cover_image_url && !coverFile" class="intel-cover-current">
                <img :src="abs(form.cover_image_url)" alt="">
                <div class="intel-cover-current-meta">
                  <b>{{ $t('کاور فعلی') }}</b>
                  <small dir="ltr">{{ form.cover_image_url }}</small>
                  <button type="button" class="btn btn-outline btn-xs" @click="form.cover_image_url=''"><Trash2 :size="12"/> {{ $t('حذف کاور') }}</button>
                </div>
              </div>
              <AppFileInput v-model="coverFile" accept="image/png,image/jpeg" :placeholder="$t('انتخاب یا رها کردن تصویر کاور (PNG / JPG)')" />
            </div>
            <div class="form-field full"><label>{{ $t('خلاصه کوتاه') }}</label><textarea v-model.trim="form.excerpt" class="form-control" rows="2" maxlength="500" :placeholder="$t('خلاصه‌ای که در لیست Intel نمایش داده می‌شود')"/></div>
            <div class="form-field full">
              <label>{{ $t('اتصال به بازی‌ها') }} <small class="hint-inline">{{ $t('محدود به ۵ بازی') }}</small></label>
              <div class="intel-games-picker">
                <button v-for="game in games" :key="game.slug" type="button" class="game-pick" :class="{selected: selectedGames.has(game.slug)}" @click="toggleGame(game.slug)">
                  <img v-if="game.icon_url || game.iconUrl" :src="abs(game.icon_url || game.iconUrl)" alt=""/>{{ gameName(game) }}
                </button>
                <small v-if="!games.length" class="table-sub">{{ $t('هنوز بازی‌ای ثبت نشده است.') }}</small>
              </div>
            </div>
          </div>
          <div class="intel-meta-options">
            <label class="news-check"><input v-model="form.comments_enabled" type="checkbox"/> {{ $t('فعال بودن دیدگاه‌ها') }}</label>
            <label class="news-check"><input v-model="form.comments_require_approval" type="checkbox"/> {{ $t('نیاز به تایید مدیر') }}</label>
            <label class="news-check"><input v-model="publishOnSave" type="checkbox"/> {{ $t('انتشار پس از ذخیره') }}</label>
            <div class="intel-meta-actions"><button class="btn btn-outline" @click="openPreview"><Eye :size="14"/> {{ $t('پیش‌نمایش صفحه') }}</button><span>{{ $t('پیش‌نمایش از همان رندر صفحه عمومی استفاده می‌کند.') }}</span></div>
          </div>
        </div>

        <div v-if="htmlMode" class="intel-html-active">
          <span class="intel-html-active-icon"><FileCode :size="17"/></span>
          <div><b>{{ $t('این پست با قالب HTML ساخته شده') }}</b><small>{{ $t('استودیوی دیداری غیرفعال است؛ محتوای صفحه از کد HTML بخش «قالب HTML» ساخته می‌شود و همان کد ذخیره می‌شود.') }}</small></div>
        </div>
        <IntelPageBuilder v-if="editorOpen && !htmlMode" :key="builderKey" ref="builderRef" :initial-content="builderInitialContent" :publisher-mode="false" />

        <section class="intel-html-panel" :class="{open:htmlSectionOpen}">
          <button type="button" class="intel-html-toggle" @click="htmlSectionOpen=!htmlSectionOpen">
            <FileCode :size="16"/>
            <span class="intel-html-toggle-copy"><b>{{ $t('قالب HTML آماده') }}</b><small>{{ $t('ساخت صفحه با فایل یا کد HTML دلخواه — برای کاربران حرفه‌ای') }}</small></span>
            <ChevronDown :size="16" class="chev"/>
          </button>
          <div v-if="htmlSectionOpen" class="intel-html-body">
            <div class="intel-html-tools">
              <button type="button" class="btn btn-outline btn-sm" @click="downloadHtmlTemplate"><Download :size="14"/> {{ $t('دانلود قالب نمونه') }}</button>
              <div class="intel-html-file"><AppFileInput v-model="htmlFile" compact accept=".html,text/html" :placeholder="$t('بارگذاری فایل قالب HTML')"/></div>
            </div>
            <p v-if="htmlError" class="intel-html-error"><AlertCircle :size="14"/>{{ htmlError }}</p>
            <p class="intel-html-hint">{{ $t('ساختار مجاز در قالب نمونه مستند شده است: ریشه article.rayler-intel و بخش‌های data-intel="section". تگ اسکریپت مجاز نیست، محتوا پیش از نمایش پاک‌سازی امنیتی می‌شود و حداکثر حجم ۲۵۰ کیلوبایت است.') }}</p>
            <textarea v-model="htmlBlock" class="intel-html-code" dir="ltr" rows="9" spellcheck="false" :placeholder="'<article class=&quot;rayler-intel&quot;>\n  <section data-intel=&quot;section&quot;>...</section>\n</article>'"></textarea>
            <div class="intel-html-cta">
              <button type="button" class="btn btn-primary btn-sm" :disabled="!htmlBlock.trim()" @click="applyHtmlTemplate"><Check :size="14"/> {{ $t('استفاده در صفحه') }}</button>
              <button v-if="htmlMode" type="button" class="btn btn-outline btn-sm" @click="backToVisualEditor"><Pencil :size="14"/> {{ $t('بازگشت به استودیوی دیداری') }}</button>
              <span v-if="htmlMode" class="intel-html-mode-flag">{{ $t('حالت HTML فعال است؛ ذخیره همین کد را منتشر می‌کند.') }}</span>
            </div>
          </div>
        </section>
      </div>
      <template #footer><button class="btn btn-quiet" @click="closeEditor">{{ $t('انصراف') }}</button><button class="btn btn-primary" :disabled="saving || !form.title.trim()" @click="savePost"><Loader2 v-if="saving" class="spin" :size="14"/>{{ saving ? $t('در حال ذخیره...') : $t('ذخیره صفحه') }} <Save :size="14"/></button></template>
    </AppModal>

    <AppModal :open="previewOpen" :title="$t('پیش‌نمایش Intel')" :subtitle="$t('نمایش داخل قاب، با همان ساختار و استایل صفحه‌ای که کاربران مشاهده می‌کنند.')" :width="1400" @close="previewOpen=false">
      <IntelPageRenderer :content="previewContent" />
      <template #footer><button class="btn btn-outline" @click="previewOpen=false">{{ $t('بستن پیش‌نمایش') }}</button></template>
    </AppModal>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { AlertCircle, Check, ChevronDown, Download, ExternalLink, Eye, FileCode, Loader2, Pencil, Plus, RefreshCw, Save, Search, Send, Trash2, UserSearch, X } from 'lucide-vue-next'
import { api, apiBase, askConfirm, formatDate, notify } from '../api/client'
import { locale, t } from '../i18n'
import { useAction } from '../composables/useAction'
import SectionHeading from '../components/SectionHeading.vue'
import AppModal from '../components/ui/AppModal.vue'
import AppSelect from '../components/ui/AppSelect.vue'
import AppFileInput from '../components/ui/AppFileInput.vue'
import IntelPageBuilder from '../components/intel/IntelPageBuilder.vue'
import IntelPageRenderer from '../components/intel/IntelPageRenderer.vue'

type AnyRecord = Record<string, any>
const tab = ref<'posts'|'comments'>('posts')
const posts = ref<AnyRecord[]>([])
const comments = ref<AnyRecord[]>([])
const games = ref<AnyRecord[]>([])
const loading = ref(false)
const commentsLoading = ref(false)
const q = ref('')
const publisherQuery = ref('')
const totalPosts = ref(0)
const pendingCount = ref<number | null>(null)
const commentsPage = ref(0)
const commentsHasMore = ref(false)
const statusFilter = ref<string|null>(null)
const commentStatus = ref<string|null>('pending')
const editorOpen = ref(false)
const previewOpen = ref(false)
const previewContent = ref('')
const saving = ref(false)
const editingId = ref<number|null>(null)
const publishOnSave = ref(false)
const builderRef = ref<any>(null)
const builderInitialContent = ref('')
const builderKey = ref(0)
const selectedGames = ref(new Set<string>())
const commentDefaults = ref({ enabled:true, approval:true })
const form = reactive({ title:'', slug:'', excerpt:'', cover_image_url:'', body:'', comments_enabled:true, comments_require_approval:true })
const coverFile = ref<File | null>(null)
/* HTML template mode: when active the post is saved as {format:'grapesjs', html, css:''}
   which the public renderer (IntelPageRenderer) renders as raw sanitized HTML. */
const htmlMode = ref(false)
const htmlSectionOpen = ref(false)
const htmlBlock = ref('')
const htmlError = ref('')
const htmlFile = ref<File | null>(null)
const statusOptions = [{value:'draft',label:t('پیش‌نویس')},{value:'pending_review',label:t('در انتظار تایید ناشر')},{value:'published',label:t('منتشرشده')},{value:'archived',label:t('بایگانی')}]
const commentStatusOptions = [{value:'pending',label:t('در انتظار تایید')},{value:'approved',label:t('تاییدشده')},{value:'rejected',label:t('ردشده')}]

function statusLabel(s:string){return ({draft:t('پیش‌نویس'),pending_review:t('در انتظار تایید ناشر'),published:t('منتشرشده'),archived:t('بایگانی')} as any)[s]||s}
function commentStatusLabel(s:string){return ({pending:t('در انتظار تایید'),approved:t('تاییدشده'),rejected:t('ردشده')} as any)[s]||s}
function gameName(game:any){return locale.value==='fa'?(game.name_fa||game.nameFa||game.name_en||game.nameEn):(game.name_en||game.nameEn||game.name_fa||game.nameFa)}
function abs(url?:string|null){if(!url)return '';return /^https?:/i.test(url)?url:`${apiBase}${url}`}
function formatNumber(value:number){return new Intl.NumberFormat(locale.value==='fa'?'fa-IR':'en-US').format(Number(value??0))}

async function loadPosts(){
  loading.value=true
  try{
    const params=new URLSearchParams()
    if(statusFilter.value)params.set('status',statusFilter.value)
    if(q.value)params.set('q',q.value)
    if(publisherQuery.value)params.set('publisher',publisherQuery.value)
    const data=await api.get<any>(`/v1/admin/news?${params}`)
    posts.value=data?.items||[]
    totalPosts.value=Number(data?.total??posts.value.length)
  }catch(e:any){notify(e.message,'error')}finally{loading.value=false}
}

async function loadComments(page?: number){
  const targetPage = page ?? 0
  commentsLoading.value=true
  try{
    const params=new URLSearchParams()
    if(commentStatus.value)params.set('status',commentStatus.value)
    params.set('page',String(targetPage));params.set('size','20')
    const data=await api.get<any>(endpointsComments(params.toString()))
    const rows=data?.items||[]
    comments.value=targetPage===0?rows:[...comments.value,...rows]
    pendingCount.value=Number(data?.pending_count ?? 0)
    commentsPage.value=targetPage
    commentsHasMore.value=comments.value.length < Number(data?.total ?? comments.value.length)
  }catch(e:any){notify(e.message,'error')}finally{commentsLoading.value=false}
}
function endpointsComments(query:string){return `/v1/admin/news/comments?${query}`}

function resetForm(){
  Object.assign(form,{title:'',slug:'',excerpt:'',cover_image_url:'',body:'',comments_enabled:commentDefaults.value.enabled,comments_require_approval:commentDefaults.value.approval})
  coverFile.value=null
  editingId.value=null;publishOnSave.value=false;selectedGames.value=new Set()
  htmlMode.value=false;htmlSectionOpen.value=false;htmlBlock.value='';htmlError.value='';htmlFile.value=null
  builderInitialContent.value=JSON.stringify({format:'legacy',version:2,blocks:[{type:'heading',text:'عنوان اصلی مطلب'},{type:'paragraph',text:'زیرعنوان کوتاه و تاثیرگذار خود را اینجا بنویسید.'},{type:'paragraph',text:'محتوای اصلی صفحه را از اینجا اضافه کنید.'}]})
  builderKey.value++
}
function newPost(){resetForm();editorOpen.value=true}
function toggleGame(slug:string){
  const next=new Set(selectedGames.value)
  if(next.has(slug))next.delete(slug)
  else if(next.size>=5){notify(t('محدود به ۵ بازی'),'error');return}
  else next.add(slug)
  selectedGames.value=next
}
function parseBlocksJson(raw:string){try{return JSON.parse(raw)}catch{return null}}
function normalizeBuilderContent(raw:string, body:string) {
  if (!raw) return JSON.stringify({format:'grapesjs',version:1,html:`<article><p>${escapeHtml(body)}</p></article>`,css:''})
  try {
    const parsed=JSON.parse(raw)
    if (parsed?.format === 'grapesjs') return JSON.stringify({format:'legacy',version:2,css:parsed.css||'',blocks:[{type:'html',html:String(parsed.html||'')} ]})
    if (parsed?.format === 'tiptap') return raw
    if (parsed?.format === 'legacy' && Array.isArray(parsed.blocks)) return raw
    if (Array.isArray(parsed)) return JSON.stringify({format:'legacy',blocks:parsed})
  } catch { /* legacy body */ }
  return JSON.stringify({format:'grapesjs',version:1,html:`<article><p>${escapeHtml(body || raw).replace(/\n/g,'<br>')}</p></article>`,css:''})
}
function escapeHtml(value:string){return value.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]||c))}
async function editPost(row:AnyRecord){
  try{
    const data=await api.get<any>(`/v1/admin/news/${row.id}`)
    resetForm();editingId.value=Number(row.id)
    Object.assign(form,{title:data.title||'',slug:data.slug||'',excerpt:data.excerpt||'',cover_image_url:data.cover_image_url||'',body:data.body||'',comments_enabled:Boolean(data.comments_enabled),comments_require_approval:Boolean(data.comments_require_approval)})
    coverFile.value=null
    selectedGames.value=new Set((data.games||[]).map((g:any)=>g.slug))
    const parsed=parseBlocksJson(String(data.blocks_json||''))
    if(parsed?.format==='grapesjs'&&typeof parsed.html==='string'&&parsed.html.trim()){
      /* HTML-template post: keep it in HTML mode; the visual editor stays available on demand */
      htmlMode.value=true;htmlSectionOpen.value=true;htmlBlock.value=parsed.html;htmlError.value=''
      builderInitialContent.value=JSON.stringify({format:'grapesjs',version:1,html:parsed.html,css:String(parsed.css||'')})
    }else{
      htmlMode.value=false;htmlBlock.value='';htmlError.value=''
      builderInitialContent.value=normalizeBuilderContent(data.blocks_json||'',data.body||'')
    }
    builderKey.value++;publishOnSave.value=data.status==='published';editorOpen.value=true
  }catch(e:any){notify(e.message,'error')}
}
function openPreview(){
  previewContent.value=htmlMode.value
    ?JSON.stringify({format:'grapesjs',version:1,html:(htmlBlock.value||'').trim(),css:''})
    :(builderRef.value?.getContent?.()||builderInitialContent.value)
  previewOpen.value=true
}
function closeEditor(){editorOpen.value=false;previewOpen.value=false}
function validateHtmlTemplate(html:string):string|null{
  if(!html.trim())return t('قالب HTML خالی است؛ پیش از ذخیره محتوا اضافه کنید.')
  if(html.length>250*1024)return t('حجم قالب HTML نباید بیشتر از ۲۵۰ کیلوبایت باشد.')
  if(/<script/i.test(html))return t('استفاده از تگ script در قالب مجاز نیست.')
  return null
}
function grapesJson(html:string){return JSON.stringify({format:'grapesjs',version:1,html,css:''})}
async function savePost(){
  if(saving.value)return
  if(htmlMode.value){
    const invalid=validateHtmlTemplate(htmlBlock.value)
    if(invalid){notify(invalid,'error');return}
  }
  saving.value=true
  try{
    if (coverFile.value) {
      const fd = new FormData()
      fd.append('file', coverFile.value)
      const uploaded = await api.upload<any>('/v1/admin/news/media', fd)
      form.cover_image_url = String(uploaded?.url || '')
    }
    const blocksJson=htmlMode.value
      ?grapesJson((htmlBlock.value||'').trim())
      :(builderRef.value?.getContent?.()||builderInitialContent.value)
    const body=form.excerpt||form.title||'Intel page'
    const payload={...form,body,blocks_json:blocksJson,status:publishOnSave.value?'published':'draft',games:[...selectedGames.value]}
    if(editingId.value)await api.put(`/v1/admin/news/${editingId.value}`,payload)
    else await api.post('/v1/admin/news',payload)
    notify(publishOnSave.value?t('صفحه منتشر شد.'):t('صفحه ذخیره شد.'))
    closeEditor();await loadPosts()
  }catch(e:any){notify(e.message,'error')}finally{saving.value=false}
}
const statusAction=useAction(async(post:AnyRecord,status:string)=>{
  try{
    await api.patch(`/v1/admin/news/${post.id}/status`,{status})
    notify(t('وضعیت نوشته تغییر کرد.'))
    await loadPosts()
  }catch(e:any){notify(e.message,'error')}
})
async function removePost(post:AnyRecord){if(!await askConfirm(t('نوشته و دیدگاه‌های آن برای همیشه حذف شود؟'),t('حذف نوشته'),t('حذف')))return;try{await api.delete(`/v1/admin/news/${post.id}`);notify(t('نوشته حذف شد.'));await loadPosts()}catch(e:any){notify(e.message,'error')}}
async function moderate(comment:AnyRecord,status:string){try{await api.patch(`/v1/admin/news/comments/${comment.id}`,{status});notify(status==='approved'?t('دیدگاه تایید و منتشر شد.'):status==='rejected'?t('دیدگاه رد شد.'):t('وضعیت دیدگاه تغییر کرد.'));await loadComments(commentsPage.value)}catch(e:any){notify(e.message,'error')}}

/* ---------------- HTML template flow ---------------- */
const HTML_TEMPLATE=`<!--
  ============================================================
  RAYLER INTEL — قالب HTML آماده (نسخه ۱)
  این فایل را ویرایش کنید و در بخش «قالب HTML» بارگذاری کنید.
  ============================================================
  قواعد ساختار:
  - ریشه صفحه: <article class="rayler-intel"> ... </article>
  - هر بخش صفحه: <section data-intel="section"> ... </section>
  - تیترها: h2 برای تیتر بخش و h3 برای زیرتیتر
  - متن‌ها: <p> ... </p> (فاصله بین پاراگراف‌ها به‌صورت خودکار حفظ می‌شود)
  - خط جدید داخل پاراگراف: &lt;br&gt;
  - تصویر: <img src="/media-assets/your-image.png" alt="...">
    یا <figure><img ...><figcaption>توضیح تصویر</figcaption></figure>
  - ویدیو: <figure data-intel-video="">
      <video src="/media-assets/your-video.mp4" controls playsinline></video>
      <figcaption>توضیح ویدیو</figcaption>
    </figure>
  - جداکننده بخش‌ها: <hr>
  - لینک: <a href="https://...">متن لینک</a>

  استایل:
  - متغیرهای رنگ در دسترس: --rayler-lime (#c8f169)، --rayler-cyan (#8ed6e7)،
    --rayler-amber (#e7bd7a)، --rayler-red (#ed929d)، --rayler-violet (#af8bfa)
  - استایل درون‌خطی (style="...") و تگ style مجاز هستند.
  - همه تصاویر و ویدیوها باید max-width:100% داشته باشند (پیش‌فرض رعایت می‌شود).

  امنیت:
  - تگ &lt;script&gt; و رویدادهای درون‌خطی on... ممنوع است؛
    محتوا پیش از نمایش عمومی پاک‌سازی امنیتی می‌شود.
  - فقط آدرس‌های http و https و /media-assets/... مجازند.
  ============================================================
-->
<article class="rayler-intel">
  <section data-intel="section">
    <h2>تیتر بخش اول</h2>
    <p>پاراگراف اول محتوا را اینجا بنویسید. فاصله بین پاراگراف‌ها دقیقاً همین‌طور که می‌بینید ذخیره و نمایش داده می‌شود.</p>
    <p>پاراگراف دوم؛ برای شکستن خط داخل همان پاراگراف از &lt;br&gt; استفاده کنید.</p>
  </section>

  <section data-intel="section">
    <h3>زیرتیتر: تصویر و ویدیو</h3>
    <figure>
      <img src="/media-assets/example-cover.png" alt="تصویر نمونه">
      <figcaption>توضیح کوتاه تصویر</figcaption>
    </figure>
    <figure data-intel-video="">
      <video src="/media-assets/example-video.mp4" controls playsinline></video>
      <figcaption>توضیح کوتاه ویدیو</figcaption>
    </figure>
  </section>

  <section data-intel="section">
    <h2>تیتر بخش پایانی</h2>
    <p>جمع‌بندی و لینک‌های مرتبط:</p>
    <p><a href="https://rayler.ir">وب‌سایت Rayler</a></p>
  </section>
</article>
`
function downloadHtmlTemplate(){
  const blob=new Blob([HTML_TEMPLATE],{type:'text/html;charset=utf-8'})
  const url=URL.createObjectURL(blob)
  const anchor=document.createElement('a')
  anchor.href=url;anchor.download='rayler-intel-template.html'
  document.body.appendChild(anchor);anchor.click();anchor.remove()
  window.setTimeout(()=>URL.revokeObjectURL(url),1500)
  notify(t('قالب نمونه دانلود شد.'))
}
function readHtmlFile(file:File){
  htmlError.value=''
  if(file.size>250*1024){htmlError.value=t('حجم فایل HTML نباید بیشتر از ۲۵۰ کیلوبایت باشد.');htmlFile.value=null;return}
  const reader=new FileReader()
  reader.onerror=()=>{htmlError.value=t('خواندن فایل HTML ناموفق بود.');htmlFile.value=null}
  reader.onload=()=>{
    const text=String(reader.result||'')
    const invalid=validateHtmlTemplate(text)
    if(invalid){htmlError.value=invalid;htmlFile.value=null;return}
    htmlBlock.value=text
    htmlSectionOpen.value=true
    notify(t('قالب HTML بارگذاری شد. برای اعمال روی صفحه دکمه «استفاده در صفحه» را بزنید.'))
    htmlFile.value=null
  }
  reader.readAsText(file)
}
watch(htmlFile,(file)=>{if(!file)return;readHtmlFile(file)})
function applyHtmlTemplate(){
  const html=(htmlBlock.value||'').trim()
  const invalid=validateHtmlTemplate(html)
  if(invalid){htmlError.value=invalid;return}
  htmlError.value=''
  htmlMode.value=true
  htmlSectionOpen.value=true
  notify(t('قالب HTML روی صفحه اعمال شد؛ دکمه ذخیره همین کد را منتشر می‌کند.'))
}
function backToVisualEditor(){
  const html=(htmlBlock.value||'').trim()
  if(html){
    builderInitialContent.value=grapesJson(html)
    builderKey.value++
  }
  htmlMode.value=false
  notify(t('استودیوی دیداری با محتوای HTML فعلی باز می‌شود.'))
}

let searchTimer:ReturnType<typeof setTimeout>|null=null
watch(q,()=>{if(searchTimer)clearTimeout(searchTimer);searchTimer=setTimeout(()=>loadPosts(),250)})
watch(publisherQuery,()=>{if(searchTimer)clearTimeout(searchTimer);searchTimer=setTimeout(()=>loadPosts(),250)})
onMounted(async()=>{
  try{const settings=await api.get<AnyRecord>('/v1/admin/news/settings');commentDefaults.value={enabled:settings?.news_comments_enabled_by_default!==false,approval:settings?.news_comments_require_approval!==false}}catch{/* safe defaults */}
  try{const rows=await api.get<any>('/v1/categories');games.value=Array.isArray(rows)?rows:(rows?.items||[])}catch{/* games picker stays empty */ }
  await loadPosts()
})
onBeforeUnmount(()=>{if(searchTimer)clearTimeout(searchTimer)})
</script>

<style scoped>
.admin-intel-view{min-width:0}
.intel-admin-tabs{display:flex;gap:7px;border-bottom:1px solid var(--line);padding-bottom:10px}
.intel-admin-tabs button{display:inline-flex;align-items:center;gap:9px;border:1px solid transparent;border-radius:10px;padding:9px 13px;background:transparent;color:var(--muted);font-size:11px;font-weight:800;cursor:pointer}
.intel-admin-tabs button.active{background:rgba(200,241,105,.1);border-color:rgba(200,241,105,.22);color:#d9f49d}
.intel-admin-tabs span{display:grid;place-items:center;min-width:20px;height:20px;border-radius:7px;background:rgba(255,255,255,.08);font-size:9px}
.intel-admin-games{display:flex;gap:5px;flex-wrap:wrap}
.mini-chip{display:inline-flex;align-items:center;gap:5px;padding:4px 8px;border:1px solid var(--line);border-radius:8px;color:#9aa8b9;font-size:9px;font-weight:800}
.mini-chip img{width:13px;height:13px;object-fit:contain}
.mini-chip.more{color:#7d8ea1}
.news-admin-comments{display:grid;gap:12px}
.news-admin-comment{padding:17px 18px}
.news-admin-comment-head{display:flex;align-items:start;justify-content:space-between;gap:12px}
.comment-identity{display:flex;align-items:center;gap:10px}
.comment-identity>div{display:grid;gap:4px}
.comment-identity b{font-size:12px}
.comment-identity small{font-size:9px;color:var(--muted)}
.comment-avatar{width:36px;height:36px;border-radius:11px;overflow:hidden;display:grid;place-items:center;background:rgba(200,241,105,.12);border:1px solid rgba(200,241,105,.2);color:#c8f169;font-weight:900}
.comment-avatar img{width:100%;height:100%;object-fit:cover}
.role-chip{display:grid;place-items:center;min-width:16px;height:16px;border-radius:5px;background:rgba(200,241,105,.16);color:#d8f5a4;font-size:8.5px;font-weight:900;font-style:normal}
.news-admin-comment p{white-space:pre-wrap;color:#ccd4de;font-size:12px;line-height:2;margin:13px 0}
.news-admin-comment-actions{display:flex;gap:8px;flex-wrap:wrap}
.news-admin-empty{padding:30px;text-align:center;color:var(--muted)}
.comments-more{display:flex;justify-content:center}
.news-status{display:inline-flex;align-items:center;padding:5px 8px;border:1px solid var(--line);border-radius:8px;font-size:9px;color:#aab5c4;white-space:nowrap}
.news-status.published,.news-status.approved{color:#c8f169;border-color:rgba(200,241,105,.2);background:rgba(200,241,105,.06)}
.news-status.draft,.news-status.pending{color:#e9c78d;background:rgba(233,199,141,.06)}
.news-status.pending_review{color:#8ed6e7;border-color:rgba(142,214,231,.26);background:rgba(142,214,231,.07)}
.news-status.rejected,.news-status.archived{color:#eea0a6;background:rgba(238,160,166,.06)}
.news-comment-filters{display:flex;gap:10px;align-items:center}
.news-comment-filters>*{max-width:260px}
.intel-editor-shell{display:grid;gap:12px}
.intel-meta-panel{padding:14px;border:1px solid var(--line);border-radius:12px;background:rgba(255,255,255,.02)}
.intel-meta-options{display:flex;align-items:center;gap:16px;flex-wrap:wrap;margin-top:12px;padding-top:12px;border-top:1px solid var(--line)}
.intel-meta-actions{display:flex;align-items:center;gap:9px;margin-inline-start:auto}
.intel-meta-actions>span{font-size:9px;color:var(--muted)}
.news-check{display:flex;align-items:center;gap:8px;color:#cbd4df;font-size:10px}
.news-check input{accent-color:#c8f169;width:15px;height:15px}
.intel-games-picker{display:flex;flex-wrap:wrap;gap:7px}
.game-pick{display:inline-flex;align-items:center;gap:7px;padding:8px 12px;border:1px solid var(--line);border-radius:10px;background:rgba(255,255,255,.02);color:#9aa8b9;font-size:10.5px;font-weight:800;cursor:pointer;transition:border-color .15s,background .15s,color .15s;font-family:inherit}
.game-pick:hover{border-color:rgba(200,241,105,.4)}
.game-pick.selected{border-color:rgba(200,241,105,.55);background:rgba(200,241,105,.12);color:#d8f5a4}
.game-pick img{width:16px;height:16px;object-fit:contain}
.hint-inline{color:#7d8ea1;font-weight:600;margin-inline-start:6px}
.intel-cover-field{min-width:0}
.intel-cover-current{display:flex;align-items:center;gap:12px;padding:9px;border:1px solid var(--line);border-radius:12px;background:rgba(255,255,255,.02);margin-bottom:8px}
.intel-cover-current img{width:132px;height:66px;object-fit:cover;border-radius:9px;border:1px solid var(--line);background:#0b0f16}
.intel-cover-current-meta{display:grid;gap:5px;justify-items:start;min-width:0}
.intel-cover-current-meta b{font-size:11px}
.intel-cover-current-meta small{font-size:9px;color:var(--muted);max-width:300px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.intel-cover-current-meta .btn{justify-self:start}
.news-admin-comment-actions>*{min-width:0}
.intel-publisher-cell{display:inline-flex;align-items:center;gap:8px;min-width:0;color:#c3cfdd;transition:color .15s}
.intel-publisher-cell:hover{color:#d8f5a4}
.intel-publisher-avatar{display:grid;place-items:center;width:28px;height:28px;flex:none;border:1px solid rgba(200,241,105,.25);border-radius:9px;background:rgba(200,241,105,.1);color:#c8f169;font-size:11px;font-weight:900;overflow:hidden}
.intel-publisher-avatar img{width:100%;height:100%;object-fit:cover}
.intel-publisher-name{font-size:11px;font-weight:800;max-width:140px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
/* pending-review queue: prominent publisher + highlighted row */
.intel-publisher-cell.pending{gap:7px;padding:5px 8px;border:1px solid rgba(200,241,105,.35);border-radius:10px;background:rgba(200,241,105,.07)}
.intel-publisher-cell.pending .intel-publisher-avatar{width:32px;height:32px;border-color:#c8f169;box-shadow:0 0 12px rgba(200,241,105,.25)}
.intel-publisher-cell.pending .intel-publisher-name{color:#dbf3a7;max-width:170px;font-size:11.5px}
.intel-publisher-flag{flex:none;padding:3px 7px;border-radius:7px;background:rgba(142,214,231,.14);border:1px solid rgba(142,214,231,.3);color:#8ed6e7;font-size:8px;font-weight:900}
tr.row-pending-review td{background:rgba(142,214,231,.035)}
.intel-table-wrap{overflow-x:auto;-webkit-overflow-scrolling:touch}
.intel-table-wrap .data-table{min-width:960px}
.table-actions{flex-wrap:wrap;gap:5px}
/* ---- HTML template panel ---- */
.intel-html-panel{border:1px solid rgba(142,214,231,.2);border-radius:13px;background:rgba(142,214,231,.03);overflow:hidden}
.intel-html-panel.open{border-color:rgba(142,214,231,.32)}
.intel-html-toggle{display:flex;align-items:center;gap:11px;width:100%;padding:13px 15px;border:0;background:transparent;color:#c3d3e2;cursor:pointer;font-family:inherit;text-align:start}
.intel-html-toggle:hover{background:rgba(142,214,231,.05)}
.intel-html-toggle>svg{color:#8ed6e7;flex:none}
.intel-html-toggle-copy{display:grid;gap:3px;min-width:0;flex:1}
.intel-html-toggle-copy b{font-size:11.5px;color:#dbe8f2}
.intel-html-toggle-copy small{font-size:9px;color:#8b98a9}
.intel-html-toggle .chev{flex:none;transition:transform .2s;color:#8b98a9}
.intel-html-panel.open .intel-html-toggle .chev{transform:rotate(180deg)}
.intel-html-body{display:grid;gap:11px;padding:4px 15px 15px}
.intel-html-tools{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.intel-html-file{flex:1;min-width:230px}
.intel-html-error{display:flex;align-items:center;gap:8px;margin:0;padding:10px 13px;border:1px solid #df747444;border-radius:11px;background:#df747410;color:#ffbaba;font-size:10px}
.intel-html-hint{margin:0;color:#8b98a9;font-size:9px;line-height:1.9}
.intel-html-code{width:100%;min-height:190px;padding:13px 15px;border:1px solid rgba(190,205,225,.18);border-radius:11px;background:#080d14;color:#c9e4f5;font:11px/1.8 ui-monospace,'JetBrains Mono',monospace;direction:ltr;text-align:left;resize:vertical;outline:none}
.intel-html-code:focus{border-color:rgba(142,214,231,.45)}
.intel-html-cta{display:flex;align-items:center;gap:9px;flex-wrap:wrap}
.intel-html-mode-flag{color:#8ed6e7;font-size:9px}
.intel-html-active{display:flex;align-items:flex-start;gap:12px;padding:14px 16px;border:1px solid rgba(142,214,231,.35);border-radius:13px;background:rgba(142,214,231,.07)}
.intel-html-active-icon{display:grid;place-items:center;width:38px;height:38px;flex:none;border:1px solid rgba(142,214,231,.35);border-radius:12px;background:rgba(142,214,231,.1);color:#8ed6e7}
.intel-html-active b{display:block;color:#dbe8f2;font-size:11.5px}
.intel-html-active small{display:block;margin-top:4px;color:#8b98a9;font-size:9.5px;line-height:1.9}
@media(max-width:700px){.intel-meta-actions{width:100%;margin-inline-start:0;flex-wrap:wrap}.news-comment-filters{align-items:stretch;flex-direction:column}.news-comment-filters>*{max-width:none}.intel-html-tools{align-items:stretch;flex-direction:column}.intel-table-wrap .data-table{min-width:820px}}
</style>
