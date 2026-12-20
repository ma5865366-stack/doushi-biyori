/* Recognition-only N4 reading and usage annotations. */
window.N4StudyAddons=(()=>{
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const data=window.N4StudyAddonData;
 function reading(k,after=false){
  const normalized=k.normalize('NFKC'),changed=/[ァ-ヺヽヾ]/u.test(normalized);
  if(changed!==after)return '';
  const hira=changed?normalized.replace(/[ァ-ヶヽヾ]/gu,c=>String.fromCharCode(c.charCodeAt(0)-96))
   .replace(/[ヷ-ヺ]/gu,c=>'わゐゑを'[c.charCodeAt(0)-0x30f7]+'\u3099'):k;
  return '<div class="n4Kana" lang="'+(changed?'ja-Hira':'ja')+'">'+esc(hira)+'</div>';
 }
 function row([k,levels,source],withKana){
  const y=withKana?'<span lang="ja">'+esc(k)+'</span>':'';
  if(source==='P'&&levels.length)return '<span class="n4PitchPattern">'+y+'<b>短语读法</b><span>第 '+levels.join('、')+' 拍后各下降</span></span>';
  if(source==='R'&&levels.length)return '<span class="n4PitchPattern n4PitchPending">'+y+'<b>构词参考</b><span>第 '+levels[0]+' 拍后可降，读法有变体</span></span>';
  if(!levels.length)return '<span class="n4PitchPattern n4PitchPending">'+y+'待核对</span>';
  return levels.map(n=>'<span class="n4PitchPattern">'+y+'<b>'+n+' 型</b><span>'+(n?'第 '+n+' 拍后下降':'平板／不降')+'</span></span>').join('');
 }
 function entry(id,w,k){
  const x=data?.[Number(id.slice(1))];
  return x?.[0]===w&&x[1]?.[0]?.[0]===k?x:null;
 }
 function pitch(id,w,k){
  const x=entry(id,w,k);if(!x)return '';
  const [main,...alt]=x[1];
  return '<div class="n4Pitch"><span class="n4PitchLabel">东京式音调</span>'+row(main,false)+
   (alt.length?'<div class="n4PitchExtra" aria-label="其他读音的音调">'+alt.map(y=>row(y,true)).join('')+'</div>':'')+'</div>';
 }
 function memory(id,w,k,example){
  const m=entry(id,w,k)?.[2];if(!m||m[1]!==example)return '';
  if(window.BiyoriUsageCard)return window.BiyoriUsageCard.render('n4',id.slice(1),m,'n4Usage');
  return '<section class="wu-memory n4Usage" aria-label="用法和记忆技巧"><h3>用法</h3><strong>'+(window.BiyoriStudyNoteRuby?.notes('n4',id.slice(1),m[0])??esc(m[0]))+'</strong><p>'+(window.BiyoriStudyNoteRuby?.notes('n4',id.slice(1),m[2])??esc(m[2]))+'</p></section>';
 }
 return {reading,pitch,memory};
})();
