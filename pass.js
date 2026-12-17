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
 // Attested alternatives for bare meaning prompts. The recorded headword
 // and exact audio grader remain tied to the original recording.
 const n5WrittenForms=new Map([
  ['朝ご飯:あさごはん',['朝御飯']],['昼ご飯:ひるごはん',['昼御飯']],['晩ご飯:ばんごはん',['晩御飯']],
  ['観る:みる',['見る']],['鶏肉:とりにく',['とり肉']],['豚肉:ぶたにく',['豚にく']],
  ['飲み物:のみもの',['飲物']],['一人:ひとり',['1人']],['二日:ふつか',['2日']],
  ['二十歳:はたち',['20歳','20才','二十才']]
 ])
 const n5WrittenReadings=new Map([
  ['あさって:あさって',['みょうごにち']],['今年:ことし',['こんねん']],
  ['明日:あした',['みょうにち']],
  ['昨日:きのう',['さくじつ']],
  ['二十歳:はたち',['にじゅっさい','にじっさい']],['いい:いい',['よい']]
 ])
 function acceptsN5(w,val,k,alt){
  const id=typeof k==='string'?w+':'+kana(k):''
  // Alternate orthography is not an alternate pronunciation. In audio-only
  // tasks, retain verified spellings of the same word/reading. 観る→見る is
  // a separate same-sound card, so its bare-meaning alias stays writing-only.
  const forms=alt===null&&id==='観る:みる'?[]:n5WrittenForms.get(id)||[]
  const otherReadings=alt===null?[]:n5WrittenReadings.get(id)||[]
  return accepts(w,val,k,alt,...(n5Aliases.get(w)||[]),...forms,...otherReadings)
 }
 function n5AliasPrefix(w,prefix){return (n5Aliases.get(w)||[]).some(form=>kana(form).startsWith(prefix))}
 // These answers make sense for part or all of a bare Chinese clue, but
 // are not the same target. Never use this table for audio or sentence blanks.
 const n5NearWords=new Map([
  ['朝ご飯:あさごはん:早饭',[['朝食','ちょうしょく'],'你写的是早饭的另一种说法。这题练日常的「……ご飯」表达。']],
  ['晩ご飯:ばんごはん:晚饭',[['夕飯','ゆうはん','夕食','ゆうしょく'],'这也是晚饭。这题练日常的「……ご飯」表达。']],
  ['夕飯:ゆうはん:晚餐',[['晩ご飯','晩御飯','ばんごはん','夕食','ゆうしょく'],'这也是晚餐。这题练和语的两个汉字写法。']],
  ['お手洗い:おてあらい:洗手间',[['といれ'],'你写的是常见的另一种叫法。这题练礼貌的和语说法。']],
  ['トイレ:トイレ:厕所',[['お手洗い','おてあらい','便所','べんじょ'],'这些都指厕所。这题练平时常用的外来语。']],
  ['食べ物:たべもの:食物',[['食物','しょくもつ'],'你写的是另一种说法。这题练日常和语。']],
  ['おじさん:おじさん:叔叔',[['叔父さん','伯父さん'],'两种写法区分亲属辈分。这题练不限定辈分的通用叫法。']],
  ['おばさん:おばさん:阿姨',[['叔母さん','伯母さん'],'这两种写法专指亲属。这张卡练范围更广的通用叫法。']],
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
 // Positive feedback reports the actual accepted reading before showing
 // the card's recorded common reading. No raw input is used as HTML.
 function writtenReading(value,k,show=true){
  const v=kana(String(value||''))
  return show&&/^[ぁ-ゖー]+$/u.test(v)&&v!==kana(k)?v:k
 }
 function promptN4NearWord(id,field,feedback){
  const map={
   b273:[['準備','じゅんび','用意','ようい'],'都能表达准备；这题练收拾行装、打点出门的词。'],
   b294:[['支度','したく','用意','ようい'],'都能表达准备；这题侧重事前筹备。'],
   b607:[['準備','じゅんび','支度','したく'],'都能表达准备；这题侧重把所需物品备好。'],
   b179:[['飛行場','ひこうじょう'],'也是飞机起降的地方。这题练设有航站设施的航空港。'],
   b506:[['空港','くうこう'],'你写的是机场的另一种叫法。这题侧重飞机起降场地。'],
   b131:[['妻','つま'],'也能表示妻子。这题练对外称自己的妻子的传统说法。']
  },near=map[id],input=kana(field.value).replace(/[。！？.!?]+$/u,'');
  if(!near||!near[0].includes(input))return false;
  feedback.textContent=near[1]+' 请换一种写法。本次不计分也不记错。';field.focus();return true
 }
 // Only a fully heard dictation can take this neutral path. The ordinary
 // exact/alias grader runs first; matching another word never awards credit.
 let sounds
 function promptHomophone(key,[w,k],field,feedback){
  // A sentence-ending mark must not turn a verified homophone into a miss.
  // This is strictly a neutral retry, never a perfect answer.
  const input=kana(field.value).replace(/[。！？.!?]+$/u,'')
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
 // Open blanks are real exercises, not typed drafts. These per-turn
 // latches share nothing but a word ID, nonce, date and exposure bit.
 const liveWordHelp=(()=>{
  const prefix='biyori.resume.lower-open.v1.', byScope=new Map(), maxAge=7*86400000;
  const word=id=>typeof id==='string'&&/^[ab](?:0|[1-9][0-9]{0,2})$/.test(id)&&+id.slice(1)<(id[0]==='a'?673:637);
  const scope=s=>s==='n5-card'||s==='n4-spell';
  const savedKey=s=>prefix+'tab.'+s;
  const token=/^[0-9a-f]{24}$/;
  const today=()=>new Date().toLocaleDateString('sv-SE');
  const read=(k,source)=>{try{return JSON.parse(source?source(k):localStorage.getItem(k))}catch{return null}};
  const prior=s=>{try{return JSON.parse(sessionStorage.getItem(savedKey(s)))}catch{return null}};
  const good=(v,s)=>v?.scope===s&&word(v.id)&&typeof v.name==='string'&&token.test(v.nonce||'');
  const key=t=>prefix+t.id+'.'+t.nonce;
  const stamp=r=>Array.isArray(r)&&r.length===2&&Number.isSafeInteger(r[0])&&typeof r[1]==='boolean';
  function done(t){
   if(!t||byScope.get(t.scope)!==t)return;
   byScope.delete(t.scope)
   try{localStorage.removeItem(key(t))}catch{}
   try{if(prior(t.scope)?.nonce===t.nonce)sessionStorage.removeItem(savedKey(t.scope))}catch{}
  }
  function begin(s,id,name,{resume=false}={}){
   if(!scope(s)||!word(id))return null;
   const active=byScope.get(s),carry=active||resume&&prior(s);
   if(good(carry,s)&&carry.id===id&&carry.name===name&&(carry.day===today()||resume)&&stamp(read(key(carry)))){
    byScope.set(s,carry);return carry;
   }
   done(active);
   const nonce=Array.from(crypto.getRandomValues(new Uint8Array(12)),n=>n.toString(16).padStart(2,'0')).join('');
   const t={scope:s,id,name,day:today(),nonce};
   byScope.set(s,t)
   try{localStorage.setItem(key(t),JSON.stringify([Date.now(),false]))}catch{}
   try{sessionStorage.setItem(savedKey(s),JSON.stringify(t))}catch{}
   return t;
  }
  function expose(id){
   if(!word(id))return;
   const start=prefix+id+'.',now=Date.now();
   try{for(const k of Object.keys(localStorage)){
    if(!k.startsWith(start)||!token.test(k.slice(start.length)))continue;
    const r=read(k);
    if(!stamp(r))continue;
    if(r[0]<now-maxAge){localStorage.removeItem(k);continue}
    if(!r[1])localStorage.setItem(k,JSON.stringify([r[0],true]));
   }}catch{}
  }
  return {begin,done,expose,hinted:(t,source)=>!!t&&read(key(t),source)?.[1]===true};
 })();
 function wordAnswerVisible(el){
  if(document.hidden||!el?.isConnected||!el.textContent.trim()||document.querySelector('dialog[open]'))return false;
  const r=el.getBoundingClientRect();
  return r.width>0&&r.height>0&&getComputedStyle(el).visibility==='visible'&&
   el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
 }
 // Called from a visible card, including the native/shared N5 routes.
 // The draft must already contain real input and match the original prompt.
 function markTypedWordDraft(resume,kind,identity){
  return resume.markDraftAssisted(kind,identity)
 }
 function courseWordIdentity(db,id,kind){
  const phase=['due','dictate'].includes(kind)?'dictation':'spelling'
  let count=0,last=0
  for(const row of db?.log||[])if(row?.id===id&&row.type==='词汇'&&(!row.phase||row.phase===phase)){
   count++;last=Math.max(last,Number.isSafeInteger(row.time)?row.time:Date.parse(row.d)||0)
  }
  return [id,kind,'word-v3',count,last]
 }
 function markCourseWordDraft(id){
  try{
   const resume=globalThis.BiyoriResume,prompt=resume?.current('n4-spell')
   if(prompt?.id!==id||!['manual','dictate','new','due'].includes(prompt.phase))return false
   const course=JSON.parse(localStorage.getItem('biyori.union.1')||'null')
   if(course!==null&&!Array.isArray(course.log))return false
   return markTypedWordDraft(resume,'n4-spell',courseWordIdentity(course,id,prompt.phase))||
    markTypedWordDraft(resume,'n4-spell',[id,prompt.phase,course?.log.length||0])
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
 return {badge,readings,cancel,matches,accepts,acceptsN5,n5AliasPrefix,promptWordFormat,promptN5NearWord,promptHomophone,courseWordIdentity,liveWordHelp,wordAnswerVisible,promptN4NearWord,writtenReading,markCourseWordDraft,markN5ShelfWordDraft,wordPracticeAid,submit,watch,proceed,kana,busy:el=>active.has(el)}
})();
