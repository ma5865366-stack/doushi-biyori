/* Recognition-only usage annotation renderer. Data rows: title, example, explanation, optional caution, optional label. */
window.BiyoriUsageCard=(()=>{
 'use strict';
 const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const labels=new Set(['搭配','助词','易错','语体','语气','辨析','句型','词义','词形','语境','用法','程度','接续','读音']);
 function cautionAt(text){
  // Only separate an explicitly signposted trailing caution, not a negation inside a Japanese quote.
  const final=text.match(/(?:[。；;])\s*((?:注意(?:[：:]|(?=别|不要|不能))|易错[：:]|不要|别把|别和|别用|不能用|不能写)[^。；;]+[。！!]?)$/u);
  return final ? text.lastIndexOf(final[1]) : -1;
 }
 function render(book,id,record,layout=''){
  if(!Array.isArray(record)||typeof record[0]!=='string'||!record[0].trim())return '';
  const [title,example,comment,explicit,category]=record;
  const ruby=window.BiyoriStudyNoteRuby;
  const format=s=>{
   let out='',end=0;
   for(const quote of s.matchAll(/「([^」]+)」/gu)){
    out+=escape(s.slice(end,quote.index))+'<span class="wu-quote">「'+(ruby?.phrase(book,id,quote[1])??escape(quote[1]))+'」</span>';
    end=quote.index+quote[0].length;
   }
   return out+escape(s.slice(end));
  };
  let body=typeof comment==='string'?comment.trim():'';
  let caution=typeof explicit==='string'?explicit.trim():'';
  const split=!caution?cautionAt(body):-1;
  if(split>0){caution=body.slice(split);body=body.slice(0,split).trimEnd();}
  const row=(type,label,value,lang='')=>value?'<div class="wu-row wu-row--'+type+'"><dt>'+label+'</dt><dd'+(lang?' lang="'+lang+'"':'')+'>'+value+'</dd></div>':'';
  const style=layout==='n4Usage'||layout==='advStudyNote'?' '+layout:'';
  return '<section class="wu-memory wu-structured'+style+'" aria-label="重点用法">'+
   '<h3 class="wu-title">重点用法</h3><dl class="wu-detail">'+
   row('rule',labels.has(category)&&!(category==='易错'&&caution)?category:'要点',format(title))+
   row('example','例句',typeof example==='string'&&example.trim()?ruby?.phrase(book,id,example)??escape(example):'','ja')+
   row('explain','说明',body?format(body):'')+
   row('caution','易错',caution?format(caution):'')+
   '</dl></section>';
 }
 return Object.freeze({render});
})();
