/* The landing simply selects a view; group and vocabulary progress remain in their existing owners. */
(()=>{
 'use strict';
 const by=id=>document.getElementById(id),doc=document.body;
 const dlg=by('groupDialog'),area=by('n5Entry');
 const counts=by('n5EntryCount'),start=by('n5EntryStart'),browse=by('n5EntryBrowse');
 const go=by('n5EntryGo'),resume=by('n5EntryContinue'),status=by('n5EntryMessage');
 const close=by('closeGroup'),groups=globalThis.N5Groups;
 let pending=false;
 const checked=()=>+counts.querySelector('input[name="n5-entry-size"]:checked').value;
 const updateResume=()=>{
  const a=groups?.snapshot().active;
  by('n5EntryResumePanel').hidden=!a;
  counts.querySelector('fieldset').disabled=!!a||pending;
  go.disabled=!!a||pending;
  if(doc.dataset.n5Entry==='count')status.textContent=a?'这组还没背完。先继续上次，完成后再选新一组的词数。':'';
  if(a){
   const detail=a.phase==='study'?'已认读 '+a.cursor+' / '+a.ids.length:
      a.phase==='ready'?'等待完成确认':'本轮剩 '+a.queue.length+' 词';
   by('n5EntryResumeHint').textContent='上次：本组 '+a.ids.length+' 词 · '+detail;
  }
  if(dlg.hidden)close.textContent=doc.dataset.n5Entry==='browse'?'返回词库':'返回 N5 入口';
 };
 const switchView=(view,opts={})=>{
  doc.dataset.n5Entry=view;
  counts.hidden=view!=='count';
  document.querySelector('.n5EntryOptions').hidden=view==='count';
  close.textContent=view==='browse'?'返回词库':'返回 N5 入口';
  if(view==='browse'&&opts.list){
   doc.dataset.wordLookup='open';
   by('n5Lookup').setAttribute('aria-expanded','true');
   by('n5Back').textContent='查看词卡 ↑';
  }else if(view!=='browse'){
   delete doc.dataset.wordLookup;
   by('n5Lookup').setAttribute('aria-expanded','false');
  }
  if(opts.history){
   const url=new URL(location.href);
   for(const key of ['resume','retry','notebook'])url.searchParams.delete(key);
   if(view==='browse')url.searchParams.set('view','library');
   else url.searchParams.delete('view');
   history.replaceState(history.state,'',url);
  }
  updateResume();
  if(opts.interactive){
   window.scrollTo(0,0);
   if(view==='browse'){
    const search=by('search');
    search.scrollIntoView({block:'start'});search.focus({preventScroll:true});
   }else if(view==='count'){
    counts.querySelector('input:checked').focus({preventScroll:true});
   }else start.focus({preventScroll:true});
  }
 };
 const showChoice=()=>{status.textContent='';switchView('home',{interactive:true,history:true})};
 const activate=async size=>{
  if(pending||!groups)return;
  pending=true;go.disabled=resume.disabled=true;status.textContent='';
  try{
   await groups.startFocused(size);
   if(dlg.hidden){
    status.textContent=by('groupTip').textContent||by('tips').textContent||'本次未能开始，请刷新后重试。';
   }
  }catch{
   status.textContent='未能开始，本次没有覆盖上次的进度。';
  }finally{pending=false;resume.disabled=false;counts.querySelector('fieldset').disabled=!!groups?.snapshot().active;go.disabled=!!groups?.snapshot().active;}
 };
 start.addEventListener('click',()=>{
  status.textContent='';
  switchView('count',{interactive:true});go.textContent='开始背 '+checked()+' 个词';
 });
 browse.addEventListener('click',()=>{status.textContent='';switchView('browse',{list:true,interactive:true,history:true})});
 go.addEventListener('click',()=>activate(checked()));
 resume.addEventListener('click',()=>activate());
 counts.addEventListener('change',()=>{go.textContent='开始背 '+checked()+' 个词'});
 by('n5EntryBack').addEventListener('click',showChoice);
 by('n5EntryHome').addEventListener('click',showChoice);
 new MutationObserver(()=>{
  updateResume();
  if(!dlg.hidden){
   close.textContent=doc.dataset.n5Entry==='browse'?'返回词库':'返回 N5 入口';
  }else if(doc.dataset.n5Entry==='count'){switchView('home',{interactive:true})}
  else if(doc.dataset.n5Entry==='home'&&!document.querySelector('dialog[open]')){start.focus({preventScroll:true})}
 }).observe(dlg,{attributes:true,attributeFilter:['hidden']});
 window.addEventListener('storage',()=>queueMicrotask(updateResume));
 window.addEventListener('pageshow',updateResume);
 const params=new URLSearchParams(location.search);
 if(params.get('view')==='library')switchView('browse',{list:true});
 else if(params.get('resume')==='n5-card'||location.hash==='#stage')switchView('browse');
 else updateResume();
})();
