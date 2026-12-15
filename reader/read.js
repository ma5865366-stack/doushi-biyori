'use strict'
const $=id=>document.getElementById(id),box=$('text'),sound=$('sound'),go=$('go'),msg=$('msg'),engine=$('engine')
const clips=new Map()
const canon=s=>s.normalize('NFKC').replace(/\s/g,'').replace(/[。.!?！？]+$/,'')
const plain=s=>s.replace(/<rt>.*?<\/rt>|<\/?ruby>/g,'')
bank.forEach(([w,k,z,a,u],i)=>{
 if(u)clips.set(canon(w),['n5sound/'+i+'.mp3','真人录音'])
})
let worker,loading=false,seq=0,blob='',utter,timer
const value=()=>box.value.trim(),rate=()=>+$('rate').value
function match(){return engine.value==='auto'&&clips.get(canon(value()))}
function stop(){
 seq++;clearTimeout(timer)
 if(loading){worker?.terminate();worker=null;loading=false}
 if(utter){utter=null;window.speechSynthesis?.cancel()}
 sound.pause();sound.onended=sound.onerror=null;go.textContent='朗读'
}
function reset(){
 stop()
 if(blob){URL.revokeObjectURL(blob);blob=''}
 sound.hidden=true;sound.removeAttribute('src')
 msg.textContent='';$('cnt').textContent=box.value.length+' / 80'
 go.disabled=!value()
 $('source').textContent=!value()?'支持日语汉字和假名':match()?.[1]||(engine.value==='system'?'设备日语语音':'AI 合成 · Piper Plus')
 if(!go.disabled&&!match()&&engine.value!=='system'&&!worker)go.textContent='加载并朗读 · 首次约 59 MB'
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
function play(url,token){
 sound.hidden=false;sound.src=url;sound.playbackRate=rate();sound.preservesPitch=true
 msg.textContent='';go.textContent='停止'
 sound.onended=()=>{go.textContent='再听一次'}
 sound.onerror=()=>{go.textContent='重试';msg.textContent='音频加载失败，请重试。'}
 sound.play().catch(()=>{if(seq===token){go.textContent='再听一次';msg.textContent='请点下方播放器播放。'}})
}
go.onclick=()=>{
 if(loading||utter||!sound.paused){stop();msg.textContent='已停止';return}
 stop()
 const token=seq,t=value()
 if(!t)return
 if(match())return play(match()[0],token)
 if(engine.value==='system'){
  if(!window.speechSynthesis||!window.SpeechSynthesisUtterance){msg.textContent='此浏览器不支持设备朗读。';return}
  utter=new SpeechSynthesisUtterance(t);utter.lang='ja-JP';utter.rate=rate()
  utter.onend=utter.onerror=e=>{if(token===seq){utter=null;go.textContent='朗读';msg.textContent=e.error?'日语语音不可用，请改用本机 AI。':''}}
  go.textContent='停止';speechSynthesis.speak(utter);return
 }
 if(blob)return play(blob,token)
 if(!/[一-龥ぁ-ゖァ-ヺ々0-9０-９]/.test(t)){msg.textContent='请输入日语词句。';return}
 const fail=s=>{if(token===seq){stop();msg.textContent=s}}
 loading=true;go.textContent='取消';msg.textContent='正在准备本机 AI…'
 timer=setTimeout(()=>fail('加载超时，请在稳定网络下重试。'),150000)
 try{
  worker??=new Worker('reader/voice.js',{type:'module'})
  worker.onerror=()=>fail('本机 AI 未能启动。请更新浏览器或选用设备朗读。')
  worker.onmessage=({data})=>{
   if(token!==seq)return
   if(data.error)return fail(data.error)
   if(data.msg){msg.textContent=data.msg;return}
   loading=false;clearTimeout(timer);blob=wav(data.parts);play(blob,token)
  }
  worker.postMessage(t)
 }catch{fail('本机 AI 无法运行，请选用设备朗读。')}
}
box.oninput=engine.onchange=reset
$('rate').onchange=()=>{sound.playbackRate=rate()}
$('clear').onclick=()=>{box.value='';reset();box.focus()}
$('tries').onclick=e=>{if(e.target.tagName==='BUTTON'){box.value=e.target.textContent;reset()}}
window.addEventListener('pagehide',stop)
reset()
