// Grade only committed input. No negative feedback while the learner is typing.
const Spelling=(()=>{
 const active=new WeakSet(), pending=new WeakMap();
 const kana=s=>s.normalize('NFKC').replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96)).replace(/\s/g,'');
 function readings(w,k){
  return [kana(k),...w==='毎年'?['まいねん']:w==='日本人'?['にっぽんじん']:[]]
 }
 function accepts(word,value,...pronunciations){
  const input=kana(value);
  return !!input&&[word,...pronunciations].filter(Boolean).some(answer=>kana(answer)===input);
 }
 function matches(w,k,s){return accepts(w,s,...readings(w,k))}
 // Only a headword answer known to be correct without a terminal mark.
 // Leave embedded punctuation, digits and grammar/quoted exercises alone.
 function promptWordFormat(field,feedback,test){
  const clean=field.value.normalize('NFKC').trim()
  const m=/^([\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}々ー・\s]+)[。！？.!?]+$/u.exec(clean)
  if(!m||!test(m[1]))return false
  feedback.textContent='请只写单词，去掉末尾的标点。本次不计分也不记错。'
  field.focus()
  return true
 }
 // The shared grammar word links and the N5 deck use the same exact
 // spellings. Dictation callers omit the word's alternate pronunciation.
 const n5Aliases=new Map(Object.entries({
  '入口':['入り口'],'子供':['子ども'],'男の子':['男のこ','おとこの子'],'女の子':['女のこ','おんなの子'],'ご飯':['ごはん','御飯'],
  '友達':['友だち'],'みんな':['皆'],
  'あさって':['明後日'],'いろいろ':['色々'],'おいしい':['美味しい'],'かばん':['鞄'],'かわいい':['可愛い'],
  'きれい':['綺麗'],'ください':['下さい'],'たばこ':['煙草'],'できる':['出来る'],'はがき':['葉書'],
  '時々':['時どき'],'分かる':['判る','解る'],'まずい':['不味い'],
  '朝ご飯':['朝ごはん','あさご飯'],'昼ご飯':['昼ごはん','ひるご飯'],'晩ご飯':['晩ごはん','ばんご飯'],'夕飯':['夕はん','ゆう飯'],
  '食べ物':['食べもの','たべ物'],'飲み物':['飲みもの','のみ物'],'買い物':['買いもの','かい物'],
  'お手洗い':['お手あらい','おて洗い'],'出かける':['出掛ける'],
  // These match the actual Chinese senses on the headword card. In
  // particular, そば and つける each advertise *both* indicated senses.
  'そば':['蕎麦','側','傍'],'たくさん':['沢山'],'まっすぐ':['真っ直ぐ'],
  'だんだん':['段々','段段'],'ちょうど':['丁度'],'なぜ':['何故'],
  'なくす':['失くす','無くす'],'つける':['点ける','付ける'],'すぐに':['直ぐに'],
  'いる':['居る'],'かかる':['掛かる'],'かける':['掛ける'],'うるさい':['煩い'],
  'つまらない':['詰まらない'],'など':['等'],'なる':['成る'],'ぬるい':['温い'],'ほか':['他'],
  'いい':['良い','好い'],'ある':['有る','在る'],'あげる':['上げる'],'いつ':['何時'],
  'おじいさん':['お祖父さん','御祖父さん'],'おばあさん':['お祖母さん','御祖母さん']
 }))
 // These are alternate readings of the specific vocabulary card, not
 // aliases for its audio. The shared course passes null for dictation.
 const n5WrittenReadings=new Map([
  ['明日:あした',['みょうにち']],
  ['昨日:きのう',['さくじつ']],
  ['二十歳:はたち',['にじゅっさい','にじっさい']],['いい:いい',['よい']]
 ])
 function acceptsN5(w,val,k,alt){
  const additional=alt===null||typeof k!=='string'?[]:n5WrittenReadings.get(w+':'+kana(k))||[]
  return accepts(w,val,k,alt,...(n5Aliases.get(w)||[]),...additional)
 }
 function n5AliasPrefix(w,prefix){return (n5Aliases.get(w)||[]).some(form=>kana(form).startsWith(prefix))}
 // These answers make sense for part or all of a bare Chinese clue, but
 // are not the same target. Never use this table for audio or sentence blanks.
 const n5NearWords=new Map([
  ['どうして:どうして:为什么',[['なぜ','何故'],'这题练更口语的问法。']],
  ['なぜ:なぜ:为何',[['どうして'],'这题练问原因时更中性的说法。']],
  ['聞く:きく:听、问',[['聴く','訊く'],'这个写法只适合其中一个意思。这题需要兼顾「听」和「问」。']],
  ['おじいさん:おじいさん:爷爷',[['お爺さん','御爺さん'],'这个写法通常称呼老年男性。这张词卡指家里的爷爷。']],
  ['おばあさん:おばあさん:奶奶',[['お婆さん','御婆さん'],'这个写法通常称呼老年女性。这张词卡指家里的奶奶。']]
 ])
 function promptN5NearWord([w,k,z],field,feedback){
  const near=n5NearWords.get(w+':'+k+':'+z)
  const input=kana(field.value).replace(/[。！？.!?]+$/u,'')
  if(!near||!near[0].includes(input))return false
  feedback.textContent=near[1]+' 请换一种写法再试。本次不计分也不记错。'
  field.focus()
  return true
 }
 // Only a fully heard dictation can take this neutral path. The ordinary
 // exact/alias grader runs first; matching another word never awards credit.
 let sounds
 function promptHomophone(key,[w,k],field,feedback){
  const input=kana(field.value)
  if(!/\p{Script=Han}/u.test(input)||input===kana(w))return false
  const ids=globalThis.WordVoiceMap?.identities,catalog=globalThis.BiyoriLearningCatalog
  if(!catalog||!ids||!Object.hasOwn(ids,key)||!Array.isArray(ids[key])||
     ids[key][0]!==w||ids[key][1]!==k||typeof k!=='string')return false
  if(!sounds||sounds.ids!==ids||sounds.catalog!==catalog){
   // Same IME conversions as the advanced deck, for forms outside the map.
   const pairs=new Set(['あう:逢う','きく:聴く','きく:訊く','つける:付ける','つける:附ける',
    'おじいさん:お爺さん','おじいさん:御爺さん','おばあさん:お婆さん','おばあさん:御婆さん'])
   for(const [id,pair] of Object.entries(ids)){
    const parts=/^(N[2-5]|ADV):(0|[1-9]\d*)$/.exec(id)
    if(!parts||!Array.isArray(pair)||typeof pair[0]!=='string'||typeof pair[1]!=='string')continue
    const [,level,i]=parts,tag=catalog.tags?.[i]
    const label=level==='N5'?catalog.n5?.[i]:level==='N4'?catalog.n4?.[i]:
     level===(tag==='2'?'N2':tag==='3'?'N3':'ADV')?catalog.words?.[i]:null
    // Null labels are pending review. Ignore stale labels or unknown IDs.
    if(label&&label===pair[0]&&/^[ぁ-ゖァ-ヶー]+$/.test(pair[1]))pairs.add(kana(pair[1])+':'+kana(label))
   }
   sounds={ids,catalog,pairs}
  }
  const prefix=kana(k)+':'
  if(!sounds.pairs.has(prefix+kana(w))||!sounds.pairs.has(prefix+input))return false
  feedback.textContent='你写的是同音词，不计分也不记错。请改用假名再试一次。'
  field.focus()
  return true
 }
 // Called from a visible card, including the native/shared N5 routes.
 // The draft must already contain real input and match the original prompt.
 function markTypedWordDraft(resume,kind,identity){
  const data=JSON.parse(localStorage.getItem('biyori.resume.draft.v2.'+kind)||'null')
  return typeof data?.text==='string'&&!!data.text.trim()&&resume.markDraftAssisted(kind,identity)
 }
 function markCourseWordDraft(id){
  try{
   const resume=globalThis.BiyoriResume,prompt=resume?.current('n4-spell')
   if(prompt?.id!==id||!['manual','dictate','new','due'].includes(prompt.phase))return false
   const course=JSON.parse(localStorage.getItem('biyori.union.1')||'null')
   if(course!==null&&!Array.isArray(course.log))return false
   return markTypedWordDraft(resume,'n4-spell',[id,prompt.phase,course?.log.length||0])
  }catch{return false}
 }
 function markN5ShelfWordDraft(id){
  try{
   const resume=globalThis.BiyoriResume
   if(!resume||!Number.isInteger(id)||id<0||id>=673)return false
   const pos=JSON.parse(localStorage.getItem('n5.plan.v2')||'null')?.pos
   if(pos?.mode!==1||pos.id!==id||!Number.isInteger(pos.g)||pos.g<0||pos.g>17||
      ![0,1,2,3].includes(pos.filter)||!Array.isArray(pos.round)||pos.round.length>673)return false
   return markTypedWordDraft(resume,'n5-card',[pos.g,id,pos.filter,pos.round.length])
  }catch{return false}
 }
 // A visible answer counts as help only for a prompt that was already open.
 // Tab state also remembers the exact open draft token (never its text).
 function wordPracticeAid(scope,today){
  const key='biyori.resume.tab.word-aid.v1.'+scope
  let data={},volatile=false
  function read(){
   if(!volatile)try{
    const saved=JSON.parse(sessionStorage.getItem(key)||'{}')
    data=saved&&typeof saved==='object'&&!Array.isArray(saved)?saved:{}
   }catch{volatile=true}
   return data
  }
  function save(){
   if(!volatile)try{sessionStorage.setItem(key,JSON.stringify(data))}catch{volatile=true}
  }
  function begin(id,task,{hold=false,resume=false}={}){
   const ticket=id+'/'+task,day=today(),before=read()[ticket]
   const helped=before?.[1]===true&&(before[0]===day||hold||resume)
   if(before?.[0]!==day||before?.[1]!==helped||before?.[2]!==hold){
    data[ticket]=[day,helped,hold,...(Array.isArray(before)?before.slice(3,5):[])];save()
   }
   return ticket
  }
  function expose(id){
   const prefix=id+'/',day=today();let changed=false
   for(const [ticket,row] of Object.entries(read())){
    if(!ticket.startsWith(prefix)||!Array.isArray(row))continue
    // The field may already be unmounted. Persist help only if this exact
    // typed draft still exists, including when it spans midnight.
    let pending=false
    if(typeof row[3]==='string'&&typeof row[4]==='string')try{
     pending=globalThis.BiyoriResume?.markDraftAssisted(row[3],JSON.parse(row[4]))===true
    }catch{}
    if(!row[1]&&(row[0]===day||row[2]===true||pending)){
     data[ticket]=[row[0],true,...row.slice(2,5)];changed=true
    }
   }
   if(changed)save()
  }
  function note(ticket){
   const row=ticket&&read()[ticket]
   if(Array.isArray(row)&&!row[1]){data[ticket]=[row[0],true,...row.slice(2,5)];save()}
  }
  function hinted(ticket){
   const row=ticket&&read()[ticket]
   if(!row)return false
   if(row[1]===true)return true
   // An actual answer card may have marked this same typed draft in a
   // different tab; don't infer help from a blank or another identity.
   if(typeof row[3]==='string'&&typeof row[4]==='string')try{
    return globalThis.BiyoriResume?.isDraftAssisted(row[3],JSON.parse(row[4]))===true
   }catch{}
   return false
  }
  function draftHints(ticket,kind,identity){
   if(!ticket)return
   const row=read()[ticket],token=JSON.stringify(identity)
   if(Array.isArray(row)&&(row[3]!==kind||row[4]!==token)){
    // Don't carry a reveal into a different attempt that happens to use
    // the same word and phase. Older three-field tab records still work.
    data[ticket]=[row[0],row[4]===undefined&&row[1]===true,row[2],kind,token];save()
   }
   return {isAssisted:()=>hinted(ticket),onRestore:assisted=>{
    const current=read()[ticket]
    if(assisted===true&&Array.isArray(current)&&current[3]===kind&&current[4]===token&&!current[1]){
     data[ticket]=[current[0],true,...current.slice(2,5)];save()
    }
   }}
  }
  function done(ticket){if(ticket&&Object.hasOwn(read(),ticket)){delete data[ticket];save()}}
  function clear(task=''){
   let changed=false
   for(const ticket of Object.keys(read()))if(ticket.slice(ticket.indexOf('/')+1).startsWith(task)){
    delete data[ticket];changed=true
   }
   if(changed)save()
  }
  return {begin,expose,hinted,note,draftHints,done,clear}
 }
 function submit(el,check,wait){
  if(!active.has(el))return check();
  // A tap on Check may arrive before iOS commits the Japanese conversion.
  el.addEventListener('compositionend',()=>queueMicrotask(()=>{
   if(el.isConnected&&!el.readOnly)check();
  }),{once:true});
  wait();
  el.blur();
 }
 function cancel(el){clearTimeout(pending.get(el));pending.delete(el)}
 // A correct expression can be a prefix of another valid writing. Give the
 // learner a moment after committing text, and never grade during conversion.
 function watch(base,selector,accept,delay=550){
  const schedule=e=>{
   const el=e.target;if(!el.matches?.(selector))return;
   clearTimeout(pending.get(el));
   if(e.type==='compositionstart'){active.add(el);return}
   if(e.type==='compositionend')active.delete(el);
   if(e.isComposing||active.has(el))return;
   const value=el.value;
   pending.set(el,setTimeout(()=>{
    if(value&&el.isConnected&&!el.disabled&&!el.readOnly&&!active.has(el)&&el.value===value)accept(el)
   },delay))
  };
  for(const event of ['compositionstart','compositionend','input'])base.addEventListener(event,schedule)
 }
 function proceed(button,ready=()=>true){
  if(!button)return;
  const path=location.href;
  setTimeout(()=>{
   if(!document.hidden&&button.isConnected&&!button.disabled&&!button.hidden&&location.href===path&&ready())button.click();
  },850)
 }
 function badge(label='拼写通过'){
  return '<span role="status" class="spellPass"><span class="spIcon" aria-hidden="true"><svg viewBox="0 0 32 32"><path d="M7 16l6 6L25 10" fill="none" stroke="white" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>'+Array.from({length:8},(_,i)=>'<i style="--spA:'+i*45+'deg"></i>').join('')+'</span>'+label+'</span>'
 }
 return {badge,readings,cancel,matches,accepts,acceptsN5,n5AliasPrefix,promptWordFormat,promptN5NearWord,promptHomophone,markCourseWordDraft,markN5ShelfWordDraft,wordPracticeAid,submit,watch,proceed,kana,busy:el=>active.has(el)}
})();
