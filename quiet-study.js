/* Same browser-wide preference across study pages; no learning data is touched. */
(() => {
 'use strict';
 const key='biyori.study.quiet.v1';
 const selector='input[data-study-quiet]';
 let quiet=false;
 try{quiet=localStorage.getItem(key)==='1'}catch{}
 function show(){for(const input of document.querySelectorAll(selector))input.checked=quiet}
 function apply(value,save){
  const prev=quiet;quiet=!!value;
  if(save)try{localStorage.setItem(key,quiet?'1':'0')}catch{}
  show();
  if(prev===quiet)return;
  if(quiet)window.PagesVoice?.stop?.();
  window.dispatchEvent(new CustomEvent('biyori:quietchange',{detail:{enabled:quiet}}));
 }
 function mount(container){
  if(!container||container.querySelector(selector))return;
  const row=document.createElement('label'), check=document.createElement('input'), text=document.createElement('span'), title=document.createElement('strong'), hint=document.createElement('small');
  row.className='study-quiet-setting';
  check.type='checkbox';check.dataset.studyQuiet='';check.checked=quiet;check.setAttribute('aria-label','静音学习');
  title.textContent='静音学习';hint.textContent='开启后不自动播放，仍可点按试听。';
  text.append(title,hint);row.append(check,text);container.append(row);
 }
 document.addEventListener('change',e=>{if(e.target.matches?.(selector))apply(e.target.checked,true)});
 window.addEventListener('storage',e=>{if(e.key===key||e.key===null)apply(e.newValue==='1',false)});
 function syncLive(){
  try{apply(localStorage.getItem(key)==='1',false)}catch{}
 }
 function grammarSettings(){
  for(const node of document.querySelectorAll('[data-grammar-quiet]'))mount(node);
 }
 window.addEventListener('pageshow',syncLive);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncLive()});
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',grammarSettings,{once:true});
 else grammarSettings();
 window.BiyoriQuiet=Object.freeze({enabled:()=>quiet,mount});
})();
