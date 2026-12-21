/* Display dictionary part of speech without guessing from spelling or word endings. */
window.BiyoriWordPOS=(()=>{
 'use strict';
 const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
 const semantic=new Set(['名词','形式名词','副词','い形容词','な形容词','形容词','感叹词','接续词','连词','代词','连体词','助词','助动词','量词','数词','接头词','接尾词','接尾名词','惯用语','短语','可接の','连体修饰','拟声词','拟态词']);
 function data(level,id){
  const value=window.BiyoriStarterWordPOS?.[level]?.[id];
  return Array.isArray(value)?value:typeof value==='string'?value.split(/[・、/]/):[];
 }
 function kinds(level,id,raw,word){
  let parts=typeof raw==='string'&&raw.trim()?raw.split('・'):data(level,id);
  parts=[...new Set(parts.map(x=>String(x).trim()).filter(Boolean))];
  const equivalents={'可接する':'サ变','自动词用法':'自动词','他动词用法':'他动词','惯用表达':'惯用语','后缀':'接尾词','前缀':'接头词'};
  const tokens=parts.map(x=>Object.hasOwn(equivalents,x)?equivalents[x]:x.startsWith('副词')?'副词':x);
  const vi=tokens.includes('自动词')||tokens.includes('自他两用');
  const vt=tokens.includes('他动词')||tokens.includes('自他两用');
  const verb=vi||vt||tokens.some(x=>/五段|一段|サ变|カ变|^动词$/.test(x));
  const pos=[...new Set(tokens.filter(x=>semantic.has(x)))];
  // Keep classes rather than stripping a verified adjective/nominal use
  // when a noun can also take する. Self/other labels describe the verbs.
  const chips=pos.map(label=>({label,type:label==='副词'?'adverb':''}));
  if(verb)chips.push({label:tokens.some(x=>x.includes('サ变'))?'动词（する）':'动词',type:'verb'});
  if(vi||vt)chips.push({label:vi&&vt?'自他两用':vi?'自动词':'他动词',type:vi&&vt?'both':vi?'vi':'vt',title:vi&&vt?'不同义项可以分别作自动词或他动词':'该词的动词用法'});
  if(word==='あまり'&&pos.includes('副词'))chips.push({label:'常接否定',type:'note'});
  return chips;
 }
 function render(level,id,raw,word){
  const chips=kinds(level,id,raw,word);
  if(!chips.length)return '';
  return '<span class="wordKinds" role="group" aria-label="词性与自他分类">'+chips.map(({label,type,title})=>'<span class="posChip '+type+'"'+(title?' title="'+esc(title)+'"':'')+'>'+esc(label)+'</span>').join('')+'</span>';
 }
 return Object.freeze({render,kinds});
})();
