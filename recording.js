// The same pre-rendered file is playable through either Web Audio or native media.
const voiceKey='doushi-voice-setting'
function allAI(){try{return localStorage.getItem(voiceKey)==='ai'||window.sessionVoice==='ai'}catch{return window.sessionVoice==='ai'}}
function setAI(on){window.sessionVoice=on?'ai':'auto';try{localStorage.setItem(voiceKey,window.sessionVoice)}catch{}}

function makeRecordingPlayer(media,report){
 const key='doushi-audio-path-1'
 const coverage=window.BiyoriListeningCoverage?.(media)
 let ctx,source,watch,gap,scheduled,epoch=0,active='',chosen='',clip=null,buffer=null,rate=1
 try{chosen=localStorage.getItem(key)||''}catch{}
 const other=m=>m==='media'?'buffer':'media'
 const label=m=>m==='media'?'播放器二':'播放器一'
 function preferred(){return chosen|| (rate===1?'buffer':'media')}
 function remember(m){chosen=m;try{localStorage.setItem(key,m)}catch{}}
 function cancel(pause=true){
  epoch++;clearTimeout(watch);clearTimeout(gap);clearTimeout(scheduled)
  if(source){
   source.onended=null
   try{source.stop()}catch{}
   source.disconnect();source=null
  }
  active='';media.onplaying=media.onended=media.onerror=null
  if(pause)media.pause()
 }
 function select(next,speed=1){
  cancel();coverage?.reset()
  rate=Number.isFinite(speed)&&speed>=.6&&speed<=1.25?speed:1
  if(!next){
   clip=buffer=null
   if(media.hasAttribute('src')){media.removeAttribute('src');media.load()}
   return
  }
  if(!clip||clip.key!==next.key||media.error){
   clip=next;buffer=null
   media.src=next.url||'data:audio/mpeg;base64,'+next.data
  }
  media.muted=false
  try{media.volume=1}catch{}
  try{media.preservesPitch=true;media.defaultPlaybackRate=media.playbackRate=rate}catch{}
 }
 function play(times=1,swap=false){
  if(!clip)return
  const first=swap?other(preferred()):preferred()
  cancel()
  try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}
  let left=[1,2,3].includes(times)?times:1
  function attempt(mode,retry){
   const token=++epoch
   active=mode
   const live=()=>token===epoch
   function fail(){
    if(!live())return
    cancel()
    if(retry)return attempt(other(mode),false)
    report('error','无法播放，请点下方 ▶ 或换个方式重试')
   }
   let announced=false
   function start(){
    if(!live()||announced)return
    announced=true;clearTimeout(watch)
    if(swap||!retry)remember(mode)
    report('playing',label(mode)+' · 播放中')
    watch=setTimeout(fail,15000)
   }
   function end(){
    if(!live())return
    if(mode==='media'&&!coverage?.complete()){
     cancel();report('incomplete','这次没有从头听完，请从头重播。');return
    }
    // A background tab may run the timer after the source has ended.
    if(!announced)start()
    cancel()
    if(--left>0){gap=setTimeout(()=>attempt(mode,true),480);return}
    report('done',label(mode)+' · 已播完')
   }
   report('loading',label(mode)+' · 准备中')
   watch=setTimeout(fail,clip.data?1700:5000)
   try{
    if(mode==='media'){
     coverage?.reset()
     if(media.error)media.load()
     if(media.readyState>0&&media.currentTime>0)media.currentTime=0
     media.onplaying=start;media.onended=end;media.onerror=fail
     try{media.playbackRate=rate}catch{}
     media.play()?.catch(fail)
     return
    }
    const AudioCtx=window.AudioContext||window.webkitAudioContext
    if(!AudioCtx)return fail()
    if(!ctx||ctx.state==='closed'){ctx=new AudioCtx();buffer=null}
    // Resume inside the tap handler, before any asynchronous decoding.
    const ready=ctx.state==='running'?Promise.resolve():ctx.resume()
    let decoded=buffer
    if(!decoded){
     const raw=clip.data?Promise.resolve(Uint8Array.from(atob(clip.data),c=>c.charCodeAt(0)).buffer):
      fetch(clip.url,{cache:'force-cache'}).then(r=>{if(!r.ok)throw Error('Audio missing');return r.arrayBuffer()})
     decoded=raw.then(bytes=>new Promise((ok,bad)=>ctx.decodeAudioData(bytes,ok,bad)))
    }
    Promise.all([ready,decoded]).then(([,audio])=>{
     if(!live())return
     if(ctx.state!=='running'||!audio?.duration)return fail()
     buffer=audio
     source=ctx.createBufferSource();source.buffer=audio;source.playbackRate.value=rate
     source.connect(ctx.destination);source.onended=end
     // Give a newly opened output route enough time to play the first syllable.
     const at=ctx.currentTime+.15
     source.start(at)
     // The buffer is scheduled ahead. Do not award an exposure if the learner
     // cancels during that silent lead-in or decoding/playback fails.
     const audible=()=>{
      if(!live())return
      if(ctx.state==='running'&&ctx.currentTime>=at)return start()
      scheduled=setTimeout(audible,Math.max(10,Math.ceil((at-ctx.currentTime)*1000)))
     }
     audible()
    }).catch(fail)
   }catch{fail()}
  }
  attempt(first,true)
 }
 // A direct tap on the built-in media controls also cancels pending Web Audio.
 media.addEventListener('play',()=>{
  if(active==='media'||media.paused)return
  cancel(false);active='manual';remember('media')
  media.onplaying=()=>report('playing','播放器二 · 播放中')
  media.onended=()=>{
   active=''
   if(coverage?.complete())report('done','播放器二 · 已播完')
   else report('incomplete','这次没有从头听完，请从头重播。')
  }
  media.onerror=()=>{active='';report('error','播放失败，请换个方式重试')}
 })
 media.addEventListener('pause',()=>{
  if(media.paused&&!media.ended&&(active==='manual'||active==='media')){
   cancel(false);report('done','已暂停')
  }
 })
 function stop(){cancel();coverage?.reset()}
 window.addEventListener('pagehide',stop)
 return {play,stop,select,mode:()=>label(preferred())}
}
