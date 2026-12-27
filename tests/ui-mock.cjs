const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
function element(text='',dataset={}){
 return {textContent:text,dataset,hidden:false,disabled:false,attrs:{},handlers:{},children:[],value:'',addEventListener(k,f){(this.handlers[k]??=[]).push(f)},fire(k,event={}){for(const f of this.handlers[k]||[])f(event)},setAttribute(k,v){this.attrs[k]=v},replaceChildren(){this.children=[]},append(...c){this.children.push(...c)},appendChild(c){this.children=this.children.filter(x=>x!==c);this.children.push(c)},scrollIntoView(){this.scrolled=true},classList:{toggle(){}}}
}
const translations=Object.fromEntries(['ru','en','ky'].map(l=>[l,JSON.parse(fs.readFileSync(path.join(root,'lang',l+'.json'),'utf8'))]));
const favorite=element('',{favorite:'percent'}),span=element();favorite.querySelector=()=>span;
const card=element('Калькулятор процентов',{toolCard:'percent',kind:'calculators'});
const card2=element('Конвертер',{toolCard:'convert',kind:'converters'});
const search=element(),filter=element(),favOnly=element(),empty=element(),catalog=element();filter.value='all';catalog.querySelector=k=>({'[data-search]':search,'[data-filter]':filter,'[data-no-results]':empty,'[data-favorites-only]':favOnly}[k]);catalog.querySelectorAll=()=>[card,card2];
const workspace=element('',{tool:'percent'}),form=element(),result=element(),invalid=element(),message=element(),save=element(),copy=element(),print=element(),history=element(),historyEmpty=element(),clear=element(),reset=element();
const input=(name,value)=>Object.assign(element(),{name,value,checkValidity(){return this.value!==''&&Number.isFinite(Number(this.value))}});
const inputs=[input('amount','100'),input('rate','15')];form.querySelectorAll=()=>inputs;form.reset=()=>{inputs[0].value='100';inputs[1].value='15'};
workspace.querySelector=k=>({'[data-calc-form]':form,'[data-result]':result,'[data-invalid]':invalid,'[data-tool-message]':message,'[data-save]':save,'[data-copy-result]':copy,'[data-print]':print,'[data-history]':history,'[data-history-empty]':historyEmpty,'[data-clear-history]':clear,'[data-reset]':reset}[k]);
const document=Object.assign(element(),{documentElement:{lang:'ru'},createElement:()=>element(),querySelector(k){return {'[data-tool]':workspace}[k]||null},querySelectorAll(k){return {'[data-catalog]':[catalog],'[data-favorite]':[favorite],'[data-tool-card]':[card,card2]}[k]||[]},dispatchEvent(e){this.fire(e.type,e)}});
const store=new Map(),ctx={window:{LN_TRANSLATIONS:translations,confirm:()=>true,print(){}},document,localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)},CustomEvent:class{constructor(t){this.type=t}},Intl,navigator:{clipboard:{async writeText(){}}}};
vm.createContext(ctx);for(const f of ['content.js','math.js','tools.js'])vm.runInContext(fs.readFileSync(path.join(root,'assets/js',f),'utf8'),ctx);
assert.equal(result.children[0].children[1].textContent,'15');
assert.equal(save.disabled,false);assert.equal(history.children.length,0);
inputs[1].value='20';form.fire('input');assert.equal(result.children[0].children[1].textContent,'20');
save.fire('click');assert.equal(history.children.length,1);assert.equal(JSON.parse(store.get('ln-tool-history-v1-percent'))[0].values.rate,'20');
inputs[1].value='30';form.fire('input');assert.equal(result.children[0].children[1].textContent,'30');
history.children[0].children[1].fire('click');assert.equal(inputs[1].value,'20');
inputs[1].value='101';form.fire('input');assert.equal(save.disabled,true);assert.equal(invalid.hidden,false);
reset.fire('click');assert.equal(inputs[1].value,'15');assert.equal(save.disabled,false);
favorite.fire('click');assert.equal(favorite.attrs['aria-pressed'],'true');assert.equal(JSON.parse(store.get('ln-tool-favorites-v1'))[0],'percent');
favOnly.checked=true;favOnly.fire('change');assert.equal(card.hidden,false);assert.equal(card2.hidden,true);
search.value='несуществующий';search.fire('input');assert.equal(empty.hidden,false);
search.value='';search.fire('input');favorite.fire('click');assert.equal(empty.hidden,false);
document.documentElement.lang='en';document.dispatchEvent(new ctx.CustomEvent('ln:language'));assert.equal(result.children[0].children[0].textContent,'Percentage amount');assert.equal(span.textContent,'Add to favorites');
clear.fire('click');assert.equal(history.children.length,0);assert.equal(clear.disabled,true);
console.log('PASS: auto calculation, invalid input, reset, save/restore/clear history, favorite filtering, empty search, translated result (DOM mock).');
