(()=>{'use strict';
const all=(q,root=document)=>Array.from(root.querySelectorAll(q));
const one=(q,root=document)=>root.querySelector(q);
const lang=()=>document.documentElement.lang;
const d=k=>window.LN_TRANSLATIONS[lang()]?.[k]||window.LN_TRANSLATIONS.ru[k]||k;
const get=k=>{try{return localStorage.getItem(k)}catch{return null}};
const put=(k,v)=>{try{localStorage.setItem(k,v);return true}catch{return false}};
const normalized=s=>s.toLocaleLowerCase().trim();
function filter(catalog){
 const search=one('[data-search]',catalog),select=one('[data-filter]',catalog),empty=one('[data-no-results]',catalog);
 const favorites=one('[data-favorites-only]',catalog),sort=one('[data-sort]',catalog),items=one('[data-items]',catalog);
 const update=()=>{
  const q=normalized(search.value),kind=select.value,cards=all('[data-kind]',catalog);
  let n=0;for(const card of cards){
   const match=(kind==='all'||kind===card.dataset.kind)&&normalized(card.textContent).includes(q)&&(!favorites?.checked||card.dataset.favoriteActive==='true');
   card.hidden=!match;if(match)n++;
  }empty.hidden=n!==0||!!one('[data-cms-loading]',catalog);
  if(sort&&items){const sorted=[...cards].sort((a,b)=>{const pinned=Number(b.dataset.pinned==='true')-Number(a.dataset.pinned==='true');if(pinned)return pinned;if(sort.value==='az')return d(a.dataset.titleKey).localeCompare(d(b.dataset.titleKey),lang());const dates=(a.dataset.date||'').localeCompare(b.dataset.date||'');return sort.value==='oldest'?dates:-dates});for(const card of sorted)items.appendChild(card);}
 };
 search.addEventListener('input',update);select.addEventListener('change',update);favorites?.addEventListener('change',update);sort?.addEventListener('change',update);document.addEventListener('ln:favorites',update);
 document.addEventListener('ln:language',update);document.addEventListener('ln:cms-content',update);update();
}
all('[data-catalog]').forEach(filter);
// Bookmarks store only fixed article IDs, not personal data or raw URLs.
const fallbackKnown={
 'small-list':['article0','lifehacks/small-list/index.html'],
 'daily-step':['article1','self-development/daily-step/index.html'],
 'values':['article2','spirituality/values/index.html'],
 'pause':['article3','psychology/pause/index.html'],
 'site-news':['siteNews','../news/llc-nurmatov-2/index.html']
};
const known=()=>window.LN_BOOKMARKS||fallbackKnown;
const storageKey='ln-bookmarks-v1';let memory=[];
function saved(){try{const a=JSON.parse(get(storageKey)||'null');if(Array.isArray(a))return a.filter(x=>Object.hasOwn(known(),x))}catch{}return memory;}
function renderSaved(){
 const list=one('[data-saved-list]'),empty=one('[data-saved-empty]');
 if(!list)return;
 list.replaceChildren();const ids=saved();empty.hidden=ids.length!==0;
 for(const id of ids){const item=document.createElement('li'),a=document.createElement('a');a.textContent=d(known()[id][0]);a.href=known()[id][1];item.append(a);list.append(item)}
}
all('[data-bookmark]').forEach(btn=>{
 const render=()=>{const active=saved().includes(btn.dataset.bookmark);btn.setAttribute('aria-pressed',String(active));one('span',btn).textContent=d(active?'bookmarked':'bookmark')};
 btn.addEventListener('click',()=>{
  const id=btn.dataset.bookmark;if(!Object.hasOwn(known(),id))return;const items=saved();memory=items.includes(id)?items.filter(x=>x!==id):[...items,id];
  put(storageKey,JSON.stringify(memory));render();renderSaved();
 });
 document.addEventListener('ln:language',render);document.addEventListener('ln:cms-content',render);render();
});
renderSaved();document.addEventListener('ln:language',renderSaved);document.addEventListener('ln:cms-content',renderSaved);
all('[data-copy]').forEach(btn=>btn.addEventListener('click',async()=>{
 const result=one('[data-feedback]');let ok=false;
 try{await navigator.clipboard.writeText(location.href);ok=true}catch{}
 result.dataset.feedbackKey=ok?'copied':'copyFail';result.textContent=d(result.dataset.feedbackKey);
}));
document.addEventListener('ln:language',()=>all('[data-feedback]').forEach(e=>{if(e.dataset.feedbackKey)e.textContent=d(e.dataset.feedbackKey)}));
all('[data-reading-size]').forEach(select=>{
 const reader=one('[data-reader]');
 const update=()=>{reader.classList.toggle('large',select.value==='large');put('ln-reading-size',select.value)};
 select.value=get('ln-reading-size')==='large'?'large':'normal';
 select.addEventListener('change',update);update();
});
const form=one('[data-contact-form]');
if(form){
 const preview=one('[data-contact-preview]');one('button[type=submit]',form).disabled=false;
 form.addEventListener('submit',event=>{
  event.preventDefault();const data=new FormData(form);
  one('[data-message]',preview).textContent=[data.get('name'),data.get('email'),'',data.get('message')].join('\n');
  preview.hidden=false;
 });
 form.addEventListener('input',()=>{preview.hidden=true;one('[data-message]',preview).textContent=''});
}
})();
