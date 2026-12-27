(()=>{'use strict';
const get=k=>{try{return localStorage.getItem(k)}catch{return null}},set=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
const select=document.querySelector('#language'), theme=document.querySelector('#theme'), menu=document.querySelector('#menu-toggle'), nav=document.querySelector('#nav');
const valid=['ru','en','ky'], detected=(navigator.languages||[navigator.language]).map(l=>l.toLowerCase().split('-')[0]).find(l=>valid.includes(l))||'en';
function applyLang(l){if(!valid.includes(l))l=detected; const d=window.LN_TRANSLATIONS[l];document.documentElement.lang=l;select.value=l;
document.querySelectorAll('[data-i18n]').forEach(e=>{const v=d[e.dataset.i18n];if(v)e.textContent=v});
document.querySelectorAll('[data-label]').forEach(e=>{const v=d[e.dataset.label];if(v)e.setAttribute('aria-label',v)});
document.querySelectorAll('[data-placeholder]').forEach(e=>{const v=d[e.dataset.placeholder];if(v)e.setAttribute('placeholder',v)});
document.title=(d[document.body.dataset.page]||'LLC Nurmatov')+' | LLC Nurmatov';document.dispatchEvent(new CustomEvent('ln:language',{detail:l}));}
function applyTheme(v){if(!['auto','dark','light'].includes(v))v='auto';theme.value=v;if(v==='auto')delete document.documentElement.dataset.theme;else document.documentElement.dataset.theme=v;}
function close(){menu.setAttribute('aria-expanded','false');nav.classList.remove('open');menu.textContent='☰'}
select.addEventListener('change',()=>{set('ln-language',select.value);applyLang(select.value)});
theme.addEventListener('change',()=>{set('ln-theme',theme.value);applyTheme(theme.value)});
menu.addEventListener('click',()=>{if(nav.classList.contains('open'))close();else{menu.setAttribute('aria-expanded','true');nav.classList.add('open');menu.textContent='×'}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){close();menu.focus()}});
nav.addEventListener('click',e=>{if(e.target.closest('a'))close()});window.addEventListener('resize',()=>{if(innerWidth>=1050)close()});
applyLang(get('ln-language')||detected);applyTheme(get('ln-theme')||'auto');document.querySelector('#year').textContent=new Date().getFullYear();
})();
