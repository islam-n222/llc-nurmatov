const VERSION="ln-v2-603-20261227";
const FILES=["404.html","assets/media/willowbrook.webp","assets/media/willowbrook-guide-ru.jpg","assets/media/willowbrook-guide-en.jpg","willowbrook-privacy.html","about/index.html","admin/index.html","assets/css/site.css","assets/fonts/inter-bold.ttf","assets/fonts/inter-regular.ttf","assets/js/cms-data.js","assets/js/cms-model.js","assets/js/content.js","assets/js/enhancements.js","assets/js/integrations.js","assets/js/math.js","assets/js/preferences.js","assets/js/pwa.js","assets/js/site.js","assets/js/tools.js","assets/js/translations.js","assets/logo/orbit.svg","assets/pwa/grade-qr.svg","assets/pwa/icon-192.png","assets/pwa/icon-512.png","better-you/index.html","better-you/lifehacks/index.html","better-you/lifehacks/small-list/index.html","better-you/psychology/index.html","better-you/psychology/pause/index.html","better-you/read/index.html","better-you/self-development/daily-step/index.html","better-you/self-development/index.html","better-you/spirituality/index.html","better-you/spirituality/values/index.html","contacts/index.html","content/articles.json","content/copy/about.json","content/copy/better.json","content/copy/contacts.json","content/copy/downloads.json","content/copy/home.json","content/copy/tools.json","content/downloads.json","content/news.json","content/projects.json","content/settings.json","downloads/files/LLC-Nurmatov-grades.html","downloads/grade-journal/index.html","downloads/index.html","downloads/read/index.html","grades.html","index.html","lang/en.json","lang/ky.json","lang/ru.json","manifest.webmanifest","news/index.html","news/llc-nurmatov-2/index.html","news/read/index.html","offline.html","privacy/index.html","projects/grade-journal/index.html","projects/index.html","projects/llc-nurmatov/index.html","projects/read/index.html","projects/willowbrook/index.html","tools/area/index.html","tools/budget/index.html","tools/convert/index.html","tools/grades/index.html","tools/index.html","tools/ohm/index.html","tools/percent/index.html","tools/planner/index.html","tools/sleep/index.html","tools/yield/index.html"];
const scope=self.registration.scope;
const cacheName=VERSION+'-'+new URL(scope).pathname;
const allowed=new Set(FILES.map(p=>new URL(p,scope).href));
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(cacheName);
 await cache.addAll([...allowed].map(url=>new Request(url,{cache:'reload'})));
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const suffix='-'+new URL(scope).pathname;
 for(const key of await caches.keys())if(key.startsWith('ln-v2-')&&key.endsWith(suffix)&&key!==cacheName)await caches.delete(key);
 await self.clients.claim();
})()));
function canonical(url){
 const u=new URL(url);if(!u.href.startsWith(scope))return null;
 u.hash='';u.search='';
 if(u.pathname.endsWith('/'))u.pathname+='index.html';
 return allowed.has(u.href)?u.href:null;
}
self.addEventListener('fetch',event=>{
 const req=event.request;if(req.method!=='GET'||!req.url.startsWith(scope))return;
 // PDF readers request byte ranges. Leave large files and offline errors to the browser.
 if(new URL(req.url).pathname.endsWith('.pdf'))return;
 const key=canonical(req.url);
 if(req.mode==='navigate'){
  event.respondWith((async()=>{
   const cache=await caches.open(cacheName);
   try{const response=await fetch(req);if(response.ok)return response;return (key&&await cache.match(key))||response}
   catch{return (key&&await cache.match(key))||await cache.match(new URL('offline.html',scope).href)||Response.error()}
  })());return;
 }
 const relative=new URL(req.url).pathname.slice(new URL(scope).pathname.length);
 const freshData=(relative.startsWith('content/')||relative.startsWith('lang/'))&&relative.endsWith('.json')&&key;
 const image=/^assets\/media\/[^/]+\.(?:png|jpe?g|webp)$/i.test(relative);
 if(freshData||image){
  event.respondWith((async()=>{
   const cache=await caches.open(cacheName),cacheKey=key||new URL(relative,scope).href;
   try{const response=await fetch(req);if(response.ok)await cache.put(cacheKey,response.clone());return response}
   catch{return (await cache.match(cacheKey))||Response.error()}
  })());return;
 }
 if(key)event.respondWith((async()=>{const cache=await caches.open(cacheName);return (await cache.match(key))||fetch(req)})());
});
