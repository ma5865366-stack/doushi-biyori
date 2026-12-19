// 動詞日和 · local learning evidence. One writer per random journal segment.
// Never save answers, prompts, voice data, URLs, names, or arbitrary event fields.
(() => {
  'use strict';
  const catalog = window.BiyoriLearningCatalog;
  const prefix = 'biyori.evidence.v1.', contextPrefix = 'biyori.grammar.context.v1.';
  const app = 'biyori.learning-evidence', version = 1;
  // Compact source codes are append-only: old device backups keep their IDs.
  const sources = ['studio','grammar-group','advanced','transfer','verbs','legacy','n5','hearing','spelling','newyear'];
  // Pinned public catalogue labels, in original deck order (not the filtered
  // or shuffled UI). Journal records themselves never contain text or URLs.
  const specialLabels = {"hear1":["できる","新しい","始まる","学生","少ない","長い","質問","答える","健康","家庭","音楽","並ぶ","幸せ","静か","毎年","祈る","ようやく","日本人","家族","見る","思い出す","番組","正月","忘れる","資料","届く","思う","行く","言う","時間","入る","作る","多い","会社"],"hear2":["食べる","飲む","行く","来る","帰る","見る","聞く","読む","書く","話す","買う","待つ","会う","起きる","寝る","する","勉強する","遊ぶ","泳ぐ","休む","乗る","降りる","歩く","走る","入る","出る","開ける","閉める","ある","いる","作る","使う","洗う","着る","切る","借りる","貸す","教える","習う","死ぬ","開く","閉まる","始まる","始める","止まる","止める","決まる","決める","変わる","変える","考える","思う","知る","覚える","忘れる","探す","見つける","手伝う","持つ","運ぶ","急ぐ","遅れる","乗り換える","通う","住む","働く","やめる","準備する","予約する","説明する","増える","増やす","減る","減らす","続く","続ける","上がる","上げる","下がる","下げる","申し込む","断る","選ぶ","比べる","調べる","伝える","受け取る","届ける","間に合う","慣れる","役立つ","支える","守る","求める","認める","取り組む","含む","表す","参加する","確認する"],"spell3":["促す","補う","検討する","応じる","見直す","省く","備える","取り戻す","示す","判断する","与える","維持する","提案する","延期する","賛成する","追い越す","失う","破る","逃す","得る","落ち着く","防ぐ","避ける","延ばす","加える","雇う","悩む","訪れる","現れる","恐れる","傾く","傷つく","限る","通す","合わせる","書き込む","行う","伸ばす","尋ねる","解ける"],"newyear":["大晦日","初詣","生放送","行列ができる","健康を祈る","できる","新しい","始まる","学生","少ない","長い","質問","答える","健康","家庭","音楽","並ぶ","幸せ","静か","毎年","祈る","ようやく","日本人","家族","見る","思い出す","番組","正月","紅白歌合戦","忘れる","資料","届く","思う","行く","言う","時間","入る","作る","多い","会社"]};
  function specialCard(source,id,suffix){
    if(!Number.isSafeInteger(id)||id<0)return null;
    let key,at,mode;
    if(source==='newyear'){
      const kinds={spell:'拼写',meaning:'选义',sentence:'听写'};
      if(!Object.hasOwn(kinds,suffix))return null;
      key='newyear';at=id;mode=kinds[suffix];
    }else if(suffix==='listen'&&source==='hearing'){
      const deck=Math.floor(id/1000);
      if(deck!==1&&deck!==2)return null;
      key='hear'+deck;at=id%1000;mode='听写';
    }else if(suffix==='listen'&&source==='spelling'&&Math.floor(id/1000)===3){
      key='spell3';at=id%1000;mode='拼写';
    }else return null;
    const label=specialLabels[key][at];
    if(typeof label!=='string')return null;
    const href=source==='newyear'?'newyear.html?special='+suffix+'-'+id:'listen.html?special='+id;
    return {label,mode,href};
  }
  const modes = ['认读','选义','选词','拼写','默写','听写','语境','搭配','应用','识别','填空','排序','造句','纠错','接续','辨析','中译日','日译中','对话','短文','翻译','练习','变形','分类','阅读'];
  const results = ['read','correct','incorrect','skip','reveal','self'];
  const errors = ['','助词','语序','变形','接续','辨义','造句','拼写','时态','自他动词','听辨','选词','搭配','语境'];
  // Presentation is optional display metadata; do not change mode, ticket or
  // score. v1 grammar keeps its existing ninth-field review gap array.
  const wordPresentations=Object.freeze({
    'han-to-kana': ['选义','meaning'],
    'kana-to-han': ['选词','reverse'],
    'read-spelling': ['拼写','spelling'],
    'read-recall': ['默写','recall'],
  });
  function wordPresentationOK(source,mode,suffix,value,id){
    if(source==='n5')return n5PresentationOK(id,suffix,value,mode);
    return source==='advanced'&&typeof value==='string'&&Object.hasOwn(wordPresentations,value)&&
      wordPresentations[value][0]===mode&&wordPresentations[value][1]===suffix;
  }
  // Fixed N5 task identities. The content stamp on a context key is checked
  // against the actual trusted deck at the practice entry point, not imported text.
  const n5Phases=Object.freeze({meaning:'选义',reverse:'选词',spelling:'拼写',recall:'默写',dictation:'听写',context:'语境'});
  function n5Task(id,raw){
    if(!Number.isInteger(id)||id<0||id>=673||typeof raw!=='string')return null;
    const task=raw==='dictatio'?'dictation':raw;
    let phase,lane,scene;
    if(Object.hasOwn(n5Phases,task)){
      phase=task;lane=['spelling','context'].includes(task)?'legacy':'group';
    }else if(task==='fspell'||task==='gspell'||task==='dspell'){
      phase='spelling';lane={f:'shelf',g:'group',d:'day'}[task[0]];
    }else if(/^q[dgs0-2][a-z0-9]{6}$/.test(task)){
      scene=task[1];
      if(/[0-2]/.test(scene)&&id!==670)return null;
      phase='context';lane=scene==='g'?'group':'day';
    }else return null;
    return {task,phase,lane,mode:n5Phases[phase],suffix:task.slice(0,8),...(scene?{scene}:{})};
  }
  function n5PresentationOK(id,key,value,mode){
    const a=n5Task(id,key);
    return !!a&&(!mode||a.mode===mode)&&(a.scene&&value==='context-kana'||
      typeof value==='string'&&Object.hasOwn(wordPresentations,value)&&wordPresentations[value][1]===a.phase);
  }
  function n5PendingOK(id,k,p){
    const a=n5Task(id,p?.task),n=Date.parse(p?.at);
    return object(p)&&exact(p,['task','at'])&&a?.lane==='day'&&((k==='s'&&a.phase==='spelling')||(k==='q'&&a.phase==='context'))&&
      typeof p.at==='string'&&Number.isFinite(n)&&n>=Date.UTC(2015,0,1)&&n<=Date.now()+86400000&&new Date(n).toISOString()===p.at;
  }
  // Fixed stage IDs select skills and modes; they are not learner settings.
  const intervals = Object.freeze([1,3,7,14,30]);
  const validReviewGaps = a=>Array.isArray(a)&&a.length===5&&Array.from(a).every((n,i)=>
    Number.isInteger(n)&&n>(i?a[i-1]:0)&&n<=365);
  const canSetReviewGaps = e=>e.kind==='grammar'&&e.result==='correct'&&!e.hint&&!e.revealed;
  function withGrammarReviewPlan(event){
    if(!canSetReviewGaps(event)||Object.hasOwn(event,'reviewGaps'))return event;
    let gaps;
    try{gaps=JSON.parse(localStorage.getItem('biyori.union.1'))?.s?.gap}catch{}
    // Capture at the time of the answer, not when recalculating a date
    // or reading an older backup. A settings edit alone cannot move it.
    return {...event,reviewGaps:validReviewGaps(gaps)?gaps:intervals.slice()};
  }
  const segmentLimit = 96;
  const productiveModes = new Set(['造句','拼写','默写','听写','排序','搭配','应用','中译日','纠错','变形']);
  const grammarProficiencyModes = new Set(['造句','排序','拼写']);
  const stages = ['未学习','初步理解','基本掌握','熟练掌握','稳定掌握','需要强化'];
  const own = (a,k)=>a!=null&&Object.hasOwn(a,k);
  const object = a=>!!a&&typeof a==='object'&&!Array.isArray(a);
  const index = (n,a)=>Number.isInteger(n)&&n>=0&&n<a.length;
  const exact = (o,keys)=>object(o)&&Object.keys(o).length===keys.length&&keys.every(k=>own(o,k));
  const keyFor = (kind,level,id)=>kind+'/'+level+'/'+id;
  const validDate = d=>/^\d{4}-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
  const ymd = (d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  const plus = (d,n)=>new Date(Date.parse(d)+n*86400000).toISOString().slice(0,10);
  const compare = (a,b)=>a.at-b.at||a.seq-b.seq;
  const levelFor = id=>catalog?.tags?.[id]==='3'?'N3':catalog?.tags?.[id]==='2'?'N2':'补充';
  const contextOK = (id,e)=>typeof e==='string'&&e.startsWith(id+'.')&&/^[A-Za-z0-9_-]+\.[a-z0-9]{1,8}$/.test(e);
  const error = message=>{throw new Error(message)};
  const check = v=>{if(!v)error('文件格式或题号不匹配。没有写入记录。')};
  // A scoped export carries the advanced-word projection of a writer's
  // original batch. Keeping its identity lets full and partial copies merge
  // once, including when the source batch contained other practice types.
  const wordSuffix='.words';
  const scoped=k=>k.endsWith(wordSuffix);
  const origin=k=>scoped(k)?k.slice(0,-wordSuffix.length):k;
  const runName = k=>/^\d{4}-\d\d-\d\d\.[0-9a-f]{24}(?:\.words)?$/.test(k)&&validDate(k.slice(0,10));
  const wordRow=r=>r[1]===2||r[1]===3; // existing advanced and transfer enum codes
  const project=rows=>rows.filter(wordRow);
  function longer(a,b){
    const n=Math.min(a.length,b.length);
    if(JSON.stringify(a.slice(0,n))!==JSON.stringify(b.slice(0,n)))error('有同一批次但内容不同的作答，已停止合并。原记录未改动。');
    return a.length>=b.length?a:b;
  }
  function pairs(journals){
    const m=new Map();
    for(const [k,rows] of Object.entries(journals)){
      const base=origin(k),x=m.get(base)||{full:[],words:[]};
      x[scoped(k)?'words':'full']=rows;m.set(base,x);
    }
    return m;
  }
  const combinedCount=(full,words)=>full.length+Math.max(0,words.length-project(full).length);
  const validGrammar = id=>typeof id==='string'&&own(catalog?.grammar,id);
  const validWord = id=>Number.isInteger(id)&&id>=0&&id<catalog?.words.length&&!!catalog.words[id];
  let cached=null, writer=null, lexicon=null, lastWarning='', revision=0;
  function warn(message){
    lastWarning=message;
    if(!document.body)return;
    let host=document.getElementById('evidenceWarning');
    if(!host){
      host=document.createElement('p');host.id='evidenceWarning';host.setAttribute('role','alert');
      host.style.cssText='max-width:65rem;margin:1rem auto;padding:.8rem 1rem;background:#fff1e4;color:#733819;font:500 1rem/1.6 system-ui,sans-serif;overflow-wrap:anywhere';
      (document.querySelector('main')||document.body).prepend(host);
    }
    host.textContent=message;
  }

  // Only fixed enum codes and IDs from the checked-in catalog can enter the journal.
  // v1 rows: [time, source, topic, context suffix, mode, result, flags, error].
  // The optional field is either a clean grammar pass's five review checkpoints
  // or a fixed, source/phase-bound word-presentation descriptor.
  function unpack(row,day,seq){
    check(Array.isArray(row)&&(row.length===8||row.length===9));
    const [at,s,id,suffix,m,r,flags,err,extension]=row;
    check(index(s,sources)&&index(m,modes)&&index(r,results)&&index(err,errors)&&Number.isInteger(flags)&&flags>=0&&flags<64);
    check(Number.isSafeInteger(at)&&at>=Date.UTC(2015,0,1)&&at<=Date.now()+86400000);
    const shift=at-Date.parse(day);
    check(shift>=-14*3600000&&shift<=36*3600000);
    const grammar=s<2||sources[s]==='legacy',verb=sources[s]==='verbs',baseWord=sources[s]==='n5',special=s>=7;
    check(typeof suffix==='string'&&/^[a-z0-9]{1,8}$/.test(suffix));
    const card=special?specialCard(sources[s],id,suffix):null;
    check(special?card&&modes[m]===card.mode&&['read','correct','incorrect','skip','reveal'].includes(results[r]):
      grammar?validGrammar(id):verb?index(id,catalog.verbs):baseWord?index(id,catalog.n5):validWord(id));
    if(flags&32){
      const a=baseWord&&n5Task(id,suffix);
      check(a&&a.lane!=='legacy'&&a.mode===modes[m]&&results[r]==='correct'&&!!(flags&16)&&!(flags&1));
    }
    const kind=special?'special':grammar?'grammar':verb?'verb':'word',level=special?'专题':grammar?catalog.grammar[id][0]:
      verb?catalog.verbs[id][0]:baseWord?'N5':levelFor(id);
    const event={at,day,seq,kind,level,id,source:sources[s],exerciseId:id+'.'+suffix,mode:modes[m],result:results[r],errorType:errors[err],
      independent:!!(flags&1),fresh:!!(flags&2),hint:!!(flags&4),revealed:!!(flags&8),repeat:!!(flags&16)};
    if(baseWord){
      const task=n5Task(id,suffix);
      // All old phase keys still decode. New keys are lane- and mode-bound.
      if(task){check(task.mode===event.mode);event.n5Task=task.task;event.n5Lane=task.lane;if(flags&32)event.exactCorrection=true}
      else check(!/^(?:q|[dfg]spell)/.test(suffix));
    }
    if(row.length===9){
      if(wordPresentationOK(event.source,event.mode,suffix,extension,id))event.presentation=extension;
      else{check(canSetReviewGaps(event)&&validReviewGaps(extension));event.reviewGaps=extension.slice()}
    }
    return event;
  }
  function pack(detail){
    check(object(detail));
    detail=withGrammarReviewPlan(detail);
    const {source,kind,id,level,exerciseId,mode,result,ok}=detail;
    const s=sources.indexOf(source),m=modes.indexOf(mode),r=results.indexOf(result);
    check(s>=0&&m>=0&&r>=0&&contextOK(id,exerciseId));
    if(result==='correct')check(ok===true);
    if(result==='incorrect')check(ok===false);
    const at=Number.isSafeInteger(detail.at)?detail.at:Date.now(),day=ymd(new Date(at));
    const flags=['independent','fresh','hint','revealed','repeat','exactCorrection'].reduce((v,k,i)=>v|(detail[k]===true?1<<i:0),0);
    const err=Math.max(0,errors.indexOf(detail.errorType));
    const row=[at,s,id,exerciseId.split('.')[1],m,r,flags,err];
    if(detail.presentation!==undefined){
      check(!Object.hasOwn(detail,'reviewGaps')&&wordPresentationOK(source,mode,row[3],detail.presentation,id));
      row.push(detail.presentation);
    }else if(Object.hasOwn(detail,'reviewGaps'))row.push(detail.reviewGaps);
    const event=unpack(row,day,0);
    check(event.kind===kind&&event.level===level);
    return {row,day,event};
  }
  function validateSegment(k,rows){
    check(runName(k)&&Array.isArray(rows)&&rows.length>0&&rows.length<=segmentLimit);
    const day=k.slice(0,10);
    const events=rows.map((r,i)=>unpack(r,day,i));
    if(scoped(k))check(rows.every(wordRow));
    return events;
  }
  function randomName(day){
    const b=new Uint8Array(12);window.crypto.getRandomValues(b);
    return day+'.'+Array.from(b,n=>n.toString(16).padStart(2,'0')).join('');
  }
  function segmentKeys(){
    const keys=[];
    for(let i=0,n=localStorage.length;i<n;i++){
      const k=localStorage.key(i);
      if(k?.startsWith(prefix)&&runName(k.slice(prefix.length)))keys.push(k.slice(prefix.length));
    }
    return keys.sort();
  }
  function load(){
    if(cached)return cached;
    const all=[],groups=new Map(),statuses=new Map(),day=ymd();
    let damaged=0;
    const parts=Object.create(null),decoded=new Map();
    for(const k of segmentKeys()){
      try{
        const rows=JSON.parse(localStorage.getItem(prefix+k));
        decoded.set(k,validateSegment(k,rows));parts[k]=rows;
      }catch{damaged++}
    }
    for(const [k,{full,words}] of pairs(parts)){
      all.push(...(decoded.get(k)||[]));
      if(!words.length)continue;
      try{
        const included=project(full);longer(included,words);
        const extras=(decoded.get(k+wordSuffix)||[]).slice(included.length);
        extras.forEach((x,i)=>{x.seq=full.length+i;all.push(x)});
      }catch{damaged++}
    }
    all.sort(compare);
    for(const e of all){
      const key=keyFor(e.kind,e.level,e.id);
      if(!groups.has(key))groups.set(key,[]);
      groups.get(key).push(e);
    }
    cached={all,groups,statuses,day};
    if(damaged)warn('部分学习统计无法校验，已跳过并保留原记录。当前汇总可能不完整。');
    return cached;
  }
  function changed(){
    revision++;lexicon=null;
    window.dispatchEvent(new CustomEvent('biyori:evidence-changed'));
  }
  function append(detail){
    let data;
    try{data=pack(detail)}catch{return false}
    try{
      const {day,row,event}=data;
      // A page never appends to another page's segment. If this page was
      // suspended during an import, fork a new segment rather than rewind it.
      if(!writer||writer.day!==day||writer.rows.length>=segmentLimit||localStorage.getItem(writer.key)!==writer.raw){
        const key=prefix+randomName(day);
        if(localStorage.getItem(key)!==null||localStorage.getItem(key+wordSuffix)!==null)error('collision');
        writer={day,key,rows:[],raw:null};
      }
      const next=[...writer.rows,row],raw=JSON.stringify(next);
      if(localStorage.getItem(writer.key)!==writer.raw)error('stale');
      localStorage.setItem(writer.key,raw);
      if(localStorage.getItem(writer.key)!==raw)error('stale');
      writer.rows=next;writer.raw=raw;
      if(cached){
        const key=keyFor(event.kind,event.level,event.id);
        event.seq=next.length-1;
        if(!cached.groups.has(key))cached.groups.set(key,[]);
        const group=cached.groups.get(key);
        if(cached.all.at(-1)?.at>event.at)cached=null;
        else{cached.all.push(event);group.push(event);cached.statuses.delete(key)}
      }
      changed();return true;
    }catch{
      cached=null;writer=null;
      warn('本次作答未写入学习统计。请检查本机存储空间；各练习的原有进度另行保存。');return false;
    }
  }

  // A cooperating caller stages progress and journal in ONE study-write
  // transaction. Update the page writer/cache only after verified commit.
  function stage(tx,detail){
    if(detail.kind==='special'){
      // Stable order for same-ticket operations even if another tab writes
      // in this same millisecond. Within one writer, seq is also stable.
      const prior=load().all.findLast(e=>e.kind==='special'&&e.source===detail.source&&e.exerciseId===detail.exerciseId);
      if(prior)detail={...detail,at:Math.max(Number.isSafeInteger(detail.at)?detail.at:Date.now(),prior.at+1)};
    }
    const {day,row}=pack(detail);
    let current=writer;
    if(!current||current.day!==day||current.rows.length>=segmentLimit||tx.read(current.key)!==current.raw){
      const key=prefix+randomName(day);
      if(tx.read(key)!==null||tx.read(key+wordSuffix)!==null)error('学习统计批次冲突，请重试。');
      current={day,key,rows:[],raw:null};
    }
    const rows=[...current.rows,row],raw=JSON.stringify(rows);
    tx.set(current.key,rows);
    return ()=>{
      writer={day,key:current.key,rows,raw};cached=null;changed();
    };
  }

  // A mistake belongs to a particular exercise and task, not to its whole
  // grammar point. Even a correct answer with the same mode in another
  // context is evidence of work, never a correction of this question.
  const ticket=e=>[e.kind,e.level,e.id,e.source,e.mode,e.exerciseId].join('/');
  // The shared word card displays the sentence before its collocation
  // drill. These are measured, familiar answers, NOT independent exams.
  // Project both old and new shared-plan rows; don't duplicate the log in
  // the journal or let this optional lane alter a studio proof/checkpoint.
  function collocationQuestion(e){
    if(!e||e.mode!=='搭配'||!validGrammar(e.id)||e.exerciseId||e.kind||e.i!==0||
      typeof e.wordId!=='string'||!/^[ab](?:0|[1-9]\d{0,2})$/.test(e.wordId)||
      !(e.wordId[0]==='a'?catalog.n5:catalog.n4)[+e.wordId.slice(1)]||
      typeof e.raw!=='string'||e.raw.length>240||e.raw.split('【　】').length!==2||
      typeof e.ans!=='string'||!['を','が','の','に','な','と','は','で'].includes(e.ans))return null;
    // A checked-in sentence can change. Old history survives, but only the
    // same word AND same prompt/answer can close its original ticket.
    let h=2166136261;
    for(const x of e.wordId+'\u0000'+e.raw+'\u0000'+e.ans)h=Math.imul(h^x.codePointAt(0),16777619);
    return {kind:'grammar',level:catalog.grammar[e.id][0],id:e.id,wordId:e.wordId,
      exerciseId:e.id+'.c'+(h>>>0).toString(36),mode:'搭配',source:'lower-collocation'};
  }
  function collocationAnswer(e,today){
    const task=collocationQuestion(e);
    if(!task||typeof e.ok!=='boolean'||(e.ok?!!e.err:e.err!==e.id)||
      typeof e.d!=='string'||!validDate(e.d)||e.d>today||!Number.isSafeInteger(e.time)||
      e.time<Date.UTC(2015,0,1)||e.time>Date.now()+60000||
      e.time-Date.parse(e.d)<-14*3600000||e.time-Date.parse(e.d)>36*3600000)return null;
    return {...task,day:e.d,at:e.time,result:e.ok?'correct':'incorrect',
      independent:false,fresh:false,hint:false,revealed:false,repeat:true};
  }
  function collocations(plan,today=ymd()){
    return Array.isArray(plan?.log)?plan.log.map(e=>collocationAnswer(e,today)).filter(Boolean):[];
  }
  // Only called on a validated, detached, time-sorted backup merge. A
  // later answer must agree on the *complete* original to reconcile it.
  // Do not move the calendar or copy in a foreign grammar mastery score.
  function reconcileCollocations(plan,today=ymd()){
    const pass=new Map(),corrected=new Set();
    for(let i=plan.log.length-1;i>=0;i--){
      const row=plan.log[i],e=collocationAnswer(row,today);
      if(!e)continue;
      const key=JSON.stringify([e.id,e.wordId,row.raw,row.ans]);
      if(row.ok){
        if(!pass.has(key))pass.set(key,e);
      }else if(!row.fixed){
        const after=pass.get(key);
        if(after&&after.at>e.at&&after.day>=e.day){
          plan.log[i]={...row,fixed:after.day};corrected.add(e.id);
        }
      }
    }
    if(corrected.size)for(const row of plan.log)
      if(row.ok===false&&!row.fixed){corrected.delete(row.id);corrected.delete(row.err)}
    for(const id of corrected)if(plan.g[id]?.fail)plan.g[id]={...plan.g[id],fail:0};
  }
  const miss=e=>e.result==='incorrect'||e.result==='skip'&&e.kind!=='special';
  function summarize(events,today=ymd()){
    if(!events?.length)return null;
    const last=events.at(-1),grammar=last.kind==='grammar',seen=new Set(),pending=new Map(),independentDays=new Set(),independentModes=new Set(),recentIds=[];
    let stage=0,dueAt='',skill=0,lastErrorType='',lastIndependent='',lastFailure='',lastAttempt=null,anchor='',lastWeak='',focusMode='',focusExerciseId='';
    let firstCorrect=0,assisted=0,corrections=0,repeats=0,novelCorrect=0,errors=0,attempts=0;
    // Review values are checkpoints from the start of this cycle, not
    // successive gaps. Mistakes and assisted answers still get tomorrow.
    function restart(day,days=1){anchor=day;stage=1;dueAt=plus(day,days)}
    function focus(e){
      if(!grammar)return;
      // A later correct bonus cannot overwrite a writing skill just
      // practised with assistance. Keep the next-day mode and prompt.
      focusMode=e.mode;focusExerciseId=e.exerciseId;
    }
    function advance(day,gaps){
      if(!stage||!anchor){restart(day,gaps[0]);return}
      if(day<dueAt)return;
      const i=intervals.indexOf(stage),next=intervals[i+1];
      if(!next){stage=30;anchor=day;dueAt=plus(day,gaps.at(-1));return}
      // A late learner is not handed multiple overdue tests on one day.
      const ordinary=plus(anchor,gaps[i+1]);
      if(ordinary<=day)anchor=plus(day,-gaps[i]);
      stage=next;dueAt=plus(anchor,gaps[i+1]);
    }
    for(const e of events){
      const {day,result,exerciseId,mode,source}=e,k=ticket(e);
      const first=!seen.has(exerciseId);
      seen.add(exerciseId);
      const at=recentIds.indexOf(exerciseId);if(at>=0)recentIds.splice(at,1);
      recentIds.push(exerciseId);if(recentIds.length>24)recentIds.shift();
      skill=Math.max(skill,1);
      if(result==='read')continue;
      if(miss(e)){
        attempts++;if(result==='incorrect')errors++;
        pending.set(k,e);lastFailure=day;lastWeak=day;lastErrorType=e.errorType||'';lastAttempt=e;
        independentDays.clear();independentModes.clear();lastIndependent='';skill=1;
        if(grammar){focus(e);restart(day)}else{stage=0;dueAt=day}
        continue;
      }
      if(result==='reveal'&&grammar){focus(e);lastWeak=day;restart(day);continue}
      if(result!=='correct')continue; // An explicitly pending alternative is neutral.
      attempts++;
      const helped=e.hint||e.revealed;
      if(pending.has(k)||e.exactCorrection){
        if(e.exactCorrection||pending.get(k)?.result==='incorrect')corrections++;
        pending.delete(k);
        // An optional rewrite does not consume the next day's fresh review.
        if(!grammar&&!pending.size){stage=1;dueAt=plus(day,1)}
        continue;
      }
      lastAttempt=e;
      if(helped){
        assisted++;
        if(grammar){lastWeak=day;focus(e);restart(day)}
        else if(!pending.size&&dueAt&&dueAt<=day){stage=1;dueAt=plus(day,1)}
        continue;
      }
      if(!first||e.repeat)repeats++;else firstCorrect++;
      if(!grammar&&pending.size)continue;
      const productive=productiveModes.has(mode);
      const independent=e.independent&&!e.repeat&&day!==lastFailure;
      if(independent&&(grammar?grammarProficiencyModes.has(mode):productive))independentModes.add(mode);
      const proficient=independentModes.size>=2&&(!grammar||independentModes.has('造句'));
      skill=Math.max(skill,proficient?3:2);
      if(independent&&e.fresh&&first&&productive&&(grammar||source==='transfer')){
        independentDays.add(day);novelCorrect++;
        if(independentDays.size>=3&&(!grammar||proficient))skill=4;
      }
      if(grammar){
        if(lastWeak!==day&&lastIndependent!==day&&(!dueAt||dueAt<=day)){
          const gaps=validReviewGaps(e.reviewGaps)?e.reviewGaps:intervals;
          advance(day,gaps);lastIndependent=day;
        }
        continue;
      }
      const eligible=source==='transfer'||mode==='语境';
      if(!eligible||lastIndependent===day||dueAt&&dueAt>day)continue;
      if(!stage||independent||source==='transfer'){
        stage=intervals[Math.min(intervals.length-1,intervals.indexOf(stage)+1)];
        dueAt=plus(day,stage);lastIndependent=day;
      }
    }
    const unresolved=Array.from(pending.values()).map(e=>({id:e.id,kind:e.kind,level:e.level,mode:e.mode,
      exerciseId:e.exerciseId,day:e.day,source:e.source,at:e.at,result:e.result,
      ...(e.presentation!==undefined?{presentation:e.presentation}:{})}));
    const current=unresolved.at(-1)||lastAttempt||last;
    return {id:last.id,kind:last.kind,level:last.level,day:last.day,lastAt:last.at,
      stage,dueAt,due:!!dueAt&&dueAt<=today,needsCorrection:!!pending.size,mastery:stages[pending.size?5:skill],
      lastExerciseId:current.exerciseId,lastMode:current.mode,lastReviewMode:lastAttempt?.mode,focusMode,focusExerciseId,lastErrorType,recentIds,
      lastFailure,unresolved,independentDays:independentDays.size,novelToday:independentDays.has(today),firstCorrect,assisted,corrections,repeats,novelCorrect,errors,attempts};
  }
  function get(kind,level,id){
    try{
      const store=load(),today=ymd(),key=keyFor(kind,level,id);
      if(store.day!==today){store.day=today;store.statuses.clear()}
      if(!store.groups.has(key))return null;
      if(!store.statuses.has(key))store.statuses.set(key,summarize(store.groups.get(key),today));
      const row=store.statuses.get(key);
      return {...row,recentIds:row.recentIds.slice(),unresolved:row.unresolved.map(x=>({...x}))};
    }catch{warn('暂时无法读取本机学习统计。请检查浏览器的本地存储设置。');return null}
  }
  function list(kind,level){
    try{
      const items=[];
      for(const events of load().groups.values()){
        const e=events[0];
        if((!kind||e.kind===kind)&&(!level||e.level===level))items.push(get(e.kind,e.level,e.id));
      }
      return items.filter(Boolean).sort((a,b)=>Number(b.due)-Number(a.due)||(a.dueAt||'9999').localeCompare(b.dueAt||'9999')||b.lastAt-a.lastAt);
    }catch{warn('无法读取本机学习统计。已暂停汇总。');return []}
  }
  function history(fresh=false){
    if(fresh===true)cached=null;
    return load().all.map(e=>e.reviewGaps?{...e,reviewGaps:e.reviewGaps.slice()}:{...e});
  }

  // Select among already-natural sentences; never synthesize a sentence by
  // replacing a token. Existing settings supply relative preferences only.
  function makeLexicon(){
    const read=k=>{try{return JSON.parse(localStorage.getItem(k))||{}}catch{return {}}};
    const union=read('biyori.union.1'),n5=read('biyori.n5.v1'),daily=read('biyori.n5.daily.v1'),adv=read('biyori.advanced.v1');
    const today=ymd(),s=union.s||{};
    const weights=Number.isInteger(s.known)&&Number.isInteger(s.review)&&s.known>=0&&s.review>=0&&s.known+s.review<=100?
      [s.known,s.review,100-s.known-s.review]:[60,25,15];
    const index=new Map();
    function add(word,card,seen,known){
      if(!word||word.length<2||!/[\p{Script=Han}ァ-ヾ]/u.test(word))return;
      const key=word[0],bucket=index.get(key)||new Map();
      const type=card?.fail||card?.miss||card?.due<=today||card?.born===today?1:known?0:seen||card?1:2;
      bucket.set(word,Math.min(bucket.get(word)??2,type));index.set(key,bucket);
    }
    catalog.n5.forEach((w,i)=>add(w,daily.cards?.[i],!!n5[i],daily.cards?.[i]?.n>=2));
    catalog.n4.forEach((w,i)=>{const c=union.v?.['b'+i];add(w,c,!!c?.born,c?.n>=2)});
    catalog.words.forEach((w,i)=>add(w,adv.cards?.[i],!!adv.seen?.[i],adv.cards?.[i]?.streak>=1));
    return {index,weights,today};
  }
  function affinity(text){
    if(!catalog||typeof text!=='string'||!text)return 0;
    try{
      if(!lexicon||lexicon.today!==ymd())lexicon=makeLexicon();
      const {index,weights}=lexicon;
      let total=0,count=0;
      for(let i=0;i<text.length;i++){
        let best='',type;
        for(const [word,t] of index.get(text[i])||[]){
          if(word.length>best.length&&text.startsWith(word,i)){best=word;type=t}
        }
        if(best){total+=weights[type];count++;i+=best.length-1}
      }
      return count?total/(100*count):0;
    }catch{return 0}
  }

  // Only these exact, schema-verified keys leave the browser on manual export.
  // The separate legacy course backup owns full lesson progress and drafts.
  function validateContexts(id,arr){
    check(validGrammar(id)&&Array.isArray(arr)&&arr.length<=24&&new Set(arr).size===arr.length&&arr.every(x=>contextOK(id,x)));
    return arr;
  }
  function inspect(payload){
    check(exact(payload,['app','version','createdAt','journals','contexts'])&&payload.app===app&&payload.version===version);
    check(Number.isSafeInteger(payload.createdAt)&&payload.createdAt>0&&payload.createdAt<=Date.now()+86400000);
    check(object(payload.journals)&&object(payload.contexts)&&Object.keys(payload.journals).length<=32000&&Object.keys(payload.contexts).length<=388);
    let stored=0,count=0;
    for(const [k,rows] of Object.entries(payload.journals))stored+=validateSegment(k,rows).length;
    for(const [id,a] of Object.entries(payload.contexts))validateContexts(id,a);
    check(stored<=160000);
    for(const {full,words} of pairs(payload.journals).values()){
      longer(project(full),words);count+=combinedCount(full,words);
    }
    return {count,contexts:Object.keys(payload.contexts).length};
  }
  function inspectWords(data){
    const info=inspect(data);
    check(info.contexts===0&&Object.keys(data.journals).every(scoped));
    return info;
  }
  function compact(data){
    for(const [k,{full,words}] of pairs(data.journals))
      if(words.length&&project(full).length>=words.length)delete data.journals[k+wordSuffix];
    return data;
  }
  function snapshot(onlyWords=false){
    const data={app,version,createdAt:Date.now(),journals:{},contexts:{}};
    for(const k of segmentKeys()){
      const raw=localStorage.getItem(prefix+k);
      if(raw!==null)data.journals[k]=JSON.parse(raw);
    }
    if(onlyWords!==true)for(const id of Object.keys(catalog.grammar)){
      const raw=localStorage.getItem(contextPrefix+id);
      if(raw!==null)data.contexts[id]=JSON.parse(raw);
    }
    inspect(data);
    return compact(data);
  }
  function projectWords(data=snapshot(true)){
    inspect(data);
    const out={app,version,createdAt:data.createdAt,journals:{},contexts:{}};
    for(const [k,{full,words}] of pairs(data.journals)){
      const rows=longer(project(full),words);
      if(rows.length)out.journals[k+wordSuffix]=rows;
    }
    inspectWords(out);
    return out;
  }
  function joinWords(full,wordScope){
    if(!wordScope)return full;
    inspectWords(wordScope);
    if(!full)return wordScope;
    inspect(full);
    const journals={...full.journals};
    for(const [k,rows] of Object.entries(wordScope.journals))journals[k]=longer(journals[k]||[],rows);
    const data={...full,journals};inspect(data);
    return compact(data);
  }
  function preview(data){
    const info=inspect(data),writes=[],observed=new Map();
    let added=0,changedContexts=0;
    const read=key=>{if(!observed.has(key))observed.set(key,localStorage.getItem(key));return observed.get(key)};
    const queue=(key,old,next)=>{const raw=JSON.stringify(next);if(raw!==old)writes.push({key,old,raw})};
    for(const [k,next] of pairs(data.journals)){
      const fullKey=prefix+k,wordKey=fullKey+wordSuffix;
      const oldFull=read(fullKey),oldWords=read(wordKey);
      const full=oldFull===null?[]:JSON.parse(oldFull),words=oldWords===null?[]:JSON.parse(oldWords);
      if(oldFull!==null)validateSegment(k,full);
      if(oldWords!==null)validateSegment(k+wordSuffix,words);
      longer(project(full),words);
      const nextFull=longer(full,next.full),nextWords=longer(words,next.words);
      const covered=project(nextFull);longer(covered,nextWords);
      if(nextFull.length>full.length)queue(fullKey,oldFull,nextFull);
      if(nextWords.length>words.length&&nextWords.length>covered.length)queue(wordKey,oldWords,nextWords);
      added+=combinedCount(nextFull,nextWords)-combinedCount(full,words);
    }
    for(const [id,a] of Object.entries(data.contexts)){
      const key=contextPrefix+id,old=read(key);
      const local=old===null?[]:validateContexts(id,JSON.parse(old));
      const combined=[...a.filter(x=>!local.includes(x)),...local].slice(-24);
      if(JSON.stringify(combined)!==JSON.stringify(local)){changedContexts++;queue(key,old,combined)}
    }
    const apply=()=>{
      if([...observed].some(([key,old])=>localStorage.getItem(key)!==old))error('其他页面刚更新了记录，请重新选择文件。没有覆盖本机记录。');
      const applied=[];
      try{
        for(const row of writes){
          if(localStorage.getItem(row.key)!==row.old)error('stale');
          localStorage.setItem(row.key,row.raw);applied.push(row);
          if(localStorage.getItem(row.key)!==row.raw)error('stale');
        }
      }catch{
        let restored=true;
        for(const {key,old,raw} of applied.reverse()){
          try{
            if(localStorage.getItem(key)!==raw){restored=false;continue}
            if(old===null)localStorage.removeItem(key);else localStorage.setItem(key,old);
            if(localStorage.getItem(key)!==old)restored=false;
          }catch{restored=false}
        }
        cached=writer=null;changed();
        error(restored?'合并未完成，已保留原记录。请检查存储空间并关闭其他学习页。':'合并中断，部分记录可能已改变。请保留备份，刷新后核对。');
      }
      cached=writer=null;changed();
      return {added,changedContexts};
    };
    return {...info,added,changedContexts,apply,writes:writes.map(x=>({...x})),reads:[...observed]};
  }
  window.addEventListener('storage',e=>{
    if(e.key===null||e.key?.startsWith(prefix)){cached=null;changed()}
    if(['biyori.union.1','biyori.n5.v1','biyori.n5.daily.v1','biyori.advanced.v1'].includes(e.key))lexicon=null;
  });
  window.addEventListener('pageshow',()=>{cached=lexicon=null});
  window.addEventListener('biyori:study',e=>append(e.detail));
  window.BiyoriEvidence=Object.freeze({append,stage,n5Task,n5PresentationOK,n5PendingOK,specialCard,collocationQuestion,collocations,reconcileCollocations,get,list,history,snapshot,projectWords,joinWords,preview,inspect,inspectWords,affinity,ticket,summarize,
    invalidate(){cached=lexicon=writer=null;changed()},
    levelFor,ymd,plus,validReviewGaps,withGrammarReviewPlan,get warning(){return lastWarning},get revision(){return revision}});
})();
