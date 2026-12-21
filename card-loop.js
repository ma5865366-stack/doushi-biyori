/* In-place recognition-card audio; this module never reads or writes study progress. */
window.BiyoriCardLoop=(()=>{
 'use strict';
 const settingsKey='biyori.card-loop.settings.v1', modes=['word','sentence','both'];
 const rates=['.68','.9','1'],gaps=['500','1200','2000'];
 const memories=new Map();
 let openDialog=null;
 const maps=()=>({N5:window.BiyoriN5StudyVoice,N4:window.BiyoriN43StudyVoice,N3:window.BiyoriN43StudyVoice,N2:window.BiyoriN2StudyVoice});
 function readRows(config){
  const all=[...new Set(config.ids||[])],i=all.indexOf(config.current);
  // A study group is passed intact. Free browsing shows a local window,
  // not an enormous dialog with the entire level.
  const start=config.group?0:Math.max(0,i-8);
  const ids=(config.group?all:all.slice(start,start+20)).slice(0,100);
  if(!ids.includes(config.current))ids.unshift(config.current);
  const levels=Object.hasOwn(maps(),config.level)?[config.level]:['N3','N2'];
  const available=maps();
  return ids.flatMap(value=>{
   const id=typeof value==='string'&&/^b\d+$/.test(value)?Number(value.slice(1)):value;
   if(!Number.isInteger(id)||id<0)return [];
   for(const level of levels){
    const map=available[level],key=level+':'+id,rid=level==='N5'?String(id):key;
    const w=map?.words?.[rid],ex=map?.sentences?.[rid]?.[0];
    if(w?.[0]&&w[1])return [{id,key,level,word:w[0],kana:w[1],sentence:ex||''}];
   }
   return [];
  });
 }
 function el(tag,value,parent,attrs={}){
  const node=document.createElement(tag);if(value)node.textContent=value;
  for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v);
  parent?.append(node);return node;
 }
 function button(parent,text){return el('button',text,parent,{type:'button'})}
 function chooser(parent,label,items){
  const wrapper=el('label',label,parent),field=el('select','',wrapper);
  for(const [key,text] of items)el('option',text,field,{value:key});
  return field;
 }
 function readSettings(){
  try{return JSON.parse(localStorage.getItem(settingsKey)||'{}')||{}}catch{return {}}
 }
 function show(config,opener,stopCard,isVisible){
  if(openDialog||!opener.isConnected||!isVisible()||typeof window.PagesVoice?.play!=='function')return;
  const rows=readRows(config);
  if(!rows.length)return;
  stopCard?.();window.PagesVoice.stop();
  const d=el('dialog','',document.body,{class:'study-loop-dialog','aria-labelledby':'study-loop-title'});
  openDialog=d;
  const head=el('div','',d,{class:'study-loop-head'}),heading=el('h2','洗脑模式',head,{id:'study-loop-title'}),close=button(head,'返回词卡');
  close.className='study-loop-close';
  el('p',config.group?'勾选这组想反复听的词，不会推进背词进度。':'从当前词附近选词，不会推进背词进度。',d);
  const scope=rows.map(a=>a.key).join(','),defaultRow=rows.find(r=>r.id===Number(String(config.current).replace(/^b/,'')))||rows[0];
  const checked=new Set(memories.get(scope)||[defaultRow.key]);
  const rowTools=el('div','',d,{class:'study-loop-actions'});
  const all=button(rowTools,'全选'),clear=button(rowTools,'清空');
  const counter=el('strong','',rowTools,{'aria-live':'polite'});
  const list=el('fieldset','',d,{class:'study-loop-list'});
  el('legend','选择要听的词',list,{class:'study-loop-sr'});
  for(const r of rows){
   const label=el('label','',list),check=el('input','',label,{type:'checkbox',value:r.key});
   check.checked=checked.has(r.key);
   el('span',r.word,label,{lang:'ja'});el('small',r.kana,label,{lang:'ja'});
   check.onchange=()=>{if(check.checked)checked.add(r.key);else checked.delete(r.key);changed()};
  }
  const prefs=el('div','',d,{class:'study-loop-options'});
  const mode=chooser(prefs,'读什么',[['word','单词'],['sentence','例句'],['both','单词＋例句']]);
  const rate=chooser(prefs,'语速',[['.68','0.68×'],['.9','0.9×'],['1','1×']]);
  const gap=chooser(prefs,'词间停顿',[['500','0.5 秒'],['1200','1.2 秒'],['2000','2 秒']]);
  const saved=readSettings();
  mode.value=modes.includes(saved.mode)?saved.mode:'word';
  rate.value=rates.includes(saved.rate)?saved.rate:'.9';
  gap.value=gaps.includes(saved.gap)?saved.gap:'1200';
  const info=el('p','',d,{role:'status',class:'study-loop-status'}),voice=el('div','',d);
  const controls=el('div','',d,{class:'study-loop-actions'});
  const start=button(controls,'开始循环');start.className='study-loop-start';
  let playing=false,serial=0,step=0,round=1,timer=0,watch=0,stopped=false;
  const chosen=()=>rows.filter(r=>checked.has(r.key)&&(mode.value!=='sentence'||r.sentence));
  function update(){
   counter.textContent='已选 '+checked.size+' / '+rows.length+' 词';
   start.textContent=playing?'暂停':'开始循环';
   start.disabled=!chosen().length;
   all.disabled=checked.size===rows.length;clear.disabled=!checked.size;
  }
  function stop(text=''){
   playing=false;serial++;clearTimeout(timer);clearTimeout(watch);
   window.PagesVoice.stop();voice.replaceChildren();info.textContent=text;update();
  }
  function changed(){
   const run=playing;
   if(run)stop('已修改选词，点「开始循环」重新播放。');
   step=0;round=1;update();
  }
  function selectAll(yes){
   checked.clear();
   for(const check of list.querySelectorAll('input')){check.checked=yes;if(yes)checked.add(check.value)}
   changed();
  }
  function remember(){
   memories.delete(scope);memories.set(scope,[...checked]);
   while(memories.size>16)memories.delete(memories.keys().next().value);
  }
  function part(token,kind=0){
   if(!playing||token!==serial)return;
   if(!d.open||!opener.isConnected||!isVisible()||document.hidden){stop('已暂停。');return}
   const selected=chosen(),row=selected[step];
   if(!row){stop('请先选词。');return}
   const sentence=mode.value==='sentence'||mode.value==='both'&&kind===1;
   info.textContent='第 '+round+' 轮 · '+(step+1)+'/'+selected.length+' · '+row.word+(sentence?' · 例句':'');
   clearTimeout(watch);watch=setTimeout(()=>{if(token===serial)stop('录音没有及时响应，可以重试。')},35000);
   function advance(){
    if(!playing||token!==serial)return;
    clearTimeout(watch);
    if(mode.value==='both'&&kind===0&&row.sentence){
     timer=setTimeout(()=>part(token,1),220);return;
    }
    timer=setTimeout(()=>{
     if(token!==serial||!playing)return;
     step=(step+1)%selected.length;if(step===0)round++;
     part(token);
    },Number(gap.value));
   }
   try{
    window.PagesVoice.play(sentence?row.sentence:row.kana,{
     rate:Number(rate.value),host:voice,studyLevel:row.level,studyProsody:row.id,
     ...(sentence?{vocabExample:true}:{headword:row.key,wordIdentity:[row.word,row.kana]}),
     onEnd:advance,onError:error=>{if(token===serial)stop(error||'录音未播出，可以重试。')}
    });
   }catch{if(token===serial)stop('录音未播出，可以重试。')}
  }
  all.onclick=()=>selectAll(true);clear.onclick=()=>selectAll(false);
  start.onclick=()=>{
   if(playing)return stop('已暂停。');
   if(chosen().length){playing=true;update();part(++serial)}
  };
  for(const input of [mode,rate,gap])input.onchange=()=>{
   if(playing)stop('设置已更新，点「开始循环」继续。');
   step=0;round=1;
   try{localStorage.setItem(settingsKey,JSON.stringify({mode:mode.value,rate:rate.value,gap:gap.value}))}catch{}
   update();
  };
  const visibility=()=>{if(document.hidden&&playing)stop('切到后台，已暂停。')};
  const leave=()=>{if(d.open)d.close();finish()};
  function finish(){
   if(stopped)return;
   stopped=true;stop();remember();d.remove();openDialog=null;
   document.removeEventListener('visibilitychange',visibility);
   removeEventListener('pagehide',leave);removeEventListener('hashchange',leave);
   if(opener.isConnected&&isVisible())opener.focus({preventScroll:true});
  }
  close.onclick=()=>{d.close();finish()};
  d.addEventListener('close',finish,{once:true});
  document.addEventListener('visibilitychange',visibility);
  addEventListener('pagehide',leave,{once:true});addEventListener('hashchange',leave,{once:true});
  update();d.showModal();close.focus({preventScroll:true});
 }
 function add(after,config,stopCard,isVisible){
  if(!after?.isConnected||!config||!readRows(config).length)return;
  const opener=button(null,'洗脑');
  opener.className='studyAutoExample studyLoopButton';
  opener.setAttribute('aria-haspopup','dialog');opener.title='选词循环朗读';
  opener.onclick=()=>show(config,opener,stopCard,isVisible);
  after.insertAdjacentElement('afterend',opener);
 }
 return Object.freeze({add});
})();
