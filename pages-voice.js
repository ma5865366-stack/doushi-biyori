// Japanese voice adapter for the optional device-only build. Native clips are
// still played by the original application. The bundled Piper engine is opt-in.
window.PagesVoice=(()=>{
  'use strict';
  let serial=0, timer=0, utter=null, engine=null, pending=false, audio=null,
      objectURL='', note=null, optedIn=false;
  function device(){
    try {
      if(!window.SpeechSynthesisUtterance || !window.speechSynthesis)return null;
      const all=Array.from(window.speechSynthesis.getVoices()||[])
        .filter(v=>/^ja(?:$|[-_])/i.test(v.lang));
      return all.find(v=>v.localService&&/enhanced|premium|拡張|高品質/i.test(v.name)) ||
        all.find(v=>v.localService) || all[0] || null;
    } catch {return null}
  }
  const local=()=>typeof Worker==='function' && typeof WebAssembly==='object' &&
    typeof DecompressionStream==='function' && typeof Audio==='function';
  const available=()=>!!device()||local();
  const label=()=>device()?'可用设备日语语音':local()?'可启用本机朗读':'未检测到可用的日语语音';
  const reading=s=>String(s).replace(/<ruby>[^<]*<rt>([^<]+)<\/rt><\/ruby>/gi,'$1').replace(/<[^>]+>/g,'');
  function closeNote(){
    if(note)note.remove();
    note=null;
  }
  function stop(){
    ++serial;
    clearTimeout(timer);closeNote();
    if(utter){
      utter.onstart=utter.onend=utter.onerror=null;utter=null;
      try{window.speechSynthesis.cancel()}catch{}
    }
    if(engine){
      engine.onmessage=engine.onerror=null;
      if(pending){engine.terminate();engine=null;pending=false}
    }
    if(audio){
      audio.onplaying=audio.onended=audio.onerror=null;
      audio.pause();audio.removeAttribute('src');audio=null;
    }
    if(objectURL){URL.revokeObjectURL(objectURL);objectURL=''}
  }
  function wav(parts){
    const length=parts.reduce((n,p)=>n+p.byteLength,0);
    const head=new DataView(new ArrayBuffer(44));
    for(const [at,name] of [[0,'RIFF'],[8,'WAVEfmt '],[36,'data']])
      for(let i=0;i<name.length;i++)head.setUint8(at+i,name.charCodeAt(i));
    for(const [at,n] of [[4,length+36],[16,16],[24,22050],[28,44100],[40,length]])head.setUint32(at,n,true);
    for(const [at,n] of [[20,1],[22,1],[32,2],[34,16]])head.setUint16(at,n,true);
    return URL.createObjectURL(new Blob([head,...parts],{type:'audio/wav'}));
  }
  function play(text,options={}){
    stop();
    const key=serial, active=()=>key===serial;
    const rate=Math.max(.5,Math.min(1.75,Number(options.rate)||1));
    const host=options.host||document.getElementById('tips')||document.body;
    const message=(s,choices=[])=>{
      closeNote();
      note=document.createElement('span');note.setAttribute('role','status');
      note.style.cssText='display:flex;align-items:center;justify-content:center;gap:6px;flex-wrap:wrap;font-size:14px;line-height:1.5';
      note.textContent=s;
      for(const [label,fn,id] of choices){
        const button=document.createElement('button');
        button.type='button';button.textContent=label;
        if(id)button.id=id;
        button.style.cssText='padding:7px 10px;min-height:38px;font:inherit;border-radius:10px;background:#e7efff;color:#1b51a4;cursor:pointer;border:0';
        button.onclick=()=>{if(active())fn()};
        note.append(button);
      }
      host.append(note);
    };
    const done=()=>{if(active()){stop();options.onEnd?.()}};
    const fail=(m,reason)=>{if(active()){stop();options.onError?.(m,reason)}return false};
    const canceled='未播放。可以在系统中安装日语语音，或再点朗读。';
    const cancel=()=>fail(canceled);
    const decline=()=>fail(canceled,'local-voice-declined');
    const render=()=>{
      if(!active())return;
      optedIn=true;
      message('正在准备本机语音…',[['取消',cancel]]);
      try{
        engine??=new Worker('reader/voice.js',{type:'module'});
        pending=true;
        timer=setTimeout(()=>fail('朗读准备超时，请检查网络后重试。'),150000);
        engine.onerror=()=>fail('无法启动本机朗读，请在系统中安装日语语音。');
        engine.onmessage=({data})=>{
          if(!active())return;
          if(data.msg){message(data.msg,[['取消',cancel]]);return}
          if(data.error||!data.parts?.length)return fail(data.error||'合成失败，请切换设备语音。');
          pending=false;clearTimeout(timer);closeNote();
          try{
            objectURL=wav(data.parts);
            audio=new Audio(objectURL);audio.playsInline=true;
            audio.defaultPlaybackRate=audio.playbackRate=rate;audio.preservesPitch=true;
            audio.onended=done;
            audio.onplaying=()=>{if(active())message('本机合成 · Piper Plus')};
            audio.onerror=()=>fail('本机语音播放失败，请重试。');
            const attempt=()=>{
              if(!active())return;
              closeNote();
              audio.play()?.catch(e=>{
                if(!active())return;
                if(e.name==='NotAllowedError'){
                  message('浏览器暂停了自动播放。',[['点按播放',attempt,'resumeLocalVoice'],['取消',cancel]]);
                }else fail('本机语音播放失败，请重试。');
              });
            };
            attempt();
          }catch{fail('无法播放本机语音，请重试。')}
        };
        engine.postMessage(text);
      }catch{fail('本机朗读启动失败，请检查浏览器设置。')}
    };
    const fallback=()=>{
      if(!active())return false;
      clearTimeout(timer);
      if(utter){
        utter.onstart=utter.onend=utter.onerror=null;utter=null;
        try{window.speechSynthesis.cancel()}catch{}
      }
      if(!local())return fail('请在设备中安装日语语音后再试。');
      if(optedIn)render();
      else message('设备日语语音不可用。',[['启用本机朗读 · 首次约 59 MB',render,'enableLocalVoice'],['暂不启用',decline]]);
      return active();
    };
    text=String(text||'').trim();
    if(!text)return fail('当前没有可用的读音。');
    const v=device();
    if(!v)return fallback();
    try {
      utter=new window.SpeechSynthesisUtterance(text);
      utter.lang='ja-JP';utter.voice=v;utter.rate=rate;
      utter.onstart=()=>{if(active())message('设备日语朗读')};
      utter.onend=done;
      utter.onerror=e=>{
        if(!active())return;
        if(e.error==='not-allowed' && utter){
          clearTimeout(timer);
          message('浏览器暂停了自动播放。',[['点按播放',()=>play(text,options),'resumeLocalVoice'],['取消',cancel]]);
        }else fallback();
      };
      timer=setTimeout(fallback,Math.max(15000,text.length*1800));
      window.speechSynthesis.speak(utter);
      return true;
    } catch{return fallback()}
  }
  device(); // Ask the browser for its voice list; do not start speech or downloads.
  window.addEventListener('pagehide',stop);
  return Object.freeze({available,label,play,stop,reading});
})();
