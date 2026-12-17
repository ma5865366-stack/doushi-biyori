// A local launcher index, not a second progress store. Actual modules still own
// their queues, attempts and scores. Only validated IDs become links; no saved
// URL, word, user-supplied text or draft is ever interpolated into the launcher.
(() => {
 'use strict';
 const KEY='biyori.resume.v2', DRAFT='biyori.resume.draft.v2.';
 const allowed=['n5-card','n5-group','n5-retry','n5-day','n4-card','n4-group','n4-retry','n4-spell',
  'adv','transfer','lower','upper','groups','legacy','verb-quiz','verb-card','sentence','listen','season','alt'];
 const safe=s=>typeof s==='string'&&/^[a-zA-Z0-9_-]{1,64}$/.test(s);
 const int=(n,count)=>Number.isInteger(n)&&n>=0&&n<count;
 const read=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}};
 const history=()=>{
  const h=read(KEY);return h?.v===2&&Array.isArray(h.entries)?h.entries.slice(0,30).filter(x=>
   x&&allowed.includes(x.kind)&&Number.isSafeInteger(x.at)&&x.at>0&&x.at<=Date.now()+60000):[];
 };
 const current=(kind,meta={})=>history().find(e=>e.kind===kind&&Object.keys(meta).every(k=>e[k]===meta[k]));
 function update(entries){try{localStorage.setItem(KEY,JSON.stringify({v:2,entries}))}catch{}}
 function mark(kind,meta={}){
  if(!allowed.includes(kind))return;
  const entry={kind,at:Date.now()};
  for(const key of ['id','lane','slot','phase','group','level','sub','index','mode','review','filter']){
   const v=meta[key];if(safe(v)||int(v,10000)||typeof v==='boolean')entry[key]=v;
  }
  // An advanced error drill can interrupt a group without replacing its
  // real position. Keep the last actual visit ordered across those slots.
  const same=e=>e.kind===kind&&(kind!=='adv'||e.lane===entry.lane&&e.slot===entry.slot);
  update([entry,...history().filter(e=>!same(e))]);
 }
 function clear(kind,meta={}){
  const saved=history();
  const rest=saved.filter(e=>e.kind!==kind||Object.keys(meta).some(k=>e[k]!==meta[k]));
  if(rest.length!==saved.length)update(rest);
 }
 const requested=kind=>new URLSearchParams(location.search).get('resume')===kind;
 // Same-tab reloads need the exact exercise before the first render. This
 // local view marker is not part of the transferable launcher history.
 const pinKey=kind=>'biyori.resume.tab.v1.'+kind,tabKinds=['n4-spell','adv'];
 function pin(kind,meta){
  if(!tabKinds.includes(kind))return;
  try{sessionStorage.setItem(pinKey(kind),JSON.stringify({path:location.pathname+location.search+location.hash,meta}));}catch{}
 }
 function unpin(kind){try{if(tabKinds.includes(kind))sessionStorage.removeItem(pinKey(kind))}catch{}}
 function pinned(kind){
  if(!tabKinds.includes(kind)||performance.getEntriesByType('navigation')[0]?.type!=='reload')return;
  try{
   const x=JSON.parse(sessionStorage.getItem(pinKey(kind)));
   if(x?.path===location.pathname+location.search+location.hash)return x.meta;
  }catch{}
 }
 // Never mix two exercises, two attempts of the same word, or two independent
 // tabs' drafts. Local typed text has no grading side effect and isn't exported.
 const bindings=new WeakMap();
 function draft(raw,token){
  const data=JSON.parse(raw);
  return data?.token===token&&typeof data.text==='string'&&data.text?data:null;
 }
 function hasDraft(kind,identity){
  if(!allowed.includes(kind))return false;
  try{return !!draft(localStorage.getItem(DRAFT+kind),JSON.stringify(identity))}catch{return false}
 }
 function isDraftAssisted(kind,identity,readValue){
  if(!allowed.includes(kind))return false;
  try{
   const k=DRAFT+kind,raw=readValue?readValue(k):localStorage.getItem(k);
   return draft(raw,JSON.stringify(identity))?.assisted===true;
  }catch{return false}
 }
 // A term view can reveal the answer after the input was unmounted.
 function markDraftAssisted(kind,identity){
  if(!allowed.includes(kind))return false;
  try{
   const k=DRAFT+kind,token=JSON.stringify(identity),raw=localStorage.getItem(k),data=draft(raw,token);
   if(!data)return false;
   if(data.assisted!==true){
    if(localStorage.getItem(k)!==raw)return false;
    localStorage.setItem(k,JSON.stringify({token,text:data.text,assisted:true}));
   }
   return true;
  }catch{return false}
 }
 function bind(field,kind,meta,identity,limit=240,hints){
  if(!field||!allowed.includes(kind))return;
  const k=DRAFT+kind,token=JSON.stringify(identity);
  let expected;
  try{
   expected=localStorage.getItem(k);
   const data=draft(expected,token);
   if(data){
    field.value=data.text.slice(0,limit);
    hints?.onRestore?.(typeof data.assisted==='boolean'?data.assisted:undefined);
   }
  }catch{return}
  function sameDraft(){
   const current=localStorage.getItem(k);
   if(current===expected)return true;
   if(!hints)return false;
   // A visible word card in another tab may attach a hint without editing
   // this draft. Reconcile that one change, never a different answer/token.
   const old=draft(expected,token),newer=draft(current,token);
   if(!old||!newer||old.text!==newer.text||newer.assisted!==true)return false;
   expected=current;hints.onRestore?.(true);return true;
  }
  const previous=bindings.get(field);
  if(previous)field.removeEventListener('input',previous);
  const write=bookmark=>{
   if(!field.isConnected||field.readOnly||field.disabled)return;
   try{
    if(!sameDraft())return;
    const text=field.value.slice(0,limit);
    // Updating a hint must neither create a blank draft nor erase a draft
    // owned by another word or attempt. Only actual edits move the bookmark.
    if(!bookmark&&(!text||!draft(expected,token)))return;
    const raw=text?JSON.stringify({token,text,...(hints?{assisted:hints.isAssisted?.()===true}:{})}):null;
    if(raw===expected){if(bookmark)mark(kind,meta);return}
    if(raw)localStorage.setItem(k,raw);else localStorage.removeItem(k);
    expected=raw;if(bookmark)mark(kind,meta);
   }catch{}
  };
  const input=()=>write(true);
  bindings.set(field,input);field.addEventListener('input',input);
  const drop=()=>{try{
   if(sameDraft()&&draft(expected,token)){localStorage.removeItem(k);expected=null}
  }catch{}};
  if(hints)drop.refresh=()=>write(false);
  return drop;
 }
 const names={study:'认读',meaning:'选词义',reverse:'选日语',spelling:'拼写',recall:'默写',dictation:'听写',context:'语境'};
 function group(level){
  const n5=level==='N5',x=n5?read('biyori.n5.groups.v1')?.active:read('biyori.union.1')?.n4Group;
  if(!x||!Object.hasOwn(names,x.phase)||!Array.isArray(x.ids)||!x.ids.length||x.ids.length>(n5?673:637)||
    !int(x.cursor,x.ids.length)||!Array.isArray(x.queue)||x.queue.length>x.ids.length||
    !x.ids.every(v=>n5?int(v,673):typeof v==='string'&&/^b\d{1,3}$/.test(v)&&+v.slice(1)<637)||
    (x.phase!=='study'&&(!x.queue.length||!x.ids.includes(x.queue[0]))))return;
  const n=int(x.pick,674)&&x.pick?'第 '+x.pick+' 组':'分组';
  const extra=x.phase==='study'?'第 '+(x.cursor+1)+' / '+x.ids.length+' 词':names[x.phase]+' · 剩 '+x.queue.length+' 词';
  return {line:level+' '+n+' · '+extra,href:n5?'n5.html?resume=n5-group':'bunpo.html#four-group'};
 }
 function destination(x,ctx){
  const {kind,id,level,slot,lane,phase,group:g,sub}=x, words=window.BiyoriLearningCatalog;
  switch(kind){
   case 'n5-group':return group('N5');
   case 'n4-group':return group('N4');
   case 'n5-card':{
    const p=read('n5.plan.v2')?.pos;
    if(!int(p?.id,673))return;
    return {line:'N5 词汇 · 第 '+(p.id+1)+' 词 · '+(p.mode===1?'拼写':'认读'),href:'n5.html'};
   }
   case 'n5-day':{
    const s=read('biyori.n5.daily.v1');
    if(!s?.order?.length||!int(id,673)||!s.cards?.[id])return;
    const today=window.BiyoriEvidence?.ymd?.();
    const review=x.review||(today&&s.cards[id].born!==today);
    const title=review?(window.BiyoriDay?.n5ReviewLabel?.(today)||'到期复习'):'今日练习';
    return {line:'N5 词汇 · '+title,href:'n5.html?resume=n5-day'};
   }
   case 'n5-retry':{
    const item=read('biyori.n5.notebook.v1');
    if(!int(id,673)||!Object.hasOwn(names,phase)||item?.[id]?.[phase]?.correctedAt!==null)return;
    return {line:'N5 错题 · '+names[phase],href:'n5.html?resume=n5-retry'};
   }
   case 'n4-retry':case 'n4-card':case 'n4-spell':{
    if(typeof id!=='string'||!/^[ab]\d{1,3}$/.test(id)||+id.slice(1)>=(id[0]==='b'?637:673))return;
    const n=id[0]==='b'?'N4':'N5';
    if(kind==='n4-retry'){
     const db=read('biyori.union.1');
     if(!Object.hasOwn(names,phase)||!Array.isArray(db?.log)||!db.log.some(l=>l?.err===id&&l.phase===phase&&!l.fixed))return;
     return {line:n+' 错题 · '+names[phase],href:'bunpo.html?resume=n4-retry#four-errors'};
    }
    if(kind==='n4-card')return {line:n+' 词卡 · 继续认读',href:'bunpo.html#'+(phase==='new'?'four-study/':'word/')+id};
    if(!['due','dictate','new','manual'].includes(phase))return;
    return {line:n+' 词汇 · '+(['due','dictate'].includes(phase)?'听写':'拼写'),href:phase==='new'?'bunpo.html#four-study/'+id+'/spell':'bunpo.html?resume=n4-spell#map'};
   }
   case 'transfer':case 'adv':{
    if(!['n3','n2','other','all'].includes(lane))return;
    const a=read('biyori.advanced.v1'),p=lane==='all'?a:a?.lanes?.[lane];
    const l={n3:'N3 词汇',n2:'N2 词汇',other:'补充词汇',all:'进阶词汇'}[lane];
    const href='advanced.html?'+(lane==='all'?'':'level='+lane+'&');
    if(kind==='transfer'&&int(id,3389))return {line:l+' · 换语境复习',href:href+'transfer='+id};
    if(slot==='browse'&&int(id,3389)&&['card','spell'].includes(phase))return {line:l+(phase==='spell'?' · 拼写':' · 词卡'),href:href+'resume=adv'};
    if(!['active','drill','review'].includes(slot)||!Array.isArray(p?.[slot]?.queue))return;
    const r=p[slot];
    if(!r.queue.length||!Object.hasOwn(names,r.phase)||!Array.isArray(r.ids)||!r.ids.includes(r.queue[0]))return;
    return {line:l+' · '+(r.kind==='errors'?'错题':'')+names[r.phase]+' · 剩 '+r.queue.length+' 词',href:href+'continue='+slot};
   }
   case 'legacy':{
    const r=read('biyori.union.1')?.resume;
    if(!safe(id)||r?.id!==id||!Object.hasOwn(words?.grammar||{},id))return;
    return {line:'单项练习 · 继续上次作答',href:'bunpo.html?resume=legacy#map'};
   }
   case 'lower':{
    if(!safe(id)||!Object.hasOwn(words?.grammar||{},id))return;
    const retry=typeof sub==='string'&&/^ctx-[0-5]-[a-z0-9]{1,8}$/.test(sub);
    const k=sub==='due'?'due.'+id:retry?'retry.'+id+'.'+sub.slice(4).replace('-','.'):id;
    const s=read('biyori.grammar.studio.v1.'+k);
    if(!Array.isArray(s?.queue)||!s.queue.length)return;
    const mode=retry||sub==='due'?'/'+sub:s.flow===true?'/line':'';
    return {line:words.grammar[id][0]+' 语法 · '+(retry?'错题复练':sub==='due'?'到期复习':'继续上次练习'),href:'bunpo.html#studio/'+id+mode};
   }
   case 'alt':{
    if(!['solo','random','review','mix'].includes(phase)||!safe(id)||!read('biyori.grammar.upper.alt.v1'))return;
    return {line:'进阶语法 · '+({solo:'单项练习',random:'随机练习',review:'错题复习',mix:'混合练习'})[phase],href:'grammar-n32.html?resume=alt'};
   }
   case 'upper':{
    if(typeof id!=='string'||!/^N[23]-\d\d-\d\d$/.test(id))return;
    const s=read('biyori.grammar.upper.v1.'+id);
    if(!s||s.id!==id||s.level!==id.slice(0,2)||![4,5].includes(s.limit)||!int(s.index,s.limit))return;
    return {line:s.level+' 语法 · '+(s.started?'已完成 '+s.index+' / '+s.limit:'先看讲解'),href:'grammar-n32.html#'+id+'/practice'};
   }
   case 'groups':{
    if(!['N5','N4','N3','N2'].includes(level)||!safe(g))return;
    const run=read('doushi.grammarGroup.v1')?.levels?.[level]?.runs?.[g];
    if(!['learn','fill','compose','exam','review'].includes(run?.stage))return;
    return {line:level+' 分组语法 · '+({learn:'讲解',fill:'填空',compose:'造句',exam:'题型练习',review:'错题回练'})[run.stage],
     href:'grammar-group.html?resume=groups#'+level.toLowerCase()};
   }
   case 'verb-quiz':{
    const b=ctx.quiz,item=b?.items?.[b.idx];if(!item||!int(item.mode,ctx.modes.length))return;
    return {line:(b.retry?'动词错题':ctx.modes[item.mode])+' · 第 '+(b.idx+1)+' / '+b.items.length+' 题',action:'quiz'};
   }
   case 'verb-card':{
    const s=ctx.session;if(!s?.list?.length)return;
    if(s.done)return {line:'认读结束 · 练习本组拼写',action:'spellHere'};
    return {line:'动词认读 · 第 '+(s.idx+1)+' / '+s.list.length+' 词',action:'deskStudy'};
   }
   case 'sentence':
    if(!int(id,140))return;
    return {line:(id>=100?'正月':'动词')+' · '+(phase==='write'?'整句听写':'分段精读'),href:(id>=100?'newyear.html':'index.html')+'?resume=sentence'};
   case 'listen':return {line:phase==='challenge'?'进阶拼写':phase==='write'?'听写练习':'原声跟读',href:'listen.html?resume=listen'};
   case 'season':return {line:'正月专题 · '+(phase==='quiz'?'继续练习':'继续认读'),href:'newyear.html?resume=season'};
  }
 }
 function target(ctx,last){
  const list=history();
  for(const entry of list){
   try{const result=destination(entry,ctx);if(result)return result}catch{}
  }
  // Upgrade existing group snapshots only when no more recent activity exists.
  if(!list.length&&['n5','n4'].includes(last))return group(last.toUpperCase());
 }
 if(requested('alt')||requested('legacy'))document.addEventListener('DOMContentLoaded',()=>queueMicrotask(()=>{
  if(requested('legacy')&&current('legacy'))window.resumeLegacy?.();
  if(requested('alt')&&current('alt'))window.resumeUpperAlt?.();
 }),{once:true});
 window.BiyoriResume=Object.freeze({key:KEY,mark,clear,current,requested,bind,hasDraft,isDraftAssisted,markDraftAssisted,target,pin,pinned,unpin});
})();
