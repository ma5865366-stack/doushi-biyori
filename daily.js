globalThis.N5Daily=(()=>{
 const storage='biyori.n5.daily.v1',dlg=$('dayDialog'),body=$('task')
 let p,batch=[],review=false,day='',lastCount=-1,auto,live,cur
 function load(raw){const x=JSON.parse(raw??'null');if(raw!==null&&(!x||typeof x!=='object'||Array.isArray(x)))throw Error('N5 复习记录无效');return Study.load(x)}
 function read(){
  try{p=load(localStorage.getItem(storage))}
  catch{p??=Study.empty();volatile=true}
 }
 function fromTx(tx,record){
  const latest=load(tx.read(storage))
  Study.sync(latest,record,today());return latest
 }
 function stage(tx,daily){tx.set(storage,daily)}
 function accept(saved){p=saved}
 const currentSig=x=>[x.born,x.last,x.due,x.s,x.q,JSON.stringify(x.pending??null)].join('/')
 const sameDailyTask=(x,k,item)=>!!item.ticket&&x?.[k]===2&&!x.due&&x.pending?.[k]?.task===item.task&&x.pending[k].at===item.ticket
 const draftIdentity=(i,k,retry,x)=>[i,k,retry,x.born,x.last]
 function exposeShelf(i){
  const resume=window.BiyoriResume
  if(resume?.current('n5-day')?.id!==i)return
  try{
   const latest=load(localStorage.getItem(storage))
   Study.sync(latest,readRecord(),today())
   const x=cardFor(latest,i)
   if(x&&!x.due&&[0,2].includes(x.s))resume.markDraftAssisted('n5-day',draftIdentity(i,'s',x.s===2,x))
  }catch{/* Viewing a word should never change a damaged calendar. */}
 }
 function cardFor(daily,i){
  const x=daily.cards[i]
  if(!x)return
  // A dialog doesn't persist a due slot as "started" until a real action.
  const card={...x}
  if(card.due&&card.due<=today()){
   card.due='';card.s=card.q=0;card.hint=false;delete card.pending;delete card.legacyPractice
   if(card.n>=2)card[card.n%2?'s':'q']=4
  }
  return card
 }
 function clear(){
  clearTimeout(auto);clearTimeout(live);stop();cur=null
  $('dayTip').textContent=volatile?'退出前请记得导出进度。':''
 }
 function page(title,html,pause=false,fullSpelling=false){
  dlg.toggleAttribute('data-full-spelling',fullSpelling)
  clear()
  delete body.dataset.n5Task;delete body.dataset.n5Calendar
  $('dayTitle').textContent=title;$('pause').textContent=pause?'暂停':'关闭'
  body.innerHTML=html
  if(!dlg.open)dlg.showModal()
  dlg.scrollTop=0
 }
 $('pause').onclick=()=>{if(cur?.target)globalThis.N5Notebook?.leaveRetryLink();dlg.close()}
 dlg.addEventListener('cancel',()=>{if(cur?.target)globalThis.N5Notebook?.leaveRetryLink()})
 dlg.onclose=()=>{if(cur?.target)globalThis.N5Notebook?.leaveRetryLink();clear();body.replaceChildren();if(day!==today())sync()}
 function lists(){return Study.lists(p,today())}
 function sync(){
  const d=today()
  if(d!==day){lastCount=-1;day=d}
  Study.sync(p,record,d)
  const {fresh,due,goal}=lists(),n=fresh.length,finished=fresh.filter(i=>p.cards[i].due).length
  const s=fresh.filter(i=>p.cards[i].s).length,q=fresh.filter(i=>p.cards[i].q).length
  $('ring').style.setProperty('--fillday',(goal?Math.min(100,100*n/goal):100)+'%')
  $('number').textContent=n
  $('today').textContent='目标 '+p.goal+' 词 ›'
  $('daySteps').textContent='新词 '+n+'/'+Math.max(n,goal)+'　拼写 '+s+'　语境 '+q
  $('dayAction').textContent='每日 · '+(!goal?'全部已筛 ›':n<goal?(n?'继续今日学习 ›':'开始今日学习 ›'):finished===n?'今日小结 ›':s<n?(s?'继续拼写 ›':'开始拼写 ›'):q<n?'语境练习 ›':'错题重练 ›')
  $('dueCount').textContent=due.length?due.length+' 词到期 ›':'查看日程 ›'
  $('reviewDay').classList.toggle('due',!!due.length)
  if(goal&&lastCount>=0&&lastCount<goal&&n>=goal&&finished<n&&!dlg.open&&!$('prefs').open&&$('groupDialog')?.hidden!==false){
   queueMicrotask(()=>{if(!dlg.open&&$('groupDialog')?.hidden!==false&&day===today()&&lists().fresh.length>=goal)start(false)})
  }
  lastCount=n
 }
 function changeMark(latest,record,i,s){
  Study.sync(latest,record,today())
  const x=latest.cards[i]
  if(s===2)Study.flag(x,today())
  else if(!x.due&&!x.s&&!x.q)x.familiar=true
 }
 function resumeCards(){
  const remaining=all.filter(i=>!state(i))
  if(!remaining.length){calendar();return}
  if($('groupDialog')?.hidden===false)globalThis.N5Groups?.close()
  const next=remaining.includes(id)?id:remaining.find(i=>groupOf(i)===g)??remaining[0]
  if(g&&groupOf(next)!==g)g=groupOf(next)
  mode=0;filter=1;round=[];$('search').value='';show(next)
  $('stage').scrollIntoView({block:'center'})
 }
 $('learnDay').onclick=()=>{
  sync()
  const {fresh,goal}=lists()
  if(!goal)calendar()
  else if(fresh.length<goal)resumeCards()
  else start(false)
 }
 $('daily').onclick=()=>{
  sync()
  const {fresh,goal}=lists()
  page('每日新词目标','<form id="goalForm"><label>每天学多少词<input id="target" type="number" inputmode="numeric" min="1" max="673" required value="'+p.goal+'"></label><div class="presets">'+[10,20,29,40].map(n=>'<button type="button" data-size="'+n+'">'+n+' 词</button>').join('')+'</div><p>今天已学 '+fresh.length+' 词。首次点「认识」或「待复习」都算一个新词，跨组累计。满额后自动进入假名拼写和语境练习。</p><p>修改目标会保留已学的词。最后一天按实际剩余量安排，复习单独计算。</p><button class="main wide">保存目标</button></form>'+(fresh.length&&fresh.length<goal?'<button class="wide" id="early">先练今天的 '+fresh.length+' 词</button>':''))
  body.querySelectorAll('[data-size]').forEach(b=>b.onclick=()=>{$('target').value=b.dataset.size})
  if($('early'))$('early').onclick=()=>start(false)
  $('goalForm').onsubmit=async e=>{
   e.preventDefault()
   const form=e.currentTarget,n=+$('target').value,button=form.querySelector('button.main')
   if(!Study.goal(n)||button.disabled)return
   button.disabled=true
   try{
    const out=await BiyoriStudyWrite.transaction(tx=>{
     if(!form.isConnected)return
     const record=readRecord(tx.read(key)),daily=fromTx(tx,record)
     daily.goal=n;stage(tx,daily);return {record,daily}
    })
    if(!out)return
    record=out.record;accept(out.daily)
    sync()
    if(!form.isConnected)return
    const a=lists()
    if(a.fresh.length>=a.goal&&a.fresh.some(i=>!p.cards[i].due))start(false)
    else dlg.close()
   }catch(e){writeNotice(e,$('dayTip'))}
   finally{button.disabled=false}
  }
 }
 const short=d=>+d.slice(5,7)+'月'+ +d.slice(8)+'日'
 function calendar(){
  sync()
  const {due,future}=lists(),d=today()
  const week=Array.from({length:7},(_,i)=>{
   const date=Study.plus(d,i+1),n=future.filter(j=>p.cards[j].due===date).length
   return '<div><strong>'+n+'</strong><small>'+(i?date.slice(5).replace('-','/'):'明天')+'</small></div>'
  }).join('')
  const overdue=due.filter(i=>p.cards[i].due&&p.cards[i].due<d).length
  page('间隔复习','<div class="reviewHero"><strong>'+due.length+'</strong> 词待复习<p>'+(due.length?(overdue?'含 '+overdue+' 个逾期词。':'')+'先补未完成的题，再练到期词。':'今天没有到期词。'+(future.length?'下次复习在 '+short(p.cards[future[0]].due)+'。':'先学几个新词吧。'))+'</p></div>'+(due.length?'<button id="dueNow" class="main wide">开始复习 · '+due.length+' 词</button>':'')+'<h3>未来 7 天</h3><div class="week">'+week+'</div><p>只统计已排期的词。当天没有练完，次日会接着练。</p><details><summary>复习日期怎么算？</summary><p>参考 SM-2 间隔复习。新词标为认识，拼写和语境都一次通过，6 天后再测。熟词每轮只考一项，交替练拼写与语境，连续答对会进一步延长间隔。</p><p>新词标为待复习、拼写前听了提示，或有题答错，明天再测。错题当场重练，订正后仍留在待复习。复习不占新词名额。</p></details>'+scheduleRows([...due,...future]))
  body.dataset.n5Calendar='1';if(due.length)$('dueNow').onclick=()=>start(true)
 }
 function scheduleRows(ids){
  if(!ids.length)return ''
  return '<details class="daysList"><summary>逐词安排 · '+ids.length+' 词</summary>'+ids.map(i=>{
   const x=p.cards[i]
   return '<div class="row"><span lang="ja">'+bank[i][0]+'</span><small>'+(!x.due?'继续练习':x.due<=today()?'已到期':x.due.replaceAll('-','/'))+'</small></div>'
  }).join('')+'</details>'
 }
 $('reviewDay').onclick=calendar
 function start(r){
  review=r;const {due,fresh}=lists()
  batch=r?due.slice(0,Linker.stats().remain):fresh.slice()
  if(r&&due.length&&!batch.length){$('dayTip').textContent='今天已达到复习上限，可在语法计划中调整。';return}
  if(!batch.length)return calendar()
  question()
 }
 const shuffle=a=>{
  const out=a.slice()
  for(let i=out.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1));[out[i],out[j]]=[out[j],out[i]]
  }
  return out
 }
 function options(i,reading,scene){
  // All four verbs fit 兄と; the Chinese sentence distinguishes meeting from
  // playing, going out, or talking. Alternate scenes and reading drills keep their own pool.
  const curated=!reading&&bank[i][0]==='会う'&&scene?.code==='d'&&
   scene.parts[0]==='土曜日に兄と'&&scene.parts[1]==='。'&&scene.parts[2]==='周六和哥哥见面。'
   ?['遊ぶ','出かける','話す'].map(word=>bank.findIndex(entry=>entry[0]===word)).filter(id=>id>=0):[]
  // Distinct readings and glosses, excluding near synonyms that admit two completions.
  const avoid=['見る 観る','円い 丸い','初め 始め','ラジカセ ラジオカセット','どこ どっち どちら','あっち あちら あそこ','こっち こちら ここ','そっち そちら そこ','今日 本日','どうして なぜ','誰 どなた','お手洗い トイレ','家 うち','夕飯 晩ご飯','日本語 日本','父 お父さん','母 お母さん','兄 お兄さん','姉 お姉さん','いい 良い','みんな 皆さん','人 方','言う 話す','戸 ドア','多い たくさん','少し ちょっと','とても 大変','学校 大学','上げる あげる']
  const ids=[i]
  for(const j of [...curated,...shuffle(batch),...shuffle(all)]){
   const [w,k,z]=bank[j]
   if(reading&&(!reading.eligible(bank[j])||ids.some(a=>reading.label(bank[a])===reading.label(bank[j]))))continue
   if(ids.some(a=>bank[a][1]===k||bank[a][2]===z||avoid.some(g=>g.split(' ').includes(w)&&g.split(' ').includes(bank[a][0]))))continue
   ids.push(j)
   if(ids.length===4)break
  }
  return shuffle(ids)
 }
 function audio(i,sentence=false){
  const ai=!sentence&&PagesVoice.hasWord?.('N5:'+i,bank[i]),native=!!bank[i][4]
  const label=sentence?'听例句':ai?'听 AI 读音':native?'听真人读音':'听日语读音'
  const listen='<button class="mini" id="listenDay">'+soundIcon+' '+label+'</button>'
  if(sentence)return '<div class="dayAudio">'+listen+sentenceSpeed()+'</div>'
  return '<div class="dayAudio" style="flex-direction:column">'+listen+(ai&&native?'<button type="button" class="mini" id="nativeDay">听真人读音</button>':'')+'</div>'
 }
 // Keep the exercise word and score unchanged; only alternate real contexts.
 const crossing=[
  ['<ruby>横断歩道<rt>おうだんほどう</rt></ruby>を','<ruby>前<rt>まえ</rt></ruby>に、<ruby>右<rt>みぎ</rt></ruby>と<ruby>左<rt>ひだり</rt></ruby>を<ruby>見<rt>み</rt></ruby>ます。','走过人行横道之前，先看看左右。'],
  ['<ruby>川<rt>かわ</rt></ruby>を','と、<ruby>近<rt>ちか</rt></ruby>くに<ruby>学校<rt>がっこう</rt></ruby>があります。','过河后，附近有一所学校。'],
  ['<ruby>子<rt>こ</rt></ruby>どもと<ruby>一緒<rt>いっしょ</rt></ruby>に<ruby>道<rt>みち</rt></ruby>を','。','和孩子一起过马路。']
 ]
 function sceneFor(i,code){
  const parts=code==='d'?drills[i]:code==='s'||code==='g'?scenes[i]?.slice(2):
   i===670&&/^[0-2]$/.test(code)?crossing[+code]:null
  if(!parts)return null
  const view=N5Reading.choice(bank[i],'context',parts),presentation=view.kind||undefined
  // A new edition that actually changes the visible prompt can no longer
  // pass an old ticket. Never display a sentence supplied by the backup.
  let hash=2166136261
  for(const c of JSON.stringify([...bank[i].slice(0,2),...parts,presentation??'context']))hash=Math.imul(hash^c.codePointAt(0),16777619)
  const task='q'+code+((hash>>>0)%(36**6)).toString(36).padStart(6,'0')
  return {code,parts,task,view,presentation}
 }
 function contextFor(i,task){
  const a=BiyoriEvidence.n5Task(i,task),x=a?.scene&&sceneFor(i,a.scene)
  return x?.task===task?x:null
 }
 function sentence(i,blank){
  const [l,r]=cur.scene.parts,[w,k]=bank[i]
  return '<div class="situation" lang="ja">'+l+(blank?'<span class="blank">　？　</span>':'<b>'+(prefs.ruby&&/[一-龥々]/.test(w)?'<ruby>'+w+'<rt>'+k+'</rt></ruby>':w)+'</b>')+r+'</div>'
 }
 function spellingContext(i,show=false){
  const parts=scenes[i]?.slice(2),[w,k,zh,alt]=bank[i];
  if(!parts||!parts[2]||!parts[0]&&!parts[1])return '';
  // The same spelling grader accepts some alternate readings. Do not pair
  // an alternate with a canonical sentence that may express a different sense.
  if(!show&&(alt&&alt!==k||N5Reading.presentation('spelling',bank[i])))return '';
  const plain=s=>s.replace(/<rt>.*?<\/rt>|<[^>]+>/g,'');
  const frame=plain(parts[0]+parts[1]);
  if(!show&&[w,k].some(a=>a.length>1&&frame.includes(a)))return '';
  const slot=show?'<strong>'+w+'</strong>':'<span class="daySpellBlank" aria-label="这里填目标词">＿＿＿</span>';
  return '<div class="daySpellContext"><span class="daySpellCaption">'+(show?'完整例句':'把单词填进例句')+'</span><p lang="ja">'+parts[0]+slot+parts[1]+'</p><p class="daySpellGloss">'+parts[2]+'</p></div>';
 }
 function question(target=null){
  if(!target&&batch.some(i=>!p.cards[i]))return dlg.close()
  const now=today(),preview=Study.load(p),item=target?{i:target.i,k:target.k,retry:true,target}:Study.next(preview,batch,now)
  if(!item){window.BiyoriResume?.clear('n5-day');return summary()}
  const {i,k,retry}=item,z=bank[i][2],x=preview.cards[i],spell=k==='s'
  const left=batch.filter(j=>preview.cards[j]&&!preview.cards[j].due&&preview.cards[j][k]===(retry?2:0)).length
  const total=Math.max(1,batch.filter(j=>preview.cards[j]?.[k]!==4).length)
  item.signature=x?currentSig(x):null
  const saved=x?.pending?.[k],exact=target?.task??saved?.task;
  if(!spell){
   const chosen=exact&&contextFor(i,exact);
   const code=review&&i===670&&bank[i][0]==='渡る'&&x?.last&&Number.isSafeInteger(x.n)?String(x.n%3):
    x?.last&&(x.n<2||x.n%4===3)?'s':'d'
   item.scene=chosen||sceneFor(i,code)
   item.zh=item.scene.parts[2]
  }
  item.task=spell?'dspell':item.scene.task
  const note=target?.r??(saved?.task===item.task?N5Notebook.snapshot()?.[i]?.[item.task]:undefined)
  item.ticket=note?.correctedAt===null&&((target||note.lastAt===saved?.at))?note.lastAt:undefined
  item.legacy=retry&&!item.ticket
  const reading=spell&&N5Reading.presentation('spelling',bank[i])
  const view=item.scene?.view,chooseReading=view?.kind?view:null
  const exercise=spell?(reading?'拼写读音':'假名拼写'):chooseReading?view.title:'语境选词'
  const title=(target?'每日词汇 · 回练本题':review?'到期复习':'今日练习')+' · '+(retry?'错题重练 · ':'')+exercise
  const instruction=reading?N5Reading.instruction:chooseReading?'根据句意，选出空缺词的读音':
   retry?(spell?'再拼一次':'再选一次'):spell?'看中文，写出日语单词':'根据句意，选出合适的词'
  const caution=item.legacy?'<p>旧记录没有可验证的原题，本题是相近复练。完成后可继续日程，但不会标记旧题已订正。</p>':''
  const info=caution+'<div class="row"><small>'+instruction+'</small><small>'+(retry?'待订正 '+left:(total-left+1)+' / '+total)+'</small></div><div class="meter"><i style="width:'+100*(total-left)/total+'%"></i></div>'
  cur=item
  const content=spell?'<div class="daySpellBody"><div class="row clue"><h3>'+z+'</h3>'+audio(i)+'</div>'+spellingContext(i)+'<form id="dayForm"><input id="dayInput" lang="ja" placeholder="'+(reading?N5Reading.placeholder:'输入假名或日语写法')+'" aria-label="今日拼写" autocorrect="off" autocomplete="off" spellcheck="false" autocapitalize="off"><button class="main">检查</button></form><button class="mini" id="giveUp">想不起来 · 看答案</button></div>':
    sentence(i,true)+'<p class="gloss">'+item.zh+'</p><div class="choices">'+options(i,chooseReading,item.scene).map(j=>'<button lang="ja" data-choice="'+j+'">'+(chooseReading?view.label(bank[j]):bank[j][0])+'</button>').join('')+'</div>'
  page(title,info+content+'<div id="result" aria-live="polite"></div>',true,spell)
  if(spell)showN5SpellingPrompt(body.querySelector('.daySpellBody'),$('result'),i)
  cur=item
  noteN5Test('n5-day')
  const token=target?'n5-retry':'n5-day',meta=target?{id:i,phase:k==='s'?'spelling':'context',sub:item.task}:{id:i,review}
  item.token=token;item.meta=meta;body.dataset.n5Task=item.task;
  window.BiyoriResume?.mark(token,meta)
  if(spell){
   item.hintHeard=!!x?.hint||hasSpellHint(i)
   const note=document.createElement('small')
   note.setAttribute('role','status');note.id='dayHint'
   $('dayForm').before(note)
   const hintLabel='已用提示，答对后明天再练。'
   if(item.hintHeard)note.textContent=hintLabel
   const resume=window.BiyoriResume,identity=target?[i,item.task,item.ticket]:draftIdentity(i,k,retry,x);
   item.shelfHint=tx=>item.lookedUp||resume?.isDraftAssisted?.(token,identity,tx?.read)===true
   item.drop=resume?.bind($('dayInput'),token,meta,identity,100,{
    onRestore:hint=>{if(hint){item.lookedUp=true;note.textContent=hintLabel}},
    isAssisted:()=>item.shelfHint()
   })
   function heardHint(){
    if(cur!==item||item.answered||item.saving||item.hintHeard)return
    // Commit at first sound, not button press or end. Closing the dialog or
    // stopping playback cannot cancel this exposure once the sound started.
    item.hintHeard=true;note.textContent=hintLabel;noteSpellHint(i)
    BiyoriStudyWrite.transaction(tx=>{
     const r=readRecord(tx.read(key)),daily=fromTx(tx,r),card=cardFor(daily,i)
     if(!card||card.hint||(target?!sameDailyTask(card,'s',item):currentSig(card)!==item.signature))return
     card.hint=true;daily.cards[i]=card;stage(tx,daily);return daily
    }).then(daily=>{if(daily)accept(daily)}).catch(e=>writeNotice(e,$('dayTip')))
   }
   $('listenDay').onclick=e=>play(e.currentTarget,clip(i),'word',undefined,true,heardHint)
   if($('nativeDay'))$('nativeDay').onclick=e=>play(e.currentTarget,clip(i,false,true),'word',undefined,true,heardHint)
   $('dayForm').onsubmit=e=>{e.preventDefault();Spelling.submit($('dayInput'),()=>gradeDay(true),()=>{$('result').textContent='请先确认日语输入法的候选词，再点检查。'})}
   $('giveUp').onclick=()=>answer(false,'先看读音，稍后再拼一次。',null,false,true)
   const el=$('dayInput')
   el.oninput=()=>{clearTimeout(live);el.className='';$('result').textContent=''}
   el.focus({preventScroll:true})
  }else for(const b of body.querySelectorAll('[data-choice]')){
   b.onclick=()=>{
    const j=+b.dataset.choice
    answer(i===j,i===j?'':'选错了。你选的「'+b.textContent+'」是“'+bank[j][2]+'”。',b.textContent)
   }
  }
 }
 function gradeDay(manual){
  const el=$('dayInput')
  if(!cur||cur.answered||!el||Spelling.busy(el))return
  clearTimeout(live)
  if(manual)Spelling.cancel(el)
  const t=Spelling.kana(el.value),[w,k,z,alt]=bank[cur.i],targets=[k,alt].filter(Boolean).map(Spelling.kana)
  if(n5Accepts(w,el.value,k,alt,z))return answer(true,'',null,!manual)
  if(N5Reading.neutral(z,w,k,alt,el,$('result')))return
  if(!manual)return
  if(!t){$('result').textContent='请先输入答案。';return}
  if(Spelling.promptWordFormat(el,$('result'),input=>n5Accepts(w,input,k,alt,z)))return
  if(Spelling.promptN5NearWord(bank[cur.i],el,$('result'))){cur.lookedUp=true;cur.drop?.refresh?.();return}
  if(/[一-龯々]/.test(t)&&/^[ぁ-ゖ一-龯々ー]+$/.test(t))return answer(false,errorHint(t,Spelling.kana(w)))
  if(!/^[ぁ-ゖー]+$/.test(t))return answer(false,'拼写不符，请核对下方的写法和读音。')
  const prefix=a=>{let j=0;while(a[j]&&a[j]===t[j])j++;return j}
  const target=targets.sort((a,b)=>prefix(b)-prefix(a))[0]
  return answer(false,errorHint(t,target))
 }
 Spelling.watch(dlg,'#dayInput',()=>gradeDay(false))
 async function answer(ok,msg,choice,automatic=false,forgot=false){
  if(!cur||cur.answered||cur.saving)return
  const item=cur,{i,k,retry}=item,[w,kana,z,alt]=bank[i],el=$('dayInput')
  const value=el?.value??choice??'',hint=k==='s'&&(item.hintHeard===true||hasSpellHint(i))
  clearTimeout(live);item.saving=true
  let out
  try{
   out=await BiyoriStudyWrite.transaction(tx=>{
    if(cur!==item||el&&el.value!==value)return
    const record=readRecord(tx.read(key)),daily=fromTx(tx,record),now=today(),x=cardFor(daily,i)
    const same=x&&currentSig(x)===item.signature&&!x.due&&x[k]===(retry?2:0)
    if(!item.target&&!same)return {stale:true,record,daily}
    // A notebook retry may belong to an older scene or to a backup
    // without a calendar. Correct its own ticket, never the live slot.
    const inCalendar=!item.target||sameDailyTask(x,k,item)
    const helped=k==='s'&&(hint||x?.hint||item.shelfHint?.(tx)===true)
    const attempt=N5Notebook.stage(tx,i,item.task,ok,value,helped,{
     presentation:item.scene?.presentation,ticket:item.ticket,practice:item.legacy
    })
    if(inCalendar){
     x.hint=x.hint||helped
     Study.score(x,k,ok,now)
     if(ok&&item.legacy)x.legacyPractice=true
     if(!ok)(x.pending??={})[k]={task:item.task,at:attempt.at}
     daily.cards[i]=x
     if(!ok||x.due)record[i].s=(!ok||Study.missed(x)||x.hint)?2:1
     stage(tx,daily);tx.set(key,record)
    }
    return {record,daily,x:inCalendar?x:null,report:attempt.commit}
   })
  }catch(e){writeNotice(e,$('result'));return}
  finally{item.saving=false}
  if(!out)return
  record=out.record;accept(out.daily)
  if(out.stale){
   if(cur!==item)return
   const host=$('result'),button=document.createElement('button')
   button.type='button';button.textContent='继续最新进度';button.onclick=()=>question()
   host.replaceChildren('这道题已在另一个页面更新，本次没有重复计分。 ',button)
   item.answered=true;return
  }
  out.report();undo=[];stats()
  if(k==='s'&&!ok)noteSpellHint(i)
  if(cur!==item)return
  const {x}=out
  item.answered=true;item.drop?.()
  if(el){
   el.readOnly=true;el.className=ok?'ok':'wrong';$('giveUp').hidden=true
   el.form.querySelector('button').hidden=true
   el.blur()
  }else for(const b of body.querySelectorAll('[data-choice]')){
   b.disabled=true
   if(+b.dataset.choice===i)b.className='correct'
  }
  const lead=ok?Spelling.badge(retry?'订正正确':k==='s'?(x.hint?'提示后答对':'拼写通过'):'选对了'):'<div class="mistake">'+msg+'</div>'
  const userReading=el&&ok?Spelling.writtenReading(el.value,kana):kana
  const sense=ok&&el&&AnswerSenses.resolved(w,kana,el.value)
  const displayed=BiyoriReadingDisplay.kana(userReading),standard=BiyoriReadingDisplay.kana(kana)
  const full=sense?'<strong lang="ja">'+w+'　'+BiyoriReadingDisplay.kana(sense.reading)+'</strong> · '+sense.meaning:
   '<strong lang="ja">'+w+'　'+displayed+(displayed!==standard?'（词卡常用读音：'+standard+'）':alt&&BiyoriReadingDisplay.kana(alt)!==standard?' / '+BiyoriReadingDisplay.kana(alt):'')+'</strong> · '+z
  const outcome=x?.due?'下次复习　'+short(x.due)+'（'+x.gap+' 天后）':!ok?'已加入错题，稍后重练。':''
  const preview=Study.load(p),next=item.target?null:Study.next(preview,batch.filter(i=>preview.cards[i]),today())
  if(item.target&&ok)window.BiyoriResume?.clear(item.token,item.meta)
  else if(!next&&!item.target)window.BiyoriResume?.clear('n5-day')
  const label=item.target?(ok?'返回错题本':'再试这道题'):!next?'查看小结':next.retry&&!retry?'重练错题':k!==next.k&&!next.retry?'开始语境练习':'下一题'
  $('result').innerHTML=(ok&&item.legacy?Spelling.badge('相近复练完成 · 已继续排期'):lead)+'<div class="explain">'+full+'</div>'+(el?(sense?'':spellingContext(i,true)):sentence(i,false)+'<div class="row"><small>'+cur.zh+'</small>'+audio(i,true)+'</div>')+'<p class="when">'+outcome+'</p><button class="main wide" id="nextTask">'+label+'</button>'
  if(sense){
   stop()
   const head=$('listenDay');head.innerHTML=soundIcon+' '+(sense.native?'真人读音':'合成读音');head.onclick=()=>play(head,sense.word)
   $('nativeDay')?.remove()
   const info=$('result').querySelector('.explain')
   info.insertAdjacentHTML('beforeend','<p lang="ja">'+AnswerSenses.jp(sense,prefs.ruby)+'</p><small>'+AnswerSenses.credit(sense)+'</small><div class="dayAudio"><button type="button" class="mini" id="answerSentence">听本句</button>'+sentenceSpeed()+'</div>')
   bindSentence($('answerSentence'),()=>sense.sentence)
  }
  if(el&&!sense){
   $('result').querySelector('.explain').insertAdjacentHTML('beforeend','<div class="dayAudio"><button type="button" class="mini" id="answerSentence">听本句</button>'+sentenceSpeed()+'</div>')
   bindSentence($('answerSentence'),()=>clip(i,true,false,true))
  }
  if(el&&!forgot)showN5SpellingArt($('result'),i,sense)
  if(!el)bindSentence($('listenDay'),()=>['s','g'].includes(item.scene.code)?clip(i,true):sentenceClip(i,item.scene.parts))
  $('nextTask').onclick=item.target?(ok?()=>{dlg.close();N5Notebook.open()}:()=>retryFromBook(i,item.task)):()=>question()
  if(el&&!forgot&&Spelling.kana(value)){
   const advanceAfterAudio=()=>{
    if(!ok||item.target||cur!==item||!prefs.auto||!dlg.open)return
    if(automatic)Spelling.proceed($('nextTask'),()=>cur===item&&prefs.auto&&dlg.open&&!dlg.querySelector('.speaking'))
    else if(next?.k==='s'&&!next.retry)auto=setTimeout(()=>{if(cur===item&&prefs.auto&&!document.hidden&&dlg.open&&!dlg.querySelector('.speaking'))question()},1700)
   }
   playN5Automatic($('listenDay'),sense?sense.word:clip(i,false,false,true),'word',advanceAfterAudio)
  }
  $('nextTask').focus({preventScroll:true})
  if(dlg.scrollHeight>dlg.clientHeight)dlg.scrollTop=dlg.scrollHeight
 }
 function summary(){
  const count=f=>batch.filter(i=>f(p.cards[i])).length
  const total=batch.length,legacy=count(x=>x.legacyPractice),wrong=count(x=>Study.missed(x)&&!x.legacyPractice),
   aided=count(x=>x.hint&&!Study.missed(x)&&!x.legacyPractice),soon=count(x=>x.gap===1)
  const missed=batch.filter(i=>Study.missed(p.cards[i])&&!p.cards[i].legacyPractice).map(i=>bank[i][0]).join('、')
  page(review?'复习小结':'今日小结','<div class="reviewHero">'+Spelling.badge(total+' 词练习完成')+'<p>独立答对 '+(total-wrong-aided-legacy)+' 词　提示后答对 '+aided+' 词　订正通过 '+wrong+' 词'+(legacy?'　相近复练 '+legacy+' 词':'')+'</p></div>'+(wrong?'<p class="recap">已订正　'+missed+'</p>':'')+'<p>明天再练 '+soon+' 词，间隔更久的有 '+(total-soon)+' 词。</p>'+scheduleRows(batch)+'<button class="wide main" id="seePlan">查看复习日程</button>')
  $('seePlan').onclick=calendar
 }
 function enrollGroup(tx,ids,missed){
  const record=readRecord(tx.read(key)),p=fromTx(tx,record)
  const now=today(),wrong=new Set(missed);
  ids.forEach(i=>{if(!record[i])record[i]={s:wrong.has(i)?2:1,date:now}})
  Study.sync(p,record,now);
  const tomorrow=Study.plus(now,1),dailyHeld=[];
  for(const i of ids){
   const x=p.cards[i];
   // Finishing a different group is not a correction of a daily exercise.
   if(!x.due&&(x.s===2||x.q===2)){dailyHeld.push(i);continue}
   if(x.due){
    if(wrong.has(i)){Study.flag(x,now);record[i].s=2}
    if(x.due>now||x.last===now)continue;
    // A group can include an overdue word. Credit the completed review once.
    x.due='';x.s=x.q=0;delete x.pending;delete x.legacyPractice;
   }
   if(x.last&&x.last===now)continue;
   const needsSoon=wrong.has(i)||[2,3].includes(x.s)||[2,3].includes(x.q);
   x.s=needsSoon?2:0;x.q=1;x.hint=needsSoon;
   // The final group round requires a correct sentence choice for every ID.
   Study.score(x,'s',true,now);
   if(needsSoon){x.due=tomorrow;x.n=0;x.gap=1;record[i].s=2}
   else record[i].s=1;
  }
  tx.set(key,record);stage(tx,p);return {record,daily:p,dailyHeld};
 }
 function enrollFocusGroup(tx,ids,missed,aided){
  const record=readRecord(tx.read(key)),p=fromTx(tx,record);
  const now=today(),tomorrow=Study.plus(now,1),wrong=new Set(missed),helped=new Set(aided),dailyHeld=[];
  Study.sync(p,record,now);
  for(const i of ids){
   const old=p.cards[i];
   // Preserve any result that was recorded elsewhere while this group was open.
   if(old&&(old.due||old.s||old.q)){dailyHeld.push(i);continue}
   if(!record[i])record[i]={s:wrong.has(i)||helped.has(i)?2:1,date:now};
   Study.sync(p,record,now);
   const x=p.cards[i];if(!x)continue;
   x.s=wrong.has(i)?3:1;x.q=0;x.hint=helped.has(i);
   x.due=tomorrow;x.gap=1;x.n=0;x.last=now;
  }
  tx.set(key,record);stage(tx,p);return {record,daily:p,dailyHeld};
 }
 function retryFromBook(i,task){
  const a=BiyoriEvidence.n5Task(i,task),r=N5Notebook.snapshot()?.[i]?.[task]
  if(a?.lane!=='day'||r?.correctedAt!==null||a.scene&&!contextFor(i,task))return false
  read();record=readRecord();Study.sync(p,record,today())
  review=!!p.cards[i]&&p.cards[i].born!==today();batch=[i]
  question({i,k:a.phase==='spelling'?'s':'q',task,r});return true
 }
 function reload(){read();lastCount=-1}
 read();sync()
 if(window.BiyoriResume?.requested('n5-day')){
  const x=window.BiyoriResume.current('n5-day')
  if(x&&p.cards[x.id])start(x.review||p.cards[x.id].born!==today())
 }
 if(new URLSearchParams(location.search).get('review')==='due')calendar()
 window.BiyoriDayChange(()=>{
  if(dlg.open&&body.dataset.n5Calendar==='1'){
   const opened=Array.from(body.querySelectorAll('details'),el=>el.open),scroll=dlg.scrollTop;
   calendar();body.querySelectorAll('details').forEach((el,i)=>{el.open=!!opened[i]});dlg.scrollTop=scroll;
  }else sync()
 })
 window.addEventListener('storage',e=>{
  if(!dlg.open&&(e.key===storage||e.key===key||e.key===null)){
   try{record=readRecord();read();sync()}catch{/* Retain the current view on a damaged store. */}
  }
 })
 return {sync,backup:()=>p,validate:Study.load,reload,fromTx,stage,accept,changeMark,enrollGroup,enrollFocusGroup,spellingContext,exposeShelf,retry:retryFromBook,contextFor,sceneFor}
})()
