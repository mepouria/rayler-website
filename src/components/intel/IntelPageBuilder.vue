<template>
  <section class="intel-studio">
    <header class="studio-header"><div class="studio-brand"><span class="studio-mark"><Sparkles :size="19"/></span><div><small>RAYLER / INTEL STUDIO</small><h3>{{ $t('استودیوی محتوای Intel') }}</h3><p>{{ $t('ویرایشگر حرفه‌ای با ساختار، رسانه و ابزارهای تحریریه') }}</p></div></div><span class="studio-status"><i/>{{ $t('آماده ذخیره') }}</span></header>
    <div class="studio-commandbar">
      <div class="studio-tool-group"><button v-for="level in [1,2,3]" :key="level" :class="{active:editor?.isActive('heading',{level})}" :title="$t('عنوان') + ' ' + level" @click="run(()=>editor?.chain().focus().toggleHeading({level: level as 1|2|3}).run())">H{{level}}</button></div>
      <i/>
      <div class="studio-tool-group"><button :class="{active:editor?.isActive('bold')}" :title="$t('ضخیم')" @click="run(()=>editor?.chain().focus().toggleBold().run())"><Bold/></button><button :class="{active:editor?.isActive('italic')}" :title="$t('مورب')" @click="run(()=>editor?.chain().focus().toggleItalic().run())"><Italic/></button><button :class="{active:editor?.isActive('underline')}" :title="$t('زیرخط')" @click="run(()=>editor?.chain().focus().toggleUnderline().run())"><UnderlineIcon/></button><button :class="{active:editor?.isActive('strike')}" :title="$t('خط‌خورده')" @click="run(()=>editor?.chain().focus().toggleStrike().run())"><Strikethrough/></button><button :class="{active:editor?.isActive('highlight')}" :title="$t('هایلایت')" @click="run(()=>editor?.chain().focus().toggleHighlight({color:'#e2f39b'}).run())"><Highlighter/></button><button :title="$t('رنگ متن')" @click="setTextColor"><Palette/></button></div>
      <i/>
      <div class="studio-tool-group"><button :class="{active:editor?.isActive('bulletList')}" :title="$t('فهرست نشانه‌دار')" @click="run(()=>editor?.chain().focus().toggleBulletList().run())"><List/></button><button :class="{active:editor?.isActive('orderedList')}" :title="$t('فهرست شماره‌دار')" @click="run(()=>editor?.chain().focus().toggleOrderedList().run())"><ListOrdered/></button><button :class="{active:editor?.isActive('blockquote')}" :title="$t('نقل‌قول')" @click="run(()=>editor?.chain().focus().toggleBlockquote().run())"><Quote/></button><button :class="{active:editor?.isActive('codeBlock')}" :title="$t('کد')" @click="run(()=>editor?.chain().focus().toggleCodeBlock().run())"><Code2/></button><button :title="$t('جداکننده')" @click="run(()=>editor?.chain().focus().setHorizontalRule().run())"><Minus/></button></div>
      <i/>
      <div class="studio-tool-group"><button :title="$t('افزودن لینک')" @click="addLink"><Link2/></button><button :title="$t('افزودن تصویر')" @click="imageInput?.click()"><ImageIcon/></button><button :title="$t('ویدیوی مستقیم')" @click="videoInput?.click()"><Video/></button><button :title="$t('کتابخانه مدیا')" @click="openMediaLibrary"><LibraryIcon/></button><button :title="$t('درج جدول')" @click="run(()=>editor?.chain().focus().insertTable({rows:3,cols:3,withHeaderRow:true}).run())"><Table2/></button></div>
      <i/>
      <div class="studio-tool-group studio-table-tools">
        <button :disabled="!editor?.isActive('table')" :title="$t('افزودن ردیف')" @click="run(()=>editor?.chain().focus().addRowAfter().run())"><Rows3/></button>
        <button :disabled="!editor?.isActive('table')" :title="$t('افزودن ستون')" @click="run(()=>editor?.chain().focus().addColumnAfter().run())"><Columns3/></button>
        <button :disabled="!editor?.isActive('table')" :title="$t('ادغام سلول‌ها')" @click="run(()=>editor?.chain().focus().mergeCells().run())"><Combine/></button>
        <button :disabled="!editor?.isActive('table')" :title="$t('تقسیم سلول')" @click="run(()=>editor?.chain().focus().splitCell().run())"><Split/></button>
        <button :disabled="!editor?.isActive('table')" :title="$t('حذف ردیف')" @click="run(()=>editor?.chain().focus().deleteRow().run())"><Minus/></button>
        <button :disabled="!editor?.isActive('table')" :title="$t('حذف جدول')" @click="run(()=>editor?.chain().focus().deleteTable().run())"><Trash2/></button>
        <button :title="$t('پاک کردن قالب‌بندی')" @click="run(()=>editor?.chain().focus().unsetAllMarks().clearNodes().run())"><Eraser/></button>
      </div>
      <i/>
      <div class="studio-tool-group"><button :title="$t('تراز راست')" @click="run(()=>editor?.chain().focus().setTextAlign('right').run())"><AlignRight/></button><button :title="$t('تراز وسط')" @click="run(()=>editor?.chain().focus().setTextAlign('center').run())"><AlignCenter/></button><button :title="$t('تراز چپ')" @click="run(()=>editor?.chain().focus().setTextAlign('left').run())"><AlignLeft/></button><button :title="$t('بازگشت')" :disabled="!editor?.can().undo()" @click="run(()=>editor?.chain().focus().undo().run())"><Undo2/></button><button :title="$t('انجام دوباره')" :disabled="!editor?.can().redo()" @click="run(()=>editor?.chain().focus().redo().run())"><Redo2/></button></div>
      <input ref="imageInput" hidden type="file" accept="image/png,image/jpeg,.png,.jpg,.jpeg" @change="uploadMedia($event,'image')"/><input ref="videoInput" hidden type="file" accept="video/mp4,video/webm,.mp4,.webm" @change="uploadMedia($event,'video')"/>
    </div>
    <div class="studio-meta"><span>{{ $t('صفحه محتوا') }}</span><span>{{ (editor?.getText() || '').length.toLocaleString('en-US') }} {{ $t('کاراکتر') }}</span><span>{{ $t('فاصله‌گذاری Enter و خط جدید Shift+Enter دقیقاً مثل نمایش عمومی ذخیره می‌شود') }}</span><button type="button" class="studio-preview-toggle" :class="{ active: previewOpen }" @click="togglePreview"><Eye :size="14"/>{{ previewOpen ? $t('بستن پیش‌نمایش') : $t('پیش‌نمایش زنده') }}</button></div>
    <div class="studio-canvas-wrap"><EditorContent v-if="editor" :editor="editor" class="studio-canvas"/><div v-else class="studio-loading">{{ $t('در حال آماده‌سازی ویرایشگر...') }}</div></div>
    <!-- Live preview: exactly what the public renderer shows (videos run on the Rayler player, no ad) -->
    <section v-if="previewOpen" class="studio-preview">
      <header class="studio-preview-head">
        <span class="eyebrow">LIVE PREVIEW</span>
        <small>{{ $t('دقیقاً همان چیزی که خواننده می‌بیند؛ ویدیوها با پخش‌کننده‌ی رسمی Rayler پخش می‌شوند.') }}</small>
      </header>
      <div class="studio-preview-body">
        <IntelPageRenderer :content="previewContent"/>
      </div>
    </section>
    <div v-if="uploading" class="studio-feedback"><LoaderCircle class="spin"/>{{ $t('در حال بارگذاری رسانه...') }}</div><p v-if="error" class="studio-error"><AlertCircle/>{{error}}</p>
    <footer class="studio-footer"><span><ShieldCheck/>{{ $t('محتوا هنگام نمایش عمومی پاک‌سازی امنیتی می‌شود.') }}</span><span>{{ $t('تغییرات پس از ذخیره صفحه منتشر می‌شوند.') }}</span></footer>

    <!-- Media library: pick an existing asset (admin or publisher) and insert it at the cursor -->
    <Teleport to="body">
      <AppModal :open="libraryOpen" :title="$t('کتابخانه مدیا')" :subtitle="publisherMode ? $t('رسانه‌های بارگذاری‌شده شما؛ روی تصویر یا ویدیو کلیک کنید تا در صفحه درج شود.') : $t('رسانه‌های بارگذاری‌شده Rayler؛ روی تصویر یا ویدیو کلیک کنید تا در صفحه درج شود.')" :width="880" @close="closeMediaLibrary">
        <div class="media-library">
          <div class="media-library-toolbar">
            <div class="app-input-wrap media-library-search"><Search :size="15"/><input v-model.trim="libraryQuery" :placeholder="$t('جستجوی نام رسانه...')" @keydown.enter.prevent></div>
            <div class="media-library-upload">
              <AppFileInput v-model="libraryFile" compact accept="image/png,image/jpeg,video/mp4,video/webm" :placeholder="$t('بارگذاری رسانه جدید در کتابخانه')" :disabled="libraryUpload.loading.value"/>
              <span v-if="libraryUpload.loading.value" class="media-library-uploading"><InlineLoader :px="15"/>{{ $t('در حال بارگذاری...') }}</span>
            </div>
          </div>
          <p v-if="libraryError" class="media-library-note error"><AlertCircle :size="14"/>{{ libraryError }}</p>
          <p v-else-if="libraryNotice" class="media-library-note ok"><ShieldCheck :size="14"/>{{ libraryNotice }}</p>
          <div v-if="libraryLoading" class="media-library-state"><InlineLoader :px="17"/>{{ $t('در حال دریافت رسانه‌ها...') }}</div>
          <template v-else>
            <div v-if="libraryItems.length" class="media-library-grid">
              <button v-for="(asset,index) in libraryItems" :key="String(asset?.id ?? asset?.url ?? (`asset-${index}`))" type="button" class="media-tile" :class="`kind-${String(asset?.kind || 'file')}`" :disabled="asset?.kind !== 'image' && asset?.kind !== 'video'" :title="asset?.kind === 'image' || asset?.kind === 'video' ? $t('درج در صفحه') : $t('فقط تصویر و ویدیو قابل درج است')" @click="insertAsset(asset)">
                <span class="media-tile-thumb">
                  <img v-if="asset?.kind === 'image' && asset?.url" :src="absMedia(asset.url)" alt="" loading="lazy"/>
                  <span v-else-if="asset?.kind === 'video'" class="media-tile-video"><Play :size="20"/></span>
                  <span v-else-if="asset?.kind === 'audio'" class="media-tile-file"><Video :size="18"/></span>
                  <span v-else class="media-tile-file"><FileIcon :size="18"/></span>
                </span>
                <span class="media-tile-meta"><b>{{ asset?.title || asset?.filename || '—' }}</b><small>{{ kindLabel(asset?.kind) }}<template v-if="asset?.size"> · {{ formatBytes(Number(asset.size)) }}</template></small></span>
              </button>
            </div>
            <div v-else class="media-library-state">{{ libraryQuery ? $t('رسانه‌ای با این عبارت پیدا نشد.') : $t('هنوز رسانه‌ای در کتابخانه نیست.') }}</div>
          </template>
          <div v-if="libraryItems.length" class="media-library-foot"><span>{{ $t('برای درج، روی تصویر یا ویدیو کلیک کنید.') }}</span><span>{{ libraryTotal.toLocaleString('en-US') }} {{ $t('رسانه') }}</span></div>
        </div>
      </AppModal>
    </Teleport>
  </section>
</template>
<script setup lang="ts">
import { onBeforeUnmount,onMounted,ref,shallowRef,watch } from 'vue'
import { Editor,EditorContent } from '@tiptap/vue-3'
import { Node,mergeAttributes } from '@tiptap/core'
import StarterKit from '@tiptap/starter-kit'
import HardBreak from '@tiptap/extension-hard-break'
import Image from '@tiptap/extension-image'
import Link from '@tiptap/extension-link'
import Underline from '@tiptap/extension-underline'
import TextAlign from '@tiptap/extension-text-align'
import Highlight from '@tiptap/extension-highlight'
import { Color, TextStyle } from '@tiptap/extension-text-style'
import Placeholder from '@tiptap/extension-placeholder'
import CharacterCount from '@tiptap/extension-character-count'
import { TableKit } from '@tiptap/extension-table'
import { AlignCenter,AlignLeft,AlignRight,AlertCircle,Bold,Code2,Eye,FileIcon,Highlighter,Image as ImageIcon,Italic,Library as LibraryIcon,Link2,List,ListOrdered,LoaderCircle,Minus,Palette,Play,Quote,Redo2,Search,ShieldCheck,Sparkles,Strikethrough,Table2,Underline as UnderlineIcon,Undo2,Video,Rows3,Columns3,Combine,Split,Trash2,Eraser } from 'lucide-vue-next'
import { api,apiBase,endpoints,formatBytes } from '../../api/client'
import { useAction } from '../../composables/useAction'
import { t } from '../../i18n'
import AppModal from '../ui/AppModal.vue'
import AppFileInput from '../ui/AppFileInput.vue'
import InlineLoader from '../ui/InlineLoader.vue'
import IntelPageRenderer from './IntelPageRenderer.vue'
const props=withDefaults(defineProps<{initialContent?:string; mediaUploadUrl?:string; publisherMode?:boolean}>(),{initialContent:'',mediaUploadUrl:'/v1/admin/news/media',publisherMode:false})
const emit=defineEmits<{(e:'error',message:string):void}>()
const editor=shallowRef<Editor|null>(null)
const imageInput=ref<HTMLInputElement|null>(null),videoInput=ref<HTMLInputElement|null>(null)
const uploading=ref(false),error=ref('')
let legacyCss=''
const IntelVideo=Node.create({name:'intelVideo',group:'block',atom:true,draggable:true,addAttributes(){return{src:{default:null},caption:{default:''}}},parseHTML(){return[{tag:'figure[data-intel-video]'}]},renderHTML({HTMLAttributes}){return['figure',mergeAttributes({'data-intel-video':''},HTMLAttributes),['video',{src:HTMLAttributes.src,controls:'controls',playsinline:'playsinline',preload:'metadata'}],['figcaption',{},HTMLAttributes.caption||'']]}})
/*
 * Spacing fix: Enter always creates a real paragraph (empty paragraphs are kept in the
 * document and in the saved HTML) while Shift+Enter / Ctrl+Enter produce a <br> hard break.
 * Paragraph/list/heading margins are enforced by CSS in both the editor canvas (.rl-tiptap
 * rules below) and the public renderer, so what you see is exactly what gets saved.
 */
const IntelHardBreak=HardBreak.extend({
  addKeyboardShortcuts(){
    return{
      'Mod-Enter':()=>this.editor.commands.setHardBreak(),
      'Shift-Enter':()=>this.editor.commands.setHardBreak(),
      'Ctrl-Enter':()=>this.editor.commands.setHardBreak(),
    }
  },
})
function esc(value:unknown){return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]||c))}
function initialHtml(source?:string){legacyCss='';if(!source)return '<h2>عنوان صفحه</h2><p>محتوای Intel را از اینجا بنویسید...</p>';try{const data=JSON.parse(source);if(data?.format==='tiptap'||data?.format==='grapesjs'){legacyCss=String(data.css||'');return String(data.html||'<p></p>')}const blocks=Array.isArray(data?.blocks)?data.blocks:Array.isArray(data)?data:null;if(!blocks)return `<p>${esc(source)}</p>`;legacyCss=String(data?.css||'');return blocks.map((b:any)=>{const text=esc(b.text||'').replace(/\n/g,'<br>');if(b.type==='heading')return `<h2>${text}</h2>`;if(b.type==='paragraph')return `<p>${text}</p>`;if(b.type==='quote')return `<blockquote><p>${text}</p></blockquote>`;if(b.type==='callout')return `<blockquote><p>${text}</p></blockquote>`;if(b.type==='divider')return '<hr>';if(b.type==='html')return String(b.html||'');if(b.type==='image'&&b.url)return `<figure><img src="${esc(b.url)}" alt="${esc(b.caption)}"><figcaption>${esc(b.caption)}</figcaption></figure>`;if(b.type==='video'&&b.url)return `<figure data-intel-video=""><video src="${esc(b.url)}" controls playsinline preload="metadata"></video><figcaption>${esc(b.caption)}</figcaption></figure>`;return ''}).join('\n')}catch{return `<p>${esc(source)}</p>`}}
function createEditor(content:string){editor.value?.destroy();editor.value=new Editor({content,extensions:[StarterKit.configure({hardBreak:false}),IntelHardBreak,Image.configure({inline:false,allowBase64:false}),Link.configure({openOnClick:false,autolink:true,linkOnPaste:true}),Underline,TextAlign.configure({types:['heading','paragraph']}),Highlight.configure({multicolor:true}),TextStyle,Color,Placeholder.configure({placeholder:t('محتوای Intel را اینجا بنویسید…')}),CharacterCount,TableKit.configure({table:{resizable:true}}),IntelVideo],editorProps:{attributes:{class:'tiptap rl-tiptap intel-tiptap-content',dir:'auto',spellcheck:'true'}}});editor.value.on('update',schedulePreview)}
function run(action:()=>unknown){error.value='';action()}
function setTextColor(){const color=window.prompt(t('کد رنگ متن (HEX) را وارد کنید'),'#c8f169');if(!color)return;if(!/^#[0-9a-f]{6}$/i.test(color.trim())){error.value=t('کد رنگ معتبر نیست.');return}editor.value?.chain().focus().setColor(color.trim()).run()}
function addLink(){const current=editor.value?.getAttributes('link').href||'';const href=window.prompt(t('آدرس لینک را وارد کنید'),current);if(href===null)return;if(!href.trim())editor.value?.chain().focus().extendMarkRange('link').unsetLink().run();else editor.value?.chain().focus().extendMarkRange('link').setLink({href:href.trim()}).run()}
async function uploadMedia(event:Event,kind:'image'|'video'){const input=event.target as HTMLInputElement;const file=input.files?.[0];if(!file)return;const allowed=kind==='image'?['image/png','image/jpeg']:['video/mp4','video/webm'];if(!allowed.includes(file.type)){error.value=kind==='image'?t('فرمت تصویر باید PNG یا JPEG باشد.'):t('فرمت ویدیو باید MP4 یا WebM باشد.');input.value='';return}uploading.value=true;error.value='';try{const form=new FormData();form.append('file',file);const result:any=await api.upload(props.mediaUploadUrl,form);const url=String(result?.url||result?.path||'');if(!url||!(/^(https?:)?\/\//i.test(url)||url.startsWith('/media/')||url.startsWith('/media-assets/')))throw new Error(t('بارگذاری رسانه آدرس امن معتبری برنگرداند.'));if(kind==='image')editor.value?.chain().focus().setImage({src:url,alt:file.name}).run();else editor.value?.chain().focus().insertContent({type:'intelVideo',attrs:{src:url,caption:file.name}}).run()}catch(e:any){error.value=e?.message||t('بارگذاری رسانه ناموفق بود.');emit('error',error.value)}finally{uploading.value=false;input.value=''}}
function getContent(){/* getHTML() keeps every paragraph (including empty ones) and <br> exactly as typed */return JSON.stringify({format:'tiptap',version:2,html:editor.value?.getHTML()||'',css:legacyCss})}
defineExpose({getContent})

/* ---------------- Live preview (public renderer, no ad) ---------------- */
const previewOpen=ref(false),previewContent=ref('')
let previewTimer:ReturnType<typeof setTimeout>|null=null
function schedulePreview(){
  if(!previewOpen.value)return
  if(previewTimer)clearTimeout(previewTimer)
  previewTimer=setTimeout(()=>{previewContent.value=getContent()},350)
}
function togglePreview(){
  previewOpen.value=!previewOpen.value
  if(previewTimer){clearTimeout(previewTimer);previewTimer=null}
  if(previewOpen.value)previewContent.value=getContent()
}

/* ---------------- Media library (admin + publisher) ---------------- */
const libraryOpen=ref(false),libraryLoading=ref(false),libraryItems=ref<any[]>([]),libraryQuery=ref(''),libraryTotal=ref(0),libraryError=ref(''),libraryNotice=ref(''),libraryFile=ref<File|null>(null)
let libraryTimer:ReturnType<typeof setTimeout>|null=null
const LIBRARY_TYPES=['image/png','image/jpeg','video/mp4','video/webm']
function libraryListUrl(){
  const query=libraryQuery.value.trim()
  if(props.publisherMode){
    const params=new URLSearchParams({page:'0',size:'30'})
    if(query)params.set('q',query)
    return `${endpoints.publisherMedia}?${params.toString()}`
  }
  return endpoints.adminMedia({page:0,size:30,q:query||undefined})
}
async function loadLibrary(){
  libraryLoading.value=true;libraryError.value=''
  try{
    const data:any=await api.get(libraryListUrl())
    libraryItems.value=Array.isArray(data?.items)?data.items:[]
    libraryTotal.value=Number(data?.total??libraryItems.value.length)
  }catch(e:any){
    libraryItems.value=[];libraryTotal.value=0
    libraryError.value=e?.message||t('دریافت کتابخانه مدیا ناموفق بود.')
  }finally{libraryLoading.value=false}
}
function openMediaLibrary(){libraryOpen.value=true;libraryNotice.value='';loadLibrary()}
function closeMediaLibrary(){libraryOpen.value=false;if(libraryTimer){clearTimeout(libraryTimer);libraryTimer=null}}
const libraryUpload=useAction(async(file:File)=>{
  libraryError.value='';libraryNotice.value=''
  if(!LIBRARY_TYPES.includes(file.type)){libraryError.value=t('فرمت مجاز کتابخانه: PNG ، JPEG ، MP4 و WebM.');return}
  const form=new FormData()
  form.append('file',file)
  const title=(file.name.replace(/\.[^.]+$/,'').trim()||file.name).slice(0,140)
  const uploadUrl=props.publisherMode
    ?`${endpoints.publisherMedia}?mode=media&access=public&title=${encodeURIComponent(title)}`
    :endpoints.adminMedia({mode:'media',access:'public',title})
  try{
    await api.upload(uploadUrl,form)
    await loadLibrary()
    libraryNotice.value=t('رسانه در کتابخانه بارگذاری شد.')
  }catch(e:any){
    libraryError.value=e?.message||t('بارگذاری رسانه ناموفق بود.')
  }
})
watch(libraryFile,(file)=>{if(!file)return;libraryUpload.run(file).catch(()=>{});libraryFile.value=null})
watch(libraryQuery,()=>{if(libraryTimer)clearTimeout(libraryTimer);libraryTimer=setTimeout(()=>loadLibrary(),350)})
function isInsertableMedia(url:string){return Boolean(url)&&(/^(https?:)?\/\//i.test(url)||url.startsWith('/media/')||url.startsWith('/media-assets/'))}
function insertAsset(asset:any){
  libraryError.value=''
  const url=String(asset?.url||'').trim()
  if(!isInsertableMedia(url)){libraryError.value=t('آدرس این رسانه قابل درج در صفحه نیست.');return}
  const label=String(asset?.title||asset?.filename||'')
  if(asset?.kind==='image'){
    editor.value?.chain().focus().setImage({src:url,alt:label}).run()
    libraryNotice.value=t('تصویر در محل نشانگر درج شد.')
  }else if(asset?.kind==='video'){
    editor.value?.chain().focus().insertContent({type:'intelVideo',attrs:{src:url,caption:label}}).run()
    libraryNotice.value=t('ویدیو در محل نشانگر درج شد.')
  }else{
    libraryError.value=t('فقط تصویر و ویدیو قابل درج در صفحه است.')
  }
}
function absMedia(url?:string|null){const raw=String(url||'').trim();if(!raw)return '';return /^(https?:)?\/\//i.test(raw)?raw:`${apiBase}${raw}`}
function kindLabel(kind?:string|null){return ({image:t('تصویر'),video:t('ویدیو'),audio:t('صدا'),file:t('فایل')} as Record<string,string>)[String(kind||'file')]||t('فایل')}

onMounted(()=>createEditor(initialHtml(props.initialContent)))
watch(()=>props.initialContent,(value)=>createEditor(initialHtml(value)))
onBeforeUnmount(()=>{editor.value?.destroy();if(libraryTimer)clearTimeout(libraryTimer);if(previewTimer)clearTimeout(previewTimer)})
</script>
<style scoped>
.intel-studio{flex-shrink:0;overflow:hidden;border:1px solid rgba(150,180,210,.2);border-radius:22px;background:radial-gradient(ellipse at 12% 0,rgba(200,241,105,.09),transparent 34%),linear-gradient(155deg,#162638,#080f18 76%);box-shadow:0 28px 90px #0008}.studio-header{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:20px 22px;border-bottom:1px solid #ffffff10;background:linear-gradient(100deg,#1c2d40,#101c29)}.studio-brand{display:flex;align-items:center;gap:14px}.studio-mark{display:grid;place-items:center;width:48px;height:48px;border:1px solid #c8f16955;border-radius:15px;background:linear-gradient(145deg,#c8f16926,#80d4e31c);color:#d8f49b;box-shadow:0 0 28px #c8f16917}.studio-brand small{display:block;color:#c8f169;font:800 8px ui-monospace,monospace;letter-spacing:.16em}.studio-brand h3{margin:5px 0 2px;color:#f2f6f9;font-size:16px}.studio-brand p{margin:0;color:#8fa0b3;font-size:10px}.studio-status{display:flex;align-items:center;gap:8px;padding:8px 12px;border:1px solid #c8f16933;border-radius:99px;background:#c8f1690c;color:#dbf3a7;font-size:10px}.studio-status i{width:7px;height:7px;border-radius:50%;background:#c8f169;box-shadow:0 0 14px #c8f169}.studio-commandbar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:12px 15px;background:#0c1621;border-bottom:1px solid #ffffff0c}.studio-commandbar>i{width:1px;height:25px;background:#ffffff20}.studio-tool-group{display:flex;align-items:center;gap:3px}.studio-tool-group button{display:grid;place-items:center;min-width:34px;height:34px;padding:0 7px;border:1px solid transparent;border-radius:9px;background:transparent;color:#aab9c8;font:800 11px inherit;cursor:pointer;transition:.18s}.studio-tool-group button svg{width:16px;height:16px}.studio-tool-group button:hover,.studio-tool-group button.active{border-color:#c8f16940;background:#c8f16914;color:#e8f8c2}.studio-tool-group button:disabled{opacity:.25;cursor:not-allowed}.studio-meta{display:flex;align-items:center;gap:18px;padding:10px 18px;color:#8496a9;font-size:9px}.studio-meta span:last-child{margin-inline-start:auto;color:#9fb780}.studio-canvas-wrap{padding:clamp(14px,2.6vw,28px);background:radial-gradient(ellipse at 50% 0,#26384c55,transparent 55%),#0b131e}.studio-canvas{max-width:1000px;min-height:600px;margin:0 auto;padding:clamp(24px,4vw,58px);border:1px solid rgba(190,210,235,.14);border-radius:17px;background:linear-gradient(165deg,#101a28,#0a121c 70%);color:#dbe5f0;box-shadow:0 25px 70px #0007,inset 0 1px #ffffff08}.studio-canvas :deep(.tiptap){min-height:500px;outline:none;font:15px/2.05 Inter,system-ui,sans-serif;color:#d7e1ec}.studio-canvas :deep(.tiptap p){margin:0 0 1em}.studio-canvas :deep(.tiptap h1){font-size:2.35em;line-height:1.25;color:#f1f6fb}.studio-canvas :deep(.tiptap h2){margin:1.5em 0 .55em;font-size:1.7em;color:#eaf1f8}.studio-canvas :deep(.tiptap h3){margin:1.25em 0 .5em;font-size:1.3em;color:#e2ebf4}.studio-canvas :deep(.tiptap blockquote){margin:1.4em 0;padding:12px 19px;border-inline-start:4px solid #a9d94a;border-radius:8px;background:rgba(200,241,105,.07);color:#d9e8bd}.studio-canvas :deep(.tiptap pre){padding:16px;border-radius:10px;background:#060b12;border:1px solid #ffffff10;color:#e2efff;direction:ltr;text-align:left;overflow:auto}.studio-canvas :deep(.tiptap code){padding:2px 4px;border-radius:4px;background:#ffffff10;color:#b7e3a6}.studio-canvas :deep(.tiptap img){display:block;max-width:100%;height:auto;margin:20px auto;border-radius:12px}.studio-canvas :deep(.tiptap figure){margin:22px 0}.studio-canvas :deep(.tiptap video){display:block;width:100%;max-height:480px;background:#05090f;border:1px solid #ffffff12;border-radius:12px}.studio-canvas :deep(.tiptap figcaption){margin-top:8px;color:#7f90a3;text-align:center;font-size:11px}.studio-canvas :deep(.tiptap a){color:#c8f169;text-decoration:underline}.studio-canvas :deep(.tiptap table){width:100%;table-layout:fixed;border-collapse:collapse;margin:20px 0}.studio-canvas :deep(.tiptap td),.studio-canvas :deep(.tiptap th){min-width:1em;padding:10px;border:1px solid rgba(190,210,235,.18);vertical-align:top}.studio-canvas :deep(.tiptap th){background:rgba(200,241,105,.08);font-weight:850}.studio-canvas :deep(.tiptap .selectedCell){background:rgba(200,241,105,.14)}.studio-canvas :deep(.tiptap mark){padding:.08em .2em;border-radius:3px}.studio-canvas :deep(.tiptap hr){border:0;border-top:1px solid #ffffff18;margin:30px 0}.studio-canvas :deep(.tiptap p.is-editor-empty:first-child::before){content:attr(data-placeholder);float:right;height:0;color:#66788c;pointer-events:none}.studio-feedback,.studio-error{display:flex;align-items:center;gap:8px;margin:0 18px 12px;padding:11px 13px;border-radius:11px;font-size:10px}.studio-feedback{background:#c8f1690d;color:#d8f49b}.studio-error{border:1px solid #df747444;background:#df747410;color:#ffbaba}.studio-footer{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:14px 18px;border-top:1px solid #ffffff0b;color:#8496a9;font-size:9px}.studio-footer span{display:flex;align-items:center;gap:7px}.studio-footer svg{width:14px;height:14px;color:#c8f169}.studio-loading{padding:70px;text-align:center;color:var(--muted)}.studio-preview-toggle{display:inline-flex;align-items:center;gap:7px;margin-inline-start:auto;padding:7px 13px;border:1px solid rgba(200,241,105,.35);border-radius:10px;background:rgba(200,241,105,.07);color:#d8f5a4;font:800 10px inherit;font-family:inherit;cursor:pointer;transition:.18s}.studio-preview-toggle:hover{border-color:rgba(200,241,105,.7)}.studio-preview-toggle.active{background:#c8f169;border-color:#c8f169;color:#11170c}.studio-preview{margin:0 18px 18px;border:1px solid rgba(190,210,235,.14);border-radius:17px;background:linear-gradient(165deg,#101a28,#0a121c 70%);overflow:hidden}.studio-preview-head{display:flex;align-items:baseline;gap:12px;padding:12px 16px;border-bottom:1px solid #ffffff10}.studio-preview-head .eyebrow{color:#c8f169}.studio-preview-head small{color:#8496a9;font-size:9px}.studio-preview-body{padding:clamp(18px,3vw,42px);color:#d7e1ec;font-size:14px;line-height:2.1}.spin{animation:spin .9s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}@media(max-width:760px){.studio-header{align-items:flex-start}.studio-status{font-size:0;padding:10px}.studio-commandbar{gap:5px;padding:8px}.studio-commandbar>i{height:17px}.studio-tool-group button{min-width:30px;height:30px}.studio-canvas{min-height:460px;padding:18px}.studio-canvas :deep(.tiptap){min-height:420px;font-size:13px}}@media(prefers-reduced-motion:reduce){.studio-tool-group button{transition:none}}
</style>
<style scoped>
.studio-table-tools{padding:3px 5px;border:1px solid #ffffff12;border-radius:11px;background:#ffffff05}.studio-tool-group button:disabled{opacity:.2;filter:grayscale(1)}.studio-commandbar{position:sticky;top:0;z-index:12;box-shadow:0 8px 22px #0003}.studio-canvas-wrap{background-image:radial-gradient(ellipse at 12% 14%,#82d9e90d,transparent 35%),radial-gradient(ellipse at 90% 86%,#c8f1690a,transparent 38%),linear-gradient(135deg,#0a121d,#101b29)}.studio-canvas{box-shadow:0 32px 85px #0009,0 0 0 7px #ffffff06}.studio-canvas :deep(.tiptap table .column-resize-handle){position:absolute;top:0;bottom:-2px;right:-2px;width:4px;background:#8ebd37;pointer-events:none}.studio-canvas :deep(.tiptap .selectedCell:after){content:"";position:absolute;inset:0;background:#8ebd3730;pointer-events:none}
/* ---- Spacing rules: the editor canvas matches the public renderer exactly.
   Enter produces <p> (kept even when empty), Shift+Enter produces <br>. ---- */
.studio-canvas :deep(.rl-tiptap p){margin:0 0 1em}
.studio-canvas :deep(.rl-tiptap p:first-child){margin-top:0}
.studio-canvas :deep(.rl-tiptap h1),.studio-canvas :deep(.rl-tiptap h2),.studio-canvas :deep(.rl-tiptap h3){margin:1.6em 0 .6em}
.studio-canvas :deep(.rl-tiptap h1:first-child),.studio-canvas :deep(.rl-tiptap h2:first-child),.studio-canvas :deep(.rl-tiptap h3:first-child){margin-top:0}
.studio-canvas :deep(.rl-tiptap ul),.studio-canvas :deep(.rl-tiptap ol){margin:0 0 1em;padding-inline-start:1.7em}
.studio-canvas :deep(.rl-tiptap li){margin:0 0 .3em}
.studio-canvas :deep(.rl-tiptap li>p){margin:0 0 .35em}
.studio-canvas :deep(.rl-tiptap blockquote>p){margin:0}
.studio-canvas :deep(.rl-tiptap hr){border:0;border-top:1px solid #ffffff18;margin:2em 0}
/* ---- Media library ---- */
.media-library{display:grid;gap:13px}
.media-library-toolbar{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.media-library-search{flex:1;min-width:210px}
.media-library-upload{display:flex;align-items:center;gap:9px;flex-wrap:wrap;min-width:230px}
.media-library-uploading{display:inline-flex;align-items:center;gap:7px;color:#d8f49b;font-size:10px}
.media-library-note{display:flex;align-items:center;gap:8px;margin:0;padding:10px 13px;border-radius:11px;font-size:10px}
.media-library-note.error{border:1px solid #df747444;background:#df747410;color:#ffbaba}
.media-library-note.ok{border:1px solid #c8f16933;background:#c8f1690d;color:#d8f49b}
.media-library-state{display:flex;align-items:center;justify-content:center;gap:10px;padding:34px 10px;border:1px dashed rgba(190,205,225,.16);border-radius:13px;color:#8b98a9;font-size:11px}
.media-library-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(148px,1fr));gap:9px}
.media-tile{display:grid;gap:8px;padding:8px;border:1px solid rgba(190,205,225,.14);border-radius:13px;background:rgba(255,255,255,.02);cursor:pointer;transition:border-color .16s,transform .16s,background .16s;font-family:inherit;text-align:start}
.media-tile:hover:not(:disabled){border-color:rgba(200,241,105,.42);background:rgba(200,241,105,.06);transform:translateY(-2px)}
.media-tile:disabled{cursor:not-allowed;opacity:.6}
.media-tile.kind-image,.media-tile.kind-video{opacity:1}
.media-tile-thumb{display:grid;place-items:center;height:96px;border-radius:9px;background:#0a1017;border:1px solid rgba(190,205,225,.1);overflow:hidden}
.media-tile-thumb img{width:100%;height:100%;object-fit:cover}
.media-tile-video{display:grid;place-items:center;width:44px;height:44px;border-radius:12px;border:1px solid rgba(142,214,231,.35);background:rgba(142,214,231,.12);color:#8ed6e7}
.media-tile-file{display:grid;place-items:center;width:44px;height:44px;border-radius:12px;border:1px solid rgba(190,205,225,.2);background:rgba(255,255,255,.05);color:#8b98a9}
.media-tile-meta{display:grid;gap:3px;min-width:0}
.media-tile-meta b{color:#dbe5f0;font-size:10px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.media-tile-meta small{color:#8b98a9;font-size:8.5px}
.media-library-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;color:#8b98a9;font-size:9px}
@media(max-width:620px){.media-library-toolbar{align-items:stretch;flex-direction:column}.media-library-search{min-width:0}.media-library-grid{grid-template-columns:repeat(auto-fill,minmax(118px,1fr))}.media-tile-thumb{height:78px}}
</style>
