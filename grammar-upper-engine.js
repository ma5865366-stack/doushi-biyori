/* 動詞日和 · 进阶语法场景
 * A separate, bounded practice ledger. All text, readings and targets are
 * resolved from the shipped course by stable ID, never from a backup, hash,
 * a saved screen, or the learner's previous answer. No legacy mark is reset.
 */
(function(root){
'use strict';
const C=root.BiyoriGrammarContext;
if(!C)return;
const prefix='biyori.grammar.upper.v1.',defer='biyori.grammar.defer.v1.';
const bands=['foundation','bridge','jlpt'],titles=['基础场景','进阶场景','JLPT 风格 · 自编题'];
const modeNames=['日译中','排序','拼写','造句'],uiMode=['读懂句意','还原句子','补全词组','独立造句'];
const validID=/^N[23]-\d\d-\d\d$/, validKey=/^N[23]-\d\d-\d\d\.[a-z0-9]{1,8}$/;
const array=x=>Array.isArray(x)?x:[], integer=Number.isSafeInteger;
const validDay=x=>typeof x==='string'&&/^\d{4}-\d\d-\d\d$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
const pad=n=>String(n).padStart(2,'0');
function day(offset=0,ts=Date.now()){
 const d=new Date(ts);d.setDate(d.getDate()+offset);
 return [d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-');
}
const html=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[x]);
const get=k=>{try{return root.localStorage.getItem(k)}catch{return null}};
const parse=raw=>{try{return JSON.parse(raw)}catch{return null}};
const optional=(fn,d)=>{try{return fn()??d}catch{return d}};
const matches=(id,key)=>typeof key==='string'&&validKey.test(key)&&key.startsWith(id+'.');
const fit=()=>root.BiyoriGrammarLearnerFit;
function rows(id){
 if(!validID.test(id))return [];
 const map=new Map();
 for(const table of [root.BiyoriGrammarUpperN3A,root.BiyoriGrammarUpperN2A,root.BiyoriGrammarUpperN2B,root.BiyoriGrammarUpperTail]){
  if(!table||!Object.hasOwn(table,id))continue;
  for(const row of array(table[id])){
   const c=C.card(id,row);
   if(!c||!bands.includes(row.band)||c.at!==row.answerStart||row.chunks?.join?.('')!==c.ja||
      c.chunks.length<2||new Set(c.chunks).size<2||map.has(c.key))continue;
   const readings=[];let from=0;
   for(const pair of array(row.ruby)){
    if(!Array.isArray(pair)||typeof pair[0]!=='string'||!pair[0]||typeof pair[1]!=='string'||!/^[ぁ-ゖァ-ヶーゝゞヽヾ]+$/.test(pair[1]))continue;
    const pos=c.ja.indexOf(pair[0],from);
    if(pos<0)continue;
    readings.push([pair[0],pair[1],pos]);from=pos+pair[0].length;
   }
   const contextualGloss=root.BiyoriContextHints?.contextualGloss;
   const words=contextualGloss?c.words.map(item=>{
    if(!Array.isArray(item))return item;
    const [w,k,z]=item,gloss=contextualGloss(c,w,k,z);
    return gloss===z?item:[w,k,gloss,...item.slice(3)];
   }):c.words;
   map.set(c.key,{...c,band:row.band,level:id.slice(0,2),readings:C.readingsFor({...c,readings}),answerStart:c.at,words});
  }
 }
 return [...map.values()];
}
const bankFor=r=>rows(r.id).filter(c=>C.clean(c.ja)!==C.clean(r.ja)&&C.clean(c.zh)!==C.clean(r.zh));
const available=r=>!!r&&r.id?.startsWith(r.level+'-')&&new Set(bankFor(r).filter(c=>c.band==='foundation').map(c=>c.scene)).size>=7;
const locate=(r,key)=>bankFor(r).find(c=>c.key===key);
function render(c,highlight=false){
 // Keep readings aligned by occurrence (the same kanji may occur twice
 // with different readings), and never detach a kana from its base text.
 let markA=c.at,markB=c.at+c.answer.length;
 for(const [word,,i] of c.readings){
  if(i<markA&&markA<i+word.length)markA=i;
  if(i<markB&&markB<i+word.length)markB=i+word.length;
 }
 function part(lo,hi){
  let p=lo,out='';
  for(const [word,kana,i] of c.readings){
   if(i<p||i+word.length>hi)continue;
   out+=html(c.ja.slice(p,i))+'<ruby>'+html(word)+'<rt>'+html(kana)+'</rt></ruby>';p=i+word.length;
  }
  return out+html(c.ja.slice(p,hi));
 }
 if(!highlight)return part(0,c.ja.length);
 return part(0,markA)+'<strong class="gu-target">'+part(markA,markB)+'</strong>'+part(markB,c.ja.length);
}
function gap(c){
 const g=C.gap(c,true);
 if(!g)return null;
 // Paired forms (e.g. ～にしろ…～にしろ) must not leave the
 // second instance visible while asking for the first.
 if(C.clean(c.answer).length>1&&(g.head.includes(c.answer)||g.tail.includes(c.answer))){
  const start=Math.min(g.head.length,c.ja.indexOf(c.answer));
  const end=Math.max(g.head.length+g.answer.length,c.ja.lastIndexOf(c.answer)+c.answer.length);
  return {head:c.ja.slice(0,start),answer:c.ja.slice(start,end),tail:c.ja.slice(end)};
 }
 // If the target is a standalone particle/connector in its own chunk,
 // require the neighbouring word too, preserving actual punctuation.
 if((C.clean(g.answer)===C.clean(c.answer)&&C.clean(g.answer).length<4)||C.clean(g.answer).length<2){
  const targetA=g.head.length,targetB=targetA+g.answer.length;
  let from=0,before=-1,after=-1;
  for(const token of c.chunks){
   const i=c.ja.indexOf(token,from);if(i<0)continue;
   const j=i+token.length;
   if(j<=targetA)before=i;
   if(i>=targetB&&after===-1)after=j;
   from=j;
  }
  const a=before>=0?before:targetA,b=before===-1&&after>=0?after:targetB;
  if((a>0||C.clean(c.ja.slice(b)))&&b-a>1)return {head:c.ja.slice(0,a),answer:c.ja.slice(a,b),tail:c.ja.slice(b)};
 }
 return g;
}
function cues(c,hidden=[]){
 const hide=[c.answer,...hidden].filter(Boolean);
 const picked=optional(()=>fit()?.hints(c,{id:c.id,level:c.level,limit:5,hidden:hide}),[]);
 return C.shuffle(array(picked).filter(([w,k,z])=>w&&k&&z&&hide.every(h=>C.hintSafe(c,h,w,k,c.readings))),c.key+'-hints');
}
const compositionFunctionWords=new Set(['私','わたし','わたくし','わたしは','わたしが','わたしの','が','は','を','に','で','と','へ','も','の','や','か','から','まで','より','だけ','しか','さえ','こそ','すら']);
function compositionCues(c,g=null){
 // The default composition bank is part of the prompt, not a scoring aid.
 // Keep the deliberately narrower blank-mode hints and their score rules.
 if(!g){
  const complete=root.BiyoriComposeWords?.get(c);
  if(complete?.length)return complete;
 }
 const curated=root.BiyoriContextHints?.select?.(c)?.map(x=>x.a)||[];
 const extra=g?root.BiyoriContextHints?.cloze?.(c,g):null;
 const seen=new Set();
 const entries=C.shuffle([...(curated.length?curated:cues(c)),...(extra?.inside||[]),...(extra?.visible||[])].filter(([w,k,z])=>{
  if(!w||!k||!z||compositionFunctionWords.has(C.clean(w))||compositionFunctionWords.has(C.clean(k))||
     !C.hintSafe(c,g?.answer||c.ja,w,k,c.readings))return false;
  const key=w+'|'+k;if(seen.has(key))return false;seen.add(key);return true;
 }),c.key+'-compose-cues');
 const positions=entries.map(([w,k])=>{const i=c.ja.indexOf(w);return i<0?c.ja.indexOf(k):i});
 if(entries.length>1&&positions.every((at,i)=>at>=0&&(!i||at>positions[i-1])))entries.push(entries.shift());
 return entries;
}
function compositionBank(c,g=null){
 const complete=!g&&root.BiyoriComposeWords?.get(c),words=complete?.length?complete:compositionCues(c,g);
 if(!words.length)return '';
 const list='<ul class="compose-bank">'+words.map(([w,k,z,pos])=>'<li><b lang="ja">'+(complete?.length?html(w):w===k?html(w):'<ruby>'+html(w)+'<rt>'+html(k)+'</rt></ruby>')+'</b>'+
  (complete?.length?'<small class="grammar-wordbank-kana" lang="ja">'+html(k)+'</small>':'')+
  '<small>'+html(z)+(pos?' · '+html(pos):'')+'</small></li>').join('')+'</ul>';
 return complete?.length?'<section class="gu-hints gu-compose-bank compose-reference" aria-label="词汇库"><strong>词汇库</strong><small>原形 · 已打乱</small>'+list+'</section>':
  '<details class="gu-hints gu-compose-bank compose-reference" open><summary>词汇库 <small>原形 · 已打乱，可收起</small></summary>'+list+'</details>';
}
// Accept a bounded set of attested register pairs only at sentence end,
// outside the marked grammar. Never infer a Japanese stem by chopping
// off a kana, nor silently "correct" an unlisted free translation.
const registers=[
 ['ている','ています'],['でいる','でいます'],['ていた','ていました'],['でいた','でいました'],
 ['ていない','ていません'],['でいない','でいません'],['ていなかった','ていませんでした'],
 ['でいなかった','でいませんでした'],['なった','なりました'],['なる','なります'],
 ...['勉強','練習','仕事を','運動','説明','紹介','予約','用意','確認','連絡','掃除','料理','整理','出発','準備'].flatMap(n=>[
  [n+'した',n+'しました'],[n+'する',n+'します'],[n+'しなかった',n+'しませんでした'],[n+'しない',n+'しません']]),
 ['行った','行きました'],['行く','行きます'],['帰った','帰りました'],['帰る','帰ります'],
 ['来た','来ました'],['来る','来ます'],['読んだ','読みました'],['読む','読みます'],
 ['聞いた','聞きました'],['聞く','聞きます'],['食べた','食べました'],['食べる','食べます'],
 ['話した','話しました'],['話す','話します'],['開いた','開きました'],['書いた','書きました'],
 ['歩いた','歩きました'],['休んだ','休みました'],['見た','見ました'],['見る','見ます'],
 ['会った','会いました'],['思った','思いました'],['思う','思います'],['分かった','分かりました'],
 ['買った','買いました'],['着いた','着きました'],['使った','使いました'],['作った','作りました'],
 ['始まった','始まりました'],['終わった','終わりました'],['決まった','決まりました'],
 ['戻った','戻りました'],['頼んだ','頼みました'],['飲んだ','飲みました'],['出た','出ました'],
 ['降った','降りました'],['待った','待ちました'],['困った','困りました'],['寝た','寝ました'],
 ['良かった','良かったです'],['よかった','よかったです'],['楽しい','楽しいです'],
 ['忙しい','忙しいです'],['難しい','難しいです'],['いい','いいです'],['おいしい','おいしいです']
].sort((a,b)=>Math.max(b[0].length,b[1].length)-Math.max(a[0].length,a[1].length));
function equivalent(c,value){
 const source=c.ja.replace(/[。！？!?]+$/,''),boundary=c.at+c.answer.length;
 const spans=root.BiyoriContextReadings?.atomic?.(c.readings)||c.readings;
 const candidates=new Map([[source,spans]]);
 if(c.band!=='jlpt'&&!/[「『]/.test(source)){
  for(const [plain,polite] of registers){
   const suffix=source.endsWith(plain)?plain:source.endsWith(polite)?polite:'';
   if(!suffix||source.length-suffix.length<boundary)continue;
   // Prefer the complete ending over a shorter embedded suffix.
   const at=source.length-suffix.length;
   // 行った can be 行う (conducted), not 行く (went). 来 changes
   // reading between 来る and 来ます; the ending alone is insufficient.
   const conducted=plain==='行った'&&spans.some(([w,k,i])=>i===at&&w==='行'&&k==='おこな');
   const next=source.slice(0,at)+(conducted?'行いました':suffix===plain?polite:plain);
   const aligned=spans.map(([w,k,i])=>i===at&&w==='来'?[w,next.endsWith('来る')?'く':'き',i]:[w,k,i]);
   candidates.set(next,aligned);break;
  }
 }
 for(const [text,aligned] of [...candidates]){
  const m=/(?:^|、)(私は)/.exec(text);
  if(!m)continue;
  const start=m.index+m[0].length-2;
  if(start>=boundary||start+2<=c.at){
   const next=text.slice(0,start)+text.slice(start+2);
   const shifted=aligned.filter(([, ,i])=>i<start||i>=start+2).map(([w,k,i])=>[w,k,i<start?i:i-2]);
   candidates.set(next,shifted);
  }
 }
 return [...candidates].some(([text,pairs])=>C.spell(value,text,pairs));
}
function judge(c,value,{composition=false}={}){
 const simple=C.judge(c,value,{readings:c.readings,fixed:true,allowPredicate:true,
  ...(composition?{composition:true,compositionFixed:c.band==='jlpt'}:{})});
 if(simple!=='compare')return simple;
 if(equivalent(c,value))return 'ok';
 if(c.band!=='jlpt'&&!/[「『]/.test(c.ja)&&root.BiyoriGrammarOrder?.references?.(c)?.some(other=>equivalent(other,value)))return 'ok';
 return C.polarityIssue?.(c,value)?'wrong':'compare';
}
function gapCorrect(c,value){
 return C.gapJudge(c,value,gap(c),{readings:c.readings,judgeWhole:ref=>judge(c,ref)})==='ok';
}
const isEvent=(x,id)=>x?.kind==='grammar'&&x.id===id&&x.level===id.slice(0,2)&&matches(id,x.exerciseId)&&bands.includes(x.band)&&
 ['studio','grammar-group'].includes(x.source)&&modeNames.includes(x.mode)&&integer(x.at)&&x.at>0&&x.at<=Date.now()+60000&&validDay(x.day)&&
 ['correct','incorrect','skip','reveal','self'].includes(x.result)&&x.ok===(x.result==='correct'?true:x.result==='incorrect'?false:null)&&
 [x.independent,x.fresh,x.repeat,x.hint,x.revealed].every(v=>typeof v==='boolean')&&
 (!x.independent||(x.ok===true&&x.fresh&&!x.repeat&&!x.hint&&!x.revealed));
function record(id,strict=false,raw=get(prefix+'record.'+id)){
 const x=parse(raw);
 if(x?.v===1&&x.id===id&&x.level===id.slice(0,2)&&Array.isArray(x.events)&&x.events.length<=36&&x.events.every(e=>isEvent(e,id))
 &&Array.isArray(x.seen)&&x.seen.length<=24&&x.seen.every(v=>matches(id,v))&&(x.dueAt===''||validDay(x.dueAt))&&[0,1,3,7,14,30].includes(x.stage))return x;
 if(raw!==null&&strict)throw new Error('场景记录暂时读不出来，旧记录没有被覆盖。');
 return {v:1,id,level:id.slice(0,2),seen:[],events:[],stage:0,dueAt:''};
}
// localStorage has no multi-key transaction. Check the intended old
// value immediately before each write, and roll back in reverse order only
// while the bytes are still ours. Never restore over another tab's edit.
function commit(changes){
 const written=[];
 try{
  for(const [k,value,expected] of changes){
   if(root.localStorage.getItem(k)!==expected)throw new Error('stale');
   if(value===expected)continue;
   if(value===null)root.localStorage.removeItem(k);
   else root.localStorage.setItem(k,value);
   written.push([k,value,expected]);
  }
 }catch(err){
  for(const [k,value,expected] of written.reverse()){
   try{
    if(root.localStorage.getItem(k)!==value)continue;
    if(expected===null)root.localStorage.removeItem(k);
    else root.localStorage.setItem(k,expected);
   }catch{/* Storage may have been disabled mid-write. Do not discard a newer value. */}
  }
  throw err;
 }
}
function markSeen(id,keys){
 try{
  const k=prefix+'record.'+id,expected=get(k),x=record(id,true,expected),seen=x.seen.slice();
  for(const k of keys){if(!matches(id,k))continue;const at=seen.indexOf(k);if(at!==-1)seen.splice(at,1);seen.push(k)}
  x.seen=seen.slice(-24);
  commit([[k,JSON.stringify(x),expected]]);return true;
 }catch{return false}
}
function eventFor(c,props){
 const at=Date.now(),result=props.result,ok=result==='correct'?true:result==='incorrect'?false:null;
 const hint=!!props.hint,repeat=!!props.repeat||!props.fresh,fresh=!!props.fresh&&!repeat;
 const revealed=!!props.revealed||['skip','reveal','self'].includes(result);
 const event={kind:'grammar',id:c.id,level:c.level,exerciseId:c.key,band:c.band,at,day:day(0,at),
  source:props.source||'studio',mode:props.mode,result,ok,hint,fresh,repeat,revealed,
  independent:ok===true&&fresh&&!hint&&!revealed,errorType:props.errorType||''};
 return root.BiyoriEvidence?.withGrammarReviewPlan?.(event)||event;
}
const weak=e=>e.result!=='self'&&(e.ok!==true||e.hint||e.revealed);
function eventChanges(c,e){
 const id=c.id,k=prefix+'record.'+id,expected=get(k),x=record(id,true,expected),today=day();
 if(!isEvent(e,id))throw new Error('题目记录无效。');
 // A later correction is an additional attempt; never replace the miss
 // with a success or hide it merely because another task passed today.
 if(!x.events.some(other=>other.exerciseId===e.exerciseId&&other.source===e.source&&other.mode===e.mode&&other.at===e.at&&other.result===e.result))
  x.events=[...x.events,e].slice(-36);
 x.seen=[...x.seen.filter(k=>k!==c.key),c.key].slice(-24);
 const needsPractice=x.events.some(y=>y.day===today&&weak(y));
 // This record only retains the last 36 attempts. A voluntary early pass
 // must not replay them into a different already-scheduled date or stage.
 if(e.result==='self'||!weak(e)&&x.dueAt>today)
  return {changes:[[k,JSON.stringify(x),expected]],dueAt:x.dueAt};
 const profile=root.BiyoriEvidence?.summarize?.(x.events,today);
 if(profile?.dueAt){
  x.stage=profile.stage;x.dueAt=profile.dueAt;
 }else if(needsPractice||!x.dueAt){
  x.stage=1;x.dueAt=day(1);
 }else if(x.dueAt<=today){
  const steps=[0,1,3,7,14,30];
  x.stage=steps[Math.min(steps.indexOf(x.stage)+1,steps.length-1)];
  x.dueAt=day(x.stage);
 }
 const changes=[[k,JSON.stringify(x),expected]];
 if(needsPractice)changes.push([defer+id,day(1),get(defer+id)]);
 return {changes,dueAt:x.dueAt};
}
function gradeGroup(c,props){
 try{commit(eventChanges(c,eventFor(c,{...props,source:'grammar-group'})).changes);return true}catch{return false}
}
function plan(r,seed=Date.now(),requested,manual=false){
 const {id,level}=r;
 if(!available(r))return null;
 const rec=record(id),events=rec.events,recent=rec.seen;
 // Manual practice only chooses examples for this round. Automatic selection,
 // scheduled reviews and proficiency evidence retain their usual prerequisites.
 const band=manual&&bands.includes(requested)?requested:optional(()=>fit()?.band(level,id,requested,events),'foundation');
 const ceiling=bands.indexOf(band),rows=C.shuffle(bankFor(r).filter(c=>bands.indexOf(c.band)<=ceiling),seed);
 const ranked=optional(()=>fit()?.rank(rows,{id,level,events,band,recent}),[]);
 const pool=[...new Set([...array(ranked).filter(c=>rows.includes(c)),...rows])];
 const taken=new Set(),scenes=new Set(),keys=Array(5);
 function take({target='',can=()=>true,lecture=false}={}){
  let best=null,high=-Infinity;
  for(const [i,c] of pool.entries()){
   if(taken.has(c.key)||scenes.has(c.scene)||!can(c))continue;
   const familiar=recent.indexOf(c.key);
   let score=(pool.length-i)*4;
   // Active exercises take new contexts first. Reuse old contexts for
   // explanation before spending a genuinely unseen example.
   if(familiar===-1)score+=lecture?-180:180;
   else score-=familiar*7;
   if(target===c.band)score+=manual?1200:400;
   if(lecture&&c.band!=='foundation')score-=900;
   if(score>high){best=c;high=score}
  }
  if(!best)return null;
  taken.add(best.key);scenes.add(best.scene);return best.key;
 }
 // Always use one phrase and one full output; when ready, make these
 // two exercises (not the explanations) the next difficulty level.
 const fitPhrase=c=>{const g=gap(c);return g&&C.clean(g.answer).length>1&&C.clean(g.head+g.tail).length>0};
 keys[2]=take({target:band,can:fitPhrase});keys[3]=take({target:band});
 const warmup=manual&&band==='jlpt'?'bridge':'';
 keys[1]=take({target:warmup});keys[0]=take({target:warmup});
 keys[4]=take({target:'foundation',can:fitPhrase})||take();
 const intro=[take({lecture:true}),take({lecture:true})];
 if([...keys,...intro].some(k=>!k))return null;
 return {v:1,id,level,seed:Number(seed)>>>0,at:Date.now(),keys,intro,band,
  fresh:keys.map(k=>!recent.includes(k)),limit:4,index:0,started:false,bonus:2,hinted:false,
  picks:[],outcomes:[]};
}
function forGroup(r){
 const p=plan(r);if(!p)return null;
 return {learn:p.intro[0],fill:p.keys[2],compose:p.keys[3],newFill:p.fresh[2],newCompose:p.fresh[3]};
}
function validSession(r,s){
 const all=new Set(bankFor(r).map(c=>c.key));
 const ix=n=>integer(n)&&n>=0;
 return s?.v===1&&s.id===r.id&&s.level===r.level&&bands.includes(s.band)&&integer(s.at)&&s.at>0&&integer(s.seed)&&
  Array.isArray(s.keys)&&s.keys.length===5&&Array.isArray(s.intro)&&s.intro.length===2&&
  new Set([...s.keys,...s.intro]).size===7&&[...s.keys,...s.intro].every(k=>all.has(k))&&
  [4,5].includes(s.limit)&&ix(s.index)&&s.index<s.limit&&typeof s.started==='boolean'&&(s.started||s.index===0)&&
  [0,1,2,3].includes(s.bonus)&&typeof s.hinted==='boolean'&&Array.isArray(s.fresh)&&s.fresh.length===5&&s.fresh.every(n=>typeof n==='boolean')&&
  Array.isArray(s.picks)&&s.picks.length<=50&&s.picks.every(ix)&&new Set(s.picks).size===s.picks.length&&
  Array.isArray(s.outcomes)&&s.outcomes.length===s.index&&s.outcomes.every(x=>['pass','repeat','hint','miss','skip','self'].includes(x));
}
function speak(text,rate,host){
 const why=m=>{if(host?.isConnected)host.textContent=m||'这台设备暂时不能朗读日语。'};
 if(!root.PagesVoice?.play)return why();
 return root.PagesVoice.play(text,{rate,host,grammar:true,onError:why});
}
function stop(){root.PagesVoice?.stop?.()}
function audioButtons(n){
 return '<span class="gu-audio"><button type="button" class="text" data-gu-audio="'+n+'">朗读</button>'+
 '<button type="button" class="text" data-gu-audio="'+n+'" data-slow>慢速</button><span role="status" class="gu-voice"></span></span>';
}
function mount(host,r,catalogue,top=()=>root.scrollTo(0,0)){
 const {id,level}=r;
 const search=new URLSearchParams(root.location?.search||'');
 const review=search.get('lesson')===id?search.get('review'):'';
 const original=/^retry-([0-3])-([a-z0-9]{1,8})$/.exec(review||''),due=review==='due';
 const short=!!(original||due),slot=short?'review.'+review+'.'+id:id;
 const key=prefix+slot,doneKey=prefix+'done.'+slot,draftKey=prefix+'draft.'+slot;
 const table=new Map(bankFor(r).map(c=>[c.key,c]));
 const getCard=k=>table.get(k);
 const button=(action,label,cls='',attrs='')=>'<button type="button" data-gu="'+action+'" class="'+cls+'" '+attrs+'>'+label+'</button>';
 const back='<a class="gu-link" href="#'+id+'">返回讲解</a>';
 const head='<div class="row apart"><span class="kicker">'+level+' · 语法精练</span>'+back+'</div>';
 const title=t=>'<h2 class="heading" id="mainTitle">'+html(t)+'</h2>';
 const source=(c,n,label='')=>'<div class="gu-example"><div class="row apart flow"><small class="meta">'+html(label||c.scene)+'</small>'+audioButtons(n)+'</div>'+
  '<p class="ja" lang="ja">'+render(c,true)+'</p><p class="zh">'+html(c.zh)+'</p></div>';
 const feedbackReason=(c,m)=>c.note||['先对照人物和时间，再看句型表达了什么。','顺着词块读一遍，留意前后两部分的顺序。','注意空格里的完整词组和接续形式。','先对照主干，再核对时态、语气和句型。'][m];
 let raw=get(key),s=parse(raw),feedback='',summary=null,spoken=[],draft='',showHint=false,showExtra=false,composition=false;
 function blocked(msg='场景或记录暂时无法载入。旧进度已保留，请刷新后再试。'){
  stop();host.innerHTML='<div id="reader" class="gu" data-gu-view="blocked">'+head+title('这轮先停在这里')+'<p role="alert">'+html(msg)+'</p></div>';
  top();return false;
 }
 function current(){
  if(raw===get(key))return true;
  return blocked('另一个页面更新了这轮练习，刷新即可继续。没有覆盖刚才的记录。');
 }
 function persist(next,updates=[]){
  if(!current())return false;
  if(next)next.at=Date.now();
  const text=next?JSON.stringify(next):null;
  try{commit([...updates,[key,text,raw]])}
  catch(err){return blocked(err.message==='stale'?'另一个页面更新了这轮练习，刷新即可继续。':'浏览器未能保存进度。请检查可用空间后再试。')}
  raw=text;if(next)s=next;
  if(next)root.BiyoriResume?.mark('upper',{id});else root.BiyoriResume?.clear('upper',{id});
  // The shortcut is advisory. A failure here must not veto a saved answer.
  try{
   if(short)return true;
   if(next)root.localStorage.setItem(prefix+'last',id);
   else if(get(prefix+'last')===id)root.localStorage.removeItem(prefix+'last');
  }catch{}
  return true;
 }
 function smallSession(){
  const rec=record(id),profile=root.BiyoriEvidence?.summarize?.(rec.events,day());
  const band=optional(()=>fit()?.band(level,id,undefined,rec.events),'foundation');
  const target=original&&id+'.'+original[2],last=profile?.lastReviewMode||rec.events.at(-1)?.mode;
  const lastMode=modeNames.indexOf(last),lastMiss=modeNames.indexOf(rec.stage===1?(profile?.focusMode||profile?.lastMode):profile?.lastMode);
  const mode=original?+original[1]:rec.stage>=14?3:rec.stage>=7?0:rec.stage>=3?(lastMode===2?1:2):lastMiss>=0?lastMiss:2;
  const exclude=new Set([profile?.lastExerciseId,profile?.focusExerciseId,...(profile?.unresolved||[]).map(e=>e.exerciseId)]);
  const recent=rec.seen,eligible=[...table.values()].filter(c=>bands.indexOf(c.band)<=bands.indexOf(band));
  const ranked=optional(()=>fit()?.rank(eligible,{id,level,events:rec.events,band,recent}),[]);
  const pool=[...new Set([...ranked,...eligible])].filter(c=>mode!==2||gap(c)?.answer);
  const current=original?getCard(target):pool.find(c=>!recent.includes(c.key)&&!exclude.has(c.key))||
    pool.filter(c=>!exclude.has(c.key)).sort((a,b)=>recent.indexOf(a.key)-recent.indexOf(b.key))[0]||
    pool.find(c=>c.key!==profile?.lastExerciseId)||pool[0];
  if(!current)return null;
  return {v:1,id,level,seed:Date.now()>>>0,at:Date.now(),band:current.band,keys:[current.key],intro:[],
   fresh:[!original&&!recent.includes(current.key)],limit:1,index:0,started:true,bonus:mode,hinted:false,picks:[],outcomes:[]};
 }
 function validSmall(s){
  return s?.v===1&&s.id===id&&s.level===level&&s.limit===1&&s.index===0&&s.started===true&&
    integer(s.seed)&&array(s.keys).length===1&&getCard(s.keys[0])&&array(s.fresh).length===1&&typeof s.fresh[0]==='boolean'&&
    (!original||s.keys[0]===id+'.'+original[2]&&s.bonus===+original[1]&&!s.fresh[0])&&
    [0,1,2,3].includes(s.bonus)&&Array.isArray(s.picks)&&s.picks.every(i=>integer(i)&&i>=0)&&
    new Set(s.picks).size===s.picks.length&&Array.isArray(s.outcomes)&&!s.outcomes.length&&typeof s.hinted==='boolean';
 }
 function init(requested){
  const next=short?smallSession():plan(r,Date.now(),requested,bands.includes(requested));
  if(!next||!(short?validSmall(next):validSession(r,next)))return blocked();
  if(!persist(next))return false;
  summary=null;feedback='';draft='';showHint=false;showExtra=false;
  return true;
 }
 const summaryValid=x=>x?.v===1&&x.id===id&&x.day===day()&&[4,5].includes(x.limit)&&
  Array.isArray(x.outcomes)&&x.outcomes.length===x.limit&&x.outcomes.every(t=>['pass','repeat','hint','miss','skip','self'].includes(t))&&
  [0,1,2,3].includes(x.bonus)&&validDay(x.dueAt);
 if(raw===null){
  const done=parse(get(doneKey));
  if(!short&&summaryValid(done))summary=done;
  else if(!init())return false;
 }else if(!(short?validSmall(s):validSession(r,s)))return blocked();
 else if(!persist(s))return false;
 const currentMode=()=>short||s.index===4?s.bonus:s.index;
 const currentCard=()=>getCard(s.keys[s.index]);
 function saveDraft(){
  if(!current())return;
  try{
   root.localStorage.setItem(draftKey,JSON.stringify({seed:s.seed,index:s.index,exerciseId:s.keys[s.index],text:draft}));
   root.BiyoriResume?.mark('upper',{id});
  }catch{const e=host.querySelector('#gu-alert');if(e)e.textContent='浏览器无法保存这份草稿。'}
 }
 if(!summary&&s.started){
  const d=parse(get(draftKey));
  if(d?.seed===s.seed&&d.index===s.index&&d.exerciseId===s.keys[s.index]&&typeof d.text==='string')draft=d.text.slice(0,300);
 }
 function pieces(c){
  const a=C.shuffle(c.chunks,s.seed+c.key);
  if(C.clean(a.join(''))===C.clean(c.ja))a.push(a.shift());
  return a;
 }
 function readingQuestion(c){
  const current=root.BiyoriGrammarContrast?.question(r,c,s.seed);
  if(current)return current;
  // Backwards-compatible fallback if an older offline copy lacks the contrast data.
  return {title:'这句话是什么意思？',answer:c.zh,choices:translations(c)};
 }
 function translations(c){
  // Use only complete Chinese translations from the original same-level
  // catalogue for foils. Do not synthesize an ungrammatical Japanese line,
  // or disclose another reserved prompt in the process.
  const grams=t=>new Set([...C.clean(t)].filter(ch=>!/[了我的是在有就你和也又他她个这那]/.test(ch)));
  const focus=grams(c.zh),score=t=>[...grams(t)].filter(x=>focus.has(x)).length;
  const set=new Set([c.zh]),keys=new Set([C.clean(c.zh)]);
  const pool=C.shuffle(catalogue.filter(q=>q.level===level&&q.id!==id&&q.concept!==r.concept&&q.zh),s.seed+c.key);
  const mixed=due&&record(id).stage===7,related=q=>Number(q.id===r.related||q.related===r.id||q.chapter===r.chapter);
  pool.sort((a,b)=>mixed?related(b)-related(a)||score(b.zh)-score(a.zh):score(b.zh)-score(a.zh));
  for(const q of pool){
   if(keys.has(C.clean(q.zh)))continue;
   set.add(q.zh);keys.add(C.clean(q.zh));if(set.size===4)break;
  }
  return C.shuffle([...set],s.seed+'-zh');
 }
 function levelPicker(){
  const i=bands.indexOf(s.band);
  const tips=['4 题都用基础场景，优先选熟悉的词。','用基础句热身，再做进阶补全和造句。','用进阶句热身，再做 JLPT 风格的补全和造句（自编题）。'];
  return '<div class="gu-levels" role="group" aria-label="本轮难度">'+
   ['基础','进阶','JLPT 强化'].map((label,j)=>button('level:'+j,label,'','aria-pressed="'+(i===j)+'"')).join('')+
   '</div><p class="mini gu-level-note" aria-live="polite">'+tips[i]+' 遇到难点，最多加 1 题。</p>';
 }
 function lesson(){
  const a=getCard(s.intro[0]),b=getCard(s.intro[1]);spoken=[a.ja,b.ja];
  if(!markSeen(id,showExtra?s.intro:s.intro.slice(0,1)))return '';
  return head+'<h2 id="mainTitle" class="title" lang="ja">'+html(r.pattern)+'</h2>'+
   '<p class="meaning">'+html(r.meaning)+'</p><p class="rule"><b>接续</b><span>'+html(r.connection)+'</span></p>'+
   source(a,0)+(showExtra?source(b,1):button('another','再看一个例句','text'))+levelPicker()+
   '<div class="gu-actions">'+button('begin','开始练习　→','primary')+'</div>';
 }
 function prompt(){
  const m=currentMode(),c=currentCard(),g=gap(c),question=m===0?readingQuestion(c):null;
  spoken=m===0?[c.ja]:[];
  const label=titles[bands.indexOf(c.band)],progress=s.index+' / '+s.limit;
  let out='<div class="row apart"><span class="kicker">'+level+' · '+uiMode[m]+'</span><span class="meta">已完成 '+progress+'</span></div>'+
   '<div class="track" role="progressbar" aria-label="练习进度" aria-valuenow="'+s.index+'" aria-valuemin="0" aria-valuemax="'+s.limit+'"><i style="width:'+100*s.index/s.limit+'%"></i></div>'+
   '<p class="gu-context">'+(original?'原题订正 · ':due?record(id).stage===7?'易混辨析 · ':record(id).stage>=30?'长期复测 · ':'到期复习 · ':s.index===4?'换个场景 · ':'')+label+'</p>'+title([question?.title,root.BiyoriGrammarOrder?.prompt(c)||'请按照原句顺序排列','写出缺少的完整词组','把这句话写成日语'][m]);
  if(m===0){
   out+='<p class="ja" lang="ja">'+render(c,true)+'</p>'+audioButtons(0)+
    '<div class="gu-options">'+question.choices.map((t,i)=>button('choose:'+i,'<span>'+'ABCD'[i]+'</span>'+html(t))).join('')+'</div>';
  }else if(m===1){
   const chips=pieces(c);
   if(!s.picks.every(n=>n<chips.length))return '';
   out+='<p class="gu-chinese">'+html(c.zh)+'</p><div class="gu-slots" lang="ja">'+(s.picks.length?s.picks.map((n,i)=>button('remove:'+i,html(chips[n]),'soft')).join(''):'<small lang="zh-CN">点选下面的日语词块</small>')+'</div>'+
    '<div class="gu-small">'+button('undo','撤回','text',s.picks.length?'':'disabled')+button('clear','清空','text',s.picks.length?'':'disabled')+'</div>'+
    '<div class="gu-pieces" lang="ja">'+chips.map((t,i)=>button('pick:'+i,html(t),'',s.picks.includes(i)?'disabled':'')).join('')+'</div>';
  }else{
   if(m===2)out+='<p class="ja" lang="ja">'+html(g.head)+'<span class="gu-gap" aria-label="空格">　</span>'+html(g.tail)+'</p>';
   out+='<p class="gu-chinese">'+html(c.zh)+'</p>'+
   (C.registerFlexible(c,m===2?g.answer:c.ja,m===2?g.head.length:0)?'<p class="meta">普通体、礼貌体均可，时态和肯否不变。</p>':'')+
   (C.literalNotice?.(c,m===2?g.answer:c.ja,m===2?g.head.length:0)||'')+((m===2||m===3)?compositionBank(c,m===2?g:null):'')+
   '<label class="gu-input"><small>'+(m===2?'填写词组':'用刚学的句型写完整句子')+'</small>'+
   '<textarea id="gu-input" maxlength="300" rows="'+(m===2?1:3)+'" spellcheck="false" lang="ja" autocapitalize="off" autocomplete="off" autocorrect="off" enterkeyhint="done"></textarea></label>'+
   '<div class="gu-small">'+(m===2?button('hint',showHint?'收起提示':'看提示','text'):'')+button('clear','清空','text')+'</div>';
   if(m===2&&showHint){
    const focused=m===2?root.BiyoriContextHints?.cloze?.(c,g):null;
    const words=focused?focused.inside:cues(c,m===2?[g.answer]:[]);
    const cards=list=>'<ul class="compose-bank">'+list.map(([w,k,z])=>'<li><b lang="ja">'+
     (w===k?html(w):'<ruby>'+html(w)+'<rt>'+html(k)+'</rt></ruby>')+'</b><small>'+html(z)+'</small></li>').join('')+'</ul>';
    out+='<div class="gu-hints"><small>'+(focused?'空格内词汇（原形）':'原形提示')+' · 本题不计独立答对</small>'+
      (words.length?cards(words):'<p>先确定人物和动作，再想前后两部分怎样连接。</p>')+
      (focused?.visible.length?'<small>空格外词义</small>'+cards(focused.visible):'')+'</div>';
   }
  }
  return out+'<p id="gu-alert" class="compose-error" role="status"></p><div class="gu-actions">'+button('skip','我还不会','text')+
   (m===0?'':button('check','检查答案','primary',m===1&&s.picks.length!==c.chunks.length?'disabled':''))+'</div>'+
   '<a class="gu-pause" href="#'+id+'">暂停并返回讲解</a>';
 }
 function result(){
  const t=summary,success=t.outcomes.filter(x=>x==='pass').length;
  const issues=new Set(),counts=[];
  for(const [i,x] of t.outcomes.entries())if(!['pass','repeat','self'].includes(x))issues.add(uiMode[i===4?t.bonus:i]);
  for(const [value,name] of [['miss','待订正'],['hint','提示后答对'],['skip','看过参考'],['self','待核对'],['repeat','熟悉语境']]){
   const n=t.outcomes.filter(v=>v===value).length;if(n)counts.push(name+' '+n+' 题');
  }
  const profile=root.BiyoriEvidence?.summarize?.(record(id).events,day());
  const pending=(profile?.unresolved||[]).filter(e=>e.result==='incorrect'&&e.source==='studio'&&getCard(e.exerciseId));
  const retry=pending.map(e=>{
   const m=modeNames.indexOf(e.mode),tag=e.exerciseId.split('.')[1];
   return '<a class="gu-pause" href="grammar-n32.html?review=retry-'+m+'-'+tag+'&amp;lesson='+id+'#'+id+'/practice">订正原题 · '+uiMode[m]+'</a>';
  }).join('');
  const next=catalogue.find((x,i)=>x.level===level&&i>catalogue.indexOf(r));
  const lower=optional(()=>fit()?.band(level,id,undefined,record(id).events),'foundation')!=='foundation'?
   button('easy','再练基础场景','text'):'';
  const onward=next?'<a href="#'+next.id+'" class="gu-next">下一项 · '+html(next.pattern)+'</a>':'<a class="gu-next" href="./">返回今日学习</a>';
  if(short){
   const done=t.outcomes[0];
   const caption=done==='miss'?'还需再练':done==='skip'?'已看过参考':done==='self'?'已留待核对':original?'原题已完成，不计独立答对':done==='pass'?'新语境独立答对':done==='hint'?'已在提示下完成':'熟悉语境已完成';
   return head+title(caption)+'<p>下次换场景复习：'+html(t.dueAt)+'。原题订正和跨天验证分开记录。</p>'+
    '<div class="gu-actions">'+retry+'<a class="gu-next" href="learning-center.html">今日小结</a></div>';
  }
  if(!pending.length&&counts.some(t=>t.startsWith('待订正')))counts[counts.findIndex(t=>t.startsWith('待订正'))]='本轮错题已订正';
  return head+title(success===t.limit?'这轮都靠自己答对了':'这轮练完了')+
   '<p class="gu-score">新语境独立答对 <strong>'+success+' <small>/ '+t.limit+'</small></strong></p>'+
   (counts.length?'<p>'+counts.join(' · ')+'</p>':'')+(issues.size?'<p class="note">下次重点练：'+[...issues].join('、')+'。</p>':'')+
   '<p class="zh">下次复习：'+html(t.dueAt)+'。熟悉后逐步加难，考试难度需跨天验证。</p>'+
   (retry?'<p>可先订正原题，不占本轮题量。下次复习另换场景。</p><div class="gu-actions">'+retry+'</div>':'')+
   '<div class="gu-actions">'+button('again','自选再练','text')+lower+onward+'</div>'+
   '<div class="row apart flow"><a class="gu-pause" href="./">返回今日学习</a><a class="gu-pause" href="learning-center.html">今日小结</a></div>';
 }
 function draw(keep=false){
  composition=false;stop();
  const view=feedback?'answer':summary?'finish':s.started?'practice':'intro';
  const body=feedback||(summary?result():s.started?prompt():lesson());
  if(!body)return blocked();
  host.innerHTML='<section id="reader" class="gu" data-gu-view="'+view+'">'+body+'</section>';
  const live=host.querySelector('.gu');
  const input=host.querySelector('#gu-input');
  if(input){
   input.value=draft;
   input.addEventListener('compositionstart',()=>{composition=true});
   input.addEventListener('compositionend',()=>{composition=false;draft=input.value;saveDraft()});
   input.oninput=()=>{draft=input.value;saveDraft()};
   input.onkeydown=e=>{
    if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&!e.repeat&&e.keyCode!==229&&!composition){
     e.preventDefault();respond('check');
    }
   };
  }
  live.onclick=e=>{
   const btn=e.target.closest('button');if(!btn||btn.disabled||!live.isConnected)return;
   if(btn.hasAttribute('data-gu-audio')){
    const text=spoken[+btn.dataset.guAudio];if(text)speak(text,btn.hasAttribute('data-slow') ? .68 : .9,btn.parentElement.querySelector('.gu-voice'));return;
   }
   if(!btn.dataset.gu)return;
   const [cmd,n]=btn.dataset.gu.split(':');e.stopPropagation();respond(cmd,+n);
  };
  if(!keep)top();
 }
 function message(t){const el=host.querySelector('#gu-alert');if(el)el.textContent=t}
 function grade(value,skip=false){
  if(feedback||summary||!current())return;
  const c=currentCard(),m=currentMode();
  let verdict='wrong';
  if(skip)verdict='skip';
  else if(m===0)verdict=value===readingQuestion(c).answer?'ok':'wrong';
  else if(m===1)verdict=root.BiyoriGrammarOrder?.judge(c,value,{sort:true})||
   ([c.ja,...c.alts].some(x=>C.clean(x)===C.clean(value))?'ok':'wrong');
  else if(m===2)verdict=gapCorrect(c,value)?'ok':'wrong';
  else if(m===3){
   verdict=judge(c,value,{composition:true});
   if(verdict==='compare'){
    const issue=root.BiyoriGrammarEntry?.message(value,c.zh);
    if(issue||!/[ぁ-ゖァ-ヶ]/.test(value)||C.clean(value).length<3||C.clean(value)===C.clean(c.answer))
     return message(issue||'请用日语写出完整句子。');
   }
  }
  const outcome=verdict==='ok'?'correct':skip?'skip':['translation','compare'].includes(verdict)?'self':'incorrect';
  const numberNote=verdict==='wrong'&&m>=2&&C.numberJoinIssue?.(c,m===2?gap(c).head+value+gap(c).tail:value);
  const readingNote=verdict==='wrong'&&m===3&&C.readingIssue?.(c,value);
  // A matching connective alone does not identify a mistake in its
  // attachment. For the reviewed clozes, point to context unless the
  // connective is missing or a clearly polite form precedes it.
  const phrase=C.clean(value);
  const phraseNote=verdict==='wrong'&&m===2&&root.BiyoriContextHints?.cloze?.(c,gap(c))&&
   phrase.endsWith('ものの')&&!/(?:です|でした|ます|ました|ません|ませんでした)ものの$/.test(phrase)
   ?'参考句不必逐字照抄。请核对空格里的事件、肯否及时态是否和题意一致。':'';
  const syntax=verdict==='wrong'&&m===3&&(C.conditionalToIssue?.(c,value)||C.polarityIssue?.(c,value));
  const prior=record(id),seen=prior.events.some(e=>e.exerciseId===c.key);
  const e=eventFor(c,{mode:modeNames[m],result:outcome,fresh:s.fresh[s.index]&&!seen,hint:s.hinted,
   errorType:syntax?syntax.type:numberNote?'数值':readingNote?'拼写':phraseNote?'语境':outcome==='incorrect'||skip?['辨义','语序','接续','造句'][m]:''});
  const added=outcome!=='self'&&weak(e)&&s.limit===4;
  const tag=outcome==='skip'?'skip':outcome==='self'?'self':e.ok===false?'miss':e.hint?'hint':e.independent?'pass':'repeat';
  const next={...s,index:s.index+1,hinted:false,picks:[],outcomes:[...s.outcomes,tag]};
  if(added){
   next.limit=5;
   const bonusGap=gap(getCard(s.keys[4]));
   next.bonus=m===0?0:m===1?1:bonusGap&&C.clean(bonusGap.answer).length>1&&C.clean(bonusGap.head+bonusGap.tail)?2:1;
  }
  const complete=next.index===next.limit;
  try{
   const saved=eventChanges(c,e);
   let done=null;
   if(complete){
    done={v:1,id,day:day(),limit:next.limit,outcomes:next.outcomes,bonus:next.bonus,dueAt:saved.dueAt};
    if(!short)saved.changes.push([doneKey,JSON.stringify(done),get(doneKey)]);
   }
   const d=get(draftKey),temp=parse(d);
   if(temp?.seed===s.seed&&temp.index===s.index&&temp.exerciseId===c.key)saved.changes.push([draftKey,null,d]);
   if(!persist(complete?null:next,saved.changes))return;
   summary=done;
  }catch{return blocked('这轮的记录未能完整保存，请检查浏览器存储空间。')}
  spoken=[c.ja];draft='';showHint=false;
  const verdictLine=outcome==='self'?(verdict==='translation'?'译法自然，但未用本题句型':'待核对，不计分'):
   skip?'先看这个说法':e.ok?e.hint?'提示后答对了':e.repeat?'熟悉场景，答对了':'独立答对了':'对照一下这里';
  feedback='<div class="kicker">'+uiMode[m]+'</div>'+title(verdictLine)+
   (e.ok&&m===1&&C.clean(value)!==C.clean(c.ja)?'<p>你的语序也成立：<span lang="ja">'+html(value)+'</span></p>':'')+
   (value&&(outcome==='self'||outcome==='incorrect')?'<p class="gu-own">你的回答　<span lang="'+(m===0?'zh-CN':'ja')+'">'+html(value)+'</span></p>':'')+
   (outcome==='self'?'<p>本地题库不能判断所有自然表达。先留待核对，不判错，也不计独立答对。</p>':'')+
   source(c,0,'参考表达 · '+c.scene)+
   (m===0&&readingQuestion(c).answer!==c.zh?'<p class="zh"><b>句中含义：</b>'+html(readingQuestion(c).answer)+'</p>':'')+
   '<p class="rule"><b>接续</b><span>'+html(r.connection)+'</span></p>'+
   (outcome==='self'||e.ok&&!e.hint?'<p class="zh">'+html(m===0&&c.note?c.note:r.meaning)+'</p>':'<p class="zh">'+html(syntax?.note||numberNote||readingNote||phraseNote||feedbackReason(c,m))+'</p>'+
   (m===1?'<p lang="ja">'+html(c.chunks.join(' → '))+'</p>':m===2?'<p lang="ja">'+html(gap(c).answer)+'</p>':''))+
   (added?'<p>只加 1 题，换个场景再试一次。</p>':outcome!=='self'&&weak(e)?'<p>其余难点留到明天。</p>':'')+
   '<div class="gu-actions">'+button('next',complete?'看本轮小结':next.index===4?'换个场景试一次 →':'下一题　→','primary')+'</div>';
  draw();
  if(e.ok!==null)root.GrammarFeedback?.show?.(e.ok,host.querySelector('#mainTitle'));
  const voice=root.PagesVoice;
  const quiet=root.BiyoriQuiet?.enabled?.()===true||(()=>{
   try{return root.localStorage?.getItem('biyori.study.quiet.v1')==='1'}catch{return false}
  })();
  if(!skip&&outcome!=='self'&&!quiet&&voice?.auto?.(c.ja)&&voice.hasClip?.(c.ja))
   speak(c.ja,.9,host.querySelector('.gu-voice'));
 }
 function respond(cmd,n){
  if(cmd==='next'&&feedback){feedback='';return draw()}
  if(feedback)return;
  if(summary){if((cmd==='again'||cmd==='easy')&&current()&&init(cmd==='easy'?'foundation':undefined))draw();return}
  if(!s.started&&!short&&cmd==='level'&&bands[n]){
   if(bands[n]!==s.band&&init(bands[n]))draw(true);
   return;
  }
  if(!s.started&&cmd==='another'){showExtra=true;return draw(true)}
  if(!s.started){if(cmd==='begin'&&persist({...s,started:true}))draw();return}
  if(composition)return message('请先确认输入法选字。');
  if(cmd==='skip')return grade('',true);
  const m=currentMode(),c=currentCard(),input=host.querySelector('#gu-input');
  if(m===0&&cmd==='choose'){const t=readingQuestion(c).choices[n];if(t)return grade(t)}
  if(m===1){
   const chips=pieces(c),picks=s.picks.slice();
   if(cmd==='pick'&&chips[n]&&!picks.includes(n))picks.push(n);
   else if(cmd==='remove'&&n>=0&&n<picks.length)picks.splice(n,1);
   else if(cmd==='undo')picks.pop();
   else if(cmd==='clear')picks.length=0;
   else if(cmd==='check'&&picks.length===chips.length)return grade(picks.map(i=>chips[i]).join(''));
   else return;
   if(persist({...s,picks}))draw(true);
  }
  if(m>=2&&input){
   if(m===2&&cmd==='hint'){
    if(!showHint&&!persist({...s,hinted:true}))return;
    showHint=!showHint;draw(true);return;
   }
   if(cmd==='clear'){input.value=draft='';saveDraft();message('');input.focus();return}
   if(cmd==='check'){
    const value=input.value.trim();if(!C.clean(value))return message('先写下你的答案。');
    grade(value);
   }
  }
 }
 draw();return true;
}
root.BiyoriGrammarUpper=Object.freeze({available,rows,locate,plan,forGroup,render,gap,gapCorrect,cues,compositionCues,compositionBank,judge,gradeGroup,markSeen,record,speak,stop,mount,validSession});
})(typeof window==='object'?window:globalThis);

