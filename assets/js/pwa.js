(()=>{'use strict';
const script=document.currentScript;if(!script)return;
const base=new URL('../../',script.src);
const install=document.querySelector('[data-install]'),notice=document.querySelector('[data-offline]');
function update(){if(notice)notice.hidden=navigator.onLine;}
window.addEventListener('online',update);window.addEventListener('offline',update);update();
let promptEvent=null;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();promptEvent=e;if(install)install.hidden=false});
install?.addEventListener('click',async()=>{if(!promptEvent)return;const e=promptEvent;promptEvent=null;install.hidden=true;try{await e.prompt();await e.userChoice}catch{}});
window.addEventListener('appinstalled',()=>{promptEvent=null;if(install)install.hidden=true});
if('serviceWorker' in navigator&&window.isSecureContext){
 window.addEventListener('load',()=>{navigator.serviceWorker.register(new URL('sw.js',base),{scope:base.pathname}).catch(()=>{/* offline mode is optional; site remains usable */})});
}
})();
