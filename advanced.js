// Advanced deck: original file indices never change. Independent of N4 / N5.
(()=>{
'use strict';
const KEY='biyori.advanced.v1', STEPS=['study','meaning','reverse','spelling','recall','dictation','context'];
const int=(n,max)=>Number.isInteger(n)&&n>=1&&n<=max;
const text=s=>typeof s==='string'&&!!s.trim();
const norm=s=>String(s||'').normalize('NFKC').trim().replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));
const ready=w=>!!w&&w.status==='ready'&&[w.w,w.k,w.z].every(text);
function accepts(w,value,phase){
  const a=norm(value);
  if(!ready(w)||!a)return false;
  if(norm(w.w)===a||norm(w.k)===a)return true;
  // The curated Han-containing alternatives are same-reading orthographies.
  // Kana-only alternatives may use a different reading (明後日 → みょうごにち);
  // the audio prompt tests only the exact reading played for this card.
  return (phase!=='dictation'||/\p{Script=Han}/u.test(a))&&(w.alts||[]).some(v=>text(v)&&norm(v)===a);
}
// Additional homophones in the N5/N4 banks + common IME conversions.
// They only prompt for kana in audio-only dictation; never award credit.
const extraSounds=new Map([
  'あう 会う 合う 逢う','あき 秋','あける 開ける','あと 後','いえ 家','いち 一',
  'いつか 五日','いま 今','いる 要る','おく 置く 億','かう 買う','かえす 返す',
  'かえる 帰る 変える','かく 書く','かた 方','かてい 家庭','かみ 紙 髪','かわ 川 河',
  'かんじ 漢字','きく 聞く 聴く','きのう 昨日','きゅう 九 急','きる 切る 着る','くもり 曇り',
  'くらい 暗い','ご 五','こうえん 公園','さく 咲く','さす 差す','した 下',
  'しめる 閉める 締める','じゅう 十','しる 知る','しろ 白','すむ 住む 済む','せん 千 線',
  'せんせい 先生','せんたく 洗濯','たつ 立つ','つく 着く 付く','つくる 作る','つとめる 勤める',
  'でんき 電気','とし 年','とぶ 飛ぶ','とる 取る 撮る','なか 中','ならう 習う',
  'のぼる 登る','のる 乗る','はく 履く','はし 橋 箸','はち 八','はなす 話す',
  'はる 春 貼る','ばん 晩','ひく 引く 弾く','ひとり 一人','ふく 吹く 服','ふる 降る',
  'ぼうし 帽子','まち 町','まつ 待つ','みる 見る 観る','め 目','もの 物',
  'ゆうべ 昨夜','よる 夜 寄る','れい 零','いがい 以外','いし 石','いじょう 以上',
  'うえる 植える','うつ 打つ','うつす 写す','うつる 移る','おくる 送る','おこる 怒る',
  'おや 親','おわり 終わり','かがく 科学','かじ 火事','かよう 通う','かわく 乾く',
  'かわる 変わる','きかい 機会','きしゃ 汽車','きみ 君','きゅうこう 急行','きょうかい 教会',
  'こうがい 郊外','こうこう 高校','こうどう 講堂','こしょう 故障','さがす 探す','し 市',
  'しかる 然る','じしん 地震','しま 島','しゅうかん 習慣','じんこう 人口','すみ 隅',
  'せき 席','ち 血','ちゅうしゃ 注射','つける 漬ける 付ける 附ける','つる 釣る','でんとう 電灯',
  'とめる 止める','なおす 直す','なる 鳴る','なれる 慣れる','にる 似る','ひ 日 火',
  'ふつう 普通','ほうそう 放送','まわり 周り','むし 虫','もっとも 最も','やく 焼く',
  'よう 用','ようい 用意','ようじ 用事','わかれる 別れる','わく 沸く'
].map(s=>{const [reading,...words]=s.split(' ');return [reading,words]}));
function ambiguous(w,value,words){
  const input=norm(value),reading=norm(w.k);
  if(extraSounds.get(reading)?.includes(input))return true;
  return !!input&&words.some(other=>other.id!==w.id&&ready(other)&&norm(other.k)===reading&&
    [other.w,...(other.alts||[])].some(v=>norm(v)===input));
}
function cloze(w){
  const c=w?.cloze;
  if(!ready(w)||!text(w.ex)||!text(w.exZh)||!c||typeof c.before!=='string'||typeof c.after!=='string'||!text(c.surface)
    ||c.before+c.surface+c.after!==w.ex||!(c.before+c.after).replace(/[\s。？！、.!?]/g,''))return null;
  return [w.w,w.k,c.surface,...(w.alts||[])].filter(text).some(s=>[c.before,c.after].some(side=>norm(side).includes(norm(s))))?null:c;
}
function date(d=new Date()){
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
}
const intervals=[1,3,7,14,30,60], slots=['active','drill','review'];
const fresh=()=>({ver:1,size:10,goal:29,seen:{},notes:{},cards:{},active:null,drill:null,review:null,last:0,scope:null,auto:true,trans:false,chain:true,speed:0.9});
function createRound(ids,kind,words,audible){
  const valid=[...new Set(ids.filter(i=>ready(words[i])))];
  if(!valid.length)return null;
  const audio=valid.filter(i=>audible(words[i])),examples=valid.filter(i=>cloze(words[i]));
  const phase=kind==='errors'?'meaning':'study';
  return {kind,ids:valid,phase,queue:valid.slice(),missed:[],audio,examples};
}
function stageIDs(r,phase=r.phase){
  return phase==='dictation'?r.audio:phase==='context'?r.examples:r.ids;
}
function nextStage(r,last,shuffle){
  for(let i=STEPS.indexOf(r.phase)+1;i<STEPS.length;i++){
    const p=STEPS[i],ids=stageIDs(r,p);
    if(ids.length){
      r.phase=p;r.queue=shuffle(ids,last);
      return true;
    }
  }
  return false;
}
function schedule(p,r,now){
  const today=date(now);
  for(const id of r.ids){
    const old=p.cards[id];
    const reset=r.missed.includes(id);
    if(old&&!reset&&old.due>today)continue; // replay does not push a future deadline back
    const streak=reset||!old?0:Math.min(old.streak+1,intervals.length-1);
    const target=new Date(now);target.setDate(target.getDate()+intervals[streak]);
    p.cards[id]={streak,last:today,due:date(target)};
  }
}
function record(p,id,phase,ok,input,now){
  if(ok){
    if(p.notes[id]?.[phase])p.notes[id][phase].corrected=true;
    return;
  }
  const notes=p.notes[id]||(p.notes[id]={});
  notes[phase]={count:(notes[phase]?.count||0)+1,last:String(input||'').slice(0,180),date:date(now),corrected:false};
}
function grade(p,slot,ok,input,shuffle,now=new Date()){
  const r=p[slot],id=r.queue.shift(),phase=r.phase;
  if(phase!=='study')record(p,id,phase,ok,input,now);
  if(!ok){
    r.queue.push(id);
    if(!r.missed.includes(id))r.missed.push(id);
  }else if(phase==='study'&&!p.seen[id])p.seen[id]=date(now);
  if(r.queue.length)return false;
  if(nextStage(r,id,shuffle))return false;
  if(slot!=='drill')schedule(p,r,now);
  p[slot]=null;
  return true;
}
// Keep the original N4/N5 helper untouched. Avoid homophones, same-dictionary
// variants, common synonyms and identical sense fragments as distractors.
function options(id,ids,pool,words,shuffle){
  const out=[],used=new Set();
  const add=i=>{
    const w=words[i];
    if(!ready(w))return;
    const keys=[w.w,w.k,...(w.alts||[]),...w.z.split(/[、，,；;／/。]/).map(s=>s.replace(/[（(].*?[）)]/g,''))].filter(text).map(norm).filter(Boolean);
    if(keys.some(k=>used.has(k)))return;
    keys.forEach(k=>used.add(k));out.push(i);
  };
  add(id);
  for(const i of shuffle(ids)){if(out.length===4)break;add(i)}
  if(out.length<4){
    const start=Math.floor(Math.random()*pool.length);
    for(let j=0;j<pool.length&&out.length<4;j++)add(pool[(j+start)%pool.length]);
  }
  return shuffle(out);
}
function valid(p,words){
  const obj=o=>o&&typeof o==='object'&&!Array.isArray(o);
  const isID=i=>Number.isInteger(i)&&i>=0&&i<words.length;
  const idMap=(o,fn)=>obj(o)&&Object.keys(o).every(k=>String(+k)===k&&isID(+k)&&ready(words[+k])&&fn(o[k]));
  const day=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
  if(!obj(p)||p.ver!==1||!int(p.size,100)||!int(p.goal,words.length)||!isID(p.last)
    ||(p.scope!=null&&p.scope!==Math.floor(p.last/p.size))
    ||![.7,.8,.9,1,1.1].includes(p.speed)||!['auto','trans','chain'].every(k=>typeof p[k]==='boolean')
    ||!idMap(p.seen,day)||!idMap(p.cards,x=>obj(x)&&day(x.due)&&day(x.last)&&Number.isInteger(x.streak)&&int(x.streak+1,intervals.length))
    ||!idMap(p.notes,n=>obj(n)&&Object.keys(n).every(k=>STEPS.includes(k)&&obj(n[k])&&int(n[k].count,Number.MAX_SAFE_INTEGER)&&
       typeof n[k].last==='string'&&n[k].last.length<=180&&typeof n[k].corrected==='boolean'&&day(n[k].date))))return false;
  return slots.every(slot=>{
    const r=p[slot];
    if(r===null)return true;
    const kinds={active:['group','daily'],drill:['single','errors'],review:['review']};
    if(!obj(r)||!kinds[slot].includes(r.kind)||!STEPS.includes(r.phase)||!['ids','queue','audio','examples','missed'].every(k=>
      Array.isArray(r[k])&&r[k].length<=words.length&&new Set(r[k]).size===r[k].length&&r[k].every(isID)))return false;
    const all=new Set(r.ids),targets=new Set(stageIDs(r));
    return r.queue.length>0&&r.ids.every(i=>ready(words[i]))&&r.queue.every(i=>targets.has(i))&&
      r.examples.every(i=>all.has(i)&&cloze(words[i]))&&r.audio.every(i=>all.has(i))&&r.missed.every(i=>all.has(i));
  });
}
// Derive sections by exact existing word/reading identity; IDs do not change.
function buildLevelPartition(words,tags){
  if(tags&&typeof tags.tags==='string'){
    const key=JSON.stringify(words.map(w=>[w.w,w.k]));
    let signature=2166136261;
    for(let i=0;i<key.length;i++)signature=Math.imul(signature^key.charCodeAt(i),16777619);
    if((signature>>>0)!==tags.signature||tags.tags.length!==words.length||!/^[012345]+$/.test(tags.tags))return null;
    tags=words.map((w,i)=>[w.w,w.k,tags.tags[i]==='0'?null:'N'+tags.tags[i]]);
  }
  if(!Array.isArray(tags)||tags.length!==words.length)return null;
  const out={n3:[],n2:[],other:[]};
  for(let i=0;i<words.length;i++){
    const r=tags[i],w=words[i];
    if(!Array.isArray(r)||r[0]!==w.w||r[1]!==w.k||![null,'N1','N2','N3','N4','N5'].includes(r[2]))return null;
    out[r[2]==='N3'?'n3':r[2]==='N2'?'n2':'other'].push(i);
  }
  return out;
}
const laneFields=['last','scope','size','goal',...slots];
function laneView(base,lane,ids){
  if(lane==='all')return base;
  const old=base.lanes?.[lane],at=new Map(ids.map((id,i)=>[id,i]));
  const defaults={last:at.has(base.last)?base.last:ids[0],scope:null,size:base.size,goal:Math.min(base.goal,ids.length),active:null,drill:null,review:null};
  if(!old||!at.has(old.last)||!int(old.size,100)||!int(old.goal,ids.length)||
    old.scope!=null&&Math.floor(at.get(old.last)/old.size)!==old.scope||
    !slots.every(s=>old[s]===null||Array.isArray(old[s]?.ids)&&old[s].ids.every(i=>at.has(i))))return {...base,...defaults};
  return {...base,...Object.fromEntries(laneFields.map(k=>[k,old[k]]))};
}
function lanePack(original,next,lane){
  if(lane==='all')return next;
  const out={...next,lanes:{...original.lanes,[lane]:Object.fromEntries(laneFields.map(k=>[k,next[k]]))}};
  for(const k of laneFields)out[k]=original[k];
  return out;
}
function validDeck(base,words,partition){
  if(!valid(base,words))return false;
  if(base.lanes===undefined)return true;
  if(!base.lanes||typeof base.lanes!=='object'||Array.isArray(base.lanes))return false;
  return Object.entries(base.lanes).every(([k,v])=>{
    if(!['n3','n2','other'].includes(k)||!v||!laneFields.every(f=>Object.hasOwn(v,f)))return false;
    if(!valid({...base,...Object.fromEntries(laneFields.map(f=>[f,v[f]])),scope:null},words)||
      !(v.scope===null||Number.isInteger(v.scope)&&v.scope>=0&&v.scope<=words.length))return false;
    const ids=partition?.[k],i=ids?.indexOf(v.last);
    return !ids||i>=0&&(v.scope===null||v.scope===Math.floor(i/v.size))&&v.goal<=ids.length&&
      slots.every(s=>v[s]===null||v[s].ids.every(id=>ids.includes(id)));
  });
}
function cas(storage,raw,next){
  if(storage.getItem(KEY)!==raw)return false;
  storage.setItem(KEY,next);
  return storage.getItem(KEY)===next;
}
if(typeof module!=='undefined'&&module.exports){
  module.exports={KEY,STEPS,date,ready,norm,accepts,cloze,createRound,stageIDs,nextStage,grade,record,schedule,valid,fresh,cas,options,ambiguous,buildLevelPartition,laneView,lanePack,validDeck};
  return;
}

const $=id=>document.getElementById(id);
const words=window.ADVANCED_WORDS,media=window.AdvancedMedia;
const stage=$('stage');
if(!Array.isArray(words)||!words.length||!words.every((w,i)=>w.id===i&&text(w.w))||typeof Ten==='undefined'||typeof Spelling==='undefined'){
  stage.innerHTML='<div class="sheet panel">词库没有完整载入，请刷新重试。未更改学习进度。</div>';
  return;
}
const every=words.map(w=>w.id);
const partition=buildLevelPartition(words,window.BIYORI_ADVANCED_LEVELS);
const requested=new URLSearchParams(location.search).get('level');
const lane=partition&&['n3','n2','other'].includes(requested)&&partition[requested].length?requested:'all';
const labels={all:'全部进阶词汇',n3:'N3 词汇',n2:'N2 词汇',other:'补充词汇'};
const all=lane==='all'?every:partition[lane],pool=all.filter(i=>ready(words[i])),position=new Map(all.map((i,n)=>[i,n]));
const scopeInfo=$('levelInfo');
$('levelTitle').textContent=labels[lane];
if($('levelGrammar')&&(lane==='n3'||lane==='n2')){$('levelGrammar').href='grammar-n32.html#'+lane;$('levelGrammar').textContent=lane.toUpperCase()+' 语法';}
$('levelWordlist').textContent=labels[lane]+' · 词表';
document.title=labels[lane]+'｜动词日和';
if(partition){
  for(const a of $('levelNav').querySelectorAll('[data-lane]')){
    const k=a.dataset.lane;
    const max=k==='all'?every.length:partition[k].length;
    a.textContent=labels[k]+' '+max;
    if(k===lane)a.setAttribute('aria-current','page');
    if(!max)a.hidden=true;
  }
}else{
  $('levelNav').hidden=true;
  scopeInfo.textContent='分级资料暂未匹配当前词库，已保留全部词条和学习记录。';
}
if(lane==='other')scopeInfo.textContent='补充词汇包含不属于 N3、N2 或暂未找到可靠级别标签的词；不强行分级。';
const indexed=words.map(w=>norm([w.w,w.k,w.z,...(w.alts||[])].join(' ')).toLowerCase());
const audible=w=>!!media?.available(w),escape=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const btn=(id,label,cl='',disabled=false)=>'<button type="button" id="'+id+'" class="'+cl+'"'+(disabled?' disabled':'')+'>'+escape(label)+'</button>';
const opt=(value,label)=>'<option value="'+value+'">'+escape(label)+'</option>';
const on=(id,run)=>{if($(id))$(id).onclick=run};
const say=s=>{$('tips').textContent=s};
const kinds={group:'分组学习',daily:'今日学习',review:'间隔复习',single:'单词练习',errors:'错题重练'};
let raw=null,damaged=false,canonical=fresh(),p=laneView(canonical,lane,all),blocked='',slot='',view='browse',mode='card',id=0,filter='all',page=0,play=false;
let roundToken=0,pageToken=0,soundToken=0,locked=false,playing=false,imported=null,groupSize=0,lastReady=null;
function stopSound(){
  soundToken++;playing=false;media?.stop();
}
function reset(){
  roundToken++;stopSound();locked=false;
  if($('answer'))Spelling.cancel($('answer'));
  say('');
}
function frozen(msg){
  blocked=msg;reset();locked=true;
  $('notice').hidden=false;$('notice').innerHTML=escape(msg)+' '+btn('reload','刷新进度');
  on('reload',()=>location.reload());
  if($('prefs').open)$('importStatus').textContent=msg;
  $('notice').scrollIntoView?.({block:'nearest'});
}
function commit(next){
  if(blocked){say(blocked);return false}
  const encoded=JSON.stringify(next);
  try{
    if(!cas(localStorage,raw,encoded)){
      frozen('进度已在其他页面更新。为避免覆盖，请刷新后继续。');return false;
    }
    raw=encoded;canonical=next;p=laneView(canonical,lane,all);return true;
  }catch{
    frozen('未能保存，操作没有生效。请检查浏览器存储或先导出进度。');return false;
  }
}
function write(change){
  const next=JSON.parse(JSON.stringify(p));change(next);return commit(lanePack(canonical,next,lane));
}
try{
  raw=localStorage.getItem(KEY);
  if(raw!==null){
    const saved=JSON.parse(raw);
    if(!validDeck(saved,words,partition))throw Error('schema');
    canonical=saved;p=laneView(canonical,lane,all);
  }
}catch{
  damaged=raw!==null;
  frozen(damaged?'原进度格式异常。请在设置中导出原始记录，再恢复有效的进阶备份。':'无法读取原进度，已暂停写入，请检查浏览器存储。');
}
function checkStored(){
  try{if(localStorage.getItem(KEY)!==raw)frozen('进度已在其他页面更新。请刷新后继续。')}
  catch{frozen('存储不可用，已暂停写入。')}
}
window.addEventListener('storage',e=>{if(e.key===KEY||e.key===null)checkStored()});
window.addEventListener('pageshow',()=>{checkStored();stats();audioLabels()});
window.addEventListener('pagehide',()=>{
  stopSound();pageToken++;play=false;
  if($('answer'))Spelling.cancel($('answer'));
});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){stopSound();if($('answer'))Spelling.cancel($('answer'))}
  else{checkStored();stats();audioLabels()}
});
function countToday(){const day=date();return all.filter(i=>p.seen[i]===day).length}
function due(){const today=date();return pool.filter(i=>p.cards[i]?.due<=today).sort((a,b)=>p.cards[a].due.localeCompare(p.cards[b].due))}
function trouble(i){return Object.values(p.notes[i]||{}).some(n=>!n.corrected)}
function summary(r){return Ten.names[r.phase]+' · 剩 '+r.queue.length+' 词'}
function stats(){
  const done=all.filter(i=>p.cards[i]).length,n=due().length,bad=pool.filter(trouble).length;
  $('total').textContent=labels[lane]+'  /  '+all.length.toLocaleString('en-US')+' 词';
  $('today').textContent=' '+countToday()+' / '+p.goal;
  $('bar').style.width=(100*done/all.length)+'%';
  $('stats').innerHTML=['已通过 '+done,'未通过 '+(pool.length-done),'到期 '+n,...(all.length!==pool.length?['待核定 '+(all.length-pool.length)]:[])].map(t=>'<span>'+t+'</span>').join('');
  $('groupHint').textContent=p.active?summary(p.active):'每组 '+p.size+' 词 · 可调整';
  $('groupAction').textContent=p.active?'继续'+kinds[p.active.kind]:'选组练习';
  $('noteCount').textContent=p.drill?'继续'+kinds[p.drill.kind]:bad+' 词待订正';
  $('newHint').textContent=p.active?'已保留上次进度':'还需 '+Math.max(0,p.goal-countToday())+' 个新词';
  $('dueCount').textContent=p.review?summary(p.review):n?'今天到期 '+n+' 词':'暂无到期词';
  $('reviewDay').classList.toggle('due',!!n);
}
function audioLabels(){
  const w=words[id],enabled=audible(w);
  $('enableSpeech').textContent=play?'关闭自动朗读':enabled?'点一下，朗读当前词并开启自动朗读':'当前无日语声音 · 检查朗读设置';
  if($('readWord'))$('readWord').disabled=!enabled;
  if($('readSentence'))$('readSentence').disabled=!audible();
  $('voiceInfo').textContent='单词：'+(media?.label(w)||'暂无语音')+'。例句：'+(media?.label()||'暂无语音')+'。也可在系统朗读设置中添加日语语音。';
  if($('speakStatus'))$('speakStatus').textContent=media?.label(w)||'暂无语音';
  if($('skipAudio'))$('skipAudio').hidden=enabled&&lastReady!==false;
}
function sound(which='card'){
  const w=words[id],token=++soundToken;
  media?.stop();
  const fail=(message,reason)=>{
    if(token!==soundToken)return;
    const declinedAuto=reason==='local-voice-declined'&&play;
    if(declinedAuto)play=false;
    playing=false;lastReady=false;say(declinedAuto?'已关闭自动朗读。仍可点「听单词」或「听例句」。':message||'无法播放，请再试一次。');audioLabels();
  };
  if(!audible(which==='sentence'?undefined:w))return fail('暂时没有可用的日语声音，请检查设备语音。');
  const method=which==='sentence'?'speakSentence':which==='card'&&p.chain&&w.ex?'speakCard':'speakWord';
  playing=true;lastReady=null;audioLabels();say('正在朗读…');
  const started=media[method](w,{rate:method==='speakWord'?1:p.speed,onEnd:()=>{if(token===soundToken){playing=false;lastReady=true;say(stage.dataset.phase==='dictation'?'播放完毕，可以作答。':'');audioLabels()}},onError:fail});
  if(!started&&playing)fail();
}
if(window.speechSynthesis?.addEventListener)window.speechSynthesis.addEventListener('voiceschanged',audioLabels);
function buildGroups(size,select,browse=false){
  const choices=[opt('',browse?'全部词条':'自动选未通过词')];
  for(let n=0;n<all.length;n+=size){
    const ids=all.slice(n,n+size).filter(i=>ready(words[i]));
    const count=ids.filter(i=>p.cards[i]).length;
    choices.push(opt(n/size,'第 '+(1+n/size)+' 组 · '+(n+1)+'–'+Math.min(n+size,all.length)+(ids.length&&count===ids.length?' ✓':'')));
  }
  select.innerHTML=choices.join('');
}
function range(size,group){
  return !group?all:all.slice(+group*size,(+group+1)*size);
}
const filterNames={all:'全部',new:'未学',known:'已通过',due:'待复习',errors:'错题',pending:'待核定'};
function list(auto=false){
  const query=norm($('search').value).toLowerCase(),today=date(),limit=40;
  const items=all.filter(i=>(!query||indexed[i].includes(query))&&(
    filter==='new'?ready(words[i])&&!p.seen[i]&&!p.cards[i]:
    filter==='known'?!!p.cards[i]:filter==='due'?p.cards[i]?.due<=today:
    filter==='errors'?!!p.notes[i]:filter==='pending'?!ready(words[i]):true
  ));
  if(auto&&items.includes(id))page=Math.floor(items.indexOf(id)/limit);
  page=Math.max(0,Math.min(page,Math.ceil(items.length/limit)-1));
  $('rows').innerHTML=items.slice(page*limit,page*limit+limit).map(i=>{
    const w=words[i],status=!ready(w)?'待核定':trouble(i)?'待订正':p.cards[i]?.due<=today?'待复习':p.cards[i]?'已通过':p.seen[i]?'已认读':'未学';
    return '<button data-id="'+i+'" aria-current="'+(i===id)+'" class="'+(!ready(w)?'pending':trouble(i)?'again':p.cards[i]?'done':'')+'"><small>'+String(i+1).padStart(4,'0')+'</small><span lang="ja">'+escape(w.w)+'</span><small>'+status+'</small></button>';
  }).join('')||'<p>没有匹配的词条。</p>';
  $('count').textContent=items.length+' 词';
  $('earlier').disabled=page===0;$('later').disabled=(page+1)*limit>=items.length;
  $('pageInfo').textContent=items.length?(page+1)+' / '+Math.ceil(items.length/limit):'0 / 0';
  if(auto&&$('rows').querySelector('[aria-current=true]')){
    const selected=$('rows').querySelector('[aria-current=true]');
    $('rows').scrollTop+=selected.getBoundingClientRect().top-$('rows').getBoundingClientRect().top-$('rows').clientHeight/3;
  }else $('rows').scrollTop=0;
}
function openBrowse(i){
  const scope=$('group').value;
  const index=scope&&range(p.size,scope).includes(i)?Number(scope):null;
  if(!position.has(i)||!write(q=>{q.last=i;q.scope=index}))return;
  slot='';view='browse';id=i;
  if(scope&&index===null)$('group').value='';
  if(!ready(words[i]))mode='card';
  draw();
}
function shift(d){
  const rows=range(p.size,$('group').value).filter(i=>mode==='card'||ready(words[i]));
  if(rows.length)openBrowse(rows[(rows.indexOf(id)+rows.length+d)%rows.length]);
}
function shell(name,testing){
  reset();view=name;lastReady=null;
  const browsing=view==='browse';
  $('workspace').classList.toggle('testing',testing);
  $('aside').hidden=testing;
  $('toolbar').hidden=!browsing;
  $('enableSpeech').hidden=!(browsing&&mode==='card'&&ready(words[id])||view==='round'&&p[slot]?.phase==='study');
  $('footNav').hidden=!browsing;
  if(groupSize!==p.size){
    groupSize=p.size;buildGroups(p.size,$('group'),true);
    if(p.scope!=null)$('group').value=String(p.scope);
  }
  stats();audioLabels();
}
function revealStage(){
  if(!stage.getBoundingClientRect)return;
  const rect=stage.getBoundingClientRect();
  if(rect.top<50||rect.top>innerHeight*.55)stage.scrollIntoView({block:'start'});
}
function panel(title,body,ident='panel'){
  slot='';shell(ident,true);
  delete stage.dataset.phase;
  stage.innerHTML='<div class="sheet" id="'+ident+'"><div class="head"><h2>'+escape(title)+'</h2>'+btn('pause','返回词卡')+'</div><div class="panel">'+body+'</div></div>';
  on('pause',home);stage.focus({preventScroll:true});revealStage();
}
function home(){slot='';view='browse';mode='card';id=p.last;draw();revealStage()}
function actions(...buttons){return '<div class="actions">'+buttons.join('')+'</div>'}
function exampleRuby(w, from, to){
  return window.BiyoriRuby?.word(w.id,w.ex,from,to) ??
    window.BiyoriN2Ruby?.word(w.id,w.ex,from,to) ?? null;
}
function card(w){
  const long=w.w.length>=8?'xlong':w.w.length>=5?'long':'';
  const c=cloze(w),target=c&&c.surface===w.w&&w.k!==w.w&&/\p{Script=Han}/u.test(w.w)?
    '<ruby>'+escape(w.w)+'<rt>'+escape(w.k)+'</rt></ruby>':escape(c?.surface);
  const example=exampleRuby(w,c?.before.length,c?c.before.length+c.surface.length:undefined)??(c?escape(c.before)+'<b>'+target+'</b>'+escape(c.after):escape(w.ex));
  const alts=(w.alts||[]).filter(x=>x!==w.w&&x!==w.k);
  return '<div class="entry"><div class="term"><div class="kana" lang="ja">'+escape(w.k)+'</div><h2 class="'+long+'" lang="ja">'+escape(w.w)+'</h2>'+
    (ready(w)?'<p>'+escape(w.z)+'</p><small>'+escape(w.pos)+(alts.length?' · 亦作 '+alts.map(escape).join('、'):'')+'</small>'+
      btn('readWord','听单词','speak')+'<small id="speakStatus"></small>':'<p class="pending">读音或释义待核定</p><small>保留原词，暂不判分。</small>'+(w.note?'<small>'+escape(w.note)+'</small>':''))+
    '</div>'+(media?.art(w)||'')+'</div>'+
    (media?.sceneDetails?.(w)||'')+
    (ready(w)&&text(w.ex)&&text(w.exZh)?'<div class="example"><div class="row"><small>例句</small><div>'+btn('toggleZh',p.trans?'隐藏中文':'显示中文','mini')+btn('readSentence','听例句 '+p.speed+'×','mini')+'</div></div><div class="jp" lang="ja">'+example+'</div><p id="translation"'+(p.trans?'':' hidden')+'>'+escape(w.exZh)+'</p></div>':
      ready(w)?'<div class="example"><small>暂无核定双语例句，不出例句题。</small></div>':'')+
    (ready(w)&&(w.collocation||w.note)?'<details class="example"><summary>搭配与辨析</summary>'+
      (w.collocation?'<div class="jp" lang="ja">'+escape(w.collocation)+'</div>':'')+
      (w.note?'<p>'+escape(w.note)+'</p>':'')+'</details>':'');
}
function bindAudio(){
  on('readWord',()=>sound('word'));on('readSentence',()=>sound('sentence'));
  on('toggleZh',()=>{
    if(!write(q=>{q.trans=!q.trans}))return;
    $('translation').hidden=!p.trans;$('toggleZh').textContent=p.trans?'隐藏中文':'显示中文';
  });
  audioLabels();
}
function study(head,w,r){
  stage.innerHTML='<div class="sheet">'+head+card(w)+(ready(w)?actions(btn('again',r?'再看一次':'放进错题本','againBtn'),btn('known',r?'认识，下一词':'已认读，下一词','main')):'')+'</div>';
  bindAudio();
  on('known',()=>{if(r)submit(true,'');else{
    if(write(q=>{if(!q.seen[id])q.seen[id]=date()}))shift(1);
  }});
  on('again',()=>{if(r)submit(false,'');else if(write(q=>record(q,id,'recall',false,'手动收藏',new Date()))){
    stats();list(true);say('已加入错题本，可随时重练。');$('again').disabled=true;
  }});
  if(play&&ready(w))sound();
}
function draw(){
  const r=slot?p[slot]:null;
  if(slot&&!r){home();return}
  if(r)id=r.queue[0];
  const w=words[id];
  if(!r&&!ready(w))mode='card';
  const phase=r?r.phase:mode==='spell'?'recall':'study';
  shell(r?'round':'browse',!!r||phase!=='study');
  let head;
  if(r){
    $('rows').replaceChildren();
    head=Ten.track(phase)+'<div class="head"><span>'+kinds[r.kind]+' · '+Ten.names[phase]+' · 剩 '+r.queue.length+' / '+stageIDs(r).length+'</span>'+btn('pause','暂停')+'</div>';
  }else{
    head='<div class="head"><span>第 '+(Math.floor(position.get(id)/p.size)+1)+' 组 · '+(position.get(id)+1)+' / '+all.length+'</span><span>'+(ready(w)?p.cards[id]?'下次复习 '+p.cards[id].due:p.seen[id]?'已认读':'未学':'待核定')+'</span></div>';
    for(const button of $('modes').querySelectorAll('button')){
      const yes=button.dataset.mode===mode;
      button.classList.toggle('active',yes);button.setAttribute('aria-pressed',String(yes));
      button.disabled=!ready(w)&&button.dataset.mode==='spell';
    }
    $('single').textContent=p.drill?'继续'+kinds[p.drill.kind]:'单词练习';
    $('single').disabled=!p.drill&&!ready(w);
    if(phase==='study')list(true);
    else $('rows').replaceChildren();
  }
  stage.dataset.phase=phase;
  if(phase==='study')study(head,w,r);
  else quiz(head,w,phase,r);
  on('pause',home);
}
function quiz(head,w,phase,r){
  const choice=Ten.choice(phase),meaning=phase==='meaning',dict=phase==='dictation',ctx=phase==='context';
  let prompt='<div class="prompt"><small>'+Ten.names[phase]+'</small>';
  if(dict)prompt+='<h2>听读音，写出单词</h2><p>同音词请优先写假名。</p>'+btn('readWord','播放读音','speak')+btn('skipAudio','声音不可用，略过本词听写','mini');
  else if(ctx){
    const c=cloze(w);
    prompt+='<h2 lang="ja">'+escape(c.before)+'<mark class="blank">？</mark>'+escape(c.after)+'</h2><p>'+escape(w.exZh)+'</p><small>选择空缺处对应的词条，词形随句子变化。</small>';
  }else prompt+='<h2 lang="'+(meaning?'ja':'zh')+'">'+escape(meaning?w.w:w.z)+'</h2>'+(phase==='spelling'?Ten.hint(w.k):'');
  prompt+='</div>';
  let task;
  if(choice){
    const choices=options(w.id,r.ids,pool,words,Ten.shuffle);
    task='<div class="choices">'+choices.map(i=>'<button type="button" data-choice="'+i+'" lang="'+(meaning?'zh':'ja')+'">'+escape(meaning?words[i].z:words[i].w)+'</button>').join('')+'</div>';
  }else task='<form id="spell" autocomplete="off"><label for="answer">写出单词或假名</label><input lang="ja" id="answer" maxlength="100" placeholder="输入日语" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done"><button id="check" class="main" type="submit">检查</button></form>';
  stage.innerHTML='<div class="sheet">'+head+prompt+task+actions(btn('skip','想不起来'))+'<div id="feedback" role="status" aria-live="polite"></div></div>';
  for(const b of stage.querySelectorAll('[data-choice]'))b.onclick=()=>{if(b.isConnected)submit(+b.dataset.choice===id,b.textContent,b)};
  if(!choice){
    const field=$('answer');
    $('spell').onsubmit=e=>{
      e.preventDefault();
      Spelling.submit(field,()=>{
      if(!field.isConnected||field!==$('answer')||Spelling.busy(field)||locked)return;
      if(!field.value.trim()){say('先输入答案，或点「想不起来」。');field.focus();return}
      const ok=accepts(w,field.value,phase);
      if(!ok&&dict&&ambiguous(w,field.value,words)){
        say('你写的是同音词，不记错。请改用假名再试一次。');field.focus();return;
      }
      submit(ok,field.value);
      },()=>say('请先确认日语输入法候选字。'));
    };
    field.onkeydown=e=>{if(e.key==='Enter'&&(Spelling.busy(field)||e.isComposing||e.keyCode===229))e.preventDefault()};
  }
  on('skip',()=>{if(!($('answer')&&Spelling.busy($('answer'))))submit(false,'')});
  if(dict){bindAudio();on('skipAudio',skipAudio)}
}
Spelling.watch(stage,'#answer',field=>{
  if((stage.dataset.phase!=='dictation'||lastReady===true)&&!locked&&!blocked&&!document.hidden&&!$('prefs').open&&field===$('answer')&&accepts(words[id],field.value,stage.dataset.phase))submit(true,field.value);
});
function skipAudio(){
  if(locked||!slot||p[slot]?.phase!=='dictation'||$('skipAudio').hidden)return;
  const r=p[slot];
  if(!write(q=>{
    const a=q[slot];a.audio=a.audio.filter(i=>i!==id);a.queue.shift();
    if(!a.queue.length&&!nextStage(a,id,Ten.shuffle)){
      if(slot!=='drill')schedule(q,a,new Date());
      q[slot]=null;
    }
  }))return;
  if(p[slot])draw();else finish({...r,audio:r.audio.filter(i=>i!==id)});
  say('该词未参加听写，不记为听写通过。');
}
function submit(ok,input,selected){
  if(blocked||locked||!['round','browse'].includes(view)||$('prefs').open)return;
  const r=slot?p[slot]:null,phase=stage.dataset.phase,w=words[id];
  if(r&&(r.queue[0]!==id||phase!==r.phase))return;
  if(phase==='dictation'&&lastReady!==true){say(playing?'等读音播完再提交。':lastReady===false?'读音未播放成功，请重试或略过本词听写，本次不记分。':'请先播放这道题的读音，再提交答案。');return}
  if($('answer')&&Spelling.busy($('answer')))return;
  locked=true;stopSound();if($('answer'))Spelling.cancel($('answer'));
  if(!write(q=>{
    if(r)grade(q,slot,ok,input,Ten.shuffle);
    else record(q,id,phase,ok,input,new Date());
  }))return;
  stats();
  if(phase==='study'){
    draw();revealStage();
    if(!ok)say('已排到本轮末尾。');
    return;
  }
  say('');
  if($('answer')){$('answer').classList.add(ok?'ok':'wrong');$('answer').readOnly=true;$('check').disabled=true}
  $('skip').hidden=true;if($('skipAudio'))$('skipAudio').remove();
  for(const b of stage.querySelectorAll('[data-choice]')){
    b.disabled=true;
    if(+b.dataset.choice===id)b.classList.add('correct');
    else if(b===selected)b.classList.add('incorrect');
  }
  const done=r&&!p[slot],nextPhase=r?p[slot]?.phase:null;
  const label=done?'查看本组结果':!r&&!ok?'再试一次':nextPhase&&nextPhase!==phase?'开始'+Ten.names[nextPhase]:'下一题';
  const message=ok?'答对了':r?'已记入错题本，排到本轮末尾':'已记入错题本，请再试一次';
  const result=$('feedback');
  result.innerHTML=Ten.feedback(ok,message)+
    '<p class="'+(ok?'passText':'keep')+'"><strong lang="ja">'+escape(w.w)+'</strong>（'+escape(w.k)+'） · '+escape(w.z)+'</p>'+
    (!ok&&input?'<small>你的答案：'+escape(input)+'</small>':'')+
    (phase==='context'?'<p lang="ja">'+(exampleRuby(w)??escape(w.ex))+'</p><p>'+escape(w.exZh)+'</p>'+btn('readSentence','听完整例句','mini'):'')+
    (! $('readWord')?btn('readWord','听单词','mini'):'')+actions(btn('after',label,'main'));
  bindAudio();result.scrollIntoView?.({block:'nearest'});
  const turn=roundToken,generation=pageToken;
  on('after',()=>{
    if(turn!==roundToken||blocked)return;
    if(done)return finish(r);
    if(r)draw();else if(ok)shift(1);else draw();
    revealStage();
    if($('answer'))$('answer').focus({preventScroll:true});
  });
  if(ok&&p.auto&&!done)Spelling.proceed($('after'),()=>generation===pageToken&&turn===roundToken&&!blocked&&!playing&&!$('prefs').open&&p.auto);
}
function finish(r){
  const complete=r.kind!=='single'&&r.kind!=='errors';
  const next=complete?[...new Set(r.ids.map(i=>p.cards[i]?.due))].sort()[0]:null;
  panel('本组完成','<p>'+kinds[r.kind]+' · '+r.ids.length+' 词全部完成，'+r.missed.length+' 词曾重练。</p>'+
    '<p>听写 '+r.audio.length+' / '+r.ids.length+' 词 · 例句选词 '+r.examples.length+' / '+r.ids.length+' 词。没有可用读音或核定例句的对应题目不计入通过数。</p>'+
    (complete?'<p>已加入间隔复习，最近一次在 '+escape(next)+'。</p>':'<p>本次为独立练习，没有改动分组或复习日期。</p>')+
    actions(btn('reviewNotes','查看错题本'),btn('continueGroup','选择下一组','main')),'finished');
  on('reviewNotes',()=>notebook());on('continueGroup',groupSetup);
}
function resume(which){
  if(!p[which])return;
  slot=which;draw();stage.focus({preventScroll:true});revealStage();
}
function start(which,ids,kind,size){
  if(p[which])return resume(which);
  const r=createRound(ids,kind,words,audible);
  if(!r){say('没有可练习的词条。');return}
  if(write(q=>{q[which]=r;if(size&&size!==q.size){q.size=size;q.scope=null}})){
    resume(which);
    if(!r.audio.length)say('本组暂时没有可用的日语读音，将跳过听写。');
  }
}
function groupSetup(){
  if(p.active)return resume('active');
  panel('分组练习','<label for="groupSize">每组词数（1–100）<input id="groupSize" value="'+p.size+'" type="number" min="1" max="100" step="1" inputmode="numeric"></label>'+
    '<label for="groupPick">练习范围<select id="groupPick"></select></label><label for="groupJump">直达组号<input id="groupJump" type="number" placeholder="自动" min="1" step="1" inputmode="numeric"></label><p id="groupPreview" role="status"></p>'+
    '<p>先认读和双向选词，再拼写、默写、听写和例句选词。答错后会在本轮末尾再遇到，全部通过才加入复习。</p>'+
    '<p>无可用读音或核定例句时，略过对应题型，不算该项通过。</p>'+actions(btn('groupStart','开始本组','main')),'groupSetup');
  const size=$('groupSize'),pick=$('groupPick'),jump=$('groupJump');
  function selected(){
    return !pick.value?pool.filter(i=>!p.cards[i]).slice(0,+size.value):range(+size.value,pick.value).filter(i=>ready(words[i]));
  }
  function preview(){
    const validSize=int(+size.value,100);
    pick.disabled=jump.disabled=!validSize;
    if(validSize)jump.max=String(Math.ceil(all.length/+size.value));
    if(validSize&&jump.value&&!int(+jump.value,+jump.max)){
      $('groupPreview').textContent='组号应在 1 到 '+jump.max+' 之间。';
      $('groupStart').disabled=true;return;
    }
    const ids=validSize?selected():[],omitted=validSize&&pick.value?range(+size.value,pick.value).length-ids.length:0;
    $('groupStart').disabled=!ids.length;
    $('groupPreview').textContent=!validSize?'请填写 1 到 100 的整数。':ids.length?
      '本组 '+ids.length+' 词 · 听写 '+ids.filter(i=>audible(words[i])).length+' · 例句 '+ids.filter(i=>cloze(words[i])).length+
      (omitted?' · 略过 '+omitted+' 个待核定词':''):'本范围没有可练习的词，请换一组。';
  }
  function repick(){
    if(int(+size.value,100))buildGroups(+size.value,pick);
    jump.value='';
    preview();
  }
  size.oninput=repick;size.onchange=()=>{if(!pick.options.length)repick();else preview()};
  pick.onchange=()=>{jump.value=pick.value?String(+pick.value+1):'';preview()};
  jump.oninput=()=>{
    if(!jump.value||int(+jump.value,+jump.max))pick.value=jump.value?String(+jump.value-1):'';
    preview();
  };
  repick();
  if($('group').value){pick.value=$('group').value;pick.onchange()}
  on('groupStart',()=>{if(int(+size.value,100)&&!$('groupStart').disabled)start('active',selected(),'group',+size.value)});
}
function daily(){
  if(p.active)return resume('active');
  const need=p.goal-countToday(),ids=pool.filter(i=>!p.seen[i]&&!p.cards[i]).slice(0,Math.min(100,Math.max(0,need),p.size));
  if(ids.length)start('active',ids,'daily');
  else{
    panel('今日学习', '<p>'+(need<=0?'今天的新词目标已达成。':'没有未学的新词了。')+' 已认读 '+countToday()+' 词，整组通过才加入复习。</p>'+actions(btn('learnMore','继续分组'),btn('toReview','查看复习任务','main')));
    on('learnMore',groupSetup);on('toReview',review);
  }
}
function review(){
  if(p.review)return resume('review');
  const items=due(),dates={};
  for(const i of all){const card=p.cards[i];if(card)dates[card.due]=(dates[card.due]||0)+1;}
  panel('复习日程','<p>到期 '+items.length+' 词。每次通过后间隔 1、3、7、14、30、60 天，答错后从 1 天重新开始。</p>'+
    (items.length?actions(btn('reviewStart','复习最早到期的 '+Math.min(items.length,p.size)+' 词','main')):'')+
    (Object.keys(dates).length?Object.keys(dates).sort().map(t=>'<div class="noteRow"><strong>'+escape(t)+'</strong><span>'+dates[t]+' 词</span></div>').join(''):'<p>完成第一组后，复习日期会显示在这里。</p>'),'schedule');
  on('reviewStart',()=>start('review',items.slice(0,p.size),'review'));
}
function notebook(n=0){
  const ids=pool.filter(i=>p.notes[i]).sort((a,b)=>Number(trouble(b))-Number(trouble(a))||b-a);
  const batch=ids.slice(n*25,n*25+25);
  panel('错题本','<p>'+ids.length+' 词有记录 · '+ids.filter(trouble).length+' 词待订正。重练从词义选择开始，逐项订正，不会更改其他组的进度。</p>'+
    actions(btn('retryErrors',p.drill?'继续'+kinds[p.drill.kind]:'重练前 '+Math.min(ids.length,p.size)+' 个错词','main',!p.drill&&!ids.length))+
    batch.map(i=>{
      const details=Object.entries(p.notes[i]).map(([phase,entry])=>Ten.names[phase]+' × '+entry.count+' · '+(entry.corrected?'已订正':'待订正')+(entry.last?' · '+escape(entry.last):'')).join('<br>');
      return '<button class="noteRow" data-note="'+i+'"><strong lang="ja">'+escape(words[i].w)+'</strong><span>'+escape(words[i].k)+' · '+escape(words[i].z)+'</span><small>'+details+'</small></button>';
    }).join('')+(ids.length>25?actions(btn('prevNotes','上一页','',n===0),btn('nextNotes','下一页','',(n+1)*25>=ids.length)):''),
    'notebook');
  on('prevNotes',()=>notebook(n-1));on('nextNotes',()=>notebook(n+1));
  on('retryErrors',()=>start('drill',ids.slice(0,p.size),'errors'));
  for(const b of stage.querySelectorAll('[data-note]'))b.onclick=()=>{mode='card';openBrowse(+b.dataset.note);revealStage()};
}
function prefs(){
  stopSound();if($('answer'))Spelling.cancel($('answer'));
  imported=null;$('confirm').hidden=true;$('importStatus').textContent='';
  for(const k of ['auto','chain','trans'])$(k).checked=p[k];
  $('goal').value=p.goal;$('speed').value=p.speed;audioLabels();
  $('prefs').showModal();
}
for(const k of ['auto','chain','trans','speed','goal'])$(k).onchange=()=>{
  const value=k==='goal'||k==='speed'?+$(k).value:$(k).checked;
  if(k==='goal'&&!int(value,all.length)){
    $('goal').value=p.goal;$('importStatus').textContent='目标应在 1 到 '+all.length+' 之间。';return;
  }
  if(!write(q=>{q[k]=value}))return;
  if($('translation')){$('toggleZh').textContent=p.trans?'隐藏中文':'显示中文';$('translation').hidden=!p.trans}
  if($('translation')&&$('readSentence'))$('readSentence').textContent='听例句 '+p.speed+'×';
  stats();
};
on('export',()=>{
  const source=damaged?raw:JSON.stringify({deck:KEY,count:words.length,progress:canonical});
  const url=URL.createObjectURL(new Blob([source],{type:'application/json'}));
  const link=document.createElement('a');link.href=url;link.download=(damaged?'日和-异常进度原文-':'日和-进阶词汇-')+date()+'.json';
  document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),15000);
});
on('import',()=>{$('file').value='';$('file').click()});
$('file').onchange=async()=>{
  const file=$('file').files[0];imported=null;$('confirm').hidden=true;
  try{
    if(!file||file.size>16e6)throw Error();
    const data=JSON.parse(await file.text());
    if(!data||data.deck!==KEY||data.count!==words.length||!validDeck(data.progress,words,partition))throw Error();
    imported=data.progress;$('confirm').hidden=false;
    $('importStatus').textContent='备份含 '+Object.keys(imported.cards).length+' 个已通过词，将替换当前进阶记录。建议先导出当前进度。';
  }catch{$('importStatus').textContent='无法读取这份进阶备份，原进度没有改变。'}
};
on('confirm',()=>{
  if(!imported)return;
  if(damaged)blocked=''; // explicit valid restore still compares original bytes
  if(commit(imported)){
    damaged=false;groupSize=0;$('notice').hidden=true;$('prefs').close();home();say('已恢复进阶词汇进度。');
  }
});
$('prefs').onclose=()=>{imported=null};
on('settings',prefs);on('daily',prefs);on('learnGroup',groupSetup);on('newDay',daily);on('reviewDay',review);
on('openNotebook',()=>notebook());on('single',()=>start('drill',[id],'single'));
on('prev',()=>shift(-1));on('next',()=>shift(1));
on('enableSpeech',()=>{
  if(!audible(words[id])&&!play)return prefs();
  play=!play;
  if(play)sound();else{stopSound();say('已关闭自动朗读。')}
  audioLabels();
});
$('group').onchange=()=>{
  const ids=range(p.size,$('group').value);
  openBrowse(ids[0]);
};
$('modes').onclick=e=>{
  const b=e.target.closest('[data-mode]');if(!b||b.disabled||mode===b.dataset.mode)return;
  mode=b.dataset.mode;draw();revealStage();
};
$('filters').innerHTML=Object.entries(filterNames).filter(([k])=>k!=='pending'||all.length!==pool.length).map(([k,s])=>'<button data-filter="'+k+'" aria-pressed="'+(k===filter)+'">'+s+'</button>').join('');
$('filters').onclick=e=>{
  const b=e.target.closest('[data-filter]');if(!b)return;
  filter=b.dataset.filter;page=0;
  for(const el of $('filters').querySelectorAll('button'))el.setAttribute('aria-pressed',String(el===b));
  list();
};
$('search').oninput=()=>{page=0;list()};
$('rows').onclick=e=>{const b=e.target.closest('[data-id]');if(b){openBrowse(+b.dataset.id);revealStage()}};
on('earlier',()=>{page--;list()});on('later',()=>{page++;list()});
$('goal').max=String(all.length);
id=p.last;draw();
})();
