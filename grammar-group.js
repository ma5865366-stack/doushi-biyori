(()=>{
'use strict';
const $=s=>document.getElementById(s),app=$('content'),warn=$('save-warning');
const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[x]);
const tier=id=>{const p=window.GrammarPriorities,t=p?.byId?.[id];return ['SS','A','B'].includes(t)?'<small class="priorityPill" data-tier="'+t+'">'+t+(p.baselineOnly?.includes?.(id)?' · 暂定':'')+'</small>':'';};
const ja=s=>'<span lang="ja">'+esc(s)+'</span>',text=s=>esc(s).replace(/\n/g,'<br>');
const C=window.BiyoriGrammarContext,U=window.BiyoriGrammarUpper,composing=new WeakSet();
const high=()=>level==='N3'||level==='N2';
const contextText=c=>{
 if(c.band&&U)return U.render(c,true);
 const readings=C?.readingsFor?.(c);
 return U&&readings?.length?U.render({...c,readings}):esc(c.ja);
};
const audioControls=c=>c?.band||window.PagesVoice?.hasClip?.(c?.ja)?'<span class="row"><button type="button" class="ghost" data-upper-play="normal">朗读</button><button type="button" class="ghost" data-upper-play="slow">慢速</button><span class="upperVoice" role="status"></span></span>':'';
function noteScene(c){
 if(!c||storageError||!warn.hidden)return;
 if(c.band){if(!U?.markSeen(c.id,[c.key]))warning('场景进度暂未保存，原分组记录不变。')}
 else C.seen(c.id,c.key);
}
const modes=['learn','fill','compose','exam','review','done'];
const labels={learn:'看语法',fill:'接续填空',compose:'造句',exam:'题型练习',review:'错题回练',done:'组练小结'};
const key='doushi.grammarGroup.v1',levelKey=key+'.level',blankState=()=>({v:1,levels:{}});
let catalog,groups,level,task,load=0,serialized=null,state=blankState(),storageError='',pending=null;
try{
 serialized=localStorage.getItem(key);
 if(serialized!==null){const o=JSON.parse(serialized);if(o?.v!==1||!o.levels||typeof o.levels!=='object'||Array.isArray(o.levels))throw Error();state=o}
}catch{storageError='此浏览器的分组进度无法读取。请检查存储并刷新；原数据未覆盖。'}
const warning=s=>{warn.hidden=!s;warn.textContent=s};
warning(storageError);
const stale='另一个页面更新了分组进度。本页未提交，请刷新后继续。';
const failed='未能保存本次分组进度，未推进。请检查浏览器存储后重试。';
function writable(){
 if(storageError){warning(storageError);return false}
 try{
  if(localStorage.getItem(key)===serialized)return true;
  warning(stale);
 }catch{warning(failed)}
 return false;
}
// Take the same origin lock as imports. A second click queued behind a
// successful transition belongs to the old DOM, not the next question.
async function guarded(work,source){
 const tag=load,activeTask=task;
 const apply=()=>{
  if(tag!==load||activeTask!==task||source&&!app.contains(source))return;
  if(!writable())return;
  work();
 };
 try{
  if(navigator.locks?.request)return await navigator.locks.request('biyori.study-progress.write.v1',apply);
  // Reuse the application's IndexedDB queue on engines without Web Locks.
  if(!window.BiyoriStudyWrite)await import('./study-write.js?v=1d8bb64d738d');
  await window.BiyoriStudyWrite.run(apply);
 }catch{warning('无法安全保存分组进度，请检查浏览器存储并刷新。')}
}
function save(before,emission){
 clearTimeout(pending);pending=null;
 const raw=JSON.stringify(state);
 let wrote=false;
 try{
  if(!writable())throw Error('blocked');
  if(raw!==serialized){localStorage.setItem(key,raw);wrote=true}
  if(localStorage.getItem(key)!==raw)throw Error('stale');
  if(emission&&!emitGrade(emission.q,emission.event))throw Error('grade');
 }catch(e){
  // Roll back the tentative verdict, queue and cursor together. A later
  // draft timer, hash change or pagehide must never persist a failed grade.
  if(before)state=JSON.parse(before);
  if(wrote)try{
   if(localStorage.getItem(key)!==raw)throw Error();
   if(serialized===null)localStorage.removeItem(key);else localStorage.setItem(key,serialized);
   if(localStorage.getItem(key)!==serialized)throw Error();
  }catch{
   storageError='分组记录写入中断，请刷新核对最新进度。';
   warning(storageError);return false;
  }
  if(e.message!=='blocked')warning(e.message==='stale'?stale:failed);
  return false;
 }
 serialized=raw;warning('');
 // A shortcut is advisory, not a second submission.
 try{
  const g=selection(),r=per().runs[g.id];
  if(r?.stage==='done')window.BiyoriResume?.clear('groups',{level,group:g.id});
  else if(r&&per().active)window.BiyoriResume?.mark('groups',{level,group:g.id});
 }catch{}
 return true;
}
function per(){
 const x=state.levels[level];
 if(!x||!x.runs||typeof x.runs!=='object'||Array.isArray(x.runs))return state.levels[level]={selected:groups[0].id,active:false,runs:{}};
 return x;
}
function selection(){return groups.find(g=>g.id===per().selected)||groups[0]}
// New runs alone receive stable context IDs. Leave all pre-existing runs,
 // including their drafts, frozen word banks and outstanding retries, intact.
function freezeContexts(g,run){
 if(!C)return;
 const contexts={};
 for(const r of g.rows){
  if(high()){
   const frozen=U?.forGroup(r);if(frozen)contexts[r.id]=frozen;
   continue;
  }
  const cards=C.bank(r.id,level);if(cards.length<4)continue;
  const plan=C.plan(r.id,level,cards,{model:r.ja,modes:[3,4],extra:1});
  if(!plan||new Set([...plan.intro,plan.deck[3],plan.deck[4]]).size!==3)continue;
  contexts[r.id]={learn:plan.intro[0],fill:plan.deck[3],compose:plan.deck[4],newFill:plan.fresh.includes(3),newCompose:plan.fresh.includes(4)};
 }
 if(Object.keys(contexts).length!==g.rows.length)return false;
 run.contexts=contexts;return true;
}
function cardFor(run,r,stage){
 if(!run.contexts)return null; // Genuine pre-migration snapshot.
 if(!Object.hasOwn(run.contexts,r.id))throw Error('缺少已锁定的场景');
 const key=run.contexts[r.id]?.[stage],c=high()?U?.locate(r,key):C?.bank(r.id,level).find(x=>x.key===key);
 if(!c)throw Error('此题的场景资料暂时不可用');
 return c;
}
function contextWords(c){
 const entries=c.band?U.cues(c):C.shuffle(window.BiyoriContextHints?.get(c)||[],c.key);
 return entries.map(([word,kana,zh])=>({word,kana,zh}));
}
function emitGrade(q,event){
 if(!q?.context||!event)return;
 const c=q.context,mode=q.m==='fill'?'拼写':'造句',result=event.verdict==='ok'?'correct':event.verdict==='wrong'?'incorrect':event.verdict==='skipped'?'skip':event.verdict==='self'?'reveal':'self';
 const fresh=event.fresh&&!event.repeated,ok=result==='correct'?true:result==='incorrect'?false:null;
 const detail={source:'grammar-group',level,id:c.id,exerciseId:c.key,mode,result,ok,
  independent:ok===true&&fresh&&!event.helped,fresh,hint:event.helped,
  revealed:event.repeated||['reveal','self','skip'].includes(result),repeat:event.repeated||!event.fresh,
  errorType:event.spelling?'拼写':ok===false||result==='skip'?(event.syntaxType||(C.isParticle(c.answer)&&c.id!=='there'?'助词':mode==='造句'?'造句':'接续')):''};
 // The fire-and-forget study event cannot acknowledge a quota failure.
 // Use the same journal writer directly, once, and require its receipt.
 return c.band?U.gradeGroup(c,detail):window.BiyoriEvidence?.append({kind:'grammar',at:Date.now(),...detail});
}
function makeRun(g,stage){
 const run={ids:g.rows.map(r=>r.id),stage,i:0,wrong:{},queue:[],first:{},reading:stage==='learn'?'reading':'skipped',draft:'',pick:null,order:[],result:null,reviewTotal:0};
 // An unavailable bank is a load error, not permission to give a new
 // learner the old one-template material. Existing saved runs are untouched.
 return freezeContexts(g,run)?run:null;
}
function currentRun(){
 const g=selection(),s=per().runs[g.id];
 if(!s||!modes.includes(s.stage)||!Number.isInteger(s.i)||s.i<0||!s.wrong||!s.first||!Array.isArray(s.queue)||s.ids?.join()!==g.rows.map(r=>r.id).join())return null;
 if(['learn','fill','compose'].includes(s.stage)&&s.i>=g.rows.length)return null;
 if(s.stage==='exam'&&s.i>=examTasks(g).length)return null;
 if(s.stage==='review'&&!s.queue.length)return null;
 return s;
}
const btn=(a,t,cls='')=>'<button type="button" data-act="'+esc(a)+'" class="'+cls+'">'+esc(t)+'</button>';
const nav=(qa)=>'<div class="row actions">'+qa+'</div>';
const phaseProgress=(name,n,total)=>{
 const val=Math.min(Math.max(0,n),total);
 return '<div class="progress-top"><span>'+esc(name)+'</span><strong>'+val+' / '+total+'</strong></div><progress aria-label="'+esc(name)+'" value="'+val+'" max="'+Math.max(1,total)+'"></progress>';
};
// Reserve one reviewed choice in a genuinely new group scene; keep the
// other two exercise formats as clearly labelled fixed same-level samples.
function examBank(r){
 return high()?(U?.rows(r.id)||[]).filter(c=>c.band==='foundation'&&c.ja!==r.ja):
  (C?.bank(r.id,level)||[]).filter(c=>c.ja!==r.ja);
}
function reserveGroupChoice(g,run){
 const X=window.BiyoriGrammarContrast;
 if(!X||!run.contexts)return null;
 const used=new Set(Object.values(run.contexts).flatMap(c=>[c.learn,c.fill,c.compose]));
 const oldKey=per().previousRuns?.[g.id]?.groupChoice;
 const starts=GroupData.shuffle(g.rows,g.id+'/group-choice/'+(oldKey||'first'));
 for(const r of starts){
  const record=high()?U?.record(r.id):null,evidence=C.previous(r.id,level)||{};
  const exclude=new Set([oldKey,...used,...(record?.seen||C.recent(r.id)),...(evidence.recentIds||[]),
    ...((evidence.unresolved||[]).map(e=>e.exerciseId)),...(record?.events||[]).filter(e=>e.ok===false).map(e=>e.exerciseId)]);
  const pool=GroupData.shuffle(examBank(r),g.id+'/group-choice/'+r.id).filter(c=>!exclude.has(c.key));
  for(const c of pool)if(X.question(r,c))return c.key;
 }
 return null;
}
function groupChoice(g,run){
 if(!run?.groupChoice)return null;
 const key=run.groupChoice,r=g.rows.find(r=>typeof key==='string'&&key.startsWith(r.id+'.'));
 const c=r&&examBank(r).find(x=>x.key===key);
 const item=c&&window.BiyoriGrammarContrast?.question(r,c,key);
 if(!item)throw Error('本组辨析场景未载入');
 return {kind:'choice',format:'choice',prompt:item.title,text:c.ja,choices:item.choices,answer:item.choices.indexOf(item.answer),
  explain:c.zh+' '+r.meaning,lang:'zh-CN'};
}
function examMenu(g){
 return window.GrammarExamData?.forGroup?.(level,g.number,g.rows)
   ||window.GrammarExamData?.items?.filter?.(x=>x.level===level)
   ||window.GrammarExamData?.[level]
   ||window.JLPTGroupExam?.items?.filter?.(x=>x.level===level)
   ||[];
}
function examTasks(g){
 const fallback=()=>{const selection=GroupData.shuffle(g.rows,g.id+'/exam').slice(0,Math.min(3,g.rows.length));
  return selection.map(r=>{
   const choices=GroupData.choicesFrom(catalog.rows,r,g.id+'/exam/'+r.id);
   return {kind:'choice',prompt:'哪一项最贴合句中的语法作用？',text:r.ja,choices,answer:choices.indexOf(r.meaning),explain:r.note,ref:r.zh};
  });
 };
 const menu=examMenu(g);
 if(!Array.isArray(menu))return fallback();
 const adapted=menu.map(x=>x?.format?{
  id:x.id,kind:x.format==='order'?'order':'choice',format:x.format,level:x.level,focus:x.focus,
  prompt:x.format==='order'?'请按照原句顺序排列，填入全部词块。JLPT 原题通常只选 ★ 位置，这里练完整句序。':x.format==='text'?'读完这段，再选择最适合空格的一项。':'选出最适合填入空格的一项。',
  text:x.ja,choices:x.options,answer:x.answer,explain:x.why,model:x.model
 }:x?{...x,kind:'choice',format:x.format||'choice'}:null);
 const valid=adapted.filter(q=>q&&typeof q.prompt==='string'&&Array.isArray(q.choices)&&q.choices.every(x=>typeof x==='string')&&(
  q.kind==='choice'&&Number.isInteger(q.answer)&&q.answer>=0&&q.answer<q.choices.length||
  q.kind==='order'&&Array.isArray(q.answer)&&q.answer.length===q.choices.length&&new Set(q.answer).size===q.choices.length&&q.answer.every(i=>Number.isInteger(i)&&i>=0&&i<q.choices.length)));
 const picks=['choice','order','text'].map(type=>GroupData.shuffle(valid.filter(q=>q.format===type),g.id+'/exam/'+type)[0]);
 return picks.every(Boolean)?picks:fallback();
}
function practiceFor(g,id,run){
 const [m,number]=id.split(':'),i=Number(number),r=g.rows[i];
 if(r&&(m==='fill'||m==='compose')){
  const context=cardFor(run,r,m);
  if(context){
   const pinned=run.contexts[r.id],words=contextWords(context);
   const common={id,m,row:r,context,words,prompt:context.zh,rule:r.connection,pattern:r.pattern,
    fresh:m==='fill'?pinned.newFill===true:pinned.newCompose===true,note:context.note||(context.ja===r.ja?r.note:r.meaning)};
   if(m==='fill'){
    const blank=context.band?U.gap(context):C.gap(context,true);
    return {...common,kind:'blank',head:blank.head,tail:blank.tail,answers:[blank.answer],ref:context.ja};
   }
   return {...common,kind:'guided',freshScene:true,refs:[context.ja,...context.alts]};
  }
 }
 if(m==='fill'&&r)return {...GroupData.objective(r,catalog.rows),id,m,row:r};
 if(m==='compose'&&r){
  const saved=run?.composeScenes;
  const pinned=saved&&Object.hasOwn(saved,r.id);
  const scene=pinned?window.BiyoriCompose?.restore(saved[r.id],level):null;
  if(pinned&&!scene)throw Error('已保存的新造句题暂时不可读');
  return {...(scene||GroupData.composition(r)),id,m,pattern:r.pattern,rule:r.connection};
 }
 if(m==='exam')return {...(i===0&&groupChoice(g,run)||examTasks(g)[i]),id,m};
 throw Error('题目已更新，返回选组后重新开始');
}
function buildInfo(g){
 const avail=g.rows.length;
 const h=level+' · 第 '+g.number+' 组';
 const peek=g.rows.slice(0,3).map(r=>'<span>'+esc(r.pattern)+'</span>').join('<i aria-hidden="true"> / </i>');
 return '<span class="kicker">分组练习　/　'+avail+' 条语法</span><h1 id="stage-title">'+h+'</h1><p class="group-peek" lang="ja">'+peek+'</p>';
}
function overview(g,run){
 const p=per();
 const completed=id=>p.runs[id]?.stage==='done'||p.previousRuns?.[id]?.stage==='done'||p.done?.[id]===true;
 const done=groups.filter(x=>completed(x.id)).length;
 const option=groups.map(x=>'<option value="'+esc(x.id)+'"'+(x.id===g.id?' selected':'')+'>'+x.number+' 组 · 第 '+x.start+'–'+(x.start+x.rows.length-1)+' 条'+(completed(x.id)?'　已练':'')+'</option>').join('');
 const button=!run?btn('start-learn','先看本组','primary')+btn('start-fill','直接开练'):
  run.stage==='done'?btn('show-summary','看本组结果')+btn('next-group',g.number<groups.length?'下一组':'从第一组再练','primary')+btn('restart','再练本组','ghost'):
  btn('resume','继续本组','primary')+btn('restart','从头再练','ghost');
 return '<section class="group-overview"><div class="overview-intro">'+buildInfo(g)+'<p class="lede">先看用法，再换个场景写一句。</p>'+'</div><div class="overview-controls">'+
  '<label for="select-group">选择小组</label><select id="select-group">'+option+'</select>'+
  phaseProgress('本等级已完成组数',done,groups.length)+
  (run&&run.stage!=='done'?'<p class="muted">上次停在：'+labels[run.stage]+(run.stage==='review'?'':' · 第 '+(run.i+1)+' 题')+'。</p>':'')+
  nav(button+(p.previousRuns?.[g.id]?btn('restore-prior','恢复上一次练习','ghost'):''))+(p.previousRuns?.[g.id]?'<p class="muted">重新练习时，可找回最近的一轮。</p>':'')+'<details><summary>本组内容与练习顺序</summary>'+steps('')+'<ol class="list" start="'+g.start+'">'+g.rows.map(r=>'<li>'+ja(r.pattern)+tier(r.id)+' <small>'+esc(r.meaning)+'</small></li>').join('')+'</ol></details></div></section>';
}
function steps(mode,reading){
 const stages=modes.slice(0,-1),at=mode==='done'?stages.length:stages.indexOf(mode);
 return '<ol class="steps" aria-label="本组流程">'+stages.map((p,i)=>{
  const earlier=i<at,read=p==='learn'&&earlier;
  const status=read&&reading!=='done'?(reading==='skipped'?'已跳过':'未记录是否看完'):'';
  const passed=earlier&&!status;
  return '<li'+(p===mode?' aria-current="step"':passed?' class="passed"':status?' data-reading-status="'+(reading==='skipped'?'skipped':'unknown')+'"':'')+'>'+
   '<span class="step-index" aria-hidden="true">'+(passed?'✓':status?'–':i+1)+'</span><span>'+labels[p]+(status?' · '+status:'')+'</span>'+
   (passed?'<span class="visually-hidden">阶段已结束</span>':'')+'</li>';
 }).join('')+'</ol>';
}
function heading(run,n){
 const active=run.stage,cap=active==='exam'?'题型练习':active==='review'?'错题回练':labels[active];
 const count=active==='review'?run.reviewTotal-run.queue.length+1:active==='done'?n:run.i+1;
 return '<div class="chapter-heading"><h1 id="stage-title">'+cap+'</h1><span class="kicker">'+esc(level)+' · 第 '+selection().number+' 组</span></div>'+
  '<details class="chapter-progress"><summary>练习顺序</summary>'+steps(active,run.reading)+'</details>'+
  (active==='done'?'':phaseProgress(active==='learn'?'本组进度':active==='review'?'待订正 '+run.queue.length+' 题':'本轮进度',count,n));
}
// Only the study example is annotated. The answer field and cloze stay plain.
function exampleRuby(r){
 const annotated=globalThis.BiyoriN2GrammarRuby?.(r.id,r.ja)??globalThis.BiyoriRuby?.grammar(r.id,r.ja);if(annotated!=null)return annotated;
 const tokens=r.first?.ts;
 if(!tokens||tokens.map(t=>t.x+t.p).join('')+r.ja.slice(-1)!==r.ja)return esc(r.ja);
 function token(x,y){
  if(!/[一-龯々]/.test(x)||!y||/[一-龯々]/.test(y))return esc(x);
  let i=0,j=0;
  while(i<x.length&&x[i]===y[i])i++;
  while(j<Math.min(x.length,y.length)-i-1&&x.at(-1-j)===y.at(-1-j))j++;
  return esc(x.slice(0,i))+'<ruby>'+esc(x.slice(i,x.length-j))+'<rt>'+esc(y.slice(i,y.length-j))+'</rt></ruby>'+esc(x.slice(x.length-j));
 }
 return tokens.map(t=>token(t.x,t.y)+token(t.p,t.p.replace('対','たい').replace('予定','よてい'))).join('')+esc(r.ja.slice(-1));
}
function learn(g,run){
 const r=g.rows[run.i],second=cardFor(run,r,'learn');
 noteScene(second);
 return '<article class="card" data-stage="learn">'+heading(run,g.rows.length)+
 '<h2 class="keyline" lang="ja">'+esc(r.pattern)+tier(r.id)+'</h2><p>'+esc(r.meaning)+'</p><p class="rule"><b>接续</b> '+esc(r.connection)+'</p>'+
 '<div class="jp-example"><p class="jp" lang="ja">'+exampleRuby(r)+'</p><details class="example-gloss"><summary>中文释义</summary><p>'+esc(r.zh)+'</p></details></div>'+
 (second?'<div class="jp-example"><small>换个场景 · '+esc(second.scene)+'</small><p class="jp" lang="ja">'+contextText(second)+'</p>'+audioControls(second)+'<details class="example-gloss"><summary>中文释义</summary><p>'+esc(second.zh)+'</p></details></div>':'')+
 '<p class="note"><b>注意</b> '+esc(r.note)+'</p>'+
 nav((run.i?btn('learn-prev','上一条','ghost'):'')+btn('learn-next',run.i+1===g.rows.length?'开始接续填空':'下一条语法　→','primary')+(run.i+1===g.rows.length?'':btn('skip-reading','跳到填空','ghost')))+'</article>';
}
function vocab(words,scoped=false){
 return '<h3>词库 <small>'+(scoped==='full'?'原形 · 已打乱，不给助词':scoped?'原形 · 参考句所需实词':'原形 · 不用全用')+'</small></h3><ul class="chips bank">'+words.map(w=>{
  const word=w.word??w.w??w.ja,kana=w.kana??w.k,zh=w.zh??w.m??w.meaning,pos=w.pos;
  return '<li><b lang="ja">'+(kana&&kana!==word?'<ruby>'+esc(word)+'<rt>'+esc(kana)+'</rt></ruby>':esc(word))+'</b>'+(zh||pos?'<small>'+esc([zh,pos].filter(Boolean).join(' · '))+'</small>':'')+'</li>'
 }).join('')+'</ul>';
}
function controls(q,run){
 const r=run.result,baseLabel='作答内容';
 if(q.kind==='order'){
  const list=run.order||[],ordered=list.map(i=>q.choices[i]).join('　');
  return '<p class="rule"><b>你的顺序</b>　'+(ordered?ja(ordered):'<span class="muted">还没有选词</span>')+'</p><div class="options" aria-label="排序选项">'+q.choices.map((a,i)=>'<button type="button" data-act="arrange" data-value="'+i+'"'+(r||list.includes(i)?' disabled':'')+'>'+ja(a)+(list.includes(i)?'　<small>第 '+(list.indexOf(i)+1)+' 个</small>':'')+'</button>').join('')+'</div>'+(list.length&&!r?nav(btn('undo-order','撤回最后一项','ghost')+btn('clear-order','清空','ghost')):'');
 }
 if(q.kind==='choice'){
  const result=r?.verdict;return '<div class="options" aria-label="选项">'+q.choices.map((a,i)=>'<button type="button" data-act="pick" data-value="'+i+'" aria-pressed="'+(run.pick===i)+'" class="'+(run.pick===i?'selected ':'')+(result&&q.answer===i?'right':'')+'"'+(result?' disabled':'')+'>'+esc(a)+'</button>').join('')+'</div>';
 }
 const locked=r?.verdict;
 const entry=q.kind==='blank'?
 '<input id="answer" type="text" inputmode="text" lang="ja" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="72" placeholder="只填写空格里的日语"'+(locked?' readonly':'')+' value="'+esc(run.draft)+'">':
 '<textarea id="answer" lang="ja" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="360" placeholder="写一句完整的日语"'+(locked?' readonly':'')+'>'+esc(run.draft)+'</textarea>';
 return '<label for="answer">'+(q.kind==='blank'?'填空答案':baseLabel)+'</label>'+entry;
}
function syntaxIssue(q,value){
 if(!q?.context||!['guided','blank'].includes(q.kind))return null;
 const whole=q.kind==='blank'?q.head+value+q.tail:value;
 return C.conditionalToIssue?.(q.context,whole)||C.existenceIssue?.(q.context,whole)||
   (q.kind==='guided'&&C.polarityIssue?.(q.context,value));
}
function feedback(q,run){
 const r=run.result;
 if(!r)return '<div id="feedback" role="status"></div>';
 const readingNote=r.verdict==='wrong'&&q.kind==='guided'&&q.context&&C.readingIssue?.(q.context,run.draft);
 const grammarNote=r.verdict==='wrong'&&syntaxIssue(q,run.draft)?.note;
 const answer=q.kind==='choice'?q.choices[q.answer]:q.kind==='order'?q.model||q.answer.map(i=>q.choices[i]).join(' '):(q.ref||'');
 return '<aside id="feedback" role="status" tabindex="-1" class="flash '+(['ok','self-ok'].includes(r.verdict)?'good':r.verdict==='self'?'':'miss')+'">'+(
 r.verdict==='self'?(q.context?'<p><strong>对照参考</strong>。'+(r.translation?'这句译法自然，但没有用到本题句型。':'本地题库无法判断这句，可能有其他自然说法。')+' 自评不计为独立答对。</p>':'<p><strong>对照后自评</strong>。这里只展示参考，不自动批改整句。</p>')+
  q.refs.map(x=>'<p class="jp" lang="ja">'+(q.context&&x===q.context.ja?contextText(q.context):window.BiyoriRuby?.reference(x)??esc(x))+'</p>').join('')+
  '<p class="muted">'+(q.kind==='open'?'这是同句型的例句，不是你这句的唯一答案。':'如果与参考句不同，仍可能是自然的正确说法。')+' 核对是否用了目标语法，接续、助词和语境是否合适。</p>':
 '<p><strong>'+({ok:'答对了',wrong:'和参考不一致，已记下',skipped:'已记为待练','self-ok':'已记为自评通过','self-wrong':'已加入待重写'})[r.verdict]+'</strong></p>'+
 (q.kind==='guided'&&q.context?'<p class="jp" lang="ja">'+contextText(q.context)+'</p>':q.kind==='blank'||q.kind==='order'?'<p class="jp" lang="ja">'+(q.context?contextText(q.context):window.BiyoriRuby?.reference(answer)??(q.row?.ja===answer?exampleRuby(q.row):esc(answer)))+'</p>':q.kind==='choice'?'<p>'+esc(answer)+(q.model?' <small lang="ja">'+(window.BiyoriRuby?.reference(q.model)??esc(q.model))+'</small>':'')+(q.ref?' <small>'+esc(q.ref)+'</small>':'')+'</p>':''))+
 audioControls(q.context)+((readingNote||grammarNote||q.explain||q.note)?'<p>'+esc(readingNote||grammarNote||q.explain||q.note)+'</p>':'')+'</aside>';
}
function lessonPrompt(q,run,action){
 const {kind}=q;
 // Display vocabulary from the pinned reference, not the narrow grading hints.
 // The bank is part of the question; it does not reveal or mark a hint.
 const full=q.context&&q.m==='compose'&&kind==='guided'?window.BiyoriComposeWords?.get(q.context):null;
 const clueRows=!full?.length&&q.context&&['guided','open','blank'].includes(kind)?U?.compositionCues?.(q.context,kind==='blank'?{head:q.head,answer:q.answers[0],tail:q.tail}:null):null;
 const cues=full?.length?full.map(([word,kana,zh,pos])=>({word,kana,zh,pos})):
  clueRows?.map(([word,kana,zh])=>({word,kana,zh}))||
  (q.context&&['guided','open'].includes(kind)?(q.words||[]).filter(w=>C.hintSafe(q.context,q.context.ja,w.word,w.kana,q.words.map(x=>[x.word,x.kana]))):[]);
 const cueBox=cues.length?'<details open class="compose-reference"'+(full?.length?' data-compose-bank':'')+'><summary>'+(full?.length?'词汇库':'参考词汇')+'</summary>'+vocab(cues,full?.length?'full':true)+'</details>':'';
 let leading='';
 if(kind==='blank'){
  leading='<p class="muted">'+(q.context?'补全整个词组，不只写一个助词。':'补全这句例句，填写画线位置。不自动把其他写法视为错误语法。')+'</p><p class="cloze" lang="ja">'+esc(q.head)+'<span class="blank" aria-label="空格">　　</span>'+esc(q.tail)+'</p><p>'+esc(q.prompt)+'</p>';
  if(q.hint)leading+='<p class="muted">提示原形 '+ja(q.hint)+'</p>';
  leading+=cueBox;
 }else if(kind==='choice'||kind==='order'){
  leading='<p>'+text(q.prompt)+'</p>'+(q.text?'<p class="cloze" lang="ja">'+text(q.text)+'</p>':'');
 }else{
  leading='<p class="compose-prompt"><strong>'+esc(q.prompt)+'</strong></p>'+
   (q.kind==='open'?'<p class="muted">自由造句。词库是本章的选词提示，不用全用，也可以用你自己的词。</p>':'')+
   (q.freshScene?'<p class="muted">新场景。用刚学的语法写一句，不用照搬讲解例句。</p>':
   '<details'+(q.kind==='open'?' open':'')+'><summary>句型提示</summary><p class="rule"><b>用这个语法</b>　'+ja(q.pattern)+'<br><small>'+esc(q.rule)+'</small></p></details>')+
   (q.context?cueBox:'<details open><summary>造句词库</summary>'+vocab(q.words,q.freshScene)+'</details>');
 }
 if(q.context&&(kind==='blank'||kind==='guided')&&C.registerFlexible(q.context,kind==='blank'?q.answers[0]:q.context.ja,kind==='blank'?q.head.length:0))
  leading+='<p class="muted">普通体、礼貌体均可，时态和肯否不变。</p>';
 if(q.context&&(kind==='blank'||kind==='guided'))leading+=C.literalNotice?.(q.context,kind==='blank'?q.answers[0]:q.context.ja,kind==='blank'?q.head.length:0)||'';
 return '<div class="exercise-grid"><div class="exercise-prompt">'+leading+'</div><div class="exercise-answer">'+controls(q,run)+feedback(q,run)+nav(action)+'</div></div>';
}
function renderQuestion(g,run){
 const stage=run.stage,review=stage==='review';
 const id=review?run.queue[0]:stage+':'+run.i,q=task=practiceFor(g,id,run);
 const result=run.result?.verdict;
 noteScene(q.context);
 let action;
 if(result==='self')action=btn('self-pass',q.context?'已核对，继续':'自评通过','primary')+btn('self-retry','我想再练','ghost');
 else if(result){
  action=btn('advance',review?(result==='wrong'?(run.queue.length>1?'先练下一道':'回到这道题'):run.queue.length>1?'下一道错题':'完成这组'):result==='wrong'?'先继续，末尾重练':'继续','primary');
  if(result==='wrong')action+=btn('retry-here','现在再试一次','ghost');
 }else action=btn('answer',q.context||['blank','choice','order'].includes(q.kind)?'检查答案':'对照参考','primary')+
  (review?btn('defer','稍后回来练','ghost'):btn('skip','暂不会，加入回练','ghost'));
 const n=stage==='exam'?examTasks(g).length:review?run.reviewTotal:g.rows.length;
 return '<article class="card" data-stage="'+stage+'" data-kind="'+q.kind+'">'+heading(run,n)+
 (stage==='exam'?'<p class="muted">'+(run.groupChoice?(run.i===0?'本组语境辨析 · 另选一个场景。':'同级固定样题回看 · 可能包含本组之外的语法。'):'同级固定样题回看 · 可能包含本组之外的语法。')+' 不是官方真题原文。</p>':review?'<p class="muted">重做前面没过的题。不会的可以先留到队尾。</p>':'')+
 lessonPrompt(q,run,action)+'</article>';
}
function summary(g,run){
 const sum=type=>Object.entries(run.first).filter(([k,v])=>k.startsWith(type+':')&&v==='ok').length;
 const comp=Object.entries(run.first).filter(([k,v])=>k.startsWith('compose:')&&v==='self-ok').length;
 return '<section class="card" data-stage="done">'+heading(run,g.rows.length)+
 '<p><strong>这组已练完。</strong> 初次表现和回练分开记录。</p>'+
 '<ul><li>接续填空首次命中：'+sum('fill')+' / '+g.rows.length+'</li>'+
 (run.contexts?'<li>造句首次匹配参考：'+sum('compose')+' / '+g.rows.length+'　自评核对 '+comp+' 题</li>':'<li>造句首次自评通过：'+comp+' / '+g.rows.length+'</li>')+
 '<li>题型练习首次答对：'+sum('exam')+' / '+examTasks(g).length+'</li>'+
 '<li>错题回练：'+run.reviewTotal+' 道已处理</li></ul>'+
 nav(btn('next-group',g.number<groups.length?'开始下一组':'返回选组','primary')+btn('restart','再练本组','ghost'))+'</section>';
}
function references(){
 const sources=window.GrammarExamData?.sources?.[level]||{};
 const official=sources.sample||window.GrammarExamData?.official?.[level]||'https://www.jlpt.jp/e/samples/sampleindex.html';
 const isOfficial=url=>typeof url==='string'&&/^https:\/\/www\.jlpt\.jp\//.test(url);
 const safe=isOfficial(official)?official:'https://www.jlpt.jp/e/samples/sampleindex.html';
 const publish=isOfficial(sources.workbook)?' · <a href="'+esc(sources.workbook)+'" target="_blank" rel="noopener noreferrer">JLPT 官方问题集</a>':'';
 return '<footer class="foot"><a href="'+esc(safe)+'" target="_blank" rel="noopener noreferrer">JLPT 官方样题</a>'+publish+'<p>分组进度保存在此浏览器。'+(level==='N5'||level==='N4'?'新场景的练习结果会计入今日小结。':'')+'</p></footer>';
}
function render(focus=false){
 U?.stop();
 task=null;const g=selection(),run=currentRun(),active=per().active&&run;
 try{
  app.innerHTML=(active&&!(run.stage==='done'&&g.number===groups.length)?'<div class="row return-group">'+btn('leave','返回选组','ghost')+'</div>':'')+
   (!active?overview(g,run):run.stage==='learn'?learn(g,run):run.stage==='done'?summary(g,run):renderQuestion(g,run))+references();
 }catch{
  app.innerHTML='<section><p>当前题目没能载入。进度没有被覆盖。</p>'+btn('leave','返回选组','ghost')+'</section>';
 }
 app.removeAttribute('aria-busy');
 if(focus){const h=$('stage-title');if(h){h.tabIndex=-1;h.focus({preventScroll:true});h.scrollIntoView?.({block:'nearest'})}}
}
let restoreGroup=window.BiyoriResume?.requested('groups');
async function open(){
 const tag=++load;
 const explicit=GroupData.levels.find(n=>'#'+n.toLowerCase()===location.hash.toLowerCase());
 let last=state.last;try{last=localStorage.getItem(levelKey)||last}catch{}
 level=explicit||(GroupData.levels.includes(last)?last:'N5');
 if(explicit&&explicit!==last)try{localStorage.setItem(levelKey,explicit)}catch{}
 const requested=level;
 for(const a of document.querySelectorAll('.levels a')){if(a.dataset.level===level)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')}
 const map=level==='N5'||level==='N4'?'./bunpo.html#map':'./grammar-n32.html#'+level.toLowerCase();$('map').href=map;
 app.setAttribute('aria-busy','true');app.innerHTML='<p class="muted">正在加载 '+level+' 语法…</p>';
 try{const c=await GroupData.loadCatalog(level);if(tag!==load)return;catalog=c;groups=GroupData.groupOf(c.rows);
  if(restoreGroup){
   restoreGroup=false;const pos=window.BiyoriResume.current('groups'),p=per();
   if(pos?.level===level&&groups.some(x=>x.id===pos.group)&&p.runs[pos.group]&&p.runs[pos.group].stage!=='done'){
    await guarded(()=>{
     const before=JSON.stringify(state);
     p.selected=pos.group;p.active=true;save(before);
    });
   }
  }
  if(tag===load)render()}
 catch(e){if(tag!==load)return;app.removeAttribute('aria-busy');app.innerHTML='<section><h1>暂时加载不了 '+requested+' 的语法资料</h1><p class="muted">请检查网络，重新打开本页。你之前的学习进度没有被清除。</p>'+nav(btn('reload','重新加载','primary')+'<a class="btn ghost" href="'+map+'">回语法地图</a>')+'</section>'}
}
function clearEntry(run){clearTimeout(pending);run.result=null;run.draft='';run.pick=null;run.order=[];pending=null}
function nextStage(run,g){
 if(run.stage==='learn'){run.stage='fill';run.i=0;return}
 if(run.stage==='fill'){run.stage='compose';run.i=0;return}
 if(run.stage==='compose'){
  // A run already at the exam or correction stage has no new pin, and
  // continues to use the exact archived order/text/choice samples.
  const choice=reserveGroupChoice(g,run);
  if(choice)run.groupChoice=choice;
  run.stage='exam';run.i=0;return
 }
 if(run.stage==='exam'){
  run.queue=Object.keys(run.wrong);run.reviewTotal=run.queue.length;run.stage=run.queue.length?'review':'done';run.i=0;
 }
}
function trail(run,verdict){
 const old=run.first[task.id];if(old===undefined)run.first[task.id]=verdict;
 if(['wrong','skipped','self-wrong'].includes(verdict))run.wrong[task.id]=(run.wrong[task.id]||0)+1;
 if(['ok','self-ok'].includes(verdict))delete run.wrong[task.id];
}
function advance(run,g){
 if(run.stage==='review'){
  const id=run.queue.shift();
  if(run.wrong[id])run.queue.push(id);
  if(!run.queue.length){run.stage='done';run.i=0}
 }else{
  run.i++;
  const limit=run.stage==='exam'?examTasks(g).length:g.rows.length;
  if(run.i>=limit){if(run.stage==='learn')run.reading='done';nextStage(run,g)}
 }
 clearEntry(run);
}
function flash(s){
 const box=$('feedback');
 if(box){box.className='flash miss';box.textContent=s;box.scrollIntoView?.({block:'nearest'})}
}
function mainAction(act,b){
 if(act==='reload')return open();
 if(app.getAttribute('aria-busy')==='true')return;
 guarded(()=>applyAction(act,b),b);
}
function applyAction(act,b){
 const p=per(),g=selection(),run=currentRun();
 if(task){
  const id=run?.stage==='review'?run.queue[0]:run?.stage+':'+run?.i;
  if(!p.active||!run||task.id!==id||task.context&&run.contexts?.[task.context.id]?.[task.m]!==task.context.key)
   return warning(stale);
 }
 const before=JSON.stringify(state);
 let emission;
 const record=verdict=>{
  if(!task?.context)return;
  const c=task.context,row=run.contexts[c.id];
  emission={q:task,event:{verdict,fresh:task.fresh,helped:!!row.hint&&task.m==='compose',
    spelling:verdict==='wrong'&&task.m==='compose'&&!!C.readingIssue?.(c,run.draft),
    syntaxType:verdict==='wrong'?syntaxIssue(task,run.draft)?.type:'',
    repeated:run.first[task.id]!==undefined||run.stage==='review'}};
 };
 if(act==='start-learn'||act==='start-fill'||act==='restart'){
  if(act==='restart'&&!b.dataset.armed){b.dataset.armed='1';b.textContent='确认重新练习';return}
  const candidate=makeRun(g,act==='start-fill'?'fill':'learn');
  if(!candidate){warning('本组场景没有完整载入，请联网刷新。原有进度未变。');return}
  if(run&&act==='restart'){
   (p.previousRuns??={})[g.id]=run;
   if(run.stage==='done')(p.done??={})[g.id]=true;
  }
  p.runs[g.id]=candidate;p.active=true;
 }else if(act==='restore-prior'){
  const prior=p.previousRuns?.[g.id];if(!prior)return;
  if(run){p.previousRuns[g.id]=run;if(run.stage==='done')(p.done??={})[g.id]=true;}
  else delete p.previousRuns[g.id];
  p.runs[g.id]=prior;p.active=true;
 }else if(act==='resume'||act==='show-summary'){if(!run)return;p.active=true}
 else if(act==='leave'){p.active=false}
 else if(act==='next-group'){
  const next=groups[g.number]||(!p.active&&groups[0]);p.active=false;if(next){p.selected=next.id}
 }else if(!run||!p.active){return}
 else if(act==='learn-prev'&&run.stage==='learn'&&run.i>0)run.i--;
 else if(act==='learn-next'&&run.stage==='learn')advance(run,g);
 else if(act==='skip-reading'&&run.stage==='learn'){run.reading='skipped';nextStage(run,g);clearEntry(run)}
 else if(!task){return}
 else if(act==='pick'){
  if(run.result||!task.choices)return;
  run.pick=Number(b.dataset.value);if(!save(before))return;
  for(const q of app.querySelectorAll('[data-act=pick]')){
   const is=q===b;q.setAttribute('aria-pressed',String(is));q.classList.toggle('selected',is);
  }
  return;
 }else if(['arrange','undo-order','clear-order'].includes(act)){
  if(task.kind!=='order'||run.result)return;
  const list=run.order??=[];
  if(act==='arrange'){const i=Number(b.dataset.value);if(Number.isInteger(i)&&i>=0&&i<task.choices.length&&!list.includes(i))list.push(i)}
  if(act==='undo-order')list.pop();
  if(act==='clear-order')list.length=0;
  if(!save(before))return;
  render();app.querySelector('[data-act=arrange]:not(:disabled), [data-act=answer]')?.focus();return;
 }else if(act==='answer'||act==='skip'){
  if(run.result)return;
  if(composing.has($('answer')))return flash('请先确认输入法选字。');
  if(act==='skip'){record('skipped');run.result={verdict:'skipped'};trail(run,'skipped');advance(run,g)}
  else{
   if(task.kind==='choice'&&run.pick===null)return flash('请先选择一个答案。');
   if(task.kind==='order'&&run.order?.length!==task.choices.length)return flash('请先把所有词块排列完。');
   if(!['choice','order'].includes(task.kind)&&!GroupData.normal(run.draft||''))return flash('请先写下你的答案。');
   if(task.kind==='guided'||task.kind==='open'){
    const message=window.BiyoriGrammarEntry?.message(run.draft,task.prompt)
     ?? (/[ぁ-ヶ一-龥々]/.test(run.draft)?'':'请用日语写一句完整的话，再对照参考。');
    if(message)return flash(message);
    if(task.context){
     // Whole-sentence composition has separate flexibility; grouped blanks keep their rubric.
     const composition=task.m==='compose'&&task.kind==='guided';
     const verdict=task.context.band?U.judge(task.context,run.draft,{composition}):C.judge(task.context,run.draft,
       {readings:task.words.map(w=>[w.word,w.kana]),fixed:true,allowPredicate:true,composition,compositionFixed:false});
     if(verdict==='compare'&&(!/[ぁ-ゖァ-ヶ]/.test(run.draft)||C.clean(run.draft).length<3||C.clean(run.draft)===C.clean(task.context.answer)))return flash('请先用日语写出完整句子。');
     const result=verdict==='ok'?'ok':verdict==='wrong'?'wrong':'self';
     run.result={verdict:result,translation:verdict==='translation'};record(result);if(result!=='self')trail(run,result);
    }else run.result={verdict:'self'};
   }else{
    const ok=task.kind==='choice'?run.pick===task.answer:task.kind==='order'?run.order.every((v,i)=>v===task.answer[i]):
     task.context?.band?U.gapCorrect(task.context,run.draft):task.context?
     C.gapJudge(task.context,run.draft,{head:task.head,answer:task.answers[0],tail:task.tail},{readings:task.words.map(w=>[w.word,w.kana])})==='ok':
     task.answers.some(a=>GroupData.normal(a)===GroupData.normal(run.draft));
    if(!ok&&task.kind==='blank'&&C.readingMissing(task.context,task.answers[0]))return flash('这题的注音未载入，未扣分。请刷新后再试。');
    run.result={verdict:ok?'ok':'wrong'};record(run.result.verdict);trail(run,run.result.verdict);
   }
  }
 }else if(act==='self-pass'||act==='self-retry'){
  if(run.result?.verdict!=='self')return;
  run.result.verdict=act==='self-pass'?'self-ok':'self-wrong';record(run.result.verdict);trail(run,run.result.verdict);advance(run,g);
 }else if(act==='retry-here'){
  if(run.result?.verdict!=='wrong')return;
  clearEntry(run);
 }else if(act==='defer'){
  if(run.stage!=='review'||run.result)return;
  advance(run,g);
  if(run.queue.length===1){p.active=false}
 }else if(act==='advance'){
  if(!run.result||run.result.verdict==='self')return;advance(run,g);
 }else return;
 const saved=save(before,emission);
 if(!saved)return;
 render(!['answer','retry-here'].includes(act));
 if(act==='answer'){
  const feedback=$('feedback');feedback?.focus({preventScroll:true});
  feedback?.scrollIntoView?.({block:'nearest'});
  if(run.result?.verdict==='ok'||run.result?.verdict==='wrong'){
   window.GrammarFeedback?.show(run.result.verdict==='ok',feedback);
   const line=task?.context?.ja,voice=window.PagesVoice;
   const quiet=window.BiyoriQuiet?.enabled?.()===true||(()=>{try{return localStorage.getItem('biyori.study.quiet.v1')==='1'}catch{return false}})();
   if(saved&&line&&!quiet&&voice?.auto?.(line)&&voice.hasClip?.(line))U?.speak(line,.9,feedback?.querySelector('.upperVoice'));
  }
 }
 if(act==='retry-here')($('answer')||app.querySelector('.options button:not(:disabled)'))?.focus();
}
app.addEventListener('click',e=>{
 const sound=e.target.closest('[data-upper-play]');
 if(sound&&U){
  const run=currentRun(),g=selection();if(!run||!g)return;
  const c=run.stage==='learn'?cardFor(run,g.rows[run.i],'learn'):run.result?task?.context:null;
  if(c?.ja)U.speak(c.ja,sound.dataset.upperPlay==='slow' ? .68 : .9,sound.parentElement.querySelector('.upperVoice'));
  return;
 }
 const hint=e.target.closest('details[data-context-hint] > summary');
 if(hint&&!hint.parentElement.open&&task?.context&&!currentRun()?.result){
  e.preventDefault();
  guarded(()=>{
   const run=currentRun();if(!run||run.result)return;
   const before=JSON.stringify(state);
   run.contexts[task.context.id].hint=true;
   if(save(before))hint.parentElement.open=true;
  },hint);
  return;
 }
 const b=e.target.closest('[data-act]');if(b)mainAction(b.dataset.act,b)
});
app.addEventListener('change',e=>{
 if(e.target.id!=='select-group')return;
 const id=e.target.value;
 e.target.value=selection().id;
 if(groups.some(g=>g.id===id))guarded(()=>{
  const before=JSON.stringify(state);
  per().selected=id;per().active=false;
  if(save(before)){render();$('select-group')?.focus()}
 },e.target);
});
app.addEventListener('compositionstart',e=>{if(e.target.id==='answer')composing.add(e.target)});
app.addEventListener('compositionend',e=>{composing.delete(e.target)});
app.addEventListener('toggle',e=>{
 if(!e.target.matches?.('details[data-context-hint]')||!e.target.open||!task?.context)return;
 const run=currentRun();if(!run||run.result||run.contexts[task.context.id].hint)return;
 // Native find-in-page can also expand a details panel without a click.
 e.target.open=false;
 e.target.querySelector('summary')?.click();
},true);
app.addEventListener('input',e=>{
 if(e.target.id!=='answer')return;
 const run=currentRun();if(!run||run.result)return;
 run.draft=e.target.value;
 const feedback=$('feedback');if(feedback&&feedback.textContent){feedback.textContent='';feedback.className=''}
 clearTimeout(pending);
 const timer=pending=setTimeout(()=>guarded(()=>{if(pending===timer)save()},e.target),180);
});
app.addEventListener('keydown',e=>{
 if(e.isComposing||composing.has(e.target)||e.keyCode===229||e.defaultPrevented)return;
 if(e.key==='Enter'&&!e.repeat&&e.target.id==='feedback'){
   const next=app.querySelector('[data-act=advance]');if(next){e.preventDefault();next.click()}return;
 }
 if(e.key!=='Enter'||e.target.id!=='answer'||e.target.readOnly)return;
 if(e.target.tagName==='TEXTAREA'&&!e.metaKey&&!e.ctrlKey)return;
 e.preventDefault();const b=app.querySelector('[data-act=answer]');if(b)mainAction('answer',b);
});
window.addEventListener('pagehide',()=>{if(pending){clearTimeout(pending);save()}});
window.addEventListener('hashchange',()=>{if(pending)save();open()});
open();
})();

// Optional iPad writing space. It never reads, grades or stores handwriting.
(()=>{
 const panel=document.getElementById('content');if(!panel)return;
 const active=new WeakMap();
 const top=(e,c)=>[ (e.clientX-c.getBoundingClientRect().left)*c.width/c.getBoundingClientRect().width,(e.clientY-c.getBoundingClientRect().top)*c.height/c.getBoundingClientRect().height ];
 function add(){
  const box=panel.querySelector('article[data-stage="compose"],article[data-stage="fill"],article[data-stage="review"]');
  const field=box?.querySelector('#answer');if(!field||box.querySelector('details.handwrite'))return;
  const pad=document.createElement('details');pad.className='handwrite';
  pad.innerHTML='<summary>手写草稿（可选）</summary><p>可用手指或 Apple Pencil。这里不判字，答案仍在上面的输入框提交。</p><canvas width="680" height="190" aria-label="手写草稿区域"></canvas><button type="button" class="ghost">清空草稿</button>';
  field.after(pad);
  const c=pad.querySelector('canvas'),ctx=c.getContext?.('2d');if(!ctx)return;
  ctx.strokeStyle='#20365f';ctx.lineWidth=3.8;ctx.lineCap='round';ctx.lineJoin='round';
  c.addEventListener('pointerdown',e=>{if(active.has(c))return;e.preventDefault();const p=top(e,c);active.set(c,{id:e.pointerId,p});c.setPointerCapture?.(e.pointerId);ctx.beginPath();ctx.moveTo(...p);ctx.lineTo(p[0]+.01,p[1]);ctx.stroke()});
  c.addEventListener('pointermove',e=>{const v=active.get(c);if(!v||v.id!==e.pointerId)return;const p=top(e,c);ctx.beginPath();ctx.moveTo(...v.p);ctx.lineTo(...p);ctx.stroke();v.p=p});
  for(const t of ['pointerup','pointercancel','lostpointercapture'])c.addEventListener(t,e=>{if(active.get(c)?.id===e.pointerId)active.delete(c)});
  pad.querySelector('button').onclick=()=>ctx.clearRect(0,0,c.width,c.height);
 }
 new MutationObserver(add).observe(panel,{childList:true,subtree:true});add();
})();
