// Read-only reconciliation for the cross-course review view.
// The exercise journal stays the source of attempt counts and exact tickets.
// Older module backups can have an active mistake but no journal; its original
// notebook remains authoritative. Never copy stored answers into this page.
(() => {
  'use strict';
  const catalog=window.BiyoriLearningCatalog,ev=window.BiyoriEvidence;
  if(!catalog||!ev)return;
  const phases=Object.freeze({
    meaning:'选义',reverse:'选词',spelling:'拼写',recall:'默写',dictation:'听写',context:'语境'
  });
  const verbModes=['选义','变形','排序','分类','拼写'];
  const forms=['ます形','て形','ない形','た形','なかった形','意志形','ば形','可能形','被动形','使役形'];
  const lanes={N3:'n3',N2:'n2','补充':'other'};
  const object=o=>!!o&&typeof o==='object'&&!Array.isArray(o);
  const date=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&
    new Date(s).toISOString().slice(0,10)===s;
  const time=t=>Number.isSafeInteger(t)&&t>=Date.UTC(2015,0,1)&&t<=Date.now()+86400000;
  const iso=s=>typeof s==='string'&&time(Date.parse(s))&&new Date(s).toISOString()===s;
  const canonical=(k,rows)=>String(+k)===k&&Number.isInteger(+k)&&+k>=0&&!!rows[+k];
  const lower=(e)=>Object.hasOwn(catalog.grammar,e.id);
  const wordModes={选义:'单词辨义',选词:'按词义选日语',拼写:'单词拼写',默写:'单词默写',听写:'单词听写',语境:'例句选词',搭配:'搭配填空',应用:'新语境填空'};
  const grammarModes={识别:'语法辨义',选词:'语法辨义',选义:'语法辨义',填空:'语法填空',排序:'语法排序',造句:'独立造句',辨析:'语法辨析',纠错:'语法纠错',接续:'语法接续填空',搭配:'语法搭配填空',日译中:'语法日译中',中译日:'语法中译日',应用:'语法综合应用'};
  const presentationLabels=Object.freeze({
    'han-to-kana':['选义','看汉字选读音'],
    'kana-to-han':['选词','看假名选汉字'],
    'read-spelling':['拼写','提示拼写读音'],
    'read-recall':['默写','看中文默写读音'],
    'context-kana':['语境','按例句选读音'],
  });
  function modeLabel(e){
    if(e.kind==='grammar'){
      if(e.mode==='拼写')return e.source==='grammar-group'?'语法接续填空':'语法词组填空';
      return grammarModes[e.mode]||e.mode;
    }
    if(e.kind==='word'){
      const caption=typeof e.presentation==='string'&&Object.hasOwn(presentationLabels,e.presentation)&&presentationLabels[e.presentation];
      if(caption&&['advanced','n5','n5-course','n4'].includes(e.source)&&e.mode===caption[0])
        return e.presentation==='read-spelling'&&e.source==='n5'&&['shelf','day'].includes(e.n5Lane)?'拼写读音':caption[1];
      return wordModes[e.mode]||e.mode;
    }
    if(e.kind==='verb'){
      if(e.mode==='听写')return '整句听写';
      if(e.mode==='拼写')return '动词拼写';
      if(e.mode==='变形'){
        const i=/^\d+\.v1(\d)$/.exec(e.exerciseId||'')?.[1];
        return '动词变形'+(i!==undefined?'（'+forms[i]+'）':'');
      }
      return ({选义:'动词辨义',排序:'动词例句排序',分类:'动词分类'})[e.mode]||e.mode;
    }
    return e.mode==='听写'?'专题听写':e.mode==='拼写'?(e.source==='spelling'?'专题拼写（听音）':'专题拼写'):e.mode==='选义'?'专题选义':e.mode;
  }
  const scopeNames=Object.freeze({all:'全部已接入',verbs:'动词',n5:'N5 词汇',n4:'N4 词汇',n3:'N3 词汇',n2:'N2 词汇',
    grammar:'语法',dictation:'听写',other:'补充词汇',special:'专题'});
  function matches(row,scope){
    if(scope==='all')return true;
    if(scope==='dictation')return row.mode==='听写'||row.phase==='dictation'||row.source==='n4-calendar'||row.source==='spelling';
    if(scope==='verbs')return row.kind==='verb';
    if(scope==='grammar')return row.kind==='grammar';
    if(scope==='special')return row.kind==='special';
    return row.kind==='word'&&row.level===({n5:'N5',n4:'N4',n3:'N3',n2:'N2',other:'补充'})[scope];
  }
  function link(e){
    if(e.kind==='verb')return e.mode==='听写'&&e.exerciseId===e.id+'.sentence'&&Number.isInteger(e.id)&&e.id>=0&&e.id<100&&catalog.verbs[e.id]?
      {href:'index.html?dictation='+e.id,text:'打开整句听写'}:
      {href:'index.html#verb-errors',text:'打开动词错题本'};
    if(e.source==='n5'){
      const a=e.exerciseId?.startsWith(e.id+'.')&&ev.n5Task(e.id,e.exerciseId.split('.')[1]);
      return a?.mode===e.mode&&e.inNotebook?{href:'n5.html?retry='+e.id+'-'+a.task,
        text:a.lane==='legacy'?'复练相近题':'回练本题'}:{href:'n5.html?notebook=1',text:'查看 N5 错题本'};
    }
    if(e.source==='n5-course')return {href:'bunpo.html#n5-errors',text:'查看 N5 搭配错题'};
    if(e.source==='n4')return {href:'bunpo.html#four-errors',text:'查看 N4 错题本'};
    if(e.kind==='word'&&Object.hasOwn(lanes,e.level)){
      const root='advanced.html?level='+lanes[e.level];
      if(e.hasAttempt&&['advanced','transfer'].includes(e.source)&&Number.isInteger(e.id)&&catalog.words[e.id]&&
         ev.levelFor(e.id)===e.level&&typeof e.exerciseId==='string'&&e.exerciseId.startsWith(e.id+'.')&&/^[a-z0-9]{1,8}$/.test(e.exerciseId.slice(String(e.id).length+1))){
        const query=new URLSearchParams({transfer:String(e.id),retry:e.exerciseId,retrySource:e.source,retryMode:e.mode});
        return {href:root+'&'+query,text:'回练本题'};
      }
      return {href:root+'&notebook=1',text:'查看词汇错题本'};
    }
    if(e.kind==='special')return {href:e.source==='newyear'?'newyear.html':'listen.html',text:'查看专题练习'};
    if(e.kind==='grammar'){
      if(lower(e))return {href:'bunpo.html#wrong',text:'查看语法错题本'};
      if(/^N[23]-\d\d-\d\d$/.test(e.id)&&['N3','N2'].includes(e.level))
        return {href:'grammar-n32.html#'+e.id+'/practice',text:'打开语法练习'};
    }
    return null;
  }
  const shortcuts=[
    {kind:'verb',href:'index.html#verb-errors',text:'动词错题本'},
    {kind:'word',level:'N5',href:'n5.html?notebook=1',text:'N5 词汇错题本'},
    {kind:'word',level:'N5',href:'bunpo.html#n5-errors',text:'N5 搭配错题'},
    {kind:'word',level:'N4',href:'bunpo.html#four-errors',text:'N4 词汇错题本'},
    ...Object.entries(lanes).map(([level,lane])=>({kind:'word',level,href:'advanced.html?level='+lane+'&notebook=1',text:level+' 词汇错题本'})),
    {kind:'grammar',href:'bunpo.html#wrong',text:'N5 / N4 语法错题本'},
    {kind:'grammar',href:'grammar-n32.html#n3',text:'N3 语法'},
    {kind:'grammar',href:'grammar-n32.html#n2',text:'N2 语法'},
    {kind:'special',mode:'听写',href:'listen.html',text:'专题听写'},
    {kind:'special',mode:'听写',href:'newyear.html',text:'正月练习'}
  ];
  // Old verb exercises saved corrections in the journal but kept their notebook
  // ticket open. Reconcile only the original spelling exercise, not merely
  // the same word. Missing or out-of-order evidence is not a correction.
  function verbSpellingFixes(mistakes,today=ev.ymd(),events){
    const rows=new Map(),matched=new Set(),fixes=new Map();
    if(!Array.isArray(mistakes))return fixes;
    for(const q of mistakes)if(q?.mode===4&&q.f===-1&&Number.isInteger(q.id)&&q.id>=0&&
      catalog.verbs[q.id]&&time(q.missAt))rows.set(q.id,q.missAt);
    if(!rows.size)return fixes;
    try{
      for(const e of events||ev.history()){
        if(!rows.has(e.id)||e.source!=='verbs'||e.mode!=='拼写'||e.exerciseId!==e.id+'.v4'||e.day>today)continue;
        if(e.result==='incorrect'){
          fixes.delete(e.id);matched.delete(e.id);
          // Home saved missAt just before appending the journal entry. An
          // imported or subsequent unrelated miss cannot close this ticket.
          if(Math.abs(e.at-rows.get(e.id))<=5000)matched.add(e.id);
        }else if(e.result==='correct'&&matched.has(e.id)&&e.at>rows.get(e.id)){
          fixes.set(e.id,e.at);matched.delete(e.id);
        }
      }
    }catch{return new Map()}
    return fixes;
  }
  function fromNotebooks(entries,today,events){
    const pending=new Map(Array.from(entries,e=>[ev.ticket(e),{...e,hasAttempt:true}]));
    // Skipped transfer stays a pending task, not a wrong answer in today’s
    // statistics. Match the advanced card without altering attempt totals.
    for(const profile of ev.list('word'))for(const e of profile.unresolved)
      if(e.source==='transfer'&&e.result==='skip'&&e.day<=today&&!pending.has(ev.ticket(e)))
        pending.set(ev.ticket(e),{...e,hasAttempt:true});
    const issues=new Set();
    const load=(key,label)=>{
      try{const v=JSON.parse(localStorage.getItem(key));if(v!==null&&!object(v))throw Error();return v}
      catch{issues.add(label);return null}
    };
    const mark=(e,at=0)=>{
      const k=ev.ticket(e),measured=pending.get(k);
      pending.set(k,measured?{...measured,inNotebook:true}:{...e,day:at?ev.ymd(new Date(at)):null,at,inNotebook:true});
    };
    const close=(e,at)=>{
      const k=ev.ticket(e),old=pending.get(k);
      if(old&&(!old.at||old.at<=at))pending.delete(k);
    };
    const verb=(id,m,f)=>({kind:'verb',source:'verbs',level:catalog.verbs[id][0],id,mode:verbModes[m],
      exerciseId:id+'.v'+m+(f>=0?f:'')});
    const validVerb=(id,m,f)=>Number.isInteger(id)&&id>=0&&!!catalog.verbs[id]&&Number.isInteger(m)&&
      m>=0&&m<verbModes.length&&(m===1?Number.isInteger(f)&&f>=0&&f<forms.length:f===-1);
    const vb=load('doushi-biyori-v1','动词错题本');
    if(vb){
      if(vb.version!==1||!Array.isArray(vb.mistakes)||vb.mistakes.length>catalog.verbs.length*(forms.length+4))
        issues.add('动词错题本');
      else{
        for(const [k,r] of Object.entries(object(vb.resolvedMistakes)?vb.resolvedMistakes:{})){
          const [i,m,f]=k.split('_').map(Number);
          if([i,m,f].join('_')===k&&validVerb(i,m,f)&&time(r?.at))close(verb(i,m,f),r.at);
        }
        const fixed=verbSpellingFixes(vb.mistakes,today,events);
        for(const r of vb.mistakes){
          if(!validVerb(r?.id,r?.mode,r?.f)){issues.add('动词错题本');continue}
          if(time(r.missAt)&&ev.ymd(new Date(r.missAt))>today)continue;
          if(r.mode===4&&fixed.has(r.id)){close(verb(r.id,r.mode,r.f),fixed.get(r.id));continue}
          mark(verb(r.id,r.mode,r.f),time(r.missAt)?r.missAt:0);
        }
      }
    }
    const sentence=load('sentence-hearing-v1','整句听写');
    if(sentence)for(const [raw,x] of Object.entries(sentence)){
      // The sentence module also stores other courses' IDs (100+); their own
      // evidence and routes carry their identity and are not relabelled here.
      if(canonical(raw,catalog.verbs)&&x===0)mark({kind:'verb',source:'verbs',level:catalog.verbs[raw][0],
        id:+raw,mode:'听写',exerciseId:raw+'.sentence'});
      else if(x!==0&&x!==1)issues.add('整句听写');
    }
    const n5=load('biyori.n5.notebook.v1','N5 词汇错题本');
    if(n5)for(const [raw,row] of Object.entries(n5)){
      if(!canonical(raw,catalog.n5)||!object(row)){issues.add('N5 词汇错题本');continue}
      for(const [phase,r] of Object.entries(row)){
        const a=ev.n5Task(+raw,phase);
        if(a?.task!==phase||!object(r)||!iso(r.lastAt)||
          r.presentation!==undefined&&!ev.n5PresentationOK(+raw,phase,r.presentation)||
          r.correctedAt!==null&&(!iso(r.correctedAt)||r.correctedAt<r.lastAt)){
          issues.add('N5 词汇错题本');continue;
        }
        const e={kind:'word',source:'n5',level:'N5',id:+raw,mode:a.mode,exerciseId:raw+'.'+a.suffix,
          n5Lane:a.lane,presentation:r.presentation};
        if(r.correctedAt)close(e,Date.parse(r.correctedAt));
        else if(ev.ymd(new Date(r.lastAt))<=today)mark(e,Date.parse(r.lastAt));
      }
    }
    const adv=load('biyori.advanced.v1','进阶词汇错题本');
    if(adv){
      if(adv.ver!==1||!object(adv.notes))issues.add('进阶词汇错题本');
      else{
        const context=new Map();
        for(const [k,e] of pending)if(e.source==='advanced'&&e.mode==='语境'&&e.kind==='word'){
          const rows=context.get(e.id)||[];rows.push([k,e]);context.set(e.id,rows);
        }
        for(const [raw,mistakes] of Object.entries(adv.notes)){
          if(!canonical(raw,catalog.words)||!object(mistakes)){issues.add('进阶词汇错题本');continue}
          for(const [phase,r] of Object.entries(mistakes)){
            if(phase==='study')continue;
            if(!Object.hasOwn(phases,phase)||!object(r)||typeof r.corrected!=='boolean'||!date(r.date)){
              issues.add('进阶词汇错题本');continue;
            }
            if(r.date>today)continue;
            const id=+raw,e={kind:'word',source:'advanced',level:ev.levelFor(id),id,mode:phases[phase],exerciseId:raw+'.'+phase.slice(0,8)};
            if(phase==='context'){
              // The old notebook stores one slot per word and phase, not a
              // sentence hash. Do not erase an exact older context, or count
              // the same context twice when a corresponding journal exists.
              if(!r.corrected&&context.has(id)){
                for(const [k,row] of context.get(id))pending.set(k,{...row,inNotebook:true});
                continue;
              }
              if(r.corrected)continue;
            }
            if(r.corrected){
              const k=ev.ticket(e),old=pending.get(k);
              if(old?.day<=r.date)pending.delete(k);
            }else{
              const k=ev.ticket(e),measured=pending.get(k);
              pending.set(k,measured?{...measured,inNotebook:true}:{...e,day:r.date,at:Date.parse(r.date),inNotebook:true});
            }
          }
        }
      }
    }
    return {entries:[...pending.values()],issues:[...issues]};
  }
  window.BiyoriNotebookView=Object.freeze({verbSpellingFixes,fromNotebooks,modeLabel,matches,scopeNames,shortcuts,link});
})();
