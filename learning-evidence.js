// 動詞日和 · local learning evidence. One writer per random journal segment.
// Never save answers, prompts, voice data, URLs, names, or arbitrary event fields.
(() => {
  'use strict';
  const catalog = window.BiyoriLearningCatalog;
  const prefix = 'biyori.evidence.v1.', contextPrefix = 'biyori.grammar.context.v1.';
  const app = 'biyori.learning-evidence', version = 1;
  const sources = ['studio','grammar-group','advanced','transfer','verbs','legacy','n5'];
  const modes = ['认读','选义','选词','拼写','默写','听写','语境','搭配','应用','识别','填空','排序','造句','纠错','接续','辨析','中译日','日译中','对话','短文','翻译','练习','变形','分类','阅读'];
  const results = ['read','correct','incorrect','skip','reveal','self'];
  const errors = ['','助词','语序','变形','接续','辨义','造句','拼写','时态','自他动词','听辨','选词','搭配','语境'];
  const intervals = [1,3,7,14,30];
  const segmentLimit = 96;
  const productiveModes = new Set(['造句','拼写','默写','听写','排序','搭配','应用','中译日','纠错','变形']);
  const grammarProficiencyModes = new Set(['造句','排序','拼写']);
  const stages = ['未学习','初步理解','基本掌握','熟练掌握','稳定掌握','需要强化'];
  const own = (a,k)=>a!=null&&Object.hasOwn(a,k);
  const object = a=>!!a&&typeof a==='object'&&!Array.isArray(a);
  const index = (n,a)=>Number.isInteger(n)&&n>=0&&n<a.length;
  const exact = (o,keys)=>object(o)&&Object.keys(o).length===keys.length&&keys.every(k=>own(o,k));
  const keyFor = (kind,level,id)=>kind+'/'+level+'/'+id;
  const validDate = d=>/^\d{4}-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
  const ymd = (d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  const plus = (d,n)=>new Date(Date.parse(d)+n*86400000).toISOString().slice(0,10);
  const compare = (a,b)=>a.at-b.at||a.seq-b.seq;
  const levelFor = id=>catalog?.tags?.[id]==='3'?'N3':catalog?.tags?.[id]==='2'?'N2':'补充';
  const contextOK = (id,e)=>typeof e==='string'&&e.startsWith(id+'.')&&/^[A-Za-z0-9_-]+\.[a-z0-9]{1,8}$/.test(e);
  const error = message=>{throw new Error(message)};
  const check = v=>{if(!v)error('文件格式或题号不匹配。没有写入记录。')};
  const runName = k=>/^\d{4}-\d\d-\d\d\.[0-9a-f]{24}$/.test(k)&&validDate(k.slice(0,10));
  const validGrammar = id=>typeof id==='string'&&own(catalog?.grammar,id);
  const validWord = id=>Number.isInteger(id)&&id>=0&&id<catalog?.words.length&&!!catalog.words[id];
  let cached=null, writer=null, lexicon=null, lastWarning='', revision=0;
  function warn(message){
    lastWarning=message;
    if(!document.body)return;
    let host=document.getElementById('evidenceWarning');
    if(!host){
      host=document.createElement('p');host.id='evidenceWarning';host.setAttribute('role','alert');
      host.style.cssText='max-width:65rem;margin:1rem auto;padding:.8rem 1rem;background:#fff1e4;color:#733819;font:500 1rem/1.6 system-ui,sans-serif;overflow-wrap:anywhere';
      (document.querySelector('main')||document.body).prepend(host);
    }
    host.textContent=message;
  }

  // Only fixed enum codes and IDs from the checked-in catalog can enter the journal.
  // Each row is [time, source code, topic ID, context suffix, mode, result, flags, error].
  function unpack(row,day,seq){
    check(Array.isArray(row)&&row.length===8);
    const [at,s,id,suffix,m,r,flags,err]=row;
    check(index(s,sources)&&index(m,modes)&&index(r,results)&&index(err,errors)&&Number.isInteger(flags)&&flags>=0&&flags<32);
    check(Number.isSafeInteger(at)&&at>=Date.UTC(2015,0,1)&&at<=Date.now()+86400000);
    const shift=at-Date.parse(day);
    check(shift>=-14*3600000&&shift<=36*3600000);
    const grammar=s<2||sources[s]==='legacy',verb=sources[s]==='verbs',baseWord=sources[s]==='n5';
    check(grammar?validGrammar(id):verb?index(id,catalog.verbs):baseWord?index(id,catalog.n5):validWord(id));
    check(typeof suffix==='string'&&/^[a-z0-9]{1,8}$/.test(suffix));
    const kind=grammar?'grammar':verb?'verb':'word',level=grammar?catalog.grammar[id][0]:verb?catalog.verbs[id][0]:baseWord?'N5':levelFor(id);
    return {at,day,seq,kind,level,id,source:sources[s],exerciseId:id+'.'+suffix,mode:modes[m],result:results[r],errorType:errors[err],
      independent:!!(flags&1),fresh:!!(flags&2),hint:!!(flags&4),revealed:!!(flags&8),repeat:!!(flags&16)};
  }
  function pack(detail){
    check(object(detail));
    const {source,kind,id,level,exerciseId,mode,result,ok}=detail;
    const s=sources.indexOf(source),m=modes.indexOf(mode),r=results.indexOf(result);
    check(s>=0&&m>=0&&r>=0&&contextOK(id,exerciseId));
    if(result==='correct')check(ok===true);
    if(result==='incorrect')check(ok===false);
    const at=Number.isSafeInteger(detail.at)?detail.at:Date.now(),day=ymd(new Date(at));
    const flags=['independent','fresh','hint','revealed','repeat'].reduce((v,k,i)=>v|(detail[k]===true?1<<i:0),0);
    const err=Math.max(0,errors.indexOf(detail.errorType));
    const row=[at,s,id,exerciseId.split('.')[1],m,r,flags,err],event=unpack(row,day,0);
    check(event.kind===kind&&event.level===level);
    return {row,day,event};
  }
  function validateSegment(k,rows){
    check(runName(k)&&Array.isArray(rows)&&rows.length>0&&rows.length<=segmentLimit);
    const day=k.slice(0,10);
    return rows.map((r,i)=>unpack(r,day,i));
  }
  function randomName(day){
    const b=new Uint8Array(12);window.crypto.getRandomValues(b);
    return day+'.'+Array.from(b,n=>n.toString(16).padStart(2,'0')).join('');
  }
  function segmentKeys(){
    const keys=[];
    for(let i=0,n=localStorage.length;i<n;i++){
      const k=localStorage.key(i);
      if(k?.startsWith(prefix)&&runName(k.slice(prefix.length)))keys.push(k.slice(prefix.length));
    }
    return keys.sort();
  }
  function load(){
    if(cached)return cached;
    const all=[],groups=new Map(),statuses=new Map(),day=ymd();
    let damaged=0;
    for(const k of segmentKeys()){
      try{
        const rows=JSON.parse(localStorage.getItem(prefix+k));
        all.push(...validateSegment(k,rows));
      }catch{damaged++}
    }
    all.sort(compare);
    for(const e of all){
      const key=keyFor(e.kind,e.level,e.id);
      if(!groups.has(key))groups.set(key,[]);
      groups.get(key).push(e);
    }
    cached={all,groups,statuses,day};
    if(damaged)warn('部分学习统计无法校验，已跳过并保留原记录。当前汇总可能不完整。');
    return cached;
  }
  function changed(){
    revision++;lexicon=null;
    window.dispatchEvent(new CustomEvent('biyori:evidence-changed'));
  }
  function append(detail){
    let data;
    try{data=pack(detail)}catch{return false}
    try{
      const {day,row,event}=data;
      // A page never appends to another page's segment. If this page was
      // suspended during an import, fork a new segment rather than rewind it.
      if(!writer||writer.day!==day||writer.rows.length>=segmentLimit||localStorage.getItem(writer.key)!==writer.raw){
        const key=prefix+randomName(day);
        if(localStorage.getItem(key)!==null)error('collision');
        writer={day,key,rows:[],raw:null};
      }
      const next=[...writer.rows,row],raw=JSON.stringify(next);
      if(localStorage.getItem(writer.key)!==writer.raw)error('stale');
      localStorage.setItem(writer.key,raw);
      if(localStorage.getItem(writer.key)!==raw)error('stale');
      writer.rows=next;writer.raw=raw;
      if(cached){
        const key=keyFor(event.kind,event.level,event.id);
        event.seq=next.length-1;
        if(!cached.groups.has(key))cached.groups.set(key,[]);
        const group=cached.groups.get(key);
        if(cached.all.at(-1)?.at>event.at)cached=null;
        else{cached.all.push(event);group.push(event);cached.statuses.delete(key)}
      }
      changed();return true;
    }catch{
      cached=null;writer=null;
      warn('本次作答未写入学习统计。请检查本机存储空间；各练习的原有进度另行保存。');return false;
    }
  }

  // A mistake belongs to a particular exercise and task, not to its whole
  // grammar point. Even a correct answer with the same mode in another
  // context is evidence of work, never a correction of this question.
  const ticket=e=>[e.kind,e.level,e.id,e.source,e.mode,e.exerciseId].join('/');
  const miss=e=>e.result==='incorrect'||e.result==='skip';
  function summarize(events,today=ymd()){
    if(!events?.length)return null;
    const last=events.at(-1),grammar=last.kind==='grammar',seen=new Set(),pending=new Map(),independentDays=new Set(),independentModes=new Set(),recentIds=[];
    let stage=0,dueAt='',skill=0,lastErrorType='',lastIndependent='',lastFailure='',lastAttempt=null,anchor='',lastWeak='',focusMode='',focusExerciseId='';
    let firstCorrect=0,assisted=0,corrections=0,repeats=0,novelCorrect=0,errors=0,attempts=0;
    // 1/3/7/14/30 are checkpoints from the last difficult day, not
    // successive gaps (which would postpone the last test until day 55).
    function restart(day){anchor=day;stage=1;dueAt=plus(day,1)}
    function focus(e){
      if(!grammar)return;
      // A later correct bonus cannot overwrite a writing skill just
      // practised with assistance. Keep the next-day mode and prompt.
      focusMode=e.mode;focusExerciseId=e.exerciseId;
    }
    function advance(day){
      if(!stage||!anchor){restart(day);return}
      if(day<dueAt)return;
      const next=intervals[intervals.indexOf(stage)+1];
      if(!next){stage=30;anchor=day;dueAt=plus(day,30);return}
      // A late learner is not handed multiple overdue tests on one day.
      const ordinary=plus(anchor,next);
      if(ordinary<=day)anchor=plus(day,-stage);
      stage=next;dueAt=plus(anchor,next);
    }
    for(const e of events){
      const {day,result,exerciseId,mode,source}=e,k=ticket(e);
      const first=!seen.has(exerciseId);
      seen.add(exerciseId);
      const at=recentIds.indexOf(exerciseId);if(at>=0)recentIds.splice(at,1);
      recentIds.push(exerciseId);if(recentIds.length>24)recentIds.shift();
      skill=Math.max(skill,1);
      if(result==='read')continue;
      if(miss(e)){
        attempts++;if(result==='incorrect')errors++;
        pending.set(k,e);lastFailure=day;lastWeak=day;lastErrorType=e.errorType||'';lastAttempt=e;
        independentDays.clear();independentModes.clear();lastIndependent='';skill=1;
        if(grammar){focus(e);restart(day)}else{stage=0;dueAt=day}
        continue;
      }
      if(result==='reveal'&&grammar){focus(e);lastWeak=day;restart(day);continue}
      if(result!=='correct')continue; // An explicitly pending alternative is neutral.
      attempts++;
      const helped=e.hint||e.revealed;
      if(pending.has(k)){
        if(pending.get(k).result==='incorrect')corrections++;
        pending.delete(k);
        // An optional rewrite does not consume the next day's fresh review.
        if(!grammar&&!pending.size){stage=1;dueAt=plus(day,1)}
        continue;
      }
      lastAttempt=e;
      if(helped){
        assisted++;
        if(grammar){lastWeak=day;focus(e);restart(day)}
        else if(!pending.size&&dueAt&&dueAt<=day){stage=1;dueAt=plus(day,1)}
        continue;
      }
      if(!first||e.repeat)repeats++;else firstCorrect++;
      if(!grammar&&pending.size)continue;
      const productive=productiveModes.has(mode);
      const independent=e.independent&&!e.repeat&&day!==lastFailure;
      if(independent&&(grammar?grammarProficiencyModes.has(mode):productive))independentModes.add(mode);
      const proficient=independentModes.size>=2&&(!grammar||independentModes.has('造句'));
      skill=Math.max(skill,proficient?3:2);
      if(independent&&e.fresh&&first&&productive&&(grammar||source==='transfer')){
        independentDays.add(day);novelCorrect++;
        if(independentDays.size>=3&&(!grammar||proficient))skill=4;
      }
      if(grammar){
        if(lastWeak!==day&&lastIndependent!==day&&(!dueAt||dueAt<=day)){
          advance(day);lastIndependent=day;
        }
        continue;
      }
      const eligible=source==='transfer'||mode==='语境';
      if(!eligible||lastIndependent===day||dueAt&&dueAt>day)continue;
      if(!stage||independent||source==='transfer'){
        stage=intervals[Math.min(intervals.length-1,intervals.indexOf(stage)+1)];
        dueAt=plus(day,stage);lastIndependent=day;
      }
    }
    const unresolved=Array.from(pending.values()).map(e=>({id:e.id,kind:e.kind,level:e.level,mode:e.mode,
      exerciseId:e.exerciseId,day:e.day,source:e.source,at:e.at,result:e.result}));
    const current=unresolved.at(-1)||lastAttempt||last;
    return {id:last.id,kind:last.kind,level:last.level,day:last.day,lastAt:last.at,
      stage,dueAt,due:!!dueAt&&dueAt<=today,needsCorrection:!!pending.size,mastery:stages[pending.size?5:skill],
      lastExerciseId:current.exerciseId,lastMode:current.mode,lastReviewMode:lastAttempt?.mode,focusMode,focusExerciseId,lastErrorType,recentIds,
      lastFailure,unresolved,independentDays:independentDays.size,firstCorrect,assisted,corrections,repeats,novelCorrect,errors,attempts};
  }
  function get(kind,level,id){
    try{
      const store=load(),today=ymd(),key=keyFor(kind,level,id);
      if(store.day!==today){store.day=today;store.statuses.clear()}
      if(!store.groups.has(key))return null;
      if(!store.statuses.has(key))store.statuses.set(key,summarize(store.groups.get(key),today));
      const row=store.statuses.get(key);
      return {...row,recentIds:row.recentIds.slice(),unresolved:row.unresolved.map(x=>({...x}))};
    }catch{warn('暂时无法读取本机学习统计。请检查浏览器的本地存储设置。');return null}
  }
  function list(kind,level){
    try{
      const items=[];
      for(const events of load().groups.values()){
        const e=events[0];
        if((!kind||e.kind===kind)&&(!level||e.level===level))items.push(get(e.kind,e.level,e.id));
      }
      return items.filter(Boolean).sort((a,b)=>Number(b.due)-Number(a.due)||(a.dueAt||'9999').localeCompare(b.dueAt||'9999')||b.lastAt-a.lastAt);
    }catch{warn('无法读取本机学习统计。已暂停汇总。');return []}
  }
  function history(){return load().all.map(e=>({...e}))}

  // Select among already-natural sentences; never synthesize a sentence by
  // replacing a token. Existing settings supply relative preferences only.
  function makeLexicon(){
    const read=k=>{try{return JSON.parse(localStorage.getItem(k))||{}}catch{return {}}};
    const union=read('biyori.union.1'),n5=read('biyori.n5.v1'),daily=read('biyori.n5.daily.v1'),adv=read('biyori.advanced.v1');
    const today=ymd(),s=union.s||{};
    const weights=Number.isInteger(s.known)&&Number.isInteger(s.review)&&s.known>=0&&s.review>=0&&s.known+s.review<=100?
      [s.known,s.review,100-s.known-s.review]:[60,25,15];
    const index=new Map();
    function add(word,card,seen,known){
      if(!word||word.length<2||!/[\p{Script=Han}ァ-ヾ]/u.test(word))return;
      const key=word[0],bucket=index.get(key)||new Map();
      const type=card?.fail||card?.miss||card?.due<=today||card?.born===today?1:known?0:seen||card?1:2;
      bucket.set(word,Math.min(bucket.get(word)??2,type));index.set(key,bucket);
    }
    catalog.n5.forEach((w,i)=>add(w,daily.cards?.[i],!!n5[i],daily.cards?.[i]?.n>=2));
    catalog.n4.forEach((w,i)=>{const c=union.v?.['b'+i];add(w,c,!!c?.born,c?.n>=2)});
    catalog.words.forEach((w,i)=>add(w,adv.cards?.[i],!!adv.seen?.[i],adv.cards?.[i]?.streak>=1));
    return {index,weights,today};
  }
  function affinity(text){
    if(!catalog||typeof text!=='string'||!text)return 0;
    try{
      if(!lexicon||lexicon.today!==ymd())lexicon=makeLexicon();
      const {index,weights}=lexicon;
      let total=0,count=0;
      for(let i=0;i<text.length;i++){
        let best='',type;
        for(const [word,t] of index.get(text[i])||[]){
          if(word.length>best.length&&text.startsWith(word,i)){best=word;type=t}
        }
        if(best){total+=weights[type];count++;i+=best.length-1}
      }
      return count?total/(100*count):0;
    }catch{return 0}
  }

  // Only these exact, schema-verified keys leave the browser on manual export.
  // The separate legacy course backup owns full lesson progress and drafts.
  function validateContexts(id,arr){
    check(validGrammar(id)&&Array.isArray(arr)&&arr.length<=24&&new Set(arr).size===arr.length&&arr.every(x=>contextOK(id,x)));
    return arr;
  }
  function inspect(payload){
    check(exact(payload,['app','version','createdAt','journals','contexts'])&&payload.app===app&&payload.version===version);
    check(Number.isSafeInteger(payload.createdAt)&&payload.createdAt>0&&payload.createdAt<=Date.now()+86400000);
    check(object(payload.journals)&&object(payload.contexts)&&Object.keys(payload.journals).length<=32000&&Object.keys(payload.contexts).length<=388);
    let count=0;
    for(const [k,rows] of Object.entries(payload.journals))count+=validateSegment(k,rows).length;
    for(const [id,a] of Object.entries(payload.contexts))validateContexts(id,a);
    check(count<=160000);
    return {count,contexts:Object.keys(payload.contexts).length};
  }
  function snapshot(){
    const data={app,version,createdAt:Date.now(),journals:{},contexts:{}};
    for(const k of segmentKeys()){
      const raw=localStorage.getItem(prefix+k);
      if(raw!==null)data.journals[k]=JSON.parse(raw);
    }
    for(const id of Object.keys(catalog.grammar)){
      const raw=localStorage.getItem(contextPrefix+id);
      if(raw!==null)data.contexts[id]=JSON.parse(raw);
    }
    inspect(data);
    return data;
  }
  function preview(data){
    const info=inspect(data),writes=[];
    let added=0,changedContexts=0;
    const queue=(key,old,next)=>{const raw=JSON.stringify(next);if(raw!==old)writes.push({key,old,raw})};
    for(const [k,rows] of Object.entries(data.journals)){
      const key=prefix+k,old=localStorage.getItem(key);
      const current=old===null?[]:JSON.parse(old);
      if(old!==null)validateSegment(k,current);
      // The prefix shared by an earlier and later export must be identical.
      // Divergent events with the same writer ID must not overwrite each other.
      const n=Math.min(current.length,rows.length);
      if(JSON.stringify(current.slice(0,n))!==JSON.stringify(rows.slice(0,n)))error('有同一批次但内容不同的作答，已停止合并。原记录未改动。');
      if(rows.length>n){added+=rows.length-n;queue(key,old,rows)}
    }
    for(const [id,a] of Object.entries(data.contexts)){
      const key=contextPrefix+id,old=localStorage.getItem(key);
      const local=old===null?[]:validateContexts(id,JSON.parse(old));
      const combined=[...a.filter(x=>!local.includes(x)),...local].slice(-24);
      if(JSON.stringify(combined)!==JSON.stringify(local)){changedContexts++;queue(key,old,combined)}
    }
    const apply=()=>{
      if(writes.some(x=>localStorage.getItem(x.key)!==x.old))error('其他页面刚更新了记录，请重新选择文件。没有覆盖本机记录。');
      const applied=[];
      try{
        for(const row of writes){
          if(localStorage.getItem(row.key)!==row.old)error('stale');
          localStorage.setItem(row.key,row.raw);applied.push(row);
          if(localStorage.getItem(row.key)!==row.raw)error('stale');
        }
      }catch{
        let restored=true;
        for(const {key,old,raw} of applied.reverse()){
          try{
            if(localStorage.getItem(key)!==raw){restored=false;continue}
            if(old===null)localStorage.removeItem(key);else localStorage.setItem(key,old);
            if(localStorage.getItem(key)!==old)restored=false;
          }catch{restored=false}
        }
        cached=writer=null;changed();
        error(restored?'合并未完成，已保留原记录。请检查存储空间并关闭其他学习页。':'合并中断，部分记录可能已改变。请保留备份，刷新后核对。');
      }
      cached=writer=null;changed();
      return {added,changedContexts};
    };
    return {...info,added,changedContexts,apply,writes:writes.map(x=>({...x}))};
  }
  window.addEventListener('storage',e=>{
    if(e.key===null||e.key?.startsWith(prefix)){cached=null;changed()}
    if(['biyori.union.1','biyori.n5.v1','biyori.n5.daily.v1','biyori.advanced.v1'].includes(e.key))lexicon=null;
  });
  window.addEventListener('pageshow',()=>{cached=lexicon=null});
  window.addEventListener('biyori:study',e=>append(e.detail));
  window.BiyoriEvidence=Object.freeze({append,get,list,history,snapshot,preview,inspect,affinity,ticket,summarize,
    invalidate(){cached=lexicon=writer=null;changed()},
    levelFor,ymd,plus,get warning(){return lastWarning},get revision(){return revision}});
})();
