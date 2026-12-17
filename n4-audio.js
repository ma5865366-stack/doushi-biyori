// Original native audio, or a Japanese device voice.
const N4Audio=(()=>{
 const local={6:831,35:659,68:893,79:671,99:559,115:537,141:690,147:529,148:548,164:510,166:518,184:905,247:600,248:850,250:858,305:916,403:927,404:812,405:820,415:623,436:950,438:499,454:969,475:679,483:647,484:480,520:772,556:961,565:612,597:725}
 const commons=new Set([83,633]), kanjiAlive=new Set(N4KanjiAlive)
 const rates=[.75,.9,1,1.15]
 const index=id=>Number(id.slice(1))
 function file(id,usage=false){
  const i=index(id)
  if(usage)return [null,'例句朗读']
  if(commons.has(i))return ['n4sound/h'+i+'.wav','真人读音']
  if(local[i])return ['native/'+local[i]+'.mp3','真人读音']
  if(kanjiAlive.has(i))return ['n4sound/k'+i+'.mp3','真人读音']
  return [null,'日语朗读']
 }
 const speedKey=scene=>scene?'biyori-n4-example-speed':'biyori-n4-audio-speed'
 const rateId=scene=>scene?'n4SceneRate':'n4Rate'
 function rate(scene=false){
  if(!scene&&window.BiyoriGrammarRate)return window.BiyoriGrammarRate.rate()
  try{const val=Number(localStorage.getItem(speedKey(scene)));if(rates.includes(val))return val}catch{}
  return scene ? .9 : 1
 }
 function controls(scene=false){
  if(!scene&&window.BiyoriGrammarRate)return ''
  const label=scene?'例句语速':'单词语速'
  return '<label class="n4Rate"><span>'+label+'</span><select aria-label="'+label+'" id="'+rateId(scene)+'">'+rates.map(x=>'<option value="'+x+'" '+(x===rate(scene)?'selected':'')+'>'+x+'×</option>').join('')+'</select></label>'
 }
 function bind(){
  for(const scene of [false,true]){
   const el=document.getElementById(rateId(scene))
   if(el)el.onchange=()=>{
    const speed=Number(el.value)
    if(!rates.includes(speed))return
    try{localStorage.setItem(speedKey(scene),el.value)}catch{}
    const audio=document.getElementById('audio')
    if(audio&&audio.n4Sentence===scene)audio.playbackRate=speed
   }
  }
 }
 return {file,rate,controls,bind}
})()
