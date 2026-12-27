/* Pure calculation functions, independent of the UI. */
(()=>{'use strict';
const units={
 unitM:['length',1],unitKM:['length',1000],unitCM:['length',.01],unitMM:['length',.001],
 unitKG:['mass',1],unitG:['mass',.001],unitT:['mass',1000],
 unitM2:['area',1],unitHA:['area',10000],unitSot:['area',100],
 unitL:['volume',1],unitML:['volume',.001],unitM3:['volume',1000]
};
function number(v,min=0,max=1e9,integer=false){
 if(typeof v!=='string'&&typeof v!=='number')throw RangeError('value');
 if(String(v).trim()==='')throw RangeError('value');
 const n=Number(v);if(!Number.isFinite(n)||n<min||n>max||(integer&&!Number.isInteger(n)))throw RangeError('value');return n;
}
function time(v){if(typeof v!=='string'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(v))throw RangeError('time');return Number(v.slice(0,2))*60+Number(v.slice(3));}
const r=(key,value,unit='')=>({key,value,unit});
const known=(map,k)=>typeof k==='string'&&Object.prototype.hasOwnProperty.call(map,k);
function compute(id,v){
 const n=(key,min,max,integer)=>number(v[key],min,max,integer);let results;
 switch(id){
 case 'percent':{const a=n('amount'),p=n('rate',0,100),part=a*p/100;results=[r('percentPart',part),r('markup',a+part),r('discounted',a-part)];break}
 case 'convert':{const a=n('amount');if(!known(units,v.from)||!known(units,v.to)||units[v.from][0]!==units[v.to][0])throw RangeError('unit');results=[r('converted',a*units[v.from][1]/units[v.to][1],v.to)];break}
 case 'budget':{const inc=n('income'),total=n('fixed')+n('other');results=[r('totalExpenses',total),r('balance',inc-total)];break}
 case 'sleep':{const start=time(v.start),end=time(v.end),minutes=(end-start+1440)%1440;results=[r('durationMin',minutes,'unitMin'),r('durationHours',minutes/60,'unitHour')];break}
 case 'ohm':{const u=n('voltage',.001,12),i=n('current',.000001,1);results=[r('resistance',u/i,'unitOhm'),r('power',u*i,'unitW')];break}
 case 'area':{const area=n('length',.001,1e5)*n('width',.001,1e5),cover=n('coverage',.001,1e5),extra=n('reserve',0,100),withReserve=area*(1+extra/100);const packs=Math.max(1,Math.ceil(Number((withReserve/cover).toPrecision(15))));results=[r('area',area,'unitM2'),r('areaReserve',withReserve,'unitM2'),r('packs',packs,'unitPiece')];break}
 case 'yield':{const plot=n('plot',.001,1e8),weight=n('harvest');if(!['unitM2','unitHA','unitSot'].includes(v.unit))throw RangeError('unit');const ha=plot*units[v.unit][1]/10000;const yieldKg=weight/ha;results=[r('yieldKg',yieldKg,'unitKgHa'),r('yieldT',yieldKg/1000,'unitTonHa')];break}
 case 'planner':{const avail=n('available',0,1440,true),sum=n('task1',0,1440,true)+n('task2',0,1440,true)+n('task3',0,1440,true);results=[r('plannedMin',sum,'unitMin'),r('freeMin',avail-sum,'unitMin')];break}
 default:throw RangeError('tool');
 }
 if(results.some(x=>!Number.isFinite(x.value)))throw RangeError('result');return results;
}
window.LN_MATH={compute,units};
})();
