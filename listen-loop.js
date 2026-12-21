(() => {
 'use strict';
 const $=id=>document.getElementById(id),PREF='biyori.listen-loop.v1',LIMIT=200;
 const maps={N5:window.BiyoriN5StudyVoice,N4:window.BiyoriN43StudyVoice,N3:window.BiyoriN43StudyVoice,N2:window.BiyoriN2StudyVoice};
 const gloss=window.BiyoriLoopGlosses||{};
 const norm=s=>String(s??'').normalize('NFKC').toLowerCase().replace(/[ァ-ヶヽヾ]/gu,k=>String.fromCharCode(k.charCodeAt(0)-96)).trim();
 const words=[],byKey=new Map();
 for(const [level,map] of Object.entries(maps))for(const [rid,[word,kana]] of Object.entries(map?.words||{})){
  if(level!=='N5'&&!rid.startsWith(level+':'))continue;
  const id=Number(rid.split(':').at(-1)),key=level+':'+id,meaning=gloss[key],sentence=map.sentences?.[rid]?.[0];
  if(!Number.isInteger(id)||!word||!kana||!meaning||!sentence)continue;
  const row={level,id,key,word,kana,meaning,sentence,search:norm([word,kana,meaning].join(' '))};
  words.push(row);byKey.set(key,row);
 }
 let queue=[],at=0,round=1,active=false,serial=0,timer=0,deadline=0,limit=20;
 const choices={mode:['word','sentence','both'],rate:['.68','.9','1','1.15'],gap:['500','1200','2000']};
 const params=new URLSearchParams(location.search),level=params.get('level');
 if(Object.hasOwn(maps,level))$('level').value=level;
 if(params.get('q'))$('search').value=params.get('q').slice(0,80);
 if(params.get('back')==='n4')document.querySelector('nav a:last-child').href='bunpo.html#four';
 if(params.get('back')==='n3'||params.get('back')==='n2')document.querySelector('nav a:last-child').href='advanced.html?level='+params.get('back');
 const setStatus=s=>{$('status').textContent=s};
 function snapshot(){
  try{
   const x=JSON.parse(localStorage.getItem(PREF)||'{}')||{};
   return {queue:x.queue,settings:x.settings};
  }catch{return {}}
 }
 function apply(x){
  queue=Array.isArray(x.queue)?[...new Set(x.queue.filter(k=>byKey.has(k)))].slice(0,LIMIT):[];
  for(const [k,values] of Object.entries(choices))if(values.includes(x.settings?.[k]))$(k).value=x.settings[k];
  at=Math.max(0,Math.min(queue.length-1,at));
 }
 function save(){
  try{
   localStorage.setItem(PREF,JSON.stringify({queue,settings:Object.fromEntries(Object.keys(choices).map(k=>[k,$(k).value]))}));
   return true;
  }catch{setStatus('本页仍可循环听，但浏览器没有保存这个列表。');return false}
 }
 function el(tag,text,target,attrs={}){
  const node=document.createElement(tag);if(text)node.textContent=text;
  for(const [name,value] of Object.entries(attrs))node.setAttribute(name,value);
  target?.append(node);return node;
 }
 function label(row,target){
  const d=el('div','',target);el('b',row.word,d,{lang:'ja'});el('small',row.kana,d,{lang:'ja'});
  el('p',row.level+' · '+row.meaning,d);return d;
 }
 function updateResults(){
  const q=norm($('search').value).split(/\s+/).filter(Boolean),level=$('level').value;
  const filtered=words.filter(w=>(!level||w.level===level)&&q.every(a=>w.search.includes(a)));
  if(q.length)filtered.sort((a,b)=>Number([b.word,b.kana,b.meaning].some(v=>norm(v)===q.join(' ')))-Number([a.word,a.kana,a.meaning].some(v=>norm(v)===q.join(' '))));
  const out=document.createDocumentFragment();
  for(const row of filtered.slice(0,limit)){
   const item=el('li','',out);label(row,item);
   const selected=queue.includes(row.key);
   el('button',selected?'已加入':'加入',item,{type:'button','data-pick':row.key,'aria-pressed':String(selected),'aria-label':(selected?'移出 ':'加入 ')+row.word+'（'+row.kana+'）'});
  }
  $('results').replaceChildren(out);
  if(!filtered.length)el('li',words.length?'没有找到词，试试换个写法或选「全部」。':'录音索引未载入，请刷新后重试。',$('results'));
  $('count').textContent='找到 '+filtered.length+' 词 · 已选 '+queue.length+' 词';
  $('more').hidden=limit>=filtered.length;
 }
 function show(){
  const row=byKey.get(queue[at]);
  $('step').textContent=row?(active?'循环 '+round+' · ':'待播放 · ')+(at+1)+' / '+queue.length+' · '+row.level:'未开始';
  $('word').textContent=row?.word||'先选词';
  $('reading').textContent=row?.kana||'';
  $('sentence').textContent=row?.sentence||'';
  $('sentence').hidden=!row||$('mode').value==='word';
  $('play').textContent=active?'暂停':queue.length?'开始循环':'开始循环';
  $('play').disabled=!row||!window.PagesVoice;
  $('clear').disabled=!queue.length;$('back').disabled=$('next').disabled=queue.length<2;
  for(const node of $('queue').children)node.setAttribute('aria-current',String(node.dataset.key===row?.key));
 }
 function updateQueue(){
  const out=document.createDocumentFragment();
  queue.forEach(key=>{
   const row=byKey.get(key),item=el('li','',out,{'data-key':key});
   const b=el('button',row.word+' · '+row.kana,item,{type:'button','data-jump':key,lang:'ja'});
   b.title='从这个词开始';
   el('button','移除',item,{type:'button','data-remove':key,'aria-label':'移除 '+row.word});
  });
  $('queue').replaceChildren(out);show();
 }
 function stop(message=''){
  active=false;++serial;clearTimeout(timer);clearTimeout(deadline);
  window.PagesVoice?.stop();$('voice').replaceChildren();show();setStatus(message);
 }
 function playPart(token,part=0){
  if(!active||token!==serial)return;
  const row=byKey.get(queue[at]);if(!row){stop('列表是空的。');return}
  const mode=$('mode').value,sentence=mode==='sentence'||mode==='both'&&part===1;
  show();setStatus(sentence?'正在读例句…':'正在读单词…');
  clearTimeout(deadline);deadline=setTimeout(()=>{if(token===serial)stop('录音没有及时响应，可以再点「开始循环」或换一个词。')},35000);
  const options={
   rate:+$('rate').value,host:$('voice'),studyLevel:row.level,studyProsody:row.id,
   ...(sentence?{vocabExample:true}:{headword:row.key,wordIdentity:[row.word,row.kana]}),
   onEnd(){
    if(token!==serial||!active)return;clearTimeout(deadline);
    if(mode==='both'&&part===0){timer=setTimeout(()=>playPart(token,1),200);return}
    setStatus('等待下一词…');
    timer=setTimeout(()=>{
     if(token!==serial||!active)return;
     at=(at+1)%queue.length;if(at===0)round++;
     playPart(token);
    },+$('gap').value);
   },
   onError(message){
    if(token===serial)stop(message||'这一条没播成功，可以重试或换一个词。');
   }
  };
  try{window.PagesVoice.play(sentence?row.sentence:row.kana,options)}
  catch{if(token===serial)stop('这一条没播成功，可以重试或换一个词。')}
 }
 function begin(){
  if(!queue.length||!window.PagesVoice)return;
  active=true;playPart(++serial);
 }
 function step(delta){
  if(queue.length<2)return;
  const was=active;stop();
  at=(at+delta+queue.length)%queue.length;show();if(was)begin();
 }
 function select(key,button,restore=true){
  const previous=queue[at];
  if(!byKey.has(key))return;
  if(!queue.includes(key)&&queue.length>=LIMIT){setStatus('最多选 '+LIMIT+' 词，请先移除一些。');return}
  if(active)stop();
  queue=queue.includes(key)?queue.filter(v=>v!==key):[...queue,key];
  at=queue.includes(previous)?queue.indexOf(previous):Math.max(0,Math.min(at,queue.length-1));
  round=1;save();updateResults();updateQueue();
  if(restore)$(button).querySelector('[data-pick="'+key+'"]')?.focus({preventScroll:true});
 }
 $('play').onclick=()=>active?stop('已暂停。'):begin();
 $('back').onclick=()=>step(-1);$('next').onclick=()=>step(1);
 $('clear').onclick=()=>{stop();queue=[];at=0;round=1;save();updateQueue();updateResults();$('search').focus()};
 $('more').onclick=()=>{limit+=20;updateResults();$('results').querySelectorAll('button')[limit-20]?.focus()};
 $('search').oninput=$('level').onchange=()=>{limit=20;$('results').scrollTop=0;updateResults()};
 $('results').onclick=e=>{const k=e.target.closest('[data-pick]')?.dataset.pick;if(k)select(k,'results')};
 $('queue').onclick=e=>{
  const b=e.target.closest('button');
  if(b?.dataset.remove){select(b.dataset.remove,'queue',false);($('queue').querySelector('[data-remove]')||$('search')).focus({preventScroll:true});return}
  if(!b?.dataset.jump)return;
  const playing=active;stop();at=queue.indexOf(b.dataset.jump);show();if(playing)begin();
 };
 for(const k of Object.keys(choices))$(k).onchange=()=>{
  const playing=active;stop();save();show();if(playing)begin();
 };
 addEventListener('storage',e=>{
  if(e.key!==PREF&&e.key!==null)return;
  stop('列表已在另一个标签页更新。');apply(snapshot());updateResults();updateQueue();
 });
 addEventListener('pagehide',()=>stop());
 apply(snapshot());updateResults();updateQueue();
})();
