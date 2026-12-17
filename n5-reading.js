// A visible spelling hint may already be an accepted Japanese spelling.
// Keep the original word IDs, readings/aliases and dictation grader intact.
globalThis.N5Reading=(()=>{
 const instruction='同形词，请用假名写读音',placeholder=Ten.readingPlaceholder
 const copyable=(clue,w,k,alt)=>Ten.needsReading(clue,input=>Spelling.acceptsN5(w,input,k,alt))
 const accepts=(clue,w,value,k,alt)=>Spelling.acceptsN5(w,value,k,alt)&&
  (Ten.kanaText(value)||!copyable(clue,w,k,alt))
 function neutral(clue,w,k,alt,field,feedback){
  return copyable(clue,w,k,alt)&&Ten.readingFeedback(field,feedback,input=>
   Spelling.acceptsN5(w,input,k,alt)||Spelling.kana(input)===Spelling.kana(clue))
 }
 const kinds={meaning:'han-to-kana',reverse:'kana-to-han',spelling:'read-spelling',recall:'read-recall'}
 const names={meaning:'看汉字选读音',reverse:'看假名选汉字',spelling:'提示拼写读音',recall:'看中文默写读音'}
 const presentation=(phase,[w,k,z,alt])=>Object.hasOwn(kinds,phase)&&copyable(z,w,k,alt)?kinds[phase]:''
 // In a cloze, an option is exactly the displayed headword, not any
 // arbitrary alias. Test the actual text on either side of the gap and
 // the visible translation. Never blank out the entire Chinese clue.
 function sceneReading([w],parts){
  return /\p{Script=Han}/u.test(w)&&parts.some(part=>String(part)
   .replace(/<rt>.*?<\/rt>|<[^>]+>/gu,'').normalize('NFKC').includes(w.normalize('NFKC')))
 }
 function choice(row,phase,parts){
  const [w,k,,alt]=row,scene=phase==='context',reverse=phase==='reverse'
  const kind=scene?sceneReading(row,parts)&&'context-kana':presentation(phase,row)
  if(!kind)return {}
  return {
   kind,title:scene?'例句选读音':names[phase],stepLabel:scene?'例句':reverse?'选字':'读音',
   ...(scene?{}:{prompt:reverse?k:w,promptLang:'ja'}),optionLang:'ja',
   label:([word,reading])=>reverse?word:Spelling.kana(reading),
   eligible:([word,reading,,other])=>/^[\p{Script=Han}々]+$/u.test(word)&&Ten.kanaText(reading)&&
    !Spelling.acceptsN5(w,reading,k,alt)&&!Spelling.acceptsN5(word,k,reading,other)
  }
 }
 return Object.freeze({instruction,placeholder,copyable,accepts,neutral,presentation,names,sceneReading,choice})
})()
