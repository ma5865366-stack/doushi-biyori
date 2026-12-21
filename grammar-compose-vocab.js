/* Presentation-only word bank. Never mutates grading, progress, or prompts. */
((root)=>{
 'use strict';
 const d=root.BiyoriComposeLexicon;
 // Explicit exclusions also cover grammatical particles accidentally supplied
 // by an older lexicon. ここ and other actual pronouns remain eligible.
 const blocked=/^(?:私(?:たち|達|ども|共)?|わたし(?:たち|ども)?|わたくし(?:たち|ども)?|あたし(?:たち)?|僕(?:たち|達)?|ぼく(?:たち)?|俺(?:たち|達)?|おれ(?:たち)?|我々|われわれ|わし|こちらども|は|が|を|に|へ|で|と|の|へ|も|や|か|ね|よ|な|ぞ|ぜ|さ|だけ|しか|ほど|ばかり|など|とか|より|まで|から|くらい|ぐらい|です|ます|でした|だった|である)$/u;
 function get(c){
  const C=root.BiyoriGrammarContext;
  const key=c?.key||c?.id&&c?.ja&&C?.exerciseId(c.id,c.ja);
  if(!key||!d||!Object.hasOwn(d.rows,key))return null;
  const row=d.rows[key];
  if(row?.[0]!==c.ja)return null;
  const seen=new Set();
  const entries=row[1].flatMap(i=>{
   const entry=d.entries[i];
   if(!entry?.[0]||!entry[1]||!entry[3]||blocked.test(entry[0])||seen.has(entry[0]+'|'+entry[1]))return [];
   seen.add(entry[0]+'|'+entry[1]);return [[entry[0],entry[1],entry[2]||'释义待核',entry[3]]];
  });
  const result=C.shuffle(entries,key+'|composition-vocabulary');
  if(result.length>1&&result.every((entry,i)=>entry===entries[i]))result.push(result.shift());
  return result;
 }
 root.BiyoriComposeWords=Object.freeze({get});
})(typeof window==='object'?window:globalThis);
