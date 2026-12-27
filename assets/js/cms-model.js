/* Pure validation for public CMS data. Never accept executable markup or arbitrary download URLs. */
(()=>{'use strict';
const languages=['ru','en','ky'];
const categories={articles:['lifehacks','self-development','spirituality','psychology'],news:['updates','projects'],projects:['android','web'],downloads:['apps','documents']};
const legacy={articles:{'small-list':'better-you/lifehacks/small-list/index.html','daily-step':'better-you/self-development/daily-step/index.html','values':'better-you/spirituality/values/index.html','pause':'better-you/psychology/pause/index.html'},news:{'site-news':'news/llc-nurmatov-2/index.html'},projects:{willowbrook:'projects/willowbrook/index.html','llc-nurmatov':'projects/llc-nurmatov/index.html','grade-journal':'projects/grade-journal/index.html'},downloads:{'grade-journal':'downloads/grade-journal/index.html'}};
const slug=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
function text(value,limit=2000){return typeof value==='string'?value.slice(0,limit).trim():''}
function localized(value,limit){const safe=value&&typeof value==='object'?value:{};const fallback=text(safe.ru,limit)||text(safe.en,limit)||text(safe.ky,limit);return Object.fromEntries(languages.map(l=>[l,text(safe[l],limit)||fallback]));}
function release(value){try{const u=new URL(value);return u.protocol==='https:'&&u.hostname==='github.com'&&!u.port&&!u.username&&!u.password&&/^\/islam-n222\/[A-Za-z0-9_.-]+\/releases(?:\/|$)/.test(u.pathname)?u.href:''}catch{return ''}}
function cover(value){if(typeof value!=='string')return '';const path=value.replace(/^\/llc-nurmatov\//,'').replace(/^\//,'');return /^assets\/media\/[A-Za-z0-9_.-]+\.(?:png|jpe?g|webp)$/i.test(path)&&!path.includes('..')?path:''}
function path(kind,id){if(Object.hasOwn(legacy[kind]||{},id))return legacy[kind][id];return (kind==='articles'?'better-you':kind)+'/read/index.html?id='+encodeURIComponent(id)}
function bookmark(kind,id){if(kind==='articles'&&Object.hasOwn(legacy.articles,id))return id;if(kind==='news'&&id==='site-news')return id;return kind+':'+id}
function rows(kind,input){
 if(!categories[kind]||!Array.isArray(input))return [];
 const seen=new Set(),out=[];
 for(const raw of input.slice(0,500)){
  if(!raw||typeof raw!=='object'||typeof raw.id!=='string'||raw.id.length>80||!slug.test(raw.id)||seen.has(raw.id))continue;
  seen.add(raw.id); // A duplicate ID never silently replaces its first row.
  if(!['published','sample'].includes(raw.status)||!categories[kind].includes(raw.category))continue;
  const title=localized(raw.title,180),summary=localized(raw.summary,1400),body=localized(raw.body,50000);
  if(!title.ru||!summary.ru)continue;
  const date=typeof raw.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(raw.date)&&Number.isFinite(Date.parse(raw.date))&&new Date(raw.date).toISOString().slice(0,10)===raw.date?raw.date:'';
  const stage=raw.stage==='available'?'available':'development';
  out.push({kind,id:raw.id,category:raw.category,status:raw.status,date,title,summary,body,cover:cover(raw.cover),pinned:raw.pinned===true,featured:raw.featured===true,stage,version:text(raw.version,100),releaseUrl:release(raw.releaseUrl),sha256:typeof raw.sha256==='string'&&/^[a-f0-9]{64}$/i.test(raw.sha256)?raw.sha256.toLowerCase():'',path:path(kind,raw.id),bookmark:bookmark(kind,raw.id)});
 }
 return out;
}
function safeLink(value){try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password?u.href:''}catch{return ''}}
window.LN_CMS_MODEL={languages,categories,rows,safeLink};
})();
