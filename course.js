const $=s=>document.getElementById(s),app=$('app'),esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'),btn=(s,a,cls='')=>`<button class="${cls}" data-act="${esc(a)}">${s}</button>`,link=(s,to,c='btn')=>`<a class="${c}" href="#${to}">${s}</a>`,row=s=>'<div class="row">'+s+'</div>',grid=s=>'<div class="grid">'+s+'</div>',box=(name,s)=>'<section><h2>'+name+'</h2>'+s+'</section>',fold=(name,s,on=false)=>'<details '+(on?'open':'')+'><summary>'+name+'</summary><div>'+s+'</div></details>',ruby=(w,k,c='')=>`<ruby lang="ja" class="${c}">${esc(w)}<rt>${kana(k)===kana(w)?'':esc(k)}</rt></ruby>`,states=['未检测','基本掌握','稳定掌握','薄弱','需重学'],modes=['识别','接续','拼写','填空','造句'],priority=['vx','ix','ga','auto','trans','place','action','path','relative','node','u7916','u3604','u4779'],label=id=>by[id]?.name||wordBank[id]?.[0]||'专项',badge=id=>`<small class="t${state(id)}">● ${(history(id).some(l=>l.exerciseId||/^studio-context-/.test(l.kind))?window.BiyoriGrammarContext?.previous(id,'N'+by[id].ch[0])?.mastery:null)||states[state(id)]}</small>`
let fallbackVoice,playNum=0
function stop(){
 ++playNum; PagesVoice.stop()
 if(fallbackVoice){speechSynthesis.cancel();fallbackVoice=null}
 const a=$('audio');a.onended=a.onerror=null;a.n4Sentence=false;a.pause();a.hidden=true;$('soundbar').hidden=true
}
$('stop').onclick=stop
window.addEventListener('biyori:quietchange',event=>{
 if(event.detail?.enabled&&!$('audio').paused)stop();
})
function playWrittenSense(sense,sentence=false,slow=false,after){
 stop();const a=$('audio'),bar=$('soundbar'),msg=$('status'),n=playNum
 a.src=sentence?sense.sentence:sense.word;a.hidden=false;bar.hidden=false
 msg.textContent=sentence||!sense.native?'合成语音':'词库录音'
 a.defaultPlaybackRate=a.playbackRate=slow ? .68 : N4Audio.rate(sentence);a.preservesPitch=true
 a.onended=()=>{if(n===playNum)after?.()}
 a.onerror=()=>{if(n===playNum)msg.textContent='音频暂未载入，请重试。'}
 a.play().catch(()=>{if(n===playNum&&!a.error)msg.textContent='点播放重试。'})
}
// A spelling result confirms the target headword (including an accepted alternate reading).
// It is deliberately separate from the recognition card's optional word→sentence chain.
function playN4SpellingWord(id,sense,after){
 if(sense)return playWrittenSense(sense,false,false,after)
 return speak(wordBank[id][1],id,false,false,false,after,false,true)
}
function playN4Card(id,chain=db.s.auto!==false){return speak(wordBank[id][1],id,false,chain,false,undefined,false,true)}
function sayLocally(text,rate,after,grammar=false,headword,wordIdentity,voiceOptions={}){
 const n=playNum,host=$('status'); host.textContent='';$('soundbar').hidden=false
 return PagesVoice.play(text,{...voiceOptions,rate,host,grammar,headword,wordIdentity,onEnd(){
   if(n!==playNum)return
   $('soundbar').hidden=true;after?.()
 },onError(error,reason){if(n===playNum){host.textContent=error;$('soundbar').hidden=!error;voiceOptions.onError?.(error,reason)}}})
}
// Index vocabulary audio by the full printed sentence, not the headword or its kana.
function playN4Example(id,slow=false,after,options={}){
 stop()
 const i=+id.slice(1),[ja,,,parts]=N4Scenes[i]
 const rate=slow ? .68 : N4Audio.rate(true)
 const fallbackText=parts.map(([w,k])=>k||w).join('')
 // Missing index is an outage, not an invitation to download a local voice.
 const study=PagesVoice.hasStudyExample?.(i,ja,'N4')?{studyLevel:'N4',studyProsody:i}:{};
 if(!study.studyLevel&&!PagesVoice.hasExample?.(ja)&&PagesVoice.exampleIndexReady?.()!==false)return sayLocally(fallbackText,rate,after,false,undefined,undefined,options)
 return sayLocally(ja,rate,after,false,undefined,undefined,{...options,...study,vocabExample:true,fallbackText})
}
function playGrammarClip(text,rate=.9){
 stop();sayLocally(text,rate,undefined,true);return true
}
function speak(text,id,usage=false,sequence=false,skipGrammar=false,after,preferNative=false,studyProsody=false){
 if(usage&&id?.startsWith('b'))return playN4Example(id,false,after)
 if(!id&&!skipGrammar&&playGrammarClip(text))return
 stop();let n=playNum,a=$('audio'),msg=$('status');$('soundbar').hidden=false
 if(after)a.onended=()=>{if(n===playNum)after()}
 const play=(src,name)=>{msg.textContent=name;a.src=src;a.hidden=false;a.defaultPlaybackRate=a.playbackRate=window.BiyoriGrammarRate?.rate()??.9;a.preservesPitch=true;a.onerror=()=>msg.textContent='音频加载失败';a.play().catch(()=>{if(n===playNum)msg.textContent='点播放继续'})}
 if(id?.startsWith('b')){
  const headword='N4:'+id.slice(1),wordIdentity=four[+id.slice(1)].slice(0,2)
  const study=studyProsody&&PagesVoice.hasStudyWord?.(headword,wordIdentity)?{studyLevel:'N4',studyProsody:+id.slice(1)}:{};
  if(!preferNative&&(study.studyLevel||PagesVoice.hasWord?.(headword,wordIdentity))){
   return sayLocally(text,N4Audio.rate(),()=>{
    if(n===playNum)after?.()
    if(sequence&&n===playNum&&db.s.auto!==false&&!window.BiyoriQuiet?.enabled?.())speak(N4Scenes[+id.slice(1)][0],id,true,true)
   },false,headword,wordIdentity,study)
  }
  const [src,name]=N4Audio.file(id)
  if(!src){
   return sayLocally(text,N4Audio.rate(),()=>{
    if(n===playNum)after?.()
    if(sequence&&n===playNum&&db.s.auto!==false&&!window.BiyoriQuiet?.enabled?.())speak(N4Scenes[+id.slice(1)][0],id,true,true)
   })
  }
  // Keep the native audio element out of sight when playback succeeds. If
  // Safari needs an explicit gesture, display its controls instead.
  $('soundbar').hidden=true;a.hidden=true;a.src=src
  a.defaultPlaybackRate=a.playbackRate=N4Audio.rate();a.preservesPitch=true
  if(sequence){
   a.onended=()=>{if(n===playNum&&db.s.auto!==false&&!window.BiyoriQuiet?.enabled?.())speak(N4Scenes[+id.slice(1)][0],id,true,true)}
  }
  a.onerror=()=>{if(n===playNum){msg.textContent='音频没有载入，请重试。';$('soundbar').hidden=false}}
  a.play().catch(()=>{if(n!==playNum||a.error)return;msg.textContent=name+' · 点播放继续';a.hidden=false;$('soundbar').hidden=false})
  return
 }
 if(id?.startsWith('a')){
  const i=+id.slice(1),headword='N5:'+i,wordIdentity=bank[i].slice(0,2)
  if(!preferNative&&PagesVoice.hasWord?.(headword,wordIdentity))
   return sayLocally(text,window.BiyoriGrammarRate?.rate()??.9,after,false,headword,wordIdentity)
  if(bank[i][4])return play('n5sound/'+i+'.mp3','真人录音')
  return sayLocally(text,window.BiyoriGrammarRate?.rate()??.9,after)
 }
 return sayLocally(text,id?1:.9,after)
}
const roles={が:'主体或状态对象',は:'主题或对比',を:'动作对象',と:'共同者或列举',に:'目标或对象',には:'对象作话题',の:'限定后面的名词',へ:'方向',から:'来源或起点',まで:'终点',までに:'截止',か:'不确定或选择',も:'追加或强调',で:'场所或手段',より:'比较基准',や:'部分列举',しか:'仅有，呼应否定',ほど:'比较尺度',でも:'举例或让步'}
function role(e,t){
 if(t.star&&t.p&&e.id&&by[e.id].ch.startsWith('51'))return by[e.id].mean
 if(t.p==='に'&&/時$/.test(t.w))return '动作时间'
 if(t.p==='で')return sets.G.includes(t.w)?'交通手段':'动作场所'
 if(t.p==='に'&&[...sets.L,...sets.C,...sets.P,...sets.H].includes(t.w))return /^(いる|ある)$/.test(e.ts.at(-1).w)?'存在地点':'到达地点'
 if(t.p)return roles[t.p]||by[e.id].mean
 return t===e.ts.at(-1)?'句末谓语':t.s?'接续成分':t.c===0?'时间或名词成分':'修饰或连接'
}
const part=t=>t.star&&t.p&&!t.s
function sentence(e,blank=false,particle=part(e.focus)){
 return '<div lang="ja">'+e.ts.map((t,i)=>{
 if(/[。、]/.test(t.w))return t.w
 let c=i===e.ts.length-1?'green':/^(は|が|を|も)$/.test(t.p)?'purple':'blue'
 let hide=blank&&t.star
 return (hide&&!particle?'【　】':ruby(t.x,t.y,t.star&&!part(t)?'red':c))+'<span class="red">'+(hide&&particle?'【　】':t.p)+'</span>'
 }).join('')+e.ja.slice(-1)+'</div>'
}
const zh=e=>e.zh.replace(/[\[\]]/g,'')
function analysis(e){
 const text=zh(e),core=e.zh.replace(/\[.*?\]/g,'').replace(/^边/,'').replace(/^所以/,'')
 return box('精准识别主句',`<p>${text}</p>${core===text?'<small>已是核心信息，保留原句。</small>':'<p class="blue">'+e.zh.replace(/\[(.*?)\]/g,'<del>$1</del>')+'</p>'}<b class="green">${core}</b>`)+box('句子结构与助词',sentence(e)+'<div class="tree">'+e.ts.filter(t=>!/[。、]/.test(t.w)).map(t=>`<div class="node"><b class="${t===e.ts.at(-1)?'green':t.p?'purple':'blue'}">${t.x}</b><b class="red">${t.p}</b>　${role(e,t)} <small>${t.s?' · '+t.s+' 连接在 '+inf(t.w,t.f)+' 后':''}</small></div>`).join('')+'</div>')
}
function sample(e,detail=true){
 let ids=[...new Set(e.ts.filter(t=>!/[。、]/.test(t.w)).map(t=>t.id))]
 return '<div class="line">'+sentence(e)+'<p>'+zh(e)+'</p>'+row(btn('朗读','audio '+e.ja)+(detail?btn('拆句','tree '+e.id+' '+e.i):link(by[e.id].name,'learn/'+e.id))+ids.map(id=>link(wordBank[id][0]+' · '+tags[bucket(id)],'word/'+id,'gray')).join(' '))+'</div>'
}
const recommended=()=>{
 const recent=GrammarStudio.homeResume()?.level||[...db.log].reverse().find(l=>Object.hasOwn(by,l.id))?.id;
 const levels=recent==='4'||by[recent]?.ch?.[0]==='4'?['4','5']:['5','4'];
 return levels.flatMap(level=>globalThis.BiyoriGrammarPath?.path(list,level)||list.filter(p=>p.ch[0]===level)).find(a=>!db.g[a.id]?.born)?.id
}
function item(id){let a=by[id];return link(`<div class="row spread"><b>${a.name}</b>${badge(id)}</div><small>${a.mean}</small>`,'learn/'+id,'block')}

function resumeBar(){return db.resume&&by[db.resume.id]?row(btn('继续上次练习','resume','main')):''}
function map(){return GrammarHome.map()}
const variations=w=>{
 let c=pos(w),fs=c>0&&c<4?['','m','e','n','t','x','mx','k','o','u','c','f','r']:['','n','t','x']
 return grid(fs.map((f,i)=>{let tail=['f','u'].includes(f)?'る':'',u=c===0||c===5?!f?'d':f:f;return '<div class="block"><small>'+((fs.length===4?['肯定','否定','过去','过去否定']:['辞书','ます','て','否定','过去','过去否定','礼貌过去否定','可能','意志','被动','使役','使役被动','命令'])[i])+'</small><br>'+ruby(inf(w,u)+tail,inf(w,u,true)+tail,'green')+'</div>'}).join(''))
}
const shi=[['静か','静かだし','しずかだし','普通体肯定＋し'],['寒い','寒くなかったし','さむくなかったし','过去否定＋し'],['行く','行くし','いくし','普通体肯定＋し'],['学生','学生だし','がくせいだし','普通体肯定＋し'],['安い','安いし','やすいし','普通体肯定＋し']]
function rules(a,es){
 const chips=a.id==='u7916'?shi:[...new Map(es.map(({focus:t})=>[t.x+t.p,[t.w,t.x+t.p]])).values()].slice(0,4)
 return box(chips.length===1?'接续示例':'接续对照',`<p class="blue"><b>${a.rule}</b></p>`+grid(chips.map(([w,x])=>'<div class="block"><small>'+types[pos(w)]+' · '+w+'</small><br><b class="green jp">'+x+'</b></div>').join(''))+'<p class="orange">易错与辨析 · '+a.note+'</p>')+fold('前置基础与变形',row(link('助词','learn/ga')+link('活用表','forms')+link('イ形','learn/ipos')+link('ナ形','learn/nam'))+Array.from(new Set(es[0].ts.filter(t=>t.c>=1&&t.c<=5).map(t=>t.w))).map(w=>fold(w+' · '+types[pos(w)],variations(w))).join(''))
}
function contexts(a){
 let samples=shuffle(refs[a.id]||[]).sort((a,b)=>bucket(a.id)-bucket(b.id)).slice(0,5)
 if(!samples.length)return ''
 return box('关联词卡 · 搭配填空',samples.map(r=>row(link(wordBank[r.id][0]+' · '+tags[bucket(r.id)],'word/'+r.id)+btn(r.s.slice(0,r.p)+'【　】'+r.s.slice(r.p+1),'local '+a.id+' '+r.id))).join(''))
}
const localPrompt=r=>r.s.slice(0,r.p)+'【　】'+r.s.slice(r.p+1)
function localTask(id,wordId){
 const r=refs[id]?.find(r=>r.id===wordId)
 if(!r)return
 round=null
 const p=localPrompt(r)
 q={id,i:0,mode:'搭配',raw:p,ans:r.s[r.p],reading:r.s[r.p],e:null,step:r.s,wordId}
 app.innerHTML=box('补全原词卡 · '+by[id].mean,'<div lang="ja">'+p+'</div>'+wordBank[wordId][2]+input())+
 '<div id="feedback" aria-live="polite"></div>';hook();scrollTo(0,0)
}
function learn(a){
 // Merely opening a lesson in an older tab must never replace another
 // tab's active vocabulary group. Keep the lesson readable without writing.
 const stale=!currentUnion()
 if(!stale&&!db.g[a.id]?.read)save({...db,g:{...db.g,[a.id]:{...db.g[a.id],read:today()}}})
 const x=db.g[a.id]||{}
 let es=a.examples.slice().sort((b,c)=>rank(c,!!x.born)-rank(b,!!x.born)),h=history(a.id)
 app.innerHTML='<div class="gn-lesson">'+link('语法地图','map','gn-back')+(stale?'<p class="orange" role="alert">'+staleUnion+'</p>':'')+box('N'+a.ch[0]+' · '+a.ch.split(' ')[1],badge(a.id)+GrammarHome.focusBadge(a.id)+'<h1 class="red">'+a.name+'</h1><p>'+a.mean+'</p>'+GrammarHome.routeNote(a)+GrammarStudio.launch(a)+fold('单项练习与记录',row(btn(state(a.id)===2?'自主复测':'综合自测','start '+a.id,'main')+modes.map((m,i)=>btn(m,'quiz '+a.id+' '+i)).join(''))+'<small>'+modes.map(m=>m+' '+h.filter(l=>l.mode===m&&l.ok).length+'/'+h.filter(l=>l.mode===m).length).join('　')+(x.due?'　下次 '+x.due:'')+'</small>'))+rules(a,es)+SceneSingle.lesson(a)+contexts(a)+row(link('易混辨析','contrast')+link('今日任务','today'))+'</div>'
}
const exercise=(prompt,ans,reading)=>({prompt,ans,reading})
let q,round=null
function vocab(e){
 const api=globalThis.GrammarWordBank
 if(!api)return ''
 const words=api.forLegacy(e)
 return api.html(words,esc)||'<p class="mono">这题没有独立实义词提示。</p>'
}
function pad(){
 return fold('假名键盘','<div class="pad">'+Array.from('あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをんがぎぐげござじずぜぞだぢづでどばびぶべぼぱぴぷぺぽゃゅょっぁぃぅぇぉー⌫').map(k=>btn(k,'key '+k)).join('')+'</div>')
}
const input=()=>'<form id="form"><textarea required maxlength="240" id="answer" rows="2" autocorrect="off" autocapitalize="off" placeholder="输入日语、假名或罗马字"></textarea><div class="blue" id="converted"></div>'+row('<button class="main">检查答案</button><button type="button" data-act="convert">转假名</button>')+'</form>'+pad()
const testModes=['识别','接续','拼写','填空','造句','排序','阅读','辨析']
// All new single questions use the same content-derived IDs and answers as
// the main studio. Only exact historical retries go through historicalQuiz.
// A legacy numeric anchor remains in v1/v2 backups, never a scene identifier.
const SceneSingle=(()=>{
 const C=window.BiyoriGrammarContext
 const banks=new Map()
 const level=a=>'N'+a.ch[0]
 function bank(a){
  if(!banks.has(a.id))banks.set(a.id,C?.bank(a.id,level(a))||[])
  return banks.get(a.id)
 }
 const find=(a,key)=>bank(a).find(c=>c.key===key)
 const missing=()=>{app.innerHTML=box('没有载入这道题','<p role="alert">原记录已保留。请联网刷新，暂不改用其他题目。</p>'+link('返回语法地图','map'))}
 function locked(a){
  try{
   const ctx=JSON.parse(localStorage.getItem('biyori.grammar.studio.v1.'+a.id))?.ctx
   return C.valid(ctx,a.id)?ctx.deck:[]
  }catch{return []}
 }
 function intro(a){
  const avoid=new Set([...locked(a),db.resume?.exerciseId])
  const rows=bank(a).filter(c=>!avoid.has(c.key))
  // Prefer familiar material for the two examples. Never reveal a live
  // question in the lesson or inflate a preview into a correct answer.
  const recent=C?.recent(a.id)||[]
  const ordered=rows.slice().sort((x,y)=>recent.indexOf(y.key)-recent.indexOf(x.key))
  const chosen=[],seen=new Set()
  for(const c of ordered){
   if(seen.has(c.scene))continue
   seen.add(c.scene);chosen.push(c)
   if(chosen.length===2)break
  }
  return chosen
 }
 function sentence(c,blank){
  return GrammarStudio.contextSentence(c,blank?'<span class="red">【　】</span>':null,blank)
 }
 function sample(c,detail=true){
  const a=by[c.id]
  const links=detail?btn('拆句','sceneTree '+a.id+' '+c.key):link(esc(a.name),'learn/'+a.id)
  return '<div class="line"><small>'+esc(c.scene)+'</small>'+sentence(c)+'<p>'+esc(c.zh)+'</p>'+
   row(btn('朗读','contextSound '+a.id+' '+c.key)+links+lexemeLinks(c))+'</div>'
 }
 function lexemeLinks(c){
  return GrammarStudio.wordsFor(c).map(([w,k])=>{
   const ids=(lookup[w]||[]).filter(id=>kana(wordBank[id][1])===kana(k))
   return ids.length===1?link(esc(w)+' · '+tags[bucket(ids[0])],'word/'+ids[0],'gray'):''
  }).join('')
 }
 function analysis(c){
  const a=by[c.id],g=C.gap(c),h=g.head.length,t=h+g.answer.length
  let cursor=0
  const nodes=c.chunks.map((word,i)=>{
   const start=c.ja.indexOf(word,cursor),end=start+word.length
   if(start<0)return ''
   cursor=end
   const focus=start<t&&end>h,lo=Math.max(start,h),hi=Math.min(end,t)
   const surface=focus?esc(c.ja.slice(start,lo))+'<b class="red">'+esc(c.ja.slice(lo,hi))+'</b>'+esc(c.ja.slice(hi,end)):esc(word)
   const tip=focus?a.mean:i===c.chunks.length-1?'句末表达':word.endsWith('は')?'话题或对比':
    /(?:までに|から|より|には|まで|[がをとにへでのも])$/.test(word)?'留意词块末尾的助词':'联系前后词块理解'
   return '<div class="node"><span lang="ja" class="'+(focus?'red':i===c.chunks.length-1?'green':'blue')+'">'+surface+'</span>　'+esc(tip)+'</div>'
  }).join('')
  return box('精准识别主句','<small>'+esc(c.scene)+'</small><p>'+esc(c.zh)+'</p>'+sentence(c)+row(btn('朗读','contextSound '+a.id+' '+c.key)+lexemeLinks(c)))+
   box('句子结构与助词','<div class="tree">'+nodes+'</div><p class="blue">'+esc(a.rule)+'</p><p class="orange">'+esc(c.note||a.note)+'</p>')
 }
 function lesson(a){
  const rows=intro(a)
  if(!rows.length)return box('场景例句','<p role="alert">例句未载入，请联网刷新。</p>')
  if(currentUnion())for(const c of rows)C.seen(a.id,c.key)
  return box('场景例句',rows.map(c=>sample(c)).join(''))+analysis(rows[0])
 }
 // Vocabulary drill links still refer to the selected word. Match authentic
 // contextual chunks, not accidental substrings inside unrelated compounds.
 function related(id){
  const [word,k]=wordBank[id],out=[],seen=new Set()
  if(!word)return out
  const accepted=new Set([word])
  if(lex[word]&&kana(lex[word][0])===kana(k)&&[1,2,3,4,5].includes(pos(word))){
   for(const f of ['m','e','n','t','x','pol','mn','mt','mx','k','o','b','ad']){
    const s=inf(word,f)
    if(s&&!s.includes('ERROR'))accepted.add(s)
   }
  }
  const origins=new Set((indexes[id]||[]).map(e=>e.id))
  for(const a of list){
   if(!origins.has(a.id)&&!/[一-龥々ァ-ヶ]/.test(word))continue
   const avoid=new Set([...locked(a),db.resume?.exerciseId])
   for(const c of bank(a)){
    if(avoid.has(c.key)||seen.has(c.ja))continue
    if(!c.chunks.some(text=>accepted.has(text)||accepted.has(text.replace(/(?:から|まで|では|には|にも|です|だった|でした|[はがをとのにへでも])$/,''))))continue
    seen.add(c.ja);out.push(c)
    break
   }
  }
  return out
 }
 function pick(a,i){
  const recent=C.recent(a.id),protectedIds=locked(a)
  const used=round?.h||[],usedIds=new Set(used.map(l=>l.exerciseId))
  const scenes=new Set(used.map(l=>find(a,l.exerciseId)?.scene))
  let candidates=bank(a).filter(c=>!usedIds.has(c.key))
  if(i===5)candidates=candidates.filter(c=>c.chunks.length>=2&&new Set(c.chunks).size>=2)
  if(i===2)candidates=candidates.filter(c=>C.clean(C.gap(c,true)?.answer).length>=2)
  if(!candidates.length)return null
  const prefer=test=>{const better=candidates.filter(test);if(better.length)candidates=better}
  prefer(c=>!scenes.has(c.scene))
  // Keep the exact draft and original correction in the wrongbook. If the
  // other tab has reserved 6 cards, still allow all 5 different round slots.
  prefer(c=>c.key!==db.resume?.exerciseId)
  const answered=db.log.slice(-120).filter(l=>l.id===a.id&&l.exerciseId).map(l=>l.exerciseId)
  const pending=new Set(db.log.filter(l=>l.id===a.id&&l.ok===false&&!l.fixed).map(l=>l.exerciseId))
  prefer(c=>!pending.has(c.key))
  const recentAnswers=[...new Set(answered.reverse())]
  // Fresh prompts outrank seen models and an older answered prompt is only
  // recycled when the rest of this bank has also been attempted.
  prefer(c=>!recentAnswers.includes(c.key))
  if(candidates.every(c=>recentAnswers.includes(c.key))){
   const oldest=Math.max(...candidates.map(c=>recentAnswers.indexOf(c.key)))
   prefer(c=>recentAnswers.indexOf(c.key)===oldest)
  }
  prefer(c=>!protectedIds.includes(c.key))
  prefer(c=>!recent.includes(c.key))
  const mode=[0,1,3,1,4,2,0,5][i]
  const plan=C.plan(a.id,level(a),candidates,{modes:[mode],extra:0,varyProduction:true,affinity:GrammarStudio.contextAffinity})
  return plan&&find(a,plan.deck[mode])
 }
 function readings(c){return C.readingsFor?.(c)||GrammarStudio.readingPairs(c)}
 function spoken(c,g){
  if(!g)return c.ja
  let out='',p=g.head.length,stop=p+g.answer.length
  for(const [w,k,i] of C.readingsFor?.(c)||[]){
   if(!Number.isSafeInteger(i)||i<p||i+w.length>stop||c.ja.slice(i,i+w.length)!==w)continue
   out+=c.ja.slice(p,i)+k;p=i+w.length
  }
  return out+c.ja.slice(p,stop)
 }
 function hint(c,answer=c.ja,composition=false){
  const full=composition?window.BiyoriComposeWords?.get(c):null;
  const blocked=/^(私|わたし|わたくし|俺|おれ|僕|ぼく|は|が|を|に|へ|と|で|の|も|か|や|まで|から|です|でした|だ|だった|ます|ません|ください)$/;
  const checked=window.BiyoriContextHints?.select(c)||[];
  const seen=new Set();
  const list=full??(checked.length?checked.map(x=>x.a):GrammarStudio.wordsFor(c)).filter(([w,k])=>{
   if(blocked.test(w)||blocked.test(k)||!C.hintSafe(c,answer,w,k,readings(c)))return false;
   const key=w+'|'+k;if(seen.has(key))return false;seen.add(key);return true;
  });
  if(!list.length)return '<p>这题暂没有可用的配词。</p>';
  const mix=full??C.shuffle(list,c.key);
  if(!full&&mix.length>1&&mix.every((v,i)=>v===list[i]))mix.push(mix.shift());
  const tags=['名词','五段动词','一段动词','不规则动词','い形容词','な形容词','副词','接续词','连体词','请求表达'];
  return '<ul class="grammar-wordbank">'+mix.map(([w,k,z,kind])=>{
   const label=kind||(lex[w]&&kana(lex[w][0])===kana(k)?tags[pos(w)]:'');
   return '<li><span lang="ja" class="grammar-wordbank-kana">'+esc(k)+'</span><b lang="ja">'+esc(w)+'</b><small>'+esc(z)+(label?' · '+esc(label):'')+'</small></li>';
  }).join('')+'</ul>';
 }
 function task(a,i,c,seed){
  const mode=testModes[i],style=GrammarStudio.fixedStyle[a.id],fixed=style?'<small>本题用'+esc(style)+'</small>':''
  const intro='<p>'+esc(c.zh)+'</p>'
  let prompt='',ans='',choices,blank,chips
  if(i===0){
   prompt='<p>标出的部分在这里有什么作用？</p>'+sentence(c);ans=a.mean
   choices=GrammarStudio.contextMeanings(a,c).map(x=>[x,x===ans?a.rule:''])
  }else if(i<=3){
   // Spelling asks for the complete phrase. The bare particle is reserved
   // for a cloze / particle drill; do not silently grade a larger blank.
   blank=C.gap(c,i===2||i===1&&!C.isParticle(c.answer))
   ans=blank.answer
   const what=ans!==c.answer?'补全整个词组':C.isParticle(ans)?'只填助词或连接成分':'补全空缺的表达'
   prompt='<p>'+esc(what)+' · '+esc(a.mean.includes(c.answer)?'结合中文作答':a.mean)+'</p>'+fixed+sentence(c,blank)+intro
  }else if(i===4){
   ans=c.ja;prompt='<h2>'+esc(c.zh)+'</h2>'+fixed
  }else if(i===5){
   ans=c.ja;chips=C.shuffle(c.chunks,seed+'|'+c.key)
   if(C.clean(chips.join(''))===C.clean(c.ja))chips.push(chips.shift())
   prompt=esc(window.BiyoriGrammarOrder?.prompt(c)||'请按照原句顺序排列')+intro+'<div id="picked" class="jp"></div>'
  }else if(i===6){
   const contrast=window.BiyoriGrammarContrast?.question(a,c,seed)
   ans=contrast?.answer||c.zh
   prompt='<p>'+esc(contrast?.title||'读日语，选出最贴切的中文。')+'</p>'+sentence(c)
   if(contrast)choices=contrast.choices.map(x=>[x,''])
   else{
    const pool=C.shuffle(bank(a).filter(v=>v.key!==c.key),c.key+'-alt').slice(0,3)
    choices=C.shuffle([c,...pool],c.key+'-read').map(x=>[x.zh,''])
   }
  }else{
   const m=window.BiyoriGrammarContrast?.mixed(a,c,bank(a))||C.mixed(c,bank(a));ans=m.answer
   prompt='<p>'+esc(m.title)+'</p>'+(m.kind==='translate'?sentence(c):
    '<div lang="ja">'+esc(m.head??C.gap(c).head)+'<mark>'+esc(m.wrong||'　')+'</mark>'+esc(m.tail??C.gap(c).tail)+'</div>'+intro)
   choices=m.choices.map(x=>[x,''])
  }
  if(blank||i===4)prompt+=C.literalNotice?.(c,ans,blank?.head.length??0)||''
  return {prompt,mode,ans,choices,blank,chips,reading:blank?spoken(c,blank):ans}
 }
 function remember(){
  if(!q?.scene||q.done||db.resume?.exerciseId!==q.exerciseId||!currentUnion())return
  const resume={...db.resume,draft:($('answer')?.value||'').slice(0,240),picks:q.picks.slice(),hint:q.hint}
  try{saveUnion({...db,resume});db={...db,resume};globalThis.BiyoriResume?.mark('legacy',{id:q.id})}
  catch{$('feedback').textContent='暂未保存草稿，先前进度没有被覆盖。'}
 }
 function orderDraw(){
  $('picked').textContent=q.picks.map(n=>q.chips[n]).join('')
  for(const b of app.querySelectorAll('button[data-act^="pick "]'))b.disabled=q.picks.includes(+b.dataset.act.split(' ')[1])
 }
 function render(a,i,kind='',key='',resume=null){
  const id=a.id
  if(!C||!bank(a).length)return missing()
  const c=key?find(a,key):pick(a,i)
  if(!c)return missing()
  const seed=Number.isSafeInteger(resume?.seed)?resume.seed:Date.now()
  const d=task(a,i,c,seed),picks=resume?.picks
  const fresh=resume?.exerciseId===c.key?resume.fresh===true:!key&&!C.recent(id).includes(c.key)&&!db.log.some(l=>l.exerciseId===c.key)
  const state={id,i,idx:0,kind,exerciseId:c.key,seed,focusAligned:true,round:round||null,fresh,hint:!!resume?.hint,
   draft:typeof resume?.draft==='string'?resume.draft.slice(0,240):'',
   picks:d.chips&&Array.isArray(picks)&&picks.length<=d.chips.length&&new Set(picks).size===picks.length&&picks.every(v=>Number.isInteger(v)&&v>=0&&v<d.chips.length)?picks:[]}
  if(!save({...db,resume:state}))return
  q={...d,id,i:0,idx:0,e:c,scene:c,exerciseId:c.key,mode:testModes[i],kind,seed,fresh,hint:state.hint,picks:state.picks.slice(),
   raw:(i===0||i===6||i===7?c.ja:c.zh)+'｜'+testModes[i]}
  C.seen(id,c.key)
  const body=d.choices?grid(d.choices.map(([x],n)=>btn(esc(x),'pickone '+n)).join('')):
   d.chips?row(d.chips.map((x,n)=>btn(esc(x),'pick '+n)).join(''))+row(btn('重排','reset')+btn('提交排序','ordered','main')):
   ([3,4].includes(i)?'<section id="scene-hint" class="compose-reference" aria-label="词汇库"><b>词汇库</b>'+hint(c,d.ans,i===4)+'</section>':'')+input()
  app.innerHTML=row(link('结束练习','map','blue')+(round?'<small>第 '+(round.h.length+1)+' 题 · '+(round.limit===5?'加练 1 题':'先练 4 题')+'</small>':''))+
   box((kind==='mix'?'综合练习 · ':'')+q.mode,d.prompt+body)+'<div id="feedback" aria-live="polite"></div>'
  if($('answer'))$('answer').value=state.draft
  if(d.chips)orderDraw()
  hook();keepComposeDraft();globalThis.BiyoriResume?.mark('legacy',{id});scrollTo(0,0)
  return true
 }
 function verdict(val){
  const {choices,ans,id,scene:c,blank,mode}=q
  if(choices)return val===ans?'ok':'wrong'
  if(mode==='排序')return window.BiyoriGrammarOrder?.judge(c,val,{sort:true,readings:readings(c)})||
    (C.clean(val)===C.clean(c.ja)?'ok':'wrong')
  const input=/[0-9０-９]/u.test(val)?val:norm(val),fixed=!!GrammarStudio.fixedStyle[id]
  if(!C.clean(input))return 'empty'
  if(mode==='造句')return C.judge(c,input,{readings:readings(c),fixed,composition:true})
  if(C.isParticle(ans)&&({wa:'は',o:'を',e:'へ'})[val.trim().normalize('NFKC').toLowerCase()]===ans)return 'ok'
  const verdict=C.gapJudge(c,input,blank,{readings:readings(c),fixed:fixed&&id!=='there'})
  if(verdict==='ok'||verdict==='translation')return verdict
  if(C.readingMissing?.(c,ans))return 'unloaded'
  return 'wrong'
 }
 function submitAnswer(val){
  const {id,mode,scene:c,kind,ans,fresh,hint}=q,a=by[id],v=verdict(val)
  if(v==='unloaded'||v==='wrong'&&mode==='造句'&&C.readingMissing?.(c)){$('feedback').textContent='这题的注音未载入，未扣分。请刷新后再试。';return}
  const check=v==='compare'||v==='translation'
  if(v==='empty'||(mode==='造句'&&check&&(window.BiyoriGrammarEntry?.message(val,c.zh)||!/[ぁ-ゖァ-ヶ]/.test(norm(val))||C.clean(norm(val)).length<3))){
   $('feedback').textContent=v==='empty'?'请先输入答案。':'请用日语写出完整句子。';return
  }
  const ok=check?null:v==='ok',d=today(),independent=ok===true&&fresh&&!hint
  const readingNote=v==='wrong'&&mode==='造句'&&C.readingIssue?.(c,norm(val))
  const wrongSentence=v==='wrong'&&(mode==='造句'||q.blank)?(q.blank?q.blank.head+norm(val)+q.blank.tail:norm(val)):''
  const syntaxIssue=wrongSentence&&((mode==='造句'&&C.nounCopulaIssue?.(c,wrongSentence))||C.conditionalToIssue?.(c,wrongSentence)||C.existenceIssue?.(c,wrongSentence)||(mode==='造句'&&C.polarityIssue?.(c,wrongSentence)))
  const type=readingNote?'拼写':syntaxIssue?syntaxIssue.type:mode==='排序'?'语序':['识别','阅读','辨析'].includes(mode)?'辨义':
   C.isParticle(c.answer)&&id!=='there'?'助词':mode==='接续'?'接续':mode==='造句'?'造句':'拼写'
  const why=readingNote||syntaxIssue?readingNote||syntaxIssue.note:ok?'回答正确':v==='translation'?'意思相近，但目标句型不同。保留待核对，不计错。':
   check?'与参考不同，已保留待核对，不计错。':mode==='排序'?'对照语序：'+c.chunks.join(' → '):a.rule+'。'+(c.note||a.note)
  const event={source:'legacy',level:level(a),id,mode:mode==='阅读'?'日译中':mode,exerciseId:c.key,
   result:ok===true?'correct':ok===false?'incorrect':'self',ok,fresh,hint,repeat:!fresh,revealed:check,independent,errorType:ok===false?type:''}
  const w=independent?(['识别','阅读','辨析'].includes(mode)? .5 : 1):ok===false?1:0
  const entry={id,i:0,idx:0,kind,mode,exerciseId:c.key,d,time:Date.now(),ok,independent,fresh,hint,repeat:!fresh,revealed:check,
   focusAligned:true,raw:q.raw,val,ans,w,...(ok?{}:{why,err:id,type})}
  const log=db.log.map(l=>ok===true&&l.id===id&&l.exerciseId===c.key&&l.mode===mode&&!/^studio-/.test(l.kind)&&l.ok!==true&&!l.fixed?{...l,fixed:d}:l)
  const x={...db.g[id]}
  const unresolved=log.some(l=>l.id===id&&l.ok===false&&!l.fixed&&!l.wordId)
  if(ok===false||independent)schedule(x,ok,w,d)
  else if(ok&&x.fail&&!unresolved){x.fail=0;x.due=Study.plus(d,1);x.last=d}
  if(unresolved){x.fail=Math.max(1,x.fail||0);x.due=Study.plus(d,1)}
  log.push(entry)
  const next={...db,log,g:{...db.g,[id]:x}};delete next.resume
  if(!save(next))return
  q.done=true;q.val=val;finishComposeDraft()
  C.emit(event);globalThis.BiyoriResume?.clear('legacy')
  if(round){
   round.h.push({exerciseId:c.key,mode,ok,hint})
   if(ok===false||hint)round.limit=5
   if(round.h.length>=(round.limit||4))round.done=true
  }
  const title=check?'待核对 · 不计分':ok?independent?'独立答对了':hint?'提示后答对了':'已答对 · 熟悉语境':'需要订正'
  const feedback=box(title,'<p class="'+(ok?'green success':'orange')+'">'+esc(why)+'</p>'+
    (ok?'':'<p>你的答案　'+esc(val)+'</p>')+(ok||check||!q.blank?'':diff(val,/[一-龥]/.test(val)?ans:q.reading))+
    '<p class="green jp">参考　'+esc(ans)+'</p><b>'+esc(a.name)+'</b>　'+esc(a.mean)+
    row(btn('复制题目和答案','copy')+link('查看精讲','learn/'+id)+(ok===false?link('到错题本订正','wrong'):'')+
    btn(round?.done?'本轮完成':'下一题','next','main'))+'<div id="copytext"></div>')
  for(const el of app.querySelectorAll('button,textarea'))el.disabled=true
  $('feedback').innerHTML=feedback+analysis(c);$('feedback').scrollIntoView({block:'start'})
  if(!check)window.GrammarFeedback?.show(ok,$('feedback').querySelector('h2'))
 }
 function showHint(){
  if(!q?.scene||q.done||!$('scene-hint'))return
  q.hint=true;remember();keepComposeDraft()
  $('scene-hint').innerHTML=box('词汇库',hint(q.scene))
 }
 function chip(n,reset=false){
  if(q.done||!q.chips)return
  if(reset)q.picks=[]
  else if(Number.isInteger(n)&&n>=0&&n<q.chips.length&&!q.picks.includes(n))q.picks.push(n)
  orderDraw();$('feedback').textContent='';remember()
 }
 function ordered(){
  if(q.done)return
  if(q.picks.length!==q.chips.length){$('feedback').textContent='请先选完全部词块。';return}
  submit(q.picks.map(n=>q.chips[n]).join(''))
 }
 return {bank,intro,missing,find,sentence,lesson,analysis,sample,related,render,submitAnswer,remember,chip,ordered,showHint}
})()
function resumeQuiz(r=db.resume){
 if(!r||!Object.hasOwn(by,r.id)||!Number.isInteger(r.i)||r.i<0||r.i>7||!Number.isSafeInteger(r.idx)||!by[r.id].examples[r.idx])return false
 if(r.round&&(!Array.isArray(r.round.h)||r.round.h.length>=10||r.round.id!==r.id))return false
 if(r.exerciseId!==undefined){
  if(typeof r.exerciseId!=='string'||!SceneSingle.find(by[r.id],r.exerciseId))return false
  if(r.round&&(![4,5].includes(r.round.limit)||r.round.h.length>=r.round.limit||
    !r.round.h.every(l=>l&&typeof l.exerciseId==='string'&&SceneSingle.find(by[r.id],l.exerciseId))))return false
 }
 round=r.round||null
 return quiz(r.id,r.i,r.idx,r.kind,!r.focusAligned,r.exerciseId,r)
}
globalThis.resumeLegacy=resumeQuiz
function quiz(id,i,idx,kind='',legacy=false,exerciseId='',resume=null){
 stop()
 if(!Object.hasOwn(by,id)||!Number.isInteger(i)||i<0||i>7)return SceneSingle.missing()
 if(idx!=null&&!exerciseId)return historicalQuiz(id,i,idx,kind,legacy)
 return SceneSingle.render(by[id],i,kind,exerciseId,resume)
}
function historicalQuiz(id,i,idx,kind='',legacy=false){
 const a=by[id]
 if(!a?.examples[idx]||i>=6&&!Object.hasOwn(mixed,id))return SceneSingle.missing()
 let e=a.examples[idx],t=e.focus,ans=t.x+t.p,reading=t.y+t.p,prompt='',choices,extra='',step=[...new Set([t.w,inf(t.w,t.f),ans])].join(' → ')
 // Keep old saved prompts/retries intact. ～し has its own hand-authored
 // transformation exercise in modes 1–2; don't grade that against a sentence.
 const aligned=[1,2,3].includes(i)&&!(id==='u7916'&&i!==3)?GrammarStudio.drill(a,e):null
 legacy=!!(legacy&&aligned&&aligned.ans!==(part(t)?t.p:t.x))
 const drill=legacy?null:aligned
 if(i===0){prompt=sentence(e);ans=a.mean;choices=shuffle([a,...shuffle(list.filter(l=>l.ch===a.ch&&l.mean!==ans)).slice(0,3)]).map(l=>[l.mean,l.name+' · '+l.rule]);reading=ans}
 if(i===1||i===2){
 let target=a.name+' · '+a.mean
 if(id==='u7916'){let r=shi[(idx??(i===2?1:0))%shi.length];[ans,reading,target]=[r[1],r[2],r[3]];t={w:r[0],k:lex[r[0]][0],c:pos(r[0])};step=r[0]==='寒い'?'寒い → 寒くない → 寒くなかった → 寒くなかったし':t.w+' → '+ans;e=a.examples.find(v=>v.focus.x===ans)||e}
 prompt=ruby(t.w,t.k,'purple')+'<p>'+types[t.c]+' · '+target+'</p>'
 if(!drill&&id!=='u7916'){if(part(t)){ans=reading=t.p;prompt='<p>'+a.mean+' · 只填助词</p>'}else{ans=t.x;reading=t.y}prompt+=sentence(e,true)+zh(e)}
 }
 if(drill){
  ans=drill.ans;reading=drill.reading
  if(i===3)prompt=''
  else if(id==='u3096')prompt='<p>补全“计划”的表达，含连接成分</p>'
  else if(drill.particle)prompt='<p>'+a.mean+' · 只填助词</p>'
  else if(t.w===ans)prompt='<p>'+a.mean+' · 写出空缺的词</p>'
  if(drill.style)prompt+='<small>'+drill.style+'</small>'
  prompt+=sentence(drill.example,true,drill.particle)+zh(e)
  step=[...new Set([t.w,inf(t.w,t.f),drill.particle?t.x+ans:ans])].join(' → ')
 }
 if(!drill&&[3,6,7].includes(i)){
 if(part(t)){ans=t.p;reading=t.p}else{ans=t.x;reading=t.y}
 prompt=sentence(e,true)+(kind==='mix'?'':zh(e))
 }
 if(i===4){prompt='<small class="orange">'+'★'.repeat(Math.min(5,Math.ceil(e.ts.length/2)+(a.ch[0]==='4'?1:0)))+'</small><h2>'+zh(e)+'</h2>';ans=e.ja;reading=e.ts.map(v=>v.y+v.p).join('');extra=box('词汇库',vocab(e))}
 if(i===5){prompt='请按照原句顺序排列。<div id="picked" class="jp"></div>';ans=e.ja;reading=e.ts.map(v=>v.y+v.p).join('');extra=row(shuffle(e.ts.filter(v=>!/[。、]/.test(v.w))).map(v=>btn(v.x+v.p,'pick '+v.x+v.p)).join(''))+row(btn('重排','reset')+btn('提交排序','ordered','main'))}
 if([6,7].includes(i)){
 let [p,c]=mixed[id];prompt=p+sentence(e,true);choices=shuffle(c);[ans,reading]=[c[0][0],c[0][0]]
 }
 if(id==='u7916'&&(i===1||i===2))idx??=i===2?1:0
 if(!save({...db,resume:{id,i,idx:idx??e.i,kind,focusAligned:!legacy,round:round?{id:round.id,h:round.h,retry:round.retry}:null}}))return
 q={id,i:e.i,e,idx,drill,legacy,mode:testModes[i],kind,ans,reading,prompt,step,choices,picks:[],raw:zh(e)+'｜'+testModes[i]+' '+(i===1||i===2?t.w+' '+a.name:'')}
 app.innerHTML=row(link('结束练习','map','blue')+(round?'<small>第 '+(round.h.length+1)+' 题 · 本轮最多 10 题</small>':''))+box((kind==='mix'?'JLPT · ':'')+q.mode,prompt+(choices?grid(choices.map(([c],i)=>btn(c,'pickone '+i)).join('')):i===5?'':input())+extra)+'<div id="feedback" aria-live="polite"></div>'
 hook();keepComposeDraft();scrollTo(0,0);return true
}
const mixed={
 u6335:['試験は八時からです。駅から会場まで一時間かかります。',[['出なければ','赶不上，前项需表示如果不出发'],['出たから','已出门的原因与尚未赶上不符'],['出ながら','不能同时出门和赶不上']]],
 unlikely:['もう終電が出ました。連絡もありません。',[['来そうにない','从眼前迹象判断来不了'],['来るそうにない','样态接ます词干'],['来たそうだ','转述已到达的消息']]],
 yet:['昨日買いました。忙しくて、時間がありません。',[['読んでいない','まだ与未完成的否定搭配'],['読まなかったですた','过去礼貌形式错误'],['読むました','ます接词干']]],
 purpose:['お腹がすきました。これから店に行きます。',[['食べに','移动目的用ます词干＋に'],['食べるに','不能直接接辞书形'],['食べたに','た形不能在这里标目的']]]
}
function mixedQuiz(){
 round=null
 const done=db.log.filter(l=>l.kind==='mix'),avoid=new Set(done.slice(-10).map(l=>l.id))
 const pool=list.filter(a=>!avoid.has(a.id)&&SceneSingle.bank(a).length)
 if(!pool.length)return SceneSingle.missing()
 const candidates=shuffle(pool),preferred=candidates.filter(a=>db.g[a.id]?.born||db.g[a.id]?.read)
 const a=preferred[0]||candidates[0]
 return quiz(a.id,[6,5,7,0][done.length%4],null,'mix')
}
function hook(){
 if(!$('form'))return
 const form=$('form'),el=$('answer'),question=q
 form.onsubmit=ev=>{ev.preventDefault();Spelling.submit(el,()=>submit(el.value),()=>{$('feedback').textContent='请先确认日语输入法候选词。'})}
 el.oninput=()=>{$('converted').textContent=/[a-zａ-ｚ]/i.test(el.value)?convertInputKana(el.value):'';if(question===q){keepComposeDraft();if(q.scene)SceneSingle.remember()}}
 if(question.scene){Spelling.watch(form,'#answer',()=>{});return}
 if(question.mode==='造句')Spelling.watch(form,'#answer',()=>{
  if(q===question&&!question.done&&matches(question.e,norm(el.value))){
   submit(el.value,true)
  }
 })
}
function diff(s,ans){
 let a=norm(s),b=norm(ans),i=0,j=0
 while(i<a.length&&a[i]===b[i])i++
 while(j<Math.min(a.length,b.length)-i&&a.at(-1-j)===b.at(-1-j))j++
 return '<div class="jp">'+esc(a.slice(0,i))+'<mark>'+esc(a.slice(i,a.length-j)||'＿')+'</mark>'+esc(j?a.slice(-j):'')+'</div><span class="green">第 '+(i+1)+' 位起应为 '+esc(b.slice(i,b.length-j)||'（删去多余部分）')+'</span>'
}
function submit(val,automatic=false){
 if(!q||q.done)return
 if(!val.trim()){$('feedback').textContent='请先输入答案。';return}
 if(!currentUnion()){$('feedback').textContent=staleUnion;return}
 if(q.scene)return SceneSingle.submitAnswer(val)
 if(q.word)return scoreV(val);if(!q.wordId)delete db.resume
 let {e,mode,ans,reading,id,i,kind,choices}=q,a=by[id],d=today(),free=['造句','排序'].includes(mode)
 let res=free?assess(e,val):{ok:q.drill?q.drill.accepts(val):[ans,reading].some(x=>norm(x)===norm(val))}
 if(!free&&!res.ok){
 if(norm(val).includes('さむなかった')&&norm(val).replace('さむなかった','さむくなかった')===norm(reading))res={ok:false,err:'ix',type:'变形',why:'寒い去い后必须保留く，写成寒くなかった。'}

 for(let [bad,good,err,why] of oldErrors)if(val.includes(bad)&&norm(val.replace(bad,good))===norm(ans))res={ok:false,err,why,type:'变形'}
 if(ans.includes('なかった')&&norm(val)===norm(ans.replace('なかった','た')))res={ok:false,err:'vx',why:'原题要求过去否定，不能还原为肯定。',type:'语义'}
 }
 let {ok,why,err,type}=res,foreign=err&&err!==id
 if(ok===false){err??=id;why??=a.rule+'。'+a.note;type??=mode}
 const collocation=mode==='搭配'&&!!q.wordId
 let w=collocation&&ok?0:(mode==='识别'||choices?.length)?0.5:free?1.5:1
 let l={id,i,mode,d,focusAligned:!q.legacy,time:Date.now(),wordId:q.wordId,ok,why,err,type,ans,val,kind,raw:q.raw,w,idx:q.idx}
 let corrected=false
 if(collocation){
  const x={...db.g[id]}
  const log=db.log.map(prev=>{
   if(!ok||prev.ok!==false||prev.fixed||prev.id!==id||prev.err!==id||prev.mode!==mode||
      prev.wordId!==q.wordId||prev.raw!==q.raw||prev.ans!==ans||prev.exerciseId||prev.kind)return prev
   corrected=true;return {...prev,fixed:d}
  })
  // The model sentence is visible on the word card. A correct fill may
  // start a review, but doesn't advance an existing independent interval.
  if(!ok||!x.born)schedule(x,ok,w,d)
  else if(corrected&&!log.some(e=>e.id===id&&e.ok===false&&!e.fixed))x.fail=0
  if(!save({...db,g:{...db.g,[id]:x},log:[...log,l]}))return
 }else{
 if(type==='词汇'){let v=db.v[err]??={};v.miss=true;schedule(v,false,1)}
 if(ok!==null){
 if(!foreign){
 let x=db.g[id]??={}
 schedule(x,ok,w)
 if(ok)for(let prev of db.log)if(!prev.exerciseId&&prev.err===id&&prev.id===id&&prev.i===i&&prev.wordId===q.wordId&&prev.mode===mode&&prev.ans===ans&&!/^studio-/.test(prev.kind))prev.fixed=d
 }else if(type!=='词汇')schedule(db.g[err]??={},false,1)
 if(ok&&q.retry)q.retry.fixed=d
 }
 db.log.push(l)
 if(round){round.h.push({...l,ok:foreign?true:ok});if(ok===false&&!foreign)round.retry={i,mode,idx:q.idx,focusAligned:!q.legacy};if(round.h.length>=Math.min(10,size(round.h)))round.done=true}
 if(!save())return
 }
 q.done=true;q.val=val;finishComposeDraft()
 let score=collocation&&ok?(corrected?'原题订正正确':'对照练习 · 正确'):ok===null?'待批改':ok?(automatic?'✓ 通过 · 100':'通过 · 100'):foreign?'需订正 · 80':'需订正 · 50'
 let html=box(score,`<div class="${ok?'green success':'orange'}">${esc(why||'回答正确')}</div>`+(ok===false&&!choices&&!free?diff(val,/[一-龥]/.test(val)?ans:reading):'')+'<p class="green jp">'+esc(ans)+'</p><b>核心 · '+a.name+'</b>　'+a.mean+
 (free?row(['核心语法','旧知识','助词','变形','信息还原','词汇'].map((k,j)=>'<small>'+k+' '+(ok===null?'待核':ok?'✓':(type==='词汇'?j===5:type==='助词'?j===2:type==='语义'?j===4:j===3)?'需订正':foreign&&j===0?'未扣分':'—')+'</small>').join('')):'')+
 (choices?choices.map(([c,r])=>'<div class="'+(c===ans?'green':'gray')+'">'+c+' · '+r+'</div>').join(''):'')+
 row(btn('复制题目和答案','copy')+link('查看精讲','learn/'+id)+(q.wordId?
  (ok===false?btn('再练这一题','local '+id+' '+q.wordId,'main'):'')+
  link('返回词卡','word/'+q.wordId,ok===false?'btn':'btn main')+
  '<a class="btn" href="learning-center.html">今日小结</a>':
  btn(round?.done?'本轮完成':'下一题','next','main')))+'<div id="copytext"></div>')
 if(ok===false&&type!=='词汇')html+=box('修复这一步',esc(val)+' → '+esc(ans)+'<br>'+esc(q.step))+rules(by[err],by[err].examples)
 if(!q.wordId&&(free||!ok||kind==='mix'))html+=analysis(e)
 for(let el of app.querySelectorAll('button,textarea'))el.disabled=true
 $('feedback').innerHTML=html;$('feedback').scrollIntoView({block:'start'})
 if(automatic&&ok)Spelling.proceed($('feedback').querySelector('[data-act="next"]'))
}
function next(){
 if(round){
 if(round.done){round=null;if(location.hash==='#today')route();else location.hash='today';return}
 let n=round.h.length
 if(round.limit)return quiz(round.id,[1,2,3,4,0][n])
 if(round.retry&&n>=3){let r=round.retry;round.retry=null;return quiz(round.id,testModes.indexOf(r.mode),r.idx??r.i,'',!r.focusAligned)}
 return quiz(round.id,[1,2,4,3,4,2,1,4,3,4][n])
 }
 if(q.word)return dailyWord(q.kind)?nextV(q.kind):word(q.word)
 if(q.kind==='mix')return mixedQuiz()
 if(q.kind==='compose')return compose()
 
 quiz(q.id,testModes.indexOf(q.mode))
}
function keepComposeDraft(){
 if(location.hash!=='#compose'||q?.kind!=='compose'||q.done||!$('answer'))return
 const d={id:q.id,idx:q.scene?0:q.e.i,ja:q.e.ja,draft:$('answer').value.slice(0,240)}
 if(q.scene)Object.assign(d,{exerciseId:q.exerciseId,seed:q.seed,fresh:!!q.fresh,hint:!!q.hint})
 try{window.history.replaceState({...window.history.state,biyoriCompose:d},'')}catch{}
}
window.addEventListener('pagehide',keepComposeDraft)
function finishComposeDraft(){
 if(location.hash!=='#compose'||q?.kind!=='compose'||!window.history.state?.biyoriCompose)return
 const next={...window.history.state};delete next.biyoriCompose
 try{window.history.replaceState(next,'')}catch{}
}
function enterCompose(){
 const d=window.history.state?.biyoriCompose
 if(d&&Object.hasOwn(by,d.id)&&typeof d.draft==='string'&&d.draft.length<=240&&Number.isSafeInteger(d.idx)&&d.idx>=0){
  const a=by[d.id]
  if(d.exerciseId){
   const c=typeof d.exerciseId==='string'&&SceneSingle.find(a,d.exerciseId)
   if(c&&c.ja===d.ja)return quiz(d.id,4,null,'compose',false,d.exerciseId,{...d,i:4,idx:0,kind:'compose',focusAligned:true})
  }else if(a.examples[d.idx]?.ja===d.ja){
   if(quiz(d.id,4,d.idx,'compose')){$('answer').value=d.draft;keepComposeDraft()}return
  }
 }
 return compose()
}
function compose(){
 round=null
 const seen=new Set(db.log.slice(-12).map(l=>l.id))
 let pool=list.filter(a=>history(a.id).length&&SceneSingle.bank(a).length)
 if(!pool.length)pool=priority.map(id=>by[id]).filter(a=>SceneSingle.bank(a).length)
 const candidates=shuffle(pool),a=candidates.find(a=>!seen.has(a.id))||candidates[0]
 return a?quiz(a.id,4,null,'compose'):SceneSingle.missing()
}
const context={},refs={}
for(let [id,[w,k,m]] of Object.entries(wordBank)){
 if(id[0]==='w')continue
 let i=+id.slice(1),s=id[0]==='b'?four[i][3]:(scenes[i][2]+w+scenes[i][3]).replace(/<rt>.*?<\/rt>|<[^>]+>/g,'')
 const rel=[]
 for(let [gid,re] of [['suki',/が(?=好き)/],['gstate',/が(?=高い|安い|大きい|小さい|長い|短い|広い|狭い|強い|弱い|悪い|低い|多い|少ない|太い|細い|速い|早い|痛い)/],['tool',/(?:自転車|バス|エレベーター|飛行機|車|電車|カメラ|電話|ペン|箸|タクシー|ナイフ|日本語|英語|ステレオ)で/],['these',/^(この|その|あの|どの)(?=[一-龥ァ-ヶ])/],['become',/に(?=なる|なった)/],['relative',/(?:帰る|話す|食べる|読む|買った|行く|来る|住む)(?=場所|人|機会|時間|日|途中|店|家)/],['im',/(?:高い|低い|小さい|強い|赤い|楽しい|黒い|白い|大きい|長い|安い|甘い|古い|新しい)(?=[一-龥ァ-ヶ])/],['person',/に(?=電話する|渡す|聞く|貸す|あげる|頼む|教える)/],['place',/に(?=住んでいる|住む)/],['desu',/です。$/],['obj',/を(?=つける|もらう|つく|沸かす|迎える|踏む|投げる|手伝う|続ける|履く|積む|飾る|やる|磨く|並べる|焼く|締める|少し飲む|返す|閉める|貸す|戻す|持つ|引く|足す|切る|脱ぐ|かける|呼ぶ|押す|消す|弾く|借りる|建てる|拭く|乗り換える|送る|買|書|読|探|作|開け|食べ|見|聞|学|取|入れ|使|運|守|持|始め|調べ|出す|立て|待|する|洗|売|撮|選|切|着|置|飲|送|払|練習|教|覚|直|集め|育て|褒|止め|弾|拾|捨|忘|考|燃|消|貸|借|勉強)/],['path',/を(?=歩|渡|通|走)/],['ga',/が(?=止む|消える|質問する|吹く|降|鳴|来|泣|出|付|壊|起|増|咲|上が|下が|動|終わ|変わ|決ま|倒|残|飛|開|閉|集ま|入|光|揺|落|割れ|生え)/],['owner',/[一-龥ァ-ヶ]の(?=[一-龥ァ-ヶ])/],['action',/[学校会社家前町店海駅園山室森国外川]で(?=[一-龥])/],['dest',/に(?=通う|入る|上がる|戻る|集まる|寄る|行く|帰る|着く|来る|戻る|向かう)/],['wa',/^(?:この|その|あの)?[一-龥ァ-ヶー]+は/],['iru',/がいる/],['aru',/がある/],['nam',/急な|変な|好きな|静かな|大事な|安全な|簡単な|複雑な|危険な/],['want',/たい。$/],['with',/と(?=遊|会う|話す|旅行|暮らす)/],['time',/時に/],['please',/てください/],['neg',/ない。$/],['masu',/ます。$/]]){
 const hit=re.exec(s);if(!hit)continue
 let p=hit.index+hit[0].length-1
 if(gid==='these'||!['を','が','の','に','な','と','は','で'].includes(s[p])){rel.push(gid);continue}
 rel.push(gid);(refs[gid]??=[]).push({id,s,p,gid})
 }
 context[id]={s,rel}
}
function related(id){
 const items=SceneSingle.related(id).sort((a,b)=>Number(!!db.g[b.id]?.read)-Number(!!db.g[a.id]?.read)||state(b.id)-state(a.id))
 let seen=new Set(),primary=[],other=[]
 for(let e of items){
 if(seen.has(e.id)){other.push(e);continue}
 seen.add(e.id)
 if(db.g[e.id]?.read||db.g[e.id]?.born||(!primary.length&&by[e.id].ch[0]==='5'))primary.push(e);else other.push(e)
 }
 let rel=context[id]?.rel||[],err=db.log.filter(x=>x.err===id||x.ok===false&&(x.wordId?x.wordId===id:x.exerciseId?items.some(c=>c.key===x.exerciseId):by[x.id]?.examples[x.i]?.ts.some(t=>t.id===id)))
 return (rel.length?row(rel.map(gid=>link(label(gid)+' · '+states[state(gid)],'learn/'+gid)+(refs[gid]?.some(r=>r.id===id)?btn('搭配填空','local '+gid+' '+id):'')).join('')):'')+
 (items.length?box('词在句中 · '+items.length,primary.slice(0,4).map(e=>SceneSingle.sample(e,false)).join('')+fold('更多用法 · 含尚未学习的语法',primary.slice(4).concat(other).map(e=>SceneSingle.sample(e,false)).join(''))):'<small>暂未收录更多拆句。</small>')+
 (err.length?fold('相关错误 · '+err.length,err.slice().reverse().map(l=>'<p>'+esc(l.val)+'　'+esc(l.why||l.ans)+'</p>').join('')):'')
}
const courseAid=Spelling.wordPracticeAid('course',today)
const courseWordAid={...courseAid,expose(id){
 const ruby=app.querySelector('.big ruby');
 const reading=ruby?.querySelector('rt');
 watchCourseWord(id,id.startsWith('b')?$('n4Stage')?.querySelector('.n4Term .n4Kana'):reading?.textContent.trim()?reading:ruby)
}}
const courseWordDraft=(id,phase)=>Spelling.courseWordIdentity(db,id,phase)
let visibleCourseWord
function seeCourseWord(){
 const {id,head}=visibleCourseWord||{}
 if(!Spelling.wordAnswerVisible(head))return
 Spelling.liveWordHelp.expose(id)
 courseAid.expose(id)
 Spelling.markCourseWordDraft(id)
 if(id.startsWith('a'))Spelling.markN5ShelfWordDraft(+id.slice(1))
}
const courseWordObserver=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{
 if(entries.some(e=>e.isIntersecting&&e.target===visibleCourseWord?.head))seeCourseWord()
}):null
function watchCourseWord(id,head){
 courseWordObserver?.disconnect()
 visibleCourseWord=head?{id,head}:null
 if(!head)return
 courseWordObserver?.observe(head)
 seeCourseWord()
 requestAnimationFrame(seeCourseWord)
}
window.addEventListener('pageshow',seeCourseWord)
window.addEventListener('focus',seeCourseWord)
document.addEventListener('visibilitychange',seeCourseWord)
app.addEventListener('copy',seeCourseWord)
function n5SpellingWasHelped(id){
 if(!id.startsWith('a'))return false
 try{
  const p=JSON.parse(localStorage.getItem('n5.plan.v2')||'null')?.pos,n=Number(id.slice(1))
  return p?.spellDay===today()&&((p.id===n&&p.spellingAid===true)||
   (Array.isArray(p.spellHints)&&p.spellHints.length<=673&&p.spellHints.includes(n)))
 }catch{return false}
}
function word(id,study=false){
 if(study&&db.cursor!==id&&!save({...db,cursor:id}))return
 if(id.startsWith('b')){
  if(study)setN4StudyRoute(id)
  return N4View.browse(id,study)
 }
 window.BiyoriResume?.mark('n4-card',{id,phase:'card'})
 let [w,k,m]=wordBank[id],x=db.v[id],c=context[id]
 app.innerHTML=row(link('语法地图','map')+link('N4 词库','four')+'<a class="btn" href="n5.html">N5 词库</a>')+
 box(id[0]==='a'?'N5 · 搭配练习（单独排期）':'拓展 · '+tags[bucket(id)],'<div class="big">'+ruby(w,k,'purple')+'</div><h2>'+m+'</h2>'+row(btn(id[0]==='a'&&PagesVoice.hasWord?.('N5:'+id.slice(1),bank[+id.slice(1)])?'听单词':id[0]==='a'&&bank[+id.slice(1)][4]?'真人读音':'日语朗读','sound '+id)+(id[0]==='a'&&bank[+id.slice(1)][4]&&PagesVoice.hasWord?.('N5:'+id.slice(1),bank[+id.slice(1)])?btn('真人录音','n5native '+id):'')+btn('打字拼写','spell '+id)+btn('听写','dictate '+id))+(c?'<div class="line"><small>常用搭配与语境</small><div lang="ja">'+esc(c.s)+'</div>'+btn('朗读例句','wordScene '+id)+btn('慢速朗读','wordSceneSlow '+id)+'</div>':'')+(x?.due?'<small>下次复习 '+x.due+'</small>':''))+related(id)
 if(id.startsWith('a'))courseWordAid.expose(id)
 if(study&&db.s.auto!==false&&!window.BiyoriQuiet?.enabled?.())speak(k,id)
 scrollTo(0,0)
}
function vlist(){
 let a=order.filter(id=>db.v[id]?.due<=today()).sort((a,b)=>db.v[a].due.localeCompare(db.v[b].due))
 return {due:a,fresh:order.filter(id=>!db.v[id]?.born),count:order.filter(id=>db.v[id]?.born===today()).length}
}
// Restore the card/phase after reload without leaving a history entry per word.
const n4StudyPath='#four-study/'
function setN4StudyRoute(id,spelling=false){
 const path=n4StudyPath+id+(spelling?'/spell':'')
 if(location.hash===path)return
 if(location.hash.startsWith(n4StudyPath))window.history.replaceState(null,'',path)
 else window.history.pushState(null,'',path)
}
const canStudyN4=id=>order.includes(id)&&!db.n4Group?.ids.includes(id)&&!db.v[id]?.born
function nextV(kind,except){
 let {due,fresh,count}=vlist(),arr=(kind==='due'?due:fresh).filter(id=>!db.n4Group?.ids.includes(id))
 if(kind==='due'&&!stats().remain||kind!=='due'&&count>=db.s.newV||!arr.length){
  if(location.hash.startsWith(n4StudyPath))window.history.replaceState(null,'','#four')
  return fourPage()
 }
 let id=arr[(arr.indexOf(except)+1)%arr.length]
 if(kind==='due')spell(id,'due');else word(id,true)
}
function fourPage(){N4View.browse()}
function wordMatches(id,val){
 const [w,k]=wordBank[id],hear=q?.word===id&&['due','dictate'].includes(q.kind)
 if(id.startsWith('b'))return N4Groups.accepts(id,val,hear,q?.word===id?q.readingOnly:undefined)
 if(id.startsWith('a')){
  if(!hear){
   const reader=window.N5Reading,raw=wordBank[id][2],alt=bank[+id.slice(1)][3]
   return !!reader&&(reader.accepts(raw,w,val,k,alt)||!reader.copyable(raw,w,k,alt)&&norm(val)===kana(k))
  }
  return Spelling.acceptsN5(w,val,k,null)||norm(val)===kana(k)
 }
 return Spelling.accepts(w,val,k)||norm(val)===kana(k)
}
const dailyWord=kind=>kind==='due'||kind==='new'
function neutralWordReading(id,field,host){
 const [w,k,m]=wordBank[id]
 if(id[0]==='a'&&!window.N5Reading){
  host.textContent='读音判分尚未载入，本次不记分。请联网刷新后再作答。'
  return true
 }
 if(q?.word!==id||!q.readingOnly)return false
 return id[0]==='a'?(window.N5Reading.neutral(m,w,k,bank[+id.slice(1)][3],field,host)||
  Ten.readingFeedback(field,host,input=>/^[a-z'-]+$/i.test(input)&&norm(input)===kana(k))):N4Groups.readingNotice(id,field,host)
}
function spell(id,kind,resume=false){
 stop();let [w,k,m]=wordBank[id],hear=['due','dictate'].includes(kind)
 const clue=id[0]==='b'?N4Groups.clue(id):m
 const readingOnly=!hear&&(id[0]==='b'?N4Groups.needsReading(id):
   id[0]==='a'&&window.N5Reading?.copyable(clue,w,k,bank[+id.slice(1)][3]))
 q={word:id,kind,ans:k,raw:clue,readingOnly};const content=box(hear?'听写':readingOnly?'拼写读音':'拼写',
   `<h2>${hear?'听读音，写出假名或日语写法':esc(clue)}</h2>`+(hear?btn('重听','sound '+id):'')+
   (readingOnly?'<p id="wordReadingHelp">'+esc(Ten.readingInstruction)+'</p>':'')+(!hear&&id[0]==='b'?N4Groups.context(id):'')+input())+
   '<div id="feedback" aria-live="polite"></div>'
 if(id.startsWith('b')){
  if(kind==='new')setN4StudyRoute(id,true)
  N4View.practice(id,hear,content,kind==='new')
 }else app.innerHTML=content
 hook()
 const el=$('answer'),question=q,meta={id,phase:kind}
 if(readingOnly){
  el.placeholder=Ten.readingPlaceholder;el.setAttribute('aria-describedby','wordReadingHelp')
  el.setAttribute('aria-label','假名读音')
 }
 if(/^[ab]/.test(id))question.aid=courseWordAid.begin(id,kind,{resume})
 const revisit=resume&&['reload','back_forward'].includes(performance.getEntriesByType('navigation')[0]?.type)
 question.visibleAid=Spelling.liveWordHelp.begin('n4-spell',id,kind,{resume:revisit})
 if(!resume)window.BiyoriResume?.mark('n4-spell',meta)
 window.BiyoriResume?.pin('n4-spell',meta)
 const identity=courseWordDraft(id,kind)
 question.drop=window.BiyoriResume?.bind(el,'n4-spell',meta,identity,100,{
  ...courseWordAid.draftHints(question.aid,'n4-spell',identity),legacyIdentity:[id,kind,db.log.length]})
 if(courseWordAid.hinted(question.aid))question.drop?.refresh?.()
 if(hear&&!window.BiyoriQuiet?.enabled?.())speak(k,id,false,false,false,()=>{question.heard=true})
 Spelling.watch($('form'),'#answer',()=>{
  if(q!==question||question.done||!hear&&/^[ab]/.test(id)&&neutralWordReading(id,el,$('feedback'))||!wordMatches(id,el.value))return
  submit(el.value)
  if(question.done&&dailyWord(kind)&&!id.startsWith('b'))Spelling.proceed($('feedback').querySelector('[data-act="next"]'))
 })
}
function scoreV(val){
 const id=q.word,[w,k,m]=wordBank[id],ok=wordMatches(id,val),hear=['due','dictate'].includes(q.kind)
 if(hear&&!q.heard){$('feedback').textContent='还没播完读音，不记错。请重听后再作答。';return}
 if(!hear&&/^[ab]/.test(id)&&neutralWordReading(id,$('answer'),$('feedback')))return
 if(!ok&&Spelling.promptWordFormat($('answer'),$('feedback'),input=>wordMatches(id,input)))return
 if(!hear&&!ok&&id.startsWith('a')&&Spelling.promptN5NearWord(bank[+id.slice(1)],$('answer'),$('feedback'))){
  courseWordAid.note(q.aid);q.drop?.refresh?.();return
 }
 if(!hear&&!ok&&id.startsWith('b')&&Spelling.promptN4NearWord(id,$('answer'),$('feedback'))){courseWordAid.note(q.aid);q.drop?.refresh?.();return}
 if(hear&&!ok&&/^[ab]/.test(id)&&Spelling.promptHomophone((id[0]==='a'?'N5:':'N4:')+id.slice(1),wordBank[id],$('answer'),$('feedback')))return
 const sense=ok&&!hear&&AnswerSenses.resolved(w,k,val)
 const phase=hear?'dictation':'spelling',x={...db.v[id]},d=today()
 const hint=courseWordAid.hinted(q.aid)||Spelling.liveWordHelp.hinted(q.visibleAid)||!hear&&n5SpellingWasHelped(id)
 const isN4=id.startsWith('b'),retryN4=isN4&&!ok
 if(!ok)x.miss=true
 if(!db.n4Group?.ids.includes(id)){
  // Track the mistake without graduating a fresh word or clearing a due item.
  if(retryN4){x.n=0;x.fail=(x.fail||0)+1}
  else schedule(x,ok,1,d)
 }
 const exact=l=>l.err===id&&l.type==='词汇'&&!l.fixed&&(!l.phase||l.phase===phase)&&
   (!id.startsWith('a')||l.mode==='词汇'&&l.id===id)
 const corrected=ok&&id.startsWith('a')&&db.log.some(exact)
 const log=db.log.map(l=>ok&&exact(l)?{...l,fixed:d}:l)
 log.push({id,phase,mode:'词汇',type:'词汇',hint,...(q.readingOnly?{presentation:'read-spelling'}:{}),err:ok?null:id,raw:q.raw,val,ans:k,d,time:Date.now(),wordId:q.wordId,ok,why:ok?'读音正确':'读音应为 '+k})
 if(!save({...db,v:{...db.v,[id]:x},log}))return
 courseWordAid.done(q.aid)
 Spelling.liveWordHelp.done(q.visibleAid)
 q.drop?.()
 window.BiyoriResume?.unpin('n4-spell')
 if(ok)window.BiyoriResume?.clear('n4-spell',{id,phase:q.kind})
 q.done=true;$('answer').disabled=true;$('form').hidden=true
 if(isN4){
  const keyboard=$('form').nextElementSibling
  if(keyboard?.matches('details'))keyboard.hidden=true
  N4View.update();N4View.listings()
 }
 const rawReading=sense?sense.reading:Spelling.writtenReading(val,k,ok&&!hear),hira=BiyoriReadingDisplay.kana(rawReading);
 const shownReading=hira!==rawReading?'<span lang="ja" class="'+(ok?'green success':'red')+'">'+esc(w)+'（'+esc(hira)+'）</span>':ruby(w,rawReading,ok?'green success':'red');
 $('feedback').innerHTML=box(Ten.feedback(ok,ok?(corrected?'原题订正正确':hint?'提示后答对':hear?'听写通过':'拼写通过'):'拼错了 · 看看对应写法'),(!ok?diff(val,/[一-龯々]/.test(val)?w:k)+(retryN4?'<br>':''):'')+shownReading+'　'+(sense?sense.meaning:m)+
   (retryN4?'<p>本题还未通过，改对后再继续。</p>':'')+row(btn(retryN4?'重练这个词':'重练','repeatWord '+id+' '+q.kind,retryN4?'main':'')+
   link(dailyWord(q.kind)?'搭配与语法':'返回词卡','word/'+id,dailyWord(q.kind)?'btn':'btn main')+
   (dailyWord(q.kind)&&!retryN4?btn('下一词','next','main'):id[0]==='a'?'<a class="btn" href="n5.html">回到 N5</a>':'')))
 if(id.startsWith('a'))$('feedback').insertAdjacentHTML('beforeend',row(link('搭配练习错题','n5-errors')+
   link('今日任务','today')+'<a class="btn" href="learning-center.html">今日小结</a>')+'<p>搭配练习单独排期 · 下次复习 '+x.due+'</p>')
 if(sense){
  stop()
  const host=$('feedback')
  host.insertAdjacentHTML('beforeend','<p lang="ja">'+AnswerSenses.jp(sense)+'</p><small>'+AnswerSenses.credit(sense)+'</small>'+row('<button id="resultWordAudio">听本词</button><button id="resultExampleAudio">听完整例句</button><button id="resultSlowAudio">慢速 0.68×</button>'))
  $('resultWordAudio').onclick=()=>playWrittenSense(sense)
  $('resultExampleAudio').onclick=()=>playWrittenSense(sense,true)
  $('resultSlowAudio').onclick=()=>playWrittenSense(sense,true,true)
 }else if(isN4)$('feedback').insertAdjacentHTML('beforeend',row(btn('听完整例句','n4example '+id)+btn('慢速 0.68×','n4slow '+id)))
 if(isN4&&!hear&&val.trim()){
  const question=q,host=$('feedback');
  if(!sense)host.insertAdjacentHTML('beforeend',N4Groups.context(id,true));
  N4View.spellResultNotes(host,id,sense);
  const nextButton=ok&&dailyWord(q.kind)?host.querySelector('[data-act="next"]'):null;
  const after=nextButton?()=>{const at=playNum;Spelling.proceed(nextButton,()=>q===question&&at===playNum&&host.isConnected)}:undefined;
  if(window.BiyoriQuiet?.enabled?.())after?.();else playN4SpellingWord(id,sense,after);
 }else if(isN4&&ok&&dailyWord(q.kind)){
  const at=playNum;Spelling.proceed($('feedback').querySelector('[data-act="next"]'),()=>playNum===at)
 }
}
// The shared N5 word card is not an N4 daily word. Open the actual
// prompt (never the answer card), rechecking the live queue on entry.
function linkedN5(tab,id,phase){
 const {due,pending}=Study.linked(db,today()),match=r=>'a'+r.id===id
 const retry=tab==='n5-retry',item=retry?pending.find(r=>match(r)&&r.phase===phase):due.find(match)
 if(!item||!retry&&!stats().remain)return retry?mistakes(false,true):todayPage()
 spell(id,item.phase==='dictation'?'dictate':'manual')
}
function todayPage(){
 const linked=Study.linked(db,today())
 let s=stats(),id=recommended(),due=list.filter(a=>db.g[a.id]?.due<=today()).sort((a,b)=>db.g[a.id].due.localeCompare(db.g[b.id].due)),minutes=Math.floor((read('biyori.minutes.1')[today()]||0)/60)
 app.innerHTML=resumeBar()+'<h1>今日学习</h1>'+box(db.s.goal+' · '+db.s.date.slice(0,7),'<p>学习页面前台时长 '+minutes+' / '+db.s.minutes+' 分钟</p>'+grid('<a class="block" href="n5.html">N5 新词　'+Object.values(r5).filter(x=>x.date===today()).length+' / '+s.goal+'</a>'+link('N4 新词　'+vlist().count+' / '+s.goalV,'four','block')+link('新语法　'+s.newG+' / '+s.goalG,'map','block')+link('薄弱语法　'+s.weak,'wrong','block'))+row((id&&s.newG<s.goalG?link('学下一项语法','learn/'+id,'btn main'):'')+link('设置与备份','plan')))+box('到期复习 · 今日还可安排 '+s.remain+' 项',row('到期单词 '+s.dueV+'（同词去重）· 语法 '+due.length)+
 row('<a class="btn" href="n5.html?review=due">N5 普通 '+s.due5+'</a>'+link('N4 '+vlist().due.length,'four-due'))+
 (linked.cards.length||linked.pending.length?row('N5 搭配练习 · 单独排期'+
   (linked.due.length&&s.remain?link('到期 '+linked.due.length+' 词','n5-due/a'+linked.due[0].id,'btn main'):'到期 '+linked.due.length+' 词')+
   link('待订正 '+linked.pending.length+' 题','n5-errors')):'')+grid(due.slice(0,s.remain).map(a=>btn(a.name,'start '+a.id)).join('')))+progress()
}
function progress(){
 let left=Math.ceil((Date.parse(db.s.date)-Date.parse(today()))/86400000)
 let out='',g=0,v=0
 for(let n=5;n>=2;n--){
 let a=list.filter(x=>x.ch[0]==n),studied=a.filter(x=>db.g[x.id]?.born).length,h=db.log.filter(l=>l.ok!==null&&a.some(x=>x.id===l.id)),stable=a.filter(x=>state(x.id)===2).length
 let cards=n===5?Object.values(p5.cards||{}):n===4?order.map(id=>db.v[id]).filter(x=>x?.born):[],count=n===5?Object.keys(r5).length:cards.length,total=n===5?bank.length:n===4?four.length:0
 if(n<4){
  const lane='n'+n
  out+='<div class="line"><b>N'+n+'</b>'+row('<a class="btn" href="advanced.html?level='+lane+'">查看词汇进度</a><a class="btn" href="grammar-n32.html#'+lane+'">查看语法进度</a>')+'</div>'
  continue
 }
 let tested=n===5?cards.flatMap(x=>[x.s,x.q]).filter(s=>[1,2,3].includes(s)).map(s=>s===1):db.log.filter(l=>l.mode==='词汇'&&l.id.startsWith('b')).map(l=>l.ok)
 let pct=a=>a.length?Math.round(a.filter(Boolean).length*100/a.length)+'%':'—'
 out+=`<div class="line"><b>N${n}</b><p>词汇　${count+' / '+total+'　通过 '+pct(tested)+'　稳定 '+pct(Array.from({length:total},(_,i)=>cards[i]?.n>=3))}</p><p>语法　${studied+' / '+a.length+'　通过 '+pct(h.map(l=>l.ok))+'　稳定 '+Math.round(stable*100/a.length)+'%'}</p></div>`
 if(n>=+db.s.goal[1]){g+=a.length-studied;v+=total-count}
 }
 return box('备考进度 · '+db.s.goal,(left>0?'距计划日期 '+left+' 天。已收录基础库剩余 '+v+' 词、'+g+' 项语法，平均每天 '+Math.ceil(v/left)+' 词、'+Math.ceil(g/left)+' 项。':'已到计划日期，请更新。')+'<p><small>首次练习 / 总量 · 测试通过率 · 稳定率。N5 按最近拼写及语境结果，词汇稳定按连续复习阶段 ≥3 估算。N3、N2 进度单独保存，不计入基础库。</small></p>'+out)
}
// A wrong card displays its exercise kind, not the diagnostic category.
const grammarMistakeModes=new Set([...testModes,'日译中','纠错']);
function mistakeTitle(l){
 if(l.ok===null)return '待核对';
 if(l.mode==='词汇'&&l.id?.startsWith('a'))return 'N5 搭配练习 · '+(l.phase==='dictation'?'听写':l.phase==='spelling'?'拼写':'词汇')+' · '+label(l.id);
 const mode=Object.hasOwn(by,l.id)&&grammarMistakeModes.has(l.mode)?l.mode:l.type||l.mode||'错题';
 return mode+' · '+label(l.err||l.id);
}
function mistakes(n4Only=false,linkedOnly=false){
 n4Only ||= location.hash.startsWith('#four-errors/')
 const ls=db.log.filter(l=>!l.ok&&(!n4Only||l.mode==='词汇'&&order.includes(l.id))&&
   (!linkedOnly||l.mode==='词汇'&&l.id?.startsWith('a')&&Object.hasOwn(wordBank,l.id))).reverse()
 app.innerHTML=(linkedOnly?'<h1>N5 搭配练习错题</h1>'+row(link('今日任务','today')+'<a class="btn" href="n5.html">N5 普通词库</a>'):n4Only?'<h1>N4 错题本</h1>'+row('<a class="btn" href="learning-center.html">今日小结</a>'+link('返回词库','four')+link('全部错题','wrong')):'<h1>错题与待批改</h1>'+row(link('今日任务','today')+'<a class="btn" href="n5.html">N5 复习</a>')+grid(list.filter(a=>state(a.id)>2).map(a=>item(a.id)).join('')))+
 (ls.length?ls.map(l=>{
 let a=by[l.err],x=a?db.g[l.err]:db.v[l.err]
 return box(esc(mistakeTitle(l)),`<small>${l.d} · ${l.mode}　${l.fixed?'已订正 '+l.fixed:l.ok===null?'暂不计分':'错 '+ls.filter(y=>y.err===l.err).length+' 次　下次 '+(x?.due||'专项复测')}</small><p>${esc(l.raw)}</p><b class="orange">${esc(l.val)}</b><p class="green">参考　${esc(l.ans)}</p>${esc(l.why)}`+row(btn('原题复测','retry '+db.log.indexOf(l))+btn('复制','log '+db.log.indexOf(l))+(a?link('专项精讲','learn/'+a.id):wordBank[l.err]?link('复习词汇','word/'+l.err):'')))
 }).join(''):box('尚无错题','完成练习后在这里查看错因。'))+'<div id="copytext"></div>'
}
const fields={newV:'N4 每日新词',newG:'每日新语法',minutes:'每日分钟',cap:'每日复习上限',known:'熟词偏好 %',review:'近期与复习 %'}
// Read only explicitly named study roots. Missing/empty modules in old or
// new backups never erase progress already on this browser.
const legacyBackupKeys=[key,n5,'biyori.n5.v1','n5.plan.v2','doushi-biyori-v1','shogatsu-40-v1','sentence-hearing-v1','biyori-spelling-13','biyori.minutes.1','biyori-auto-next','doushi-voice-setting','doushi-audio-path-1']
const advancedBackup='biyori.advanced.v1',n32Backup='doushi-biyori:grammar-n32:standalone:1',groupBackup='doushi.grammarGroup.v1',groupLevelBackup=groupBackup+'.level'
const keys=[...legacyBackupKeys,advancedBackup,n32Backup,groupBackup,groupLevelBackup]
function snapshot(){return {version:2,app:'biyori',data:Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)]))}}
function check(x){if(!x)throw Error('数据格式不符')}
const dateOK=x=>typeof x==='string'&&/^\d{4}-\d\d-\d\d$/.test(x)&&Study.plus(x,0)===x
function validSettings(s){
 check(Object.keys(fields).every(k=>Number.isInteger(s[k])&&s[k]>=(['known','review'].includes(k)?0:1)&&s[k]<=2000)&&s.known+s.review<=100&&s.newV<=637&&s.newG<=list.length&&/^N[2345]$/.test(s.goal)&&dateOK(s.date)&&s.gap.length===5&&s.gap.every((v,i)=>Number.isInteger(v)&&v>(s.gap[i-1]||0)&&v<=365))
}
const backupLevels=['N5','N4','N3','N2']
const backupObject=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)
const backupInteger=(v,max,min=0)=>Number.isSafeInteger(v)&&v>=min&&v<=max
const safeBackupParse=raw=>JSON.parse(raw,(k,v)=>{check(!['__proto__','constructor','prototype'].includes(k));return v})
const backupMap=(x,n,test)=>backupObject(x)&&Object.keys(x).length<=n&&Object.entries(x).every(([id,v])=>test(id,v))
const backupArray=(x,n,test)=>Array.isArray(x)&&x.length<=n&&x.every(test)&&new Set(x).size===x.length
// Match the pinned N3/N2 catalog chapter lengths; reject IDs the player
// would reject, rather than writing a file that freezes that section.
const sharedConceptRows=['N2-03-03','N2-04-04','N2-08-08','N2-10-06']
const backupGrammarWidths={N3:[17,12,14,11,14,13,18,14,21,14],N2:[17,15,14,15,15,12,15,18,12,16,14,13,22]}
function backupGrammarId(id,level){
 if(typeof id!=='string')return false
 const m=/^(N[23])-(\d\d)-(\d\d)$/.exec(id)
 return !!m&&(!level||m[1]===level)&&backupInteger(+m[3],backupGrammarWidths[m[1]][+m[2]-1],1)
}
function validN32Backup(t){
 const stamp=x=>backupInteger(x,99999999999999)
 return t.schema===1&&t.library==='biyori-n32'&&
  backupMap(t.marks,346,(id,v)=>backupGrammarId(id)&&!sharedConceptRows.includes(id)&&backupObject(v)&&backupInteger(v.s,4)&&stamp(v.at)&&stamp(v.due))&&
  backupMap(t.last,2,(id,v)=>backupLevels.slice(2).includes(id)&&backupObject(v)&&backupGrammarId(v.id,id)&&stamp(v.at))&&
  backupMap(t.drills,29,(id,v)=>/^mix-(?:0[1-9]|1\d|2\d)$/.test(id)&&backupObject(v)&&backupInteger(v.n,99999999)&&backupInteger(v.bad,v.n)&&typeof v.ok==='boolean'&&stamp(v.at))
}
function validGroupBackup(t){
 const stages=['learn','fill','compose','exam','review','done'],graded=['ok','wrong','skipped','self-ok','self-wrong'];
 const row=(id,level)=>level==='N3'||level==='N2'?backupGrammarId(id,level):Object.hasOwn(by,id)&&by[id].ch[0]===level[1];
 const short=s=>typeof s==='string'&&s.length<=256;
 const task=(id,n)=>typeof id==='string'&&/^(?:fill|compose|exam):\d$/.test(id)&&+id.at(-1)<(id.startsWith('exam')?3:n);
 return t.v===1&&(t.last===undefined||backupLevels.includes(t.last))&&
  backupMap(t.levels,4,(level,v)=>backupLevels.includes(level)&&backupObject(v)&&row(v.selected,level)&&typeof v.active==='boolean'&&
   backupMap(v.runs,25,(id,r)=>backupObject(r)&&backupArray(r.ids,10,x=>row(x,level))&&r.ids[0]===id&&
    stages.includes(r.stage)&&backupInteger(r.i,r.stage==='exam'?2:r.ids.length-1)&&
    backupMap(r.wrong,23,(qid,count)=>task(qid,r.ids.length)&&backupInteger(count,99999999,1))&&
    backupMap(r.first,23,(qid,value)=>task(qid,r.ids.length)&&graded.includes(value))&&
    backupArray(r.queue,23,qid=>task(qid,r.ids.length))&&short(r.draft)&&(r.pick===null||backupInteger(r.pick,24))&&
    backupArray(r.order,25,i=>backupInteger(i,24))&&(r.result===null||backupObject(r.result)&&[...graded,'self'].includes(r.result.verdict))&&
    backupInteger(r.reviewTotal,23)&&(r.stage!=='review'||r.queue.length>0)))
}
const advancedDeckSize=3389
function validAdvancedBackup(t){
 const validId=i=>backupInteger(i,advancedDeckSize-1)
 const readyId=i=>validId(i)&&i!==1209&&i!==2706
 const idMap=(x,fn)=>backupMap(x,advancedDeckSize,(k,v)=>String(+k)===k&&readyId(+k)&&fn(v))
 const stages=['study','meaning','reverse','spelling','recall','dictation','context'],slots={active:['group','daily'],drill:['single','errors'],review:['review']}
 function round(r,slot){
  if(r===null)return true;
  if(!backupObject(r)||!slots[slot].includes(r.kind)||!stages.includes(r.phase)||
    !['ids','queue','audio','examples','missed'].every(k=>backupArray(r[k],advancedDeckSize,readyId))||!r.queue.length)return false;
  const all=new Set(r.ids)
  return ['queue','audio','examples','missed'].every(k=>r[k].every(i=>all.has(i)))
 }
 const lane=v=>backupObject(v)&&backupInteger(v.size,100,1)&&backupInteger(v.goal,advancedDeckSize,1)&&validId(v.last)&&
  (v.scope===null||backupInteger(v.scope,advancedDeckSize))&&Object.keys(slots).every(k=>round(v[k],k));
 return t.ver===1&&lane(t)&&[.7,.8,.9,1,1.1].includes(t.speed)&&['auto','trans','chain'].every(k=>typeof t[k]==='boolean')&&
  idMap(t.seen,dateOK)&&idMap(t.cards,x=>backupObject(x)&&dateOK(x.due)&&dateOK(x.last)&&backupInteger(x.streak,5))&&
  idMap(t.notes,x=>backupMap(x,7,(k,v)=>stages.includes(k)&&backupObject(v)&&backupInteger(v.count,Number.MAX_SAFE_INTEGER,1)&&typeof v.last==='string'&&v.last.length<=180&&typeof v.corrected==='boolean'&&dateOK(v.date)))&&
  (t.lanes===undefined||backupMap(t.lanes,3,(k,v)=>['n3','n2','other'].includes(k)&&lane(v)))
}
function validate(p){
 check(backupObject(p)&&[1,2].includes(p.version)&&p.app==='biyori'&&backupObject(p.data))
 const allowed=p.version===1?legacyBackupKeys:keys, entries=Object.keys(p.data)
 check(entries.length>0&&entries.every(k=>allowed.includes(k)))
 for(let k of entries){
  const raw=p.data[k],i=legacyBackupKeys.indexOf(k)
  check(raw===null||typeof raw==='string');if(raw===null)continue
  if(k===groupLevelBackup){check(backupLevels.includes(raw));continue}
  if(i>=9){check(/^[a-zA-Z0-9._-]{0,40}$/.test(raw));continue}
  const t=safeBackupParse(raw);check(backupObject(t))
  if(k===n32Backup){check(validN32Backup(t));continue}
  if(k===groupBackup){check(validGroupBackup(t));continue}
  if(k===advancedBackup){check(validAdvancedBackup(t));continue}
  if(i===0){
   N4Groups.validate(t);validSettings(t.s);if(t.resume){let r=t.resume;check(Object.hasOwn(by,r.id)&&Number.isInteger(r.i)&&r.i>=0&&r.i<=7&&Number.isInteger(r.idx)&&by[r.id].examples[r.idx]&&(!r.round||(Array.isArray(r.round.h)&&r.round.h.length<10&&r.round.id===r.id)))};for(let [id,x] of [...Object.entries(t.g),...Object.entries(t.v)])check((Object.hasOwn(by,id)||Object.hasOwn(wordBank,id))&&x&&(!x.due||dateOK(x.due))&&(!x.born||dateOK(x.born))&&(!x.n||Number.isFinite(x.n)))
   check(Array.isArray(t.log)&&t.log.every(l=>dateOK(l.d)&&Number.isSafeInteger(l.time)&&[null,true,false].includes(l.ok)&&typeof l.val==='string'&&typeof l.ans==='string'&&(!l.err||Object.hasOwn(by,l.err)||Object.hasOwn(wordBank,l.err))&&(!l.fixed||dateOK(l.fixed))&&(!l.type||/^[一-龥]+$/.test(l.type))&&(((testModes.includes(l.mode)||l.mode==='搭配'&&refs[l.id]?.some(r=>r.id===l.wordId))&&by[l.id]?.examples[l.i])||(l.mode==='词汇'&&Object.hasOwn(wordBank,l.id)))))
  }else{
   check(!/[<>]/.test(raw))
   if(i===1)Study.load(t)
   if(i===2)check(Object.entries(t).every(([id,v])=>bank[id]&&[1,2].includes(v.s)&&dateOK(v.date)))
   if(i===3)check(t.prefs&&t.pos&&Array.isArray(t.pos.round)&&t.pos.round.every(j=>bank[j])&&Number.isInteger(t.pos.id))
   if(i===4)check(t.version===1&&t.session&&words[t.session.list[t.session.idx]]&&[t.known,t.again,t.stars,t.session.list].every(a=>Array.isArray(a)&&a.every(j=>Number.isInteger(j)&&words[j]))&&Array.isArray(t.mistakes)&&t.practice)
   if(i===5)check([t.known,t.star,t.again,t.miss].every(Array.isArray)&&Number.isInteger(t.i))
   if(i===8)check(Object.entries(t).every(([d,v])=>dateOK(d)&&Number.isFinite(v)))
  }
 }
 return p
}
function backupRatings(a,b){
 const graded=new Map()
 // When old files already contain duplicates, prefer the saved answer from
 // that tab’s current session, otherwise the explicitly mastered state.
 function use(o){
  const known=new Set(o.known),again=new Set(o.again)
  for(const id of [...known,...again])if(!graded.has(id)){
   const answer=o.session?.answers?.[id]
   graded.set(id,known.has(id)&&(!again.has(id)||answer!==0)?1:0)
  }
 }
 use(a);use(b)
 a.known=[];a.again=[]
 for(const [id,grade] of graded)(grade?a.known:a.again).push(id)
}
function combine(p,old){
 const out={version:2,app:'biyori',data:{}}
 keys.forEach(k=>{
  if(p.data[k]===null||p.data[k]===undefined)return
  const i=legacyBackupKeys.indexOf(k)
  if(!old.data[k]){out.data[k]=p.data[k];return}
  if(i>=9||k===groupLevelBackup)return
  let a=safeBackupParse(old.data[k]),b=safeBackupParse(p.data[k]),join=(a,b)=>[...new Set([...a,...b])]
  if(i===0){
   a.n4Size??=b.n4Size
   a.n4Done=join(a.n4Done||[],b.n4Done||[]).filter(i=>a.n4Group?.pick||!a.n4Group?.ids.includes(i))
   if(!a.n4Group&&b.n4Group&&(b.n4Group.pick||!b.n4Group.ids.some(id=>a.n4Done.includes(id)))){
    a.n4Group=b.n4Group
    a.n4Size=b.n4Size??a.n4Size
   }
   Object.assign(a.v,Study.linkedExtensions(a,b))
   for(let f of ['g','v'])for(let [id,v] of Object.entries(b[f]))if(!a[f][id]||(v.last||'')>(a[f][id].last||''))a[f][id]=v
   // Distinct vocabulary phases can have the same timestamp in a backup.
   const logKey=l=>JSON.stringify([l.id,l.time,l.mode,l.mode==='词汇'?Ten.steps.indexOf(l.phase):
    l.mode==='搭配'?[l.wordId,l.raw,l.ans,l.ok,l.val]:-1])
   const passKey=(l,d=l.d)=>[l.id,l.phase,d].join('/');
   const correctionPasses=log=>{
    const latest=new Map();
    for(const l of log)if(l.mode==='词汇'&&l.ok===true&&typeof l.id==='string'&&Object.hasOwn(wordBank,l.id)&&
       (l.id[0]==='b'&&Ten.steps.indexOf(l.phase)>0||l.id[0]==='a'&&['spelling','dictation'].includes(l.phase))){
     const k=passKey(l);latest.set(k,Math.max(latest.get(k)??-1,l.time));
    }
    return latest;
   };
   function importCorrection(local,incoming,passes){
    if(!passes||local?.mode!=='词汇'||local.ok!==false||local.fixed||
       incoming?.ok!==false||local.err!==local.id||!incoming.fixed||incoming.fixed<local.d||
       !['id','mode','phase','kind','d','time','err','type','raw','val','ans'].every(k=>local[k]===incoming[k])||
       !(passes.get(passKey(incoming,incoming.fixed))>local.time))return local;
    // A dated flag and a later pass for this exact original error may supply
    // the missing correction. Do not revise any other local payload or card.
    return {...local,fixed:incoming.fixed};
   }
   const passes=correctionPasses(b.log),entries=new Map(b.log.map(l=>[logKey(l),l]))
   for(const l of a.log){
    const k=logKey(l)
    entries.set(k,importCorrection(l,entries.get(k),passes))
   }
   a.log=[...entries.values()].sort((a,b)=>a.time-b.time)
   window.BiyoriEvidence?.reconcileCollocations(a)
  }else if(i===1){for(let j of b.order)if(!a.cards[j]){a.order.push(j);a.cards[j]=b.cards[j]}}
  else if(i===4||i===5){
   backupRatings(a,b)
   for(let f of i===4?['stars']:['star','miss'])a[f]=join(a[f],b[f])
   if(i===4){
    const key=x=>[x.id,x.mode,x.f].join('_'),local=a.resolvedMistakes||{},other=b.resolvedMistakes||{};
    const covers=(q,m)=>Number.isSafeInteger(q.missAt)&&m?.missAt===q.missAt&&Number.isSafeInteger(m.at)&&m.at>q.missAt;
    const misses=new Map(a.mistakes.filter(q=>!covers(q,other[key(q)])).map(q=>[key(q),q]));
    for(const q of b.mistakes)if(!covers(q,local[key(q)])&&!misses.has(key(q)))misses.set(key(q),q);
    a.mistakes=[...misses.values()];
    const ledger={...local};
    for(const [id,t] of Object.entries(other))if(!ledger[id]||t.at>ledger[id].at)ledger[id]=t;
    if(Object.keys(ledger).length)a.resolvedMistakes=ledger;
   }
  }else if(k===n32Backup){
   for(const field of ['marks','last','drills'])for(const [id,entry] of Object.entries(b[field])){
    if(!Object.hasOwn(a[field],id)||a[field][id].at<entry.at)a[field][id]=entry
   }
  }else if(k===groupBackup){
   for(const [level,entry] of Object.entries(b.levels)){
    if(!Object.hasOwn(a.levels,level))a.levels[level]=entry
    else a.levels[level].runs={...entry.runs,...a.levels[level].runs}
   }
  }else if(k===advancedBackup){
   for(const field of ['seen','cards','lanes'])a[field]={...b[field],...a[field]}
   for(const [id,entry] of Object.entries(b.notes))a.notes[id]={...entry,...a.notes[id]}
  }else if(i!==3)a={...b,...a}
  out.data[k]=JSON.stringify(a)
 })
 return Object.keys(out.data).length?validate(out):out
}
let pending
async function restore(merge){
 if(!pending)return
 let p,old,changes
 try{
  old=snapshot();p=merge?combine(pending,old):pending
  changes=keys.filter(k=>typeof p.data[k]==='string'&&p.data[k]!==old.data[k])
 }catch{return alert('备份无法恢复。原来的学习记录没有更改。')}
 if(!changes.length){$('preview').textContent='没有需要更新的学习记录。';return}
 if(!confirm(merge?'合并学习记录？冲突优先本机，语法掌握状态优先最近一次。建议先关闭其他学习标签页。':'用备份替换其中有数据的模块？备份没有数据的模块不变。建议先关闭其他学习标签页。'))return
 let committed
 try{committed=await BiyoriStudyWrite.run(()=>{
 const applied=[]
 try{
  // Detect changes even if another tab saved while confirmation was open.
  if(changes.some(k=>localStorage.getItem(k)!==old.data[k]))return '另一个页面刚更新了学习记录。没有覆盖，请刷新后重试。'
  // Shrink first; if a later write hits quota, rollback in reverse order.
  changes.sort((a,b)=>(p.data[a].length-(old.data[a]?.length||0))-(p.data[b].length-(old.data[b]?.length||0)))
  for(const k of changes){
   if(localStorage.getItem(k)!==old.data[k])throw Error('stale')
   localStorage.setItem(k,p.data[k]);applied.push(k)
   if(localStorage.getItem(k)!==p.data[k])throw Error('stale')
  }
 }catch{
  let rolledBack=true
  for(const k of applied.reverse())try{
   if(localStorage.getItem(k)!==p.data[k]){rolledBack=false;continue}
   if(old.data[k]===null)localStorage.removeItem(k)
   else localStorage.setItem(k,old.data[k])
  }catch{rolledBack=false}
  return rolledBack?'没有完成恢复，先前进度仍保留。请检查存储空间、关闭其他学习标签页后重试。':'恢复未完成，部分记录可能已改变。请保留原备份，关闭其他学习标签页后再试。'
 }
 return true
 })}catch{return alert('无法安全访问学习记录，没有执行恢复。')}
 if(committed!==true)return alert(committed)
 if(changes.includes(key))courseWordAid.clear()
 location.reload()
}
function plan(){
 let s=db.s
 app.innerHTML='<h1>计划与备份</h1>'+box('备考安排',grid(Object.entries({...fields,nfive:'N5 每日新词'}).map(([k,title])=>`<label>${title}<input type="number" id="${k}" value="${s[k]??stats().goal}"></label>`).join('')+`<label>目标等级<select id="goal">${['N5','N4','N3','N2'].map(n=>'<option '+(n===s.goal?'selected':'')+'>'+n+'</option>').join('')}</select></label><label>计划日期<input type="date" id="exam" value="${s.date}"></label>`)+'<small>日期可调整。剩余比例留给新词与拓展词（当前 '+Math.max(0,100-s.known-s.review)+'%）。选句时还会根据错题与阶段调整。</small><p>语法与 N4 复习间隔（天）<input id="gap" value="'+s.gap.join(',')+'"></p><small>语法精练答对后按五档日期复习；答错、跳过或看过提示后仍优先次日巩固。保存不改已排日期。N5 词汇保持原有复习算法。</small>'+row(btn('保存计划','save','main')+btn('N4 自动朗读 · '+(s.auto===false?'关':'开'),'auto')))+box('本机数据','记录只存在当前浏览器，不会跨设备同步。这里可以一起备份动词、N4 词汇、N3/N2 进阶词汇、N5–N2 的 10 点分组练习、N3/N2 语法库的掌握标记与辨析成绩，以及学习计划。<p>支持恢复旧版 JSON；旧备份不包含的模块会保留本机进度。本页不含语法精练的题内位置。N5 词汇分组和错题本请另到 <a href="n5.html">N5 长期计划</a> → 设置 → 导出进度。建议恢复前先备份并关闭其他学习标签页。</p>'+row(btn('导出 JSON','export'))+'<input type="file" id="file" accept=".json"><div id="preview" role="status"></div>')+progress()
 PagesVoice.settings?.(app)
 window.BiyoriQuiet?.mount?.(app)
 $('file').onchange=async ev=>{pending=null;try{let file=ev.target.files[0];check(file.size<16000000);pending=validate(JSON.parse(await file.text()));$('preview').innerHTML='校验通过 · '+row(btn('合并','merge')+btn('恢复','restore'))}catch{$('preview').textContent='备份无效，原数据未变动。'}}
}
const pairs=['wa ga','place action path','auto trans','past vx','ipast ix','da nam owner','kara node','sorekara それで それに','result intent','u4664 u4779 てくれる','つもりだ ことにする ことになる','looks hear you rash mitai','u5733 ば なら と·条件','ために·目的 ように·目的','no koto','kIV uIV','cGV forced','only shika bakari','just recent','u4205 ようになる']
function contrasts(){
 app.innerHTML='<h1>易混语法</h1>'+pairs.map(p=>{let a=p.split(' ').map(k=>by[k]||list.find(a=>a.name===k)).filter(Boolean);return fold(a.map(x=>x.name).join(' ／ '),a.map(x=>item(x.id)+x.note+SceneSingle.intro(x).slice(0,1).map(c=>SceneSingle.sample(c,false)).join('')).join(''))}).join('')+fold('特殊敬语 · 尊敬 / 自谦','する なさる いたす|行く いらっしゃる 参る・伺う|来る いらっしゃる 参る|いる いらっしゃる おる|言う おっしゃる 申す・申し上げる|食べる・飲む 召し上がる いただく|見る ご覧になる 拝見する|聞く お聞きになる 伺う|会う お会いになる お目にかかる|知っている ご存じだ 存じている|くれる くださる —|もらう お受け取りになる いただく|あげる — 差し上げる'.split('|').map(s=>'<div class="line">'+s+'</div>').join('')+'尊敬语抬高对方，自谦语用于己方动作。先判断动作的方向。')
}
app.addEventListener('click',ev=>{let a=ev.target.closest('a');if(a?.hash&&a.hash===location.hash){ev.preventDefault();route()}})
function retryN4Original(id,phase,stamp){
 const at=Number(stamp)
 if(currentUnion()&&order.includes(id)&&Ten.steps.indexOf(phase)>0&&Number.isSafeInteger(at)&&String(at)===stamp){
  let latest=null,tied=false
  for(const l of db.log){
   if(l.id!==id||l.phase!==phase||l.mode!=='词汇'||typeof l.ok!=='boolean'||!Number.isSafeInteger(l.time))continue
   if(!latest||l.time>latest.time){latest=l;tied=false}
   else if(l.time===latest.time)tied=true
  }
  if(!tied&&latest?.time===at&&latest.ok===false&&latest.err===id&&!latest.fixed&&N4Groups.retry(latest))return
 }
 mistakes(true)
 app.querySelector('h1')?.insertAdjacentHTML('afterend','<p role="status">这道原题已经订正，或记录已更新。请从今日小结或本错题本重新选择。</p>')
}
function route(){
 window.BiyoriResume?.unpin('n4-spell')
 stop();round=null;q=null
 let parts
 try{parts=decodeURIComponent(location.hash.slice(1)).split('/')}catch{parts=['map']}
 const [tab,id,i,suffix]=parts
 const section=tab.startsWith('four')||tab==='word'&&id?.startsWith('b')?'four':['today','wrong','plan'].includes(tab)?tab:'map'
 for(const a of document.querySelectorAll('nav a')){
  const active=a.hash==='#'+section
  a.classList.toggle('active',active)
  if(active)a.setAttribute('aria-current','location')
  else a.removeAttribute('aria-current')
 }
 if(tab==='four-errors'&&parts.length>1){n4RouteOnBoot=null;return retryN4Original(id,i,parts.length===4?parts[3]:undefined)}
 if(n4RouteOnBoot){const x=n4RouteOnBoot;n4RouteOnBoot=null;return spell(x.id,x.phase,true)}
 if(tab==='studio'&&Object.hasOwn(by,id))GrammarStudio.open(id,i)
 else if(tab==='learn'&&Object.hasOwn(by,id))learn(by[id])
 else if(tab==='word'&&Object.hasOwn(wordBank,id))word(id)
 else if(tab==='collocation'){
  const r=Object.hasOwn(by,id)&&refs[id]?.find(r=>r.id===i),ev=window.BiyoriEvidence
  const current=r&&ev?.collocationQuestion({id,wordId:i,mode:'搭配',i:0,raw:localPrompt(r),ans:r.s[r.p]})
  const attempt=current&&current.exerciseId===id+'.'+suffix&&ev.collocations(db,today()).findLast(e=>e.exerciseId===current.exerciseId&&e.wordId===i)
  if(attempt?.result==='incorrect')return localTask(id,i)
  mistakes()
  app.insertAdjacentHTML('afterbegin','<p role="status">该搭配原题已订正，或题面已更新。原有作答仍保留在错题记录中。</p>')
 }
 else if(tab==='forms')app.innerHTML='<h1>动词变形对照</h1>'+['書く','食べる','する','来る','買う','行く','読む','泳ぐ','話す','持つ','忘れる','降る','働く','寒い','静か','学生'].map(w=>fold(w+' · '+types[pos(w)],variations(w),w==='書く')).join('')
 else if(tab==='contrast')contrasts()
 else if(tab==='today')todayPage()
 else if(tab==='wrong')mistakes()
 else if(tab==='plan')plan()
 else if(tab==='four')N4View.landing()
 else if(tab==='four-library')fourPage()
 else if(tab==='n5-errors')mistakes(false,true)
 else if(tab==='n5-retry'||tab==='n5-due')linkedN5(tab,id,i)
 else if(tab==='four-due'){
  const ids=vlist().due
  if(!ids.length)app.innerHTML='<h1>N4 到期听写</h1><p role=status>今天没有到期的词。</p>'+row(link('返回背词入口','four')+link('查看词库','four-library'))
  else if(ids.every(i=>db.n4Group?.ids.includes(i)))N4Groups.show()
  else if(!stats().remain)todayPage()
  else nextV('due')
 }
 else if(tab==='four-study'){
  if(!canStudyN4(id)||vlist().count>=db.s.newV)nextV('new')
  else if(i==='spell')spell(id,'new')
  else word(id,true)
 }
 else if(tab==='four-group')N4Groups.show()
 else if(tab==='four-errors')mistakes(true)
 else if(tab==='compose')enterCompose()
 else if(tab==='mix')mixedQuiz()
 else map()
 if(!tab.startsWith('four')&&!(tab==='word'&&id?.startsWith('b')))scrollTo(0,0)
}
async function copy(l){
 let t='请批改日语，区分词汇、助词、变形与语义。\n题目　'+l.raw+'\n我的回答　'+l.val+'\n参考　'+l.ans
 try{await navigator.clipboard.writeText(t);$('copytext').textContent='已复制'}catch{$('copytext').innerHTML='<textarea readonly>'+esc(t)+'</textarea>'}
}
app.onclick=async ev=>{
 let el=ev.target.closest('button');if(!el)return
 let [a,id,i]=el.dataset.act?.split(' ')||[]
 switch(a){
 case 'n4slow':return playN4Example(id,true)
 case 'resume':return resumeQuiz()
 case 'sceneTree':{
  const c=Object.hasOwn(by,id)&&SceneSingle.find(by[id],i)
  if(!c)return SceneSingle.missing()
  app.innerHTML=row(btn('回到精讲','back '+id))+SceneSingle.analysis(c);scrollTo(0,0);break
 }
 case 'sceneHint':return SceneSingle.showHint()
 case 'contextSound':{const a=by[id],c=a&&window.BiyoriGrammarContext?.bank(id,'N'+a.ch[0]).find(x=>x.key===i);if(c){window.BiyoriGrammarContext.seen(a.id,c.key);return speak(c.ja)}break}
 case 'audio':return speak(id)
 case 'wordScene':
 case 'wordSceneSlow':{
  const text=context[id]?.s
  if(!text||!id.startsWith('a')||!el.isConnected)return
  const n=+id.slice(1),[,,left,right]=scenes[n]
  const fallbackText=PagesVoice.reading(left+bank[n][1]+right)
  const rate=a==='wordSceneSlow'?0.68:(window.BiyoriGrammarRate?.rate()??0.9)
  stop()
  return PagesVoice.exampleIndexReady?.()===false||PagesVoice.hasExample?.(text)
   ?sayLocally(text,rate,undefined,false,undefined,undefined,{vocabExample:true,fallbackText})
   :sayLocally(fallbackText,rate)
 }
 case 'n4card':return playN4Card(id,false)
 case 'n4native':return speak(wordBank[id][1],id,false,false,false,undefined,true)
 case 'n5native':return speak(wordBank[id][1],id,false,false,false,undefined,true)
 case 'n4example':return speak(N4Scenes[+id.slice(1)][0],id,true)
 case 'sound':{
  const question=q
  return speak(wordBank[id][1],id,false,false,false,()=>{if(question?.word===id)question.heard=true})
 }
 case 'local':return localTask(id,i)
 case 'tree':app.innerHTML=row(btn('回到精讲','back '+id))+analysis(by[id].examples[i]);scrollTo(0,0);break
 case 'back':return learn(by[id])
 case 'start':round={id,h:[],limit:4};return quiz(id,1)
 case 'quiz':round=null;return quiz(id,+i)
 case 'pickone':return submit(q.choices[id][0])
 case 'pick':if(el.disabled||q.done)return;if(q.scene)return SceneSingle.chip(+id);el.disabled=true;q.picks.push(id);$('picked').textContent=q.picks.join('');$('feedback').textContent='';break
 case 'reset':return q.scene?SceneSingle.chip(-1,true):quiz(q.id,5,q.i,q.kind)
 case 'ordered':{
  if(q.scene)return SceneSingle.ordered()
  if(q.done)return
  const total=q.e.ts.filter(v=>!/[。、]/.test(v.w)).length
  if(q.picks.length!==total){$('feedback').textContent='请先选完全部词块（已选 '+q.picks.length+' / '+total+'）。';return}
  return submit(q.picks.join(''))
 }
 case 'convert':{
  const field=$('answer');if(!field)return;
  Spelling.submit(field,()=>{field.value=convertInputKana(field.value);field.dispatchEvent(new Event('input'))},()=>{});
  break
 }
 case 'key':{let t=$('answer'),p=t.selectionStart;t.setRangeText(id==='⌫'?'':id,id==='⌫'?Math.max(0,p-1):p,t.selectionEnd,'end');t.dispatchEvent(new Event('input'));break}
 case 'next':return next()
 case 'retry':{let l=db.log[id];round=null;if(/^studio-context-[0-5]$/.test(l.kind)&&Object.hasOwn(by,l.id)&&typeof l.exerciseId==='string'&&l.exerciseId.startsWith(l.id+'.')&&/^[a-z0-9]{1,8}$/.test(l.exerciseId.split('.')[1])){location.hash='#studio/'+l.id+'/ctx-'+l.kind.slice(-1)+'-'+l.exerciseId.split('.')[1];return}if(/^studio-[0-4]$/.test(l.kind)&&by[l.id]?.examples[l.i]){location.hash='#studio/'+l.id+'/'+l.kind.slice(-1)+'-'+l.i;return}if(l.wordId){const r=refs[l.id]?.find(r=>r.id===l.wordId);if(r&&l.raw===localPrompt(r)&&l.ans===r.s[r.p])return localTask(l.id,l.wordId);app.insertAdjacentHTML('afterbegin','<p role="status">这道搭配题的题面已更新，原作答仍保留。</p>');return}if(l.mode==='词汇'&&N4Groups.retry(l))return;if(l.mode==='词汇')return spell(l.id,l.phase==='dictation'?'dictate':'manual');if(l.exerciseId)return quiz(l.id,testModes.indexOf(l.mode),0,l.kind,false,l.exerciseId);quiz(l.id,testModes.indexOf(l.mode),l.idx??l.i,l.kind,!l.focusAligned);if(q)q.retry=l;break}
 case 'copy':return copy(q)
 case 'log':return copy(db.log[id])
 case 'filter':return N4View.filter(id)
 case 'n4prev':return N4View.change(-1)
 case 'n4next':return N4View.change(1)
 case 'shuffle':{const next=shuffle(order);if(save({...db,order:next})) {order.splice(0,order.length,...next);N4View.listings(true)}return}
 case 'new':return canStudyN4(db.cursor)&&vlist().count<db.s.newV?word(db.cursor,true):nextV('new')
 case 'skip':return nextV('new',id)
 case 'due':return nextV('due')
 case 'weak':if(save({...db,v:{...db.v,[id]:{...db.v[id],miss:true}}}))return spell(id,'new');return
 case 'confirm':return spell(id,'new')
 case 'repeatWord':return spell(id,i)
 case 'spell':return spell(id,'manual')
 case 'dictate':return spell(id,'dictate')
 case 'save':try{
 if(!currentUnion())return alert(staleUnion)
 let s={...db.s,date:$('exam').value,goal:$('goal').value,gap:$('gap').value.split(/[,，]/).map(Number)}
 for(let k in fields)s[k]=+$(k).value
 validSettings(s);let goal=+$('nfive').value;check(Study.goal(goal));
 p5=await BiyoriStudyWrite.transaction(tx=>{const p=Study.load(JSON.parse(tx.read(n5)??'null'));p.goal=goal;tx.set(n5,p);return p})
 if(save({...db,s}))location.hash='today'
 }catch(e){alert(e.message==='数据格式不符'?'请检查目标、词量、比例和五个递增的复习间隔。':'无法保存计划，请检查浏览器存储后重试。')}break
 case 'export':{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(snapshot())],{type:'application/json'}));a.download='動詞日和-'+today()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);break}
 case 'merge':return restore(true)
 case 'restore':return restore(false)
 }
}
if(db.order?.length===637&&new Set(db.order).size===637&&db.order.every(id=>order.includes(id)))order.splice(0,637,...db.order)
window.addEventListener('hashchange',route);window.addEventListener('pagehide',stop)
let n4RouteOnBoot=null;
const reloadN4Spelling=window.BiyoriResume?.pinned('n4-spell');
const n4Spell=reloadN4Spelling||(window.BiyoriResume?.requested('n4-spell')?BiyoriResume.current('n4-spell'):null);
if(n4Spell&&typeof n4Spell.id==='string'&&Object.hasOwn(wordBank,n4Spell.id)&&(
 ['manual','dictate'].includes(n4Spell.phase)||
 n4Spell.phase==='new'&&n4Spell.id.startsWith('b')&&canStudyN4(n4Spell.id)&&vlist().count<db.s.newV||
 n4Spell.phase==='due'&&vlist().due.includes(n4Spell.id)&&stats().remain&&!db.n4Group?.ids.includes(n4Spell.id)
)){
 // A direct refresh of an open prompt never paints the answer card first.
 n4RouteOnBoot=n4Spell;
}
route();
if(!location.hash.startsWith('#four-errors/')&&window.BiyoriResume?.requested('n4-retry')){
 const x=BiyoriResume.current('n4-retry')
 if(x)N4Groups.retry(db.log.slice().reverse().find(l=>l.err===x.id&&l.phase===x.phase&&!l.fixed))
}
