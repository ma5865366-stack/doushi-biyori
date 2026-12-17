// listen.html has its own offline decks and native player. Keep its clips
// embedded; the launcher only stores a stable bank index, never a recording.
(() => {
  'use strict';
  const resume=window.BiyoriResume;
  const kind='listen';
  // A reload is local to this tab. Never steal another tab's current question.
  const tabKey='biyori.listen.tab.v1',address=location.pathname+location.search+location.hash;
  let pinned;
  try{
    const v=JSON.parse(sessionStorage.getItem(tabKey));
    if(performance.getEntriesByType('navigation')[0]?.type==='reload'&&v?.address===address)pinned=v.details;
  }catch{}
  const entry=pinned||(resume?.requested(kind)?resume.current(kind):null);
  const field=$('answer');
  let drop,details;
  const previousFill=fill,previousGrade=grade;

  // Playback is checked inside listen.html, even if this optional resume
  // script fails to load. Never reconstruct listening credit from a draft.
  function mark(subscribeOnly=false){
    const index=banks[d].indexOf(current());
    if(index===-1)return;
    const phase=quiz?(d===3?'challenge':'write'):'read';
    details={mode:d,index,phase,filter,sub:assisted?'hint':'open'};
    try{sessionStorage.setItem(tabKey,JSON.stringify({address:location.pathname+location.search+location.hash,details}))}catch{}
    if(!subscribeOnly)resume?.mark(kind,details);
    if(quiz)drop=resume?.bind(field,kind,details,[d,index],100);
  }
  // Switching tabs, loop mode and filters can reuse the same physical field.
  // Replace the node's draft subscription rather than replay old listeners.
  fill=function(){
    const prior=resume?.current(kind);
    previousFill();
    if(quiz&&prior?.mode===d&&prior.index===banks[d].indexOf(current())&&prior.sub==='hint'&&
       window.BiyoriEvidence?.ymd(new Date(prior.at))===window.BiyoriEvidence?.ymd())assisted=true;
    mark();
  };
  grade=async function(manual){
    if(saving)return;
    const wasPassed=passed,token=serial;
    await previousGrade(manual);
    if(token!==serial||!quiz||wasPassed||!details)return;
    if(passed){
      drop?.();resume?.clear(kind,{mode:d,index:details.index});
      try{sessionStorage.removeItem(tabKey)}catch{}
    }else if(assisted){
      details.sub='hint';resume?.mark(kind,details);
    }
  };
  // Don't replace a newer bookmark just because an old tab was opened.
  $('play').addEventListener('click',()=>{if(!quiz&&!passed)mark()});
  if(!entry&&quiz)mark(!new URLSearchParams(location.search).has('special'));
  if(entry&&Number.isInteger(entry.mode)&&Number.isInteger(entry.index)&&banks[entry.mode]?.[entry.index]){
    const row=banks[entry.mode][entry.index];
    const writing=!!entry.mode&&(entry.phase==='write'||entry.phase==='challenge'),state=statusOf(row);
    const which=entry.filter==='todo'&&!['pass','known'].includes(state)||entry.filter==='miss'&&state==='miss'?entry.filter:'all';
    // A restored quiz must never render its answer in an intermediate read view.
    openTab(entry.mode,writing,row,which);
    if(quiz&&d!==3)$('notice').textContent='已恢复上次输入。请重听本题再作答。';
  }
})();
