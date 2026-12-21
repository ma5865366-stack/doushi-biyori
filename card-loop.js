/* Repeat the current word in place, without changing learning progress. */
window.BiyoriCardLoop=(()=>{
 'use strict';
 const countKey='biyori.card-loop.count.v2',chineseKey='biyori.card-loop.zh.v1',counts=[5,10,20,30,50,100];
 let openDialog=null;
 function currentWord(config){
  const id=Number(String(config.current).replace(/^b/,''));
  if(!Number.isSafeInteger(id)||id<0)return null;
  const maps={N5:window.BiyoriN5StudyVoice,N4:window.BiyoriN43StudyVoice,N3:window.BiyoriN43StudyVoice,N2:window.BiyoriN2StudyVoice};
  const levels=Object.hasOwn(maps,config.level)?[config.level]:['N3','N2'];
  for(const level of levels){
   const key=level+':'+id, word=maps[level]?.words?.[level==='N5'?String(id):key];
   if(word?.[0]&&word[1])return {id,key,level,word:word[0],kana:word[1],gloss:String(config.gloss??'').trim()};
  }
  return null;
 }
 function el(tag,value,parent,attrs={}){
  const node=document.createElement(tag);
  if(value)node.textContent=value;
  for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v);
  parent?.append(node);return node;
 }
 function button(parent,text){return el('button',text,parent,{type:'button'})}
 function savedCount(){
  try{const n=Number(localStorage.getItem(countKey));if(counts.includes(n))return n}catch{}
  return 50;
 }
 function savedChinese(){try{return localStorage.getItem(chineseKey)!=='0'}catch{return true}}
 function show(row,opener,stopCard,isVisible){
  if(openDialog||!opener.isConnected||!isVisible()||typeof window.PagesVoice?.play!=='function')return;
  stopCard?.();window.PagesVoice.stop();
  const d=el('dialog','',document.body,{class:'study-loop-dialog','aria-labelledby':'study-loop-title'});
  openDialog=d;
  const panel=el('div','',d,{class:'study-loop-panel'});
  el('span','↻',panel,{class:'study-loop-icon','aria-hidden':'true'});
  const heading=el('h2','洗脑中',panel,{id:'study-loop-title'});
  el('div',row.word,panel,{class:'study-loop-word',lang:'ja'});
  if(row.kana!==row.word)el('p',row.kana,panel,{class:'study-loop-reading',lang:'ja'});
  const meaning=el('p',row.gloss,panel,{class:'study-loop-meaning',lang:'zh-CN'});
  meaning.hidden=!row.gloss;
  const counter=el('p','',panel,{class:'study-loop-counter'});
  const status=el('p','',panel,{class:'study-loop-status',role:'status'});
  const actions=el('div','',panel,{class:'study-loop-actions'});
  const settings=button(actions,'设置'), replay=button(actions,'重新播放'), retryChinese=button(actions,'继续中文朗读'), close=button(actions,'退出');
  settings.setAttribute('aria-expanded','false');settings.setAttribute('aria-controls','study-loop-settings');
  replay.hidden=true;retryChinese.hidden=true;
  const options=el('form','',panel,{class:'study-loop-options',id:'study-loop-settings',hidden:''});
  const label=el('label','循环次数',options,{for:'study-loop-count'});
  const select=el('select','',options,{id:'study-loop-count'});
  for(const n of counts)el('option',n+' 次',select,{value:n});
  const readMeaning=el('label','',options,{class:'study-loop-zh-choice'});
  const chinese=el('input','',readMeaning,{type:'checkbox'});
  el('span','读中文释义',readMeaning);
  el('button','应用并重新播放',options,{type:'submit'});
  el('p','点空白处退出，返回当前词卡。',panel,{class:'study-loop-hint'});
  const voice=el('div','',panel,{class:'study-loop-voice'});
  let total=savedCount(), left=total, generation=0, delay=0, watch=0, playing=false, closed=false;
  let useChinese=!!row.gloss&&savedChinese(),utterance=null;
  chinese.checked=useChinese;readMeaning.hidden=!row.gloss;
  select.value=String(total);
  function update(){counter.textContent='剩余次数：'+left+' / '+total}
  function stop(){
   playing=false;generation++;clearTimeout(delay);clearTimeout(watch);
   if(utterance){
    utterance.onstart=utterance.onend=utterance.onerror=null;utterance=null;
    try{window.speechSynthesis.cancel()}catch{}
   }
   retryChinese.hidden=true;
   window.PagesVoice.stop();voice.replaceChildren();
  }
  function pause(title,message){
   stop();heading.textContent=title;status.textContent=message;replay.hidden=!options.hidden;
  }
  const current=token=>playing&&token===generation&&d.open&&opener.isConnected&&isVisible()&&!document.hidden;
  function nextRound(token){
   if(!current(token))return;
   clearTimeout(watch);status.textContent='';left--;update();
   if(left===0){pause('播放完成','已播完 '+total+' 次。');return}
   delay=setTimeout(()=>play(token),800);
  }
  function unavailable(token,message,canRetry){
   if(!current(token))return;
   pause('中文朗读已暂停',message);
   replay.hidden=true;retryChinese.hidden=!canRetry;
  }
  function playChinese(token){
   if(!current(token))return;
   const synth=window.speechSynthesis,U=window.SpeechSynthesisUtterance;
   const missing='这台设备没有可用的普通话语音。可添加系统中文语音后重试，或在设置里暂时关掉「读中文释义」。';
   if(!synth||typeof U!=='function')return unavailable(token,missing,false);
   try{
    const voices=Array.from(synth.getVoices?.()||[]).filter(v=>/^(zh|cmn)(?:$|[-_])/i.test(v.lang));
    const mandarin=voices.filter(v=>!/(yue|cantonese|香港|粤语|粵語|[-_]HK(?:$|[-_]))/i.test(v.lang+' '+v.name));
    const cn=mandarin.find(v=>v.localService&&/^(?:zh|cmn)[-_](?:Hans[-_])?CN$/i.test(v.lang))||
     mandarin.find(v=>v.localService)||mandarin.find(v=>/^(?:zh|cmn)[-_](?:Hans[-_])?CN$/i.test(v.lang))||mandarin[0];
    const u=utterance=new U(row.gloss.replace(/[／/]+/g,'，'));
    u.lang=cn?.lang||'zh-CN';if(cn)u.voice=cn;
    u.rate=.95;
    let began=false;
    u.onstart=()=>{if(current(token)&&utterance===u){began=true;status.textContent='中文释义'}};
    u.onend=()=>{
     if(!current(token)||utterance!==u)return;
     if(!began)return unavailable(token,'中文语音没有开始，请点「继续中文朗读」。',true);
     utterance=null;nextRound(token);
    };
    u.onerror=e=>{
     if(!current(token)||utterance!==u)return;
     const missingVoice=/voice-unavailable|language-unavailable|synthesis-unavailable/i.test(e.error||'');
     unavailable(token,missingVoice?missing:'请点「继续中文朗读」播放当前释义。',true);
    };
    clearTimeout(watch);
    watch=setTimeout(()=>unavailable(token,'中文语音没有及时响应，请点「继续中文朗读」。',true),Math.max(12000,u.text.length*420));
    synth.speak(u);
   }catch{unavailable(token,missing,true)}
  }
  retryChinese.onclick=()=>{
   retryChinese.hidden=true;status.textContent='';heading.textContent='洗脑中';
   playing=true;playChinese(++generation);
  };
  function play(token){
   if(!playing||token!==generation)return;
   if(!d.open||!opener.isConnected||!isVisible()||document.hidden)return pause('已暂停','点「重新播放」可以再听这一词。');
   clearTimeout(watch);status.textContent='';
   watch=setTimeout(()=>{if(token===generation)pause('播放未完成','录音没有及时响应，可以重试。')},35000);
   let ended=false;
   try{
    window.PagesVoice.play(row.kana,{
     rate:.9,host:voice,studyLevel:row.level,studyProsody:row.id,
     headword:row.key,wordIdentity:[row.word,row.kana],
     onEnd(){
      if(ended||!playing||token!==generation)return;
      ended=true;clearTimeout(watch);
      if(useChinese)delay=setTimeout(()=>playChinese(token),200);else nextRound(token);
     },
     onError(error){if(!ended&&token===generation)pause('播放未完成',error||'录音未播出，可以重试。')}
    });
   }catch{if(token===generation)pause('播放未完成','录音未播出，可以重试。')}
  }
  function start(){
   stop();left=total;update();heading.textContent='洗脑中';status.textContent='';
   replay.hidden=true;playing=true;play(++generation);
  }
  settings.onclick=()=>{
   if(!options.hidden){options.hidden=true;settings.setAttribute('aria-expanded','false');replay.hidden=false;return}
   options.hidden=false;settings.setAttribute('aria-expanded','true');
   pause('设置循环次数','应用后从第 1 次开始。');select.focus();
  };
  options.onsubmit=e=>{
   e.preventDefault();
   const n=Number(select.value);
   if(!counts.includes(n))return;
   total=n;useChinese=!!row.gloss&&chinese.checked;
   try{localStorage.setItem(countKey,String(total));if(row.gloss)localStorage.setItem(chineseKey,useChinese?'1':'0')}catch{}
   options.hidden=true;settings.setAttribute('aria-expanded','false');settings.focus();start();
  };
  replay.onclick=start;
  const visibility=()=>{if(document.hidden&&playing)pause('已暂停','切到后台后已暂停。')};
  const leave=()=>{if(d.open)d.close();finish()};
  function finish(){
   if(closed)return;
   closed=true;stop();d.remove();openDialog=null;
   document.removeEventListener('visibilitychange',visibility);
   removeEventListener('pagehide',leave);removeEventListener('hashchange',leave);
   if(opener.isConnected&&isVisible())opener.focus({preventScroll:true});
  }
  close.onclick=leave;
  d.onclick=e=>{if(e.target===d)leave()};
  d.addEventListener('close',finish,{once:true});
  document.addEventListener('visibilitychange',visibility);
  addEventListener('pagehide',leave,{once:true});addEventListener('hashchange',leave,{once:true});
  d.showModal();close.focus({preventScroll:true});start();
 }
 function add(after,config,stopCard,isVisible){
  if(!after?.isConnected||!config)return;
  const row=currentWord(config);if(!row)return;
  const opener=button(null,'洗脑');
  opener.className='studyAutoExample studyLoopButton';
  opener.setAttribute('aria-haspopup','dialog');opener.title='循环朗读当前词';
  opener.onclick=()=>show(row,opener,stopCard,isVisible);
  after.insertAdjacentElement('afterend',opener);
 }
 return Object.freeze({add});
})();
