// A group's IDs stay fixed even if the library is reshuffled mid-session.
// Persist each grade, queue and (only on completion) review dates in one write.
const N4Groups=(()=>{
 const names=Ten.names,proofBlank=()=>({step:null,pending:{}})
 // A pre-migration group can already have advanced past an answer it
 // copied. Keep its frozen queue, then check only those completed items'
 // independent reading before this still-active group is set as done.
 function priorProof(g){
  if(g.readingProof)return g.readingProof
  const pos=Ten.steps.indexOf(g.phase),recall=Ten.steps.indexOf('recall')
  const ids=pos<recall?[]:g.ids.filter(id=>needsReading(id)&&(pos>recall||!g.queue.includes(id)))
  return {step:null,pending:ids.length?{recall:ids}:{}}
 }
 function validProof(g){
  const p=g.readingProof,object=x=>!!x&&typeof x==='object'&&!Array.isArray(x)
  if(p===undefined)return true
  if(!object(p)||Object.keys(p).length!==2||!object(p.pending)||
   Object.keys(p.pending).some(k=>k!=='recall'))return false
  const ids=p.pending.recall
  if(ids!==undefined&&(!Array.isArray(ids)||!ids.length||ids.length>g.ids.length||
   new Set(ids).size!==ids.length||!ids.every(id=>g.ids.includes(id)&&needsReading(id))))return false
  if(p.step===null)return !ids||Ten.steps.indexOf(g.phase)>=Ten.steps.indexOf('recall')
  return p.step==='recall'&&g.phase==='recall'&&!g.unheard&&!g.contextDone&&!!ids&&
   g.queue.length>0&&g.queue.every(id=>ids.includes(id))
 }
 function supplement(g,last,proof){
  const ids=proof.step===null&&proof.pending.recall
  if(!ids)return null
  const {unheard,contextDone,...keep}=g
  return {...keep,phase:'recall',queue:Ten.shuffle(ids,last),readingProof:{step:'recall',pending:proof.pending}}
 }
 function groupPhaseName(g){
  if(g?.focus&&g.phase==='recall')return '例句拼写'
  const title=g?.queue?.length?heading(g.queue[0],g.phase):names[g?.phase]
  return (g?.readingProof?.step?'读音补测 · ':'')+(title||'')
 }
 function validate(t){
  if(t.n4Size!=null)check(Number.isInteger(t.n4Size)&&t.n4Size>=1&&t.n4Size<=four.length)
  const listOK=a=>Array.isArray(a)&&a.length<=four.length&&new Set(a).size===a.length
  const done=t.n4Done??[]
  check(listOK(done)&&done.every(id=>order.includes(id)&&t.v[id]?.born))
  const g=t.n4Group;if(g==null)return
  if(g.focus===true)check(g.pick==null&&g.ids?.length<=20&&['study','recall'].includes(g.phase))
  if(g.held!==undefined)check(listOK(g.held)&&g.held.every(id=>g.ids.includes(id)))
  check(listOK(g.ids)&&g.ids.length&&g.ids.every(i=>order.includes(i))&&
    (g.pick==null?g.ids.every(i=>!done.includes(i)):GroupPicker.valid(g.pick,t.n4Size,four.length,g.ids.length))&&
    Number.isInteger(g.cursor)&&g.cursor>=0&&g.cursor<g.ids.length&&Object.hasOwn(names,g.phase)&&
    [g.queue,g.missed].every(a=>listOK(a)&&a.every(id=>g.ids.includes(id)))&&
    Ten.validDeferred(g)&&validProof(g)&&(g.phase==='study'?(!g.queue.length&&!g.missed.length):(g.queue.length&&g.cursor===g.ids.length-1)))
 }
 function write(patch){
  const next={...db,...patch}
  try{
   if(localStorage.getItem(key)!==unionLastSaved){
    alert('另一个标签页更新了学习进度。请刷新当前页再继续，避免覆盖。')
    return false
   }
   saveUnion(next)
  }
  catch{alert('未能保存本次进度，请清理浏览器空间后重试。');return false}
  if('n4Group' in patch&&!patch.n4Group){
   courseWordAid.clear('group:')
   window.BiyoriResume?.clear('n4-group')
  }
  db=next;return true
 }
 function begin(size,seed,focus=false){
  if(db.n4Group||!Number.isInteger(size)||size<1||size>four.length)return false
  const done=new Set(db.n4Done),available=order.filter(i=>!done.has(i)&&i!==seed)
  const tier=i=>!db.v[i]?.born?0:db.v[i].miss?1:2
  if(seed!==undefined&&(!order.includes(seed)||done.has(seed)))return false
  const ids=[...(seed?[seed]:[]),...available.filter(id=>!focus||!db.v[id]?.born).sort((a,b)=>tier(a)-tier(b))].slice(0,size)
  const last=seed&&ids.length===1
  return !!ids.length&&write({n4Size:size,n4Group:{ids,phase:last?'meaning':'study',cursor:seed&&!last?1:0,queue:last?ids.slice():[],missed:[],readingProof:proofBlank(),...(focus?{focus:true}:{})}})
 }
 function quick(size){
  if(![5,10,15,20].includes(size)||!begin(size,undefined,true))return false
  location.hash='four-group';return true
 }
 function recognize(id){
  if(begin(10,id))location.hash='four-group'
 }
 function move(g,step,hold=false){
  if(g!==db.n4Group||g.phase!=='study'||g.cursor+step<0)return false
  const held=new Set(g.held||[]);if(hold)held.add(g.ids[g.cursor]);
  const next={...g,held:[...held]};
  if(g.cursor+step===g.ids.length){next.phase=g.focus?'recall':'meaning';next.queue=Ten.shuffle(g.ids,g.ids[g.cursor]).sort((a,b)=>Number(held.has(b))-Number(held.has(a)))}
  else next.cursor=g.cursor+step;
  return write({n4Group:next})
 }
 // Only confirmed orthographic alternatives, never "strip every kanji" or
 // prefix matches. The independent dictation step still requires the heard reading.
 const variants={
  36:['致す'],37:['頂く'],48:['受け付け','受付け'],58:['美味い','旨い','上手い'],60:['売場','売りば','うり場'],
  70:['お出でになる'],71:['お祝','御祝い'],73:['お陰'],74:['可笑しい'],77:['贈りもの','おくり物'],83:['押入れ','押入','押しいれ','おし入れ'],
  85:['御宅'],89:['お釣','御釣り'],95:['お祭'],96:['お見まい','御見舞い'],97:['御土産'],
  98:['思いだす','おもい出す'],100:['玩具'],105:['御礼'],107:['終り'],127:['片づける','かた付ける'],134:['お金もち','おかね持ち'],
  135:['金もち','かね持ち'],140:['嚙む'],167:['気もち','き持ち'],181:['下さる'],220:['御主人'],222:['ご存知','御存じ','御存知'],
  224:['ご馳走','御馳走'],225:['事'],230:['塵'],233:['御覧になる'],251:['差しあげる','さし上げる'],
  253:['淋しい'],261:['サンドウィッチ'],278:['暫く'],290:['充分'],313:['随分'],319:['凄い'],341:['是非'],
  366:['大分'],382:['偶に'],383:['為'],384:['駄目'],414:['出来るだけ'],427:['到頭'],439:['取りかえる','とり替える','取替える'],
  445:['中々'],447:['無くなる'],452:['成るべく'],453:['成る程'],457:['二階だて','2階建て','2階だて'],
  475:['乗りかえる','のり換える','乗換える'],476:['乗りもの','のり物'],486:['筈'],503:['引きだし','ひき出し','引出し'],
  504:['引きだす','ひき出す','引出す'],505:['髭','鬚'],511:['引っこす','ひっ越す'],513:['酷い'],517:['昼やすみ','ひる休み'],
  526:['葡萄'],532:['降りだす','ふり出す'],546:['程'],547:['殆ど'],553:['先ず'],554:['又は'],556:['間にあう','まに合う'],
  560:['まん中','真んなか'],564:['見付かる'],565:['見付ける'],575:['召しあがる','めし上がる'],
  577:['申しあげる','もうし上げる'],580:['若し'],581:['勿論'],585:['貰う'],589:['役にたつ','やくに立つ'],
  597:['辞める','止める'],615:['宜しい'],632:['忘れもの','わすれ物'],636:['泳ぎかた','およぎ方']
 }
 const otherReadings={13:['あした','みょうにち'],253:['さみしい'],566:['みな']}
 // Identical short glosses used to ask for several different words. Distinguish
 // the target in production exercises without supplying its Japanese spelling.
 const clues={
  267:'相应的、应当的（常用于修饰名词）',
  25:'那样的（远指，双方都知道）',358:'那样的（指对方刚提到的事物）',
  41:'线（缝纫用的丝线）',343:'线（画出来的线条）',
  45:'来、去、在（尊敬，单个动词）',70:'来、去、在（尊敬，组合表达）',
  61:'高兴（形容自己的心情）',614:'高兴（动词，表现出喜悦）',
  77:'礼物（和语）',533:'礼物（外来语）',94:'吃惊（五段动词）',510:'吃惊（表示吓一跳的副词）',
  107:'结束（名词，末尾）',330:'结束（动词，事情办完）',131:'妻子（对外称自己的妻子，较传统）',407:'妻子（中性称呼）',
  179:'机场（航空港）',506:'机场（飞机起降场地）',225:'事情（泛指事物）',606:'事情（有事要办）',
  240:'电脑（外来语全称，词尾不加长音）',241:'计算机（外来语全称，词尾有长音）',488:'电脑（个人电脑的简称）',
  273:'准备（收拾行装、打点出门）',294:'准备（事前筹备，安排妥当）',607:'准备（备好所需物品）',
  287:'习惯（名词，日常惯例）',454:'习惯（动词，逐渐适应）',
  308:'热心（待人亲切）',469:'热心（对某事投入）',427:'终于（最终的结果，可好可坏）',593:'终于（好不容易才做到）'
 }
 function clue(id){return clues[+id.slice(1)]||wordBank[id][2]}
 function acceptsLegacy(id,value,hear=false){
  const [w,k]=wordBank[id],i=+id.slice(1)
  const alt=hear?[]:otherReadings[i]||[]
  const writing=i===38&&w==='一度'?['1度']:[]
  // A second kana spelling can denote a different pronunciation. These
  // Chinese-clue variants are not evidence of the original played reading.
  const forms=(variants[i]||[]).filter(form=>!hear||!/^[ぁ-ゖァ-ヶー・]+$/u.test(form)||Spelling.kana(form)===Spelling.kana(k))
  return (hear?Spelling.accepts(w,value,k):Spelling.matches(w,k,value))||Spelling.accepts(w,value,...forms,...alt,...writing)||
   (/^[a-z'-]+$/i.test(value.trim())&&[k,...alt].some(r=>norm(value)===kana(r)))
 }
 const hasHan=value=>/\p{Script=Han}/u.test(value)
 const pureHan=value=>/^[\p{Script=Han}々]+$/u.test(value)
 const writtenForms=id=>[wordBank[id][0],...(variants[+id.slice(1)]||[])]
 const readingForm=id=>writtenForms(id).find(hasHan)||wordBank[id][0]
 function needsReading(id){
  return Ten.needsReading(clue(id),val=>acceptsLegacy(id,val))
 }
 function accepts(id,value,hear=false,reading=!hear&&needsReading(id)){
  return acceptsLegacy(id,value,hear)&&(!reading||hear||Ten.kanaText(value))
 }
 function readingNotice(id,field,status){
  return Ten.readingFeedback(field,status,val=>acceptsLegacy(id,val))
 }
 function sceneCopies(id){
  const w=wordBank[id][0], [,zh,,parts]=N4Scenes[+id.slice(1)]
  if(!hasHan(w))return false
  const visible=parts.map(([part,,marked])=>marked?'？':part).join('')
  const key=Spelling.kana(w)
  return [zh,visible].some(s=>Spelling.kana(s).includes(key))
 }
 function choiceView(id,phase){
  if(!(phase==='context'?sceneCopies(id):needsReading(id)))return {}
  if(phase==='meaning'||phase==='context'){
   const context=phase==='context'
   return {kind:context?'context-kana':'han-to-kana',title:context?'按例句选读音':'看汉字选读音',stepLabel:'选读音',
    ...(context?{}:{prompt:readingForm(id),promptLang:'ja'}),optionLang:'ja',
    label:([,k])=>k,eligible:([,k],i)=>Ten.kanaText(k)&&!acceptsLegacy(id,k)}
  }
  if(phase==='reverse'){
   const [,k]=wordBank[id],whole=pureHan(readingForm(id))
   return {kind:'kana-to-han',title:'看假名选日语写法',stepLabel:'选写法',prompt:k,promptLang:'ja',optionLang:'ja',
    label:(r,i)=>readingForm(i),
    eligible:(r,i)=>{const form=readingForm(i)
     return (whole?pureHan(form):hasHan(form))&&!acceptsLegacy(id,form)&&!acceptsLegacy(i,k)
    }}
  }
  return {}
 }
 function context(id,revealed=false){
  const [w,k]=wordBank[id],[ja,zh,,parts]=N4Scenes[+id.slice(1)];
  if(!ja||!zh||!parts?.length)return '';
  const marked=parts.map(([surface,reading,mark],i)=>mark?i:-1).filter(i=>i>=0);
  if(!revealed&&(!marked.length||marked.at(-1)-marked[0]+1!==marked.length||needsReading(id)))return '';
  const i=marked[0],side=parts.filter((_,j)=>!marked.includes(j));
  const spellings=[...writtenForms(id),k,...(otherReadings[+id.slice(1)]||[]),...(w==='一度'?['1度']:[])].map(v=>v.normalize('NFKC'));
  const kanaForms=spellings.filter(v=>/^[ぁ-ゖァ-ヶー・]+$/u.test(v)).flatMap(v=>[kana(v),kana(v).replace(/[ぁ-ゖ]/gu,c=>String.fromCharCode(c.charCodeAt(0)+96))]);
  const forms=[...new Set([...spellings,...kanaForms])].sort((a,b)=>b.length-a.length);
  const showsAnswer=side.some(([word,reading])=>forms.some(v=>kana(word)===kana(v)||reading&&kana(reading)===kana(v)))||
   forms.some(v=>v&&kana(side.map(x=>x[0]).join('')).includes(kana(v)));
  if(!revealed&&showsAnswer)return '';
  const jp=parts.map(([surface,reading],j)=>!revealed&&marked.includes(j)?(i===j?'<span class="focusBlank" aria-label="目标词">＿＿＿</span>':''):reading?ruby(surface,reading):esc(surface)).join('');
  const cn=revealed?zh:forms.reduce((str,form)=>str.replaceAll(form,'（　）'),zh.normalize('NFKC'));
  return '<div class="focusSpellContext"><small>'+(revealed?'完整例句':'把单词填进例句')+'</small><p lang="ja">'+jp+'</p><p lang="zh-CN">'+esc(cn)+'</p></div>';
 }
 function heading(id,phase){
  return (phase==='context'?sceneCopies(id):needsReading(id))?({meaning:'看汉字选读音',reverse:'看假名选日语写法',
   spelling:'提示拼写读音',recall:'看中文默写读音',context:'按例句选读音'})[phase]||names[phase]:names[phase]
 }
 function grade(g,val,forgot=false,choiceOK,retryOnly=false,aid,presentation='',prompt){
  if(!g||(!retryOnly&&g!==db.n4Group)||!g.queue.length||(!forgot&&!val.trim()))return
  const {phase}=g,[id,...queue]=g.queue,[w,k,m]=wordBank[id],d=today()
  const ok=!forgot&&(choiceOK??accepts(id,val,phase==='dictation')),missed=g.missed.slice(),v={...db.v}
  if(!ok){
   queue.push(id)
   if(!missed.includes(id))missed.push(id)
   v[id]={...v[id],miss:true}
  }
  const log=db.log.map(l=>ok&&l.err===id&&l.phase===phase&&!l.fixed&&
   (!retryOnly||l.mode==='词汇'&&l.id===id&&l.ok===false)?{...l,fixed:d}:l)
  const exposed=courseWordAid.hinted(aid)
  log.push({id,phase,mode:'词汇',type:'词汇',hint:phase==='spelling'||exposed,...(presentation?{presentation}:{}),err:ok?null:id,raw:prompt??(phase==='meaning'?w:phase==='context'?N4Scenes[+id.slice(1)][1]:clue(id)),val:forgot?'':val,ans:w+'（'+k+'） · '+m,d,time:Date.now(),ok,why:heading(id,phase)+(ok?'通过':forgot?' · 想不起来':Ten.choice(phase)?' · 词义或语境不符':' · 请对照词形和读音')})
  // A notebook correction updates only this phase's log. It must not
  // advance the active group or move an unlearned word into spaced review.
  if(retryOnly){
   if(!write({v,log}))return
   courseWordAid.done(aid)
   if(ok)window.BiyoriResume?.clear('n4-retry',{id,phase})
   return {ok,next:null,exposed}
  }
  const proof=priorProof(g)
  let next={...g,queue,missed,readingProof:proof}
  if(!queue.length){
   next=g.focus?null:(!proof.step&&Ten.advance(next,id))||supplement(g,id,proof)
   if(!next){
    for(const i of g.ids){
     v[i]={...v[i]}
     if(missed.includes(i))v[i].n=0
     schedule(v[i],true,1,d)
    }
    next=null
   }
  }
  if(write({n4Group:next,v,log,...(next?{}:{n4Done:[...new Set([...(db.n4Done||[]),...g.ids])]})})){
   courseWordAid.done(aid)
   return {ok,next,exposed}
  }
 }
 function knownPool(){const done=new Set(db.n4Done);return order.filter(i=>db.v[i]?.born&&!done.has(i))}
 function panel(){
  const done=db.n4Done?.length||0
  const g=db.n4Group
  const knownCount=g?0:Math.min(10,knownPool().length)
  const setup=g?link((g.pick?'继续第 '+g.pick+' 组':'继续本组')+' · '+groupPhaseName(g)+'　'+(g.phase==='study'?(g.cursor+1)+' / '+g.ids.length:'剩 '+g.queue.length+' 词'),'four-group','btn main'):
   GroupPicker.form(db.n4Size||10,four.length)+(knownCount?'<button id="tenKnown">用已学词直接练 · '+knownCount+' 词</button>':'')
  return box('分组学习 · 已通过 '+done+' / '+four.length,'<p>'+Ten.guide+'</p>'+setup+
   '<p><small>答错的词排到本轮末尾。整组通过后，自动加入间隔复习。</small></p>'+row(link('N4 错题本','four-errors')))
 }
 function bind(){
  if(db.n4Group||!$('groupSetup'))return
  if($('tenKnown'))$('tenKnown').onclick=()=>{
   const ids=Ten.shuffle(knownPool()).slice(0,10)
   if(!ids.length||db.n4Group)return
   if(write({n4Group:{ids,cursor:ids.length-1,phase:'meaning',queue:ids.slice(),missed:[],readingProof:proofBlank()}})){
    if(location.hash==='#four-group')show()
    else location.hash='four-group'
   }
  }
  GroupPicker.bind({shelf:order,done:db.n4Done,label:i=>wordBank[i][0],scope:()=>+$('n4Scope').value,
   start(size,pick,ids){
    if(db.n4Group)return
    if(pick&&ids.some((id,i)=>order[(pick-1)*size+i]!==id)){
     bind();$('groupPreview').textContent='词表已打乱，请重新选择分组。';return
    }
    const started=pick?write({n4Size:size,n4Group:{pick,ids,cursor:0,phase:'study',queue:[],missed:[],readingProof:proofBlank()}}):begin(size)
    if(!started)return
    if(location.hash==='#four-group')show()
    else location.hash='four-group'
   }
  })
 }
 function show(){render(db.n4Group)}
 function retry(l){
  if(l?.mode!=='词汇'||!order.includes(l.id)||!Ten.steps.slice(1).includes(l.phase))return false
  render({ids:[l.id],cursor:0,phase:l.phase,queue:[l.id],missed:[]},true)
  return true
 }
 function render(g,retryOnly=false){
  stop()
  if(!g)return fourPage()
  const back=()=>{stop();mistakes(location.hash==='#four-errors');scrollTo(0,0)}
  const retryFooter=ok=>row('<button id="groupAfter" class="main">'+(ok?'返回错题本':'再试一次')+'</button>')
  const bindRetry=ok=>{$('groupAfter').onclick=ok?back:()=>render(g,true)}
  const draw=(id,html)=>{
   N4View.group(g,id,html,retryOnly)
   if(retryOnly)$('n4RetryBack').onclick=back
   else $('changeN4Group').onclick=()=>{
    if(!db.n4Group)return
    if(!confirm('重选分组会结束当前未完成的练习，不能恢复这组的答题位置。已通过的组、错题本和复习记录都会保留。确定重选吗？'))return
    if(!write({n4Group:null}))return
    fourPage()
    $('n4SetupToggle')?.click()
   }
  }
  const {phase,cursor,ids,queue}=g,study=phase==='study',hear=phase==='dictation'
  const id=study?ids[cursor]:queue[0],[w,k,m]=wordBank[id]
  const token=retryOnly?'n4-retry':'n4-group',meta={id,phase}
  window.BiyoriResume?.mark(token,meta)
  const supplementing=!!g.readingProof?.step
  const aid=study?null:courseWordAid.begin(id,(retryOnly?'retry:':'group:')+(supplementing?'reading-check:':'')+phase,{hold:!retryOnly})
  if(Ten.choice(phase)){
   const view=choiceView(id,phase)
   const item=Ten.question(g,order,i=>[...wordBank[i].slice(0,2),clue(i)],view)
   draw(null,'<div class="n4Sheet">'+item.html+'</div>')
   item.bind((ok,val,forgot)=>{
    const result=grade(g,val,forgot,ok,retryOnly,aid,view.kind,view.prompt)
    if(!result)return
    stop();N4View.update();N4View.listings()
    if(retryOnly){
     const target=$('tenResult')
     queueMicrotask(()=>{if(target.isConnected&&target===$('tenResult'))bindRetry(result.ok)})
     return {error:'还没答对，可以再试一次。',done:retryFooter(result.ok)}
    }
    if(result.next)return {phase:result.next.phase,nextTitle:groupPhaseName(result.next)}
    $('changeN4Group').hidden=true;$('n4Setup').innerHTML=panel();bind()
    return {done:'<h2>本组完成</h2><p>'+ids.length+' 词已加入间隔复习，'+g.missed.length+' 词订正后通过。</p><p lang="ja">'+g.missed.map(i=>esc(wordBank[i][0])).join('　')+'</p>'+row(link('返回词库','four','btn main')+link('N4 错题本','four-errors'))}
   },show,()=>speak(k,id),()=>speak(N4Scenes[+id.slice(1)][0],id,true,true))
   return
  }
  const reading=!study&&!hear&&needsReading(id)
  const presentation=reading?'read-'+phase:'',title=groupPhaseName(g)
  const sound='<button id="groupAudio" class="n4Speak">'+N4View.sound+' 播放单词</button>'+N4Audio.controls()
  const card=study?N4View.card(id,'id="groupAudio"',
    '<span>'+(g.pick?'第 '+g.pick+' 组':'本组')+'词卡　·　'+(cursor+1)+' / '+ids.length+'</span><span>先认读</span>',
    '<button id="groupBack" '+(!cursor?'disabled':'')+'>上一词</button>'+
    '<button type="button" id="n4Hold" class="n4Again">待复习</button>'+
    '<button class="main" id="groupAdvance">'+(cursor+1===ids.length?(g.focus?'认识，开始拼写':'认识，开始选词'):'认识，下一词')+'</button>'):
   `<div class="n4Sheet n4Test"><div class="n4Head"><span>${title}</span><span>还剩 ${queue.length} / ${supplementing?g.readingProof.pending.recall.length:ids.length} 词</span></div>
   <div class="n4Term">${hear?'<h2>听读音，写日语</h2>'+sound+'<p><small>同音词请用假名作答</small></p>':'<small>'+esc(reading?'看中文，写出假名读音':'看中文，写日语')+'</small><h2>'+esc(clue(id))+'</h2>'+
    (reading?'<p id="n4ReadingHelp">'+esc(Ten.readingInstruction)+'</p>':'')+(phase==='spelling'?Ten.hint(k):'')+context(id)}
   <form id="groupForm"><input id="groupInput" lang="ja" aria-label="本组答案" placeholder="${reading?Ten.readingPlaceholder:'输入假名或日语写法'}"${reading?' aria-describedby="n4ReadingHelp"':''} maxlength="100" autocorrect="off" autocomplete="off" spellcheck="false" autocapitalize="off">
   <div class="n4Actions"><button type="button" class="n4Again" id="groupForget">想不起来</button><button class="main" id="groupCheck">检查</button></div></form>
   <div id="groupFeedback" role="status" aria-live="polite"></div></div></div>`
  draw(study?id:null,card)
  let heard=false
  if(hear&&!retryOnly)Ten.defer(g,next=>{if(g===db.n4Group&&write({n4Group:next}))show()})
  if(study||hear){
   const playGroupCue=(chain=false)=>study?playN4Card(id,chain):speak(k,id,false,false,false,()=>{heard=true})
   $('groupAudio').onclick=()=>playGroupCue(false)
   if(!study&&db.s.auto!==false&&!window.BiyoriQuiet?.enabled?.())playGroupCue(true)
  }
  if(study){
   courseWordAid.expose(id)
   const advance=(event,step,hold=false)=>{
    if(!move(g,step,hold))return
    show()
    if(event?.detail===0){const same=$(event.currentTarget.id);($('groupInput')||same&&!same.disabled&&same||$('groupAdvance'))?.focus({preventScroll:true})}
   }
   $('groupBack').onclick=event=>advance(event,-1)
   $('n4Hold').onclick=event=>advance(event,1,true)
   $('groupAdvance').onclick=event=>advance(event,1)
   const stage=$('n4Stage');
   const auto=window.BiyoriCardControls?.bind(stage,{
    active:()=>g===db.n4Group&&stage.querySelector('#groupAdvance')!==null,
    previous:$('groupBack'),next:$('groupAdvance'),example:stage.querySelector('[data-act^="n4example "]'),stop,
    autoRead:ok=>!window.BiyoriQuiet?.enabled?.()&&speak(wordBank[id][1],id,false,false,false,()=>{if(ok()&&!window.BiyoriQuiet?.enabled?.())playN4Example(id)},false,true),
    loop:{level:'N4',ids,current:id,gloss:wordBank[id][2],group:true,anchor:$('groupAudio')}
   });
   if(!auto&&db.s.auto!==false&&!window.BiyoriQuiet?.enabled?.())playN4Card(id,window.BiyoriCardControls?.mode()!=='off');
   return
  }
  const el=$('groupInput'),fb=$('groupFeedback')
  const drop=window.BiyoriResume?.bind(el,token,meta,
   [g.pick,ids,phase,id,queue.length,retryOnly,...(supplementing?['reading-check']:[])],100)
  function answer(forgot,auto=false){
   if(el.readOnly||!el.isConnected)return
   if(hear&&!heard){fb.textContent='还没播完读音，不记错。请播放后再作答。';return}
   if(!forgot&&!el.value.trim()){fb.textContent='请先输入答案。';return}
   if(!forgot&&reading&&readingNotice(id,el,fb))return
   const okInput=!forgot&&accepts(id,el.value,hear,reading)
   if(!forgot&&!okInput&&Spelling.promptWordFormat(el,fb,input=>accepts(id,input,hear,reading)))return
   if(!hear&&!forgot&&!okInput&&Spelling.promptN4NearWord(id,el,fb)){courseWordAid.note(aid);return}
   if(hear&&!forgot&&!okInput&&Spelling.promptHomophone('N4:'+id.slice(1),wordBank[id],el,fb))return
   const result=grade(g,el.value,forgot,okInput,retryOnly,aid,presentation);if(!result)return
   drop?.();$('groupDefer')?.remove()
   stop();N4View.update();N4View.listings()
   const {ok,next,exposed}=result,sense=ok&&!hear&&AnswerSenses.resolved(w,k,el.value)
   el.readOnly=true;el.className=ok?'green':'red'
   $('groupCheck').hidden=$('groupForget').hidden=true
   fb.innerHTML=Ten.feedback(ok,ok?(exposed?'提示后答对':'通过'):retryOnly?'还没答对，可以再试一次。':'已记入错题本，本轮末尾再练。')+
    (!ok&&!forgot?diff(el.value,/[一-龯々]/.test(el.value)?w:k):'')+'<p lang="ja">'+esc(w)+'（'+esc(BiyoriReadingDisplay.kana(sense?sense.reading:Spelling.writtenReading(el.value,k,ok&&!hear)))+'）</p><p>'+esc(sense?sense.meaning:clue(id))+'</p>'+(sense?'<p lang="ja">'+AnswerSenses.jp(sense)+'</p><small>'+AnswerSenses.credit(sense)+'</small>':!hear?context(id,true):'')+
    '<button type="button" id="n4Replay">听单词</button> <button type="button" id="n4ReplayScene">听完整例句</button> '+(sense?'<button id="n4ResultSlow">慢速 0.68×</button>':btn('慢速 0.68×','n4slow '+id))+
    (retryOnly?retryFooter(ok):next?'<button class="main" id="groupAfter">'+(next.phase!==phase?'开始'+esc(groupPhaseName(next)):'下一题')+'</button>':
    '<h2>本组已完成</h2><p>'+ids.length+' 词已加入间隔复习，其中 '+g.missed.length+' 词订正后通过。</p>'+row(link('开始下一组','four','btn main')+link('N4 错题本','four-errors')))
   if(!hear&&!forgot)N4View.spellResultNotes(fb,id,sense)
   $('n4Replay').onclick=()=>sense?playWrittenSense(sense):speak(k,id)
   $('n4ReplayScene').onclick=()=>sense?playWrittenSense(sense,true):speak(N4Scenes[+id.slice(1)][0],id,true,true)
   if(sense)$('n4ResultSlow').onclick=()=>playWrittenSense(sense,true,true)
   if(retryOnly)bindRetry(ok)
   if(next){$('groupAfter').onclick=show;$('groupAfter').focus({preventScroll:true})}
   const proceed=()=>{const at=playNum;Spelling.proceed($('groupAfter'),()=>el.isConnected&&playNum===at)};
   if(!hear&&!forgot&&!window.BiyoriQuiet?.enabled?.()){
    const after=ok&&auto&&!retryOnly&&next?proceed:undefined;
    playN4SpellingWord(id,sense,after);
   }else if(auto&&!retryOnly&&next)proceed();
   fb.scrollIntoView?.({block:'nearest'})
  }
  Spelling.watch($('groupForm'),'#groupInput',()=>{
   if(reading&&readingNotice(id,el,fb))return
   if(accepts(id,el.value,hear,reading))answer(false,true)
  })
  function submit(forgot){Spelling.submit(el,()=>answer(forgot),()=>{fb.textContent='请先确认日语输入法候选词。'})}
  $('groupForm').onsubmit=e=>{e.preventDefault();submit(false)}
  $('groupForget').onclick=()=>submit(true)
 }
 return {panel,bind,quick,context,show,retry,clue,recognize,validate,accepts,acceptsLegacy,needsReading,readingForm,readingNotice,choiceView,heading,groupPhaseName,priorProof,validProof,phaseName:p=>names[p]}
})()
