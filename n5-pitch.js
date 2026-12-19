/* Tokyo-style citation-form pitch accents. Source and licenses: n5-pitch-sources.txt. */
globalThis.BiyoriN5Pitch=(()=>{
 const table=globalThis.BiyoriN5PitchData;
 const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const label=n=>n===0?'平板／不降':'第 '+n+' 拍后下降';
 function view(row,showReading){
  const [reading,levels]=row;
  const kana=showReading?'<span lang="ja">'+esc(reading)+'</span>':'';
  if(!levels.length)return '<span class="n5PitchPattern n5PitchEmpty">'+kana+'待核对</span>';
  return levels.map(n=>'<span class="n5PitchPattern">'+kana+'<b>'+n+' 型</b><span>'+label(n)+'</span></span>').join('');
 }
 function render(i,w,k){
  const entry=table?.[i];
  if(!entry||entry[0]!==w||entry[1][0]?.[0]!==k)return '';
  const [main,...alternates]=entry[1];
  return '<div class="n5Pitch"><span class="n5PitchLabel">东京式音调</span>'+view(main,false)+
   (alternates.length?'<div class="n5PitchExtra" aria-label="其他读音的音调">'+alternates.map(row=>view(row,true)).join('')+'</div>':'')+'</div>';
 }
 return {render};
})();
