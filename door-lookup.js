/* Verified search alias, not a replacement meaning or an accepted answer. */
globalThis.BiyoriDoorLookup=(()=>{
 const rows=Object.freeze([
  Object.freeze({word:'開ける',kana:'あける',pattern:'ドアを開ける',note:'他动词 · 把门打开'}),
  Object.freeze({word:'開く',kana:'あく',pattern:'ドアが開く',note:'自动词 · 门开了'})
 ]);
 const matches=query=>/^(?:打)?[开開][门門]$/.test(query.normalize('NFKC').trim());
 const entry=(word,kana)=>rows.find(row=>row.word===word&&row.kana===kana);
 return Object.freeze({matches,entry,rows});
})();
