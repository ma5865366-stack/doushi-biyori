// Shared group drills. Never use presentation order as a word identifier.
const Ten=(()=>{
 const names={study:'认读词卡',meaning:'看日语选词义',reverse:'看中文选日语',spelling:'提示拼写',recall:'看中文默写',dictation:'听音写词',context:'例句选词'}
 const steps=Object.keys(names),choice=p=>['meaning','reverse','context'].includes(p)
 const next=p=>steps[steps.indexOf(p)+1]
 const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
 function shuffle(ids,last){
  const a=ids.slice()
  for(let i=a.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]
  }
  if(a.length>1&&a[0]===last)a.push(a.shift())
  return a
 }
 function track(phase,activeLabel){
  const stepsLabel=['认读','词义','选词','拼写','默写','听写','例句'];
  const pos=steps.indexOf(phase)
  return '<div class="tenTrack" aria-label="第 '+(pos+1)+' 步，共 7 步">'+stepsLabel.map((s,i)=>'<span '+(i===pos?'aria-current="step"':i<pos?'class="past"':'')+'>'+esc(i===pos&&activeLabel?activeLabel:s)+'</span>').join('')+'</div>'
 }
 const guide='每词先认读，再看日语选词义、看中文选日语。整组依次练提示拼写、默写、听写，最后用完整例句选词。同形词会改练读音和日语写法。'
 function hint(k){
  const chars=Array.from(k)
  return '<div class="tenHint" lang="ja">'+(chars.length>1?esc(chars[0])+' ・'.repeat(chars.length-1):'１ 个假名')+'</div>'
 }
 // Whole visible clue, or an entire listed meaning after removing a
 // parenthetical note. Never classify a substring within a longer meaning.
 function needsReading(clue,accepts){
  const plain=String(clue??'').normalize('NFKC').trim()
  const unnoted=plain.replace(/\([^()]*\)/gu,'').trim()
  return [plain,unnoted,...unnoted.split(/[、,;。/／，；·]+/u).map(x=>x.trim())]
    .some(x=>/\p{Script=Han}/u.test(x)&&accepts(x))
 }
 const kanaText=value=>/^[ぁ-ゖァ-ヺゝゞヽヾー・]+$/u.test(String(value??'').normalize('NFKC').replace(/\s/gu,''))
 const promptKana=i=>String(i??'').normalize('NFKC').replace(/[ァ-ヶ]/gu,c=>String.fromCharCode(c.charCodeAt(0)-96)).replace(/\s/gu,'')
 const readingInstruction='这个中文提示和日语写法相同，请用假名写出读音。'
 const readingPlaceholder='输入平假名或片假名'
 function readingFeedback(field,host,acceptedRaw){
  const raw=field.value.normalize('NFKC').trim(),clean=raw.replace(/[。.!?！？]+$/u,'').trim()
  if(!clean||kanaText(clean)||!acceptedRaw(clean))return false
  host.textContent='请用平假名或片假名写出读音。这次不计分，也不记错。'
  return true
 }
 // Keep conservatively interchangeable words out of the same single-answer question.
 const families=new Map()
 ;['どうして なぜ','誰 どなた','お手洗い トイレ','夕飯 晩ご飯','いい 良い',
   'どこ どっち どちら','みんな 皆さん','少し ちょっと','そっち そちら そこ','準備 支度 用意',
   'やはり やっぱり','けれど けれども','お金持ち 金持ち','赤ちゃん 赤ん坊','贈り物 プレゼント',
   '高校 高等学校','コンピュータ コンピューター パソコン','レポート リポート','できるだけ なるべく','家内 妻',
   '空港 飛行場','とうとう やっと','伺う 訪ねる 尋ねる','いらっしゃる おいでになる']
   .forEach((family,i)=>family.split(' ').forEach(w=>families.set(w,'@'+i)))
 function options(id,ids,pool,get,view={}){
  const used=new Set(),out=[]
  function add(i){
   const r=get(i)
   if(!r||i!==id&&view.eligible&&!view.eligible(r,i))return
   const [w,k,m]=r,keys=[w,k,families.get(w),...m.split(/[、，,；;／/]/).map(x=>x.replace(/[（(].*?[）)]/g,'').trim())].filter(Boolean)
   if(view.label)keys.push('label:'+promptKana(view.label(r,i)),'reading:'+promptKana(k))
   const extra=view.collisionKey?.(r,i)
   if(extra)keys.push('collision:'+promptKana(extra))
   if(keys.some(key=>used.has(key)))return
   out.push(i);keys.forEach(key=>used.add(key))
  }
  add(id)
  for(const i of shuffle(ids)){if(out.length===4)break;add(i)}
  if(out.length<4)for(const i of shuffle(pool)){if(out.length===4)break;add(i)}
  return shuffle(out)
 }
 function feedback(ok,label){
  const icon=ok?'M5 12l4 4L19 6':'M4.8 11.5a7.2 7.2 0 1 1 2.1 5.2M4.8 11.5V5.8m0 5.7h5.7'
  return '<span class="ten-feedback '+(ok?'ten-feedback-ok':'ten-feedback-retry')+'"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icon+'"/></svg><b>'+esc(label)+'</b></span>'
 }
 function scene(id){
  if(typeof id==='number'){
   const [,,before,after,zh]=scenes[id]
   return {mask:before+'<b class="tenGap">？</b>'+after,full:sentenceMarkup(id),zh}
  }
  const [,zh,,parts]=N4Scenes[+id.slice(1)]
  let full='',mask='',inside=false
  for(const [t,r,focus] of parts){
   const token=r?'<ruby>'+esc(t)+'<rt>'+esc(r)+'</rt></ruby>':esc(t)
   full+=focus?'<b>'+token+'</b>':token
   mask+=focus?(inside?'':'<b class="tenGap">？</b>'):token
   inside=focus
  }
  return {mask,full,zh}
 }
 function question(g,pool,get,view={}){
  const {phase:p,ids,queue}=g,id=queue[0],[w,k,m]=get(id),context=p==='context',jp=p==='meaning'
  const s=context?scene(id):null,opts=options(id,ids,pool,get,view),label=i=>view.label?view.label(get(i),i):get(i)[jp?2:0]
  const prompt=s&&view.prompt===undefined?'<div class="tenLine" lang="ja">'+s.mask+'</div><p>'+esc(s.zh)+'</p><small>选择空缺处对应的词条，词形随句子变化。</small>':'<h2 class="tenPrompt" lang="'+esc(view.promptLang||(jp?'ja':'zh'))+'">'+esc(view.prompt??(jp?w:m))+'</h2>'
  const html='<div class="tenRound"'+(view.kind?' data-ten-direction="'+esc(view.kind)+'"':'')+'>'+track(p,view.stepLabel)+'<div class="tenRow"><strong>'+esc(view.title||names[p])+'</strong><small>本轮剩 '+queue.length+' / '+ids.length+' 词</small></div>'+prompt+
   '<div class="tenOpts">'+opts.map((i,n)=>'<button type="button" id="tenOpt'+n+'" lang="'+esc(view.optionLang||(jp?'zh':'ja'))+'">'+esc(label(i))+'</button>').join('')+'</div><button id="tenSkip">想不起来</button><div role="status" aria-live="polite" id="tenResult"></div></div>'
  function bind(grade,advance,playWord,playScene){
   const buttons=opts.map((_,n)=>$('tenOpt'+n)),skip=$('tenSkip'),result=$('tenResult')
   let locked=false
   async function choose(i){
    if(locked||skip.isConnected===false)return
    const ok=i===id,forgot=i===undefined
    locked=true
    const attempt=grade(ok,forgot?'':label(i),forgot)
    const state=attempt?.then?await attempt:attempt
    if(!state||!skip.isConnected){locked=false;return}
    const {phase,done}=state
    buttons.forEach((b,n)=>{
     b.disabled=true
     if(opts[n]===id){b.className='tenRight';b.textContent='✓ '+label(id)}
     else if(opts[n]===i){b.className='tenWrong';b.textContent='× '+label(i)}
    })
    skip.hidden=true
    const other=!ok&&!forgot?'<p>你选了「'+esc(get(i)[0])+'」 · '+esc(get(i)[2])+'</p>':''
    result.innerHTML=feedback(ok,ok?'答对了':state.error||'稍后再练 · 已排到本轮末尾')+other+
     '<div class="tenRow"><span><b lang="ja">'+esc(w)+'</b>（'+esc(k)+'） · '+esc(m)+'</span><button id="tenWord">听单词</button></div>'+
     (s?'<div class="tenLine" lang="ja">'+s.full+'</div><p>'+esc(s.zh)+'</p><button id="tenScene">听完整例句</button>':'')+
     (done||'<button class="main" id="groupAfter">'+(phase==='ready'?'完成本组':phase===p?'下一题':'开始'+esc(state.nextTitle||names[phase]))+'</button>')
    $('tenWord').onclick=e=>playWord(e.currentTarget)
    if(s)$('tenScene').onclick=e=>playScene(e.currentTarget)
    if(!done||state.after){$('groupAfter').onclick=state.after||advance;$('groupAfter').focus({preventScroll:true})}
    result.scrollIntoView?.({block:'nearest'})
   }
   buttons.forEach((btn,n)=>btn.onclick=()=>choose(opts[n]))
   skip.onclick=()=>choose()
  }
  return {html,bind,opts}
 }
 // Audio may be unavailable on the train or blocked by the browser.
 // Offer the context round without once counting an unheard word as right
 // or wrong. Keep the exact remaining queue; completion still requires it.
 function validDeferred(g){
  return (!('unheard' in g)||(g.phase==='context'&&Array.isArray(g.unheard)&&g.unheard.length>0&&
    g.unheard.length<=g.ids.length&&new Set(g.unheard).size===g.unheard.length&&g.unheard.every(i=>g.ids.includes(i))))&&
    (!('contextDone' in g)||(g.phase==='dictation'&&g.contextDone===true))
 }
 function defer(g,save){
  if(g.phase!=='dictation'||g.contextDone)return
  const button=document.createElement('button')
  button.id='groupDefer';button.type='button'
  button.textContent='先练例句，稍后补听'
  document.getElementById('groupForm').before(button)
  button.onclick=()=>{
   if(!button.isConnected||g.phase!=='dictation')return
   save({...g,phase:'context',queue:shuffle(g.ids,g.queue[0]),unheard:g.queue.slice()})
  }
 }
 function advance(g,last){
  if(g.unheard){
   const {unheard,...state}=g
   return {...state,phase:'dictation',queue:unheard.slice(),contextDone:true}
  }
  const phase=next(g.phase)
  if(g.contextDone||!phase)return null
  return {...g,phase,queue:shuffle(g.ids,last)}
 }
 return {names,steps,choice,next,shuffle,guide,track,hint,needsReading,kanaText,readingFeedback,readingInstruction,readingPlaceholder,scene,question,feedback,validDeferred,defer,advance}
})()
