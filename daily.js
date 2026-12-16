globalThis.N5Daily=(()=>{
 const storage='biyori.n5.daily.v1',dlg=$('dayDialog'),body=$('task')
 let p,batch=[],review=false,day='',lastCount=-1,auto,live,cur
 function read(){
  try{p=Study.load(JSON.parse(localStorage.getItem(storage)))}catch{p=Study.empty();volatile=true}
 }
 function save(){
  if(!volatile)try{localStorage.setItem(storage,JSON.stringify(p));return true}catch{volatile=true}
  $('dayTip').textContent=$('tips').textContent='暂时无法保存，退出前请导出进度。'
 }
 function clear(){
  clearTimeout(auto);clearTimeout(live);stop();cur=null
  $('dayTip').textContent=volatile?'退出前请记得导出进度。':''
 }
 function page(title,html,pause=false){
  clear()
  $('dayTitle').textContent=title;$('pause').textContent=pause?'暂停':'关闭'
  body.innerHTML=html
  if(!dlg.open)dlg.showModal()
  dlg.scrollTop=0
 }
 $('pause').onclick=()=>dlg.close()
 dlg.onclose=()=>{clear();body.replaceChildren();if(day!==today())sync()}
 function lists(){return Study.lists(p,today())}
 function sync(){
  const d=today(),before=p.order.length
  if(d!==day){lastCount=-1;day=d}
  Study.sync(p,record,d)
  if(before!==p.order.length)save()
  const {fresh,due,goal}=lists(),n=fresh.length,finished=fresh.filter(i=>p.cards[i].due).length
  const s=fresh.filter(i=>p.cards[i].s).length,q=fresh.filter(i=>p.cards[i].q).length
  $('ring').style.setProperty('--fillday',(goal?Math.min(100,100*n/goal):100)+'%')
  $('number').textContent=n
  $('today').textContent='目标 '+p.goal+' 词 ›'
  $('daySteps').textContent='新词 '+n+'/'+Math.max(n,goal)+'　拼写 '+s+'　语境 '+q
  $('dayAction').textContent=!goal?'全部已筛 ›':n<goal?(n?'继续今日学习 ›':'开始今日学习 ›'):finished===n?'今日小结 ›':s<n?(s?'继续拼写 ›':'开始拼写 ›'):q<n?'语境练习 ›':'错题重练 ›'
  $('dueCount').textContent=due.length?due.length+' 词到期 ›':'查看日程 ›'
  $('reviewDay').classList.toggle('due',!!due.length)
  if(goal&&lastCount>=0&&lastCount<goal&&n>=goal&&finished<n&&!dlg.open&&!$('prefs').open){
   queueMicrotask(()=>{if(!dlg.open&&$('groupDialog')?.hidden!==false&&day===today()&&lists().fresh.length>=goal)start(false)})
  }
  lastCount=n
 }
 function beforeMark(i,s){
  const x=p.cards[i]
  if(!x)return
  const saved={...x}
  if(s===2)Study.flag(x,today())
  else if(!x.due&&!x.s&&!x.q)x.familiar=true
  save();return saved
 }
 function undoCard(i,card){if(card){p.cards[i]=card;save()}}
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
  $('goalForm').onsubmit=e=>{
   e.preventDefault()
   const n=+$('target').value
   if(!Study.goal(n))return
   p.goal=n;save();sync()
   const a=lists()
   if(a.fresh.length>=a.goal&&a.fresh.some(i=>!p.cards[i].due))start(false)
   else dlg.close()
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
  if(due.length)$('dueNow').onclick=()=>start(true)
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
 function options(i){
  // Distinct readings and glosses, excluding near synonyms that admit two completions.
  const avoid=['見る 観る','円い 丸い','初め 始め','ラジカセ ラジオカセット','どこ どっち どちら','あっち あちら あそこ','こっち こちら ここ','そっち そちら そこ','今日 本日','どうして なぜ','誰 どなた','お手洗い トイレ','家 うち','夕飯 晩ご飯','日本語 日本','父 お父さん','母 お母さん','兄 お兄さん','姉 お姉さん','いい 良い','みんな 皆さん','人 方','言う 話す','戸 ドア','多い たくさん','少し ちょっと','とても 大変','学校 大学','上げる あげる']
  const ids=[i]
  for(const j of [...shuffle(batch),...shuffle(all)]){
   const [w,k,z]=bank[j]
   if(ids.some(a=>bank[a][1]===k||bank[a][2]===z||avoid.some(g=>g.split(' ').includes(w)&&g.split(' ').includes(bank[a][0]))))continue
   ids.push(j)
   if(ids.length===4)break
  }
  return shuffle(ids)
 }
 function audio(i,sentence=false){
  const listen='<button class="mini" id="listenDay">'+soundIcon+' '+(sentence?'听例句':bank[i][4]?'听真人读音':'听日语读音')+'</button>'
  return sentence?'<div class="dayAudio">'+listen+sentenceSpeed()+'</div>':listen
 }
 function sentence(i,blank){
  const [l,r]=cur?.original?scenes[i].slice(2):drills[i],[w,k]=bank[i]
  return '<div class="situation" lang="ja">'+l+(blank?'<span class="blank">　？　</span>':'<b>'+(prefs.ruby&&/[一-龥々]/.test(w)?'<ruby>'+w+'<rt>'+k+'</rt></ruby>':w)+'</b>')+r+'</div>'
 }
 function question(){
  if(batch.some(i=>!p.cards[i]))return dlg.close()
  const now=today(),item=Study.next(p,batch,now)
  save()
  if(!item){window.BiyoriResume?.clear('n5-day');return summary()}
  const {i,k,retry}=item,z=bank[i][2],x=p.cards[i]
  const left=batch.filter(j=>!p.cards[j].due&&p.cards[j][k]===(retry?2:0)).length
  const total=batch.filter(j=>p.cards[j][k]!==4).length
  const title=(review?'到期复习':'今日练习')+' · '+(retry?'错题重练':k==='s'?'假名拼写':'语境选词')
  const info='<div class="row"><small>'+(retry?(k==='s'?'再拼一次':'再选一次'):k==='s'?'看中文，写出日语单词':'根据句意，选出合适的词')+'</small><small>'+(retry?'待订正 '+left:(total-left+1)+' / '+total)+'</small></div><div class="meter"><i style="width:'+100*(total-left)/total+'%"></i></div>'
  const spell=k==='s'
  item.original=!!x.last&&(x.n<2||x.n%4===3)
  item.zh=item.original?scenes[i][4]:drills[i][2]
  cur=item
  const content=spell?'<div class="row clue"><h3>'+z+'</h3>'+audio(i)+'</div><form id="dayForm"><input id="dayInput" lang="ja" placeholder="输入假名或日语写法" aria-label="今日拼写" autocorrect="off" autocomplete="off" spellcheck="false" autocapitalize="off"><button class="main">检查</button></form><button class="mini" id="giveUp">想不起来</button>':
    sentence(i,true)+'<p class="gloss">'+item.zh+'</p><div class="choices">'+options(i).map(j=>'<button lang="ja" data-choice="'+j+'">'+bank[j][0]+'</button>').join('')+'</div>'
  page(title,info+content+'<div id="result" aria-live="polite"></div>',true)
  cur=item
  window.BiyoriResume?.mark('n5-day',{id:i,review})
  if(spell){
   cur.drop=window.BiyoriResume?.bind($('dayInput'),'n5-day',{id:i,review},[i,k,retry,x.born,x.last],100)
   $('listenDay').onclick=e=>{if(!cur.answered){x.hint=true;save()}play(e.currentTarget,clip(i))}
   $('dayForm').onsubmit=e=>{e.preventDefault();Spelling.submit($('dayInput'),()=>gradeDay(true),()=>{$('result').textContent='请先确认日语输入法的候选词，再点检查。'})}
   $('giveUp').onclick=()=>answer(false,'先看读音，稍后再拼一次。')
   const el=$('dayInput')
   el.oninput=()=>{clearTimeout(live);el.className='';$('result').textContent=''}
   el.focus({preventScroll:true})
  }else for(const b of body.querySelectorAll('[data-choice]')){
   b.onclick=()=>{
    const j=+b.dataset.choice
    answer(i===j,i===j?'':'选错了。你选的「'+bank[j][0]+'」是“'+bank[j][2]+'”。',bank[j][0])
   }
  }
 }
 function gradeDay(manual){
  const el=$('dayInput')
  if(!cur||cur.answered||!el||Spelling.busy(el))return
  clearTimeout(live)
  if(manual)Spelling.cancel(el)
  const t=Spelling.kana(el.value),[w,k,,alt]=bank[cur.i],targets=[k,alt].filter(Boolean).map(Spelling.kana)
  if(n5Accepts(w,el.value,k,alt))return answer(true,'',null,!manual)
  if(!manual)return
  if(!t){$('result').textContent='请先输入答案。';return}
  if(/[一-龯々]/.test(t)&&/^[ぁ-ゖ一-龯々ー]+$/.test(t))return answer(false,errorHint(t,Spelling.kana(w)))
  if(!/^[ぁ-ゖー]+$/.test(t))return answer(false,'拼写不符，请核对下方的写法和读音。')
  const prefix=a=>{let j=0;while(a[j]&&a[j]===t[j])j++;return j}
  const target=targets.sort((a,b)=>prefix(b)-prefix(a))[0]
  return answer(false,errorHint(t,target))
 }
 Spelling.watch(dlg,'#dayInput',()=>gradeDay(false))
 function answer(ok,msg,choice,automatic=false){
  if(!cur||cur.answered)return
  clearTimeout(live)
  const {i,k,retry}=cur,x=p.cards[i],[w,kana,z,alt]=bank[i]
  cur.answered=true;cur.drop?.()
  const el=$('dayInput')
  if(el){
   el.readOnly=true;el.className=ok?'ok':'wrong';$('giveUp').hidden=true
   el.form.querySelector('button').hidden=true
   el.blur()
  }else for(const b of body.querySelectorAll('[data-choice]')){
   b.disabled=true
   if(+b.dataset.choice===i)b.className='correct'
  }
  const kind=k==='s'?'spelling':'context'
  if(ok)globalThis.N5Notebook?.pass(i,kind,x.hint);else globalThis.N5Notebook?.wrong(i,el?.value??choice??'',kind)
  Study.score(x,k,ok,today())
  if(!ok||x.due)record[i].s=(!ok||Study.missed(x)||x.hint)?2:1
  undo=[];save();persist();stats()
  const lead=ok?Spelling.badge(retry?'订正正确':k==='s'?'拼写通过':'选对了'):'<div class="mistake">'+msg+'</div>'
  const full='<strong lang="ja">'+w+'　'+kana+(alt?' / '+alt:'')+'</strong> · '+z
  const outcome=x.due?'下次复习　'+short(x.due)+'（'+x.gap+' 天后）':!ok?'已加入错题，稍后重练。':''
  const next=Study.next(p,batch,today())
  if(!next)window.BiyoriResume?.clear('n5-day')
  const label=!next?'查看小结':next.retry&&!retry?'重练错题':k!==next.k&&!next.retry?'开始语境练习':'下一题'
  $('result').innerHTML=lead+'<div class="explain">'+full+'</div>'+(el?'':sentence(i,false)+'<div class="row"><small>'+cur.zh+'</small>'+audio(i,true)+'</div>')+'<p class="when">'+outcome+'</p><button class="main wide" id="nextTask">'+label+'</button>'
  if(!el)$('listenDay').onclick=e=>play(e.currentTarget,cur.original?clip(i,true):{say:PagesVoice.reading(drills[i][0]+bank[i][1]+drills[i][1])},'sentence')
  $('nextTask').onclick=question
  if(automatic&&prefs.auto)Spelling.proceed($('nextTask'),()=>prefs.auto&&dlg.open&&!dlg.querySelector('.speaking'))
  else if(el&&ok&&prefs.auto&&next?.k==='s'&&!next.retry)auto=setTimeout(()=>{if(!document.hidden&&dlg.open&&!dlg.querySelector('.speaking'))question()},1700)
  $('nextTask').focus({preventScroll:true})
  if(dlg.scrollHeight>dlg.clientHeight)dlg.scrollTop=dlg.scrollHeight
 }
 function summary(){
  const count=f=>batch.filter(i=>f(p.cards[i])).length
  const total=batch.length,wrong=count(Study.missed),soon=count(x=>x.gap===1)
  const missed=batch.filter(i=>Study.missed(p.cards[i])).map(i=>bank[i][0]).join('、')
  page(review?'复习小结':'今日小结','<div class="reviewHero">'+Spelling.badge(total+' 词练习完成')+'<p>一次答对 '+(total-wrong)+' 词　订正通过 '+wrong+' 词</p></div>'+(wrong?'<p class="recap">已订正　'+missed+'</p>':'')+'<p>明天再练 '+soon+' 词，间隔更久的有 '+(total-soon)+' 词。</p>'+scheduleRows(batch)+'<button class="wide main" id="seePlan">查看复习日程</button>')
  $('seePlan').onclick=calendar
 }
 function enrollGroup(ids,missed){
  if(volatile)return false;
  try{read();record=readRecord()}catch{return false}
  if(volatile)return false;
  const now=today(),wrong=new Set(missed);
  ids.forEach(i=>{if(!record[i])record[i]={s:wrong.has(i)?2:1,date:now}})
  Study.sync(p,record,now);
  const tomorrow=Study.plus(now,1);
  for(const i of ids){
   const x=p.cards[i];
   if(x.due){
    if(wrong.has(i)){Study.flag(x,now);record[i].s=2}
    if(x.due>now||x.last===now)continue;
    // A group can include an overdue word. Credit the completed review once.
    x.due='';x.s=x.q=0;
   }
   if(x.last&&x.last===now)continue;
   const needsSoon=wrong.has(i)||[2,3].includes(x.s)||[2,3].includes(x.q);
   x.s=needsSoon?2:0;x.q=1;x.hint=needsSoon;
   // The final group round requires a correct sentence choice for every ID.
   Study.score(x,'s',true,now);
   if(needsSoon){x.due=tomorrow;x.n=0;x.gap=1;record[i].s=2}
   else record[i].s=1;
  }
  if(!persist()||!save())return false;
  undo=[];stats();return true;
 }
 function reload(){if(dlg.open)dlg.close();read();lastCount=-1}
 function restore(raw){p=Study.load(raw);lastCount=-1;return save()}
 read();sync()
 if(window.BiyoriResume?.requested('n5-day')){
  const x=window.BiyoriResume.current('n5-day')
  if(x&&p.cards[x.id])start(x.review||p.cards[x.id].born!==today())
 }
 setInterval(()=>{if(!document.hidden&&day!==today())sync()},30000)
 return {sync,backup:()=>p,validate:Study.load,restore,reload,beforeMark,undo:undoCard,enrollGroup}
})()
