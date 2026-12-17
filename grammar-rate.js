/* One origin-local default for N5–N2 headwords and grammar, separate from contextual vocabulary example controls. */
window.BiyoriGrammarRate=(()=>{
  'use strict';
  const key='biyori.grammar.voice-rate.v1', normal=.9, slow=.68;
  const options=[.75,.85,.9,1,1.1,1.25];
  let chosen=normal;
  const rate=explicit=>Number(explicit)===slow?slow:chosen;
  const mount=document.querySelector('[data-grammar-rate]');
  let select,warning;
  const valid=value=>options.includes(Number(value))?Number(value):normal;
  function sync(){
    try{
      chosen=valid(localStorage.getItem(key));
      if(warning)warning.hidden=true;
    }catch{}
    if(select)select.value=String(chosen);
  }
  function show(){mount.hidden=false}
  if(mount){
    mount.innerHTML='<label for="grammarVoiceRate">单词与语法语速</label>'+
      '<select id="grammarVoiceRate" aria-describedby="grammarRateHint">'+
      options.map(n=>'<option value="'+n+'">'+n+'×</option>').join('')+'</select>'+
      '<small id="grammarRateHint">单词和语法例句的普通、自动朗读共用；慢速固定 0.68×。</small>'+
      '<span class="grammar-rate-warning" role="status" hidden>无法保存语速，本页仍可使用。</span>';
    select=mount.querySelector('select');
    warning=mount.querySelector('.grammar-rate-warning');
    select.addEventListener('change',()=>{
      chosen=valid(select.value);
      select.value=String(chosen);
      try{localStorage.setItem(key,String(chosen));warning.hidden=true}
      catch{warning.hidden=false}
    });
    show();
    window.addEventListener('hashchange',show);
  }
  sync();
  window.addEventListener('storage',e=>{if(e.key===key||e.key===null)sync()});
  window.addEventListener('pageshow',sync);
  return Object.freeze({rate});
})();
