// Read-only home and report adapter. Never map saved text into HTML or a URL.
(() => {
  'use strict';
  const catalog=window.BiyoriLearningCatalog, ev=window.BiyoriEvidence;
  const advancedSchedule=window.BiyoriAdvancedSchedule,notebooks=window.BiyoriNotebookView;
  if(!catalog||!ev)return;
  const advancedKey='biyori.advanced.v1',studioKey='biyori.grammar.studio.v1.';
  const upperPrefix='biyori.grammar.upper.v1.',deferPrefix='biyori.grammar.defer.v1.';
  const markedKey='doushi-biyori:grammar-n32:standalone:1';
  const read=(key)=>JSON.parse(localStorage.getItem(key)||'null');
  const upperLabels={"N3-01-01":"～間","N3-01-02":"～間に","N3-01-03":"～うちに","N3-01-04":"～最中に","N3-01-05":"～途中で","N3-01-06":"～たびに","N3-01-07":"～ついでに","N3-01-08":"～て以来","N3-01-09":"～てからでないと","N3-01-10":"～ところだった","N3-01-11":"～ばかりの","N3-01-12":"～ぶりに","N3-01-13":"～ごとに","N3-01-14":"～おきに","N3-01-15":"～から～にかけて","N3-01-16":"～とともに","N3-01-17":"～一方だ","N3-02-01":"～おかげで","N3-02-02":"～せいで","N3-02-03":"～ために","N3-02-04":"～によって","N3-02-05":"～ことから","N3-02-06":"～結果","N3-02-07":"～あまり","N3-02-08":"～からこそ","N3-02-09":"～というわけで","N3-02-10":"～わけだ","N3-02-11":"～ものだから","N3-02-12":"～による","N3-03-01":"～と","N3-03-02":"～ば～ほど","N3-03-03":"～さえ～ば","N3-03-04":"～としたら","N3-03-05":"～とすれば","N3-03-06":"～場合は","N3-03-07":"～ないことには","N3-03-08":"～ない限り","N3-03-09":"～限り","N3-03-10":"～ばよかった","N3-03-11":"～ばいいのに","N3-03-12":"～たとしても","N3-03-13":"たとえ～ても","N3-03-14":"いくら～ても","N3-04-01":"～くせに","N3-04-02":"～わりに","N3-04-03":"～にしては","N3-04-04":"～反面","N3-04-05":"～一方で","N3-04-06":"～ながらも","N3-04-07":"～てもかまわない","N3-04-08":"～にもかかわらず","N3-04-09":"～とはいえ","N3-04-10":"～代わりに","N3-04-11":"～に対して","N3-05-01":"～に違いない","N3-05-02":"～に決まっている","N3-05-03":"～わけがない","N3-05-04":"～わけではない","N3-05-05":"～とは限らない","N3-05-06":"～ということだ","N3-05-07":"～とのことだ","N3-05-08":"～とみえる","N3-05-09":"～ような気がする","N3-05-10":"～気がする","N3-05-11":"～っけ","N3-05-12":"～って","N3-05-13":"～そうにない","N3-05-14":"～恐れがある","N3-06-01":"～べきだ","N3-06-02":"～べきではない","N3-06-03":"～ことだ","N3-06-04":"～ことになっている","N3-06-05":"～ようにする","N3-06-06":"～ようにしている","N3-06-07":"～ようとする","N3-06-08":"～ようとしない","N3-06-09":"～ことはない","N3-06-10":"～しかない","N3-06-11":"～ほかない","N3-06-12":"～わけにはいかない","N3-06-13":"～ないわけにはいかない","N3-07-01":"～ための","N3-07-02":"～として","N3-07-03":"～について","N3-07-04":"～に関して","N3-07-05":"～に関する","N3-07-06":"～に対する","N3-07-07":"～にとって","N3-07-08":"～によると","N3-07-09":"～に応じて","N3-07-10":"～に合わせて","N3-07-11":"～に比べて","N3-07-12":"～において","N3-07-13":"～を通して／通じて","N3-07-14":"～を中心に","N3-07-15":"～に沿って","N3-07-16":"～に基づいて","N3-07-17":"～向け","N3-07-18":"～向き","N3-08-01":"～ほど","N3-08-02":"～ほど～ない","N3-08-03":"～くらい／ぐらい","N3-08-04":"～だけでなく","N3-08-05":"～ばかりでなく","N3-08-06":"～さえ","N3-08-07":"～こそ","N3-08-08":"～まで","N3-08-09":"～なんか／なんて","N3-08-10":"～にすぎない","N3-08-11":"～にほかならない","N3-08-12":"～だらけ","N3-08-13":"～きり","N3-08-14":"～くらいなら","N3-09-01":"～始める","N3-09-02":"～終わる","N3-09-03":"～続ける","N3-09-04":"～出す","N3-09-05":"～上げる","N3-09-06":"～切る","N3-09-07":"～切れない","N3-09-08":"～かける／かけの","N3-09-09":"～直す","N3-09-10":"～合う","N3-09-11":"～込む","N3-09-12":"～がち","N3-09-13":"～気味","N3-09-14":"～っぽい","N3-09-15":"～がたい","N3-09-16":"～づらい","N3-09-17":"～がる","N3-09-18":"～たがる","N3-09-19":"～っぱなし","N3-09-20":"～まま","N3-09-21":"～ふりをする","N3-10-01":"～てたまらない","N3-10-02":"～てしょうがない","N3-10-03":"～て仕方がない","N3-10-04":"～てならない","N3-10-05":"～てばかりいる","N3-10-06":"～てほしくない","N3-10-07":"～させてもらう","N3-10-08":"～させていただく","N3-10-09":"～てもらえないか","N3-10-10":"～というより","N3-10-11":"～といえば","N3-10-12":"～ってば","N3-10-13":"～じゃないか","N3-10-14":"～ことか","N2-01-01":"～に先立って","N2-01-02":"～にあたって","N2-01-03":"～際に","N2-01-04":"～に際して","N2-01-05":"～に伴って","N2-01-06":"～につれて","N2-01-07":"～に従って","N2-01-08":"～次第","N2-01-09":"～次第で","N2-01-10":"～次第だ","N2-01-11":"～や否や","N2-01-12":"～かと思うと","N2-01-13":"～か～ないかのうちに","N2-01-14":"～そばから","N2-01-15":"～たとたんに","N2-01-16":"～つつある","N2-01-17":"～ばかりだ","N2-02-01":"～あげく","N2-02-02":"～末に","N2-02-03":"～ばかりに","N2-02-04":"～だけに","N2-02-05":"～だけあって","N2-02-06":"～だけのことはある","N2-02-07":"～からには","N2-02-08":"～以上は","N2-02-09":"～上は","N2-02-10":"～をきっかけに","N2-02-11":"～を契機に","N2-02-12":"～につき","N2-02-13":"～ことだから","N2-02-14":"～というものだから","N2-02-15":"～ゆえに","N2-03-01":"～ものなら","N2-03-02":"～ようものなら","N2-03-03":"～ないことには","N2-03-04":"～とあれば","N2-03-05":"～に限り","N2-03-06":"～に限って","N2-03-07":"～に限らず","N2-03-08":"～を問わず","N2-03-09":"～にかかわらず","N2-03-10":"～いかんで","N2-03-11":"～抜きでは","N2-03-12":"～なくしては","N2-03-13":"～としたところで","N2-03-14":"～ても始まらない","N2-04-01":"～ものの","N2-04-02":"～つつも","N2-04-03":"～とはいうものの","N2-04-04":"～にもかかわらず","N2-04-05":"～にしても","N2-04-06":"～にしろ","N2-04-07":"～にせよ","N2-04-08":"～としても","N2-04-09":"～どころか","N2-04-10":"～どころではない","N2-04-11":"～というものではない","N2-04-12":"～からといって","N2-04-13":"～といっても","N2-04-14":"～に反して","N2-04-15":"～をよそに","N2-05-01":"～得る","N2-05-02":"～得ない","N2-05-03":"～かねる","N2-05-04":"～かねない","N2-05-05":"～まい","N2-05-06":"～ではあるまいか","N2-05-07":"～とは","N2-05-08":"～というわけではない","N2-05-09":"～ないとも限らない","N2-05-10":"～と考えられる","N2-05-11":"～と思われる","N2-05-12":"～に相違ない","N2-05-13":"～としか思えない","N2-05-14":"～と見られる","N2-05-15":"～ということになる","N2-06-01":"～ざるを得ない","N2-06-02":"～ないではいられない","N2-06-03":"～ずにはいられない","N2-06-04":"～ずには済まない","N2-06-05":"～ないでは済まない","N2-06-06":"～ずに済む","N2-06-07":"～ないで済む","N2-06-08":"～ことなく","N2-06-09":"～ことだろう","N2-06-10":"～ものだ","N2-06-11":"～ものではない","N2-06-12":"～なくてはならない","N2-07-01":"～ほどのことではない","N2-07-02":"～ばかりか","N2-07-03":"～のみならず","N2-07-04":"～はもとより","N2-07-05":"～はもちろん","N2-07-06":"～どころの話ではない","N2-07-07":"～に越したことはない","N2-07-08":"～に限る","N2-07-09":"～だけましだ","N2-07-10":"～というほどではない","N2-07-11":"～に値する","N2-07-12":"～に足る","N2-07-13":"～極まりない","N2-07-14":"～この上ない","N2-07-15":"～というもの","N2-08-01":"～をめぐって","N2-08-02":"～を踏まえて","N2-08-03":"～をもとに","N2-08-04":"～に基づく","N2-08-05":"～に沿った","N2-08-06":"～にわたって","N2-08-07":"～にわたる","N2-08-08":"～を通じて","N2-08-09":"～をはじめ","N2-08-10":"～に加えて","N2-08-11":"～に代わって","N2-08-12":"～に応えて","N2-08-13":"～に即して","N2-08-14":"～に照らして","N2-08-15":"～のもとで","N2-08-16":"～のもとに","N2-08-17":"～としての","N2-08-18":"～上","N2-09-01":"～を境に","N2-09-02":"～を皮切りに","N2-09-03":"～をもって","N2-09-04":"～に至るまで","N2-09-05":"～に至って","N2-09-06":"～からして","N2-09-07":"～からすると","N2-09-08":"～からすれば","N2-09-09":"～から見ると","N2-09-10":"～にかけては","N2-09-11":"～を除いて","N2-09-12":"～における","N2-10-01":"～抜く","N2-10-02":"～通す","N2-10-03":"～損なう","N2-10-04":"～そびれる","N2-10-05":"～かけ","N2-10-06":"～がたい","N2-10-07":"～がちになる","N2-10-08":"～げ","N2-10-09":"～まみれ","N2-10-10":"～ずくめ","N2-10-11":"～っぱなしにする","N2-10-12":"～きれずに","N2-10-13":"～ぬ","N2-10-14":"～かのように","N2-10-15":"～ふうに","N2-10-16":"～つつ","N2-11-01":"～上で","N2-11-02":"～上で","N2-11-03":"～上に","N2-11-04":"～てこそ","N2-11-05":"～てでも","N2-11-06":"～てまで","N2-11-07":"～ていては","N2-11-08":"～て済む","N2-11-09":"～にして","N2-11-10":"～抜きで","N2-11-11":"～抜きにして","N2-11-12":"～はさておき","N2-11-13":"～はともかく","N2-11-14":"～こととする","N2-12-01":"～ことに","N2-12-02":"～ことには","N2-12-03":"～ものだ","N2-12-04":"～ものだ","N2-12-05":"～ものか","N2-12-06":"～てはいられない","N2-12-07":"～てかなわない","N2-12-08":"～気にはなれない","N2-12-09":"～気が知れない","N2-12-10":"～てみせる","N2-12-11":"～というか","N2-12-12":"～といったら","N2-12-13":"～ったらありゃしない／～といったらありゃしない","N2-13-01":"したがって","N2-13-02":"そのため","N2-13-03":"それゆえ","N2-13-04":"ところが","N2-13-05":"それにもかかわらず","N2-13-06":"それでも","N2-13-07":"ただし","N2-13-08":"もっとも","N2-13-09":"むしろ","N2-13-10":"逆に","N2-13-11":"一方","N2-13-12":"つまり","N2-13-13":"すなわち","N2-13-14":"要するに","N2-13-15":"なお","N2-13-16":"ちなみに","N2-13-17":"あるいは","N2-13-18":"もしくは","N2-13-19":"しかも","N2-13-20":"かえって","N2-13-21":"そもそも","N2-13-22":"いわゆる"};
  const special=e=>e.kind==='special'&&typeof e.exerciseId==='string'&&e.exerciseId.startsWith(e.id+'.')?ev.specialCard(e.source,e.id,e.exerciseId.slice(e.exerciseId.indexOf('.')+1)):null;
  const subjectOf=e=>e.kind+':'+e.level+':'+(e.kind==='special'?e.source+':':'')+e.id;
  const label=e=>e.kind==='special'?special(e)?.label??'专题练习':e.kind==='grammar'?(catalog.grammar[e.id]?.[1]??upperLabels[e.id]):e.kind==='verb'?catalog.verbs[e.id][1]:e.level==='N5'?catalog.n5[e.id]:e.level==='N4'?catalog.n4[e.id]:catalog.words[e.id];
  const lanes={N3:'n3',N2:'n2','补充':'other'};
  const laneNames={n3:'N3 词汇',n2:'N2 词汇',other:'补充词汇',all:'进阶词汇'};
  const advancedURL=(lane,action)=>'advanced.html?'+(lane==='all'?'':'level='+lane+'&')+action;
  const validWord=(id,lane)=>Number.isInteger(id)&&id>=0&&!!catalog.words[id]&&(lane==='all'||lanes[ev.levelFor(id)]===lane);
  // Only IDs in the checked-in N3/N2 catalog widths can be addresses.
  const upperWidths={N3:[17,12,14,11,14,13,18,14,21,14],N2:[17,15,14,15,15,12,15,18,12,16,14,13,22]};
  const pad=n=>String(n).padStart(2,'0');
  const upperIds=Object.entries(upperWidths).flatMap(([level,chapters])=>chapters.flatMap((count,i)=>
    Array.from({length:count},(_,j)=>[level,level+'-'+pad(i+1)+'-'+pad(j+1)])));
  const upperLevels=new Map(upperIds.map(([level,id])=>[id,level]));
  const stableKey=(id,k)=>typeof k==='string'&&k.startsWith(id+'.')&&/^N[23]-\d\d-\d\d\.[a-z0-9]{1,8}$/.test(k);
  const date=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
  const time=t=>Number.isSafeInteger(t)&&t>=Date.UTC(2015,0,1)&&t<=Date.now()+60000;
  // Keep a transferred effort on its recorded local study date. Allow
  // exactly the timezone window used by the existing evidence journal.
  const datedAt=(day,at)=>date(day)&&time(at)&&at-Date.parse(day)>=-14*3600000&&at-Date.parse(day)<=36*3600000;
  function deferred(row,today){
    if(row.kind!=='grammar'||!(ownLower(row)||upperLevels.get(row.id)===row.level))return false;
    try{return localStorage.getItem(deferPrefix+row.id)===ev.plus(today,1)}catch{return false}
  }
  const ownLower=x=>typeof x.id==='string'&&Object.hasOwn(catalog.grammar,x.id)&&catalog.grammar[x.id][0]===x.level;
  function dueURL(row){
    if(row.kind==='grammar'){
      if(upperLevels.get(row.id)===row.level)return 'grammar-n32.html?review=due&lesson='+row.id+'#'+row.id+'/practice';
      if(ownLower(row))return 'bunpo.html#studio/'+row.id+'/due';
    }
    if(row.kind==='word'&&row.level==='N5'&&row.source==='n5-calendar'&&Number.isInteger(row.id)&&catalog.n5[row.id])
      return 'n5.html?review=due';
    if(row.kind==='word'&&row.level==='N5'&&row.source==='n5-course-calendar'&&Number.isInteger(row.id)&&catalog.n5[row.id])
      return 'bunpo.html#n5-due/a'+row.id;
    if(row.kind==='word'&&row.level==='N4'&&row.source==='n4-calendar'&&Number.isInteger(row.id)&&catalog.n4[row.id])
      return 'bunpo.html#four-due';
    const advanced=advancedSchedule?.url(row);
    if(advanced)return advanced;
    if(row.kind==='word'&&Object.hasOwn(lanes,row.level)&&validWord(row.id,lanes[row.level]))
      return advancedURL(lanes[row.level],'transfer='+row.id);
    return './';
  }
  function upperActive(expected){
    try{
      const id=localStorage.getItem(upperPrefix+'last'),level=upperLevels.get(id);
      if(!level||expected&&expected!==level)return null;
      const s=read(upperPrefix+id);
      if(s?.v!==1||s.id!==id||s.level!==level||!time(s.at)||![4,5].includes(s.limit)||
        !Number.isInteger(s.index)||s.index<0||s.index>=s.limit||typeof s.started!=='boolean'||
        !Array.isArray(s.keys)||s.keys.length!==5||!Array.isArray(s.intro)||s.intro.length!==2||
        new Set([...s.keys,...s.intro]).size!==7||![...s.keys,...s.intro].every(k=>stableKey(id,k)))return null;
      return {line:level+' 语法 · '+(s.started?'已完成 '+s.index+' / '+s.limit:'先看讲解'),href:'grammar-n32.html#'+id+'/practice'};
    }catch{return null}
  }
  const upperModes=new Set(['识别','填空','排序','拼写','造句','辨析','纠错','中译日','日译中','听写','应用']);
  const upperResults=new Set(['correct','incorrect','skip','reveal','self','read']);
  function upperRecords(today,includeEvents=false){
    const counts=[],events=[],profiles=[];
    let unread=0;
    for(const [level,id] of upperIds){
      try{
        const raw=localStorage.getItem(upperPrefix+'record.'+id);
        if(raw===null)continue;
        const a=JSON.parse(raw);
        // Viewing an explanation or starting a group records seen scenes
        // before the first attempt. Validate the envelope, never invent a
        // study event, a due item or a warning for a valid initial state.
        if(a?.v!==1||a.id!==id||a.level!==level||
          !Array.isArray(a.seen)||a.seen.length>24||new Set(a.seen).size!==a.seen.length||!a.seen.every(k=>stableKey(id,k))||
          !Array.isArray(a.events)||a.events.length>360||
          (a.stage===0?a.dueAt!==''||a.events.some(e=>!['read','self'].includes(e?.result)):
            ![1,3,7,14,30].includes(a.stage)||!a.events.length||!date(a.dueAt))||
          !a.events.every(e=>e&&e.kind==='grammar'&&e.id===id&&e.level===level&&
            ['studio','grammar-group'].includes(e.source)&&stableKey(id,e.exerciseId)&&datedAt(e.day,e.at)&&
            ['foundation','bridge','jlpt'].includes(e.band)&&upperModes.has(e.mode)&&upperResults.has(e.result)&&
            ['independent','fresh','hint','revealed','repeat'].every(k=>typeof e[k]==='boolean')&&
            (e.result!=='correct'||e.ok===true)&&(e.result!=='incorrect'||e.ok===false))){unread++;continue}
        if(!a.events.length)continue;
        const profile=ev.summarize(a.events.filter(e=>e.day<=today).sort((a,b)=>a.at-b.at),today);
        if(!profile)continue;
        profile.dueAt=a.dueAt;profile.due=!!a.dueAt&&a.dueAt<=today;
        profiles.push(profile);
        if(profile.due)counts.push(profile);
        // Only the dictionary ID and measured flags cross this adapter.
        // Never count saved answers, notes, or legacy self-ratings.
        if(includeEvents)for(const e of a.events)if(e.day<=today)events.push({id,level,kind:'grammar',source:e.source,
          at:e.at,day:e.day,mode:e.mode,result:e.result,ok:e.ok,exerciseId:e.exerciseId,
          independent:e.independent&&e.fresh,fresh:e.fresh,hint:e.hint,revealed:e.revealed,repeat:e.repeat});
      }catch{unread++}
    }
    return {counts,events,profiles,unread};
  }
  function n5Calendar(today){
    try{
      const stored=read('biyori.n5.v1');
      if(!stored||typeof stored!=='object'||Array.isArray(stored))return null;
      const screened=Object.fromEntries(Object.entries(stored).filter(([id,x])=>
        String(+id)===id&&Number.isInteger(+id)&&!!catalog.n5[id]&&date(x?.date)&&[1,2].includes(x.s)));
      const daily=Study.load(read('biyori.n5.daily.v1'));
      Study.sync(daily,screened,today);
      return {daily,due:Study.lists(daily,today).due};
    }catch{return null}
  }
  function n5Due(today){
    const plan=n5Calendar(today);
    return plan?plan.due.map(id=>({
      id,kind:'word',level:'N5',source:'n5-calendar',dueAt:plan.daily.cards[id].due||plan.daily.cards[id].born,lastAt:0})):[];
  }
  // Match daily.js: cap the *calendar* queue before choosing a question.
  // Study.next prepares cards in place, so only use this detached snapshot.
  function n5ReviewLabel(today=ev.ymd()){
    try{
      const plan=n5Calendar(today);
      if(!plan?.due.length)return '复习日程';
      const remain=typeof Linker==='undefined'?plan.due.length:Linker.stats().remain;
      if(!remain)return '今日复习已达上限';
      const item=Study.next(plan.daily,plan.due.slice(0,remain),today);
      if(item)return item.retry?'错题订正':item.k==='s'?'到期拼写复习':'语境选词复习';
    }catch{/* Never let a damaged plan hide the other home links. */}
    return '到期复习';
  }
  function unionPlan(report){
    try{
      const x=read('biyori.union.1');
      if(x!==null&&(!x||typeof x!=='object'||Array.isArray(x)||!Array.isArray(x.log)))throw Error();
      return x;
    }catch{report?.('N4 与搭配练习');return null}
  }
  // The calendar belongs to the N4 course. Count overdue cards, not log
  // rows, and let the course re-check its queue and review cap on entry.
  function n4Due(today,plan){
    const cards=plan?.v;
    if(!cards||typeof cards!=='object'||Array.isArray(cards))return [];
    return catalog.n4.flatMap((name,id)=>{
      const dueAt=cards['b'+id]?.due;
      if(!name||!date(dueAt)||dueAt>today)return [];
      return [{id,kind:'word',level:'N4',source:'n4-calendar',dueAt,lastAt:0}];
    });
  }
  function actionable(items,today,upper=upperRecords(today),plan=unionPlan(),collocations=ev.collocations(plan,today)){
    const grammar=items.filter(x=>x.due&&x.kind==='grammar'),known=new Set(grammar.map(subjectOf));
    // Studio/group evidence remains authoritative after a later measured
    // attempt. An overdue legacy course card may add a missing point, but
    // a second lane must never queue that same grammar point again.
    const modern=new Map(items.filter(x=>x.kind==='grammar').map(x=>[subjectOf(x),x.lastAt]));
    const latest=new Map();
    for(const e of collocations){
      const key=subjectOf(e);
      if(!latest.has(key)||latest.get(key).at<=e.at)latest.set(key,e);
    }
    for(const [k,e] of latest){
      const dueAt=plan?.g?.[e.id]?.due;
      if(known.has(k)||(modern.get(k)||0)>e.at||!date(dueAt)||dueAt>today)continue;
      grammar.push({id:e.id,kind:'grammar',level:e.level,source:'lower-collocation-calendar',dueAt,lastAt:e.at});
    }
    const contexts=advancedSchedule?.context('all',today,items)??items.filter(x=>x.due&&x.kind==='word'&&Object.hasOwn(lanes,x.level));
    return [...grammar,...upper.counts,...n5Due(today),...n4Due(today,plan),
      ...(typeof Study!=='undefined'&&Study.linked?Study.linked(plan,today).due:[]),
      ...(advancedSchedule?.group('all',today)??[]),...contexts]
      .sort((a,b)=>a.dueAt.localeCompare(b.dueAt)||b.lastAt-a.lastAt||a.id.toString().localeCompare(b.id.toString()));
  }
  // Only canonical IDs, enums and validated suffixes can become navigation.
  function retryURL(e){
    if(e.kind==='special')return special(e)?.href||'';
    if(e.source==='n5-course'&&e.kind==='word'&&e.level==='N5'&&Number.isInteger(e.id)&&catalog.n5[e.id]){
      const phase=e.mode==='拼写'?'spelling':e.mode==='听写'?'dictation':'';
      return phase&&e.exerciseId===e.id+'.'+phase.slice(0,8)?'bunpo.html#n5-retry/a'+e.id+'/'+phase:'';
    }
    if(e.source==='n4'&&e.kind==='word'&&e.level==='N4'&&Number.isInteger(e.id)&&catalog.n4[e.id]&&e.retryPhase)
      return 'bunpo.html#four-errors/b'+e.id+'/'+e.retryPhase+'/'+e.at;
    if(e.kind!=='grammar'||!e.exerciseId?.startsWith(e.id+'.')||!/^[a-z0-9]{1,8}$/.test(e.exerciseId.slice(e.id.length+1)))return '';
    const suffix=e.exerciseId.slice(e.id.length+1);
    if(e.source==='lower-collocation'&&ownLower(e)&&/^c[a-z0-9]{1,7}$/.test(suffix)&&
      /^[ab](?:0|[1-9]\d{0,2})$/.test(e.wordId)&&(e.wordId[0]==='a'?catalog.n5:catalog.n4)[+e.wordId.slice(1)])
      return 'bunpo.html#collocation/'+e.id+'/'+e.wordId+'/'+suffix;
    if(e.source==='grammar-group')return 'grammar-group.html#'+e.level.toLowerCase();
    if(ownLower(e)){
      const mode=['纠错','日译中'].includes(e.mode)?5:['识别','填空','排序','拼写','造句','辨析'].indexOf(e.mode);
      return e.source==='studio'&&mode!==-1?'bunpo.html#studio/'+e.id+'/ctx-'+mode+'-'+suffix:'bunpo.html#wrong';
    }
    if(upperLevels.get(e.id)===e.level){
      const mode=['日译中','排序','拼写','造句'].indexOf(e.mode);
      if(mode!==-1)return 'grammar-n32.html?review=retry-'+mode+'-'+suffix+'&lesson='+e.id+'#'+e.id+'/practice';
    }
    return '';
  }
  // The shared course also hosts N5 word cards. Only canonical vocabulary
  // IDs and typed, dated answers may enter the summary. Never copy user text.
  function courseAttempts(plan,native){
    if(!Array.isArray(plan?.log))return [];
    const modes={meaning:'选义',reverse:'选词',spelling:'拼写',recall:'默写',dictation:'听写',context:'语境'};
    // Prefer a native journal entry for an identical submission. Do not
    // collapse a second attempt later in the same day or a different phase.
    const fingerprint=e=>[e.day,e.at,e.level,e.exerciseId,e.mode,e.result].join('/');
    const recorded=new Set(native.filter(e=>e.kind==='word'&&e.level==='N5').map(fingerprint));
    const events=[];
    for(const e of plan.log){
      if(e?.mode!=='词汇'||typeof e.id!=='string'||!/^[ab](?:0|[1-9]\d{0,2})$/.test(e.id)||
         typeof e.ok!=='boolean'||typeof e.phase!=='string'||!Object.hasOwn(modes,e.phase)||!datedAt(e.d,e.time))continue;
      const n5=e.id[0]==='a',id=Number(e.id.slice(1));
      if(!(n5?catalog.n5:catalog.n4)[id])continue;
      // Prior exports distinguish the free spelling form from the grouped
      // kana hint in a fixed feedback code. Unknown formats prove neither.
      const hint=typeof e.hint==='boolean'?e.hint:e.phase!=='spelling'||e.why==='读音正确'?false:
        e.why==='提示拼写通过'?true:null;
      const presentation=({meaning:'han-to-kana',reverse:'kana-to-han',spelling:'read-spelling',recall:'read-recall',context:'context-kana'})[e.phase];
      const event={kind:'word',level:n5?'N5':'N4',id,mode:modes[e.phase],source:n5?'n5-course':'n4',
        ...(presentation&&e.presentation===presentation?{presentation}:{}),
        exerciseId:id+'.'+e.phase.slice(0,8),day:e.d,at:e.time,independent:e.ok&&hint===false,
        fresh:false,repeat:false,hint:hint===true,revealed:false,result:e.ok?'correct':'incorrect'};
      // Only a still-open word/phase in the actual N4 notebook can have
      // a direct retry address. Do not expose answers or mutable log indexes.
      if(!n5&&!e.ok&&e.err===e.id&&!e.fixed)event.retryPhase=e.phase;
      if(!n5||!recorded.has(fingerprint(event)))events.push(event);
    }
    return events;
  }
  function timeline(){
    const today=ev.ymd(),yesterday=ev.plus(today,-1),upper=upperRecords(today,true);
    const reviewIssues=new Set(),plan=unionPlan(label=>reviewIssues.add(label)),native=ev.history();
    const collocations=ev.collocations(plan,today);
    const history=[...native,...upper.events,...courseAttempts(plan,native),...collocations].sort((a,b)=>a.at-b.at);
    const day=()=>({attempts:0,read:0,independent:[],first:[],corrected:0,errors:0,independentAnswers:0,
      assisted:0,verified:0,novelWordPoints:0,skipped:0,reviewOnly:0,pendingCheck:0});
    const now=day(),before=day(),days=new Map([[today,now],[yesterday,before]]);
    const firstDay=new Map(),subjects=new Map(),pending=new Map(),previous=new Map(),known=new Set(),seenToday=new Set(),shownSpecial=new Set();
    for(const e of history){
      if(e.day>today)continue;
      const d=days.get(e.day),subject=subjectOf(e),key=ev.ticket(e);
      // Keep each notebook's corrections separate, but grant only one
      // first try per word and phase across the two N5 entry points.
      const a=['n5','n5-course'].includes(e.source)&&ev.n5Task(e.id,e.exerciseId?.split('.')[1]);
      const ticketDay=e.day+'/'+(a?ev.ticket({...e,source:'n5',exerciseId:e.id+'.'+a.phase.slice(0,8)}):key);
      const context=subject+'/'+e.exerciseId,unseen=!known.has(context);
      known.add(context);
      if(e.result==='read'){if(d)d.read++;continue}
      if(e.result==='reveal'){if(e.kind==='special')shownSpecial.add(ticketDay);continue;}
      if(e.result==='self'){if(d)d.pendingCheck++;continue}
      if(e.kind==='special'&&e.result==='skip'){if(d)d.skipped++;continue;}
      const firstAttempt=!seenToday.has(ticketDay);seenToday.add(ticketDay);
      if(e.result==='skip'){if(d)d.skipped++;continue}
      if(!['correct','incorrect'].includes(e.result))continue;
      if(d)d.attempts++;
      if(e.result==='incorrect'){
        pending.set(key,e);previous.set(subject,e);
        if(d)d.errors++;
        continue;
      }
      // These two New Year drills explicitly keep an existing miss after
      // an aided pass. The historical event carries that exact aid flag;
      // other modules retain their own rules for immediate corrections.
      if(e.source==='newyear'&&e.hint&&(e.exerciseId===e.id+'.spell'||e.exerciseId===e.id+'.meaning')){
        if(d)d.assisted++;
        continue;
      }
      if(pending.has(key)||e.exactCorrection){
        pending.delete(key);if(d)d.corrected++;
        continue;
      }
      if(e.hint||e.kind==='special'&&(e.revealed||shownSpecial.has(ticketDay))){if(d)d.assisted++;continue}
      if(!firstAttempt||!e.independent||e.revealed||e.repeat){if(d)d.reviewOnly++;continue}
      if(!firstDay.has(subject))firstDay.set(subject,e.day);
      // Consume the latest mistake on the first eligible transfer, even
      // when the success is older than both days shown in this report.
      // This is not an original-ticket correction. A new error re-arms it.
      const failed=previous.get(subject);
      if(failed&&failed.day<e.day&&unseen&&e.fresh&&failed.exerciseId!==e.exerciseId){
        previous.delete(subject);
        if(d)d.verified++;
      }
      if(!d)continue;
      d.independentAnswers++;
      subjects.set(e.day+'/'+subject,{d,subject,hit:{name:label(e),level:e.level,kind:e.kind,source:e.source,mode:e.mode,exerciseId:e.exerciseId,at:e.at,presentation:e.presentation}});
    }
    for(const {d,subject,hit} of subjects.values()){
      d.independent.push(hit);
      if(firstDay.get(subject)===(d===now?today:yesterday))d.first.push(hit);
    }
    for(const d of [now,before])for(const a of [d.first,d.independent])a.sort((x,y)=>y.at-x.at);
    const items=ev.list();
    // Use the same evidence as the vocabulary “new contexts on 3 dates”
    // progress, not the narrower first recovery after a previous mistake.
    now.novelWordPoints=items.filter(x=>x.kind==='word'&&x.novelToday).length;
    const allDue=actionable(items,today,upper,plan,collocations),deferredUntil=ev.plus(today,1);
    const due=allDue.filter(x=>!deferred(x,today)),deferredCount=allDue.length-due.length;
    const open=notebooks?.fromNotebooks(pending.values(),today)??{entries:[...pending.values()],issues:['错题索引']};
    open.issues.forEach(s=>reviewIssues.add(s));
    if(upper.unread)reviewIssues.add('部分 N3 / N2 语法练习');
    const corrections=open.entries.sort((a,b)=>b.at-a.at).map(e=>{
      const precise=retryURL(e),generic=notebooks?.link(e);
      const action=e.source==='grammar-group'?'前往分组':e.source==='legacy'||precise?.endsWith('#wrong')?'查看语法错题本':'回练本题';
      return {kind:e.kind,level:e.level,name:label(e)||'练习记录',mode:e.mode,source:e.source,
        modeLabel:((e.source==='n5'&&{day:'每日词汇 · ',group:'分组练习 · ',shelf:'自由词库 · ',legacy:'旧资料 · '}[e.n5Lane])||'')+
          (notebooks?.modeLabel(e)||e.mode),date:e.day,href:precise||generic?.href||'',
        linkText:precise?action:generic?.text||''};
    });
    const remain=new Set([...allDue,...open.entries].map(subjectOf));
    const stable=[...items,...upper.profiles].filter(x=>x.mastery==='稳定掌握');
    return {today,now,before,due,corrections,pendingCount:corrections.length,remaining:remain.size,
      deferredCount,deferredUntil,stable,
      warning:[ev.warning,reviewIssues.size?'部分记录无法核对：'+[...reviewIssues].join('、')+'。已保留原记录，以下不代表全部。':''].filter(Boolean).join(' ')};
  }
  function n2(){
    const words=catalog.words.reduce((ids,w,i)=>{if(catalog.tags[i]==='2')ids.push(i);return ids},[]);
    const eligible=words.filter(i=>catalog.words[i]);
    const state={wordTotal:eligible.length,pending:words.length-eligible.length,grammarTotal:catalog.n2Concepts.length,passed:null,marked:null};
    try{
      const a=read(advancedKey);
      if(a===null||a.ver===1&&a.cards&&!Array.isArray(a.cards)&&typeof a.cards==='object'){
        state.passed=eligible.filter(i=>{
          const x=a?.cards[i];
          return x&&Number.isInteger(x.streak)&&x.streak>=0&&x.streak<=5&&/^\d{4}-\d\d-\d\d$/.test(x.last)&&/^\d{4}-\d\d-\d\d$/.test(x.due);
        }).length;
      }
    }catch{/* Missing storage access is not zero progress. */}
    try{
      const g=read(markedKey);
      if(g===null||g.schema===1&&g.library==='biyori-n32'&&g.marks&&typeof g.marks==='object'&&!Array.isArray(g.marks)){
        state.marked=catalog.n2Concepts.filter(id=>{
          const m=g?.marks[id];
          return m&&[1,2,3,4].includes(m.s)&&Number.isSafeInteger(m.at)&&Number.isSafeInteger(m.due);
        }).length;
      }
    }catch{}
    return state;
  }
  function validCheckpoint(s,id){
    const nat=n=>Number.isSafeInteger(n)&&n>=0;
    const modes=(a,n)=>Array.isArray(a)&&a.length<=n&&new Set(a).size===a.length&&a.every(i=>nat(i)&&i<n);
    if(!s||!s.queue?.length||!nat(s.skipped)||!nat(s.missed)||typeof s.intro!=='boolean')return false;
    const c=s.ctx;
    if(!c)return modes(s.queue,5)&&Array.isArray(s.indices)&&s.indices.length===6&&s.indices.every(nat);
    const key=k=>typeof k==='string'&&k.startsWith(id+'.')&&/^[A-Za-z0-9_-]+\.[a-z0-9]{1,8}$/.test(k);
    const old=c.limit===undefined,bonus=c.bonus;
    return c.v===1&&Array.isArray(c.deck)&&c.deck.length===6&&c.deck.every(k=>old?key(k):k===null||key(k))&&
      Array.isArray(c.intro)&&c.intro.length<=2&&c.intro.every(key)&&nat(c.seed)&&
      ['fresh','assisted','revealed','repeat','self'].every(k=>modes(c[k],6))&&modes(s.queue,6)&&s.queue.every(i=>key(c.deck[i]))&&
      (old||([4,5].includes(c.limit)&&s.queue.length<=c.limit&&nat(bonus)&&bonus<6&&key(c.deck[bonus])&&
        (c.limit===5?s.queue.at(-1)===bonus:!s.queue.includes(bonus))))&&
      nat(s.step)&&s.step<=2&&nat(s.independent)&&s.independent<=(old?6:c.limit);
  }
  function next(last){
    try{
      const upper=last==='grammar3'?upperActive('N3'):last==='grammar2'?upperActive('N2'):null;
      if(upper)return upper;
      let adv;
      try{adv=read(advancedKey)}catch{/* A bad word deck cannot hide valid grammar. */}
      const grammar=()=>{
        const id=read(studioKey+'last');
        if(typeof id!=='string'||!Object.hasOwn(catalog.grammar,id))return null;
        const s=read(studioKey+id);
        if(!validCheckpoint(s,id))return null;
        return {line:catalog.grammar[id][0]+' 语法 · 上次练习',href:'bunpo.html#studio/'+id+(s.flow===true?'/line':'')};
      };
      if(last==='grammar'){try{const result=grammar();if(result)return result}catch{}}
      const order=[...new Set([last,'n3','n2','other','all'].filter(k=>Object.hasOwn(laneNames,k)))];
      for(const lane of order){
        const view=lane==='all'?adv:adv?.lanes?.[lane];
        for(const slot of ['active','review','drill']){
          const r=view?.[slot];
          if(adv?.ver!==1||!Array.isArray(r?.ids)||!Array.isArray(r.queue)||!r.queue.length||
            !r.queue.every(i=>validWord(i,lane)&&r.ids.includes(i))||!['study','meaning','reverse','spelling','recall','dictation','context'].includes(r.phase))continue;
          return {line:laneNames[lane]+' · 本环节还剩 '+r.queue.length+' 词',href:advancedURL(lane,'continue='+slot)};
        }
      }
      let g;
      try{g=grammar()}catch{/* Preserve other routes if one old lesson is damaged. */}
      if(g)return g;
      const u=upperActive();if(u)return u;
      const today=ev.ymd(),due=actionable(ev.list(),today).find(x=>!deferred(x,today));
      if(due?.source==='n4-calendar')return {line:'N4 词汇 · 到期听写',href:dueURL(due)};
      if(due?.source==='advanced-group'||due?.source==='advanced-context')
        return {line:due.level+' 词汇 · '+(due.source==='advanced-group'?'词库分组复习':due.needsCorrection?'语境练习与错题':'到期语境练习'),href:dueURL(due)};
      if(due?.source==='n5-course-calendar')return {line:'N5 搭配练习 · 到期'+(due.phase==='dictation'?'听写':'拼写'),href:dueURL(due)};
      if(due?.source==='n5-calendar')return {line:'N5 词汇 · '+n5ReviewLabel(today),href:dueURL(due)};
      if(due)return {line:due.level+(due.kind==='word'?' 词汇':' 语法')+' · '+(due.kind==='grammar'?'换个语境复习':due.needsCorrection?'再试一道错题':'换个语境复习'),href:dueURL(due)};
    }catch{/* Fall back to the original verb path. */}
    return null;
  }
  window.BiyoriDay=Object.freeze({timeline,n2,next,dueURL,retryURL,n5ReviewLabel});
})();
