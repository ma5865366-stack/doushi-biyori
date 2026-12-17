// A local launcher index, not a second progress store. Actual modules still own
// their queues, attempts and scores. Only validated IDs become links; no saved
// URL, word, user-supplied text or draft is ever interpolated into the launcher.
(() => {
 'use strict';
 const KEY='biyori.resume.v2', DRAFT='biyori.resume.draft.v2.', RECENT='biyori.resume.draft.v3.';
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
 function n5Cursor(x){
  if(!x||!int(x.id,673)||x.mode!==1||!int(x.g,18)||!int(x.filter,4)||
     !Array.isArray(x.round)||x.round.length>673||new Set(x.round).size!==x.round.length||
     x.round.includes(x.id))return;
  const member=i=>int(i,673)&&(!x.g||Math.floor(i/40)+1===x.g);
  if(!member(x.id)||!x.round.every(member))return;
  return {id:x.id,mode:1,g:x.g,filter:x.filter,round:x.round};
 }
 function mark(kind,meta={}){
  if(!allowed.includes(kind))return;
  const entry={kind,at:Date.now()};
  for(const key of ['id','lane','slot','phase','group','level','sub','index','mode','review','filter']){
   const v=meta[key];if(safe(v)||int(v,10000)||typeof v==='boolean')entry[key]=v;
  }
  if(kind==='n5-card'){const cursor=n5Cursor(meta.cursor);if(cursor&&cursor.id===entry.id)entry.cursor=cursor}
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
 const pinKey=kind=>'biyori.resume.tab.v1.'+kind,tabKinds=['n4-spell','adv','n5-card'];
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
 // Same-tab drafts are private to that tab, including two tabs on the
 // same exercise. A separate recent mirror permits a fresh page to resume.
 // Neither store is part of scoring, the launcher URL or a study backup.
 const bindings=new WeakMap(), draftTTL=30*86400000, maxToken=4096, maxText=512;
 const AID='biyori.resume.draft-aid.v3.';
 const shelf=scope=>scope==='tab'?sessionStorage:localStorage;
 const tokenFor=identity=>{
  try{const t=JSON.stringify(identity);return typeof t==='string'&&t.length<=maxToken?t:null}
  catch{return null}
 };
 const draftKey=(kind,token)=>RECENT+kind+':'+token;
 const writerId=()=>crypto.getRandomValues(new Uint32Array(3)).join('-');
 const rootKey=k=>k.replace(/!\d+-\d+-\d+$/u,'');
 const keyToken=k=>k.slice(k.indexOf(':',RECENT.length)+1);
 function decode(raw,token,modern){
  try{
   if(typeof raw!=='string'||raw.length>8*maxToken)return null;
   const x=JSON.parse(raw);
   if(x?.token!==token||typeof x.text!=='string'||x.text.length>maxText||
      x.assisted!==undefined&&typeof x.assisted!=='boolean')return null;
   if(!modern)return x.text?x:null;
   const now=Date.now();
   return typeof x.rev==='string'&&/^[a-z0-9-]{1,64}$/.test(x.rev)&&Number.isSafeInteger(x.at)&&
     x.at>=now-draftTTL&&x.at<=now+60000?x:null;
  }catch{return null}
 }
 function at(scope,k,token,read){
  try{
   const raw=scope==='shared'&&read?read(k):shelf(scope).getItem(k);
   return {raw,data:decode(raw,token,k.startsWith(RECENT))};
  }catch{return {raw:null,data:null}}
 }
 function readAid(k,read){
  try{return read?read(AID+k):localStorage.getItem(AID+k)}catch{return null}
 }
 // Give each mounted writer a separate replica. Thus neither another tab's
 // edit nor a clear/submit can overwrite the text in a different writer's key.
 function recent(k,token,read){
  const rows=[];
  try{
   for(const key of Object.keys(localStorage))if(key.startsWith(k+'!')&&rootKey(key)===k){
    const {raw,data}=at('shared',key,token,read);
    if(data?.text&&key===k+'!'+data.writer)rows.push({key,raw,data:readAid(key,read)===data.rev?{...data,assisted:true}:data});
   }
  }catch{}
  return rows.sort((a,b)=>b.data.at-a.data.at||b.data.rev.localeCompare(a.data.rev));
 }
 function erase(scope,k,expected){
  try{
   const store=shelf(scope);
   if(expected!==null&&store.getItem(k)===expected){store.removeItem(k);if(scope==='shared'&&k.startsWith(RECENT))store.removeItem(AID+k)}
  }catch{}
 }
 function trim(scope,k){
  try{
   const store=shelf(scope),limit=scope==='tab'?16:48,others=[];
   for(const key of Object.keys(store)){
    if(key===k)continue;
    if(scope==='shared'&&key.startsWith(AID)){
     if(store.getItem(key.slice(AID.length))===null)store.removeItem(key);
     continue;
    }
    if(!key.startsWith(RECENT))continue;
    const raw=store.getItem(key),data=decode(raw,keyToken(rootKey(key)),true);
    if(!data){erase(scope,key,raw);continue}
    others.push([key,raw,data.at]);
   }
   others.sort((a,b)=>b[2]-a[2]);
   for(const [key,raw] of others.slice(limit-1))erase(scope,key,raw);
  }catch{}
 }
 function put(scope,k,data){
  try{
   const store=shelf(scope),raw=JSON.stringify(data),first=store.getItem(k)===null;
   store.setItem(k,raw);
   if(store.getItem(k)!==raw)return false;
   if(first)trim(scope,k);
   return true;
  }catch{return false}
 }
 const snapshot=(token,text,assisted,writer=null)=>({token,text,at:Date.now(),rev:writerId(),
   writer,...(assisted!==undefined?{assisted}:{})});
 function hasDraft(kind,identity){
  const token=tokenFor(identity);if(!token||!allowed.includes(kind))return false;
  const k=draftKey(kind,token);
  return !!(at('tab',k,token).data||recent(k,token)[0]?.data||at('shared',DRAFT+kind,token).data)?.text;
 }
 function isDraftAssisted(kind,identity,readValue){
  const token=tokenFor(identity);if(!token||!allowed.includes(kind))return false;
  const k=draftKey(kind,token);
  return [at('tab',k,token).data,...recent(k,token,readValue).map(x=>x.data),at('shared',DRAFT+kind,token,readValue).data]
   .some(x=>x?.text&&x.assisted===true);
 }
 function assist(scope,k,data){
  if(!data?.text.trim())return false;
  const saved=at(scope,k,data.token);
  if(!saved.data?.text||saved.data.rev!==data.rev||saved.data.text!==data.text)return false;
  if(saved.data.assisted===true)return true;
  if(scope==='shared'&&k.startsWith(RECENT)){
   // A help flag has no text. Do not write an old copy of a foreign
   // draft back while that page may be changing or retiring it.
   try{localStorage.setItem(AID+k,data.rev);return true}catch{return false}
  }
  return put(scope,k,{...saved.data,assisted:true});
 }
 function markDraftAssisted(kind,identity){
  const token=tokenFor(identity);if(!token||!allowed.includes(kind))return false;
  const k=draftKey(kind,token),v2=DRAFT+kind;
  const mine=assist('tab',k,at('tab',k,token).data);
  const shared=recent(k,token).map(x=>assist('shared',x.key,x.data)).some(Boolean);
  const legacy=assist('shared',v2,at('shared',v2,token).data);
  return mine||shared||legacy;
 }
 window.addEventListener('storage',e=>{
  if(!e.key?.startsWith(AID+RECENT)||!/^\d+-\d+-\d+$/u.test(e.newValue||''))return;
  const k=rootKey(e.key.slice(AID.length)),token=keyToken(k);
  assist('tab',k,at('tab',k,token).data);
 });
 function bind(field,kind,meta,identity,limit=240,hints){
  const token=tokenFor(identity);if(!field||!token||!allowed.includes(kind))return;
  limit=Math.max(1,Math.min(maxText,limit));
  const k=draftKey(kind,token),v2=DRAFT+kind,home=k+'!'+writerId();
  const own=at('tab',k,token),shared=recent(k,token)[0]?.data;
  const old=at('shared',v2,tokenFor(hints?.legacyIdentity)||token);
  const legacy=old.data?old:at('shared',v2,token);
  const globalResume=requested(kind)&&performance.getEntriesByType('navigation')[0]?.type!=='reload';
  let current=(globalResume?shared||own.data:own.data||shared)||legacy.data;
  if(current===shared&&shared?.rev===own.data?.rev)current=own.data;
  let owned=null;
  if(current){
   if(current===own.data){
    if(typeof current.writer==='string'&&/^\d+-\d+-\d+$/u.test(current.writer)){
     const key=k+'!'+current.writer,saved=at('shared',key,token);
     // The last mirror may be older than this tab's copy after quota
     // failure. It is still *our* replica, not a different tab's edit.
     if(saved.data?.writer===current.writer&&saved.data.at<=current.at)owned={key,...saved};
    }
   }else if(current===shared)current={...shared,writer:null};
   else{
    current=snapshot(token,current.text.slice(0,limit),current.assisted,home.slice(home.lastIndexOf('!')+1));
    if(put('shared',home,current)){owned={key:home,...at('shared',home,token)};erase('shared',v2,legacy.raw)}
   }
   if(own.data!==current)put('tab',k,current);
   field.value=current.text.slice(0,limit);
   if(current.text)hints?.onRestore?.(isDraftAssisted(kind,identity)?true:current.assisted);
  }
  const previous=bindings.get(field);
  if(previous)field.removeEventListener('input',previous);
  const input=()=>{
   if(!field.isConnected||field.disabled||field.readOnly)return;
   const text=field.value.slice(0,limit),assisted=hints?hints.isAssisted?.()===true:undefined;
   const next=snapshot(token,text,assisted,home.slice(home.lastIndexOf('!')+1));
   put('tab',k,next);
   if(text){
    if(put('shared',home,next)){
     if(owned&&owned.key!==home)erase('shared',owned.key,owned.raw);
     owned={key:home,...at('shared',home,token)};
     erase('shared',v2,legacy.raw);
    }
   }else{
    if(owned)erase('shared',owned.key,owned.raw);
    erase('shared',v2,legacy.raw);owned=null;
   }
   current=next;mark(kind,meta);
  };
  bindings.set(field,input);field.addEventListener('input',input);
  const drop=()=>{
   const mine=at('tab',k,token);
   if(current?.rev&&mine.data?.rev===current.rev)put('tab',k,snapshot(token,'',undefined));
   if(owned)erase('shared',owned.key,owned.raw);
   erase('shared',v2,legacy.raw);
   current=null;owned=null;
  };
  if(hints)drop.refresh=()=>{
   if(!field.isConnected||field.disabled||field.readOnly||!current?.text||!hints.isAssisted?.())return;
   assist('tab',k,at('tab',k,token).data);
   if(owned)assist('shared',owned.key,owned.data);
  };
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
    const cursor=n5Cursor(x.cursor);
    const p=cursor?.id===x.id?cursor:read('n5.plan.v2')?.pos;
    if(!int(p?.id,673))return;
    return {line:'N5 词汇 · 第 '+(p.id+1)+' 词 · '+(p.mode===1?'拼写':'认读'),href:p.mode===1?'n5.html?resume=n5-card':'n5.html'};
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
    const item=read('biyori.n5.notebook.v1'),a=window.BiyoriEvidence?.n5Task(id,sub??phase);
    if(!a||a.phase!==phase||item?.[id]?.[a.task]?.correctedAt!==null)return;
    return {line:'N5 '+(a.lane==='legacy'?'相近复练':'错题')+' · '+names[a.phase],href:'n5.html?resume=n5-retry'};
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
    if(kind==='transfer'&&int(id,3389)){
     const target=typeof phase==='string'&&/^(word|context)-(\d{1,4})-([a-z0-9]{1,8})$/.exec(phase);
     if(target&&Number(target[2])===id&&(target[1]==='word'||x.review===true)){
      const source=target[1]==='word'?'advanced':'transfer',exerciseId=id+'.'+target[3];
      const mode=({meaning:'选义',reverse:'选词',spelling:'拼写',recall:'默写',dictation:'听写',context:'语境'})[sub];
      const ev=window.BiyoriEvidence;
      const item=ev?.get('word',ev.levelFor(id),id)?.unresolved.find(e=>
       e.source===source&&e.exerciseId===exerciseId&&(source!=='advanced'||e.mode===mode));
      if(!item)return;
      return {line:l+' · 继续原题订正',href:href+'transfer='+id+'&retry='+exerciseId+
       '&retrySource='+source+'&retryMode='+encodeURIComponent(item.mode)};
     }
     return {line:l+' · 换语境复习',href:href+'transfer='+id};
    }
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
 window.BiyoriResume=Object.freeze({key:KEY,n5Cursor,mark,clear,current,requested,bind,hasDraft,isDraftAssisted,markDraftAssisted,target,pin,pinned,unpin});
})();
