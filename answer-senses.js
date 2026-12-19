// Only resolve an already accepted written answer. Never change a recording-based
// grade, infer a reading from bare kanji, or apply a different card's word ID.
const AnswerSenses=(()=>{
 const row=(reading,meaning,jp,zh,word,sentence,native=false)=>Object.freeze({reading,meaning,jp,zh,word,sentence,native})
 const root='reading-audio/'
 const senses={
  '一日':{
   'ついたち':row('ついたち','每月一号（日期）','次の会議は来月の<b><ruby>一日<rt>ついたち</rt></ruby></b>です。','下次会议在下个月一号。',root+'tsuitachi.mp3',root+'tsuitachiSentence.mp3')
  },
  '明日':{
   'あした':row('あした','明天（日常用语）','<b><ruby>明日<rt>あした</rt></ruby></b>は休みです。','明天休息。','n5sound/14.mp3',root+'ashitaSentence.mp3',true),
   'あす':row('あす','明天','<b><ruby>明日<rt>あす</rt></ruby></b>の朝は早く起きて、海を見に行きます。','明天早上我要早起去看海。',root+'asu.mp3',root+'asuSentence.mp3'),
   'みょうにち':row('みょうにち','明天（正式用语）','<b><ruby>明日<rt>みょうにち</rt></ruby></b>、改めてご連絡いたします。','明天我会再次联系您。',root+'myonichi.mp3',root+'myonichiSentence.mp3')
  },
  '開く':{
   // N5's clue explicitly asks about an intransitive opening, not holding a meeting.
   'ひらく':row('ひらく','打开、绽开（花朵等展开）','春になると花が<b><ruby>開<rt>ひら</rt></ruby>く</b>。','到了春天，花就绽放。','n4sound/k514.mp3',root+'hirakuSentence.mp3',true)
  }
 }
 function resolved(w,canonical,value){
  const raw=Spelling.kana(String(value||''))
  // N4's accepted romaji answers can designate the reading as well.
  const reading=({myounichi:'みょうにち',myonichi:'みょうにち',ashita:'あした',asu:'あす'})[raw]||raw
  return reading!==canonical&&Object.hasOwn(senses,w)&&Object.hasOwn(senses[w],reading)?senses[w][reading]:null
 }
 const jp=(s,ruby=true)=>ruby?s.jp:s.jp.replace(/<rt>.*?<\/rt>/g,'');
 const credit=s=>'词音：'+(s.native?'词库录音':'合成语音')+' · 例句：合成语音'
 return {resolved,jp,credit}
})();
