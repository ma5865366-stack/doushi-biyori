// Each word can have a pending spelling mistake and a separate dictation mistake.
globalThis.N5Notebook=(()=>{
 const key='biyori.n5.notebook.v1', labels={spelling:'拼写',dictation:'听写',meaning:'选词义',reverse:'选日语',recall:'默写',context:'例句选词'}
 const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)
 const taskFor=(id,task)=>BiyoriEvidence.n5Task(+id,task)
 const display=(id,task,r)=>{const a=taskFor(id,task);return a.phase==='context'?
  (r.presentation==='context-kana'?'例句选读音':'例句选词'):
  r.presentation?(a.phase==='spelling'&&a.lane!=='group'?'拼写读音':N5Reading.names[a.phase]):labels[a.phase]}
 const sourceName={day:'每日词汇',group:'分组练习',shelf:'自由词库',legacy:'旧记录 · 原题来源未保存'}
 const wordOK=i=>Number.isInteger(i)&&i>=0&&i<bank.length
 const stamp=t=>typeof t==='string'&&Number.isFinite(Date.parse(t))&&new Date(t).toISOString()===t
 function check(ok){if(!ok)throw Error('N5 错题本数据格式不正确')}
 function validate(raw){
  check(object(raw))
  const copy={}
  for(const [id,entry] of Object.entries(raw)){
   check(String(+id)===id&&wordOK(+id)&&object(entry)&&Object.keys(entry).length&&Object.keys(entry).length<=64)
   copy[id]={}
   for(const [mode,r] of Object.entries(entry)){
    check(taskFor(id,mode)?.task===mode&&object(r))
    const {count,answer,firstAt,lastAt,correctedAt}=r
    check(Number.isSafeInteger(count)&&count>0&&typeof answer==='string'&&answer.length<=256)
    check(stamp(firstAt)&&stamp(lastAt)&&firstAt<=lastAt&&(correctedAt===null||stamp(correctedAt)&&lastAt<=correctedAt))
    const {presentation}=r
    if(presentation!==undefined)check(BiyoriEvidence.n5PresentationOK(+id,mode,presentation))
    copy[id][mode]={count,answer,firstAt,lastAt,correctedAt,...(presentation?{presentation}:{})}
   }
  }
  return copy
 }
 let data={},blocked=false
 function load(raw){return validate(JSON.parse(raw??'{}'))}
 function read(){
  try{data=load(localStorage.getItem(key));blocked=false}
  catch{blocked=true}
 }
 function snapshot(){read();return validate(data)}
 function stageReplace(tx,raw){tx.set(key,validate(raw))}
 // The note, calendar/group and journal are one verified write. No result,
 // changed event or in-memory note is exposed until the whole commit succeeds.
 function stage(tx,id,task,ok,value='',hint=false,{presentation,supplement=false,ticket,practice=false}={}){
  const a=taskFor(id,task)
  if(!wordOK(id)||!a||a.lane==='legacy')throw Error('无法记录这道 N5 词汇题。')
  const next=load(tx.read(key)),item=next[id]?.[a.task],retry=!!item&&item.correctedAt===null
  if(ticket!==undefined&&(!retry||ticket!==item.lastAt))throw Error('学习记录已在其他页面更新，请重新打开错题本。本次未提交。')
  const t=new Date(Math.max(Date.now(),(Date.parse(item?.lastAt)||0)+1,(Date.parse(item?.correctedAt)||0)+1)).toISOString()
  presentation??=N5Reading.presentation(a.phase,bank[id])||undefined
  if(presentation!==undefined&&!BiyoriEvidence.n5PresentationOK(id,a.task,presentation))throw Error('N5 题型与原题不符。')
  if(ok){
   if(retry){item.correctedAt=t;tx.set(key,next)}
  }else{
   const entry=next[id]??={}
   entry[a.task]={...(presentation?{presentation}:{}),count:Math.min(Number.MAX_SAFE_INTEGER,(item?.count||0)+1),
    answer:String(value??'').trim().slice(0,256),firstAt:item?.firstAt||t,lastAt:t,correctedAt:null}
   tx.set(key,next)
  }
  const again=retry||supplement||practice
  const journal=BiyoriEvidence.stage(tx,{kind:'word',level:'N5',source:'n5',id,mode:a.mode,...(presentation?{presentation}:{}),
   exerciseId:id+'.'+a.suffix,at:Date.parse(t),result:ok?'correct':'incorrect',ok,hint,
   independent:ok&&!again&&!hint,repeat:again,exactCorrection:ok&&retry,fresh:false,revealed:!ok,
   errorType:ok?'':a.phase==='dictation'?'听辨':a.phase==='context'?'语境':['meaning','reverse'].includes(a.phase)?'选词':'拼写'})
  return {at:t,commit(){data=next;blocked=false;journal()}}
 }
 function add(parent,tag,text){
  const node=document.createElement(tag)
  if(text!==undefined)node.textContent=text
  parent.append(node)
  return node
 }
 const dateLabel=t=>{
  const d=new Date(t),day=d.toLocaleDateString('sv-SE')
  return (day===today()?'今天':day)+' '+d.toTimeString().slice(0,5)
 }
 // A retry deep link is a view action, not a progress record.
 function leaveRetryLink(){
  const url=new URL(location.href);
  if(!url.searchParams.has('retry'))return;
  url.searchParams.delete('retry');
  history.replaceState(history.state,'',url);
 }
 let dialog
 function open(){
  read()
  if(!dialog){
   dialog=add(document.body,'dialog')
   dialog.id='n5Notebook'
   dialog.setAttribute('aria-labelledby','n5NotebookTitle')
   dialog.addEventListener('close',leaveRetryLink)
   dialog.addEventListener('cancel',leaveRetryLink)
   add(document.head,'style',`
    body:has(#n5Notebook[open]){overflow:hidden}
    #n5Notebook{width:min(540px,94%);padding:0;overscroll-behavior:contain}
    #n5Notebook[open]{display:flex;flex-direction:column}
    #n5Notebook .row{margin:12px 18px 4px}
    #n5Notebook button{min-height:44px;padding:0 9px;font-size:15px}
    #n5Notebook button[aria-pressed=true]{background:var(--blue);color:var(--paper);border-radius:14px}
    #n5Notebook section{padding:8px 18px 18px;overflow:auto;overscroll-behavior:contain;overflow-wrap:anywhere}
    #n5Notebook article{padding:14px 0;border-top:1px solid var(--line)}
    #n5Notebook .retryMode{display:block;margin:6px 0 10px;background:var(--fill);font-weight:650}
    #n5Notebook strong{font-size:23px}#n5Notebook p{margin-top:5px}
    #n5Notebook b{color:var(--blue)}#n5Notebook [role=alert]{padding:0 18px}
   `)
  }
  dialog.replaceChildren()
  const top=add(dialog,'div');top.className='row'
  add(top,'h2','N5 错题本').id='n5NotebookTitle'
  add(top,'button','关闭').onclick=()=>{leaveRetryLink();dialog.close()}
  if(blocked)add(dialog,'p','无法读取本机错题本，没有覆盖原记录。').setAttribute('role','alert')
  try{
   const linked=Study.linked(Linker.read(Linker.key),today())
   if(linked.cards.length||linked.pending.length){
    const links=add(dialog,'div');links.className='row'
    add(links,'a','搭配练习 · 待订正 '+linked.pending.length+' 题 ›').href='bunpo.html#n5-errors'
    if(linked.due.length)add(links,'a','到期 '+linked.due.length+' 词 ›').href='bunpo.html#n5-due/a'+linked.due[0].id
    add(links,'small','以上单独排期。下方是普通词库和分组的错词。')
   }
  }catch{/* Never block the native N5 notebook if the shared course is damaged. */}
  const tabs=add(dialog,'div');tabs.className='row'
  const list=add(dialog,'section');list.tabIndex=0
  const rows=Object.entries(data).map(([id,item])=>({
   id,item,pending:Object.values(item).some(r=>!r.correctedAt),
   time:Math.max(...Object.values(item).map(r=>Date.parse(r.lastAt)))
  })).sort((a,b)=>b.time-a.time)
  const pending=rows.filter(r=>r.pending),done=rows.filter(r=>!r.pending)
  const buttons=[add(tabs,'button','待订正 · '+pending.length),add(tabs,'button','已订正 · '+done.length)]
  function render(index){
   buttons.forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===index)))
   const visible=index?done:pending
   list.setAttribute('aria-label',buttons[index].textContent)
   list.replaceChildren();list.scrollTop=0
   if(!visible.length)add(list,'p',index?'还没有订正记录。':'暂无待订正的词。分组、拼写或听写答错后会自动记在这里。')
   for(const {id,item} of visible){
    const [w,k,z]=bank[id],card=add(list,'article')
    add(card,'strong',w).lang='ja'
    if(w!==k)add(card,'span','　'+k).lang='ja'
    add(card,'p',z)
    for(const [m,r] of Object.entries(item)){
     const a=taskFor(id,m),line=add(card,'p'),name=display(id,m,r)
     add(line,'b',sourceName[a.lane]+' · '+name+' · 错 '+r.count+' 次')
     add(line,'span','　上次作答：'+(r.answer||'未作答')).dir='auto'
     add(card,'small','最近出错 '+dateLabel(r.lastAt)+' · '+(r.correctedAt?'已订正 '+dateLabel(r.correctedAt):'待订正'))
     if(!r.correctedAt&&globalThis.N5Groups?.retry){
      const retry=add(card,'button',(a.lane==='legacy'?'复练相近题 · ':'回练本题 · ')+name);retry.className='retryMode'
      retry.setAttribute('aria-label','重练「'+w+'」的'+name)
      retry.onclick=()=>{dialog.close();globalThis.N5Groups.retry(+id,m)}
     }
    }
   }
  }
  buttons.forEach((b,i)=>b.onclick=()=>render(i))
  render(!pending.length&&done.length?1:0)
  if(!dialog.open)dialog.showModal()
 }
 return {stage,stageReplace,open,snapshot,validate,display,leaveRetryLink}
})()
