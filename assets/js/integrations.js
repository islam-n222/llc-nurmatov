(()=>{'use strict';
const q=s=>document.querySelector(s),qa=s=>Array.from(document.querySelectorAll(s));
const tr=k=>window.LN_TRANSLATIONS[document.documentElement.lang]?.[k]||window.LN_TRANSLATIONS.ru[k]||k;
const key='ln-analytics-consent-v1';
const production=location.protocol==='https:'&&location.hostname==='islam-n222.github.io'&&location.pathname.startsWith('/llc-nurmatov/');
const validGa=v=>typeof v==='string'&&/^G-[A-Z0-9]{5,20}$/.test(v);
const validForm=v=>typeof v==='string'&&/^[a-z0-9]{6,32}$/.test(v);
const noAds={ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied'};
const eligible=!location.search&&!location.hash&&/^\/llc-nurmatov\/(?:index\.html|(?:about|projects|better-you|downloads|news)\/(?:[a-z0-9-]+\/)*(?:index\.html)?)?$/.test(location.pathname);
let settings={},loadedId='',choice='',formBusy=false,feedbackKey='';
try{choice=localStorage.getItem(key)||''}catch{}
function consent(v){
 choice=v;try{localStorage.setItem(key,v)}catch{}
 if(v==='no'&&loadedId){window['ga-disable-'+loadedId]=true;window.gtag('consent','update',{...noAds});}
 if(v==='yes')startAnalytics();
 refresh();
}
function startAnalytics(){
 const id=settings.analyticsMeasurementId;
 if(!production||!eligible||!validGa(id)||choice!=='yes'||navigator.globalPrivacyControl===true)return;
 if(loadedId){
   // Never load a second configured tag in an existing document.
   if(loadedId===id){window['ga-disable-'+id]=false;window.gtag('consent','update',{...noAds,analytics_storage:'granted'});}
   return;
 }
 loadedId=id;window['ga-disable-'+id]=false;
 window.dataLayer=window.dataLayer||[];
 window.gtag=function(){window.dataLayer.push(arguments)};
 window.gtag('consent','default',{...noAds});
 window.gtag('consent','update',{...noAds,analytics_storage:'granted'});
 // Use just the config-generated pageview, not a second manual event.
 // Set sanitized defaults before initialization, including for lifecycle events.
 const page={page_location:location.origin+location.pathname,page_referrer:'',page_title:document.body.dataset.page||'page'};
 window.gtag('set',page);
 window.gtag('js',new Date());
 window.gtag('config',id,{...page,send_page_view:true,allow_google_signals:false,allow_ad_personalization_signals:false,ads_data_redaction:true});
 const script=document.createElement('script');script.async=true;script.src='https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(id);
 script.referrerPolicy='no-referrer';document.head.append(script);
}
const panel=q('[data-consent-panel]'),form=q('[data-contact-form]'),preview=q('[data-contact-preview]'),status=q('[data-contact-status]');
const submit=form?.querySelector('button[type=submit]'),submitLabel=submit?.querySelector('span'),notice=q('[data-contact-notice]');
let opened=false;
function refresh(){
 const enabled=validGa(settings.analyticsMeasurementId);
 const canTrack=enabled&&production&&navigator.globalPrivacyControl!==true;
 if(panel){
   panel.hidden=!opened&&!(canTrack&&eligible&&!['yes','no'].includes(choice));
   qa('[data-analytics-config]').forEach(el=>{el.textContent=tr(enabled?'analyticsReady':'analyticsOff')});
   qa('[data-consent-accept]').forEach(el=>{el.disabled=!canTrack;el.setAttribute('aria-pressed',String(choice==='yes'&&canTrack));});
   qa('[data-consent-decline]').forEach(el=>el.setAttribute('aria-pressed',String(choice==='no'||!canTrack)));
   const desc=q('[data-consent-description]');if(desc)desc.textContent=tr(canTrack?'analyticsNotice':'analyticsUnavailable');
 }
 const active=validForm(settings.contactFormId)&&production;
 if(form){
   notice.textContent=tr(active?'formConnected':'formPending');
   submitLabel.textContent=tr(active?'formSend':'preview');submit.disabled=formBusy;
   const disclosure=q('[data-contact-disclosure]');if(disclosure)disclosure.hidden=!active;
   if(status&&feedbackKey)status.textContent=tr(feedbackKey);
 }
 const ga=q('[data-admin-ga]'),contact=q('[data-admin-contact]');
 if(ga)ga.textContent=tr(enabled?'analyticsReady':'analyticsOff');
 if(contact)contact.textContent=tr(validForm(settings.contactFormId)?'contactReady':'contactWaiting');
}
function update(){
 settings=window.LN_SITE_SETTINGS||{};startAnalytics();refresh();
}
qa('[data-consent-open]').forEach(el=>el.addEventListener('click',()=>{opened=true;refresh();q('[data-consent-decline]')?.focus()}));
qa('[data-consent-accept]').forEach(el=>el.addEventListener('click',()=>{opened=false;consent('yes')}));
qa('[data-consent-decline]').forEach(el=>el.addEventListener('click',()=>{opened=false;consent('no')}));
qa('[data-consent-close]').forEach(el=>el.addEventListener('click',()=>{opened=false;refresh()}));
function show(k){feedbackKey=k;if(status){status.textContent=tr(k);status.hidden=false}}
if(form){
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(formBusy||!form.reportValidity())return;
  const data=new FormData(form),name=String(data.get('name')||'').trim(),email=String(data.get('email')||'').trim(),message=String(data.get('message')||'').trim();
  if(!name||!email||!message||name.length>100||email.length>254||message.length>2000){show('formInvalid');return;}
  const id=settings.contactFormId;
  if(!validForm(id)||!production){
   preview.querySelector('[data-message]').textContent=[name,email,'',message].join('\n');preview.hidden=false;show('previewNotice');return;
  }
  // Honeypot never pretends to have delivered a message.
  if(data.get('_gotcha')){show('formInvalid');return;}
  if(navigator.onLine===false){show('formOffline');return;}
  const payload=new FormData();payload.set('name',name);payload.set('email',email);payload.set('message',message);payload.set('_gotcha','');
  formBusy=true;refresh();show('formSending');
  const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),12000);
  try{
   const response=await fetch('https://formspree.io/f/'+id,{method:'POST',body:payload,headers:{Accept:'application/json'},credentials:'omit',referrerPolicy:'no-referrer',signal:abort.signal,redirect:'error'});
   const result=await response.json().catch(()=>null);
   if(!response.ok||!result||result.ok!==true){show(response.status===429?'formRate':'formError');return;}
   form.reset();preview.hidden=true;show('formSent');
  }catch{show('formError')}finally{clearTimeout(timer);formBusy=false;refresh();}
 });
 form.addEventListener('input',()=>{preview.hidden=true;preview.querySelector('[data-message]').textContent='';if(!formBusy&&status){status.hidden=true;feedbackKey=''}});
 q('[data-copy-contact]')?.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(preview.querySelector('[data-message]').textContent);show('formCopied')}catch{show('copyFail')}});
}
document.addEventListener('ln:language',refresh);
document.addEventListener('ln:cms-content',update);
update();
})();
