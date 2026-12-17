function createStudio(halt){
 const labels={
  题:['话题','「は」读作わ，写作は。先提出要谈的人、事或时间，再说明它的情况。'],
  主:['主语','「が」标明谁在行动，或者什么事物出现、发生了变化。'],
  宾:['宾语','「を」读作お，写作を。看句末的动作，往前找它作用的对象。'],
  伴:['同伴','「と」接在人后面，表示和对方一起做某件事。'],
  地:['动作场所','「で」标出动作发生的地点或场合。'],
  法:['方式','「で」标出做这件事用的工具、手段或语言。'],
  对:['对象','「に」把前面的对象和后面的动作连起来。记住两者的搭配。'],
  在:['所在地点','「に」标出人或事物所在、出现的位置。'],
  向:['目的地','「に」指向移动的终点。'],
  乘:['乘坐对象','「に」标出要乘上的交通工具。下车时用「を」。'],
  起:['起点','「から」表示从什么时候或什么地方开始。'],
  终:['终点','「まで」表示动作持续到哪里为止。'],
  离:['离开点','「を」标出从哪里出来或从什么交通工具下来。'],
  路:['经过的地方','移动动词前的「を」表示穿行的空间或经过的路线。'],
  师:['请教对象','「人に習う」表示向某人学习。「に」前面是教你的人。'],
  停:['停放位置','「に」标出动作完成后车停留的位置。'],
  独:['方式','「自分で」表示由自己来做。'],
  遗:['遗落地点','「に」表示物品被落在了哪里。'],
  用:['用途','「～に役立つ」表示对某个目的有用。'],
  赶:['时间目标','「～に間に合う」表示来得及赶上某个时间或班次。'],
  迟:['迟到的场合','「～に遅れる」表示没能按时赶上这项活动。'],
  修:['修饰语','先读修饰语，再读后面的名词，合起来理解。'],
  引:['引用内容','「と」放在说的话或想法后面，连接「言う」「思う」等动词。'],
  接:['先后顺序','这里用动词て形连接两个动作，先做这件事再做下一件。'],
  条:['条件','动词原形后接「と」，表示一出现前面的条件，就有后面的结果。'],
  因:['原因','「ので」连接原因和结果。听到这里，接下来要听发生了什么。'],
  状:['修饰动作','放在谓语前，补充动作的状态、程度或进展。'],
  也:['时间','「も」表示“也”，暗示这种情况在其他时间同样成立。'],
  量:['数量','直接放在动作前面，说明数量或时长。'],
  目:['目的','这里说明做后一个动作是为了什么。'],
  时:['时间','提示动作发生的时间。'],
  谓:['谓语','放在句末，说明做什么、发生什么或是什么状态。']
 }
 const noteFor=(role,t)=>{
  if(role==='向'&&t.endsWith('へ'))return '助词「へ」读え，写作へ，表示朝这个方向移动。'
  if(role==='时')return t.endsWith('前に')?'「前に」表示在某件事之前。前面是动词时接辞书形，是名词时用「名词＋の前に」。':t.endsWith('後で')?'「名词＋の後で」表示做完这件事以后。':t.endsWith('に')?'「に」标出动作发生的时间点。':'这个时间词在这里直接作状语，不用再加「に」。'
  if(role==='量'&&!t.includes('一つ'))return '时长表示动作持续多久，放在动词前面，这里不用「に」。'
  if(role==='目'&&t==='初詣に')return '「活动＋に＋行く」表示去做某件事。这里回答“去神社做什么”。'
  if(role==='目')return t.startsWith('健康')?'名词＋のために，表示为了某个目的。':'动词原形＋ために，说明做后面动作的目的。'
  if(role==='对')return (t==='先生に'||t==='友達に'||t==='妹に'||t==='母に')?'「に」标出动作指向的人，注意动作的方向。':labels[role][1]
  return labels[role][1]
 }
 const normal=s=>s.normalize('NFKC').replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt()-96)).replace(/[\s、。「」,.!?！？]/g,'')
 const panel=document.createElement('dialog')
 panel.className='sentenceStudio';panel.setAttribute('aria-labelledby','studioTitle')
 document.body.appendChild(panel)
 const get=s=>panel.querySelector(s),all=s=>panel.querySelectorAll(s)
 const media=document.createElement('audio')
 media.controls=true;media.setAttribute('playsinline','');media.preload='auto';media.hidden=true
 let last=-1,playlist=false,timer,parts,index,active,speed=1,ex,meaning,word,explain,mode,record
 let heard,dropSentence,attempt
 const rounds=window.BiyoriSentenceAttempt
 function clear(){
  playlist=false;clearTimeout(timer);player.stop()
  all('.now').forEach(b=>b.classList.remove('now'))
 }
 function msg(t){get('.stMsg').textContent=t}
 const player=makeRecordingPlayer(media,(state,label)=>{
  msg((last>=0?'第 '+(last+1)+' 段 · ':'')+'Kokoro 合成录音 · '+label)
  if(active)active.classList.toggle('now',state==='playing')
  if(state==='error'||state==='incomplete'){playlist=false;media.hidden=false}
  if(state==='done'&&label.includes('已播完'))heard?.add(last)
  if(state==='done'&&playlist&&label.includes('已播完')){
   if(last+1<parts.length)timer=setTimeout(()=>say(last+1,true),780)
   else{playlist=false;msg('分段完成，试试整句跟读')}
  }
 })
 const keys='sentence-hearing-v1'
 // Keep the existing 0 (needs independent review) / 1 (independent pass)
 // format. The existing evidence journal distinguishes reveal, correction and
 // unaided dictation, including after a reload or an all-site backup restore.
 function getRecord(raw=localStorage.getItem(keys)){
  const r=JSON.parse(raw??'{}')
  if(!r||typeof r!=='object'||Array.isArray(r)||!Object.entries(r).every(([id,x])=>
    String(+id)===id&&Number.isInteger(+id)&&+id>=0&&+id<50000&&[0,1].includes(x)))throw Error('听写记录格式无效')
  return r
 }
 function priorHint(i){
  const today=BiyoriEvidence.ymd()
  return BiyoriEvidence.history(true).some(e=>e.day===today&&e.source==='verbs'&&e.exerciseId===i+'.sentence'&&
   (e.revealed||e.hint||e.result==='incorrect'))
 }
 function eventFor(a,result,hint){
  return {kind:'verb',source:'verbs',id:a.id,level:a.level,mode:'听写',exerciseId:a.id+'.sentence',
   result,ok:result==='correct',hint,independent:result==='correct'&&!hint,revealed:result==='reveal',
   repeat:a.missed,errorType:result==='incorrect'?'听辨':'',at:Date.now()}
 }
 function status(){
  if(attempt.invalid)return '听写 · 未保存'
  if(attempt.aided)return '听写 · 待重练'
  return record[index]===1?'整句听写 ✓':record[index]===0?'听写 · 待重练':'整句听写'
 }
 function reveal(){
  if(attempt.aided||attempt.passed)return
  attempt.aided=true
  rounds.showAnswer(attempt.id,attempt.text)
  if(!attempt.invalid&&!BiyoriEvidence.append(eventFor(attempt,'reveal',true)))attempt.invalid=true
  get('[data-st="write"]').textContent=status()
 }
 async function mark(a,ok,value){
  if(a.invalid)throw Error('听写记录不可用')
  // Same lock and rollback as the rest of the site. Failed writes never
  // display an earned checkmark or discard an older valid result.
  const out=await BiyoriStudyWrite.transaction(tx=>{
   const r=getRecord(tx.read(keys)),round=rounds.grade(tx,a.id,a.text,value,ok)
   if(round.duplicate)return {duplicate:true}
   const hint=a.aided||round.aided||round.retry||priorHint(a.id),missed=a.missed||round.retry
   r[a.id]=+(ok&&!hint)
   tx.set(keys,r)
   return {r,hint,missed,commit:BiyoriEvidence.stage(tx,eventFor({...a,missed},ok?'correct':'incorrect',hint))}
  })
  if(out.duplicate)return out
  out.commit()
  if(attempt===a){
   record=out.r;a.aided=out.hint||!ok;a.missed=out.missed||!ok;a.passed=ok
   get('[data-st="write"]').textContent=status()
  }
  return out
 }
 function say(i,chain=false,swap=false){
  clear();last=i;playlist=chain
  let path=i<0?'ai/'+synthIDs[plain(ex)]:parts[i][3]
  active=i<0?get('[data-st="full"]'):get('[data-st="unit'+i+'"]')
  const url=path+'.mp3'
  player.select({key:url,url},speed)
  media.hidden=!swap
  player.play(1,swap)
 }
 function detailedPredicate(){
  const v=plain(parts.at(-1)[0])
  const rules=[['ないでください','用ない形加「でください」，礼貌地请对方别做。'],['てください','用て形加「ください」，礼貌地请对方做。'],['てくれました','「てくれる」表示别人为自己一方做事。这里用礼貌过去式。'],['ています','「ている」的礼貌表达，说明动作正在进行、反复发生或状态持续。'],['でいます','て形在这里以「で」结尾。加「います」表示状态持续。'],['ましょうか','「ましょうか」主动提出帮对方做这件事。'],['ましょう','把「ます」换成「ましょう」，邀请对方一起行动。'],['ました','把「ます」换成「ました」，礼貌地叙述已经发生的事。'],['ます','「ます」是礼貌的非过去式，可表示习惯或接下来的动作。']]
  return [word+' → '+v,rules.find(([end])=>v.endsWith(end))?.[1]||labels.谓[1],'']
 }
 function render(){
  clear();last=-1;media.hidden=true;heard.clear()
  const write=mode==='write',title=write?'整句听写':'逐句精读'
  const control=(a,t)=>'<button type="button" data-st="'+a+'">'+t+'</button>'
  const tabs='<div class="stTabs">'+control('read','分段精读')+control('write',status())+'</div>'
  const tools='<div class="stTools">'+control('full','▶ 听整句')+control('chain','分段连读')+control('speed',speed+'×')+control('stop','停止')+'</div>'
  const audioBar='<div class="stAudio"><span class="stMsg" role="status">日语朗读</span>'+control('swap','切换播放器')+'</div>'
  const units=parts.map(([t,r,zh],i)=>{
   let jpText=jp(t),tag=labels[r][0],note=r==='谓'?explain[1]:noteFor(r,plain(t))
   const tone=r==='谓'?'predicate':['题','主','宾'].includes(r)?'subject':'context'
   return '<section class="stPart '+tone+'"><button type="button" data-st="unit'+i+'" aria-label="分段朗读'+(write?i+1:plain(t))+'"><span class="stNum">'+(i+1)+'</span><span class="stTerm" lang="ja">'+(write?'第 '+(i+1)+' 段':jpText)+'</span><span class="stRole">'+(write?'重听':tag)+'</span><span aria-hidden="true">▶</span></button>'+(write?'':'<div class="stExplain"><b>'+zh+'</b>　'+note+'</div>')+'</section>'
  }).join('')
  const info='<div class="stConclusion"><b lang="ja">'+explain[0]+'</b>'+(explain[2]?'<div>'+explain[2]+'</div>':'')+'</div>'
  const input='<form><label for="stTyped">用假名打出整句话，标点可省略</label><textarea id="stTyped" lang="ja" rows="2" maxlength="512" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="输入听到的日语"></textarea><div class="stTools"><button type="submit">检查听写</button>'+control('answer','查看原句')+'</div><div role="status" class="stResult"></div></form>'
  panel.innerHTML='<div class="stHead"><h2 id="studioTitle">'+title+'</h2>'+control('close','关闭')+'</div>'+tabs+'<div class="stLead">'+(write?'':'<div lang="ja">'+jp(ex)+'</div>')+meaning+'</div>'+tools+audioBar+'<div class="stMain">'+(write?input:'')+units+(write?'':info)+'</div>'
  get('[data-st="'+mode+'"]').setAttribute('aria-pressed','true')
  get('.stAudio').after(media)
  const meta={id:index,phase:mode}
  window.BiyoriResume?.mark('sentence',meta)
  if(write)dropSentence=window.BiyoriResume?.bind(get('textarea'),'sentence',meta,[index,plain(ex)],512)
  panel.scrollTop=0
 }
 async function check(){
  const a=attempt,field=get('textarea'),res=get('.stResult')
  if(!field||a.saving||a.passed||Spelling.busy(field))return
  const value=normal(field.value)
  if(!/^[ぁ-んー]{1,512}$/.test(value)){res.textContent='请用日语键盘输入假名。';return}
  if(!heard.has(-1)&&heard.size!==parts.length){res.textContent='请先听完整句或各个分段。读音没播完，不记错。';return}
  const terms=parts.map(p=>normal(reading(p[0]))),truth=terms.join('')
  let i=0;while(i<truth.length&&truth[i]===value[i])i++
  const ok=value===truth
  a.saving=true;field.readOnly=true
  try{
   const result=await mark(a,ok,value)
   if(result.duplicate){
    if(a===attempt&&field.isConnected&&!res.textContent)res.textContent='这份答案已经检查过，修改后再试。'
    return
   }
  }catch{
   res.className='stResult stWrong';res.textContent='听写记录未能安全保存。原记录未覆盖，请先检查存储或恢复备份。'
   return
  }finally{a.saving=false;field.readOnly=a.passed}
  if(a!==attempt||!field.isConnected||!panel.open)return
  if(ok){
   dropSentence?.();window.BiyoriResume?.clear('sentence',{id:index})
   res.className=a.aided?'stResult':'stResult stGood'
   const label=a.aided?(a.missed?'订正正确':'提示后写对了')+'，不计独立听写，明天再练。':'听写正确！'
   res.innerHTML=label+'<div lang="ja">'+jp(ex)+'</div>';return
  }
  let seg=0,n=terms[0].length
  while(seg<terms.length-1&&i>=n)n+=terms[++seg].length
  const tip=truth[i]==='は'&&value[i]==='わ'?'助词は读わ，写作は。':truth[i]==='を'&&value[i]==='お'?'助词を读お，写作を。':truth[i]==='へ'&&value[i]==='え'?'方向助词へ读え，写作へ。':truth[i]==='っ'?'这里有促音，小っ要留出一拍。':truth[i]==='う'||truth[i]==='お'?'留意这个音节的写法和长度。':'先重听第 '+(seg+1)+' 段，再改一次。'
  res.className='stResult stWrong'
  res.textContent=(i===truth.length?'句末多写了假名。':i===value.length?'还少了后半句。':'第 '+(i+1)+' 个假名不对。')+' '+tip
  get('[data-st="unit'+seg+'"]').classList.add('mistake')
 }
 panel.addEventListener('submit',e=>{e.preventDefault();check()})
 panel.addEventListener('input',e=>{
  if(e.target!==get('textarea'))return
  get('.stResult').textContent='';all('.mistake').forEach(x=>x.classList.remove('mistake'))
 })
 panel.addEventListener('keydown',e=>{e.stopPropagation();if(e.target.tagName==='TEXTAREA'&&e.key==='Enter'&&!e.isComposing&&e.keyCode!==229){e.preventDefault();check()}})
 panel.addEventListener('close',clear)
 window.addEventListener('pagehide',clear)
 panel.addEventListener('click',e=>{
  const b=e.target.closest('[data-st]');if(!b)return
  const a=b.dataset.st
  if(a==='close'){clear();panel.close();return}
  if(a==='read'||a==='write'){
   if(a===mode||attempt.saving)return
   if(a==='read')reveal()
   mode=a
   if(a==='write'){attempt.passed=false;rounds.begin(attempt.id,attempt.text)}
   render()
   if(a==='write'){say(-1);get('textarea').focus({preventScroll:true})}
   return
  }
  if(a==='speed'){speed=speed===1?.8:speed===.8?.65:1;b.textContent=speed+'×';return say(last)}
  if(a==='full')return say(-1)
  if(a==='chain')return say(0,true)
  if(a==='stop'){clear();msg('已停止');return}
  if(a==='swap')return say(last,false,true)
  if(a==='answer'){
   if(attempt.saving)return
   reveal()
   get('.stResult').className='stResult'
   get('.stResult').innerHTML='<div lang="ja">'+jp(ex)+'</div>'+parts.map(p=>reading(p[0])).join('　')+
    (attempt.passed?'':'<p>已查看原句，本题不计独立听写。</p>')
   return
  }
  if(a.startsWith('unit'))say(+a.slice(4))
 })
 return function open(i,o,rate,phase='read'){
  halt();heard=new Set();index=i;parts=phraseData[i];word=o.w;ex=o.ex||o.e;meaning=o.zh||o.z;explain=phraseNotes[i-100]||detailedPredicate()
  const text=plain(ex)
  mode=phase==='write'?'write':'read'
  const saved=mode==='write'?rounds.begin(i,text):rounds.showAnswer(i,text)
  attempt={id:i,text,level:'N'+o.level,aided:saved?.aided===true,missed:typeof saved?.lastWrong==='string',passed:false}
  try{record=getRecord();attempt.aided||=priorHint(i)}catch{record={};attempt.invalid=true}
  speed=rate||1;render();panel.showModal()
  if(attempt.invalid)msg('听写记录读取失败，已保留原记录。')
 }
}
