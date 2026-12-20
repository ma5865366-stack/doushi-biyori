/* Recognition-only accents, hiragana and selected usage notes. */
window.BiyoriAdvancedStudy=(()=>{
 const data=window.BiyoriAdvancedStudyData;
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const hira=k=>k.normalize('NFKC').replace(/[ァ-ヶヽヾ]/gu,c=>String.fromCharCode(c.charCodeAt(0)-96))
  .replace(/[ヷ-ヺ]/gu,c=>'わゐゑを'[c.charCodeAt(0)-0x30f7]+'\u3099');
 const enabled=w=>!!w&&data?.[w.id]?.[0]===w.w&&data[w.id][1]?.[0]?.[0]===w.k;
 const converts=w=>enabled(w)&&/[ァ-ヺヽヾ]/u.test(w.k.normalize('NFKC'));
 const visibleReading=w=>converts(w)?hira(w.k):w.k;
 function row([k,counts,source],isAlt){
  const named=isAlt?'<span lang="ja">'+esc(k)+'</span>':'';
  if(source==='V')return '<span class="advStudyAccentChip">'+named+'<b>词内低–高–高</b><span>词尾降点待核对</span></span>';
  if(!counts.length)return '<span class="advStudyAccentChip">'+named+'待核对</span>';
  return counts.map(n=>'<span class="advStudyAccentChip">'+named+'<b>'+n+' 型</b><span>'+(n?'第 '+n+' 拍后下降':'平板／不降')+'</span></span>').join('');
 }
 function pitch(w){
  if(!enabled(w))return '';
  const [,readings,,compound,prosody]=data[w.id], [main,...alts]=readings;
  return '<div class="advStudyAccent"><span class="advStudyAccentLabel">'+(compound?'例词音调':prosody?'短语读法':'东京式音调')+'</span>'+
   (prosody?'<span class="advStudyAccentChip" lang="ja">'+esc(prosody[0])+'</span>':compound?'<span class="advStudyAccentChip"><ruby>'+esc(compound[0])+'<rt>'+esc(compound[1])+'</rt></ruby></span>'+row([compound[1],compound[2],compound[3]],false):row(main,false))+
   (alts.length?'<div class="advStudyAccentExtra" aria-label="其他读音的音调">'+alts.map(r=>row(r,true)).join('')+'</div>':'')+'</div>';
 }
 function note(w){
  if(!enabled(w))return '';
  const n=data[w.id][2], ruby=window.BiyoriStudyNoteRuby;
  if(!n||n[1]!==w.ex)return '';
  if(window.BiyoriUsageCard)return window.BiyoriUsageCard.render('advanced',w.id,n,'advStudyNote');
  return '<section class="wu-memory advStudyNote" aria-label="用法和记忆技巧"><h3>用法</h3><strong>'+
   (ruby?.notes('advanced',w.id,n[0])??esc(n[0]))+'</strong><p>'+(ruby?.notes('advanced',w.id,n[2])??esc(n[2]))+'</p></section>';
 }
 return {converts,visibleReading,pitch,note};
})();
