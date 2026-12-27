const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const read=f=>JSON.parse(fs.readFileSync(path.join(root,f),'utf8'));
const langs=['ru','en','ky'];
const context={window:{},URL};vm.createContext(context);vm.runInContext(fs.readFileSync(path.join(root,'assets/js/cms-model.js'),'utf8'),context);
const model=context.window.LN_CMS_MODEL;
for(const kind of ['articles','news','projects','downloads']){
 const original=read('content/'+kind+'.json');const rows=model.rows(kind,original);
 assert.equal(rows.length,original.length);
 for(const row of rows)assert(row.path.startsWith(kind==='articles'?'better-you/':kind+'/'));
}
const item={id:'new-article',category:'lifehacks',status:'published',date:'2026-12-27',title:{ru:'Новая статья',en:'New Article',ky:'Жаңы макала'},summary:{ru:'Описание',en:'Description',ky:'Сүрөттөмө'},body:{ru:'**Жирный** текст [безопасная ссылка](https://example.com) [вредная](javascript:alert(1)) <img onerror=alert(1)>',en:'Body',ky:'Текст'},cover:'/llc-nurmatov/assets/media/pic.png'};
const rows=model.rows('articles',[item,{...item,id:'draft-item',status:'draft'},{...item,id:'../oops'},{...item,id:'other',category:'invalid'},{...item,id:'new-article',title:{ru:'Duplicate'}}]);
assert.equal(rows.length,1);assert.equal(rows[0].path,'better-you/read/index.html?id=new-article');assert.equal(rows[0].cover,'assets/media/pic.png');assert.equal(rows[0].bookmark,'articles:new-article');
assert.equal(model.rows('articles',[{...item,cover:'/llc-nurmatov/assets/media/../private.png'}])[0].cover,'');
assert.equal(model.rows('articles',[{...item,date:'2026-02-30'}])[0].date,'');
assert.equal(model.safeLink('javascript:alert(1)'),'');
assert.equal(model.safeLink('https://example.org/path'),'https://example.org/path');
const dl={...item,id:'new-release',category:'apps',stage:'available',releaseUrl:'https://github.com/islam-n222/example/releases/tag/v1'};
assert.equal(model.rows('downloads',[dl])[0].releaseUrl,dl.releaseUrl);
assert.equal(model.rows('downloads',[{...dl,releaseUrl:'https://fake.example/islam-n222/example/releases/tag/v1'}])[0].releaseUrl,'');
console.log('PASS: source collections, new item URLs, stable bookmarks, draft/deletion visibility, duplicate and invalid IDs, dates, media and release URL restrictions.');
// Small DOM simulation: load edited CMS data, render catalogue and detail, avoid executable markup.
class E{
 constructor(tag='div'){this.tagName=tag;this.children=[];this.dataset={};this.hidden=false;this._text='';this.parent=null;this.className=''}
 set textContent(t){this._text=String(t);this.children=[]}get textContent(){return this._text+this.children.map(x=>x.textContent??String(x)).join('')}
 append(...children){for(const c of children){if(typeof c==='object')c.parent=this;this.children.push(c)}}
 replaceChildren(...children){this._text='';this.children=[];this.append(...children)}
 closest(sel){return this.parent?.closest(sel)||null}
 querySelector(q){return this.map?.[q]||null}
}
const list=new E();list.dataset.cmsList='articles';const box=new E();box.dataset.cmsDetail='articles';box.dataset.cmsId='new-article';const draft=new E();draft.dataset.cmsDetail='articles';draft.dataset.cmsId='draft-item';
function prepare(b){b.map={};for(const q of ['[data-cms-entry]','[data-cms-status]','[data-cms-title]','[data-cms-summary]','[data-cms-date]','[data-cms-sample]','[data-cms-cover]','[data-reader]','[data-bookmark]','[data-cms-actions]'])b.map[q]=new E();}prepare(box);prepare(draft);
const d={currentScript:{src:'https://example.test/llc-nurmatov/assets/js/cms-data.js'},documentElement:{lang:'ru'},body:{dataset:{}},querySelectorAll(q){return q==='[data-cms-list]'?[list]:q==='[data-cms-detail]'?[box,draft]:[]},createElement:t=>new E(t),createTextNode:t=>({textContent:String(t)}),dispatchEvent(e){if(e.type==='ln:cms-content')done()}};
const allD=Object.fromEntries(langs.map(l=>[l,read('lang/'+l+'.json')]));
let finish;const donePromise=new Promise(r=>finish=r);function done(){finish()}
const win=context.window;win.LN_TRANSLATIONS=allD;win.LN_REFRESH_SITE=settings=>{assert.equal(settings.language,'auto')};
const env={window:win,document:d,location:{href:'https://example.test/llc-nurmatov/better-you/read/index.html?id=new-article'},URL,Intl,Date,CustomEvent:class{constructor(t){this.type=t}},fetch:async u=>{const file=new URL(u).pathname.replace('/llc-nurmatov/','');let val=read(file);if(file==='content/articles.json')val=[...val,item,{...item,id:'draft-item',status:'draft'}];return {ok:true,json:async()=>val}}};
vm.createContext(env);vm.runInContext(fs.readFileSync(path.join(root,'assets/js/cms-data.js'),'utf8'),env);
(async()=>{
 await Promise.race([donePromise,new Promise((_,rej)=>setTimeout(()=>rej(Error('CMS render timeout')),3000))]);
 assert.equal(list.children.length,5);assert(list.children.some(x=>x.href.endsWith('?id=new-article')));assert(!list.children.some(x=>x.href?.includes('draft-item')));
 assert.equal(box.map['[data-cms-entry]'].hidden,false);assert.equal(draft.map['[data-cms-entry]'].hidden,true);
 assert.equal(box.map['[data-cms-title]'].textContent,'Новая статья');
 assert.equal(box.map['[data-bookmark]'].dataset.bookmark,'articles:new-article');
 const body=box.map['[data-reader]'];assert.equal(body.children.length,3);assert.equal(body.children[1].hidden,true);
 assert(body.textContent.includes('<img onerror=alert(1)>')); // literal text, not a node
 const descend=e=>[e,...((e.children||[]).flatMap(descend))];const nodes=descend(body);
 assert(!nodes.some(n=>n.tagName==='img'));assert(!nodes.some(n=>n.href?.startsWith('javascript:')));
 assert(nodes.some(n=>n.href==='https://example.com/'));
 assert(win.LN_BOOKMARKS['articles:new-article']);assert(!win.LN_BOOKMARKS['articles:draft-item']);
 console.log('PASS: simulated edited CMS file renders a new article, hides draft, retains 3 languages, bookmark and safe Markdown.');
})().catch(e=>{console.error(e);process.exitCode=1});
