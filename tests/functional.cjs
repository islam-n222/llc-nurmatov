const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..');
const c={window:{}};vm.createContext(c);vm.runInContext(fs.readFileSync(path.join(root,'assets/js/math.js'),'utf8'),c);
const calc=(id,v)=>Array.from(c.window.LN_MATH.compute(id,v),x=>x.value);
assert.deepEqual(calc('percent',{amount:'100',rate:'15'}),[15,115,85]);
assert.deepEqual(calc('percent',{amount:0,rate:100}),[0,0,0]);
assert.deepEqual(calc('convert',{amount:1,from:'unitKM',to:'unitM'}),[1000]);
assert.deepEqual(calc('convert',{amount:1,from:'unitHA',to:'unitSot'}),[100]);
assert.deepEqual(calc('convert',{amount:1,from:'unitM3',to:'unitL'}),[1000]);
assert.deepEqual(calc('convert',{amount:1,from:'unitKG',to:'unitG'}),[1000]);
assert.deepEqual(calc('budget',{income:1000,fixed:600,other:150}),[750,250]);
assert.deepEqual(calc('budget',{income:10,fixed:20,other:0}),[20,-10]);
assert.deepEqual(calc('sleep',{start:'23:00',end:'06:00'}),[420,7]);
assert.deepEqual(calc('sleep',{start:'08:30',end:'09:00'}),[30,.5]);
assert.deepEqual(calc('sleep',{start:'00:00',end:'00:00'}),[0,0]);
assert.deepEqual(calc('ohm',{voltage:5,current:.1}),[50,.5]);
assert.deepEqual(calc('area',{length:5,width:4,coverage:2,reserve:10}),[20,22,11]);
assert.equal(calc('area',{length:.1,width:.3,coverage:.01,reserve:0})[2],3);
assert.deepEqual(calc('yield',{plot:30,unit:'unitSot',harvest:3000}),[10000,10]);
assert.deepEqual(calc('yield',{plot:1,unit:'unitHA',harvest:1000}),[1000,1]);
assert.deepEqual(calc('planner',{available:120,task1:30,task2:20,task3:15}),[65,55]);
assert.deepEqual(calc('planner',{available:0,task1:10,task2:10,task3:15}),[35,-35]);
for(const [id,v] of [
 ['percent',{amount:'',rate:10}],['percent',{amount:-1,rate:10}],['percent',{amount:1,rate:'Infinity'}],['percent',{amount:1,rate:101}],
 ['convert',{amount:1,from:'unitKM',to:'unitKG'}],['convert',{amount:1,from:'__proto__',to:'unitM'}],
 ['budget',{income:1,fixed:-1,other:0}],['sleep',{start:'24:00',end:'06:00'}],['ohm',{voltage:5,current:0}],['ohm',{voltage:220,current:.1}],['area',{length:1,width:1,coverage:0,reserve:10}],['yield',{plot:0,unit:'unitHA',harvest:100}],['planner',{available:5000,task1:1,task2:2,task3:3}],['planner',{available:10,task1:.5,task2:2,task3:3}]
])assert.throws(()=>calc(id,v),{name:'RangeError'});
const download=fs.readFileSync(path.join(root,'downloads/files/LLC-Nurmatov-grades.html'));
const digest=crypto.createHash('sha256').update(download).digest('hex');
assert(fs.readFileSync(path.join(root,'downloads/grade-journal/index.html'),'utf8').includes('data-sha='+digest));
console.log('PASS: 18 calculation examples, 14 invalid cases, SHA-256.');
const langs=['ru','en','ky'].map(x=>JSON.parse(fs.readFileSync(path.join(root,'lang',x+'.json'),'utf8')));
for(const d of langs.slice(1))assert.deepEqual(Object.keys(d).sort(),Object.keys(langs[0]).sort());
for(const d of langs)for(const value of Object.values(d))assert(typeof value==='string'&&value.trim());
const sw=fs.readFileSync(path.join(root,'sw.js'),'utf8'),files=JSON.parse(sw.match(/const FILES=(.*);/)[1]);
for(const f of files)assert(fs.statSync(path.join(root,f)).isFile(),f);
assert(files.includes('offline.html'));assert(files.includes('tools/grades/index.html'));
const manifest=JSON.parse(fs.readFileSync(path.join(root,'manifest.webmanifest'),'utf8'));
assert.equal(manifest.scope,'./');for(const icon of manifest.icons)assert(files.includes(icon.src));
console.log('PASS: 3 matching dictionaries, '+files.length+' precache files, manifest paths.');
// Simulate worker setup and unavailable network using caches. This is not a real browser test.
(async()=>{
 const base='https://example.test/llc-nurmatov/',events={},stored=new Map(),cachesMap=new Map();
 const cache={async addAll(reqs){for(const req of reqs)stored.set(req.url,{url:req.url,source:'cache'})},async match(k){return stored.get(k)}};
 const ctx={URL,Request,Response,Set,fetch:async()=>{throw Error('offline')},caches:{async open(name){cachesMap.set(name,cache);return cache},async keys(){return Array.from(cachesMap.keys())},async delete(name){cachesMap.delete(name)}},self:{registration:{scope:base},addEventListener(type,fn){events[type]=fn},async skipWaiting(){},clients:{async claim(){}}}};
 vm.createContext(ctx);vm.runInContext(sw,ctx);
 let p;events.install({waitUntil(x){p=x}});await p;
 events.activate({waitUntil(x){p=x}});await p;
 async function get(u,mode='navigate'){let result;events.fetch({request:{url:base+u,method:'GET',mode},respondWith(x){result=x}});return result?await result:null}
 assert.equal((await get('tools/percent/')).url,base+'tools/percent/index.html');
 assert.equal((await get('tools/grades/index.html')).source,'cache');
 assert.equal((await get('not-cached/')).url,base+'offline.html');
 assert.equal((await get('assets/js/math.js','same-origin')).source,'cache');
 assert.equal(await get('unknown.js','same-origin'),null);
 for(const language of ['ru','en']){
  const pdf='downloads/files/willowbrook-guide-'+language+'.pdf';
  assert(!files.includes(pdf));
  assert.equal(await get(pdf),null);
  assert(fs.readFileSync(path.join(root,pdf)).subarray(0,5).equals(Buffer.from('%PDF-')));
 }
 console.log('PASS: precache install and simulated offline navigation, fallback and assets.');
})().catch(e=>{console.error(e);process.exitCode=1});
