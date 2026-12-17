/* The data centre is a local, user-initiated transfer. Never enumerate
 * unrelated origin data or read live draft keys. File contents can never
 * choose an arbitrary storage key. Nothing is written during preview. */
(()=>{
'use strict';
const box=document.getElementById('all-data');
if(!box)return;
const ev=window.BiyoriEvidence,upper=window.BiyoriUpperTransfer,catalog=window.BiyoriLearningCatalog;
const names={verbs:'首页动词',n5:'N5 词汇与分组',n4:'N4 词汇与分组',lower:'N5 / N4 语法与 N5 搭配练习',words:'进阶词汇',upper:'N3 / N2 语法',groups:'分组语法',daily:'今日小结与用时',extra:'专题听写与新年词汇'};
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
 const readingSteps=['meaning','reverse','spelling','recall'];
 function round(r,slot){
  if(r===null)return true;
  if(!backupObject(r)||!slots[slot].includes(r.kind)||!stages.includes(r.phase)||
    !['ids','queue','audio','examples','missed'].every(k=>backupArray(r[k],advancedDeckSize,readyId))||!r.queue.length)return false;
  const all=new Set(r.ids)
  // Older progress has no readingProof. When present, validate the pending
  // rechecks exactly as the advanced player does before accepting a restore.
  const proof=r.readingProof;
  if(proof!==undefined){
   if(!backupObject(proof)||!backupMap(proof.pending,readingSteps.length,(phase,ids)=>
      readingSteps.includes(phase)&&backupArray(ids,r.ids.length,i=>all.has(i))&&ids.length>0)||
      !(proof.step===null||readingSteps.includes(proof.step)&&proof.step===r.phase&&has(proof.pending,proof.step)))return false;
   if(proof.step!==null){const targets=new Set(proof.pending[proof.step]);if(!r.queue.every(i=>targets.has(i)))return false}
  }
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
 const clock=v=>Number.isSafeInteger(v)&&v>=Date.UTC(2015,0,1)&&v<=Date.now()+86400000;
 const ledger=d.resolvedMistakes;
 const history=(ledger===undefined||backupMap(ledger,1500,(key,v)=>{
  const [i,mode,f]=key.split('_').map(Number),question={id:i,mode,f};
  return [i,mode,f].join('_')===key&&q(question)&&backupObject(v)&&clock(v.at)&&
   (v.missAt===null||clock(v.missAt)&&v.at>v.missAt);
 }))&&d.mistakes.every(q=>q.missAt===undefined||clock(q.missAt))&&
 (!b||((b.audioAid===undefined||typeof b.audioAid==='boolean')&&(b.assisted===undefined||backupInteger(b.assisted,b.items.length))));
 return d.version===1&&history&&['5','4','3','mix','again','star'].includes(d.pack)&&ids(d.again)&&ids(d.known)&&ids(d.stars)&&d.mistakes.every(q)&&Number.isFinite(d.rate)&&(!d.repeats||[1,2,3].includes(d.repeats))&&Object.values(d.days).every(Number.isInteger)&&[0,1,2,3,4].includes(p.mode)&&[3,5,10].includes(p.amount)&&typeof p.range==='string'&&typeof p.form==='string'&&s&&ids(s.list)&&Number.isInteger(s.idx)&&id(s.list[s.idx])&&s.answers&&(!b||(b.items.every(q)&&b.wrong.every(q)&&(!b.singleSpell||(b.singleSpell===true&&b.items.length===1&&b.items[0].mode===4&&!b.retry))&&(!b.singleMiss||(b.items[b.idx]?.mode===4&&typeof b.singleMiss==='string'))&&(!Object.hasOwn(b,'corrected')||(Number.isInteger(b.corrected)&&b.corrected>=0&&b.corrected<=b.items.length))&&Number.isInteger(b.score)&&Number.isInteger(b.idx)&&b.idx>=0&&b.idx<=b.items.length&&(!b.answer||['string','number'].includes(typeof b.answer.val))&&(b.idx===b.items.length||(b.items[b.idx].mode!==0||ids(b.choices))&&(b.items[b.idx].mode!==2||ids(b.picked)&&ids(b.order)))))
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
  Array.isArray(round)&&round.length<=673&&round.every(i=>nit(i,673))&&(p.pos.spellingAid===undefined||typeof p.pos.spellingAid==='boolean'));
}
function validDeferred(a){
 return (!has(a,'unheard')||a.phase==='context'&&arr(a.unheard,a.ids.length,i=>a.ids.includes(i))&&a.unheard.length>0)&&
  (!has(a,'contextDone')||a.phase==='dictation'&&a.contextDone===true);
}
function validN5ReadingProof(a){
  const proof=a.readingProof
  if(proof===undefined)return true
  const object=x=>!!x&&typeof x==='object'&&!Array.isArray(x)
  if(!object(proof)||Object.keys(proof).length!==2||!object(proof.pending)||
   Object.keys(proof.pending).some(p=>p!=='recall'))return false
  const ids=proof.pending.recall
  if(ids!==undefined&&(!Array.isArray(ids)||!ids.length||ids.length>a.ids.length||
   new Set(ids).size!==ids.length||!ids.every(i=>a.ids.includes(i))))return false
  if(proof.step===null)return !ids||['dictation','context'].includes(a.phase)||
   a.phase==='recall'&&ids.every(i=>!a.queue.includes(i))
  return proof.step==='recall'&&a.phase==='recall'&&!a.unheard&&!a.contextDone&&!!ids&&
   a.queue.length>0&&a.queue.every(i=>ids.includes(i))
 }
function validateN5Group(t){
 const ids=x=>arr(x,673,i=>nit(i,673));
 check(int(t.size,673,1)&&ids(t.done));
 const a=t.active;if(a===null)return;
 check(obj(a)&&ids(a.ids)&&a.ids.length&&ids(a.queue)&&ids(a.missed)&&
  (a.pick==null?a.ids.every(i=>!t.done.includes(i)):int(a.pick,Math.ceil(673/t.size),1)&&a.ids.length===Math.min(t.size,673-(a.pick-1)*t.size)&&a.ids.every(i=>Math.floor(i/t.size)+1===a.pick))&&
  [...a.queue,...a.missed].every(i=>a.ids.includes(i))&&[...phases,'ready'].includes(a.phase)&&nit(a.cursor,a.ids.length)&&
  validDeferred(a)&&validN5ReadingProof(a)&&(phases.slice(1).includes(a.phase)===!!a.queue.length));
}
function validateN5Book(t){
 check(dict(t,673,(id,o)=>numberKey(id,673)&&keys(o).length&&dict(o,64,(mode,r)=>
  ev.n5Task(+id,mode)?.task===mode&&obj(r)&&(!has(r,'presentation')||ev.n5PresentationOK(+id,mode,r.presentation))&&
  int(r.count,Number.MAX_SAFE_INTEGER,1)&&small(r.answer,256)&&stampOK(r.firstAt)&&stampOK(r.lastAt)&&
  r.firstAt<=r.lastAt&&(r.correctedAt===null||stampOK(r.correctedAt)&&r.correctedAt>=r.lastAt))));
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
const linked5=id=>typeof id==='string'&&id[0]==='a'&&numberKey(id.slice(1),673);
const wordId=id=>word4(id)||typeof id==='string'&&(id[0]==='a'&&numberKey(id.slice(1),673)||/^w[ぁ-ヿ一-龥々ーＡ-Ｚ０-９]{1,35}$/.test(id));
const point=id=>typeof id==='string'&&has(by,id);
function validN4ReadingProof(g){
 const proof=g.readingProof;
 if(proof===undefined)return true;
 if(!obj(proof)||!fieldList(proof,['step','pending'])||!has(proof,'step')||
  !obj(proof.pending)||!fieldList(proof.pending,['recall']))return false;
 const ids=proof.pending.recall;
 if(ids!==undefined&&(!arr(ids,g.ids.length,i=>g.ids.includes(i))||!ids.length))return false;
 if(proof.step===null)return !ids||phases.indexOf(g.phase)>=phases.indexOf('recall');
 return proof.step==='recall'&&g.phase==='recall'&&!g.unheard&&!g.contextDone&&
  !!ids&&g.queue.length>0&&g.queue.every(i=>ids.includes(i));
}
function validateUnion(t){
 const validCard=x=>obj(x)&&['born','read','last','due'].every(k=>!x[k]||dateOK(x[k]))&&['n','fail'].every(k=>x[k]==null||Number.isFinite(x[k]));
 check(dict(t.g,388,(id,v)=>point(id)&&validCard(v))&&dict(t.v,5000,(id,v)=>wordId(id)&&validCard(v)));
 const s=t.s;
 check(obj(s)&&['newG','newV','minutes','cap','known','review'].every(k=>int(s[k],2000,['known','review'].includes(k)?0:1))&&s.known+s.review<=100&&
  s.newV<=637&&s.newG<=388&&/^N[2345]$/.test(s.goal)&&dateOK(s.date)&&Array.isArray(s.gap)&&s.gap.length===5&&s.gap.every((v,i)=>int(v,365,(s.gap[i-1]||0)+1)));
 const done=t.n4Done??[],a=t.n4Group;
 check((t.n4Size==null||int(t.n4Size,637,1))&&arr(done,637,i=>word4(i)&&t.v[i]?.born));
 if(a!=null){
  check(obj(a)&&arr(a.ids,637,word4)&&a.ids.length&&(a.pick==null?a.ids.every(i=>!done.includes(i)):int(a.pick,Math.ceil(637/t.n4Size),1)&&a.ids.length===Math.min(t.n4Size,637-(a.pick-1)*t.n4Size))&&validDeferred(a)&&
   nit(a.cursor,a.ids.length)&&phases.includes(a.phase)&&[a.queue,a.missed].every(part=>arr(part,a.ids.length,id=>a.ids.includes(id)))&&
   (a.phase==='study'?!a.queue.length&&!a.missed.length:a.queue.length&&a.cursor===a.ids.length-1)&&validN4ReadingProof(a));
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
// Listening uses word|kana. Older bundled audio cards use word|numeric ID.
// Keep the exact key (no normalization/aliasing of two progress entries).
function validSpellingProgressId(id){
 if(typeof id!=='string'||id.length>201)return false;
 const pieces=id.split('|');if(pieces.length!==2)return false;
 const [word,reading]=pieces;
 const term=/^[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\u3099\u309Aー・]+$/u;
 const kana=/^[\p{Script=Hiragana}\p{Script=Katakana}\u3099\u309Aー・]+$/u;
 const japanese=/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;
 const kanaLetter=/[\p{Script=Hiragana}\p{Script=Katakana}]/u;
 return word.length<=100&&reading.length<=100&&term.test(word)&&japanese.test(word)&&
   (/^\d{1,15}$/.test(reading)||(kana.test(reading)&&kanaLetter.test(reading)));
}
function validate(m,f,v){
 if(f==='evidence')return m==='upper'?upper.inspect(v):m==='words'?ev.inspectWords(v):ev.inspect(v);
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
  case 'extra.spelling':check(dict(v,50000,(id,x)=>validSpellingProgressId(id)&&['miss','pass','known'].includes(x)));break;
  default:check(false);
 }
}
const extras={n4:['plan'],lower:['plan','cursors'],words:['evidence'],upper:['evidence','cursors'],daily:['evidence']};
function put(modules,m,f,v){
 check(has(names,m)&&(has(paths[m]||{},f)||extras[m]?.includes(f)));
 const t=clean(m,f,v);validate(m,f,t);
 (modules[m]??={})[f]=t;
}
const isRaw=k=>k===paths.groups.level||k===advanced+'last';
const decode=(k,raw)=>isRaw(k)?raw:parse(raw);
const encode=(k,x)=>isRaw(k)?x:JSON.stringify(x);
const keyOf=(m,id)=>(m==='upper'?advanced:studio)+id;
// A backup stores typed references, never raw launcher storage, URLs, or
// drafts. Reconstruct every reference from the selected module's own state.
// A submitted question may already have moved the queue before "Next".
const launcher='biyori.resume.v2',bookmarks=new WeakMap();
function localRoutes(raw){
 try{
  const x=parse(raw);
  if(x?.v===2&&Array.isArray(x.entries))return x.entries.slice(0,30).filter(r=>
   obj(r)&&typeof r.kind==='string'&&int(r.at,Date.now()+60000,1));
 }catch{}
 return [];
}
function route(m,x){
 if(!obj(x))return;
 const {kind,id,phase,lane,slot,level,group}=x;
 switch(kind){
  case 'n5-group':case 'n4-group':{
   const a=kind==='n5-group'?m.n5?.groups?.active:m.n4?.plan?.n4Group;
   if(a&&a.phase!=='ready'&&a.ids.includes(id)&&phases.includes(phase))
    return {kind,id:a.phase==='study'?a.ids[a.cursor]:a.queue[0],phase:a.phase};
   break;
  }
  case 'n5-card':{
   const p=m.n5?.position?.pos;
   if(p&&id===p.id&&id>=0&&!p.round.includes(id)&&(!p.filter||p.filter-1===(m.n5.record?.[id]?.s||0)||p.mode===1&&p.spellingAid===true))return {kind,id};
   break;
  }
  case 'n5-day':
   if(nit(id,673)&&m.n5?.daily?.cards[id]&&m.n5.record?.[id]?.date===m.n5.daily.cards[id].born)
    return {kind,id,review:x.review===true};
   break;
  case 'n5-retry':{
   const a=ev.n5Task(id,x.sub??phase);
   if(a?.phase===phase&&m.n5?.notebook?.[id]?.[a.task]?.correctedAt===null)
    return {kind,id,phase,...(x.sub?{sub:a.task}:{})};
   break;
  }
  case 'n4-card':case 'n4-spell':case 'n4-retry':{
   const p=m.n4?.plan;
   if(linked5(id)&&m.lower?.plan){
    if(kind==='n4-card'&&phase==='card'||kind==='n4-spell'&&['manual','dictate'].includes(phase))return {kind,id,phase};
    break;
   }
   if(!p||!word4(id))break;
   if(kind==='n4-retry'&&phases.slice(1).includes(phase)&&p.log.some(l=>l.err===id&&l.phase===phase&&!l.fixed))return {kind,id,phase};
   if(phase==='new'&&(p.n4Group?.ids.includes(id)||p.v[id]?.born))break;
   if(phase==='due'&&(!p.v[id]?.due||p.v[id].due>ev.ymd()||p.n4Group?.ids.includes(id)))break;
   if(kind==='n4-card'&&['card','new'].includes(phase)||kind==='n4-spell'&&['new','manual','dictate','due'].includes(phase))
    return {kind,id,phase};
   break;
  }
  case 'adv':{
   if(!['all','n2','n3','other'].includes(lane))break;
   const base=m.words?.cards;
   if(!base)break;
   const p=lane==='all'?base:base.lanes?.[lane];
   if(slot==='browse'){
    // Opening the first card in a level doesn't persist a lane yet. Its
    // default is the shared last word if in level, otherwise the first one.
    const inLane=i=>(catalog.tags[i]==='2'?'n2':catalog.tags[i]==='3'?'n3':'other')===lane;
    const last=p?.last??(inLane(base.last)?base.last:catalog.words.findIndex((_,i)=>inLane(i)));
    if(nit(id,advancedDeckSize)&&id===last&&(phase==='card'||phase==='spell'&&![1209,2706].includes(id)))
     return {kind,lane,slot,id,phase};
    break;
   }
   if(!p||!['active','drill','review'].includes(slot))break;
   const r=p[slot];
   if(r?.ids.includes(id)&&phases.includes(phase))return {kind,lane,slot,id:r.queue[0],phase:r.phase};
   break;
  }
  case 'upper':
   if(backupGrammarId(id)&&m.upper?.cursors?.[id]?.id===id)return {kind,id};
   break;
  case 'lower':
   if(point(id)&&m.lower?.cursors?.[id]?.queue?.length&&(!x.sub||x.sub==='line'))return {kind,id};
   break;
  case 'legacy':
   if(point(id)&&m.lower?.plan?.resume?.id===id)return {kind,id};
   break;
  case 'groups':{
   if(!backupLevels.includes(level))break;
   const s=m.groups?.course?.levels?.[level];
   if(typeof group==='string'&&s&&has(s.runs,group)&&s.runs[group].stage!=='done')return {kind,level,group};
   break;
  }
  case 'verb-quiz':{
   const q=m.verbs?.cards?.quiz;
   if(q?.items[q.idx])return {kind};
   break;
  }
  case 'verb-card':if(m.verbs?.cards?.session)return {kind};break;
  case 'season':if(phase==='read'&&nit(id,40)&&m.extra?.newyear?.i===id)return {kind,id,phase};break;
  case 'sentence':
   if(nit(id,140)&&(id<100?m.verbs?.cards:m.extra?.newyear)&&['read','write'].includes(phase))return {kind,id,phase};
   break;
 }
}
function safeRoutes(m,list){
 const out=[];
 if(Array.isArray(list))for(const x of list.slice(0,30)){
  const r=route(m,x);
  if(r&&!out.some(y=>y.kind===r.kind))out.push(r);
 }
 return out;
}
// Before bookmarks existed, many backups had a default shelf position
// alongside an unfinished session. Prefer real queues; use the last timestamp
// where available, and never treat a default verb card as recent progress.
function legacyRoute(m){
 const options=[];
 function offer(x,at=0){
  const r=route(m,x);if(r)options.push({r,at:int(at,Date.now()+60000)?at:0});
 }
 const five=m.n5?.groups?.active,four=m.n4?.plan?.n4Group;
 for(const [kind,a] of [['n5-group',five],['n4-group',four]])if(a){
  const id=a.phase==='study'?a.ids[a.cursor]:a.queue[0];
  let at=0;
  if(kind==='n5-group'){
   for(const i of a.ids)for(const item of Object.values(m.n5.notebook?.[i]||{}))
    at=Math.max(at,Date.parse(item.correctedAt||item.lastAt));
  }else for(const log of m.n4.plan.log)if(a.ids.includes(log.id))at=Math.max(at,log.time);
  offer({kind,id,phase:a.phase},at);
 }
 for(const kind of ['upper','lower']){
  const c=m[kind]?.cursors;
  if(c?.last)offer({kind,id:c.last},c[c.last]?.at);
  if(c)for(const [id,s] of entries(c))if(obj(s))offer({kind,id},s.at);
 }
 const l=m.lower?.plan;
 if(l?.resume)offer({kind:'legacy',id:l.resume.id},l.log.reduce((at,x)=>x.id===l.resume.id?Math.max(at,x.time):at,0));
 const g=m.groups?.course;
 if(g)for(const level of [m.groups.level,g.last,...keys(g.levels)]){
  const s=g.levels[level];if(s?.active)offer({kind:'groups',level,group:s.selected});
 }
 const a=m.words?.cards;
 if(a)for(const [lane,p] of entries({...a.lanes,all:a}))for(const slot of ['active','drill','review']){
  const r=p[slot];if(r)offer({kind:'adv',id:r.queue[0],phase:r.phase,lane,slot});
 }
 offer({kind:'verb-quiz'});
 if(!options.length){
  const s=m.verbs?.cards?.session;
  if(s&&(s.idx||s.done||keys(s.answers).length))offer({kind:'verb-card'});
  offer({kind:'n5-card',id:m.n5?.position?.pos.id});
 }
 return options.sort((a,b)=>b.at-a.at)[0]?.r;
}
function snapshot(selected){
 const modules={};
 for(const m of selected){
  for(const [f,k] of entries(paths[m]||{})){
   const raw=localStorage.getItem(k);if(raw!==null)put(modules,m,f,decode(k,raw));
  }
  if(m==='daily'){
   const data=ev.snapshot();if(keys(data.journals).length||keys(data.contexts).length)put(modules,m,'evidence',data);
  }
  // In all-data files the complete daily journal already carries these
  // events. Derive the words-only view on import rather than store it twice.
  if(m==='words'&&!selected.includes('daily')){
   const data=ev.projectWords();if(keys(data.journals).length)put(modules,m,'evidence',data);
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
 const resume=safeRoutes(modules,localRoutes(localStorage.getItem(launcher)));
 return {app:schema,version:1,createdAt:Date.now(),modules,...(resume.length?{resume}:{})};
}
const groupExportTime=new WeakMap();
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
 }else if(payload.deck==='biyori.advanced.v1'&&payload.count===advancedDeckSize){
  add('words','cards',payload.progress);
  if(has(payload,'evidence'))add('words','evidence',payload.evidence);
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
 if(payload.app===schema){
  bookmarks.set(modules,safeRoutes(modules,payload.resume));
  for(const part of [modules.n5?.groups,modules.n4?.plan])if(part)groupExportTime.set(part,payload.createdAt);
 }
 return modules;
}
// A merge is a union, never a restore-over-local. In particular, do not
// revive an old pending answer by replacing a local correction or draft.
const fromMissing=(a,b)=>{for(const [k,v] of entries(b))if(!has(a,k))a[k]=v;return a};
// A numbered group may intentionally repeat completed words. Suppress only
// an older, demonstrably continued first pass: exactly this ordered group
// was next in the same completion list (later groups do not undo it),
// the original answers are still
// present, and every queued item then passed that phase after this export.
// Ambiguous history, fresh replays and imports to an empty device are kept.
function finishedNumberedPass(a,b,size,done,active,proof){
 const g=b[active],at=groupExportTime.get(b),prior=b[done]||[];
 if(!at||!g.pick||!g.queue.length||a[size]!==b[size]||g.ids.some(id=>prior.includes(id))||
   JSON.stringify((a[done]||[]).slice(0,prior.length+g.ids.length))!==JSON.stringify([...prior,...g.ids]))return false;
 const ids=new Set(g.ids),matched=new Set(),left=new Set(g.queue);
 if(active==='active'){
  if(!proof?.selectedEvidence||!proof.journals)return false;
  const observed=proof.readJournals();if(!observed)return false;
  const saved=new Map(observed);
  for(const [key,rows] of entries(proof.journals)){
   const local=saved.get(key);
   for(const [i,row] of rows.entries())if(row[1]===6&&ids.has(row[2])){
    if(row[0]>at||JSON.stringify(local?.[i])!==JSON.stringify(row))return false;
    matched.add(row[2]);
   }
  }
  for(const [,rows] of observed)for(const r of rows){
   if(r[1]!==6||r[5]!==1||r[0]<=at)continue;
   const a=ev.n5Task(r[2],r[3]);
   if(a?.phase===g.phase&&(a.lane==='group'||a.lane==='legacy'))left.delete(r[2]);
  }
 }else{
  const history=x=>x.log.filter(r=>r.mode==='词汇'&&ids.has(r.id));
  const local=history(a),old=history(b);
  const passes=new Set();
  for(const r of local.slice(old.length))if(r.ok&&r.time>at){
   passes.add([r.id,r.phase,r.d].join('/'));
   if(r.phase===g.phase)left.delete(r.id);
  }
  for(const [i,row] of old.entries()){
   const here=local[i];
   if(!here||row.time>at)return false;
   if(JSON.stringify(here)!==JSON.stringify(row)){
    // Correcting this exact miss may have filled its one mutable field.
    if(row.fixed||row.ok!==false||row.err!==row.id||!dateOK(here.fixed)||
     !passes.has([row.id,row.phase,here.fixed].join('/'))||
     JSON.stringify({...here,fixed:row.fixed})!==JSON.stringify(row))return false;
   }
   matched.add(row.id);
  }
 }
 return matched.size===ids.size&&!left.size;
}
function joinGroup(a,b,size,done,active,proof){
 const x=a[active],y=b[active];
 const finished=!x&&y&&finishedNumberedPass(a,b,size,done,active,proof);
 const merged=join(a[done]||[],b[done]||[]).filter(i=>x?.pick||!x?.ids.includes(i));
 if(has(a,done)||has(b,done))a[done]=merged;
 if(!x&&y&&!finished&&(y.pick||!y.ids.some(i=>merged.includes(i)))&&(!a[size]||a[size]===b[size]))a[active]=y;
 if(!a[size]&&b[size])a[size]=b[size];
}
const passKey=(l,d=l.d)=>[l.id,l.phase,d].join('/');
const correctionPasses=log=>{
 const latest=new Map();
 for(const l of log)if(l.mode==='词汇'&&l.ok===true&&(word4(l.id)&&phases.indexOf(l.phase)>0||linked5(l.id)&&['spelling','dictation'].includes(l.phase))){
  const k=passKey(l);latest.set(k,Math.max(latest.get(k)??-1,l.time));
 }
 return latest;
};
function importCorrection(local,incoming,passes){
 if(!passes||local?.mode!=='词汇'||local.ok!==false||local.fixed||
    incoming?.ok!==false||local.err!==local.id||!incoming.fixed||incoming.fixed<local.d||
    !['id','mode','phase','kind','d','time','err','type','raw','val','ans'].every(k=>local[k]===incoming[k])||
    !(passes.get(passKey(incoming,incoming.fixed))>local.time))return local;
 // A dated flag and a later pass for this exact original error may supply
 // the missing correction. Do not revise any other local payload or card.
 return {...local,fixed:incoming.fixed};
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
  if(m==='lower'&&local)Object.assign(out.v,Study.linkedExtensions(out,v));
  fromMissing(out.v,v.v);
  // Old word logs already identify the phase, but share mode='词汇'.
  // Do not drop a spelling answer when a dictation has the same timestamp.
  const id=l=>JSON.stringify([l.time,l.id,l.mode,
   l.mode==='词汇'?phases.indexOf(l.phase):l.mode==='搭配'?[l.wordId,l.raw,l.ans,l.ok,l.val]:l.exerciseId||'',l.kind||'']);
  const known=new Map(out.log.map((l,i)=>[id(l),i]));
  const passes=correctionPasses(v.log);
  for(const l of v.log){
   const k=id(l),i=known.get(k);
   if(i===undefined){known.set(k,out.log.length);out.log.push(l)}
   else out.log[i]=importCorrection(out.log[i],l,passes);
  }
 }
 out.log.sort((a,b)=>a.time-b.time);
 if(has(parts,'lower'))ev.reconcileCollocations(out);
 validateUnion(out);
 return out;
}
const verbTicket=q=>[q.id,q.mode,q.f].join('_');
function legacyVerbCorrection(q,journals,observe){
 // Old wrongbook rows didn't carry a time. Treat an exact shared journal
 // prefix with a later unassisted retry of the same question as proof.
 const suffix='v'+q.mode+(q.f>=0?q.f:'');
 const match=r=>r[1]===4&&r[2]===q.id&&r[3]===suffix; // v1 verb evidence code
 for(const [segment,old] of entries(journals||{})){
  const miss=old.findLastIndex(r=>match(r)&&r[5]===2); // v1 incorrect
  if(miss<0)continue;
  const key='biyori.evidence.v1.'+segment,raw=observe(key);
  if(raw===null)continue;
  const local=parse(raw);
  // Validate the locally saved continuation with the same journal schema.
  ev.inspect({app:'biyori.learning-evidence',version:1,createdAt:Date.now(),journals:{[segment]:local},contexts:{}});
  if(local.length<=old.length||JSON.stringify(local.slice(0,old.length))!==JSON.stringify(old))continue;
  const follow=local.slice(old.length).filter(match).at(-1);
  if(follow?.[5]===1&&(follow[6]&16)!==0&&(follow[6]&4)===0)return true;
 }
 return false;
}
function joinVerbMistakes(a,b,journals,observe){
 const local=a.resolvedMistakes||{},incoming=b.resolvedMistakes||{};
 const proven=(q,done)=>q.missAt!==undefined&&done?.missAt===q.missAt&&done.at>q.missAt;
 // Never remove a currently pending local miss without its exact stable
 // timestamp. Old archives without evidence do not override local history.
 const pending=new Map(a.mistakes.filter(q=>!proven(q,incoming[verbTicket(q)])).map(q=>[verbTicket(q),q]));
 for(const q of b.mistakes){
  const id=verbTicket(q);
  if(proven(q,local[id])||q.missAt===undefined&&legacyVerbCorrection(q,journals,observe))continue;
  if(!pending.has(id))pending.set(id,q);
  else if(q.missAt!==undefined&&pending.get(id).missAt!==undefined&&q.missAt>pending.get(id).missAt)pending.set(id,q);
 }
 a.mistakes=[...pending.values()];
 const ledger={...local};
 for(const [id,proof] of entries(incoming))if(!ledger[id]||proof.at>ledger[id].at)ledger[id]=proof;
 if(keys(ledger).length)a.resolvedMistakes=ledger;
}
// A later mistake can reopen a note only along an observed journal chain.
// The source/id/mode is stable even before the exact suffix is checked.
const reopeningMode={meaning:1,reverse:2,spelling:3,recall:4,dictation:5,context:6};
function journalReopen(proof,source,id,mode,suffix){
 if(!proof.selectedEvidence||!proof.journals)return null;
 if(proof.reopeningHistory===undefined){
  const observed=proof.readJournals();
  const index=segments=>{
   const tickets=new Map();
   for(const [key,rs] of segments)rs.forEach((r,i)=>{
    if(![2,6,8].includes(r[1])||![1,2,3].includes(r[5]))return;
    const token=[r[1],r[2],r[4],...(r[1]===6?[r[3]]:[])].join('/');
    const rows=tickets.get(token)??[];
    rows.push({r,key,i,day:key.slice(0,10)});tickets.set(token,rows);
   });
   return tickets;
  };
  proof.reopeningHistory=observed?[index(observed),index(entries(proof.journals))]:null;
 }
 if(!proof.reopeningHistory)return null;
 const token=[source,id,mode,...(source===6?[suffix]:[])].join('/');
 const [before,after]=proof.reopeningHistory.map(m=>m.get(token));
 if(!before?.length||!after||after.length<=before.length)return null;
 const order=(a,b)=>a.r[0]-b.r[0]||a.key.localeCompare(b.key)||a.i-b.i;
 before.sort(order);after.sort(order);
 // The two snapshots must share the entire observed answer history for
 // this ticket, not just some older success in a different branch.
 if(before.some((e,i)=>e.key!==after[i].key||e.i!==after[i].i||
    JSON.stringify(e.r)!==JSON.stringify(after[i].r)))return null;
 if(after.some((e,i)=>i&&e.r[0]===after[i-1].r[0]&&e.key!==after[i-1].key))return null;
 const prior=before.at(-1),next=after.at(-1),later=after.slice(before.length),exercise=prior.r[3];
 if(prior.r[5]!==1||next.r[5]===1||next.r[0]<=prior.r[0]||
    (suffix!==undefined&&suffix!==exercise)||later.some(e=>e.r[3]!==exercise))return null;
 const lastMiss=before.findLast(e=>e.r[3]===exercise&&e.r[5]!==1);
 const lastCorrection=lastMiss&&before.findLast(e=>e.r[3]===exercise&&e.r[5]===1&&(e.r[6]&16)&&e.r[0]>lastMiss.r[0]);
 return {prior,next,lastMiss,lastCorrection,later};
}
const nearNoteStamp=(date,e)=>!!e&&date!==null&&Math.abs(Date.parse(date)-e.r[0])<=1000;
function reopenN5(local,incoming,id,phase,proof){
 if(!local.correctedAt||incoming.correctedAt!==null||incoming.firstAt!==local.firstAt||
    incoming.lastAt<=local.correctedAt)return false;
 const a=ev.n5Task(+id,phase);
 if(!a)return false;
 const chain=journalReopen(proof,6,+id,reopeningMode[a.phase],a.suffix);
 if(!chain||chain.next.r[5]!==2||chain.lastMiss?.r[5]!==2||
    !nearNoteStamp(local.lastAt,chain.lastMiss)||!nearNoteStamp(incoming.lastAt,chain.next)||
    !nearNoteStamp(local.correctedAt,chain.lastCorrection))return false;
 const newerMisses=chain.later.filter(e=>e.r[5]===2);
 return incoming.count===local.count+newerMisses.length;
}
function joinN5Notebook(a,b,proof){
 for(const [id,modes] of entries(b))for(const [mode,incoming] of entries(modes)){
  const book=a[id]??={},local=book[mode];
  if(!local){book[mode]=incoming;continue}
  const sameMistake=sameN5Mistake(local,incoming);
  const active=(proof.n5Calendar?.local?.cards[id]?.pending||{});
  const needsCalendar=Object.values(active).some(x=>x.task===mode&&x.at===local.lastAt);
  const calendarAgrees=!needsCalendar||proof.n5Calendar?.fixed.has(id+'/'+mode);
  // Backup creation time alone is not a correction. Only the same word,
  // drill and exact last incorrect attempt can be resolved by a dated pass.
  if(sameMistake&&calendarAgrees&&incoming.correctedAt&&(!local.correctedAt||incoming.correctedAt>local.correctedAt))
   book[mode]={...local,correctedAt:incoming.correctedAt};
  else if(reopenN5(local,incoming,id,mode,proof))book[mode]={...local,count:incoming.count,answer:incoming.answer,
   lastAt:incoming.lastAt,correctedAt:null};
 }
}
function sameN5Mistake(a,b){
 return !!a&&!!b&&a.firstAt===b.firstAt&&a.lastAt===b.lastAt&&a.count===b.count&&a.answer===b.answer&&a.presentation===b.presentation;
}
// The only existing calendar slot an import may change is a locally
// observed pending task whose exact archived note has since been corrected.
// Recompute from local progress; never copy a foreign review card over it.
function repairN5Calendar(local,other,previous,incoming){
 const repaired=new Map(),fixed=new Set();
 if(local&&other&&previous)for(const id of local.order){
  const x=local.cards[id],y=other.cards[id];
  if(!x.pending||x.due||!y||x.born!==y.born)continue;
  const n={...x,pending:{...x.pending}};
  const passes=Object.entries(x.pending).flatMap(([k,t])=>{
   const a=previous[id]?.[t.task],b=incoming[id]?.[t.task];
   return y[k]===3&&a?.correctedAt===null&&a.lastAt===t.at&&sameN5Mistake(a,b)&&b.correctedAt>a.lastAt?
    [{k,t,at:Date.parse(b.correctedAt)}]:[];
  }).sort((a,b)=>a.at-b.at);
  for(const {k,t,at} of passes){
   if(n.due)break;
   const near=at-Date.parse(y.last);
   const when=y.due&&near>=-14*3600000&&near<=36*3600000?y.last:ev.ymd(new Date(at));
   if(k==='s'&&y.hint)n.hint=true;
   Study.score(n,k,true,when);fixed.add(id+'/'+t.task);repaired.set(id,n);
  }
 }
 return {local,repaired,fixed};
}
// Exact existing advanced-dictation deck indices, paired with the
// word|kana storage keys (older numeric-only keys remain untouched).
const specialtySpellKeys=["促す|うながす","補う|おぎなう","検討する|けんとうする","応じる|おうじる","見直す|みなおす","省く|はぶく","備える|そなえる","取り戻す|とりもどす","示す|しめす","判断する|はんだんする","与える|あたえる","維持する|いじする","提案する|ていあんする","延期する|えんきする","賛成する|さんせいする","追い越す|おいこす","失う|うしなう","破る|やぶる","逃す|のがす","得る|える","落ち着く|おちつく","防ぐ|ふせぐ","避ける|さける","延ばす|のばす","加える|くわえる","雇う|やとう","悩む|なやむ","訪れる|おとずれる","現れる|あらわれる","恐れる|おそれる","傾く|かたむく","傷つく|きずつく","限る|かぎる","通す|とおす","合わせる|あわせる","書き込む|かきこむ","行う|おこなう","伸ばす|のばす","尋ねる|たずねる","解ける|とける"];
const journalPrefix='biyori.evidence.v1.';
const journalKeys=()=>Array.from({length:localStorage.length},(_,i)=>localStorage.key(i))
 .filter(k=>k?.startsWith(journalPrefix)).sort();
function mergeSpecialSpelling(a,b,proof){
 const {journals,readJournals,selectedEvidence}=proof;
 // A current 'known' marker has no comparable graded event. Leave it local.
 const binary=v=>v==='miss'||v==='pass';
 const ids=new Set(specialtySpellKeys.flatMap((k,i)=>binary(a[k])&&binary(b[k])&&a[k]!==b[k]?[3000+i]:[]));
 const matches=r=>Array.isArray(r)&&r[1]===8&&ids.has(r[2])&&r[3]==='listen'&&r[4]===3;
 if(ids.size&&selectedEvidence&&journals){
  const latest=new Map(), newest=(m,r,key,i)=>{
   if(!matches(r))return;
   const prev=m.get(r[2]);
   if(!prev||r[0]>prev.r[0]||r[0]===prev.r[0]&&prev.key===key&&i>prev.i)m.set(r[2],{r,key,i,ambiguous:prev?.r[0]===r[0]&&prev.ambiguous});
   else if(r[0]===prev.r[0]&&prev.key!==key)prev.ambiguous=true;
  }, corrections=new Map();
  const observed=readJournals();
  if(!observed)return fromMissing(a,b);
  for(const [key,rows] of observed)
   rows.forEach((r,i)=>newest(latest,r,key,i));
  for(const [key,rows] of entries(journals))rows.forEach((r,i)=>newest(corrections,r,key,i));
  for(const id of ids){
   const old=latest.get(id),next=corrections.get(id);
   if(!old||!next||old.ambiguous||next.ambiguous||!(next.r[0]>old.r[0]))continue;
   const grade=r=>r[5]===2?'miss':r[5]===1&&(r[6]&1)&&!(r[6]&12)?'pass':'';
   const k=specialtySpellKeys[id-3000];
   if(grade(old.r)!==a[k]||grade(next.r)!==b[k])continue;
   if(b[k]==='miss'){
    const reopen=journalReopen(proof,8,id,3,'listen');
    if(!reopen||reopen.next.r[5]!==2||reopen.next.r[7]!==7)continue;
   }
   // Follow the exact shared attempt in either direction. A later local
   // attempt or a legacy marker without evidence cannot be overwritten.
   const same=journals[old.key]?.[old.i];
   if(JSON.stringify(same)===JSON.stringify(old.r))a[k]=b[k];
  }
 }
 fromMissing(a,b);
}
// A legacy advanced note has no millisecond timestamp. Require both its
// complete mistake snapshot and the original graded event in a shared
// journal prefix before importing any later same-exercise correction.
const advancedPhases={meaning:'选义',reverse:'选词',spelling:'拼写',recall:'默写',dictation:'听写',context:'语境'};
const advancedModeCodes=new Map([[1,'选义'],[2,'选词'],[3,'拼写'],[4,'默写'],[5,'听写'],[6,'语境']]);
const noteTicket=(id,mode)=>id+'/'+mode;
function advancedProofs(meta){
 if(meta.advancedProofs)return meta.advancedProofs;
 const shared=new Map(),latest=new Map(),localMiss=new Map();
 const mark=(map,k,row)=>{
  const before=map.get(k);
  if(!before||row.at>before.at)map.set(k,row);
  else if(row.at===before.at){
   if(row.segment!==before.segment)before.ambiguous=true;
   else if(row.i>before.i)map.set(k,{...row,ambiguous:before.ambiguous});
  }
 };
 if(meta.wordJournals){
  const observed=meta.readWordJournals();
  if(!observed)return meta.advancedProofs=()=>false;
  for(const [segment,rows] of observed)
   rows.forEach(([at,source,id,suffix,code,result],i)=>{
    const mode=advancedModeCodes.get(code);
    if(source!==2||!mode||![2,3].includes(result))return;
    mark(localMiss,noteTicket(id,mode),{at,key:id+'.'+suffix,day:segment.slice(0,10),segment,i});
   });
  const originals=new Map(observed);
  for(const [segment,events] of entries(meta.wordJournals)){
   if(!events.some(r=>r[1]===2))continue; // compact v1 code for advanced words
   let prefix=0;
   const current=originals.get(segment)||[];
   while(prefix<events.length&&prefix<current.length&&
     JSON.stringify(current[prefix])===JSON.stringify(events[prefix]))prefix++;
   for(let i=0;i<events.length;i++){
    const [at,source,id,suffix,code,result,flags]=events[i];
    const mode=advancedModeCodes.get(code);
    if(source!==2||!mode||![1,2,3].includes(result))continue;
    const k=noteTicket(id,mode),row={at,key:id+'.'+suffix,day:segment.slice(0,10),segment,i,result,flags};
    mark(latest,k,row);
    if(i<prefix&&result!==1)mark(shared,k,row);
   }
  }
 }
 const canCorrect=(id,phase,date)=>{
  if(!has(advancedPhases,phase))return false;
  const k=noteTicket(id,advancedPhases[phase]),prior=shared.get(k),pass=latest.get(k),local=localMiss.get(k);
  return !!(prior&&local&&!prior.ambiguous&&!local.ambiguous&&!pass?.ambiguous&&prior.at===local.at&&prior.key===local.key&&prior.day===local.day&&prior.day===date&&prior.segment===local.segment&&prior.i===local.i&&
    pass?.result===1&&pass.key===prior.key&&pass.at>prior.at&&(pass.flags&16)!==0&&(pass.flags&8)===0);
 };
 return meta.advancedProofs=canCorrect;
}
function mergeRegular(m,f,a,b,proof){
 const {journals,observe}=proof;
 if(a===null)return b;
 if(f==='cursors'||f==='level'||f==='position')return a;
 switch(m+'.'+f){
  case 'verbs.cards':case 'extra.newyear':{
   backupRatings(a,b);
   for(const k of m==='verbs'?['stars']:['star','miss'])a[k]=join(a[k],b[k]);
   if(m==='verbs'){
    joinVerbMistakes(a,b,journals,observe);
    fromMissing(a.days,b.days);
   }
   break;
  }
  case 'extra.spelling':mergeSpecialSpelling(a,b,proof);break;
  case 'n5.daily':
   for(const id of b.order)if(!has(a.cards,id)){a.order.push(id);a.cards[id]=b.cards[id]}
   for(const [id,x] of proof.n5Calendar?.repaired??[])a.cards[id]=x;
   break;
  case 'n5.groups':joinGroup(a,b,'size','done','active',proof);break;
  case 'n5.notebook':joinN5Notebook(a,b,proof);break;
  case 'words.cards':
   fromMissing(a.seen,b.seen);fromMissing(a.cards,b.cards);
   if(b.lanes)fromMissing(a.lanes??={},b.lanes);
   for(const [id,item] of entries(b.notes))for(const [phase,incoming] of entries(item)){
    const notes=a.notes[id]??={},local=notes[phase];
    if(!local){notes[phase]=incoming;continue}
    if(!local.corrected&&incoming.corrected&&['count','last','date'].every(k=>local[k]===incoming[k])&&
       advancedProofs(proof)(id,phase,local.date))notes[phase]={...local,corrected:true};
    else if(local.corrected&&!incoming.corrected&&incoming.count>local.count&&
            incoming.date>=local.date&&has(reopeningMode,phase)){
     const advancedOnly=proof.advancedOnly??={journals:proof.wordJournals,readJournals:proof.readWordJournals,selectedEvidence:!!proof.wordJournals};
     const chain=journalReopen(advancedOnly,2,+id,reopeningMode[phase]);
     // The legacy word note has no timestamp. Require date and cumulative
     // miss count to agree with the shared original and new exact attempts.
     if(chain?.lastCorrection&&chain.lastMiss.day===local.date&&chain.next.day===incoming.date&&
        incoming.count===local.count+chain.later.filter(e=>e.r[5]!==1).length)
      notes[phase]={...local,count:incoming.count,last:incoming.last,date:incoming.date,corrected:false};
    }
   }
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
 const writes=[],parts={},rows=[],effective={},observed=new Map();
 const observe=key=>{
  if(!observed.has(key))observed.set(key,localStorage.getItem(key));
  return observed.get(key);
 };
 const dailySelected=selected.includes('daily')?modules.daily?.evidence:null;
 const wordsSelected=selected.includes('words')?(modules.words?.evidence||
   (modules.words&&modules.daily?.evidence?ev.projectWords(modules.daily.evidence):null)):null;
 const evidencePlan=dailySelected||wordsSelected?ev.preview(ev.joinWords(dailySelected,wordsSelected)):null;
 const wordScope=ev.joinWords(dailySelected,wordsSelected);
 let inspectedJournals=null, parsedJournals, parsedWordJournals;
 const journalData=journals=>({app:'biyori.learning-evidence',version:1,createdAt:Date.now(),journals,contexts:{}});
 const metadata={journals:dailySelected?.journals,selectedEvidence:!!dailySelected,
   wordJournals:wordScope?ev.projectWords(wordScope).journals:null,observe,readJournals(){
  if(parsedJournals!==undefined)return parsedJournals;
  inspectedJournals=journalKeys();
  try{
   const rows=inspectedJournals.map(k=>[k.slice(journalPrefix.length),parse(observe(k))]);
   ev.inspect(journalData(Object.fromEntries(rows)));
   return parsedJournals=rows;
  }catch{return parsedJournals=null}
 },readWordJournals(){
  if(parsedWordJournals!==undefined)return parsedWordJournals;
  const source=metadata.readJournals();
  return parsedWordJournals=source?entries(ev.projectWords(journalData(Object.fromEntries(source))).journals):null;
 }};
 if(selected.includes('n5')&&modules.n5?.notebook){
  const daily=observe(paths.n5.daily),book=observe(paths.n5.notebook);
  if(daily!==null)validate('n5','daily',parse(daily));
  if(book!==null)validate('n5','notebook',parse(book));
  metadata.n5Calendar=repairN5Calendar(daily===null?null:Study.load(parse(daily)),modules.n5.daily,
    book===null?null:parse(book),modules.n5.notebook);
 }
 if(evidencePlan){
  writes.push(...evidencePlan.writes);
  for(const [key,old] of evidencePlan.reads)observed.set(key,old);
 }

 const queue=(key,old,raw)=>{
  if(raw!==old)writes.push({key,old,raw});
 };
 for(const [m,t] of entries(modules)){
  if(!selected.includes(m))continue;
  const details=[],view=effective[m]={};
  for(const [f,v] of entries(t)){
   if(f==='plan'){
    parts[m]=v;details.push(v.log.length+' 次作答');
    const linked=m==='lower'&&v.log.filter(l=>l.mode==='词汇'&&linked5(l.id)).length;
    if(linked)details.push('其中 N5 搭配练习 '+linked+' 次');
    continue;
   }
   if(f==='evidence'){
    if(m==='upper'){
     const p=upper.preview(v);
     writes.push(...p.writes);for(const row of p.writes)observed.set(row.key,row.old);
     details.push('新增 '+p.added+' 次作答');
    }
    continue;
   }
   if(f==='cursors'){
    let n=0;view.cursors={};
    for(const [id,x] of entries(v)){
     const k=keyOf(m,id),old=observe(k);
     if(old!==null){
      try{const local=decode(k,old);validateCursor(m,id,local);view.cursors[id]=local}catch{}
      continue;
     }
     view.cursors[id]=x;
     queue(k,old,encode(k,x));n++;
    }
    if(n)details.push('补入 '+n+' 处位置');
    continue;
   }
   const key=paths[m][f],old=observe(key),a=old===null?null:decode(key,old);
   if(old!==null)validate(m,f,a);
   const next=mergeRegular(m,f,a,v,metadata);validate(m,f,next);view[f]=next;
   // Ignore whitespace differences in local JSON when no key was added.
   const raw=encode(key,next);
   if(old===null||raw!==encode(key,decode(key,old)))queue(key,old,raw);
   if(m==='verbs')details.push(v.known.length+' 个记住');
   if(m==='n5'&&f==='record')details.push(keys(v).length+' 个词');
   if(m==='words')details.push(keys(v.cards).length+' 张复习卡');
   if(m==='groups'&&f==='course')details.push(keys(v.levels).length+' 个等级');
   if(m==='upper'&&f==='course')details.push(keys(v.marks).length+' 个自评');
  }
  if(evidencePlan&&(dailySelected?m==='daily':m==='words'))details.push('新增 '+evidencePlan.added+' 条学习记录');
  rows.push(names[m]+(details.length?'：'+details.join('，'):''));
 }
 if(keys(parts).length){
  const old=observe(union),a=old===null?null:parse(old);if(a)validateUnion(a);
  const b=mergePlan(a,parts),raw=JSON.stringify(b),split=splitUnion(b);
  for(const m of keys(parts))effective[m].plan=split[m];
  if(old===null||raw!==JSON.stringify(parse(old)))queue(union,old,raw);
 }
 // Use only selected, successfully merged progress. The same transaction
 // and cross-tab checks cover the launcher; duplicate imports do not bump it.
 const prior=observe(launcher);
 if(!localRoutes(prior).length){
  const next=safeRoutes(effective,bookmarks.get(modules));
  if(!next.length){
   const fallback=legacyRoute(effective);
   if(fallback)next.push(fallback);
  }
  if(next.length){
   const at=Date.now();
   queue(launcher,prior,JSON.stringify({v:2,entries:next.map((r,i)=>({...r,at:at-i}))}));
  }
 }
 check(new Set(writes.map(v=>v.key)).size===writes.length);
 return {writes,rows,observed,inspectedJournals};
}
function apply({writes,observed,inspectedJournals}){
 const current=({key,old})=>localStorage.getItem(key)===old;
 if(inspectedJournals&&JSON.stringify(inspectedJournals)!==JSON.stringify(journalKeys())||
    [...observed].some(([key,old])=>localStorage.getItem(key)!==old)||!writes.every(current))return '记录已在其他页面更新。请重新选择文件，本次没有覆盖。';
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
 '<p>普通 N5 词库与「搭配与语法」分开记录。后者的拼写、听写、错题与排期随「N5 / N4 语法与 N5 搭配练习」备份。单独选择「进阶词汇」也会保留该词库的作答和语境记录。</p>'+
 '<p>文件可能含已提交的答案与错题。新设备会尝试恢复首页续学位置。未提交的输入不随备份转移；另一个网站需在原网站导出后再导入。</p>'+
 '<p>动词练习的语速、重复次数、自动播放，以及 N5 词库的自动朗读选项，会随对应模块迁移。全站朗读倍速和设备安装的日语语音不会迁移。</p>'+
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
   (result.writes.length?'\n只补入缺失记录、可核对的订正和同源续练的 N5 搭配排期。其它已有进度和当前练习以本机为准。':'\n没有需要补入的记录；本机未改动。'));
  if(result.writes.length){pending=result;$('apply').hidden=false}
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
$('apply').onclick=async()=>{
 if(!pending||!file)return;
 const confirmation=pending;clear();$('apply').disabled=true;
 try{status(await BiyoriStudyWrite.run(()=>apply(confirmation)))}
 catch{status('暂时无法安全访问本机存储，请检查浏览器设置并保留备份。')}
 finally{$('apply').disabled=false}
};
stampTime();ui();
})();
