// listen.html has its own offline decks and native player. Keep its clips
// embedded; the launcher only stores a stable bank index, never a recording.
(() => {
  'use strict';
  const resume=window.BiyoriResume;
  const kind='listen';
  const entry=resume?.requested(kind)?resume.current(kind):null;
  const field=$('answer');
  let heard=-1,started=-1,drop,details,loading=false;
  const previousFill=fill,previousGrade=grade;

  audio.addEventListener('playing',()=>{started=serial});
  audio.addEventListener('ended',()=>{if(started===serial)heard=serial});
  function mark(subscribeOnly=false){
    if(loading)return;
    const index=banks[d].indexOf(current());
    if(index===-1)return;
    const phase=quiz?(d===3?'challenge':'write'):'read';
    details={mode:d,index,phase,filter,sub:assisted?'hint':'open'};
    if(!subscribeOnly)resume?.mark(kind,details);
    if(quiz)drop=resume?.bind(field,kind,details,[d,index],100);
  }
  // Switching tabs, loop mode and filters can reuse the same physical field.
  // Replace the node's draft subscription rather than replay old listeners.
  fill=function(){
    const prior=resume?.current(kind);
    previousFill();
    if(!loading&&quiz&&prior?.mode===d&&prior.index===banks[d].indexOf(current())&&prior.sub==='hint')assisted=true;
    mark();
  };
  grade=function(manual){
    if(quiz&&!passed&&(d===1||d===2)&&heard!==serial){
      if(manual)$('missNote').textContent='还没完整播放这道题，不记错。请播放后再作答。';
      return;
    }
    const wasPassed=passed;
    previousGrade(manual);
    if(!quiz||wasPassed||!details)return;
    if(passed){
      drop?.();resume?.clear(kind,{mode:d,index:details.index});
    }else if(assisted&&!loading){
      details.sub='hint';resume?.mark(kind,details);
    }
  };
  // Don't replace a newer bookmark just because an old tab was opened.
  $('play').addEventListener('click',()=>{if(!quiz&&!passed)mark()});
  if(!entry&&quiz)mark(true);
  if(entry&&Number.isInteger(entry.mode)&&Number.isInteger(entry.index)&&banks[entry.mode]?.[entry.index]){
    const row=banks[entry.mode][entry.index];
    loading=true;
    openTab(entry.mode);
    quiz=!!d&&(entry.phase==='write'||entry.phase==='challenge');
    const which=['todo','miss','all'].includes(entry.filter)&&subset(entry.filter).includes(row)?entry.filter:'all';
    loading=false;
    refresh(which,row,false);
    if(quiz&&d!==3)$('notice').textContent='已恢复上次输入。请重听本题再作答。';
  }
})();
