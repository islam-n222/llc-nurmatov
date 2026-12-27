(()=>{'use strict';
const script=document.currentScript,model=window.LN_CMS_MODEL;if(!script||!model)return;
const base=new URL('../../',script.src),D=window.LN_TRANSLATIONS;
const one=(q,r=document)=>r.querySelector(q),all=(q,r=document)=>Array.from(r.querySelectorAll(q));
const lang=()=>document.documentElement.lang;
const tr=k=>D[lang()]?.[k]||D.ru[k]||k;
const url=p=>new URL(p,base).href;
const records=Object.create(null);
function el(tag,cls='',text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e}
function i18(tag,k,cls=''){const e=el(tag,cls,tr(k));e.dataset.i18n=k;return e}
function keys(row){
 const key='cms_'+row.kind+'_'+row.id;
 for(const l of model.languages){
  D[l][key+'_title']=row.title[l];D[l][key+'_summary']=row.summary[l];
  D[l][key+'_date']=row.date?new Intl.DateTimeFormat(l,{dateStyle:'medium',timeZone:'UTC'}).format(new Date(row.date+'T00:00:00Z')):'';
 }
 return {title:key+'_title',summary:key+'_summary',date:key+'_date'}
}
function link(path,textKey,cls='text-link'){const a=el('a',cls);a.href=url(path);a.append(i18('span',textKey),document.createTextNode(' ↗'));return a}
function image(row){if(!row.cover)return null;const img=el('img','cms-cover');img.src=url(row.cover);img.alt='';img.loading='lazy';img.decoding='async';return img}
const glyph={lifehacks:'✧','self-development':'↗',spirituality:'◇',psychology:'◎',updates:'↗',projects:'↗',android:'◷',web:'⌘',apps:'↓',documents:'▤'};
function card(row,{mini=false,feature=false}={}){
 const k=keys(row),a=el('a',feature?'featured cms-feature':'content-card'+(row.kind==='articles'?' article-card':''));a.href=url(row.path);
 a.dataset.kind=row.category;a.dataset.date=row.date;a.dataset.titleKey=k.title;a.dataset.pinned=String(row.pinned);
 const img=image(row);
 if(feature){
  const art=el('div','featured-art');art.append(img||el('div','timer-art',glyph[row.category]||'↗'));
  const text=el('div','featured-copy');text.append(i18('p',row.stage==='available'?'available':'willowStatus','small-label'),i18('h3',k.title),i18('p',k.summary,'lead'),i18('span','more','text-link'));a.append(art,text);return a;
 }
 a.append(img||el('span','direction-icon',glyph[row.category]||'↗'));
 if(row.pinned)a.append(i18('span','pinned','small-label'));
 if(row.status==='sample')a.append(i18('span','draft','small-label'));
 if(row.kind==='projects'||row.kind==='downloads')a.append(i18('span',row.stage==='available'?'available':'coming','small-label'));
 if(row.date&&(row.kind==='news'||row.kind==='downloads'))a.append(i18('span',k.date,'small-label'));
 a.append(i18('h3',k.title),i18('p',k.summary,'card-desc'));
 if(row.version)a.append(el('span','notice',row.version));
 a.append(i18('span','more','text-link card-action'));return a;
}
function sorted(rows){return [...rows].sort((a,b)=>Number(b.pinned)-Number(a.pinned)||b.date.localeCompare(a.date))}
function renderList(container){
 const kind=container.dataset.cmsList,rows=records[kind];
 if(!rows){container.replaceChildren(i18('p','cmsLoadFail','empty'));return}
 const category=container.dataset.cmsCategory,variant=container.dataset.cmsVariant;
 let match=sorted(rows.filter(x=>!category||x.category===category));
 if(variant==='featured'){match=match.filter(x=>x.featured).slice(0,1)}
 if(variant==='latest')match=match.slice(0,3);
 if(variant==='related')match=match.filter(x=>x.id!==container.dataset.cmsExclude).slice(0,3);
 if(variant==='archive'){container.replaceChildren(...match.map(x=>{const a=link(x.path,keys(x).title);a.prepend(document.createTextNode((x.date?x.date.slice(0,4)+' · ':'')));return a}));if(!match.length)container.append(i18('p','cmsNoItems','empty'));return}
 container.replaceChildren(...match.map(x=>card(x,{feature:variant==='featured'})));
 if(!match.length&&!container.closest('[data-catalog]'))container.append(i18('p','cmsNoItems','empty'));
}
// A limited Markdown reader: paragraphs, headings, simple lists, bold, emphasis and HTTPS links.
// Raw HTML is text. No innerHTML, scripts, event attributes, embedded HTML or javascript: URLs.
function inline(parent,s){
 const re=/(\*\*([^*\n]+)\*\*|\*([^*\n]+)\*|\[([^\]\n]+)\]\(([^)\n]+)\))/g;let end=0,m;
 while((m=re.exec(s))){
  parent.append(document.createTextNode(s.slice(end,m.index)));
  if(m[2])parent.append(el('strong','',m[2]));
  else if(m[3])parent.append(el('em','',m[3]));
  else {const href=model.safeLink(m[5]);if(href){const a=el('a','text-link',m[4]);a.href=href;a.rel='noopener noreferrer';parent.append(a)}else parent.append(document.createTextNode(m[0]))}
  end=re.lastIndex;
 }
 parent.append(document.createTextNode(s.slice(end)));
}
function markdown(container,source){
 const lines=source.replace(/\r\n/g,'\n').split('\n');let para=[],list=null,kind='';
 const flush=()=>{if(para.length){const p=el('p');inline(p,para.join(' '));container.append(p);para=[]}list=null;kind=''};
 for(const raw of lines){const line=raw.trim();if(!line){flush();continue}
  let m=line.match(/^(#{1,4})\s+(.+)$/);if(m){flush();const h=el('h'+Math.min(4,m[1].length+1));inline(h,m[2]);container.append(h);continue}
  m=line.match(/^([-*]|\d+\.)\s+(.+)$/);if(m){if(para.length)flush();const tag=/^\d/.test(m[1])?'ol':'ul';if(!list||kind!==tag){list=el(tag);container.append(list);kind=tag}const li=el('li');inline(li,m[2]);list.append(li);continue}
  if(list)flush();para.push(line);
 }
 flush();
}
function setText(e,k){if(e){e.dataset.i18n=k;e.textContent=tr(k)}}
function willowbrookGuides(box,standalone){
 const group=el('section','willowbrook-guides');
 if(!standalone)group.append(i18('h2','willowGuideHeading'));
 const grid=el('div','guide-grid');
 for(const [code,name,info] of [['ru','Русский','willowGuideRu'],['en','English','willowGuideEn']]){
  const filename='willowbrook-guide-'+code+'.pdf';
  const tile=el('div','guide-tile'),cover=el('img');
  cover.src=url('assets/media/willowbrook-guide-'+code+'.jpg');cover.alt='';cover.width=64;cover.height=90;
  const text=el('div'),title=el('strong','',name),buttons=el('div','guide-links');
  title.lang=code;title.id='guide-language-'+code;
  for(const save of [false,true]){
   const a=i18('a',save?'willowGuideSave':'willowGuideOpen','text-link');
   a.href=url('downloads/files/'+filename);a.hreflang=code;a.type='application/pdf';
   a.id='guide-'+code+(save?'-save':'-read');
   a.setAttribute('aria-labelledby',a.id+' '+title.id);
   if(save)a.download=filename;
   else{a.target='_blank';a.rel='noopener noreferrer'}
   buttons.append(a);
  }
  text.append(title,i18('span',info,'guide-size'),buttons);tile.append(cover,text);grid.append(tile);
 }
 group.append(grid);one('.page-heading',box).append(group);
}
function willowbrookRelease(box,actions,file){
 const heading=one('.page-heading',box);
 const version=el('p','notice');
 version.append(i18('span','version'),document.createTextNode(' '+file.version));
 const a=el('a','button primary');
 a.href=file.releaseUrl;a.rel='noopener noreferrer';a.dataset.downloadId=file.id;
 a.append(document.createTextNode('↓ '),i18('span','willowDownload'));
 const policy=link('willowbrook-privacy.html','willowPrivacy','button');
 const syncPolicy=()=>{policy.hash=lang()==='en'?'en':'ru'};
 syncPolicy();document.addEventListener('ln:language',syncPolicy);
 const row=el('div','actions willowbrook-actions');
 row.append(a,policy);heading.append(version,row);
 if(file.sha256){
  const check=el('details','willowbrook-check');
  check.append(el('summary','','SHA-256'),el('code','',file.sha256));heading.append(check);
 }
 const counter=el('p','notice'),total=el('strong','','0');total.dataset.downloadCount='';
 counter.append(i18('span','localDownloads'),document.createTextNode(': '),total);actions.append(counter);
}
function renderDetail(box){
 const kind=box.dataset.cmsDetail,id=box.dataset.cmsId||new URL(location.href).searchParams.get('id');
 const row=records[kind]?.find(x=>x.id===id),entry=one('[data-cms-entry]',box),status=one('[data-cms-status]',box);
 if(!row){
  entry.hidden=true;status.hidden=false;setText(status,records[kind]?'cmsUnavailableDesc':'cmsLoadFail');return;
 }
 status.hidden=true;entry.hidden=false;
 const k=keys(row);document.body.dataset.page=k.title;
 setText(one('[data-cms-title]',box),k.title);setText(one('[data-cms-summary]',box),k.summary);
 const date=one('[data-cms-date]',box);if(date){setText(date,k.date);date.hidden=!row.date}
 const sample=one('[data-cms-sample]',box);if(sample)sample.hidden=row.status!=='sample';
 const coverBox=one('[data-cms-cover]',box);coverBox.replaceChildren();const img=image(row);if(img)coverBox.append(img);
 const reader=one('[data-reader]',box);reader.replaceChildren();
 for(const l of model.languages){const part=el('div');part.dataset.cmsLang=l;part.lang=l;part.hidden=l!==lang();markdown(part,row.body[l]);reader.append(part)}
 const bm=one('[data-bookmark]',box);if(bm)bm.dataset.bookmark=row.bookmark;
 const view=one('[data-view-id]',box);if(view)view.dataset.viewId=row.bookmark;
 const actions=one('[data-cms-actions]',box);actions.replaceChildren();
 const app=row.id==='willowbrook'&&(kind==='downloads'||kind==='projects');
 const file=app&&records.downloads?.find(x=>x.id===row.id&&x.stage==='available'&&x.status==='published'&&x.releaseUrl);
 if(file&&row.stage==='available'){
  willowbrookRelease(box,actions,file);
 }else if(kind==='projects'){
  if(row.id==='grade-journal')actions.append(link('tools/grades/index.html','openGrade','button primary'));
  if(row.id==='willowbrook')actions.append(link('downloads/index.html','downloads','button primary'));
  if(row.id==='llc-nurmatov')actions.append(link('news/index.html','news','button primary'));
 }
 const guidePage=kind==='downloads'&&row.id==='willowbrook-guide';
 if((app||guidePage)&&records.downloads?.some(x=>x.id==='willowbrook-guide'&&x.status==='published'&&x.stage==='available')){
  willowbrookGuides(box,guidePage);
  if(guidePage)actions.append(link('projects/willowbrook/index.html','willow','button'));
 }
 if(!app&&!guidePage&&kind==='downloads'&&row.stage==='available'&&row.releaseUrl){
  const a=el('a','button primary');a.href=row.releaseUrl;a.rel='noopener noreferrer';a.dataset.downloadId=row.id;a.append(i18('span','cmsReleaseOpen'),document.createTextNode(' ↗'));actions.append(a);const counter=el('p','notice');const total=el('strong','','0');total.dataset.downloadCount='';counter.append(i18('span','localDownloads'),document.createTextNode(': '),total);actions.append(counter);
 }
 if(!file&&!guidePage&&row.version){const p=el('p','notice');p.append(i18('span','version'),document.createTextNode(': '+row.version));actions.append(p)}
 const related=one('[data-cms-list]',box);if(related){related.dataset.cmsExclude=row.id;renderList(related)}
}
async function get(path){
 const res=await fetch(url(path),{cache:'no-store',credentials:'same-origin'});if(!res.ok)throw Error('HTTP '+res.status);
 return res.json();
}
function mergeCopy(data){
 if(!data||typeof data!=='object')return;
 for(const l of model.languages){const vals=data[l];if(!vals||typeof vals!=='object')continue;for(const [k,v] of Object.entries(vals)){if(Object.hasOwn(D[l],k)&&typeof v==='string'&&v.trim()&&v.length<=10000)D[l][k]=v}}
}
async function load(){
 const sections=['home','about','better','tools','downloads','contacts'];
 const langsTask=Promise.all(model.languages.map(l=>get('lang/'+l+'.json').catch(()=>null)));const partsTask=Promise.all(sections.map(s=>get('content/copy/'+s+'.json').catch(()=>null)));const settingsTask=get('content/settings.json').catch(()=>null);
 const kinds=['articles','news','projects','downloads'];
 const recordsTask=Promise.all(kinds.map(async kind=>{try{const raw=await get('content/'+kind+'.json');if(!Array.isArray(raw))throw Error('Expected array');records[kind]=model.rows(kind,raw)}catch{records[kind]=null}}));
 const langs=await langsTask;
 langs.forEach((v,i)=>mergeCopy({[model.languages[i]]:v}));
 const parts=await partsTask;parts.forEach(mergeCopy);await recordsTask;const settings=await settingsTask;
 const known=Object.create(null);
 for(const kind of ['articles','news'])for(const row of records[kind]||[]){known[row.bookmark]=[keys(row).title,url(row.path)]}
 window.LN_BOOKMARKS=known;
 all('[data-cms-list]').filter(x=>!x.closest('[data-cms-detail]')).forEach(renderList);
 all('[data-cms-detail]').forEach(renderDetail);
 window.LN_SITE_SETTINGS=settings;
 if(window.LN_REFRESH_SITE)window.LN_REFRESH_SITE(settings);
 document.dispatchEvent(new CustomEvent('ln:cms-content'));
}
load().catch(()=>{all('[data-cms-status]').forEach(e=>setText(e,'cmsLoadFail'))});
})();
