// Japanese voice adapter for verified recordings and installed device voices.
// Native human recordings continue to be played by the original application.
window.PagesVoice=(()=>{
  'use strict';
  let serial=0, timer=0, utter=null, audio=null, objectURL='', note=null, clipRequest=null;
  const settingsKey='biyori.voice.settings.v2';
  let automatic=true;
  function syncAuto(){
    try{automatic=JSON.parse(localStorage.getItem(settingsKey)||'{}')?.auto!==false}catch{}
  }
  syncAuto();
  const recorded=text=>{
    const clips=window.GrammarVoiceMap?.clips;
    return clips&&Object.hasOwn(clips,text)?clips[text]:null;
  };
  // Use the displayed Japanese, never the headword, a partial match, or a
  // sentence from a previous revision. Only NFC and outer space are cosmetic.
  // An unserved index is a loading failure, not an intentionally missing
  // recording. Do not switch to a device voice when recorded audio is unavailable.
  let knownIndex;
  function exampleIndexReady(){
    const {packs,clips}=window.VocabExampleVoiceMap||{};
    if(!Array.isArray(packs)||!packs.length||!clips||typeof clips!=='object'||Array.isArray(clips))return false;
    if(knownIndex!==clips){
      if(!Object.keys(clips).length)return false;
      knownIndex=clips;
    }
    return true;
  }
  const exampleRecord=value=>{
    const text=typeof value==='string'?value.normalize('NFC').trim():'';
    const clips=window.VocabExampleVoiceMap?.clips;
    return text&&clips&&Object.hasOwn(clips,text)?(clips[text]??false):null;
  };
  // Frozen VOICEVOX example + headword packs: MPEG-2 Layer III, mono,
  // 96 kbps / 24 kHz. Frame headers detect a damaged or clipped tail even
  // when the decoder estimates a full duration and still dispatches ended.
  function recordedSeconds(data,headword){
    const bytes=new Uint8Array(data);
    let first=0,last=bytes.length;
    const tag=(i,a,b,c)=>bytes[i]===a&&bytes[i+1]===b&&bytes[i+2]===c;
    if(headword){
      // Permit legal ID3v1 suffixes and ID3v2.2–2.4 prefixes; tags do
      // not represent audible duration. Current immutable packs are tagless.
      if(last>=128&&tag(last-128,84,65,71))last-=128;
      if(last>=10&&tag(0,73,68,51)){
        if(bytes[3]<2||bytes[3]>4||bytes[4]===255||
           (bytes[6]|bytes[7]|bytes[8]|bytes[9])&128)return 0;
        first=10+((bytes[6]<<21)|(bytes[7]<<14)|(bytes[8]<<7)|bytes[9]);
        if(bytes[3]===4&&(bytes[5]&16)){
          if(first+10>last||!tag(first,51,68,73))return 0;
          first+=10;
        }
      }
    }
    if(first>=last||(last-first)%288)return 0;
    for(let i=first;i<last;i+=288)
      if(bytes[i]!==255||bytes[i+1]!==243||(bytes[i+2]&254)!==164||(bytes[i+3]&192)!==192)return 0;
    return (last-first)/12000;
  }
  const wordRecord=(key,expected)=>{
    const {clips,identities}=window.WordVoiceMap||{};
    if(!/^(?:N[2-5]|ADV):(?:0|[1-9][0-9]*)$/.test(key||'')||!clips||!Object.hasOwn(clips,key))return null;
    const actual=identities&&Object.hasOwn(identities,key)&&identities[key];
    const norm=value=>typeof value==='string'?value.normalize('NFC').trim():'';
    if(!Array.isArray(expected)||!Array.isArray(actual)||
       ![0,1].every(i=>norm(expected[i])&&norm(expected[i])===norm(actual[i])))return null;
    return clips[key];
  };
  const studyMap=level=>level==='N5'?window.BiyoriN5StudyVoice:
    level==='N2'?window.BiyoriN2StudyVoice:['N4','N3'].includes(level)?window.BiyoriN43StudyVoice:null;
  const studyRowID=(level,id)=>level==='N5'?String(id):level+':'+id;
  const studyWord=(key,expected)=>{
    const match=/^(N[2-5]):(0|[1-9][0-9]*)$/.exec(key||'');
    const row=match?studyMap(match[1])?.words?.[studyRowID(match[1],match[2])]:null;
    const same=(v,w)=>typeof v==='string'&&v.normalize('NFC').trim()===w;
    return row&&Array.isArray(expected)&&same(expected[0],row[0])&&same(expected[1],row[1])?row[2]:null;
  };
  const studyExample=(id,text,level='N5')=>{
    const row=Number.isSafeInteger(id)&&id>=0?studyMap(level)?.sentences?.[studyRowID(level,id)]:null;
    return row&&typeof text==='string'&&text.normalize('NFC').trim()===row[0]?row[1]:null;
  };
  const advancedWordKey=(id,expected)=>Number.isSafeInteger(id)&&id>=0?
    ['N3','N2','ADV'].map(l=>l+':'+id).find(key=>!!wordRecord(key,expected)):undefined;
  const auto=text=>automatic&&!window.BiyoriQuiet?.enabled()&&(!!recorded(text)||!!device());
  function store(){
    // This is only reached when the learner explicitly changes auto-play.
    try{
      const existing=JSON.parse(localStorage.getItem(settingsKey)||'{}');
      localStorage.setItem(settingsKey,JSON.stringify({...existing,auto:automatic}));
    }catch{}
  }
  function settings(host){
    if(!host)return;
    const wrapper=document.createElement('section');
    wrapper.className='voice-settings';
    wrapper.innerHTML='<h3>朗读设置</h3><label style="display:flex;gap:10px;align-items:center;justify-content:space-between">语法答题后自动朗读<input type="checkbox" id="grammarVoiceAuto"></label><p role="status"></p>';
    const check=wrapper.querySelector('input'),status=wrapper.querySelector('p');
    check.checked=automatic;
    status.textContent='有 AI 录音时优先播放。未收录的内容需要设备日语语音。';
    check.onchange=()=>{automatic=check.checked;if(!automatic)stop();store()};
    const old=host.querySelector('.voice-settings');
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
  const unavailable='设备日语语音不可用。请在系统中安装日语语音后重试。';
  const available=()=>!!device();
  const label=()=>available()?'可用设备日语语音':'未检测到可用的日语语音';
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
    if(audio){
      audio.onplaying=audio.onended=audio.onerror=null;
      audio.pause();audio.removeAttribute('src');audio=null;
    }
    if(objectURL){URL.revokeObjectURL(objectURL);objectURL=''}
  }
  function play(text,options={}){
    stop();
    const key=serial, active=()=>key===serial;
    const legacyRate=Math.max(.5,Math.min(1.75,Number(options.rate)||1));
    const playbackRate=()=>options.grammar||options.headword||options.vocabExample?(window.BiyoriGrammarRate?.rate(options.rate)??legacyRate):legacyRate;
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
    const cancel=()=>fail('已停止朗读。','voice-canceled');
    text=String(text||'').trim();
    if(!text)return fail('当前没有可用的读音。');
    const fromWord=!!options.headword,fromExample=options.vocabExample===true;
    const scope=fromWord?'单词':'例句';
    const requested=Number.isSafeInteger(options.studyProsody)&&options.studyProsody>=0;
    const studyLevel=options.studyLevel??'N5';
    const study=requested&&(fromWord&&options.headword===studyLevel+':'+options.studyProsody?studyWord(options.headword,options.wordIdentity):
      fromExample&&!options.grammar?studyExample(options.studyProsody,text,studyLevel):null);
    const studyAccent=study&&fromWord?studyMap(studyLevel)?.words?.[studyRowID(studyLevel,options.studyProsody)]?.[3]:null;
    if(fromExample&&!study&&!exampleIndexReady())return fail('例句录音索引未加载，请刷新后重试。','example-index-unavailable');
    if(fromExample&&(fromWord||options.grammar))return fail('请分别播放单词和例句。');
    const clip=study||(fromWord?wordRecord(options.headword,options.wordIdentity):
      fromExample?exampleRecord(text):options.grammar?recorded(text):null);
    if(clip!=null){
      if(!Array.isArray(clip)||!(clip.length===3||fromExample&&clip.length===4&&clip[3]==='grammar-audio'))
        return fail('当前'+scope+'的录音索引无效。');
      const [pack,offset,bytes]=clip;
      const map=study?studyMap(studyLevel):fromWord?window.WordVoiceMap:fromExample?window.VocabExampleVoiceMap:window.GrammarVoiceMap;
      const directory=study?(studyLevel==='N5'?'n5-study-audio':studyLevel==='N2'?'n2-study-audio':'n43-study-audio'):fromWord?'word-audio':fromExample&&clip.length===3?'vocab-example-audio':'grammar-audio';
      const info=map.packs?.[pack];
      const [name,size]=Array.isArray(info)?info:[];
      if(!/^p[0-9]{3,}-[0-9a-f]{24}\.mp3$/.test(name||'')||
         ![pack,offset,bytes,size].every(Number.isSafeInteger)||pack<0||offset<0||bytes<=0||
         size>2097152||offset+bytes>size)return fail('当前'+scope+'的录音索引无效。');
      const end=offset+bytes-1;
      const controller=new AbortController();
      clipRequest=controller;
      const retry=()=>play(text,options);
      const abandon=fromWord?()=>fail('单词朗读未完成，请再播放。','word-voice-canceled'):
        fromExample?()=>fail('例句朗读已取消。','example-voice-canceled'):done;
      const showFailure=()=>{if(active()){
        if(study&&!started){
          // Original exact recording or normal device fallback, before any
          // sound starts. Never silently splice a second voice into a clip.
          if(fromExample&&!exampleRecord(text)&&exampleIndexReady())
            return play(options.fallbackText||text,{...options,studyProsody:null,vocabExample:false});
          return play(text,{...options,studyProsody:null});
        }
        // A recording error must never read a different voice instead.
        if(fromExample)return fail('AI 例句录音未能完整播放，请重试。','example-voice-error');
        clearTimeout(timer);
        message('AI '+scope+'录音暂时无法加载。',[['重试',retry],['取消',abandon]]);
      }};
      timer=setTimeout(()=>{controller.abort();showFailure()},15000);
      message('正在加载 AI '+scope+'录音…',[['取消',abandon]]);
      const remoteAsset=study&&studyLevel!=='N5'&&
        /^https:\/\/raw\.githubusercontent\.com\/ma5865366-stack\/doushi-biyori\/[0-9a-f]{40}\/(?:n43|n2)-study-audio\/$/.test(map.assetBase||'')&&
        map.assetBase.endsWith('/'+directory+'/')?map.assetBase:null;
      fetch((remoteAsset||'./'+directory+'/')+name,{headers:{Range:'bytes='+offset+'-'+end},signal:controller.signal})
       .then(async response=>{
         if(response.status===206){
           const wanted='bytes '+offset+'-'+end+'/'+size;
           const actual=response.headers.get('Content-Range');
           // Raw's Content-Range is not CORS exposed. Exact digest below
           // checks the returned clip as well as expected byte length.
           if(actual!==wanted&&!(remoteAsset&&actual===null))throw Error('range');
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
       }).then(async data=>{
         if(!active()||controller.signal.aborted)return;
         if(remoteAsset){
           const rowID=studyRowID(studyLevel,options.studyProsody);
           const expected=fromWord?map.words?.[rowID]?.[4]:map.sentences?.[rowID]?.[2];
           if(!/^[a-f0-9]{64}$/.test(expected||'')||!globalThis.crypto?.subtle)throw Error('missing published clip digest');
           const hash=new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',data));
           const hex=Array.from(hash,b=>b.toString(16).padStart(2,'0')).join('');
           if(hex!==expected)throw Error('incorrect published clip');
         }
         if(!active()||controller.signal.aborted)return;
         clearTimeout(timer);
         const expectedSeconds=fromExample||fromWord?recordedSeconds(data,fromWord):0;
         if((fromExample||fromWord)&&!expectedSeconds)return showFailure();
         objectURL=URL.createObjectURL(new Blob([data],{type:'audio/mpeg'}));
         audio=new Audio(objectURL);audio.playsInline=true;
         audio.defaultPlaybackRate=audio.playbackRate=playbackRate();
         audio.preservesPitch=true;
         if('webkitPreservesPitch' in audio)audio.webkitPreservesPitch=true;
         audio.onerror=showFailure;
         audio.onended=()=>{
           if(!active())return;
           // Refuse early EOF even if the decoder emits "ended" instead of
           // "error". Allow for decoder padding and coarse media clocks.
           if((fromExample||fromWord)&&(!started||!audio.ended||!Number.isFinite(audio.currentTime)||
             audio.currentTime+.12<expectedSeconds))return showFailure();
           done();
         };
         audio.onplaying=()=>{if(active()){playing();if(active())message(study?(fromWord?(Number.isInteger(studyAccent)?'AI 单词 · 东京式音调':'AI 单词 · 自然朗读'):'AI 例句 · 整句语调')+' · VOICEVOX Nemo / 女声1':
           'AI '+scope+'朗读 · VOICEVOX Nemo / 女声1',[['停止',abandon]])}};
         const attempt=()=>{if(active())audio.play()?.catch(e=>{
           if(!active())return;
           if(e.name==='NotAllowedError')message('点按播放 AI '+scope+'录音。',[['播放',attempt],['取消',abandon]]);
           else showFailure();
         })};
         attempt();
       }).catch(showFailure);
      return true;
    }
    // A verified kana reading is only for non-recorded fallback, not lookup.
    const spoken=fromExample&&typeof options.fallbackText==='string'&&options.fallbackText.trim()||text;
    const v=device();
    if(!v)return fail(unavailable,'device-voice-unavailable');
    try {
      utter=new window.SpeechSynthesisUtterance(spoken);
      utter.lang='ja-JP';utter.voice=v;utter.rate=playbackRate();
      utter.onstart=()=>{if(active()){playing();if(active())message('设备日语朗读')}};
      utter.onend=()=>started?done():fail('设备日语语音未开始播放，请重试。','device-voice-incomplete');
      utter.onerror=e=>{
        if(!active())return;
        if(e.error==='not-allowed' && utter){
          clearTimeout(timer);
          message('浏览器暂停了自动播放。',[['点按播放',()=>play(text,options),'resumeDeviceVoice'],['取消',cancel]]);
        }else fail('设备日语语音无法播放，请检查系统语音后重试。','device-voice-error');
      };
      timer=setTimeout(()=>fail('设备日语语音播放超时，请重试。','device-voice-timeout'),Math.max(15000,text.length*1800));
      window.speechSynthesis.speak(utter);
      return true;
    } catch{return fail(unavailable,'device-voice-unavailable')}
  }
  device(); // Ask the browser for its voice list; do not start speech or downloads.
  window.addEventListener('pagehide',stop);
  return Object.freeze({available,label,play,stop,reading,auto,settings,hasClip:text=>!!recorded(text),exampleIndexReady,hasExample:text=>exampleRecord(text)!==null,hasWord:(key,expected)=>!!wordRecord(key,expected),hasStudyWord:(key,expected)=>!!studyWord(key,expected),
    hasStudyExample:(id,text,level)=>!!studyExample(id,text,level),advancedWordKey});
})();
