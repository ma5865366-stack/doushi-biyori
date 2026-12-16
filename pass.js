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
  'お手洗い':['お手あらい','おて洗い'],'出かける':['出掛ける']
 }))
 // These are alternate readings of the specific vocabulary card, not
 // aliases for its audio. The shared course passes null for dictation.
 const n5WrittenReadings=new Map([
  ['明日:あした',['みょうにち']],
  ['昨日:きのう',['さくじつ']],
  ['二十歳:はたち',['にじゅっさい','にじっさい']]
 ])
 function acceptsN5(w,val,k,alt){
  const additional=alt===null||typeof k!=='string'?[]:n5WrittenReadings.get(w+':'+kana(k))||[]
  return accepts(w,val,k,alt,...(n5Aliases.get(w)||[]),...additional)
 }
 function n5AliasPrefix(w,prefix){return (n5Aliases.get(w)||[]).some(form=>kana(form).startsWith(prefix))}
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
 return {badge,readings,cancel,matches,accepts,acceptsN5,n5AliasPrefix,submit,watch,proceed,kana,busy:el=>active.has(el)}
})();
