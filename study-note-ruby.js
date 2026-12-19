/* Supplemental Japanese quotes on recognition cards; never used during testing. */
window.BiyoriStudyNoteRuby=(()=>{
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const records=window.BiyoriStudyNoteRubyData;
 function phrase(book,id,input){
  const pieces=records?.[book]?.[id]?.[input];
  if(!pieces)return esc(input);
  return '<span class="noteJapanese" lang="ja">'+pieces.map(([w,k])=>k?'<ruby>'+esc(w)+'<rt>'+esc(k)+'</rt></ruby>':esc(w)).join('')+'</span>';
 }
 function notes(book,id,input){
  let out='',last=0;
  for(const quote of input.matchAll(/「([^」]+)」/g)){
   out+=esc(input.slice(last,quote.index))+'「'+phrase(book,id,quote[1])+'」';last=quote.index+quote[0].length;
  }
  return out+esc(input.slice(last));
 }
 return {phrase,notes};
})();
