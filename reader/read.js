'use strict'
const $=id=>document.getElementById(id),box=$('text'),sound=$('sound'),go=$('go'),msg=$('msg'),engine=$('engine')
const rates=$('rate'), choices=$('voiceChoices'), preferred=new Map(), native=new Map()
const canon=s=>String(s||'').normalize('NFKC').trim()
const exact=s=>String(s||'').normalize('NFC').trim()
const grammar=window.GrammarVoiceMap, word=window.WordVoiceMap, grammarIndex=new Map()
function index(t,k,m){
 const key=exact(t)
 if(!grammarIndex.has(key))grammarIndex.set(key,[m,k])
 else if(grammarIndex.get(key)?.[1]!==k)grammarIndex.set(key,null)
}
for(const text of Object.keys(grammar?.clips||{}))index(text,text,grammar)
for(const [key,identity] of Object.entries(word?.identities||{})){
 const [written,reading]=identity
 if(!word.clips?.[key]||!written||!reading)continue
 const list=preferred.get(canon(written))||[]
 list.push({key,reading:canon(reading)})
 preferred.set(canon(written),list)
}
bank.forEach(([written,reading,,,url],i)=>{
 const id='N5:'+i,item=word?.identities?.[id]
 if(url&&canon(item?.[0])===canon(written)&&canon(item?.[1])===canon(reading))native.set(canon(written),{id,src:'n5sound/'+i+'.mp3'})
})
let seq=0,blob='',utter,timer,controller
const value=()=>box.value.trim()
const rate=()=>rates.value==='default'?(window.BiyoriGrammarRate?.rate()??.9):+rates.value
const hasJapanese=t=>/[一-龥ぁ-ゖァ-ヺ々]/.test(t)
function match(){
 if(engine.value!=='auto')return null
 const t=value(),written=preferred.get(canon(t))
 if(written?.length){
  if(new Set(written.map(x=>x.reading)).size>1)return null
  const human=native.get(canon(t))
  if(human)return {human:human.src,key:human.id,map:word,directory:'word-audio',label:'真人录音'}
  return {map:word,directory:'word-audio',key:written[0].key,label:'AI 单词 · VOICEVOX Nemo'}
 }
 const key=exact(t)
 // Only a single optional final full stop; preserve internal punctuation and question/intonation.
 const hit=grammarIndex.has(key)?grammarIndex.get(key):
   !/[。.!?！？]$/.test(key)?grammarIndex.get(key+'。'):
    key.endsWith('。')?grammarIndex.get(key.slice(0,-1)):null
 return hit?{map:hit[0],key:hit[1],directory:'grammar-audio',label:'AI 例句 · VOICEVOX Nemo'}:null
}
function revoke(){if(blob){URL.revokeObjectURL(blob);blob=''}}
function stop(){
 seq++;clearTimeout(timer)
 if(controller){controller.abort();controller=null}
 if(utter){utter.onstart=utter.onend=utter.onerror=null;utter=null;try{window.speechSynthesis?.cancel()}catch{}}
 sound.pause();sound.onended=sound.onerror=null;go.textContent='朗读'
}
// Events from the built-in player also update the main controls after a manual stop.
sound.addEventListener('playing',()=>{
 if(!sound.hidden&&!sound.paused&&sound.getAttribute('src')){go.textContent='停止';status('正在播放')}
})
sound.addEventListener('pause',()=>{
 if(!sound.hidden&&sound.paused&&!sound.ended&&go.textContent==='停止'){go.textContent='继续播放';status('已暂停')}
})
sound.addEventListener('ended',()=>{
 if(!sound.hidden&&sound.ended){go.textContent='再听一次';status('播放完毕')}
})
function status(s,offers=false){msg.textContent=s;choices.hidden=!offers}
function reset(){
 stop();revoke()
 sound.hidden=true;sound.removeAttribute('src')
 status('');$('cnt').textContent=box.value.length+' / 80'
 refreshSource()
}
function refreshSource(){
 const t=value(),clip=match(), jp=t&&!clip?deviceVoice():null
 go.disabled=!t||(!clip&&hasJapanese(t)&&!jp)
 $('source').textContent=!t?'支持日语汉字和假名':clip?.label||
   (!hasJapanese(t)?'请输入日语词句。':engine.value==='system'?
     (jp?'设备日语语音':'未检测到设备日语语音，请安装日语语音或切回词库。'):
     (jp?'没有匹配的词库录音，可选设备日语语音':'没有匹配的词库录音；播放需要在设备上安装日语语音。'))
}
const noVoice='设备日语语音不可用。请在系统中安装日语语音后重试。';
function deviceVoice(){
 try{
  if(!window.SpeechSynthesisUtterance||!window.speechSynthesis)return null;
  const voices=Array.from(window.speechSynthesis.getVoices()||[]).filter(v=>/^ja(?:[-_]|$)/i.test(v.lang));
  return voices.find(v=>v.localService&&/enhanced|premium|拡張|高品質/i.test(v.name))||
    voices.find(v=>v.localService)||voices[0]||null;
 }catch{return null}
}
function play(url,token,{failure,label}={}){
 sound.hidden=false;sound.src=url;sound.defaultPlaybackRate=sound.playbackRate=rate();sound.preservesPitch=true
 if(label)$('source').textContent=label
 status('');go.textContent='停止'
 let failed=false
 const error=()=>{if(seq===token&&!failed){failed=true
   if(failure)failure()
   else{sound.hidden=true;go.textContent='重试';status('音频加载失败，请重试。',!!deviceVoice())}
 }}
 sound.onended=()=>{if(seq===token)go.textContent='再听一次'}
 sound.onerror=error
 sound.play().catch(e=>{if(seq===token&&!failed){
   if(e.name==='NotAllowedError'){go.textContent='再听一次';status('浏览器暂停了自动播放，请点下方播放器。')}
   else if(e.name!=='AbortError')error()
 }})
}
async function packed(clip,token){
 const take=clip.map?.clips?.[clip.key]
 const [p,start,count]=take||[],[name,size]=clip.map?.packs?.[p]||[]
 const end=start+count-1
 const failure=()=>{if(seq===token){
  sound.hidden=true;sound.removeAttribute('src');go.textContent='重试'
  $('source').textContent='词库录音暂不可用';status('录音暂时无法播放，请重试。',!!deviceVoice())
 }}
 if(!/^p[0-9]{3,}-[0-9a-f]{24}\.mp3$/.test(name||'')||
 ![start,count,size].every(Number.isSafeInteger)||start<0||count<=0||size>2097152||end>=size)return failure()
 const pending=new AbortController()
 controller=pending;go.textContent='取消';status('正在读取词库录音…')
 timer=setTimeout(()=>pending.abort(),15000)
 try{
  const res=await fetch('./'+clip.directory+'/'+name,{headers:{Range:'bytes='+start+'-'+end},signal:pending.signal})
  let data
  if(res.status===206&&res.headers.get('Content-Range')==='bytes '+start+'-'+end+'/'+size){
   data=await res.arrayBuffer();if(data.byteLength!==count)throw Error('length')
  }else if(res.status===200&&Number(res.headers.get('Content-Length'))===size){
   const all=await res.arrayBuffer();if(all.byteLength!==size)throw Error('length')
   data=all.slice(start,end+1)
  }else throw Error('audio')
  if(token!==seq)return
  clearTimeout(timer);controller=null;revoke();blob=URL.createObjectURL(new Blob([data],{type:'audio/mpeg'}))
  play(blob,token,{failure,label:clip.directory==='word-audio'?'AI 单词 · VOICEVOX Nemo':clip.label})
 }catch{if(token===seq){clearTimeout(timer);controller=null;failure()}}
}
go.onclick=()=>{
 if(controller||utter||!sound.paused){stop();status('已停止');return}
 if(go.textContent==='继续播放'&&!sound.hidden&&sound.getAttribute('src')){
  sound.play().catch(()=>{go.textContent='重试';status('播放未开始，请重试。')});return
 }
 stop()
 const token=seq,t=value()
 if(!t)return
 if(!hasJapanese(t)&&!match()){status('请输入日语词句。');return}
 const clip=match()
 if(clip){
  if(clip.human)return play(clip.human,token,{label:clip.label,failure:()=>packed(clip,token)})
  return packed(clip,token)
 }
 const jp=deviceVoice();
 if(engine.value==='auto'){
  status(jp?'没有完全匹配的录音，可选择设备日语语音。':'没有完全匹配的录音。'+noVoice,!!jp);return
 }
 if(!jp){status(noVoice);return}
 const failed=message=>{if(token===seq){stop();status(message)}}
 try{
  utter=new SpeechSynthesisUtterance(t);utter.lang='ja-JP';utter.voice=jp;utter.rate=rate()
  let started=false
  utter.onstart=()=>{if(token===seq){started=true;status('设备日语朗读')}}
  utter.onend=()=>{if(token===seq){
   if(!started)return failed('设备日语语音未开始播放，请重试。')
   clearTimeout(timer);utter=null;go.textContent='再听一次';status('')
  }}
  utter.onerror=()=>failed('设备日语语音无法播放，请检查系统语音后重试。')
  timer=setTimeout(()=>failed('设备日语语音播放超时，请重试。'),Math.max(15000,t.length*1800))
  go.textContent='停止';speechSynthesis.speak(utter);
 }catch{failed(noVoice)}
}
box.oninput=engine.onchange=reset
function syncRate(){
 rates.options[0].textContent='跟随全站 '+(window.BiyoriGrammarRate?.rate()??.9)+'×'
 sound.defaultPlaybackRate=sound.playbackRate=rate()
}
rates.onchange=syncRate
window.addEventListener('storage',syncRate)
window.addEventListener('pageshow',syncRate)
choices.onclick=e=>{
 const choice=e.target.closest('button[data-engine]')?.dataset.engine
 if(choice){engine.value=choice;reset();go.click()}
}
$('clear').onclick=()=>{box.value='';reset();box.focus()}
$('tries').onclick=e=>{
 const button=e.target.closest('button')
 if(!button)return
 box.value=button.firstChild.textContent.trim();reset()
}
window.speechSynthesis?.addEventListener('voiceschanged',()=>{if(!controller&&!utter&&sound.paused)refreshSource()})
window.addEventListener('pagehide',()=>{stop();revoke()})
syncRate()
reset()
