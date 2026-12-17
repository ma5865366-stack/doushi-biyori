// Japanese voice adapter for the optional device-only build. Native clips are
// still played by the original application. The bundled Piper engine is opt-in.
window.PagesVoice=(()=>{
  'use strict';
  let serial=0, timer=0, utter=null, engine=null, pending=false, audio=null,
      objectURL='', note=null, optedIn=false, clipRequest=null;
  const settingsKey='biyori.voice.settings.v2',sessionKey='biyori.voice.snooze.v2';
  let once=false,forever=false,automatic=true;
  try{
    const s=JSON.parse(localStorage.getItem(settingsKey)||'{}');
    forever=s?.dismiss===true;automatic=s?.auto!==false;optedIn=s?.enabled===true&&!forever;
  }catch{}
  try{once=sessionStorage.getItem(sessionKey)==='yes'}catch{}
  const suppressed=()=>once||forever;
  const recorded=text=>{
    const clips=window.GrammarVoiceMap?.clips;
    return clips&&Object.hasOwn(clips,text)?clips[text]:null;
  };
  const wordRecord=(key,expected)=>{
    const {clips,identities}=window.WordVoiceMap||{};
    if(!/^(?:N[2-5]|ADV):(?:0|[1-9][0-9]*)$/.test(key||'')||!clips||!Object.hasOwn(clips,key))return null;
    const actual=identities&&Object.hasOwn(identities,key)&&identities[key];
    const norm=value=>typeof value==='string'?value.normalize('NFC').trim():'';
    if(!Array.isArray(expected)||!Array.isArray(actual)||
       ![0,1].every(i=>norm(expected[i])&&norm(expected[i])===norm(actual[i])))return null;
    return clips[key];
  };
  const advancedWordKey=(id,expected)=>Number.isSafeInteger(id)&&id>=0?
    ['N3','N2','ADV'].map(l=>l+':'+id).find(key=>!!wordRecord(key,expected)):undefined;
  const auto=text=>automatic&&(!!recorded(text)||!!device()||(!suppressed()&&local()));
  function store(){
    try{if(once)sessionStorage.setItem(sessionKey,'yes');else sessionStorage.removeItem(sessionKey)}catch{}
    try{localStorage.setItem(settingsKey,JSON.stringify({auto:automatic,dismiss:forever,enabled:optedIn}))}catch{}
  }
  function settings(host){
    if(!host)return;
    const wrapper=document.createElement('section');
    wrapper.className='local-voice-settings';
    wrapper.innerHTML='<h3>朗读设置</h3><label style="display:flex;gap:10px;align-items:center;justify-content:space-between">语法答题后自动朗读<input type="checkbox" id="grammarVoiceAuto"></label><p role="status"></p><button type="button" id="voiceRestore"></button>';
    const check=wrapper.querySelector('input'),status=wrapper.querySelector('p'),restore=wrapper.querySelector('button');
    const sync=()=>{
      check.checked=automatic;
      status.textContent=window.GrammarVoiceMap?.clips?'语法例句优先播放 AI 录音，其他内容保留原朗读方式。':device()?'设备日语语音可用。':optedIn?'已允许本机合成。':forever?'已关闭本机语音下载提醒。':once?'本次学习不再提醒。':'无日语语音时，可以自行选择是否启用本机合成。';
      restore.textContent=optedIn?'关闭本机合成':'恢复语音提醒';
      restore.disabled=!optedIn&&!suppressed();
    };
    check.onchange=()=>{automatic=check.checked;if(!automatic)stop();store();sync()};
    restore.onclick=()=>{stop();once=forever=optedIn=false;store();sync()};
    sync();
    const old=host.querySelector('.local-voice-settings');
    if(old)old.replaceWith(wrapper);else host.append(wrapper);
  }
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
    if(clipRequest){clipRequest.abort();clipRequest=null}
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
    const legacyRate=Math.max(.5,Math.min(1.75,Number(options.rate)||1));
    const playbackRate=()=>options.grammar||options.headword?(window.BiyoriGrammarRate?.rate(options.rate)??legacyRate):legacyRate;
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
    let started=false;
    const playing=()=>{if(active()&&!started){started=true;options.onStart?.()}};
    const done=()=>{if(active()){stop();options.onEnd?.()}};
    const fail=(m,reason)=>{if(active()){stop();options.onError?.(m,reason)}return false};
    const canceled='未播放。可以在系统中安装日语语音，或再点朗读。';
    const cancel=()=>fail(canceled);
    const decline=(permanent=false)=>{
      if(!active())return;
      once=true;forever=permanent;optedIn=false;store();
      return fail('','local-voice-declined');
    };
    const render=()=>{
      if(!active())return;
      optedIn=true;once=forever=false;store();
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
            audio.defaultPlaybackRate=audio.playbackRate=playbackRate();audio.preservesPitch=true;
            audio.onended=done;
            audio.onplaying=()=>{if(active()){playing();if(active())message('本机合成 · Piper Plus')}};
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
      if(suppressed())return fail('','local-voice-snoozed');
      if(!local())return fail('请在设备中安装日语语音后再试。');
      if(optedIn)render();
      else message('设备日语语音不可用。',[['启用本机朗读 · 首次约 59 MB',render,'enableLocalVoice'],['暂不启用 · 本次学习不再提醒',()=>decline(false),'snoozeLocalVoice'],['以后不再提醒',()=>decline(true),'dismissLocalVoice']]);
      return active();
    };
    text=String(text||'').trim();
    if(!text)return fail('当前没有可用的读音。');
    const fromWord=!!options.headword;
    const scope=fromWord?'单词':'例句';
    const clip=fromWord?wordRecord(options.headword,options.wordIdentity):options.grammar?recorded(text):null;
    if(clip){
      const [pack,offset,bytes]=clip,map=fromWord?window.WordVoiceMap:window.GrammarVoiceMap;
      const directory=fromWord?'word-audio':'grammar-audio';
      const [name,size]=map.packs[pack]||[];
      if(!/^p[0-9]{3,}-[0-9a-f]{24}\.mp3$/.test(name||'')||
         ![offset,bytes,size].every(Number.isSafeInteger)||offset<0||bytes<=0||
         size>2097152||offset+bytes>size)return fail('当前'+scope+'的录音索引无效。');
      const end=offset+bytes-1;
      const controller=new AbortController();
      clipRequest=controller;
      const retry=()=>play(text,options);
      const abandon=fromWord?()=>fail('单词朗读未完成，请再播放。','word-voice-canceled'):done;
      const showFailure=()=>{if(active()){
        clearTimeout(timer);
        message('AI '+scope+'录音暂时无法加载。',[['重试',retry],['取消',abandon]]);
      }};
      timer=setTimeout(()=>{controller.abort();showFailure()},15000);
      message('正在加载 AI '+scope+'录音…',[['取消',abandon]]);
      fetch('./'+directory+'/'+name,{headers:{Range:'bytes='+offset+'-'+end},signal:controller.signal})
       .then(async response=>{
         if(response.status===206){
           if(response.headers.get('Content-Range')!=='bytes '+offset+'-'+end+'/'+size)throw Error('range');
           const data=await response.arrayBuffer();
           if(data.byteLength!==bytes)throw Error('clip length');
           return data;
         }
         // Some static preview servers ignore Range. Pack size is capped.
         if(response.status===200&&Number(response.headers.get('Content-Length'))===size){
           const data=await response.arrayBuffer();
           if(data.byteLength!==size)throw Error('pack length');
           return data.slice(offset,end+1);
         }
         controller.abort();
         throw Error('clip unavailable');
       }).then(data=>{
         if(!active()||controller.signal.aborted)return;
         clearTimeout(timer);
         objectURL=URL.createObjectURL(new Blob([data],{type:'audio/mpeg'}));
         audio=new Audio(objectURL);audio.playsInline=true;
         audio.defaultPlaybackRate=audio.playbackRate=playbackRate();
         audio.preservesPitch=true; audio.onended=done;audio.onerror=showFailure;
         audio.onplaying=()=>{if(active()){playing();if(active())message('AI '+scope+'朗读 · VOICEVOX Nemo / 女声1',[['停止',abandon]])}};
         const attempt=()=>{if(active())audio.play()?.catch(e=>{
           if(!active())return;
           if(e.name==='NotAllowedError')message('点按播放 AI '+scope+'录音。',[['播放',attempt],['取消',abandon]]);
           else showFailure();
         })};
         attempt();
       }).catch(showFailure);
      return true;
    }
    const v=device();
    if(!v)return fallback();
    try {
      utter=new window.SpeechSynthesisUtterance(text);
      utter.lang='ja-JP';utter.voice=v;utter.rate=playbackRate();
      utter.onstart=()=>{if(active()){playing();if(active())message('设备日语朗读')}};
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
  return Object.freeze({available,label,play,stop,reading,auto,settings,hasClip:text=>!!recorded(text),hasWord:(key,expected)=>!!wordRecord(key,expected),advancedWordKey});
})();
