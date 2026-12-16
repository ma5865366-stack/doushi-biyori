// Each word can have a pending spelling mistake and a separate dictation mistake.
globalThis.N5Notebook=(()=>{
 const key='biyori.n5.notebook.v1', labels={spelling:'拼写',dictation:'听写',meaning:'选词义',reverse:'选日语',recall:'默写',context:'例句选词'}
 const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)
 const modeOK=m=>Object.hasOwn(labels,m)
 const wordOK=i=>Number.isInteger(i)&&i>=0&&i<bank.length
 const stamp=t=>typeof t==='string'&&Number.isFinite(Date.parse(t))&&new Date(t).toISOString()===t
 function check(ok){if(!ok)throw Error('N5 错题本数据格式不正确')}
 function validate(raw){
  check(object(raw))
  const copy={}
  for(const [id,entry] of Object.entries(raw)){
   check(String(+id)===id&&wordOK(+id)&&object(entry)&&Object.keys(entry).length)
   copy[id]={}
   for(const [mode,r] of Object.entries(entry)){
    check(modeOK(mode)&&object(r))
    const {count,answer,firstAt,lastAt,correctedAt}=r
    check(Number.isSafeInteger(count)&&count>0&&typeof answer==='string'&&answer.length<=256)
    check(stamp(firstAt)&&stamp(lastAt)&&(correctedAt===null||stamp(correctedAt)))
    copy[id][mode]={count,answer,firstAt,lastAt,correctedAt}
   }
  }
  return copy
 }
 let data={},blocked=false,unsaved=false
 function read(){
  if(unsaved||blocked)return
  try{data=validate(JSON.parse(localStorage.getItem(key)??'{}'))}
  catch{blocked=true}
 }
 function save(){
  if(blocked)return
  try{localStorage.setItem(key,JSON.stringify(data));unsaved=false}
  catch{unsaved=true}
 }
 function snapshot(){read();return validate(data)}
 function replace(raw){data=validate(raw);blocked=false;save();return !unsaved}
 function report(id,phase,ok,retry=false,hint=false){
  const mode={spelling:'拼写',dictation:'听写',meaning:'选义',reverse:'选词',recall:'默写',context:'语境'}[phase]
  globalThis.BiyoriEvidence?.append({kind:'word',level:'N5',source:'n5',id,mode,exerciseId:id+'.'+phase.slice(0,8),
    result:ok?'correct':'incorrect',ok,hint,independent:ok&&!retry&&!hint,repeat:retry,fresh:false,revealed:!ok,errorType:ok?'':phase==='dictation'?'听辨':'拼写'})
 }
 function wrong(id,value,mode){
  if(!wordOK(id)||!modeOK(mode))return
  read()
  const t=new Date().toISOString(),entry=data[id]??={},prev=entry[mode]
  entry[mode]={count:Math.min(Number.MAX_SAFE_INTEGER,(prev?.count||0)+1),
   answer:String(value??'').trim().slice(0,256),firstAt:prev?.firstAt||t,lastAt:t,correctedAt:null}
  save();if(!blocked&&!unsaved)report(id,mode,false)
 }
 function pass(id,mode,hint=false){
  if(!wordOK(id)||!modeOK(mode))return
  read()
  const item=data[id]?.[mode]
  const retry=!!item&&item.correctedAt===null
  if(retry){item.correctedAt=new Date().toISOString();save()}
  if(!blocked&&!unsaved)report(id,mode,true,retry,hint)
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
 let dialog
 function open(){
  read()
  if(!dialog){
   dialog=add(document.body,'dialog')
   dialog.id='n5Notebook'
   dialog.setAttribute('aria-labelledby','n5NotebookTitle')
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
  add(top,'button','关闭').onclick=()=>dialog.close()
  if(blocked||unsaved)add(dialog,'p',blocked?'无法读取本机错题本。未覆盖原记录，新错题仅暂存在本页。':'本机保存失败，新增记录仅暂存在本页。').setAttribute('role','alert')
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
     const line=add(card,'p')
     add(line,'b',labels[m]+' · 错 '+r.count+' 次')
     add(line,'span','　上次作答：'+(r.answer||'未作答')).dir='auto'
     add(card,'small','最近出错 '+dateLabel(r.lastAt)+' · '+(r.correctedAt?'已订正 '+dateLabel(r.correctedAt):'待订正'))
     if(!r.correctedAt&&globalThis.N5Groups?.retry){
      const retry=add(card,'button','重练 · '+labels[m]);retry.className='retryMode'
      retry.setAttribute('aria-label','重练「'+w+'」的'+labels[m])
      retry.onclick=()=>{dialog.close();globalThis.N5Groups.retry(+id,m)}
     }
    }
   }
  }
  buttons.forEach((b,i)=>b.onclick=()=>render(i))
  render(!pending.length&&done.length?1:0)
  if(!dialog.open)dialog.showModal()
 }
 return {wrong,pass,open,snapshot,validate,replace}
})()
