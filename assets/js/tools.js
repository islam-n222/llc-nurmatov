(()=>{'use strict';
const all=(q,root=document)=>Array.from(root.querySelectorAll(q));
const one=(q,root=document)=>root.querySelector(q);
const currentLanguage=()=>document.documentElement.lang;
const d=k=>window.LN_TRANSLATIONS[currentLanguage()]?.[k]||window.LN_TRANSLATIONS.ru[k]||k;
const nf=()=>new Intl.NumberFormat(currentLanguage(),{maximumSignificantDigits:10});
const format=x=>nf().format(x.value)+(x.unit?' '+d(x.unit):'');
function read(k,fallback){try{const s=localStorage.getItem(k);return s?JSON.parse(s):fallback}catch{return fallback}}
function write(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}}
const favoriteKey='ln-tool-favorites-v1',ids=['grades','percent','convert','budget','sleep','ohm','area','yield','planner'];
let fav=read(favoriteKey,[]);if(!Array.isArray(fav))fav=[];fav=fav.filter(x=>ids.includes(x));
function renderFavorites(){
 all('[data-favorite]').forEach(btn=>{const active=fav.includes(btn.dataset.favorite);btn.setAttribute('aria-pressed',String(active));one('span',btn).textContent=d(active?'favoriteOn':'favorite')});
 all('[data-tool-card]').forEach(card=>card.dataset.favoriteActive=String(fav.includes(card.dataset.toolCard)));
 document.dispatchEvent(new CustomEvent('ln:favorites'));
}
all('[data-favorite]').forEach(btn=>btn.addEventListener('click',()=>{
 const id=btn.dataset.favorite;if(!ids.includes(id))return;fav=fav.includes(id)?fav.filter(x=>x!==id):[...fav,id];write(favoriteKey,fav);renderFavorites();
}));
document.addEventListener('ln:language',renderFavorites);renderFavorites();
const workspace=one('[data-tool]');if(!workspace||!window.LN_MATH)return;
const id=workspace.dataset.tool,form=one('[data-calc-form]',workspace),resultBox=one('[data-result]',workspace),invalid=one('[data-invalid]',workspace),message=one('[data-tool-message]',workspace),save=one('[data-save]',workspace),copy=one('[data-copy-result]',workspace),print=one('[data-print]',workspace),historyBox=one('[data-history]',workspace),empty=one('[data-history-empty]',workspace),clear=one('[data-clear-history]',workspace);
const histKey='ln-tool-history-v1-'+id;let history=read(histKey,[]);
if(!Array.isArray(history))history=[];
history=history.filter(x=>x&&Number.isFinite(x.at)&&x.values&&typeof x.values==='object').slice(0,12);
const inputs=all('input,select',form);
let results=null,current=null;
function status(key){message.dataset.messageKey=key;message.textContent=d(key);}
function collect(){return Object.fromEntries(inputs.map(e=>[e.name,e.value]));}
function renderResults(){
 resultBox.replaceChildren();
 for(const item of results||[]){const row=document.createElement('div'),label=document.createElement('span'),value=document.createElement('strong');row.className='calc-result-row';label.textContent=d(item.key);value.textContent=format(item);row.append(label,value);resultBox.append(row);}
 invalid.hidden=!!results;
 for(const btn of [save,copy,print])btn.disabled=!results;
}
function updateDestination(){
 if(id!=='convert')return;
 const from=form.elements.namedItem('from'),to=form.elements.namedItem('to'),group=window.LN_MATH.units[from.value]?.[0];
 for(const o of to.options){o.hidden=window.LN_MATH.units[o.value]?.[0]!==group;o.disabled=o.hidden}
 if(to.selectedOptions[0]?.disabled||!to.value){const first=Array.from(to.options).find(o=>!o.disabled);if(first)to.value=first.value;}
}
function calculate(){
 updateDestination();current=collect();results=null;
 try{if(inputs.every(e=>e.checkValidity()))results=window.LN_MATH.compute(id,current)}catch{}
 renderResults();
}
function summary(values){try{return window.LN_MATH.compute(id,values).map(x=>d(x.key)+': '+format(x)).join('\n')}catch{return null}}
function renderHistory(){
 historyBox.replaceChildren();let count=0;
 for(const entry of history){const text=summary(entry.values);if(!text)continue;count++;
  const card=document.createElement('article'),info=document.createElement('div'),date=document.createElement('time'),body=document.createElement('p'),restore=document.createElement('button');
  card.className='history-item';let displayDate;try{displayDate=new Intl.DateTimeFormat(currentLanguage(),{dateStyle:'short',timeStyle:'short'}).format(new Date(entry.at))}catch{continue}
  date.textContent=displayDate;body.textContent=text;restore.type='button';restore.className='button secondary';restore.textContent=d('restore');
  restore.addEventListener('click',()=>{for(const input of inputs){const value=entry.values[input.name];if(typeof value==='string')input.value=value}calculate();form.scrollIntoView({block:'center',behavior:'auto'});});
  info.append(date,body);card.append(info,restore);historyBox.append(card);
 }
 empty.hidden=count!==0;clear.disabled=count===0;
}
form.addEventListener('submit',e=>e.preventDefault());
form.addEventListener('input',()=>{message.textContent='';delete message.dataset.messageKey;calculate()});
form.addEventListener('change',calculate);
one('[data-reset]',workspace).addEventListener('click',()=>{form.reset();message.textContent='';delete message.dataset.messageKey;calculate()});
save.addEventListener('click',()=>{if(!results)return;const next=[{at:Date.now(),values:{...current}},...history].slice(0,12);if(write(histKey,next)){history=next;renderHistory();status('savedResult')}else status('storageFail')});
copy.addEventListener('click',async()=>{if(!results)return;try{await navigator.clipboard.writeText(summary(current));status('resultCopied')}catch{status('resultCopyFail')}});
print.addEventListener('click',()=>{if(results)window.print()});
clear.addEventListener('click',()=>{if(window.confirm(d('clearConfirm'))){if(write(histKey,[])){history=[];renderHistory()}else status('storageFail')}});
document.addEventListener('ln:language',()=>{renderResults();renderHistory();if(message.dataset.messageKey)status(message.dataset.messageKey)});
calculate();renderHistory();
})();
