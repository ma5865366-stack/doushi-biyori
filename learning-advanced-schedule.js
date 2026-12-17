// Read-only projection shared by the home, report and advanced word player.
// The vocabulary deck and evidence journal retain their original calendars.
(() => {
 'use strict';
 const catalog=window.BiyoriLearningCatalog,ev=window.BiyoriEvidence;
 if(!catalog||!ev)return;
 const levels={n3:'N3',n2:'N2',other:'补充'};
 const laneFor=l=>l==='N3'?'n3':l==='N2'?'n2':l==='补充'?'other':'';
 const ready=id=>Number.isInteger(id)&&id>=0&&!!catalog.words[id];
 const inLane=(id,lane)=>ready(id)&&(lane==='all'||levels[lane]===ev.levelFor(id));
 const date=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&
   new Date(s).toISOString().slice(0,10)===s;
 function read(){
  try{return JSON.parse(localStorage.getItem('biyori.advanced.v1')||'null')}catch{return null;}
 }
 function group(lane='all',today=ev.ymd(),plan=read()){
  if(plan?.ver!==1||!plan.cards||Array.isArray(plan.cards)||typeof plan.cards!=='object')return [];
  return Object.entries(plan.cards).flatMap(([raw,card])=>{
   const id=Number(raw);
   if(String(id)!==raw||!inLane(id,lane)||!date(card?.last)||!date(card.due)||card.last>today||
      card.due>today||!Number.isInteger(card.streak)||card.streak<0||card.streak>5)return [];
   return [{id,kind:'word',source:'advanced-group',level:ev.levelFor(id),dueAt:card.due,lastAt:0,due:true}];
  }).sort((a,b)=>a.dueAt.localeCompare(b.dueAt)||a.id-b.id);
 }
 function contextRows(lane,today,items){
  return items.filter(x=>x.kind==='word'&&inLane(x.id,lane)&&laneFor(x.level)&&x.level===ev.levelFor(x.id)&&
    date(x.dueAt)&&x.day<=today);
 }
 function context(lane='all',today=ev.ymd(),items=ev.list('word',levels[lane])){
  return contextRows(lane,today,items).filter(x=>x.due&&x.dueAt<=today)
   .map(x=>({...x,source:'advanced-context'}));
 }
 function nextContext(lane='all',today=ev.ymd(),items=ev.list('word',levels[lane])){
  return contextRows(lane,today,items).reduce((next,x)=>
   x.dueAt>today&&(!next||x.dueAt<next)?x.dueAt:next,'');
 }
 function url(row){
  const lane=row?.kind==='word'&&laneFor(row.level);
  if(!lane||!inLane(row.id,lane))return '';
  if(row.source==='advanced-group')return 'advanced.html?level='+lane+'&review=group';
  if(row.source==='advanced-context')return 'advanced.html?level='+lane+'&transfer='+row.id;
  return '';
 }
 window.BiyoriAdvancedSchedule=Object.freeze({group,context,nextContext,url});
})();
