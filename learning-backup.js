/* The data centre is a local, user-initiated transfer. Never enumerate
 * unrelated origin data or read live draft keys. File contents can never
 * choose an arbitrary storage key. Nothing is written during preview. */
(()=>{
'use strict';
const box=document.getElementById('all-data');
if(!box)return;
const ev=window.BiyoriEvidence,upper=window.BiyoriUpperTransfer,catalog=window.BiyoriLearningCatalog;
const names={verbs:'首页动词',n5:'N5 词汇与分组',n4:'N4 词汇与分组',lower:'N5 / N4 语法',words:'进阶词汇',upper:'N3 / N2 语法',groups:'分组语法',daily:'今日小结与用时',extra:'专题听写与新年词汇'};
const schema='biyori.study-all',stamp='biyori.last-export.v1',limit=24*1024*1024;
const paths={
 verbs:{cards:'doushi-biyori-v1'},
 n5:{record:'biyori.n5.v1',daily:'biyori.n5.daily.v1',position:'n5.plan.v2',groups:'biyori.n5.groups.v1',notebook:'biyori.n5.notebook.v1'},
 words:{cards:'biyori.advanced.v1'},upper:{course:'doushi-biyori:grammar-n32:standalone:1'},
 groups:{course:'doushi.grammarGroup.v1',level:'doushi.grammarGroup.v1.level'},
 daily:{minutes:'biyori.minutes.1'},extra:{newyear:'shogatsu-40-v1',hearing:'sentence-hearing-v1',spelling:'biyori-spelling-13'}
};
const union='biyori.union.1',studio='biyori.grammar.studio.v1.',advanced='biyori.grammar.upper.v1.';
const by=Object.fromEntries(Object.entries(catalog.grammar).map(([id,[level]])=>[id,{ch:level.slice(1)}]));
const has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k),entries=Object.entries,keys=Object.keys;
const join=(a,b)=>[...new Set([...a,...b])];
const check=x=>{if(!x)throw Error('invalid')};
const dateOK=d=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
// Keep the independent-course schemas in step with course.js. Validation
// does not load lessons, start a session or run a course's autosave.
const backupLevels=['N5','N4','N3','N2']
const backupObject=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)
const backupInteger=(v,max,min=0)=>Number.isSafeInteger(v)&&v>=min&&v<=max
const safeBackupParse=raw=>JSON.parse(raw,(k,v)=>{check(!['__proto__','constructor','prototype'].includes(k));return v})
const backupMap=(x,n,test)=>backupObject(x)&&Object.keys(x).length<=n&&Object.entries(x).every(([id,v])=>test(id,v))
const backupArray=(x,n,test)=>Array.isArray(x)&&x.length<=n&&x.every(test)&&new Set(x).size===x.length
// Match the pinned N3/N2 catalog chapter lengths; reject IDs the player
// would reject, rather than writing a file that freezes that section.
const sharedConceptRows=['N2-03-03','N2-04-04','N2-08-08','N2-10-06']
const backupGrammarWidths={N3:[17,12,14,11,14,13,18,14,21,14],N2:[17,15,14,15,15,12,15,18,12,16,14,13,22]}
function backupGrammarId(id,level){
 if(typeof id!=='string')return false
 const m=/^(N[23])-(\d\d)-(\d\d)$/.exec(id)
 return !!m&&(!level||m[1]===level)&&backupInteger(+m[3],backupGrammarWidths[m[1]][+m[2]-1],1)
}
function validN32Backup(t){
 const stamp=x=>backupInteger(x,99999999999999)
 return t.schema===1&&t.library==='biyori-n32'&&
  backupMap(t.marks,346,(id,v)=>backupGrammarId(id)&&!sharedConceptRows.includes(id)&&backupObject(v)&&backupInteger(v.s,4)&&stamp(v.at)&&stamp(v.due))&&
  backupMap(t.last,2,(id,v)=>backupLevels.slice(2).includes(id)&&backupObject(v)&&backupGrammarId(v.id,id)&&stamp(v.at))&&
  backupMap(t.drills,29,(id,v)=>/^mix-(?:0[1-9]|1\d|2\d)$/.test(id)&&backupObject(v)&&backupInteger(v.n,99999999)&&backupInteger(v.bad,v.n)&&typeof v.ok==='boolean'&&stamp(v.at))
}
function validGroupBackup(t){
 const stages=['learn','fill','compose','exam','review','done'],graded=['ok','wrong','skipped','self-ok','self-wrong'];
 const row=(id,level)=>level==='N3'||level==='N2'?backupGrammarId(id,level):Object.hasOwn(by,id)&&by[id].ch[0]===level[1];
 const short=s=>typeof s==='string'&&s.length<=256;
 const task=(id,n)=>typeof id==='string'&&/^(?:fill|compose|exam):\d$/.test(id)&&+id.at(-1)<(id.startsWith('exam')?3:n);
 return t.v===1&&(t.last===undefined||backupLevels.includes(t.last))&&
  backupMap(t.levels,4,(level,v)=>backupLevels.includes(level)&&backupObject(v)&&row(v.selected,level)&&typeof v.active==='boolean'&&
   backupMap(v.runs,25,(id,r)=>backupObject(r)&&backupArray(r.ids,10,x=>row(x,level))&&r.ids[0]===id&&
    stages.includes(r.stage)&&backupInteger(r.i,r.stage==='exam'?2:r.ids.length-1)&&
    backupMap(r.wrong,23,(qid,count)=>task(qid,r.ids.length)&&backupInteger(count,99999999,1))&&
    backupMap(r.first,23,(qid,value)=>task(qid,r.ids.length)&&graded.includes(value))&&
    backupArray(r.queue,23,qid=>task(qid,r.ids.length))&&short(r.draft)&&(r.pick===null||backupInteger(r.pick,24))&&
    backupArray(r.order,25,i=>backupInteger(i,24))&&(r.result===null||backupObject(r.result)&&[...graded,'self'].includes(r.result.verdict))&&
    backupInteger(r.reviewTotal,23)&&(r.stage!=='review'||r.queue.length>0)))
}
const advancedDeckSize=3389
function validAdvancedBackup(t){
 const validId=i=>backupInteger(i,advancedDeckSize-1)
 const readyId=i=>validId(i)&&i!==1209&&i!==2706
 const idMap=(x,fn)=>backupMap(x,advancedDeckSize,(k,v)=>String(+k)===k&&readyId(+k)&&fn(v))
 const stages=['study','meaning','reverse','spelling','recall','dictation','context'],slots={active:['group','daily'],drill:['single','errors'],review:['review']}
 function round(r,slot){
  if(r===null)return true;
  if(!backupObject(r)||!slots[slot].includes(r.kind)||!stages.includes(r.phase)||
    !['ids','queue','audio','examples','missed'].every(k=>backupArray(r[k],advancedDeckSize,readyId))||!r.queue.length)return false;
  const all=new Set(r.ids)
  return ['queue','audio','examples','missed'].every(k=>r[k].every(i=>all.has(i)))
 }
 const lane=v=>backupObject(v)&&backupInteger(v.size,100,1)&&backupInteger(v.goal,advancedDeckSize,1)&&validId(v.last)&&
  (v.scope===null||backupInteger(v.scope,advancedDeckSize))&&Object.keys(slots).every(k=>round(v[k],k));
 return t.ver===1&&lane(t)&&[.7,.8,.9,1,1.1].includes(t.speed)&&['auto','trans','chain'].every(k=>typeof t[k]==='boolean')&&
  idMap(t.seen,dateOK)&&idMap(t.cards,x=>backupObject(x)&&dateOK(x.due)&&dateOK(x.last)&&backupInteger(x.streak,5))&&
  idMap(t.notes,x=>backupMap(x,7,(k,v)=>stages.includes(k)&&backupObject(v)&&backupInteger(v.count,Number.MAX_SAFE_INTEGER,1)&&typeof v.last==='string'&&v.last.length<=180&&typeof v.corrected==='boolean'&&dateOK(v.date)))&&
  (t.lanes===undefined||backupMap(t.lanes,3,(k,v)=>['n3','n2','other'].includes(k)&&lane(v)))
}
function backupRatings(a,b){
 const graded=new Map()
 // When old files already contain duplicates, prefer the saved answer from
 // that tab’s current session, otherwise the explicitly mastered state.
 function use(o){
  const known=new Set(o.known),again=new Set(o.again)
  for(const id of [...known,...again])if(!graded.has(id)){
   const answer=o.session?.answers?.[id]
   graded.set(id,known.has(id)&&(!again.has(id)||answer!==0)?1:0)
  }
 }
 use(a);use(b)
 a.known=[];a.again=[]
 for(const [id,grade] of graded)(grade?a.known:a.again).push(id)
}
const formNames=Array(10).fill(0);
function allowed(o){
 let a=formNames.map((_,i)=>i)
 if(['ある','いる','死ぬ','始まる','決まる','閉まる','開く','変わる','増える','減る','続く','下がる','役立つ','含む','間に合う','知る','遅れる','上がる','慣れる','止まる'].includes(o.w))a=a.filter(i=>i<5||i===6)
 if(['思う','休む','住む','話す'].includes(o.w)) a=a.filter(i=>i!==8||o.w==='話す')
 return a
}
const words=catalog.verbs.map(([,w])=>({w}));
function validVerb(d){
 const id=i=>Number.isInteger(i)&&!!words[i],ids=a=>Array.isArray(a)&&a.every(id),q=x=>id(x.id)&&[0,1,2,3,4].includes(x.mode)&&(x.mode===1?allowed(words[x.id]).includes(x.f):x.f===-1)
 let s=d.session,b=d.quiz,p=d.practice
 return d.version===1&&['5','4','3','mix','again','star'].includes(d.pack)&&ids(d.again)&&ids(d.known)&&ids(d.stars)&&d.mistakes.every(q)&&Number.isFinite(d.rate)&&(!d.repeats||[1,2,3].includes(d.repeats))&&Object.values(d.days).every(Number.isInteger)&&[0,1,2,3,4].includes(p.mode)&&[3,5,10].includes(p.amount)&&typeof p.range==='string'&&typeof p.form==='string'&&s&&ids(s.list)&&Number.isInteger(s.idx)&&id(s.list[s.idx])&&s.answers&&(!b||(b.items.every(q)&&b.wrong.every(q)&&(!b.singleSpell||(b.singleSpell===true&&b.items.length===1&&b.items[0].mode===4&&!b.retry))&&(!b.singleMiss||(b.items[b.idx]?.mode===4&&typeof b.singleMiss==='string'))&&(!Object.hasOwn(b,'corrected')||(Number.isInteger(b.corrected)&&b.corrected>=0&&b.corrected<=b.items.length))&&Number.isInteger(b.score)&&Number.isInteger(b.idx)&&b.idx>=0&&b.idx<=b.items.length&&(!b.answer||['string','number'].includes(typeof b.answer.val))&&(b.idx===b.items.length||(b.items[b.idx].mode!==0||ids(b.choices))&&(b.items[b.idx].mode!==2||ids(b.picked)&&ids(b.order)))))
}
const items=Array(40).fill(1);
function validNewyear(x){return x&&Number.isInteger(x.i)&&items[x.i]&&[x.known,x.star,x.again].every(a=>Array.isArray(a)&&a.length<=40&&a.every(i=>Number.isInteger(i)&&items[i]))&&Array.isArray(x.miss)&&x.miss.length<=80&&x.miss.every(k=>typeof k==='string'&&/^[ms]([0-9]|[1-3][0-9])$/.test(k))&&[.75,.85,.95,1,1.1].includes(x.rate)&&[1,2,3].includes(x.repeat)&&['auto','ruby'].every(k=>typeof x[k]==='boolean')}
const obj=backupObject,int=backupInteger,arr=backupArray,dict=backupMap,parse=safeBackupParse;
const numberKey=(v,n)=>String(+v)===v&&int(+v,n-1);
const phases=['study','meaning','reverse','spelling','recall','dictation','context'];
const stampOK=t=>typeof t==='string'&&Number.isFinite(Date.parse(t))&&new Date(t).toISOString()===t;
const small=(s,n=160)=>typeof s==='string'&&s.length<=n;
const nit=(v,n)=>int(v,n-1);
const fieldList=(o,allowed)=>obj(o)&&keys(o).every(k=>allowed.includes(k));
const init=()=>({g:{},v:{},log:[],s:{cap:150,newV:15,newG:3,minutes:90,goal:'N2',date:'2027-07-01',gap:[1,3,7,14,30],known:60,review:25},round:{}});
function validateN5Plan(p){
 const {g,mode,filter,id,round}=p.pos;
 check(obj(p.prefs)&&int(g,17)&&int(mode,1)&&int(filter,3)&&(id===-1||nit(id,673)&&(!g||Math.floor(id/40)+1===g))&&
  Array.isArray(round)&&round.length<=673&&round.every(i=>nit(i,673)));
}
function validateN5Group(t){
 const ids=x=>arr(x,673,i=>nit(i,673));
 check(int(t.size,673,1)&&ids(t.done));
 const a=t.active;if(a===null)return;
 check(obj(a)&&ids(a.ids)&&a.ids.length&&ids(a.queue)&&ids(a.missed)&&
  (a.pick==null?a.ids.every(i=>!t.done.includes(i)):int(a.pick,Math.ceil(673/t.size),1)&&a.ids.every(i=>Math.floor(i/t.size)+1===a.pick))&&
  [...a.queue,...a.missed].every(i=>a.ids.includes(i))&&[...phases,'ready'].includes(a.phase)&&nit(a.cursor,a.ids.length)&&
  (phases.slice(1).includes(a.phase)===!!a.queue.length));
}
function validateN5Book(t){
 check(dict(t,673,(id,o)=>numberKey(id,673)&&keys(o).length&&dict(o,6,(mode,r)=>
  phases.slice(1).includes(mode)&&obj(r)&&int(r.count,Number.MAX_SAFE_INTEGER,1)&&small(r.answer,256)&&stampOK(r.firstAt)&&stampOK(r.lastAt)&&
  (r.correctedAt===null||stampOK(r.correctedAt)))));
}
function validateAdvanced(t){
 check(validAdvancedBackup(t));
 function lane(l,level){
  const order=level?catalog.words.map((_,i)=>i).filter(i=>level===(catalog.tags[i]==='2'?'n2':catalog.tags[i]==='3'?'n3':'other')):null;
  const index=order?order.indexOf(l.last):l.last;
  check(index>=0&&(!order||l.goal<=order.length)&&(l.scope===null||l.scope===Math.floor(index/l.size)));
  for(const r of [l.active,l.drill,l.review])if(r){
   const all=new Set(r.phase==='context'?r.examples:r.phase==='dictation'?r.audio:r.ids);
   check(r.queue.every(i=>all.has(i))&&(!order||r.ids.every(i=>order.includes(i))));
  }
 }
 lane(t);for(const [k,v] of entries(t.lanes||{}))lane(v,k);
}
const word4=id=>typeof id==='string'&&id[0]==='b'&&numberKey(id.slice(1),637);
const wordId=id=>word4(id)||typeof id==='string'&&(id[0]==='a'&&numberKey(id.slice(1),673)||/^w[ぁ-ヿ一-龥々ーＡ-Ｚ０-９]{1,35}$/.test(id));
const point=id=>typeof id==='string'&&has(by,id);
function validateUnion(t){
 const validCard=x=>obj(x)&&['born','read','last','due'].every(k=>!x[k]||dateOK(x[k]))&&['n','fail'].every(k=>x[k]==null||Number.isFinite(x[k]));
 check(dict(t.g,388,(id,v)=>point(id)&&validCard(v))&&dict(t.v,5000,(id,v)=>wordId(id)&&validCard(v)));
 const s=t.s;
 check(obj(s)&&['newG','newV','minutes','cap','known','review'].every(k=>int(s[k],2000,['known','review'].includes(k)?0:1))&&s.known+s.review<=100&&
  s.newV<=637&&s.newG<=388&&/^N[2345]$/.test(s.goal)&&dateOK(s.date)&&Array.isArray(s.gap)&&s.gap.length===5&&s.gap.every((v,i)=>int(v,365,(s.gap[i-1]||0)+1)));
 const done=t.n4Done??[],a=t.n4Group;
 check((t.n4Size==null||int(t.n4Size,637,1))&&arr(done,637,i=>word4(i)&&t.v[i]?.born));
 if(a!=null){
  check(obj(a)&&arr(a.ids,637,word4)&&a.ids.length&&(a.pick==null?a.ids.every(i=>!done.includes(i)):int(a.pick,Math.ceil(637/t.n4Size),1)&&a.ids.length<=t.n4Size)&&
   nit(a.cursor,a.ids.length)&&phases.includes(a.phase)&&[a.queue,a.missed].every(part=>arr(part,a.ids.length,id=>a.ids.includes(id)))&&
   (a.phase==='study'?!a.queue.length&&!a.missed.length:a.queue.length&&a.cursor===a.ids.length-1));
 }
 const r=t.resume;if(r)check(obj(r)&&point(r.id)&&int(r.i,7)&&int(r.idx,99)&&(!r.round||Array.isArray(r.round.h)&&r.round.h.length<10&&r.round.id===r.id));
 check(Array.isArray(t.log)&&t.log.length<=100000&&t.log.every(l=>obj(l)&&dateOK(l.d)&&int(l.time,99999999999999)&&[true,false,null].includes(l.ok)&&
  small(l.val,20000)&&small(l.ans,20000)&&(!l.err||point(l.err)||wordId(l.err))&&(!l.fixed||dateOK(l.fixed))&&(!l.type||/^[一-龥]+$/.test(l.type))&&
  (l.mode==='词汇'?wordId(l.id):point(l.id)&&int(l.i,99)&&['识别','接续','拼写','填空','造句','排序','阅读','辨析','搭配'].includes(l.mode))));
}
function splitUnion(t){
 validateUnion(t);
 const {n4Size,n4Done,n4Group,g,v,log,s,round,resume}=t;
 const filter=f=>Object.fromEntries(entries(v).filter(([id])=>word4(id)===f));
 const a={v:filter(true),log:log.filter(l=>l.mode==='词汇'&&word4(l.id))};
 for(const key of ['n4Size','n4Done','n4Group'])if(has(t,key))a[key]=t[key];
 const b={g,v:filter(false),log:log.filter(l=>l.mode!=='词汇'||!word4(l.id)),s,round:round||{}};
 if(resume)b.resume=resume;
 return {n4:a,lower:b};
}
function validateProjection(m,t){
 const allowed=m==='n4'?['v','log','n4Size','n4Done','n4Group']:['g','v','log','s','round','resume'];
 check(fieldList(t,allowed)&&obj(t.v)&&Array.isArray(t.log)&&keys(t.v).every(id=>word4(id)===(m==='n4'))&&
  t.log.every(l=>(l.mode==='词汇'&&word4(l.id))===(m==='n4')));
 validateUnion({...init(),...t});
}
function validateCursor(m,id,s){
 const isUpper=m==='upper',ids=x=>isUpper?backupGrammarId(x):point(x);
 if(['last','line4','line5'].includes(id)){check(ids(s)&&(!isUpper||id==='last'));return}
 check(ids(id)&&obj(s));
 if(isUpper){
  check(s.v===1&&s.id===id&&s.level===id.slice(0,2)&&['foundation','bridge','jlpt'].includes(s.band)&&Number.isSafeInteger(s.at)&&Number.isSafeInteger(s.seed)&&
   Array.isArray(s.keys)&&s.keys.length===5&&Array.isArray(s.intro)&&s.intro.length===2&&arr([...s.keys,...s.intro],7,k=>upper.bandOf(id,k))&&
   [4,5].includes(s.limit)&&nit(s.index,s.limit)&&typeof s.started==='boolean'&&(s.started||!s.index)&&int(s.bonus,3)&&typeof s.hinted==='boolean'&&
   Array.isArray(s.fresh)&&s.fresh.length===5&&s.fresh.every(b=>typeof b==='boolean')&&Array.isArray(s.picks)&&
   Array.isArray(s.outcomes)&&s.outcomes.length===s.index&&s.outcomes.every(x=>['pass','repeat','hint','miss','skip','self'].includes(x)));
 }else{
  const n=s.ctx?6:5;
  check(arr(s.queue,n,i=>nit(i,n))&&s.queue.length&&int(s.missed,100000)&&int(s.skipped,100000)&&typeof s.intro==='boolean'&&int(s.step,2));
  if(!s.ctx){check(Array.isArray(s.indices)&&s.indices.every(i=>int(i,99)));return}
  const x=s.ctx,key=k=>small(k,96)&&k.startsWith(id+'.')&&/^[a-z0-9._-]+$/i.test(k);
  check(x.v===1&&int(s.independent,6)&&Array.isArray(x.deck)&&x.deck.length===6&&x.deck.every(key)&&arr(x.intro,2,key)&&Number.isSafeInteger(x.seed)&&
   ['fresh','assisted','revealed','repeat','self'].every(k=>arr(x[k],6,v=>nit(v,6)))&&
   (x.limit===undefined||[4,5].includes(x.limit)&&s.queue.length<=x.limit&&int(x.bonus,5)&&(x.limit===5?s.queue.at(-1)===x.bonus:!s.queue.includes(x.bonus))));
 }
}
// Export only already graded data and stage cursors. Local drafts remain in
// their original browser, including drafts embedded in old group snapshots.
function scrub(v,depth=0){
 check(depth<=24);
 if(Array.isArray(v))return v.map(x=>scrub(x,depth+1));
 if(!obj(v))return v;
 const out={};
 for(const [k,val] of entries(v)){
  check(!['__proto__','prototype','constructor'].includes(k));
  if(['singleMiss','typed','inputValue','inputText','unfinished','answerDraft','draftText'].includes(k))continue;
  out[k]=k==='draft'?'':scrub(val,depth+1);
 }
 return out;
}
function clean(m,f,v){
 const x=scrub(v);
 if(m==='verbs'&&x.quiz){x.quiz.draft='';if(!x.quiz.answer)x.quiz.picked=[]}
 if(m==='upper'&&f==='cursors')for(const o of Object.values(x))if(obj(o))o.picks=[];
 if(m==='groups'&&f==='course')for(const v of Object.values(x.levels||{}))for(const runs of [v.runs,v.previousRuns]){
  for(const r of Object.values(runs||{}))if(!r.result){r.pick=null;r.order=[]}
 }
 return x;
}
function checkStrings(v,f='',depth=0){
 check(depth<=24);
 if(typeof v==='string'){
  check(v.length<=20000&&(!/[<>]/.test(v)||['val','answer','last'].includes(f)));
 }else if(typeof v==='number')check(Number.isFinite(v));
 else if(v&&typeof v==='object')for(const [k,x] of entries(v)){
  check(small(k,240)&&!/[<>"\u0000]/.test(k));checkStrings(x,k,depth+1);
 }
}
function validate(m,f,v){
 if(f==='evidence')return m==='upper'?upper.inspect(v):ev.inspect(v);
 checkStrings(v);
 if(m==='groups'&&f==='level'){check(backupLevels.includes(v));return}
 check(obj(v));
 if(f==='cursors'){
  check(keys(v).length<=400);
  for(const [id,s] of entries(v))validateCursor(m,id,s);
  return;
 }
 if(f==='plan')return validateProjection(m,v);
 switch(m+'.'+f){
  case 'verbs.cards':
   check(validVerb(v)&&/^(?:[345]|all|mix|star|again|known)$/.test(v.practice.range)&&/^(?:mix|[0-9])$/.test(v.practice.form));break;
  case 'n5.record':check(dict(v,673,(i,x)=>numberKey(i,673)&&obj(x)&&[1,2].includes(x.s)&&dateOK(x.date)));break;
  case 'n5.position':validateN5Plan(v);break;
  case 'n5.groups':validateN5Group(v);break;
  case 'n5.notebook':validateN5Book(v);break;
  case 'n5.daily':Study.load(v);break;
  case 'words.cards':validateAdvanced(v);break;
  case 'upper.course':check(validN32Backup(v));break;
  case 'groups.course':
   check(validGroupBackup(v));
   for(const [level,item] of entries(v.levels))if(item.previousRuns)check(validGroupBackup({v:1,levels:{[level]:{...item,runs:item.previousRuns}}}));break;
  case 'daily.minutes':check(dict(v,30000,(d,n)=>dateOK(d)&&Number.isFinite(n)&&n>=0));break;
  case 'extra.newyear':check(validNewyear(v));break;
  case 'extra.hearing':check(dict(v,50000,(id,x)=>numberKey(id,50000)&&[0,1].includes(x)));break;
  case 'extra.spelling':check(dict(v,50000,(id,x)=>/^.{1,100}\|\d{1,15}$/.test(id)&&['miss','pass','known'].includes(x)));break;
  default:check(false);
 }
}
const extras={n4:['plan'],lower:['plan','cursors'],upper:['evidence','cursors'],daily:['evidence']};
function put(modules,m,f,v){
 check(has(names,m)&&(has(paths[m]||{},f)||extras[m]?.includes(f)));
 const t=clean(m,f,v);validate(m,f,t);
 (modules[m]??={})[f]=t;
}
const isRaw=k=>k===paths.groups.level||k===advanced+'last';
const decode=(k,raw)=>isRaw(k)?raw:parse(raw);
const encode=(k,x)=>isRaw(k)?x:JSON.stringify(x);
const keyOf=(m,id)=>(m==='upper'?advanced:studio)+id;
function snapshot(selected){
 const modules={};
 for(const m of selected){
  for(const [f,k] of entries(paths[m]||{})){
   const raw=localStorage.getItem(k);if(raw!==null)put(modules,m,f,decode(k,raw));
  }
  if(m==='daily'){
   const data=ev.snapshot();if(keys(data.journals).length||keys(data.contexts).length)put(modules,m,'evidence',data);
  }
  if(m==='upper'){
   const data=upper.snapshot();if(data.records.length)put(modules,m,'evidence',data);
  }
  if(m==='upper'||m==='lower'){
   const cursors={},ids=m==='upper'?['last',...Object.keys(backupGrammarWidths).flatMap(level=>backupGrammarWidths[level].flatMap((size,i)=>Array.from({length:size},(_,j)=>level+'-'+String(i+1).padStart(2,'0')+'-'+String(j+1).padStart(2,'0'))))]:['last','line4','line5',...keys(by)];
   for(const id of ids){
    const k=keyOf(m,id),raw=localStorage.getItem(k);
    if(raw!==null)cursors[id]=decode(k,raw);
   }
   if(keys(cursors).length)put(modules,m,'cursors',cursors);
  }
 }
 if(selected.includes('lower')||selected.includes('n4')){
  const raw=localStorage.getItem(union);if(raw!==null){
   const parts=splitUnion(parse(raw));
   for(const m of ['lower','n4'])if(selected.includes(m))put(modules,m,'plan',parts[m]);
  }
 }
 return {app:schema,version:1,createdAt:Date.now(),modules};
}
function normalize(payload){
 check(obj(payload));const modules={};
 const add=(m,f,x)=>put(modules,m,f,x);
 if(payload.app===schema){
  check(payload.version===1&&int(payload.createdAt,99999999999999,1)&&fieldList(payload.modules,keys(names)));
  for(const [m,t] of entries(payload.modules)){
   check(obj(t)&&keys(t).length);
   for(const [f,x] of entries(t))add(m,f,x);
  }
 }else if(payload.project==='N5-673'){
  add('n5','record',payload.record);
  if(payload.pos)add('n5','position',{prefs:{},pos:{round:[],...payload.pos}});
  for(const f of ['groups','notebook','daily'])if(payload[f]!=null)add('n5',f,payload[f]);
 }else if(payload.library==='biyori-n32')add('upper','course',payload);
 else if(payload.kind==='biyori.upper.study')add('upper','evidence',payload);
 else if(payload.app==='biyori.learning-evidence')add('daily','evidence',payload);
 else if(payload.app==='biyori'&&[1,2].includes(payload.version)&&obj(payload.data)){
  const reverse=new Map();
  for(const [m,fields] of entries(paths))for(const [f,k] of entries(fields))reverse.set(k,[m,f]);
  for(const [k,raw] of entries(payload.data)){
   if(['biyori-auto-next','doushi-voice-setting','doushi-audio-path-1'].includes(k))continue;
   check(k===union||reverse.has(k));
   if(raw===null)continue;
   check(typeof raw==='string');
   if(k===union)for(const [m,t] of entries(splitUnion(parse(raw))))add(m,'plan',t);
   else add(...reverse.get(k),decode(k,raw));
  }
 }else if(payload.version===1&&payload.practice&&payload.session)add('verbs','cards',payload);
 else check(false);
 check(keys(modules).length);
 return modules;
}
// A merge is a union, never a restore-over-local. In particular, do not
// revive an old pending answer by replacing a local correction or draft.
const fromMissing=(a,b)=>{for(const [k,v] of entries(b))if(!has(a,k))a[k]=v;return a};
function joinGroup(a,b,size,done,active){
 const x=a[active],y=b[active];
 const merged=join(a[done]||[],b[done]||[]).filter(i=>x?.pick||!x?.ids.includes(i));
 if(has(a,done)||has(b,done))a[done]=merged;
 if(!x&&y&&(y.pick||!y.ids.some(i=>merged.includes(i)))&&(!a[size]||a[size]===b[size]))a[active]=y;
 if(!a[size]&&b[size])a[size]=b[size];
}
function mergePlan(local,parts){
 const out=local||init();
 for(const [m,v] of entries(parts)){
  if(m==='n4')joinGroup(out,v,'n4Size','n4Done','n4Group');
  else{
   if(!local)out.s=v.s;
   if(!out.resume&&v.resume)out.resume=v.resume;
   fromMissing(out.round??={},v.round||{});
   fromMissing(out.g,v.g);
  }
  fromMissing(out.v,v.v);
  const id=l=>[l.time,l.id,l.mode,l.exerciseId||'',l.kind||''].join('/');
  const known=new Set(out.log.map(id));
  for(const l of v.log)if(!known.has(id(l))){out.log.push(l);known.add(id(l))}
 }
 out.log.sort((a,b)=>a.time-b.time);validateUnion(out);
 return out;
}
function mergeRegular(m,f,a,b){
 if(a===null)return b;
 if(f==='cursors'||f==='level'||f==='position')return a;
 switch(m+'.'+f){
  case 'verbs.cards':case 'extra.newyear':{
   backupRatings(a,b);
   for(const k of m==='verbs'?['stars']:['star','miss'])a[k]=join(a[k],b[k]);
   if(m==='verbs'){
    const id=x=>[x.id,x.mode,x.f].join('/'),seen=new Set(a.mistakes.map(id));
    for(const x of b.mistakes)if(!seen.has(id(x))){a.mistakes.push(x);seen.add(id(x))}
    fromMissing(a.days,b.days);
   }
   break;
  }
  case 'n5.daily':for(const id of b.order)if(!has(a.cards,id)){a.order.push(id);a.cards[id]=b.cards[id]}break;
  case 'n5.groups':joinGroup(a,b,'size','done','active');break;
  case 'n5.notebook':for(const [id,item] of entries(b))fromMissing(a[id]??={},item);break;
  case 'words.cards':
   fromMissing(a.seen,b.seen);fromMissing(a.cards,b.cards);
   if(b.lanes)fromMissing(a.lanes??={},b.lanes);
   for(const [id,item] of entries(b.notes))fromMissing(a.notes[id]??={},item);
   break;
  case 'groups.course':
   for(const [level,t] of entries(b.levels)){
    if(!a.levels[level])a.levels[level]=t;
    else{
     const v=a.levels[level];
     for(const k of ['runs','previousRuns','done'])if(t[k])fromMissing(v[k]??={},t[k]);
    }
   }
   break;
  case 'upper.course':for(const k of ['marks','drills','last'])fromMissing(a[k],b[k]);break;
  default:fromMissing(a,b);
 }
 return a;
}
function plan(modules,selected){
 const writes=[],parts={},rows=[];
 const queue=(key,old,raw)=>{
  if(raw!==old)writes.push({key,old,raw});
 };
 for(const [m,t] of entries(modules)){
  if(!selected.includes(m))continue;
  const details=[];
  for(const [f,v] of entries(t)){
   if(f==='plan'){parts[m]=v;details.push(v.log.length+' 次作答');continue}
   if(f==='evidence'){
    const p=(m==='upper'?upper:ev).preview(v);
    writes.push(...p.writes);details.push('新增 '+p.added+' 次作答');continue;
   }
   if(f==='cursors'){
    let n=0;
    for(const [id,x] of entries(v)){
     const k=keyOf(m,id),old=localStorage.getItem(k);if(old!==null)continue;
     queue(k,old,encode(k,x));n++;
    }
    if(n)details.push('补入 '+n+' 处位置');
    continue;
   }
   const key=paths[m][f],old=localStorage.getItem(key),a=old===null?null:decode(key,old);
   if(old!==null)validate(m,f,a);
   const next=mergeRegular(m,f,a,v);validate(m,f,next);
   // Ignore whitespace differences in local JSON when no key was added.
   const raw=encode(key,next);
   if(old===null||raw!==encode(key,decode(key,old)))queue(key,old,raw);
   if(m==='verbs')details.push(v.known.length+' 个记住');
   if(m==='n5'&&f==='record')details.push(keys(v).length+' 个词');
   if(m==='words')details.push(keys(v.cards).length+' 张复习卡');
   if(m==='groups'&&f==='course')details.push(keys(v.levels).length+' 个等级');
   if(m==='upper'&&f==='course')details.push(keys(v.marks).length+' 个自评');
  }
  rows.push(names[m]+(details.length?'：'+details.join('，'):''));
 }
 if(keys(parts).length){
  const old=localStorage.getItem(union),a=old===null?null:parse(old);if(a)validateUnion(a);
  const b=mergePlan(a,parts),raw=JSON.stringify(b);
  if(old===null||raw!==JSON.stringify(parse(old)))queue(union,old,raw);
 }
 check(new Set(writes.map(v=>v.key)).size===writes.length);
 return {writes,rows};
}
function apply(writes){
 const current=({key,old})=>localStorage.getItem(key)===old;
 if(!writes.every(current))return '记录已在其他页面更新。请重新选择文件，本次没有覆盖。';
 const done=[];
 try{
  for(const row of writes){
   if(!current(row))throw Error('changed');
   localStorage.setItem(row.key,row.raw);done.push(row);
   if(localStorage.getItem(row.key)!==row.raw)throw Error('changed');
  }
 }catch{
  let restored=true;
  for(const {key,old,raw} of done.reverse()){
   try{
    if(localStorage.getItem(key)!==raw){restored=false;continue}
    if(old===null)localStorage.removeItem(key);else localStorage.setItem(key,old);
    if(localStorage.getItem(key)!==old)restored=false;
   }catch{restored=false}
  }
  return restored?'没有完成合并，已保留原记录。请检查存储空间或关闭其他学习页。':'合并意外中断，部分记录可能有变化。请保留备份，刷新后核对。';
 }finally{
  ev.invalidate();window.dispatchEvent(new Event('biyori:merged'));
 }
 return '已合并所选记录。已有记录和未提交的输入未被覆盖。请刷新其他已打开的学习页。';
}
box.innerHTML='<p>只在本机读写。换设备或从旧站迁移时，先在原浏览器导出，再在这里选文件。旧版动词、N5、计划、进阶语法和小结文件也能分次导入。</p>'+
 '<fieldset><legend>选择备份或恢复范围</legend>'+entries(names).map(([m,label])=>'<label><input type="checkbox" checked value="'+m+'">'+label+'</label>').join('')+'</fieldset>'+
 '<p>文件可能含已提交的答案与错题。未提交的输入、本机语音设置和另一个网站的数据不会自动转移。</p>'+
 '<div class="controls"><button type="button" id="all-select">取消全选</button><button type="button" id="all-export">导出全部记录</button><button type="button" id="all-import">选择备份并预览</button>'+
 '<input type="file" accept=".json,application/json" id="all-file" hidden></div><p id="all-stamp"></p>'+
 '<p role="status" aria-live="polite" id="all-status"></p><div class="controls"><button type="button" id="all-apply" hidden>确认合并所选记录</button><button type="button" id="all-cancel" hidden>退出预览</button></div>';
const $=id=>document.getElementById('all-'+id),tick=[...box.querySelectorAll('input[type="checkbox"]')];
const scope=()=>tick.filter(e=>e.checked).map(e=>e.value),status=s=>{$('status').textContent=s};
let file=null,pending=null,serial=0;
function stampTime(){
 try{
  const at=Number(localStorage.getItem(stamp));
  $('stamp').textContent=at>0&&Number.isFinite(at)?'上次发起导出：'+new Date(at).toLocaleString('zh-CN')+'。请确认文件已保存。':'这台设备还没有整合备份记录。';
 }catch{$('stamp').textContent='暂时读不到本机备份时间。'}
}
function ui(){
 const chosen=scope(),all=tick.filter(e=>!e.disabled).every(e=>e.checked);
 $('select').textContent=all?'取消全选':'全选';
 $('export').textContent=chosen.length===tick.length?'导出全部记录':'导出所选记录';
 $('export').disabled=!chosen.length||!!file;
 $('apply').hidden=true;$('cancel').hidden=!file;pending=null;
 if(!file)return;
 if(!chosen.length)return status('请选择需要恢复的模块。');
 try{
  const result=plan(file,chosen);
  status('文件预览 · '+result.rows.length+' 个模块\n'+result.rows.join('\n')+
   (result.writes.length?'\n只补入缺失记录。已有进度、同一题记录和当前练习以本机为准。':'\n没有需要补入的记录；本机未改动。'));
  if(result.writes.length){pending=result.writes;$('apply').hidden=false}
 }catch{status('无法安全合并这份备份，请核对本机记录和文件格式。未改动学习进度。')}
}
function clear(){
 file=pending=null;serial++;
 for(const e of tick){e.disabled=false;e.checked=true}
 ui();
}
$('select').onclick=()=>{const next=tick.some(e=>!e.checked&&!e.disabled);for(const e of tick)e.checked=next&&!e.disabled;ui()};
for(const e of tick)e.onchange=ui;
$('export').onclick=()=>{
 try{
  const data=snapshot(scope());if(!keys(data.modules).length)return status('所选范围还没有可导出的学习记录。');
  const blob=new Blob([JSON.stringify(data)],{type:'application/json'});
  if(blob.size>limit)return status('文件较大，请分开勾选模块导出。');
  const a=document.createElement('a'),url=URL.createObjectURL(blob);
  a.href=url;a.download='动词日和-学习记录-'+ev.ymd()+'.json';a.hidden=true;box.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),15000);
  try{localStorage.setItem(stamp,String(data.createdAt));stampTime()}catch{/* A full storage area must not block the download. */}
  status('已生成 '+keys(data.modules).map(m=>names[m]).join('、')+' 的备份。请保存在只有你能访问的位置。');
 }catch{status('部分记录读不出来，未生成不完整的备份。请分别勾选模块重试。')}
};
$('import').onclick=()=>$('file').click();
$('file').onchange=async e=>{
 const f=e.target.files?.[0];if(!f)return;
 e.target.value='';const seq=++serial;
 const selected=scope(),prior=!!file;
 file=pending=null;$('apply').hidden=true;$('cancel').hidden=true;
 status('正在检查文件…');
 try{
  check(f.size>0&&f.size<=limit);
  const data=normalize(parse(await f.text()));
  if(seq!==serial)return;
  file=data;
  for(const e of tick){
   e.disabled=!has(file,e.value);
   e.checked=!e.disabled&&(prior||selected.includes(e.value));
  }
  ui();
 }catch{
  if(seq!==serial)return;
  clear();status('备份无法识别、内容不完整或文件过大。本机记录没有改动。');
 }
};
$('cancel').onclick=()=>{clear();status('已退出预览，没有修改记录。')};
$('apply').onclick=()=>{
 if(!pending||!file)return;
 const writes=pending;clear();
 try{status(apply(writes))}catch{status('暂时无法访问本机存储，请检查浏览器设置并保留备份。')}
};
stampTime();ui();
})();
