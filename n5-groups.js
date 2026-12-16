/* N5 study groups use a stable snapshot of word IDs and independent queues. */
globalThis.N5Groups=(()=>{
 const storage='biyori.n5.groups.v1',dlg=$('groupDialog'),body=$('groupBody');
 const sizeOK=n=>Number.isInteger(n)&&n>=1&&n<=673;
 const word=i=>Number.isInteger(i)&&i>=0&&i<673;
 const idList=a=>Array.isArray(a)&&a.length<=673&&a.every(word)&&new Set(a).size===a.length;
 const blank=()=>({size:10,done:[],active:null});
 function validate(raw){
  if(!raw||!sizeOK(raw.size)||!idList(raw.done))throw Error('N5 分组数据无效');
  const s=raw.active;
  if(s){
   if(!idList(s.ids)||!s.ids.length||!idList(s.queue)||!idList(s.missed)||(s.pick==null?s.ids.some(i=>raw.done.includes(i)):
       !GroupPicker.valid(s.pick,raw.size,673,s.ids.length)||s.ids.some(i=>Math.floor(i/raw.size)+1!==s.pick))||
      ![...s.queue,...s.missed].every(i=>s.ids.includes(i))||![...Ten.steps,'ready'].includes(s.phase)||
      !Number.isInteger(s.cursor)||s.cursor<0||s.cursor>=s.ids.length||
      !Ten.validDeferred(s)||(Ten.steps.slice(1).includes(s.phase)!==!!s.queue.length))throw Error('N5 分组数据无效');
  }else if(s!==null)throw Error('N5 分组数据无效');
  return JSON.parse(JSON.stringify({size:raw.size,done:raw.done,active:s}));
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
 function refreshButton(){
  const a=data.active;
  $('groupHint').textContent=a?(a.pick?'第 '+a.pick+' 组 · ':'')+a.ids.length+' 词 · '+(Ten.names[a.phase]||'待完成'):'每组 '+data.size+' 词 · 已通过 '+data.done.length+'/673';
  if(typeof bindRecognition==='function')bindRecognition({canStart,recognize});
  $('learnGroupLabel').textContent=a?'继续本组':'选组练习';
 }
 // Commit first. A rejected write must leave the displayed question, the
 // retry queue and the notebook on the same attempt, including on the last word.
 function save(next){
  try{const raw=JSON.stringify(next);localStorage.setItem(storage,raw);savedRaw=raw}
  catch{
   const warning='未能保存分组，本次未推进。请腾出浏览器空间后重试。'
   $(dlg.hidden?'tips':'groupTip').textContent=warning;return false
  }
  if(!next.active)window.BiyoriResume?.clear('n5-group');
  data=next;$('groupTip').textContent='';refreshButton();return true;
 }
 function restore(raw){
  const restored=validate(raw);if(dlg.hidden===false)close();
  if(!save(restored))return false
  loadFailed=false;refreshButton();return true
 }
 function begin(size,seed){
  if(!sizeOK(size)||data.active||!sameSave())return false;
  const done=new Set(data.done);
  const available=all.filter(i=>!done.has(i)&&i!==seed);
  // Keep the existing shuffled order within each tier; prioritize unseen words.
  const ids=[...(word(seed)?[seed]:[]),...available.filter(i=>!state(i)),...available.filter(i=>state(i)===2),...available.filter(i=>state(i)===1)].slice(0,size);
  if(!ids.length)return false;
  const only=word(seed)&&ids.length===1
  return save({...data,size,active:{ids,cursor:word(seed)&&!only?1:0,phase:only?'meaning':'study',queue:only?ids.slice():[],missed:[]}})
 }
 function beginTest(s,phase){
  const next={...s,phase,queue:Ten.shuffle(s.ids,s.ids[s.cursor])}
  if(!save({...data,active:next}))return false
  Object.assign(s,next);return true
 }
 function canStart(i){return !loadFailed&&!data.active&&word(i)&&!data.done.includes(i)}
 function recognize(i){
  if(!canStart(i))return setup()
  if(begin(10,i))show()
 }
 function grade(s,ok){
  let next={...s,queue:s.queue.slice(),missed:s.missed.slice()}
  const i=next.queue.shift();
  if(!ok){next.queue.push(i);if(!next.missed.includes(i))next.missed.push(i)}
  if(!next.queue.length){
   next=Ten.advance(next,i)||{...next,phase:'ready'};if(next.phase==='ready')delete next.contextDone;
  }
  if(!save({...data,active:next}))return false
  Object.assign(s,next);return true
 }
 function complete(){
  const a=data.active;
  if(!a||a.phase!=='ready'||!sameSave())return false;
  if(!globalThis.N5Daily?.enrollGroup(a.ids,a.missed)){ $('groupTip').textContent='暂时无法保存复习安排，请勿关闭页面，可在「设置」中导出进度。';return false }
  return save({...data,done:[...new Set([...data.done,...a.ids])],active:null});
 }
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function page(title,html){
  stop();shown=null;studyIndex=null;
  $('groupTitle').textContent=title;$('groupTip').textContent='';
  body.innerHTML=html;
  const opening=dlg.hidden;
  dlg.hidden=false;$('stage').hidden=true;dlg.closest('.workspace').classList.add('group-active');
  if(opening||dlg.getBoundingClientRect?.().top<0)dlg.scrollIntoView({block:'start'});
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
  if(knownCount)$('tenKnown').onclick=()=>{
   if(data.active)return show()
   if(!sameSave())return
   const ids=Ten.shuffle(knownPool()).slice(0,10)
   if(!ids.length)return setup()
   if(beginTest({ids,cursor:ids.length-1,missed:[]},'meaning'))show()
  };
  // The shelf numbers in N5 are original word IDs + 1. Mix within the
  // selected range so a 40-word group still matches the existing 17 groups.
  GroupPicker.bind({shelf:bank.map((_,i)=>i),done:data.done,label:i=>bank[i][0],scope:()=>+$('group').value,
   arrange(ids){const selected=new Set(ids);return all.filter(i=>selected.has(i))},
   start(size,pick,ids){
    if(data.active)return show()
    if(!sameSave())return
    const started=pick?save({...data,size,active:{pick,ids,cursor:0,phase:'study',queue:[],missed:[]}}):begin(size)
    if(started)show()
   }
  })
 }
 function review(){close();$('reviewDay').click()}
 function bindSound(i,autoplay,example){
  const b=$('groupAudio');b.onclick=()=>play(b,clip(i));
  if(autoplay&&prefs.autoWord){if(example)readStudyCard(i,b,example,true);else play(b,clip(i),'autoGroup')}
 }
 function show(){return render(data.active)}
 function retry(i,phase){
  if(!word(i)||!Ten.steps.slice(1).includes(phase))return false
  render({ids:[i],cursor:0,phase,queue:[i],missed:[]},true)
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
  page('本组已完成','<p>本组 '+a.ids.length+' 词已加入间隔复习，'+a.missed.length+' 词订正后通过。</p><p lang="ja">'+a.missed.map(i=>esc(bank[i][0])).join('　')+'</p><button class="main" id="groupReview">查看复习任务</button><button id="groupNextSet">开始下一组</button>');
  $('groupReview').onclick=review;$('groupNextSet').onclick=setup;
 }
 function render(a,retryOnly=false){
  if(!a)return setup();
  const token=retryOnly?'n5-retry':'n5-group',meta={id:a.phase==='study'?a.ids[a.cursor]:a.queue[0],phase:a.phase};
  if(a.phase!=='ready')window.BiyoriResume?.mark(token,meta);
  const switchGroup=$('changeN5Group')
  if(switchGroup){
   switchGroup.hidden=retryOnly||a.phase==='ready'
   switchGroup.onclick=()=>{
    if(!data.active||retryOnly||!sameSave())return
    if(!confirm('重选分组会结束当前未完成的练习，不能恢复这组的答题位置。已通过的组、错题本和复习记录都会保留。确定重选吗？'))return
    if(sameSave()&&save({...data,active:null}))setup()
   }
  }
  if(a.phase==='ready'){
   page('整组通过','<p>本组 '+a.ids.length+' 词已通过全部练习，其中 '+a.missed.length+' 词是订正后通过。</p><button class="main" id="groupFinish">加入间隔复习</button>');
   $('groupFinish').onclick=()=>{
    if(!complete())return;
    finishScreen(a)
   };
   // Final correct answer is sufficient; the button is an idempotent retry when storage fails.
   $('groupFinish').click();
   return;
  }
  if(a.phase==='study'){
   const i=a.ids[a.cursor],[w,k,z]=bank[i];
   page(a.pick?'第 '+a.pick+' 组词卡':'本组词卡',Ten.track('study')+'<p>'+ (a.cursor+1) +' / '+a.ids.length+'　先认读，不计入通过</p><div class="entry tenCard"><div class="term"><div class="kana" lang="ja">'+esc(k)+'</div><h2 lang="ja">'+esc(w)+'</h2><p>'+esc(z)+'</p><button class="speak" id="groupAudio">'+soundIcon+'听读音</button></div>'+art(i)+'</div><p id="groupSentence" class="jp" lang="ja">'+sentenceMarkup(i)+'</p><p id="groupCn" lang="zh-CN" '+(prefs.trans?'':'hidden')+'>'+esc(scenes[i][4])+'</p><div class="row tenCn"><button id="groupTrans" aria-controls="groupCn"></button><button id="tenExample">听例句</button>'+sentenceSpeed()+'</div><div class="row"><button id="groupBack" '+(!a.cursor?'disabled':'')+'>上一词</button><button class="main" id="groupAdvance">'+(a.cursor+1===a.ids.length?'认识，开始选词':'认识，下一词')+'</button></div>');
   studyIndex=i;translate(prefs.trans);$('groupTrans').onclick=()=>setExampleTranslation(!prefs.trans)
   bindSound(i,true,$('tenExample'));$('tenExample').onclick=e=>play(e.currentTarget,clip(i,true),'sentence');
   function move(delta){
    if(a!==data.active||!sameSave()||a.cursor+delta<0)return
    const cursor=a.cursor+delta
    if(cursor===a.ids.length?beginTest(a,'meaning'):save({...data,active:{...a,cursor}}))show()
   }
   $('groupBack').onclick=()=>move(-1)
   $('groupAdvance').onclick=()=>move(1)
   return;
  }
  const phase=a.phase,i=a.queue[0],[w,k,z,alt]=bank[i],hear=phase==='dictation';
  // Notebook practice never consumes a word or schedules a review in a live group.
  function record(ok,val){
   if(!retryOnly&&(a!==data.active||a.phase!==phase||a.queue[0]!==i||!sameSave()||!grade(a,ok)))return false
   if(ok){
    globalThis.N5Notebook?.pass(i,phase,phase==='spelling')
    if(retryOnly){window.BiyoriResume?.clear(token,meta);syncNotebookSpelling(i,phase,val)}
   }
   else globalThis.N5Notebook?.wrong(i,val,phase);
   return true
  }
  const retryNext=ok=>ok?()=>{close();globalThis.N5Notebook.open()}:()=>retry(i,phase)
  const retryLabel=ok=>ok?'返回错题本':'再试一次'
  if(Ten.choice(phase)){
   const item=Ten.question(a,all,n=>bank[n])
   page(retryOnly?'错题复练':'分组练习',item.html)
   let finished=false
   item.bind((ok,val)=>{
    if(!record(ok,val))return
    stop()
    if(retryOnly){
     const target=$('tenResult')
     queueMicrotask(()=>{if(target.isConnected&&target===$('tenResult'))$('groupAfter').onclick=retryNext(ok)})
     return {error:'还没答对，可以再试一次。',done:'<button class="main" id="groupAfter">'+retryLabel(ok)+'</button>'}
    }
    // Do not make credit depend on manually advancing past the final feedback.
    if(a.phase==='ready')finished=complete()
    return {phase:a.phase}
   },()=>finished?finishScreen(a):show(),b=>play(b,clip(i)),b=>play(b,clip(i,true),'sentence'))
   return
  }
  page((retryOnly?'错题复练 · ':'')+Ten.names[phase],Ten.track(phase)+(retryOnly?'':'<p>本组 '+a.ids.length+' 词 · 本轮还剩 '+a.queue.length+' 词</p>')+(!hear?'<div class="clue"><h3>'+esc(z)+'</h3>'+(phase==='spelling'?Ten.hint(k):'')+'</div>':'<p>听读音写日语，同音词请用假名。</p><button id="groupAudio">播放单词</button>')+'<form id="groupForm"><input id="groupInput" lang="ja" aria-label="本组答案" placeholder="输入假名或日语写法" maxlength="100" autocorrect="off" autocomplete="off" spellcheck="false" autocapitalize="off"><button id="groupCheck" class="main">检查</button></form><button id="groupForget">想不起来</button><div id="groupFeedback" role="status" aria-live="polite"></div>');
  let heard=false;
  if(hear){
   const b=$('groupAudio');
   b.onclick=()=>play(b,clip(i),'word',()=>{heard=true});
   if(!retryOnly)Ten.defer(a,next=>{if(a===data.active&&sameSave()&&save({...data,active:next}))show()});
   if(prefs.autoWord)b.onclick();
  }
  const el=$('groupInput');shown=el;
  const drop=window.BiyoriResume?.bind(el,token,meta,[a.pick,a.ids,phase,i,a.queue.length,retryOnly],100);
  function answer(forgot=false,auto=false){
   if(shown!==el||el.readOnly||Spelling.busy(el))return;
   const val=el.value,fb=$('groupFeedback');
   if(hear&&!heard){fb.textContent='还没播完读音，不记错。请播放后再作答。';return}
   if(!forgot&&!Spelling.kana(val)){fb.textContent='请先输入答案。';return}
   const ok=!forgot&&n5Accepts(w,val,k,hear?null:alt);
   if(!record(ok,forgot?'':val))return;
   drop?.();$('groupDefer')?.remove();
   if(a.phase==='ready'&&!auto)return show();
   stop();el.readOnly=true;el.className=ok?'ok':'wrong';$('groupCheck').hidden=$('groupForget').hidden=true;
   fb.className=ok?'ok':'wrong';
   const typed=Spelling.kana(val),detail=!ok&&!forgot&&/^[ぁ-ゖ一-龯々ー]+$/.test(typed)?errorHint(typed,/[一-龯々]/.test(typed)?w:Spelling.kana(k)):'';
   fb.innerHTML=Ten.feedback(ok,ok?'通过':retryOnly?'还没答对，可以再试一次。':'已记入错题本，稍后再考这词。')+detail+'<p lang="ja">'+esc(w)+'（'+esc(k+(alt?(hear?'；另读 '+alt+'，本题按录音判定':' / '+alt):''))+'） · '+esc(z)+'</p><div class="row"><button id="groupReplay">听单词</button><button id="groupReplayScene">听完整例句</button><button class="main" id="groupAfter">'+(retryOnly?retryLabel(ok):a.phase==='ready'?'查看结果':a.phase!==phase?'开始'+Ten.names[a.phase]:'下一题')+'</button></div>';
   $('groupReplay').onclick=e=>play(e.currentTarget,clip(i))
   $('groupReplayScene').onclick=e=>play(e.currentTarget,clip(i,true),'sentence')
   $('groupAfter').onclick=retryOnly?retryNext(ok):()=>{show();if(shown)shown.focus({preventScroll:true})};$('groupAfter').focus({preventScroll:true});
   if(ok&&prefs.auto&&!retryOnly)Spelling.proceed($('groupAfter'),()=>prefs.auto&&!dlg.hidden&&!$('prefs').open&&!fb.querySelector('.speaking'))
   else fb.scrollIntoView?.({block:'nearest'})
  }
  Spelling.watch($('groupForm'),'#groupInput',()=>{if(!dlg.hidden&&n5Accepts(w,el.value,k,hear?null:alt))answer(false,true)});
  $('groupForm').onsubmit=e=>{e.preventDefault();Spelling.submit(el,()=>answer(),()=>{$('groupFeedback').textContent='请先确认日语输入法候选词，再点检查。'})};
  $('groupForget').onclick=()=>answer(true);
 }
 $('learnGroup').onclick=setup;
 $('openN5Notebook').onclick=()=>{stop();globalThis.N5Notebook.open()};
 function close(){shown=null;stop();dlg.hidden=true;$('stage').hidden=false;dlg.closest('.workspace').classList.remove('group-active');$('learnGroup').focus({preventScroll:true})}
 $('closeGroup').onclick=close;
 window.addEventListener('storage',e=>{if(e.key===storage&&dlg.hidden){try{data=read();loadFailed=false;refreshButton()}catch{loadFailed=true}}});
 refreshButton();

 if(!loadFailed&&window.BiyoriResume?.requested('n5-group')&&data.active)show();
 if(window.BiyoriResume?.requested('n5-retry')){
  const pos=window.BiyoriResume.current('n5-retry');
  if(pos&&globalThis.N5Notebook?.snapshot()?.[pos.id]?.[pos.phase]?.correctedAt===null)retry(pos.id,pos.phase);
 }
 return {snapshot:()=>JSON.parse(JSON.stringify(data)),validate,restore,canStart,recognize,retry,close,syncStudy};
})();
