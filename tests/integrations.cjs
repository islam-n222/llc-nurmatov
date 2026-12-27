const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const base=path.join(__dirname,'..'),src=fs.readFileSync(path.join(base,'assets/js/integrations.js'),'utf8');
const translations=Object.fromEntries(['ru','en','ky'].map(l=>[l,JSON.parse(fs.readFileSync(path.join(base,'lang',l+'.json'),'utf8'))]));
const element=()=>({hidden:false,disabled:false,textContent:'',dataset:{},handlers:{},attrs:{},addEventListener(k,h){this.handlers[k]=h},setAttribute(k,v){this.attrs[k]=v},focus(){},querySelector(){return null},async fire(k,arg={preventDefault(){}}){return this.handlers[k]?.(arg)}});
function runtime({id='',fid='',path='/llc-nurmatov/index.html',host='islam-n222.github.io',choice='',gpc=false,search='',hash='',online=true,formPage=false,response=200,result={ok:true}}={}){
 const selectors={},script=[],network=[],ls=new Map(),buttons={};
 if(choice)ls.set('ln-analytics-consent-v1',choice);
 for(const k of ['consent-panel','consent-accept','consent-decline','consent-open','consent-close','consent-description','admin-ga','admin-contact'])selectors['[data-'+k+']']=buttons[k]=element();
 let payload={name:'Test User',email:'test@example.invalid',message:'Test message',_gotcha:''};
 if(formPage){
  const form=selectors['[data-contact-form]']=element(),submit=element(),label=element(),preview=selectors['[data-contact-preview]']=element(),message=element();
  form.querySelector=()=>submit;submit.querySelector=()=>label;form.reportValidity=()=>true;form.reset=()=>{payload={};form.resetCalled=true};
  preview.querySelector=()=>message;preview.hidden=true;
  for(const k of ['contact-status','contact-notice','contact-disclosure','copy-contact'])selectors['[data-'+k+']']=element();
 }
 const doc=Object.assign(element(),{documentElement:{lang:'en'},body:{dataset:{page:'home'}},head:{append(s){script.push(s)}},createElement:()=>element(),querySelector:k=>selectors[k]||null,querySelectorAll:k=>selectors[k]?[selectors[k]]:[]});
 const win={LN_TRANSLATIONS:translations,LN_SITE_SETTINGS:{analyticsMeasurementId:id,contactFormId:fid}};
 class F{constructor(form){this.d=new Map(form?Object.entries(payload):[])}get(k){return this.d.get(k)}set(k,v){this.d.set(k,v)}}
 const location={protocol:'https:',hostname:host,pathname:path,origin:'https://'+host,search,hash,href:'https://'+host+path+search+hash};
 const ctx={window:win,document:doc,location,localStorage:{getItem:k=>ls.get(k)||null,setItem:(k,v)=>ls.set(k,v)},navigator:{globalPrivacyControl:gpc,onLine:online},FormData:F,AbortController,setTimeout,clearTimeout,Date,encodeURIComponent,fetch:async(u,options)=>{network.push({u,options});return {ok:response>=200&&response<300,status:response,json:async()=>result}}};
 vm.createContext(ctx);vm.runInContext(src,ctx);
 return {win,selectors,script,network,ls,buttons,doc,setPayload:p=>payload=p};
}
(async()=>{
 let r=runtime();assert.equal(r.script.length,0);assert.equal(r.buttons['consent-accept'].disabled,true);
 r=runtime({id:'G-TEST12345'});assert.equal(r.script.length,0);assert.equal(r.buttons['consent-panel'].hidden,false);
 await r.buttons['consent-decline'].fire('click');assert.equal(r.script.length,0);assert.equal(r.ls.get('ln-analytics-consent-v1'),'no');
 await r.buttons['consent-open'].fire('click');await r.buttons['consent-accept'].fire('click');assert.equal(r.script.length,1);assert.equal(r.ls.get('ln-analytics-consent-v1'),'yes');
 let events=r.win.dataLayer.map(x=>Array.from(x));assert.equal(events[0][0],'consent');assert.equal(events[0][2].analytics_storage,'denied');
 let configs=events.filter(x=>x[0]==='config');assert.equal(configs.length,1);assert.equal(configs[0][2].page_location,'https://islam-n222.github.io/llc-nurmatov/index.html');assert.equal(configs[0][2].page_referrer,'');assert.equal(configs[0][2].send_page_view,true);assert.equal(events.filter(x=>x[0]==='event'&&x[1]==='page_view').length,0);assert.equal(events.find(x=>x[0]==='set')[1].page_location,configs[0][2].page_location);
 await r.buttons['consent-decline'].fire('click');assert.equal(r.win['ga-disable-G-TEST12345'],true);assert.equal(r.script.length,1);
 for(const cfg of [{id:'javascript:alert(1)',choice:'yes'},{id:'G-TEST12345',choice:'yes',host:'example.test'},{id:'G-TEST12345',choice:'yes',gpc:true},{id:'G-TEST12345',choice:'yes',search:'?email=secret@example.invalid'},{id:'G-TEST12345',choice:'yes',hash:'#private'},{id:'G-TEST12345',choice:'yes',path:'/llc-nurmatov/contacts/index.html'},{id:'G-TEST12345',choice:'yes',path:'/llc-nurmatov/tools/budget/index.html'}])assert.equal(runtime(cfg).script.length,0);
 console.log('PASS: analytics disabled by default; explicit grant, rejection, revocation; production/path/ID/GPC gates; no query, form, or calculator values.');
 r=runtime({formPage:true,path:'/llc-nurmatov/contacts/index.html'});let form=r.selectors['[data-contact-form]'];
 await form.fire('submit');assert.equal(r.network.length,0);assert.equal(r.selectors['[data-contact-preview]'].hidden,false);
 r=runtime({formPage:true,path:'/llc-nurmatov/contacts/index.html',fid:'abcdef12',response:200});form=r.selectors['[data-contact-form]'];await form.fire('submit');assert.equal(r.network.length,1);assert.equal(r.network[0].u,'https://formspree.io/f/abcdef12');assert.equal(r.network[0].options.method,'POST');assert.equal(form.resetCalled,true);
 for(const cfg of [{response:429,result:{}},{response:400,result:{}},{response:200,result:{ok:false}},{online:false},{host:'example.test'},{fid:'https://evil.test'}]){
  r=runtime({formPage:true,path:'/llc-nurmatov/contacts/index.html',fid:'abcdef12',...cfg});form=r.selectors['[data-contact-form]'];await form.fire('submit');assert.notEqual(form.resetCalled,true);assert.notEqual(r.selectors['[data-contact-status]'].textContent,translations.en.formSent);
 }
 console.log('PASS: form draft, validated endpoint, confirmed receipt only, offline/error/rate limit and unconfigured/preview handling.');
})().catch(e=>{console.error(e);process.exitCode=1});
