/* Presentation only. Never feed these strings back into answer checking or audio. */
window.BiyoriReadingDisplay=Object.freeze({
 kana(value) {
  return String(value??'')
   .replace(/[\uff66-\uff9f]+/gu,part=>part.normalize('NFKC'))
   .replace(/[ァ-ヶヽヾ]/gu,c=>String.fromCharCode(c.charCodeAt(0)-96))
   .replace(/[ヷ-ヺ]/gu,c=>'わゐゑを'[c.charCodeAt(0)-0x30f7]+'\u3099');
 }
});
