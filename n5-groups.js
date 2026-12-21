/* N5 study groups use a stable snapshot of word IDs and independent queues. */
globalThis.N5Groups=(()=>{
 const storage='biyori.n5.groups.v1',dlg=$('groupDialog'),body=$('groupBody');
 const quickSizes=[5,10,15,20];
 const sizeOK=n=>Number.isInteger(n)&&n>=1&&n<=673;
 const word=i=>Number.isInteger(i)&&i>=0&&i<673;
 const idList=a=>Array.isArray(a)&&a.length<=673&&a.every(word)&&new Set(a).size===a.length;
 const blank=()=>({size:10,done:[],active:null});
 const draftIdentity=(a,phase,i,retryOnly=false)=>[a.pick,a.ids,phase,i,a.queue.length,retryOnly,...(a.readingProof?.step?['reading-check']:[])]
 function exposeShelf(i){
  const resume=window.BiyoriResume;
  if(!resume)return;
  try{
   const book=JSON.parse(localStorage.getItem(storage)||'null'),a=book&&validate(book).active;
   if(a&&a.queue[0]===i&&['recall','dictation','spelling'].includes(a.phase))
    resume.markDraftAssisted('n5-group',draftIdentity(a,a.phase,i));
  }catch{/* A corrupt or stale group must not be changed by browsing. */}
 }
 // New groups start with empty proof. On an older, unfinished group,
 // keep the current queue, including any deferred dictation, untouched.
 // Only a word already past its old, copyable recall needs one check.
 function needsCheck(i,p){
  return p==='context'?N5Reading.sceneReading(bank[i],scenes[i].slice(2)):!!N5Reading.presentation(p,bank[i])
 }
 function prime(a){
  if(!a||a.readingProof)return
  const past=['dictation','context','ready'].includes(a.phase),left=new Set(a.queue)
  const ids=a.ids.filter(i=>(past||a.phase==='recall'&&!left.has(i))&&needsCheck(i,'recall'))
  a.readingProof={step:null,pending:ids.length?{recall:ids}:{}}
  if(a.phase==='ready')Object.assign(a,checkNext(a))
 }
 function checkNext(a,last){
  const ids=!a.readingProof.step&&a.readingProof.pending.recall
  const {contextDone,unheard,...keep}=a
  return ids?{...keep,phase:'recall',queue:Ten.shuffle(ids,last),readingProof:{step:'recall',pending:{recall:ids}}}:
   {...keep,phase:'ready',queue:[],readingProof:{step:null,pending:{}}}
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
 function validate(raw){
  if(!raw||!sizeOK(raw.size)||!idList(raw.done))throw Error('N5 分组数据无效');
  const s=raw.active;
  if(s){
   if(s.focus===true&&(s.pick!=null||s.ids?.length>Math.max(...quickSizes)||!['study','recall','ready'].includes(s.phase)||!idList(s.aided??[])||(s.aided??[]).some(i=>!s.ids?.includes(i))))throw Error('N5 快速分组数据无效');
   if(!idList(s.ids)||!s.ids.length||!idList(s.queue)||!idList(s.missed)||(s.pick==null?s.ids.some(i=>raw.done.includes(i)):
       !GroupPicker.valid(s.pick,raw.size,673,s.ids.length)||s.ids.some(i=>Math.floor(i/raw.size)+1!==s.pick))||
      ![...s.queue,...s.missed].every(i=>s.ids.includes(i))||![...Ten.steps,'ready'].includes(s.phase)||
      !Number.isInteger(s.cursor)||s.cursor<0||s.cursor>=s.ids.length||
      !Ten.validDeferred(s)||!validN5ReadingProof(s)||(Ten.steps.slice(1).includes(s.phase)!==!!s.queue.length))throw Error('N5 分组数据无效');
  }else if(s!==null)throw Error('N5 分组数据无效');
  const out=JSON.parse(JSON.stringify({size:raw.size,done:raw.done,active:s}))
  prime(out.active)
  return out
 }
 let savedRaw=null
 function read(){const raw=localStorage.getItem(storage);const found=raw?validate(JSON.parse(raw)):blank();savedRaw=raw;return found}
 function sameSave(){
  try{if(localStorage.getItem(storage)===savedRaw)return true}catch{$('groupTip').textContent='无法核对分组记录，本次未提交。';return false}
  $('groupTip').textContent='另一页面已更新分组进度。本页没有覆盖，请刷新后继续。';return false
 }
 let data,loadFailed=false;
 try{data=read()}catch{data=blank();loadFailed=true}
 let shown=null,studyIndex=null;
 function taskName(a){
  if(a?.focus&&a.phase==='recall')return '例句拼写';
  if(!a||!a.queue.length)return Ten.names[a?.phase]||'待完成'
  const p=a.phase,i=a.queue[0]
  return (a.readingProof?.step?'读音补测 · ':'')+(needsCheck(i,p)?
   (p==='context'?'例句选读音':N5Reading.names[p]):Ten.names[p])
 }
 function refreshButton(){
  const a=data.active;
  $('groupHint').textContent=a?(a.pick?'第 '+a.pick+' 组 · ':'')+a.ids.length+' 词 · '+taskName(a):'每组 '+data.size+' 词 · 已通过 '+data.done.length+'/673';
  if(typeof bindRecognition==='function')bindRecognition({canStart,recognize});
  $('learnGroupLabel').textContent='自选分组';
  $('focusTenLabel').textContent=a?'继续本组（'+a.ids.length+' 词）':'开始背词';
  $('focusTenHint').textContent=a?taskName(a):'词卡 → 拼写';
 }
 let writing=false
 // Commit before moving the displayed queue, including the final answer.
 // Record/daily/notebook and the group state share the N5 write lock.
 async function write(build,checkGroup=true){
  if(writing)return
  writing=true
  const expected=savedRaw
  try{
   const result=await BiyoriStudyWrite.transaction(tx=>{
    if(checkGroup&&tx.read(storage)!==expected)throw Error('学习记录已在另一个页面更新。本页没有覆盖，请刷新后继续。')
    const out=build(tx);if(!out)return
    if(out.group)tx.set(storage,validate(out.group))
    return out
   })
   if(!result)return
   if(result.group){
    const persisted=validate(result.group)
    savedRaw=JSON.stringify(persisted);data=persisted
    if(!data.active)window.BiyoriResume?.clear('n5-group')
    refreshButton()
   }
   if(result.records){
    record=result.records.record;N5Daily.accept(result.records.daily);undo=[];stats()
   }
   result.report?.();$('groupTip').textContent=''
   return result
  }catch(e){writeNotice(e,$(dlg.hidden?'tips':'groupTip'))}
  finally{writing=false}
 }
 async function save(next){return !!await write(()=>({group:next}))}
 function stageRestore(tx,raw){tx.set(storage,validate(raw))}
 function acceptRestore(){
  if(dlg.hidden===false)close()
  try{data=read();loadFailed=false}catch{loadFailed=true}
  refreshButton()
 }
 async function begin(size,seed,focus=false){
  if(!sizeOK(size)||data.active||!sameSave())return false;
  const done=new Set(data.done);
  const available=all.filter(i=>!done.has(i)&&i!==seed);
  // Keep the existing shuffled order within each tier; prioritize unseen words.
  const ids=(focus?available.filter(i=>!state(i)):[...(word(seed)?[seed]:[]),...available.filter(i=>!state(i)),...available.filter(i=>state(i)===2),...available.filter(i=>state(i)===1)]).slice(0,size);
  if(!ids.length)return false;
  const only=word(seed)&&ids.length===1
  return await save({...data,size:focus?data.size:size,active:{ids,cursor:word(seed)&&!only?1:0,phase:only?'meaning':'study',queue:only?ids.slice():[],missed:[],...(focus?{focus:true,aided:[]}:{} )}})
 }
 async function beginTest(s,phase){
  const next={...s,phase,queue:Ten.shuffle(s.ids,s.ids[s.cursor])}
  return await save({...data,active:next})
 }
 function canStart(i){return !loadFailed&&!data.active&&word(i)&&!data.done.includes(i)}
 async function recognize(i){
  if(!canStart(i))return setup()
  if(await begin(10,i))show()
 }
 async function quickTen(size=10){
  if(!quickSizes.includes(size))size=10;
  if(loadFailed||data.active)return setup();
  if(!all.some(i=>!state(i)&&!data.done.includes(i))){
   page('没有未开始的新词','<p>已认读的词和到期复习还可以继续练。现有记录没有改动。</p><button class="main" id="focusReview">查看复习</button>');
   $('focusReview').onclick=review;return;
  }
  if(await begin(size,undefined,true)){show();return true}return false;
 }
 function scored(s,ok,helped=false){
  let next={...s,queue:s.queue.slice(),missed:s.missed.slice()}
  const i=next.queue.shift();
  if(!ok){next.queue.push(i);if(!next.missed.includes(i))next.missed.push(i)}
  if(next.focus&&helped&&ok&&!next.aided.includes(i))next.aided=[...next.aided,i];
  if(!next.queue.length){
   next=next.focus?{...next,phase:'ready'}:(!next.readingProof.step&&Ten.advance(next,i))||checkNext(next,i)
  }
  return next
 }
 function finalize(tx,a){
  const records=a.focus?N5Daily.enrollFocusGroup(tx,a.ids,a.missed,a.aided??[]):N5Daily.enrollGroup(tx,a.ids,a.missed)
  const group={...data,done:[...new Set([...data.done,...a.ids])],active:null}
  return {group,records,finished:{...a,dailyHeld:records.dailyHeld}}
 }
 async function complete(){
  const a=data.active;
  if(!a||a.phase!=='ready'||!sameSave())return false;
  return !!await write(tx=>finalize(tx,a))
 }
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 // The shelf and numbered practice share the page but never own the
 // keyboard, buttons, or launcher at the same time. Guard queued/synthetic
 // events as well as hiding the controls, without resetting the shelf.
 const workspace=dlg.closest('.workspace');
 const shelf=[...workspace.querySelectorAll('.toolbar,#n5ShelfScope,#stage,.foot,#aside')];
 function showGroup(open){
  dlg.hidden=!open;
  workspace.classList.toggle('group-active',open);
  if(!open)delete dlg.dataset.focusPhase;
  for(const el of shelf){
   el.hidden=open;
   el.toggleAttribute('inert',open);
  }
 }
 for(const event of ['click','input','change','submit'])workspace.addEventListener(event,e=>{
  if(dlg.hidden||!shelf.some(el=>el.contains(e.target)))return;
  if(e.target===$('group'))$('group').value=g;
  e.preventDefault();e.stopImmediatePropagation();
 },true);
 function page(title,html,retryOnly=false){
  stop();shown=null;studyIndex=null;
  const a=retryOnly?null:data.active;
  if(a?.focus)dlg.dataset.focusPhase=a.phase;else delete dlg.dataset.focusPhase;
  $('groupTitle').textContent=a?.pick&&a.phase!=='study'?'第 '+a.pick+' 组'+(title==='练习'?'':' · ')+title:title;
  $('groupTip').textContent='';
  body.innerHTML=html;
  const opening=dlg.hidden;
  $('n5GroupScope').hidden=!!a?.focus;
  $('n5GroupScope').textContent=retryOnly?'N5 · 错题本':!a?'学习小组':
   a.pick?'学习小组 · 按 '+data.size+' 词分组'+(a.ids.length<data.size?' · 本组 '+a.ids.length+' 词':''):
   '学习小组 · 本组 '+a.ids.length+' 词';
  showGroup(true);
  if(a?.focus&&['study','recall'].includes(a.phase)){dlg.scrollTop=0;return;}
  const top=dlg.getBoundingClientRect().top,header=document.querySelector('header').getBoundingClientRect().bottom;
  if(opening||top<header)window.scrollBy(0,top-header-8);
 }
 function knownPool(){return all.filter(i=>state(i)===1&&!data.done.includes(i))}
 function setup(){
  if(loadFailed){page('无法读取已保存分组','<p>这台设备的分组记录无法读取。没有覆盖原数据；如果手上有备份，可在设置中恢复。</p>');return}
  if(data.active)return show();
  if($('changeN5Group'))$('changeN5Group').hidden=true
  const knownCount=Math.min(10,knownPool().length),done=data.done.length===673
  page(done?'N5 全库已完成':'选组练习','<p>'+Ten.guide+'答错排到本轮末尾，通过后再安排复习。</p>'+
   GroupPicker.form(data.size,673)+(knownCount?'<button id="tenKnown">用已会词直接练 · '+knownCount+' 词</button>':'')+
   (done?'<button id="groupReview">查看复习任务</button>':''));
  if(done)$('groupReview').onclick=review
  if(knownCount)$('tenKnown').onclick=async()=>{
   if(data.active)return show()
   if(!sameSave())return
   const ids=Ten.shuffle(knownPool()).slice(0,10)
   if(!ids.length)return setup()
   if(await beginTest({ids,cursor:ids.length-1,missed:[]},'meaning'))show()
  };
  // The shelf numbers in N5 are original word IDs + 1. Mix within the
  // selected range so a 40-word group still matches the existing 17 groups.
  GroupPicker.bind({shelf:bank.map((_,i)=>i),done:data.done,label:i=>bank[i][0],scope:()=>+$('group').value,
   arrange(ids){const selected=new Set(ids);return all.filter(i=>selected.has(i))},
   async start(size,pick,ids){
    if(data.active)return show()
    if(!sameSave())return
    const started=pick?await save({...data,size,active:{pick,ids,cursor:0,phase:'study',queue:[],missed:[]}}):await begin(size)
    if(started)show()
   }
  })
 }
 function review(){close();$('reviewDay').click()}
 function bindSound(i,autoplay,example){
  const b=$('groupAudio');b.onclick=()=>play(b,clip(i,false,false,true));
  if(autoplay&&prefs.autoWord){if(example)readStudyCard(i,b,example,true);else playN5Automatic(b,clip(i,false,false,true),'autoGroup')}
 }
 function show(){return render(data.active)}
 function retry(i,task){
  const a=BiyoriEvidence.n5Task(i,task)
  if(!a||!word(i))return false
  const item=globalThis.N5Notebook.snapshot()?.[i]?.[a.task]
  if(!item||item.correctedAt!==null){globalThis.N5Notebook.open();return false}
  if(a.lane==='day'&&N5Daily.retry(i,a.task))return true
  const practice=a.lane==='legacy'||a.scene&&!N5Daily.contextFor(i,a.task)
  render({ids:[i],cursor:0,phase:a.phase,queue:[i],missed:[],retryTask:a.task,retryTicket:item.lastAt,practice},true)
  return true
 }
 function syncStudy(changeTranslation=true){
  if(studyIndex===null||dlg.hidden)return
  $('groupSentence').innerHTML=sentenceMarkup(studyIndex)
  if(changeTranslation)translate(prefs.trans)
 }
 function translate(show){
  $('groupCn').hidden=!show
  $('groupTrans').textContent=show?'隐藏中文':'显示中文'
  $('groupTrans').setAttribute?.('aria-expanded',String(show))
 }
 function finishScreen(a){
  if($('changeN5Group'))$('changeN5Group').hidden=true
  const held=a.dailyHeld?.length||0
  if(a.focus){
   const remaining=all.filter(i=>!state(i)&&!data.done.includes(i)).length;
   page('这一组背完了','<p>本组 '+a.ids.length+' 词完成拼写确认。'+(a.missed.length?a.missed.length+' 词订正后通过。':'')+(a.ids.length>held?'已安排复习。':'')+'</p>'+(remaining?'<button class="main" id="focusNext">选词数，开始下一组</button>':'')+'<button id="focusDoneReview">查看复习</button>');
   if(remaining)$('focusNext').onclick=()=>{
    const entry=$('n5EntryStart');if(!entry)return quickTen();
    close();setTimeout(()=>{if(dlg.hidden)entry.click()},0);
   };
   $('focusDoneReview').onclick=review;return;
  }
  page('本组已完成','<p>本组 '+(a.ids.length-held)+' 词已加入间隔复习，'+a.missed.length+' 词订正后通过。</p>'+
   (held?'<p>'+held+' 词仍有每日错题，需在每日词汇订正后排期。</p>':'')+'<p lang="ja">'+a.missed.map(i=>esc(bank[i][0])).join('　')+'</p><button class="main" id="groupReview">查看复习任务</button><button id="groupNextSet">开始下一组</button>');
  $('groupReview').onclick=review;$('groupNextSet').onclick=setup;
 }
 function render(a,retryOnly=false){
  if(!a)return setup();
  const token=retryOnly?'n5-retry':'n5-group',meta={id:a.phase==='study'?a.ids[a.cursor]:a.queue[0],phase:a.phase,...(a.retryTask?{sub:a.retryTask}:{})};
  noteN5Test(token);
  if(a.phase!=='ready')window.BiyoriResume?.mark(token,meta);
  let discardDraft;
  const switchGroup=$('changeN5Group')
  if(switchGroup){
   switchGroup.hidden=retryOnly||a.focus===true||a.phase==='ready'
   switchGroup.onclick=async()=>{
    if(!data.active||retryOnly||!sameSave())return
    if(!confirm('重选分组会结束当前未完成的练习，不能恢复这组的答题位置。已通过的组、错题本和复习记录都会保留。确定重选吗？'))return
    if(sameSave()&&await save({...data,active:null})){discardDraft?.();setup()}
   }
  }
  if(a.phase==='ready'){
   page('整组通过','<p>本组 '+a.ids.length+' 词已通过全部练习，其中 '+a.missed.length+' 词是订正后通过。</p><button class="main" id="groupFinish">加入间隔复习</button>');
   $('groupFinish').onclick=async()=>{
    if(!await complete())return;
    if(!dlg.hidden)finishScreen(a)
   };
   // Final correct answer is sufficient; the button is an idempotent retry when storage fails.
   $('groupFinish').click();
   return;
  }
  if(a.phase==='study'){
   const i=a.ids[a.cursor],[w,k,z]=bank[i];
   page(a.pick?'第 '+a.pick+' 组词卡':'认读词卡',(a.focus?'':Ten.track('study'))+'<p class="focusStage"> '+ (a.cursor+1) +' / '+a.ids.length+'　'+(a.focus?'先认读，不计分':'先认读，不计入通过')+'</p><div class="entry tenCard"><div class="term">'+n5CardReading(k)+'<h2 lang="ja">'+esc(w)+'</h2>'+n5CardReading(k,true)+(window.BiyoriN5Pitch?.render(i,w,k)||'')+(window.BiyoriWordPOS?.render('N5',i,'',w)||window.BiyoriWordUsage?.marks(w,k)||'')+'<p>'+esc(z)+'</p><button class="speak" id="groupAudio">'+soundIcon+'听读音</button>'+(bank[i][4]&&PagesVoice.hasWord?.('N5:'+i,bank[i])?'<button type="button" class="legacy-word-voice" id="groupNativeWord">真人录音</button>':'')+'</div>'+art(i)+'</div><p id="groupSentence" class="jp" lang="ja">'+sentenceMarkup(i)+'</p><p id="groupCn" lang="zh-CN" '+(prefs.trans?'':'hidden')+'>'+esc(scenes[i][4])+'</p><div class="row tenCn"><button id="groupTrans" aria-controls="groupCn"></button><button id="tenExample">听例句</button>'+sentenceSpeed()+'</div>'+(window.BiyoriWordUsage?.memory(w,k)||'')+'<div class="row"><button id="groupBack" '+(!a.cursor?'disabled':'')+'>上一词</button><button class="warm" id="groupHold">待复习</button><button class="main" id="groupAdvance">'+(a.cursor+1===a.ids.length?(a.focus?'认识，开始拼写':'认识，开始选词'):'认识，下一词')+'</button></div>');
   window.BiyoriN5ReadingLayout?.arrange(body,true);
   window.BiyoriCardFlip?.warm(n5Photo(a.ids[a.cursor+1]),n5Photo(a.ids[a.cursor-1]));
   studyIndex=i;translate(prefs.trans);$('groupTrans').onclick=()=>setExampleTranslation(!prefs.trans)
   bindSound(i,false,$('tenExample'));
   if($('groupNativeWord'))$('groupNativeWord').onclick=e=>play(e.currentTarget,clip(i,false,true),'word');
   bindSentence($('tenExample'),()=>clip(i,true,false,true));
   async function move(delta,hold=false){
    if(a!==data.active||!sameSave()||a.cursor+delta<0)return
    const cursor=a.cursor+delta
    if(hold){
     // A self-mark is not a wrong answer. Keep the normal spelling queue and
     // persist the review flag and the group's position in the same write.
     const next=cursor===a.ids.length?
       {...a,phase:a.focus?'recall':'meaning',queue:Ten.shuffle(a.ids,i)}:{...a,cursor};
     if(await write(tx=>({group:{...data,active:next},records:stageMark(tx,i,2)})))show();
     return;
    }
    if(cursor===a.ids.length?await beginTest(a,a.focus?'recall':'meaning'):await save({...data,active:{...a,cursor}}))show()
   }
   $('groupBack').onclick=()=>move(-1)
   $('groupHold').onclick=()=>move(1,true)
   $('groupAdvance').onclick=()=>move(1)
   const auto=window.BiyoriCardControls?.bind(body,{
    active:()=>!dlg.hidden&&!$('dayDialog').open&&!$('prefs').open&&a===data.active,
    previous:$('groupBack'),next:$('groupAdvance'),example:$('tenExample'),stop,autoRead:ok=>readStudyCard(i,$('groupAudio'),$('tenExample'),true,ok),
    loop:{level:'N5',ids:a.ids,current:i,gloss:z,group:true,anchor:$('groupAudio')}
   });
   if(!auto)bindSound(i,true,$('tenExample'));
   return;
  }
  const phase=a.phase,i=a.queue[0],[w,k,z,alt]=bank[i],hear=phase==='dictation';
  const reading=!hear&&N5Reading.presentation(phase,bank[i]),supplement=!!a.readingProof?.step
  const scene=phase==='context'?N5Daily.sceneFor(i,'g'):null,task=retryOnly?a.retryTask:scene?.task??(phase==='spelling'?'gspell':phase)
  const showKanaHint=phase==='spelling'&&(!retryOnly||task==='gspell')
  const focusHead=a.focus?'<p class="focusStage">剩 '+a.queue.length+' / '+a.ids.length+' 词</p>':Ten.track(phase,reading?'读音':undefined)
  const practice=!!a.practice
  const caution=practice?'<p>旧记录没有可验证的原题。下面是相近复练，不计分，也不修改旧错题。</p>':''
  // Group/shelf tickets never consume a different daily or group phase.
  async function gradeAttempt(ok,val,hint){
   if(dlg.hidden||!retryOnly&&(a!==data.active||a.phase!==phase||a.queue[0]!==i||!sameSave()))return
   if(practice)return {practice:true}
   const grade=await write(tx=>{
    const exposed=hint?.(tx)===true
    const report=N5Notebook.stage(tx,i,task,ok,val,showKanaHint||exposed,{
     presentation:scene?.presentation,supplement,ticket:retryOnly?a.retryTicket:undefined
    }).commit
    if(retryOnly)return {report,exposed}
    const next=scored(a,ok,exposed)
    return next.phase==='ready'?{...finalize(tx,next),report,exposed}:{group:{...data,active:next},report,exposed}
   },!retryOnly)
   if(!grade)return
   if(retryOnly&&ok){window.BiyoriResume?.clear(token,meta);if(task==='fspell')syncNotebookSpelling(i,phase,val)}
   return grade
  }
 const retryNext=ok=>ok?()=>{close();globalThis.N5Notebook.open()}:()=>retry(i,task)
  const retryLabel=ok=>ok?'返回错题本':'再试一次'
  if(Ten.choice(phase)){
   const view=scene?.view??N5Reading.choice(bank[i],phase,scenes[i].slice(2))
   const item=Ten.question(a,all,n=>bank[n],view)
   page(practice?'相近复练':retryOnly?'错题复练':a.pick?'练习':'分组练习',caution+item.html,retryOnly)
   let result
   item.bind(async (ok,val)=>{
    result=await gradeAttempt(ok,val)
    if(!result)return
    stop()
    if(retryOnly)return {error:'还没答对，可以再试一次。',
     done:'<button class="main" id="groupAfter">'+retryLabel(ok)+'</button>',after:retryNext(ok)}
    return {phase:result.finished?'ready':data.active.phase,nextTitle:taskName(data.active)}
   },()=>result?.finished?finishScreen(result.finished):show(),b=>play(b,clip(i)),b=>play(b,clip(i,true),'sentence'))
   return
  }
  page((practice?'相近复练 · ':retryOnly?'错题复练 · ':'')+(retryOnly&&phase==='spelling'&&!showKanaHint?(reading?'拼写读音':'单词拼写'):taskName(a)),caution+focusHead+(supplement?'<p>保留旧组进度，只补一次无提示读音核对。</p>':'')+(retryOnly||a.focus?'':'<p>本轮剩 '+a.queue.length+' / '+a.ids.length+' 词</p>')+(!hear?'<div class="clue"><h3>'+esc(z)+'</h3>'+(reading?'<p>'+N5Reading.instruction+'</p>':'')+(showKanaHint?Ten.hint(k):'')+'</div>'+(a.focus?N5Daily.spellingContext(i):''):'<p>听读音写日语，同音词请用假名。</p><button id="groupAudio">播放单词</button>')+'<form id="groupForm"><input id="groupInput" lang="ja" aria-label="本组答案" placeholder="'+(reading?N5Reading.placeholder:'输入假名或日语写法')+'" maxlength="100" autocorrect="off" autocomplete="off" spellcheck="false" autocapitalize="off"><button id="groupCheck" class="main">检查</button></form><button id="groupForget">想不起来</button><div id="groupFeedback" role="status" aria-live="polite"></div>',retryOnly);
  if(!hear)showN5SpellingPrompt(body.querySelector('.clue'),$('groupFeedback'),i)
  let heard=false;
  if(hear){
   const b=$('groupAudio');
   b.onclick=()=>play(b,clip(i),'word',()=>{heard=true});
   if(!retryOnly)Ten.defer(a,async next=>{if(a===data.active&&sameSave()&&await save({...data,active:next}))show()});
   if(prefs.autoWord)playN5Automatic(b,clip(i),'word',()=>{heard=true},true,null);
  }
  const el=$('groupInput');shown=el;
  const accepted=input=>n5Accepts(w,input,k,hear?null:alt,z)
  const retype=()=>reading&&N5Reading.neutral(z,w,k,alt,el,$('groupFeedback'))
  el.oninput=()=>{if(el.isConnected&&!el.readOnly)$('groupFeedback').textContent=''}
  const resume=window.BiyoriResume,identity=draftIdentity(a,phase,i,retryOnly);
  let shelfHint=false;
  const helped=tx=>!retryOnly&&(shelfHint||resume?.isDraftAssisted?.(token,identity,tx?.read)===true);
  const drop=resume?.bind(el,token,meta,identity,100,retryOnly?undefined:{
   onRestore:hint=>{
    if(!hint)return
    shelfHint=true
    if(shown===el&&el.isConnected)$('groupFeedback').textContent='已查看词卡，这次答对按提示练习。'
   },
   isAssisted:()=>helped()
  });
  discardDraft=drop;
  let submitting=false;
  async function answer(forgot=false,auto=false){
   if(submitting||shown!==el||el.readOnly||Spelling.busy(el))return;
   const val=el.value,fb=$('groupFeedback');
   if(hear&&!heard){fb.textContent='还没播完读音，不记错。请播放后再作答。';return}
   if(!forgot&&!Spelling.kana(val)){fb.textContent='请先输入答案。';return}
   const ok=!forgot&&accepted(val);
   if(!forgot&&!ok&&retype())return
   if(!forgot&&!ok&&Spelling.promptWordFormat(el,fb,accepted))return
   if(!hear&&!forgot&&!ok&&Spelling.promptN5NearWord(bank[i],el,fb)){shelfHint=true;drop?.refresh?.();return}
   if(hear&&!forgot&&!ok&&Spelling.promptHomophone('N5:'+i,bank[i],el,fb))return
   submitting=true;let result
   try{result=await gradeAttempt(ok,forgot?'':val,helped)}finally{submitting=false}
   if(!result)return
   drop?.()
   if(shown!==el||!el.isConnected)return
   $('groupDefer')?.remove()
   const next=result.finished?'ready':(data.active?.phase||phase)
   const readAnswer=!hear&&!forgot
   if(result.finished&&!auto&&!readAnswer)return finishScreen(result.finished)

   stop();el.readOnly=true;el.className=ok?'ok':'wrong';$('groupCheck').hidden=$('groupForget').hidden=true;
   fb.className=ok?'ok':'wrong';
   const sense=ok&&!hear&&AnswerSenses.resolved(w,k,val)
   const typed=Spelling.kana(val),detail=!ok&&!forgot&&/^[ぁ-ゖ一-龯々ー]+$/.test(typed)?errorHint(typed,/[一-龯々]/.test(typed)?w:Spelling.kana(k)):'';
   fb.innerHTML=Ten.feedback(ok,ok?(result.exposed?'提示后答对':'通过'):retryOnly?'还没答对，可以再试一次。':'已记入错题本，稍后再考这词。')+detail+'<p lang="ja">'+esc(w)+'（'+esc(sense?BiyoriReadingDisplay.kana(sense.reading):BiyoriReadingDisplay.kana(k)+(alt?(hear?'；另读 '+BiyoriReadingDisplay.kana(alt)+'，本题按录音判定':' / '+BiyoriReadingDisplay.kana(alt)):''))+'） · '+esc(sense?sense.meaning:z)+'</p>'+(sense?'<p lang="ja">'+AnswerSenses.jp(sense,prefs.ruby)+'</p><small>'+AnswerSenses.credit(sense)+'</small>':a.focus?N5Daily.spellingContext(i,true):'')+'<div class="row"><button id="groupReplay">听单词</button><button id="groupReplayScene">听完整例句</button>'+sentenceSpeed()+'<button class="main" id="groupAfter">'+(retryOnly?retryLabel(ok):result.finished?'查看结果':next!==phase?'开始'+taskName(data.active):'下一题')+'</button></div>';
   if(practice)fb.insertAdjacentHTML('afterbegin','<p>相近复练 · 没有计分，旧错题仍保留。</p>')
   if(!hear&&!forgot)showN5SpellingArt(fb,i,sense)
   $('groupReplay').onclick=e=>play(e.currentTarget,sense?sense.word:clip(i))
   const exampleSource=()=>sense?sense.sentence:clip(i,true,false,readAnswer)
   bindSentence($('groupReplayScene'),exampleSource)
   $('groupAfter').onclick=retryOnly?retryNext(ok):()=>{if(result.finished)finishScreen(result.finished);else show();if(shown)shown.focus({preventScroll:true})};$('groupAfter').focus({preventScroll:true});
   const proceed=()=>Spelling.proceed($('groupAfter'),()=>prefs.auto&&!dlg.hidden&&shown===el&&!$('prefs').open&&!fb.querySelector('.speaking'))
   if(readAnswer){
    fb.scrollIntoView?.({block:'nearest'})
    playN5Automatic($('groupReplay'),sense?sense.word:clip(i,false,false,true),'word',ok&&!retryOnly?proceed:undefined)
   }else if(ok&&prefs.auto&&!retryOnly)proceed()
   else fb.scrollIntoView?.({block:'nearest'})
  }
  Spelling.watch($('groupForm'),'#groupInput',()=>{
   if(dlg.hidden||shown!==el)return
   if(accepted(el.value))answer(false,true)
   else retype()
  });
  $('groupForm').onsubmit=e=>{e.preventDefault();Spelling.submit(el,()=>answer(),()=>{$('groupFeedback').textContent='请先确认日语输入法候选词，再点检查。'})};
  $('groupForget').onclick=()=>answer(true);
 }
 $('learnGroup').onclick=setup;
 $('focusTen').onclick=quickTen;
 $('openN5Notebook').onclick=()=>{stop();globalThis.N5Notebook.open()};
 function close(){shown=null;stop();globalThis.N5Notebook?.leaveRetryLink();showGroup(false);$('focusTen').focus({preventScroll:true});watchShelfAnswer()}
 $('closeGroup').onclick=()=>{
  close();
  if(word(id))window.BiyoriResume?.mark('n5-card',{id});
 };
 window.addEventListener('storage',e=>{if((e.key===storage||e.key===null)&&dlg.hidden){try{data=read();loadFailed=false;refreshButton()}catch{loadFailed=true}}});
 refreshButton();

 const seek=new URLSearchParams(location.search),original=seek.get('retry');
 if(original!==null){
  const match=/^(0|[1-9]\d{0,2})-([a-z0-9]{1,9})$/.exec(original);
  if(!match||!retry(+match[1],match[2]))globalThis.N5Notebook?.open();
 }else if(seek.get('notebook')==='1')globalThis.N5Notebook?.open();
 else{
  if(!loadFailed&&window.BiyoriResume?.requested('n5-group')&&data.active)show();
  if(window.BiyoriResume?.requested('n5-retry')){
   const pos=window.BiyoriResume.current('n5-retry');
   if(pos)retry(pos.id,pos.sub??pos.phase);
  }
 }
 return {startFocused:quickTen,snapshot:()=>JSON.parse(JSON.stringify(data)),validate,stageRestore,acceptRestore,canStart,recognize,retry,close,syncStudy,exposeShelf};
})();
