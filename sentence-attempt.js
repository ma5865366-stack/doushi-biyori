// Local bookkeeping for the two sentence studios only. Exact sentence IDs
// and the checked-in text distinguish two prompts; unfinished state is not
// a score and is not copied into a study backup.
window.BiyoriSentenceAttempt=(()=>{
 const name=id=>'biyori.sentence-attempt.v1.'+id
 const today=()=>window.BiyoriEvidence?.ymd()??new Date().toLocaleDateString('sv-SE')
 const clean=(text,pending=false)=>({day:today(),text,pending,aided:false})
 function read(id,text,source=k=>localStorage.getItem(k)){
  const x=JSON.parse(source(name(id))??'null')
  if(x?.text!==text||x.pending!==true)return clean(text)
  // A restored unfinished draft belongs to its original attempt, even across
  // midnight. Without a draft, a later day's blank rehearsal starts fresh.
  if(x.day!==today()&&!window.BiyoriResume?.hasDraft('sentence',[id,text]))return clean(text)
  return x
 }
 function update(id,text,apply){
  const key=name(id)
  try{
   for(let tries=0;tries<2;tries++){
    const raw=localStorage.getItem(key),x=read(id,text,()=>raw),next=apply(x)
    if(!next||next===x)return next
    if(localStorage.getItem(key)!==raw)continue
    localStorage.setItem(key,JSON.stringify(next));return next
   }
  }catch{}
  return null
 }
 const begin=(id,text)=>update(id,text,x=>x.pending?x:clean(text,true))
 const showAnswer=(id,text)=>update(id,text,x=>!x.pending?null:x.aided===true?x:{...x,aided:true})
 function grade(tx,id,text,answer,ok){
  const x=read(id,text,tx.read),retry=typeof x.lastWrong==='string',aided=x.aided===true
  if(!ok&&retry&&x.lastWrong===answer)return {duplicate:true,aided,retry}
  tx.set(name(id),ok?clean(text):{...x,pending:true,lastWrong:answer})
  return {duplicate:false,aided,retry}
 }
 return Object.freeze({begin,showAnswer,grade})
})()
