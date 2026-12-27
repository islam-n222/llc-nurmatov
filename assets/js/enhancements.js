(()=>{'use strict';
const one=(q,root=document)=>root.querySelector(q);
const all=(q,root=document)=>Array.from(root.querySelectorAll(q));
const d=k=>window.LN_TRANSLATIONS[document.documentElement.lang]?.[k]||window.LN_TRANSLATIONS.ru[k]||k;
const number=v=>new Intl.NumberFormat(document.documentElement.lang).format(v);
function bump(key){
 try{const raw=Number(localStorage.getItem(key)),n=Number.isSafeInteger(raw)&&raw>=0&&raw<Number.MAX_SAFE_INTEGER?raw+1:1;localStorage.setItem(key,String(n));return n}catch{return 1}
}
function count(key){try{const n=Number(localStorage.getItem(key));return Number.isSafeInteger(n)&&n>=0?n:0}catch{return 0}}
const daily=one('[data-daily-thought]');
if(daily){const choices=['thoughtText','daily2','daily3','daily4'];const refresh=()=>{const now=new Date(),day=Math.floor(Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())/86400000);const key=choices[(day%choices.length+choices.length)%choices.length];daily.dataset.i18n=key;daily.textContent=d(key)};refresh();document.addEventListener('ln:language',refresh)}
const reader=one('[data-reader]'),time=one('[data-read-time]'),progress=one('[data-read-progress]');
if(reader&&time&&progress){
 const updateTime=()=>{const active=one('[data-cms-lang][lang="'+document.documentElement.lang+'"]',reader)||reader;const words=active.textContent.trim().split(/\s+/).filter(Boolean).length;time.textContent=number(Math.max(1,Math.ceil(words/180)))};
 const updateProgress=()=>{const bounds=reader.getBoundingClientRect();const available=Math.max(1,bounds.height);const read=Math.max(0,Math.min(100,100*(window.innerHeight-bounds.top)/available));progress.value=read};
 updateTime();updateProgress();document.addEventListener('ln:cms-content',()=>{updateTime();requestAnimationFrame(updateProgress)});document.addEventListener('ln:language',()=>{updateTime();requestAnimationFrame(updateProgress)});window.addEventListener('scroll',updateProgress,{passive:true});window.addEventListener('resize',updateProgress);one('[data-reading-size]')?.addEventListener('change',()=>requestAnimationFrame(updateProgress));
}
all('[data-native-share]').forEach(btn=>{
 if(typeof navigator.share!=='function')return;
 btn.hidden=false;btn.addEventListener('click',async()=>{try{await navigator.share({title:document.title,url:location.href})}catch{/* cancellation does not need a failure message; copy remains available */}});
});
const view=one('[data-view-id]');
if(view){let counted='',n=0;const e=one('[data-view-count]',view);const update=()=>{const id=view.dataset.viewId;if(!id)return;if(counted!==id){n=bump('ln-local-view-'+id);counted=id}e.textContent=number(n)};update();document.addEventListener('ln:language',update);document.addEventListener('ln:cms-content',update)}
const initializedDownloads=new WeakSet();
function initDownloads(){all('[data-download-id]').forEach(link=>{
 if(initializedDownloads.has(link))return;initializedDownloads.add(link);
 const key='ln-local-download-'+link.dataset.downloadId,output=one('[data-download-count]');
 const update=()=>{if(output)output.textContent=number(count(key))};
 update();link.addEventListener('click',()=>{bump(key);update()});document.addEventListener('ln:language',update)
})}
initDownloads();document.addEventListener('ln:cms-content',initDownloads);
const fileInput=one('[data-verify-file]'),hashFeedback=one('[data-hash-feedback]');
if(fileInput&&hashFeedback){
 let attempt=0;const status=key=>{hashFeedback.dataset.hashKey=key;hashFeedback.textContent=d(key)};
 fileInput.addEventListener('change',async()=>{
  const request=++attempt,f=fileInput.files?.[0];
  hashFeedback.textContent='';delete hashFeedback.dataset.hashKey;if(!f)return;
  if(f.size>10*1024*1024){status('hashTooBig');return}
  try{if(!crypto?.subtle)throw Error('no crypto');const buf=await f.arrayBuffer(),digest=await crypto.subtle.digest('SHA-256',buf);if(request!==attempt)return;const hex=Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('');status(hex===fileInput.dataset.sha?'hashMatch':'hashMismatch')}
  catch{if(request===attempt)status('hashError')}
 });
 document.addEventListener('ln:language',()=>{if(hashFeedback.dataset.hashKey)status(hashFeedback.dataset.hashKey)});
}
})();
