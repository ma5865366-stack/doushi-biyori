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
let worker,loading=false,seq=0,blob='',utter,timer,controller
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
 const hit=grammarIndex.get(exact(t))
 return hit?{map:hit[0],key:hit[1],directory:'grammar-audio',label:'AI 例句 · VOICEVOX Nemo'}:null
}
function revoke(){if(blob){URL.revokeObjectURL(blob);blob=''}}
function stop(){
 seq++;clearTimeout(timer)
 if(controller){controller.abort();controller=null}
 if(loading){worker?.terminate();worker=null;loading=false}
 if(utter){utter=null;window.speechSynthesis?.cancel()}
 sound.pause();sound.onended=sound.onerror=null;go.textContent='朗读'
}
function status(s,offers=false){msg.textContent=s;choices.hidden=!offers}
function reset(){
 stop();revoke()
 sound.hidden=true;sound.removeAttribute('src')
 status('');$('cnt').textContent=box.value.length+' / 80'
 go.disabled=!value()
 $('source').textContent=!value()?'支持日语汉字和假名':match()?.label||
   (engine.value==='system'?'设备日语语音':engine.value==='local'?'AI 合成 · Piper Plus':'没有匹配的词库录音')
 if(!go.disabled&&engine.value==='local'&&!worker)go.textContent='加载并朗读 · 首次约 59 MB'
}
function wav(parts){
 const len=parts.reduce((n,p)=>n+p.byteLength,0)
 const header=new DataView(new ArrayBuffer(44))
 for(const [at,name] of [[0,'RIFF'],[8,'WAVEfmt '],[36,'data']])
  for(let i=0;i<name.length;i++)header.setUint8(at+i,name.charCodeAt(i))
 for(const [at,n] of [[4,len+36],[16,16],[24,22050],[28,44100],[40,len]])header.setUint32(at,n,true)
 for(const [at,n] of [[20,1],[22,1],[32,2],[34,16]])header.setUint16(at,n,true)
 return URL.createObjectURL(new Blob([header,...parts],{type:'audio/wav'}))
}
function play(url,token,{failure,label}={}){
 sound.hidden=false;sound.src=url;sound.defaultPlaybackRate=sound.playbackRate=rate();sound.preservesPitch=true
 if(label)$('source').textContent=label
 status('');go.textContent='停止'
 let failed=false
 const error=()=>{if(seq===token&&!failed){failed=true
   if(failure)failure()
   else{sound.hidden=true;go.textContent='重试';status('音频加载失败，请重试。',true)}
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
  $('source').textContent='词库录音暂不可用';status('录音暂时无法播放，可重试或选择另一种朗读方式。',true)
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
 if(loading||controller||utter||!sound.paused){stop();status('已停止');return}
 stop()
 const token=seq,t=value()
 if(!t)return
 if(!hasJapanese(t)&&!match()){status('请输入日语词句。');return}
 const clip=match()
 if(clip){
  if(clip.human)return play(clip.human,token,{label:clip.label,failure:()=>packed(clip,token)})
  return packed(clip,token)
 }
 if(engine.value==='auto'){
  status('没有完全匹配的录音，请选择本机 AI 或设备朗读。',true);return
 }
 if(engine.value==='system'){
  if(!window.speechSynthesis||!window.SpeechSynthesisUtterance){status('此浏览器不支持设备朗读。',true);return}
  const voices=speechSynthesis.getVoices(),jp=voices.find(v=>/^ja(?:[-_]|$)/i.test(v.lang))
  if(!jp){status('没有找到设备日语语音，可选择本机 AI 或安装日语语音后重试。',true);return}
  utter=new SpeechSynthesisUtterance(t);utter.lang='ja-JP';utter.voice=jp;utter.rate=rate()
  utter.onend=utter.onerror=e=>{if(token===seq){utter=null;go.textContent='再听一次';status(e.error?'日语语音不可用，请改用本机 AI。':'',!!e.error)}}
  go.textContent='停止';speechSynthesis.speak(utter);return
 }
 if(blob)return play(blob,token)
 const fail=s=>{if(token===seq){stop();status(s,true)}}
 loading=true;go.textContent='取消';status('正在准备本机 AI…')
 timer=setTimeout(()=>fail('加载超时，请在稳定网络下重试。'),150000)
 try{
  worker??=new Worker('reader/voice.js',{type:'module'})
  worker.onerror=()=>fail('本机 AI 未能启动。请更新浏览器或选用设备朗读。')
  worker.onmessage=({data})=>{
   if(token!==seq)return
   if(data.error)return fail(data.error)
   if(data.msg){status(data.msg);return}
   if(!data.parts?.length)return fail('本机 AI 没有生成可播放音频。')
   loading=false;clearTimeout(timer);blob=wav(data.parts);play(blob,token)
  }
  worker.postMessage(t)
 }catch{fail('本机 AI 无法运行，请选用设备朗读。')}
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
$('tries').onclick=e=>{if(e.target.tagName==='BUTTON'){box.value=e.target.textContent;reset()}}
window.addEventListener('pagehide',()=>{stop();revoke()})
syncRate()
reset()
