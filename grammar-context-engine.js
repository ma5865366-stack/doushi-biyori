/* Sentence-level grammar practice. No mutation of lesson catalogs or vocabulary.
   Exercise IDs are content-derived; reordering or appending to the bank cannot
   change the question a learner sees on returning to an unfinished round. */
(function (root) {
  'use strict';
  const KEY='biyori.grammar.context.v1.';
  const LIMIT=24, ID=/^[A-Za-z0-9_-]+$/, KEY_ID=/^[A-Za-z0-9_-]+\.[a-z0-9]{1,8}$/;
  const str=(s,n=240)=>typeof s==='string'&&s.length<=n?s.trim():'';
  const array=a=>Array.isArray(a)?a:[];
  const unique=a=>[...new Set(a.filter(Boolean))];
  const folded=s=>String(s??'').normalize('NFKC').toLowerCase()
    .replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));
  const marks=/[\s。、，,.!！?？・「」『』"“”]+/g;
  // Headings and sentence punctuation may differ. A separator inside a
  // numeric expression must not turn 5.0 into 50, or 5.00 into 500.
  const clean=s=>folded(s)
    .replace(/\d+(?:[.,]\d+)*/g,n=>/^[1-9]\d{0,2}(?:,\d{3})+$/.test(n)?n.replace(/,/g,''):n)
    .replace(marks,(mark,i,t)=>{
      if(!/\d/.test(t[i+mark.length]||''))return '';
      const before=t[i-1]||'';
      if(/\d/.test(before))return mark;
      // A single comma after a word or counter separates phrases (日,2人);
      // a decimal point or a separator between digits cannot be discarded.
      if(mark.trim()===','&&/[\p{L}々]/u.test(before))return '';
      return /[.,]$/.test(mark)?mark:'';
    });
  const idClean=s=>folded(s).replace(marks,'');
  const noEnd=s=>s.replace(/[。！？!?]+$/,'');
  const strip=s=>clean(s).replace(/です$/,'');
  const hash=s=>{let n=2166136261;for(const c of s)n=Math.imul(n^c.codePointAt(0),16777619);return n>>>0};
  const exerciseId=(id,ja)=>id+'.'+hash(id+'|'+idClean(ja)).toString(36);
  function shuffle(row,seed){
    const out=row.slice();let n=hash(String(seed));
    for(let i=out.length-1;i>0;i--){n=(Math.imul(n,1664525)+1013904223)>>>0;const k=n%(i+1);[out[k],out[i]]=[out[i],out[k]]}
    return out;
  }
  function recent(id){
    try{
      const keys=JSON.parse(root.localStorage.getItem(KEY+id));
      return array(keys).filter(s=>typeof s==='string'&&KEY_ID.test(s)&&s.startsWith(id+'.')).slice(-LIMIT);
    }catch{return []}
  }
  function seen(id,key){
    if(!ID.test(id)||!KEY_ID.test(key)||!key.startsWith(id+'.'))return false;
    try{
      const ids=recent(id);if(ids.at(-1)===key)return true;
      root.localStorage.setItem(KEY+id,JSON.stringify([...ids.filter(x=>x!==key),key].slice(-LIMIT)));
      return true;
    }catch{return false}
  }
  function previous(id,level){
    try{return root.BiyoriEvidence?.get?.('grammar',level,id)??{}}catch{return {}}
  }
  function emit(detail){
    try{root.dispatchEvent(new CustomEvent('biyori:study',{detail:{kind:'grammar',at:Date.now(),...detail}}))}catch{/* Optional independent evidence layer. */}
  }
  const isParticle=a=>/^(?:に|は|が|も|へ|を|と|で|から|まで|の|より|や|ね|よ|か|だけ|しか|ばかり|など|とか|でも|ほど|くらい|ぐらい)$/.test(a);
  // Strip sentence punctuation from draggable pieces; users should reason
  // about word order, not use a final 。to locate the last chip.
  function card(id,row,origin='bank'){
    if(!ID.test(id)||!row)return null;
    const ja=str(row.ja),zh=str(row.zh),scene=str(row.scene,60),answer=str(row.answer,120);
    if(!ja||!zh||!/[ぁ-んァ-ヶ一-龥]/.test(ja))return null;
    const at=answer?(Number.isInteger(row.answerStart)&&row.answerStart>=0&&ja.slice(row.answerStart,row.answerStart+answer.length)===answer?
      row.answerStart:ja.indexOf(answer)):-1;
    if(origin==='bank'&&(!scene||at<0))return null;
    let chunks=array(row.chunks).map(x=>str(x)).filter(Boolean);
    if(clean(chunks.join(''))!==clean(ja))chunks=[];
    if(chunks.length)chunks=chunks.map(v=>v.replace(/[。、！？!?，,]+$/,'')).filter(Boolean);
    const alts=unique(array(row.alts).map(v=>str(v)).filter(v=>v&&clean(v)!==clean(ja))).slice(0,12);
    const key=exerciseId(id,ja);
    const last=chunks.at(-1)||noEnd(ja);
    const predicate=str(row.predicate,80)||strip(last).replace(/(?:ました|ます|でした|だった)$/,'');
    return {id,key,origin,ja,zh,scene,answer:at>=0?answer:'',at,chunks,alts,predicate,
      words:array(row.words).slice(0,12),note:str(row.note,300),
      distractors:unique(array(row.distractors).map(x=>str(x,100))).slice(0,7),
      ...(Number.isInteger(row.legacyIndex)?{legacyIndex:row.legacyIndex}:{})};
  }
  function bank(id,level){
    if(!ID.test(id)||!['N5','N4'].includes(level))return [];
    const table=root['BiyoriGrammarContexts'+level];
    const byKey=new Map();
    for(const row of array(table&&Object.hasOwn(table,id)?table[id]:null)){
      const x=card(id,row);if(x&&!byKey.has(x.key))byKey.set(x.key,x);
    }
    return [...byKey.values()];
  }
  function gap(c,long=false){
    if(!c?.answer||c.at<0)return null;
    let start=c.at,end=start+c.answer.length;
    if(long){
      const chunks=c.chunks;
      // Match against the original text (including commas) to preserve all
      // visible characters. Expand a bare particle into its phrase.
      const spans=[];let cursor=0;
      for(const token of chunks){
        const i=c.ja.indexOf(token,cursor);if(i<0)continue;
        spans.push([i,i+token.length]);cursor=i+token.length;
      }
      const first=spans.findIndex(([i,j])=>start>=i&&start<j);
      const last=spans.findIndex(([i,j])=>end>i&&end<=j);
      if(first!==-1&&last>=first){
        start=spans[first][0];end=spans[last][1];
        if((end-start<2||isParticle(c.answer)&&end-start===c.answer.length)&&first>0)start=spans[first-1][0];
        if(end-start<2&&last+1<spans.length)end=spans[last+1][1];
      }
    }
    return {head:c.ja.slice(0,start),answer:c.ja.slice(start,end),tail:c.ja.slice(end)};
  }
  function evidenceAffinity(c,affinity){
    try{return Math.max(-10,Math.min(10,Number(affinity?.(c)??root.BiyoriEvidence?.affinity?.(c.ja)??0)||0))}catch{return 0}
  }
  // Only actual supplied scene labels count toward scene coverage. Legacy
  // repetitions are a compatibility fallback, never additional "scenes".
  function plan(id,level,cards,{model='',seed=Date.now(),modes=[0,1,2,3,4,5],extra=2,avoid=[],affinity,varyProduction=false}={}){
    const evidence=previous(id,level), history=recent(id);
    const priority=unique([...array(evidence.recentIds),...history,...array(avoid),evidence.lastExerciseId]);
    // Older items first when the available pool must be recycled.
    const recentOrder=unique([...array(avoid),evidence.lastExerciseId,...history.slice().reverse(),...array(evidence.recentIds)]).reverse();
    const modelKey=strip(model), used=new Set(),scenes=new Set(),preds=new Set(),deck=Array(6).fill(null),intro=[],fresh=[];
    const scores=new Map(cards.map(c=>[c.key,evidenceAffinity(c,affinity)]));
    const suitable=(c,m)=>m===2?c.chunks.length>=2&&new Set(c.chunks).size>=2:
      m===3?c.answer&&clean(gap(c,true)?.answer).length>=2:
      m===4||m===5||m===-1?true:!!c.answer;
    function take(m){
      const eligible=cards.filter(c=>suitable(c,m)&&!used.has(strip(c.ja))&&strip(c.ja)!==modelKey);if(!eligible.length)return null;
      let best=null,high=-Infinity;
      for(const c of eligible){
        const age=recentOrder.indexOf(c.key),newScene=!!c.scene&&!scenes.has(c.scene);
        let score=c.origin==='bank'?1e6:c.origin==='compose'?5e5:0;
        score+=newScene?50000:0;
        score+=age===-1?25000:-(age+1)*620;
        if(c.predicate&&!preds.has(c.predicate))score+=5500;
        if(m===4&&c.alts.length&&age===-1)score+=varyProduction?25:2000;
        if(m===2&&c.chunks.length>=3)score+=500;
        score+=scores.get(c.key)*15+(hash(seed+'|'+m+'|'+c.key)%130);
        if(score>high){high=score;best=c}
      }
      if(!best||m===-1&&(used.has(strip(best.ja))||best.origin==='legacy'))return null;
      if(m>=0&&!priority.includes(best.key)&&!used.has(strip(best.ja))&&strip(best.ja)!==modelKey)fresh.push(m);
      used.add(strip(best.ja));if(best.scene)scenes.add(best.scene);if(best.predicate)preds.add(best.predicate);
      return best.key;
    }
    // Reserve a good production prompt first, then the more constrained
    // ordering and phrase questions. The learner still sees steps 0…5.
    if(extra&&new Set(cards.map(c=>strip(c.ja)).filter(x=>x!==modelKey)).size>modes.length&&
      cards.filter(c=>c.origin==='bank'&&strip(c.ja)!==modelKey).length<=modes.length&&
      cards.filter(c=>c.origin==='bank'&&strip(c.ja)!==modelKey).length>=5){
      const teaching=take(-1);if(teaching)intro.push(teaching);
    }
    for(const m of [4,2,3,1,0,5])if(modes.includes(m)){deck[m]=take(m);if(!deck[m])return null}
    for(let j=intro.length;j<extra;j++){const key=take(-1);if(key)intro.push(key)}
    return {v:1,deck,intro,fresh,assisted:[],revealed:[],repeat:[],self:[],seed:Number(seed)>>>0};
  }
  function valid(ctx,id){
    const key=k=>typeof k==='string'&&KEY_ID.test(k)&&k.startsWith(id+'.');
    const mode=m=>Number.isSafeInteger(m)&&m>=0&&m<6;
    const modes=xs=>Array.isArray(xs)&&xs.length<=6&&xs.every(mode)&&new Set(xs).size===xs.length;
    return !!ctx&&ctx.v===1&&Array.isArray(ctx.deck)&&ctx.deck.length===6&&ctx.deck.every(k=>k===null||key(k))&&
      Array.isArray(ctx.intro)&&ctx.intro.length<=2&&ctx.intro.every(key)&&Number.isSafeInteger(ctx.seed)&&
      ['fresh','assisted','revealed','repeat','self'].every(k=>modes(ctx[k]));
  }
  const particleChoices={
    が:['を','で','に','と'],は:['を','で','に','の'],を:['に','で','の','と'],へ:['で','を','の','と'],
    で:['に','を','と','の'],に:['で','を','の','が'],の:['を','が','に','で'],と:['を','で','が','から'],
    や:['を','が','で','へ'],も:['に','で','から','の'],から:['まで','に','と','を'],まで:['から','で','が','を'],
    より:['まで','に','で','を'],か:['を','が','で','の'],ね:['か','で','に','が'],よ:['か','を','に','が']
  };
  // Whole, attested grammar forms only. Do not remove a trailing た / て:
  // 開いた, 読んで and について cannot be conjugated by trimming a kana.
  // Shared alternatives are lower-level or same-level contrasts. An authored
  // sentence can narrow the list with explicit distractors.
  const contrasts={
    // N5: case particles, time expressions, tense, giving and comparison.
    ga:'を に で',gstate:'を で に',time:'で を が',obj:'に で から',
    path:'に と の',leave:'で に まで',person:'を で が',receive:'を で が',
    tool:'に を が',group:'に と を',material:'に を と',sum:'に から と',
    from:'まで で を',origin:'まで に を',until:'から に と',end:'から で と',
    deadline:'まで から ごろ',than:'まで に へ',also:'の より まで',
    etc:'だけ まで より',only:'など まで より',about:'だけ より まで',
    around:'まで から だけ',ask:'を で と',or:'と も で',ne:'か だけ から',yo:'か から の',
    yone:'か だけ から',naa:'か から だけ',da:'だった じゃない じゃなかった',
    datta:'だ じゃない じゃなかった',janai:'だ だった じゃなかった',
    janakatta:'だ だった じゃない',desu:'でした ではありません ではありませんでした',
    deshita:'です ではありません ではありませんでした',
    dewaarimasen:'です でした ではありませんでした',dewaPast:'です でした ではありません',
    give:'くれました もらいました あげませんでした',
    get:'あげました くれました もらいませんでした',
    provide:'あげました もらいました くれませんでした',
    bad:'上手です 好きです できます',skill:'下手です 嫌いです できません',
    suki:'嫌いです 上手です ほしいです',wish:'ほしくないです 上手です できます',
    can:'できません ほしいです 下手です',know:'分かりません 聞きます 覚えます',
    aru:'いる ない いない',iru:'ある ない いない',live:'あります いません ありません',
    soshite:'でも だから または',sorekara:'でも または だから',
    dakara:'でも そして または',but:'から ので と',kedo:'から ので と',keredo:'から ので と',
    demo:'だから そして または',shikashi:'だから そして または',
    compare:'まで だけ に',prefer:'より だけ まで',which:'どこ いつ だれ',
    most:'もう一度 少し たくさん',amari:'よく いつも もう',
    zen:'少し よく いつも',already:'まだ これから いつも',again:'まだ よく いつも',
    still:'もう すぐ いつも',why:'いつ どこで だれと',price:'いつ どこ どちら',
    whole:'毎日 半日 一回',kuru:'来ます 来ました 来ません 来ませんでした',
    // N4: condition, aspect, report, contrast, voice and register.
    oKR:'来い 来れば 来た',rKR:'来よう 来た 来るな',
    kKR:'来させる 来ない 来よう',uKR:'来させた 来よう 来てほしい',
    cKR:'来られた 来た 来なかった',u2978:'ことがあります ところです はずです',
    u3096:'後です 前です 途中です',u3474:'ことになる ことがある ことができる',
    u3604:'ことになった ことがあった ことができた',u3753:'ことにした ことがあった ことができた',
    u3898:'ことにしています ことがあります ことができます',
    u4059:'ことになっている ことができる ことがある',
    u4205:'ようになる ことがある ところだ',u4348:'ようになった ことがある ところだ',
    u4491:'ようにした ことがあった ところだった',u6496:'でも だけ より',
    u7029:'なら だから なので',u7144:'前に 後で ために',
    u7916:'のに とき なら',u8078:'のに とき なら',u8244:'のに なら とき',
    u8421:'それでも それとも つまり',u8541:'それでも それに または',
    u8676:'それで それに つまり',u8823:'ので とき ために',
    u8970:'前に とき まで',u9125:'後で 前に 間に',
    u9286:'ので なら とき',u9473:'ので なら とき',
    desho:'でした ではありません でしたか',daro:'だった ではない だったか',
    maybe:'はずです と決まりました はずがありません',
    hazu:'かもしれない はずがない ことがある',never:'はずだ かもしれない ことがある',
    hear:'ようです はずです でしょう',you:'そうです はずです つもりです',
    mitai:'らしいから だけです でしょうか',rash:'つもりだ 予定だ はずだ',
    typ:'ばかり ぐらい だけ',sense:'がある をする を見る',
    kit:'たまに あまり 全然',koto:'もの ところ つもり',no:'とき まま ため',
    nowo:'のに のは のが',focus:'のを のに ので',
    think:'と聞きます と決めます と言われます',say:'と思った と聞いた と言われた',
    heard:'と思った と言った と書いた',name:'といって について にとって',
    fact:'という人 という名前 という場所',said:'と思っている と言っている と決めている',
    held:'と思っている と決めている と書いた',tte:'なら ので まで',
    whether:'とき だけで ところ',explain:'そうです つもりです ところです',
    lead:'んですね んですよ んですか',
    aboutto:'つもりだった ことがある ばかりだ',just:'はずです からです ことがあります',
    recent:'ことがあります はずです ようです',duration:'前に 後で たびに',
    within:'前に 後で たびに',keep:'あとで ことが ほうが',
    middle:'前 後 以外',while:'後で たびに として',interval:'までに 以内に 以前に',
    need:'ことがある つもりだ はずだ',needs:'があります が好きです ができます',
    sometimes:'ことになる つもりだ 必要がある',shika:'ばかり ほど など',
    bakari:'しか ほど など',alone:'まま たびに 前に',less:'より しか ばかり',
    // With a bare quantity, ばかり can also mean 'approximately'; do not offer it as a wrong choice.
    rough:'しか まで ごろ',extent:'しか まで ばかり',many:'しか より など',
    none:'か しか だけ',even:'しか だけ より',suggest:'しか ほど より',
    nado:'しか だけ ほど',except:'以上 以下 以内',above:'以下 未満 以外',
    below:'以上 未満 以外',under:'以下 以上 以外',per:'によって に対して について',
    next:'の前に の代わりに のために',likeN:'ように そうに ようだ',
    likeV:'ような ようだ そうな',simN:'みたいに みたいだ らしく',
    simV:'みたいな みたいだ そうな',aboutN:'にとって によって として',
    toward:'にとって として によって',as:'について によって にとって',
    vary:'について として にとって',perspective:'について によって として',
    raw:'まで より を',notice:'に決めた に慣れた になった',
    courtesy:'でございました でございません でございませんでした',
    exist:'ございました ございません ございませんでした',
    kana:'よ よね から',kashira:'よ よね から',kai:'よ よね から',
    jan:'そうです はずがない ことがある',call:'と思っていた と聞いている と言われた',
    ja:'だけ まで から',such:'どの どこ いつ',what:'どこ いつ いくら',
    naka:'すぐに いつも たまに',almost:'いつも 少しずつ たまに',
    grad:'急に たまに さっき',rapid:'ゆっくり たまに さっき',
    finally:'すぐに もう一度 いつも',atlast:'すぐに もう一度 いつも',
    please2:'あまり たまに さっき',abrupt:'だんだん いつも ゆっくり',
    earlier:'これから もうすぐ たまに',either:'それでも だから それに',
    example:'それでも だから それから'
  };
  // These families share a fully identified suffix. They are restricted to
  // the matching parts of speech; the stem stays unchanged.
  const politeIds=new Set('masu masen mashita mx godan ichidan suru kuru now result habit yet know live ohum ghum kGV kIV kSV'.split(' '));
  const adjIds=new Set('ipos ineg ipast ipol ix'.split(' '));
  // Only final, adjectival predicates in these lessons can alternate with
  // です. In particular, a word ending in い need not be an adjective
  // (きれい, 嫌い, ください, 来い). A fixed-register lesson is never here.
  const finalPredicates={
    good:/^(?:仲が)?(?:いい|よくない|よかった|よくなかった)$/,
    ipos:/い$/,ineg:/くない$/,ipast:/かった$/,ix:/くなかった$/,
    permit:/[てで]もいい$/,optional:/なくてもいい$/,want:/たい$/,unwant:/たくない$/,
    wish:/^ほし(?:い|かった)$/,advice:/[ただ]ほうがいい$/,avoid:/ないほうがいい$/,
    most:/^一番(?:足が速い|高い|忙しい)$/,how:/なりたい$/,excess:/すぎて怖い$/,
    u5456:/[てで]ほしい$/,u5576:/ないでほしい$/,u7548:/ばいい$/,u7761:/ばよかった$/,
    u10062:/しまいたい$/,u11598:/[てで]よかった$/,u11719:/なくてよかった$/,
    easy:/やすい$/,hard:/にくい$/,pain:/づらい$/,typ:/らしい$/,rash:/らしい$/,call:/と言ってもいい$/
  };
  function predicateRegister(c,reference=c?.ja,offset=0){
    if(c?.origin!=='bank'||c.band||!Object.hasOwn(finalPredicates,c.id)||!reference)return false;
    const g=gap(c,true);
    if(!g||!/[ぁ-んァ-ヶ一-龯々]/.test(g.head)||!/^[。！!]?$/.test(g.tail)||
       !finalPredicates[c.id].test(g.answer.replace(/です$/,'')))return false;
    // Whitelist real answer spans only. A narrow gap with a visible です
    // after it cannot take a second です. No embedded or quoted predicates.
    return offset===0&&reference===c.ja||
      offset===g.head.length&&reference===g.answer||
      offset===c.at&&reference===c.answer&&offset+reference.length===g.head.length+g.answer.length;
  }
  // Keep the lexical verb, tense and final style comparable across options.
  // The past forms below are attested for these negative stems, not guesses.
  const advicePast={通ら:'通った',飲ま:'飲んだ',見:'見た',運転し:'運転した',
    買わ:'買った',言わ:'言った',し:'した',泳が:'泳いだ'};
  function inflections(c){
    const a=c.answer;
    if(['good','want','unwant','avoid'].includes(c.id)&&predicateRegister(c,a,c.at)){
      const style=a.endsWith('です')?'です':'';
      if(c.id==='good')return ['いい','よくない','よかった','よくなかった'].map(x=>x+style);
      if(c.id==='want'||c.id==='unwant'){
        const stem=a.replace(/(?:たい|たくない)(?:です)?$/,'');
        return ['たい','たくない','たかった','たくなかった'].map(x=>stem+x+style);
      }
      const stem=a.replace(/ないほうがいい(?:です)?$/,'');
      if(Object.hasOwn(advicePast,stem))return [advicePast[stem]+'ほうがいい'+style,
        stem+'なくてもいい'+style,stem+'なければ'+(style?'なりません':'ならない')];
    }
    if(politeIds.has(c.id)){
      const t=/^(.+?)(ませんでした|ました|ません|ます)(か?)$/.exec(a);
      if(t)return ['ます','ません','ました','ませんでした'].map(s=>t[1]+s+t[3]);
    }
    if(adjIds.has(c.id)){
      const t=/^(.+?)(くなかった|くない|かった|い)(です)?$/.exec(a);
      if(t&&t[1]!=='い')return ['い','くない','かった','くなかった'].map(s=>t[1]+s+(t[3]||''));
    }
    if(c.id==='neg'||c.id==='vx'){
      const t=/^(.+?)(なかった|ない)$/.exec(a);
      if(t)return ['ない','なかった','なくて','ないで'].map(s=>t[1]+s);
    }
    return [];
  }
  function forms(c,cards,paradigm=[]){
    const ans=c.answer,head=c.ja.slice(0,c.at),tail=c.ja.slice(c.at+ans.length);
    const accepted=new Set([c.ja,...c.alts].map(clean));
    const point=contrasts[c.id],curated=point?point.split(' '):particleChoices[ans]||[];
    const siblings=cards.filter(q=>q.id===c.id&&q.key!==c.key&&q.origin==='bank').map(q=>q.answer);
    // Never fill out a multiple choice question with made-up forms or
    // unrelated particles. Two good contrasts beat three ambiguous ones.
    const pool=[...c.distractors,...paradigm,...inflections(c),...curated];
    if(!point&&!curated.length)pool.push(...siblings);
    const flexible=registerFlexible(c,ans,c.at);
    const optionKey=predicateRegister(c,ans,c.at)?strip:clean;
    const rejected=new Set([optionKey(ans),...c.alts.map(optionKey)]);
    const candidates=unique(pool).filter(v=>{
      if(!str(v)||accepted.has(clean(head+v+tail))||rejected.has(optionKey(v)))return false;
      if(flexible&&match(c,v,ans,c.at))return false;
      rejected.add(optionKey(v));return true;
    });
    return shuffle([ans,...candidates.slice(0,3)],c.key+'/cloze');
  }
  // Only substitute a particle for explicit, curated contrasts. For other
  // patterns ask for the meaning of a whole, authentic sentence instead.
  const corrections={gstate:'を',ga:'を',time:'を',path:'に',group:'を',obj:'が',action:'を',place:'を',auto:'を',trans:'が'};
  function mixed(c,cards){
    const fix=corrections[c.id];
    if(fix&&isParticle(c.answer)&&fix!==c.answer){
      const g=gap(c);
      return {kind:'fix',title:'改正划线处的助词',head:g.head,tail:g.tail,wrong:fix,answer:c.answer,choices:forms(c,cards)};
    }
    const options=unique([c.zh,...cards.filter(x=>x.key!==c.key&&x.origin==='bank').map(x=>x.zh),...cards.map(x=>x.zh)]).slice(0,4);
    if(options.length>1)return {kind:'translate',title:'读日语，选出最贴切的中文',answer:c.zh,choices:shuffle(options,c.key+'/meaning')};
    return {kind:'context',title:'根据语境选出合适的表达',answer:c.answer,choices:forms(c,cards)};
  }
  // Only explicit aliases, reading equivalents and narrowly defined spelling
  // variants are matched. Unrecognized full sentences go to comparison.
  const baseReadings=[
    ['美味しい','おいしい'],['子供','こども'],['子ども','こども'],['友達','ともだち'],['友だち','ともだち'],
    ['分かる','わかる'],['出来る','できる'],['下さい','ください'],['私','わたし'],['象','ぞう'],['鼻','はな'],
    ['長い','ながい'],['高い','たかい'],['安い','やすい'],['大きい','おおきい'],['小さい','ちいさい'],
    ['短い','みじかい'],['声','こえ'],['背','せ'],['窓','まど'],['店','みせ'],['部屋','へや'],['足','あし'],
    ['犬','いぬ'],['交通','こうつう'],['便利','べんり'],['袖','そで'],['兄','あに'],['町','まち'],['大きな','おおきな'],
    ['風','かぜ'],['強い','つよい'],['綺麗','きれい'],['歌手','かしゅ'],['天気','てんき'],['字','じ']
  ];
  function annotated(text,readings,makeRuby,escape){
    // Only annotate an exact lexical unit delimited by a known prefix,
    // postposition or the end of the chunk. Don't guess the kanji reading
    // inside a compound (e.g. the 兄 in お兄さん).
    const map=new Map([...readings,...baseReadings]);
    const words=[...map.keys()].filter(w=>/[一-龥々]/.test(w)&&text.includes(w)&&/^[ぁ-ゖァ-ヶー]+$/.test(map.get(w))).sort((a,b)=>b.length-a.length);
    let out='',pos=0;
    while(pos<text.length){
      const start=pos===0||/[、。「」ぁ-んァ-ヶー]/.test(text[pos-1]);
      const word=start&&words.find(w=>text.startsWith(w,pos)&&!/[一-龥々]/.test(text[pos+w.length]||'')&&
        !(/^お$/.test(text[pos-1])&&/^(?:兄|姉|父|母|祖父|祖母)$/.test(w))&&
        !/^(?:人|日|分|月|時|方|上|下|生|何|一|二|三|四|五|六|七|八|九|十|間|中|家|前|後|年|来る|行った)$/.test(w));
      if(word){out+=makeRuby(word,map.get(word));pos+=word.length}
      else{out+=escape(text[pos]);pos++}
    }
    return out;
  }
  // A dictionary cue can support production, but must not print the
  // answer or its reading. Comparison happens before HTML/ruby rendering.
  function hintSafe(c,answer,word,kana,readings=[]){
    const blocked=[c.answer,answer,c.ja].filter(Boolean)
    return [word,kana].filter(Boolean).every(text=>blocked.every(x=>clean(text)!==clean(x)&&!match(c,text,x,x===c.answer?c.at:Math.max(0,c.ja.indexOf(x)),readings)))
  }
  // A reading belongs to a particular occurrence. Never turn every 行 into
  // an interchangeable い/おこな, or give 来 the dictionary reading in 来ない.
  function readingsFor(c){
    return root.BiyoriContextReadings?.lookup(c?.ja)||array(c?.readings);
  }
  // A failed static asset must not turn kana into a spelling penalty.
  function readingMissing(c,reference=c?.ja){
    return c?.origin==='bank'&&/[一-龯々]/.test(reference)&&!readingsFor(c).length;
  }
  function sliceReadings(text,readings,offset){
    const end=offset+text.length;
    const pairs=[];
    for(const [word,ruby,at] of readings){
      if(!Number.isSafeInteger(at)||at<offset||at+word.length>end||text.slice(at-offset,at-offset+word.length)!==word)continue;
      pairs.push([word,ruby,at-offset]);
    }
    return pairs;
  }
  // These readings are legitimate for the *same spelling and sense*.
  // Kana already printed in the reference (including all conjugation and
  // particles) must still be present. No homophonous kanji are substituted.
  const sameReading={
    '私:わたし':['わたくし'],
    // 明日 is “tomorrow” in these exercises, not a request to transcribe
    // the displayed ruby. みょうにち is the formal reading of the same word.
    '明日:あした':['あす','みょうにち'],'明日:あす':['あした','みょうにち'],'明日:みょうにち':['あした','あす'],
    '昨日:きのう':['さくじつ'],'昨夜:さくや':['ゆうべ'],'昨夜:ゆうべ':['さくや'],
    '毎月:まいつき':['まいげつ'],'毎年:まいとし':['まいねん'],
    '皆:みんな':['みな'],'二十歳:はたち':['にじゅっさい','にじっさい'],
    '七時:しちじ':['ななじ'],'七時間:しちじかん':['ななじかん'],
    '描:か':['えが'],'描:えが':['か'],'三階:さんがい':['さんかい'],'何階:なんがい':['なんかい'],
    '故郷:こきょう':['ふるさと'],'日本:にほん':['にっぽん'],'得:う':['え']
  };
  // Verified word-level spellings, pinned to original raw sentence and offset.
  // No phonetic back-conversion or transformations inside quoted signs.
  const orthography={"この店はラーメンがおいしいです。":[[9,"おいし","美味し"]],"あの子は声がきれいです。":[[6,"きれい","綺麗"]],"毎朝六時に起きます。":[[2,"六時","6時"]],"九時半に授業が始まります。":[[0,"九時","9時"]],"午後三時に駅の前で会いましょう。":[[2,"三時","3時"]],"十日に荷物が届きました。":[[0,"十日","10日"]],"私は四月に生まれました。":[[0,"私","わたし"],[2,"四月","4月"]],"誕生日に友達から手紙をもらいました。":[[4,"友達","友だち"]],"夜八時に飛行機が出ます。":[[1,"八時","8時"]],"子どもたちが雪の上を滑っています。":[[0,"子ども","こども"],[0,"子ども","子供"]],"大きな魚が私たちの前を泳いでいます。":[[5,"私","わたし"]],"父が私を迎えに来ました。":[[2,"私","わたし"]],"一緒にお昼ご飯を食べに行こう。":[[5,"ご飯","ごはん"]],"日曜日に友達が遊びに来ます。":[[4,"友達","友だち"]],"初めて一人で外国へ行きました。":[[3,"一人","1人"]],"昨夜は家族四人で晩ご飯を作りました。":[[5,"四人","4人"],[9,"ご飯","ごはん"]],"この机は二人で運びましょう。":[[4,"二人","2人"]],"授業の後、三人で宿題をしました。":[[5,"三人","3人"]],"五人で写真を撮りませんか。":[[0,"五人","5人"]],"六人で公園でサッカーをしました。":[[0,"六人","6人"]],"この店は二人でやっています。":[[4,"二人","2人"]],"夜は一人で出かけないでください。":[[2,"一人","1人"],[5,"出かけ","出掛け"]],"六人で歌を歌いました。":[[0,"六人","6人"]],"友達と二人で部屋を借りました。":[[0,"友達","友だち"],[3,"二人","2人"]],"旅行のことは三人で決めました。":[[6,"三人","3人"]],"私は大学の一年生です。":[[0,"私","わたし"],[5,"一年","1年"]],"朝ご飯はいつもパンです。":[[1,"ご飯","ごはん"]],"私の好きなことは映画を見ることです。":[[0,"私","わたし"]],"次の電車は十時に出ます。":[[5,"十時","10時"]],"このかばんはいくらですか。":[[2,"かばん","鞄"]],"兄は料理をして、私は皿を洗います。":[[8,"私","わたし"]],"ホテルの部屋を一つ予約しました。":[[7,"一つ","1つ"]],"毎朝七時に家を出ます。":[[2,"七時","7時"]],"映画の後、みんなが映画館を出ました。":[[5,"みんな","皆"]],"六時にベッドを出ました。":[[0,"六時","6時"]],"鍵はかばんの中にあります。":[[2,"かばん","鞄"]],"ソファーの上に猫が二匹います。":[[9,"二匹","2匹"]],"ホテルの前に誰かいますか。":[[6,"誰","だれ"]],"八時半に会社に着きます。":[[0,"八時","8時"]],"二階の売り場に行きましょう。":[[0,"二階","2階"]],"四月に新しい学校に入ります。":[[0,"四月","4月"]],"友達にメールを書きました。":[[0,"友達","友だち"]],"姉に買い物を頼みました。":[[2,"買い物","買物"]],"入口で駅の人に切符を渡しました。":[[0,"入口","入り口"]],"友達にお菓子を分けました。":[[0,"友達","友だち"]],"友達に傘を貸しました。":[[0,"友達","友だち"]],"朝、犬にご飯をやります。":[[4,"ご飯","ごはん"]],"仕事の前にみんなに紙を一枚ずつ渡します。":[[5,"みんな","皆"],[11,"一枚","1枚"]],"受付の人に花を届けました。":[[0,"受付","受け付け"]],"教室で日本語を勉強します。":[[7,"勉強","べんきょう"]],"駅の前で友達を待っています。":[[4,"友達","友だち"]],"友達の家でピアノを弾きます。":[[0,"友達","友だち"]],"古いシャツで子どもの服を作りました。":[[6,"子ども","こども"],[6,"子ども","子供"]],"りんごは三つで五百円です。":[[0,"りんご","林檎"],[4,"三つ","3つ"],[7,"五百円","500円"]],"この切符は二枚でいくらですか。":[[5,"二枚","2枚"]],"一泊二日、二人で一万円でした。":[[0,"一泊","1泊"],[2,"二日","2日"],[5,"二人","2人"],[8,"一万円","10000円"]],"全部で三千円になります。":[[3,"三千円","3000円"]],"古本は五冊で千円でした。":[[3,"五冊","5冊"],[6,"千円","1000円"]],"このペンは十本で八百円です。":[[5,"十本","10本"],[8,"八百円","800円"]],"ケーキとコーヒーで合わせて九百円でした。":[[13,"九百円","900円"]],"駅まで二人でいくらかかりますか。":[[3,"二人","2人"]],"靴下は三足で六百円です。":[[3,"三足","3足"],[6,"六百円","600円"]],"この切手は四枚で四百円です。":[[5,"四枚","4枚"],[8,"四百円","400円"]],"友達と京都を旅行しました。":[[0,"友達","友だち"]],"誰と昼ご飯を食べましたか。":[[0,"誰","だれ"],[3,"ご飯","ごはん"]],"クラスのみんなと歌を歌います。":[[4,"みんな","皆"]],"今子どもと遊んでいます。":[[1,"子ども","こども"],[1,"子ども","子供"]],"白いシャツと黒いズボンを二階で売っています。":[[12,"二階","2階"]],"友達は明日も来ると言いました。":[[0,"友達","友だち"]],"この料理はおいしいと思います。":[[5,"おいし","美味し"]],"ここが私の部屋です。":[[3,"私","わたし"]],"友達の車で行きました。":[[0,"友達","友だち"]],"店の入口で待っています。":[[2,"入口","入り口"]],"お皿はきれいなのを使ってください。":[[3,"きれい","綺麗"]],"右のは私の鍵です。":[[3,"私","わたし"]],"新しいのを一本ください。":[[5,"一本","1本"]],"私も一緒に行きたいです。":[[0,"私","わたし"]],"かばんに本やノートが入っています。":[[0,"かばん","鞄"]],"夏は海や山へ出かけます。":[[6,"出かけ","出掛け"]],"子供たちは公園でサッカーなどをします。":[[0,"子供","子ども"]],"夏は水などをたくさん飲みます。":[[6,"たくさん","沢山"]],"友達が勧めた小説を読んでいます。":[[0,"友達","友だち"]],"今玄関にいる人は誰ですか。":[[8,"誰","だれ"]],"学校の前に子供がたくさんいます。":[[5,"子供","子ども"],[8,"たくさん","沢山"]],"山に牛が三頭います。":[[4,"三頭","3頭"]],"受付に誰かいますか。":[[0,"受付","受け付け"],[3,"誰","だれ"]],"駅の中に友達がいました。":[[4,"友達","友だち"]],"ホテルの入口に女の人がいます。":[[4,"入口","入り口"]],"動物園にパンダが二頭います。":[[8,"二頭","2頭"]],"手を洗ってからご飯を食べます。":[[7,"ご飯","ごはん"]],"電車を降りてから十分歩きます。":[[8,"十分","10分"]],"荷物を置いてから出かけました。":[[8,"出かけ","出掛け"]],"友達の返事を聞いてから予定を立てます。":[[0,"友達","友だち"]],"子どもが寝ているから、静かにして。":[[0,"子ども","こども"],[0,"子ども","子供"]],"まだ分からないから、もう一度教えて。":[[12,"一度","1度"]],"友達も一緒に連れてきてもいいですか。":[[0,"友達","友だち"]],"一度沖縄へ行ったことがあります。":[[0,"一度","1度"]],"一人で外国に住んだことがあります。":[[0,"一人","1人"]],"この写真は友達にあげます。":[[5,"友達","友だち"]],"卒業の日に友達に手紙をあげました。":[[5,"友達","友だち"]],"そのノートは誰にもらいましたか。":[[6,"誰","だれ"]],"子どもたちは祖父にお菓子をもらいました。":[[0,"子ども","こども"],[0,"子ども","子供"]],"大学の友達からこの本をもらった。":[[3,"友達","友だち"]],"入口で紙を一枚もらってください。":[[0,"入口","入り口"],[5,"一枚","1枚"]],"姉が私にこのかばんをくれました。":[[2,"私","わたし"],[6,"かばん","鞄"]],"友達が誕生日に花をくれた。":[[0,"友達","友だち"]],"誰がその切符をくれたの？":[[0,"誰","だれ"]],"おばが私たちにお年玉をくれました。":[[3,"私","わたし"]],"外で待っていた友達が傘をくれた。":[[7,"友達","友だち"]],"友達が私にクラスの写真をくれました。":[[0,"友達","友だち"],[3,"私","わたし"]],"一週間に三回プールへ行きます。":[[0,"一週間","1週間"],[4,"三回","3回"]],"月に一度両親に会います。":[[2,"一度","1度"]],"年に二回旅行をします。":[[2,"二回","2回"]],"二日に一回洗濯します。":[[0,"二日","2日"],[3,"一回","1回"]],"このバスは一時間に何回来ますか。":[[5,"一時間","1時間"]],"一日に五回この文を読みます。":[[0,"一日","1日"],[3,"五回","5回"]],"二週間に一回会議をします。":[[0,"二週間","2週間"],[4,"一回","1回"]],"一か月に何回服を買いますか。":[[0,"一か月","1か月"]],"一年に一度家族で写真を撮ります。":[[0,"一年","1年"],[3,"一度","1度"]],"一週間に四回日本語の授業があります。":[[0,"一週間","1週間"],[4,"四回","4回"]],"新しい授業は四月から始まります。":[[6,"四月","4月"]],"このパン屋は七時から開いています。":[[6,"七時","7時"]],"何時から夕ご飯を作りますか。":[[5,"ご飯","ごはん"]],"今夜八時からテレビで映画があります。":[[2,"八時","8時"]],"私たちはあさってから夏休みです。":[[0,"私","わたし"],[4,"あさって","明後日"]],"私は中国から来ました。":[[0,"私","わたし"]],"二階の窓から海が見えます。":[[0,"二階","2階"]],"ここで五時まで待ちましょう。":[[3,"五時","5時"]],"午後二時までここで昼ご飯が食べられます。":[[2,"二時","2時"],[10,"ご飯","ごはん"]],"友達と山の上まで登りました。":[[0,"友達","友だち"]],"今晩は九時までに帰ります。":[[3,"九時","9時"]],"八時までに駅の前に集まってください。":[[0,"八時","8時"]],"七時までに晩ご飯を作ります。":[[0,"七時","7時"],[6,"ご飯","ごはん"]],"午後六時までに一度電話をください。":[[2,"六時","6時"],[7,"一度","1度"]],"このかばんはあれより安いです。":[[2,"かばん","鞄"]],"兄は私より三つ年上です。":[[2,"私","わたし"],[5,"三つ","3つ"]],"一つだけ選んでください。":[[0,"一つ","1つ"]],"来たのは私だけでした。":[[4,"私","わたし"]],"この町に一日だけ泊まります。":[[4,"一日","1日"]],"五分だけここで待ってください。":[[0,"五分","5分"]],"駅で十分くらい待ちました。":[[2,"十分","10分"]],"クラスには二十人ぐらいいます。":[[5,"二十人","20人"]],"この本は千円くらいでした。":[[4,"千円","1000円"]],"毎朝三キロぐらい走ります。":[[2,"三キロ","3キロ"]],"京都に一週間くらいいました。":[[3,"一週間","1週間"]],"雪が十センチぐらい積もりました。":[[2,"十センチ","10センチ"]],"祖父は七十歳くらいに見えます。":[[3,"七十歳","70歳"]],"今日は四時間ぐらい働きました。":[[3,"四時間","4時間"]],"一日で五十ページくらい読みました。":[[0,"一日","1日"],[3,"五十ページ","50ページ"]],"水をコップ一杯ぐらい入れます。":[[5,"一杯","1杯"]],"昼ご飯は十二時ごろ食べます。":[[1,"ご飯","ごはん"],[4,"十二時","12時"]],"七月の終わりごろ町でお祭りがあります。":[[0,"七月","7月"]],"夕方五時ごろ雨がやみました。":[[2,"五時","5時"]],"明日三時ごろ電話します。":[[2,"三時","3時"]],"ここでは四月ごろ桜が咲きます。":[[4,"四月","4月"]],"十時ごろ会議が終わりました。":[[0,"十時","10時"]],"子どもは夜九時ごろ寝ます。":[[0,"子ども","こども"],[0,"子ども","子供"],[5,"九時","9時"]],"今朝、七時ごろ家を出ました。":[[3,"七時","7時"]],"一階か二階にトイレがあります。":[[0,"一階","1階"],[3,"二階","2階"]],"朝はパンかご飯を食べます。":[[5,"ご飯","ごはん"]],"駅の前か公園の入口で待っていてください。":[[7,"入口","入り口"]],"このスープはおいしいですね。":[[6,"おいし","美味し"]],"夜の海もきれいですね。":[[4,"きれい","綺麗"]],"もう十二時ですね。":[[2,"十二時","12時"]],"入口は向こうにありますよ。":[[0,"入口","入り口"]],"私はもう元気ですよ。":[[0,"私","わたし"]],"会議は午後二時からですよね。":[[5,"二時","2時"]],"予約は二人分ですよね。":[[3,"二人","2人"]],"この映画は一度見ましたよね。":[[5,"一度","1度"]],"私も日本へ行きたいなあ。":[[0,"私","わたし"]],"早くみんなに会いたいなあ。":[[2,"みんな","皆"]],"一年は本当に早いなあ。":[[0,"一年","1年"]],"焼きたてのパンはやっぱりおいしいなあ。":[[12,"おいし","美味し"]],"ノートは一冊百円だ。":[[4,"一冊","1冊"],[6,"百円","100円"]],"私は中国から来た留学生です。":[[0,"私","わたし"]],"これは私の鉛筆です。":[[3,"私","わたし"]],"今日のパーティーは三時からです。":[[9,"三時","3時"]],"お一人五百円です。":[[1,"一人","1人"],[3,"五百円","500円"]],"あの人が私の姉です。":[[4,"私","わたし"]],"ホテルの部屋はとてもきれいだった。":[[10,"きれい","綺麗"]],"子供のころは野菜が嫌いだった。":[[0,"子供","子ども"]],"駅に着いたのは夜の十時だった。":[[9,"十時","10時"]],"一時間目は日本語の授業でした。":[[0,"一時間","1時間"]],"今日の昼ご飯は魚とご飯でした。":[[4,"ご飯","ごはん"],[9,"ご飯","ごはん"]],"山の空気は本当にきれいでした。":[[8,"きれい","綺麗"]],"かばんは全部で三千円でした。":[[0,"かばん","鞄"],[7,"三千円","3000円"]],"駅まで歩いて十分でした。":[[6,"十分","10分"]],"それは私のかばんじゃない。":[[3,"私","わたし"],[5,"かばん","鞄"]],"ここは駅の入口じゃない。":[[5,"入口","入り口"]],"この本は千円じゃない。":[[4,"千円","1000円"]],"私はこの店の店員ではありません。":[[0,"私","わたし"]],"この切符は百円ではありません。":[[5,"百円","100円"]],"私はスポーツが上手ではありません。":[[0,"私","わたし"]],"これは私の上着ではありません。":[[3,"私","わたし"]],"朝ご飯はパンではありません。":[[1,"ご飯","ごはん"]],"彼とはまだ友達じゃなかった。":[[5,"友達","友だち"]],"この部屋は前はきれいじゃなかった。":[[7,"きれい","綺麗"]],"見つかったのは私の財布じゃなかった。":[[7,"私","わたし"]],"名前を書いたのは私じゃなかった。":[[8,"私","わたし"]],"そのとき、私は学生ではありませんでした。":[[5,"私","わたし"]],"昼ご飯はカレーではありませんでした。":[[1,"ご飯","ごはん"]],"あのパン屋のパンはおいしい。":[[9,"おいし","美味し"]],"あの子犬は本当にかわいい。":[[8,"かわい","可愛"]],"子どものころは背が低かった。":[[0,"子ども","こども"],[0,"子ども","子供"]],"二人はとても仲がいいです。":[[0,"二人","2人"]],"八時にバスが来ます。":[[0,"八時","8時"]],"七月に山に登ります。":[[0,"七月","7月"]],"新しい漢字を三つ覚えました。":[[6,"三つ","3つ"]],"公園で三十分走りました。":[[3,"三十分","30分"]],"友達は昨日来ませんでした。":[[0,"友達","友だち"]],"会議には誰も遅れませんでした。":[[4,"誰","だれ"]],"夜、図書館で勉強する。":[[6,"勉強","べんきょう"]],"いつも十一時に寝る。":[[3,"十一時","11時"]],"土曜日に友達が来る。":[[4,"友達","友だち"]],"休みの日は自分でご飯を作る。":[[8,"ご飯","ごはん"]],"休み時間に友達と話した。":[[5,"友達","友だち"]],"冷たい水を一杯飲んだ。":[[5,"一杯","1杯"]],"みんなで歌を歌った。":[[0,"みんな","皆"]],"友達を呼んで一緒に遊びました。":[[0,"友達","友だち"]],"会社に着いて友達に電話した。":[[6,"友達","友だち"]],"今日は五時に帰ります。":[[3,"五時","5時"]],"入口で友達を待ちます。":[[0,"入口","入り口"],[3,"友達","友だち"]],"水をたくさん飲みます。":[[2,"たくさん","沢山"]],"休みの日も七時に起きます。":[[5,"七時","7時"]],"朝八時に家を出ます。":[[1,"八時","8時"]],"子どもの服を棚に入れます。":[[0,"子ども","こども"],[0,"子ども","子供"]],"駅前でよく買い物をします。":[[5,"買い物","買物"]],"明日、駅で友達と待ち合わせをします。":[[5,"友達","友だち"]],"授業の後で友達と練習します。":[[5,"友達","友だち"]],"私は昨日日本に来ました。":[[0,"私","わたし"]],"パーティーに誰が来ましたか。":[[6,"誰","だれ"]],"この店には子どもの靴があります。":[[5,"子ども","こども"],[5,"子ども","子供"]],"一つ質問があります。":[[0,"一つ","1つ"]],"京都にお寺がたくさんあります。":[[6,"たくさん","沢山"]],"私には好きな歌があります。":[[0,"私","わたし"]],"私には日本人の友達がいます。":[[0,"私","わたし"],[7,"友達","友だち"]],"店には店員が二人います。":[[6,"二人","2人"]],"兄が一人います。":[[2,"一人","1人"]],"あそこに誰かいる。":[[4,"誰","だれ"]],"あの山に馬がたくさんいます。":[[6,"たくさん","沢山"]],"冷蔵庫の中に卵が三つあります。":[[8,"三つ","3つ"]],"ポケットに百円玉が一枚あった。":[[5,"百円","100円"],[9,"一枚","1枚"]],"トイレは二階にあります。":[[4,"二階","2階"]],"私の眼鏡は机の上にありました。":[[0,"私","わたし"]],"私の家は海の近くにあります。":[[0,"私","わたし"]],"私たちは駅の前にいます。":[[0,"私","わたし"]],"子供たちは学校の門の前にいました。":[[0,"子供","子ども"]],"友達は今ホテルにいます。":[[0,"友達","友だち"]],"私は小さい家に住んでいます。":[[0,"私","わたし"]],"庭にきれいな花が咲いています。":[[2,"きれい","綺麗"]],"私は本を読むのが好きです。":[[0,"私","わたし"]],"みんなで歌を歌うのが好きです。":[[0,"みんな","皆"]],"私は知らない町を歩くのが好きだ。":[[0,"私","わたし"]],"私は子どもと遊ぶのが好きだ。":[[0,"私","わたし"],[2,"子ども","こども"],[2,"子ども","子供"]],"友達とテニスをするのが好きです。":[[0,"友達","友だち"]],"私は朝早く起きるのが嫌いです。":[[0,"私","わたし"]],"子どものころ、野菜を食べるのが嫌いでした。":[[0,"子ども","こども"],[0,"子ども","子供"]],"私は人の前で話すのが嫌いです。":[[0,"私","わたし"]],"私は皿を洗うのが嫌いだ。":[[0,"私","わたし"]],"私は夜のバスに乗るのが嫌いです。":[[0,"私","わたし"]],"私は荷物をまとめるのが嫌いだ。":[[0,"私","わたし"]],"ご飯を作るのは父です。":[[0,"ご飯","ごはん"]],"毎日家を出るのは七時です。":[[8,"七時","7時"]],"桜が咲くのは四月ごろです。":[[6,"四月","4月"]],"私は猫が好きです。":[[0,"私","わたし"]],"私は秋が一番好きです。":[[0,"私","わたし"]],"子どものころは漫画が好きでした。":[[0,"子ども","こども"],[0,"子ども","子供"]],"私は海の音が好きです。":[[0,"私","わたし"]],"子どもは赤い服が好きです。":[[0,"子ども","こども"],[0,"子ども","子供"]],"みんなあの先生が好きです。":[[0,"みんな","皆"]],"友達は写真が上手です。":[[0,"友達","友だち"]],"私はテニスが下手です。":[[0,"私","わたし"]],"私は歌がとても下手です。":[[0,"私","わたし"]],"私は字が下手だ。":[[0,"私","わたし"]],"私は説明が少し下手です。":[[0,"私","わたし"]],"私は片づけが下手です。":[[0,"私","わたし"]],"私は料理がまだ下手です。":[[0,"私","わたし"]],"私はダンスが下手だ。":[[0,"私","わたし"]],"私はうそが下手だ。":[[0,"私","わたし"]],"一人で料理ができますか。":[[0,"一人","1人"]],"私はピアノができます。":[[0,"私","わたし"]],"弟は一人で洗濯ができます。":[[2,"一人","1人"]],"弟は一人で買い物ができます。":[[2,"一人","1人"],[5,"買い物","買物"]],"妹は勉強がよくできます。":[[2,"勉強","べんきょう"]],"朝ご飯を食べて、家を出ます。":[[1,"ご飯","ごはん"]],"友達と会って、図書館へ行きます。":[[0,"友達","友だち"]],"子供たちが学校で遊んでいます。":[[0,"子供","子ども"]],"今夕ご飯を作っています。":[[2,"ご飯","ごはん"]],"プールで子どもが泳いでいます。":[[4,"子ども","こども"],[4,"子ども","子供"]],"隣の部屋で誰かが歌っています。":[[5,"誰","だれ"]],"壁の時計が三時で止まっています。":[[5,"三時","3時"]],"週に一度日本語を習っています。":[[2,"一度","1度"]],"日本へ行く前に少し日本語を勉強しました。":[[13,"勉強","べんきょう"]],"仕事の前に机をきれいにします。":[[7,"きれい","綺麗"]],"ご飯を食べた後で散歩します。":[[0,"ご飯","ごはん"]],"仕事の後で友達に会います。":[[5,"友達","友だち"]],"洗濯をした後で買い物に行きました。":[[7,"買い物","買物"]],"子どものとき、よく川で泳ぎました。":[[0,"子ども","こども"],[0,"子ども","子供"]],"暑いときは水をたくさん飲みます。":[[7,"たくさん","沢山"]],"このパンは柔らかくておいしいです。":[[10,"おいし","美味し"]],"海は青くてきれいでした。":[[5,"きれい","綺麗"]],"あの犬は小さくてかわいいです。":[[8,"かわい","可愛"]],"姉は大学生で、二十歳です。":[[7,"二十歳","20歳"]],"台所はきれいで広いです。":[[3,"きれい","綺麗"]],"子どもたちは走ったり、ボールを投げたりしています。":[[0,"子ども","こども"],[0,"子ども","子供"]],"友達と歌ったり、踊ったりしました。":[[0,"友達","友だち"]],"授業の後は宿題をしたり、友達と話したりします。":[[12,"友達","友だち"]],"朝ご飯を食べないで学校へ行きました。":[[1,"ご飯","ごはん"]],"傘を持たないで出かけました。":[[7,"出かけ","出掛け"]],"試験の前の夜は寝ないで勉強しました。":[[11,"勉強","べんきょう"]],"友達に会えなくて残念でした。":[[0,"友達","友だち"]],"時間がなくて昼ご飯を食べませんでした。":[[7,"ご飯","ごはん"]],"彼は働きながら大学で勉強しています。":[[10,"勉強","べんきょう"]],"海は青いです。そして、とてもきれいです。":[[14,"きれい","綺麗"]],"彼は先生です。そして、私の父でもあります。":[[11,"私","わたし"]],"昼は店で働きます。そして、夜は勉強します。":[[15,"勉強","べんきょう"]],"顔を洗います。それから、朝ご飯を食べます。":[[13,"ご飯","ごはん"]],"会議が終わった。それから、みんなで昼ご飯を食べた。":[[13,"みんな","皆"],[18,"ご飯","ごはん"]],"授業が終わった。それから、友達と図書館へ行った。":[[13,"友達","友だち"]],"明日は試験なので、今夜は勉強します。":[[12,"勉強","べんきょう"]],"ここは静かなので、よく勉強できます。":[[11,"勉強","べんきょう"]],"朝ご飯を食べなかった。だから、お腹がすいた。":[[1,"ご飯","ごはん"]],"私は猫が好きです。だから、猫の写真をよく撮ります。":[[0,"私","わたし"]],"弟はまだ小さい。だから、一人では行けない。":[[12,"一人","1人"]],"電話をしましたが、誰も出ませんでした。":[[9,"誰","だれ"]],"今日は寒いけど、空がきれいだ。":[[10,"きれい","綺麗"]],"日本語は難しいけれども、勉強は楽しいです。":[[12,"勉強","べんきょう"]],"このお菓子はきれいですけれども、おいしくないです。":[[6,"きれい","綺麗"],[16,"おいし","美味し"]],"冬は寒かったけれども、雪がきれいでした。":[[13,"きれい","綺麗"]],"友達を呼びましたけれども、来ませんでした。":[[0,"友達","友だち"]],"おいしいです。でも、少し高いですね。":[[0,"おいし","美味し"]],"友達を待ちました。でも、来ませんでした。":[[0,"友達","友だち"]],"相手は強かった。しかし、私たちは勝った。":[[12,"私","わたし"]],"この町は小さい。しかし、学校が五つある。":[[15,"五つ","5つ"]],"この家は古い。しかし、中はとてもきれいだ。":[[16,"きれい","綺麗"]],"本の十ページを開いてください。":[[2,"十ページ","10ページ"]],"もう一度ゆっくり言ってください。":[[2,"一度","1度"]],"バスに一人ずつ乗ってください。":[[3,"一人","1人"]],"私の部屋に今は入らないでください。":[[0,"私","わたし"]],"試験中は友達と話してはいけません。":[[4,"友達","友だち"]],"ご飯の前にお菓子を食べちゃいけないよ。":[[0,"ご飯","ごはん"]],"友達の答えを見ちゃいけないよ。":[[0,"友達","友だち"]],"飲み物は自分で持ってこなくてもいいですよ。":[[0,"飲み物","飲みもの"]],"子どもはお金を払わなくてもいいです。":[[0,"子ども","こども"],[0,"子ども","子供"]],"九時までに会社に着かなければなりません。":[[0,"九時","9時"]],"今夜は自分でご飯を作らなくてはいけない。":[[6,"ご飯","ごはん"]],"みんなで場所を決めなくてはいけません。":[[0,"みんな","皆"]],"八時までに学校へ行かないといけない。":[[0,"八時","8時"]],"明日は六時に起きないといけない。":[[3,"六時","6時"]],"あと三つ漢字を覚えなきゃ。":[[2,"三つ","3つ"]],"友達に時間を教えなくちゃ。":[[0,"友達","友だち"]],"犬にご飯をやらなくちゃ。":[[2,"ご飯","ごはん"]],"もっと漢字を勉強したいです。":[[6,"勉強","べんきょう"]],"一人では山に登りたくない。":[[0,"一人","1人"]],"今は誰とも話したくない。":[[2,"誰","だれ"]],"冷たい水が一杯ほしいです。":[[5,"一杯","1杯"]],"子どものころは犬がほしかった。":[[0,"子ども","こども"],[0,"子ども","子供"]],"みんなで部屋を掃除しましょう。":[[0,"みんな","皆"]],"もう一度声に出して読みましょう。":[[2,"一度","1度"]],"その荷物を私が持ちましょうか。":[[5,"私","わたし"]],"この紙を私がコピーしましょうか。":[[4,"私","わたし"]],"タクシーを一台呼びましょうか。":[[5,"一台","1台"]],"温かいお茶を一杯入れましょうか。":[[6,"一杯","1杯"]],"お二人の写真を私が撮りましょうか。":[[1,"二人","2人"],[7,"私","わたし"]],"この漢字の読み方をもう一度説明しましょうか。":[[11,"一度","1度"]],"プレゼントをきれいに包みましょうか。":[[6,"きれい","綺麗"]],"お皿は私が洗いましょうか。":[[3,"私","わたし"]],"一緒に昼ご飯を食べませんか。":[[4,"ご飯","ごはん"]],"授業の後、図書館で勉強しませんか。":[[9,"勉強","べんきょう"]],"二人でケーキを作りませんか。":[[0,"二人","2人"]],"明日の時間をもう一度聞いたほうがいい。":[[8,"一度","1度"]],"出かける前に鍵をかけたほうがいいです。":[[0,"出かけ","出掛け"]],"買う前に一度着てみたほうがいいです。":[[4,"一度","1度"]],"妹は私より背が高いです。":[[2,"私","わたし"]],"私はコーヒーより日本茶をよく飲みます。":[[0,"私","わたし"]],"赤より青のほうがきれいです。":[[8,"きれい","綺麗"]],"一週間の中で月曜日が一番忙しいです。":[[0,"一週間","1週間"]],"一年の中で何月が一番寒いですか。":[[0,"一年","1年"]],"このクラスの中で誰が一番背が高いですか。":[[8,"誰","だれ"]],"友達と話して気持ちが軽くなった。":[[0,"友達","友だち"]],"弟は来月六歳になります。":[[4,"六歳","6歳"]],"四月から私も大学生になります。":[[0,"四月","4月"],[4,"私","わたし"]],"ズボンを三センチ短くしてください。":[[4,"三センチ","3センチ"]],"昼休みを十分長くしました。":[[4,"十分","10分"]],"昼ご飯はカレーにします。":[[1,"ご飯","ごはん"]],"私は温かいお茶にします。":[[0,"私","わたし"]],"会う時間は九時にしましょう。":[[5,"九時","9時"]],"部屋は二階にします。":[[3,"二階","2階"]],"このかばんは私には高すぎます。":[[2,"かばん","鞄"],[6,"私","わたし"]],"この部屋は一人には広すぎる。":[[5,"一人","1人"]],"この本は私には難しすぎます。":[[4,"私","わたし"]],"私は五十メートル泳ぐことができます。":[[0,"私","わたし"],[2,"五十メートル","50メートル"]],"図書館で本を十冊まで借りることができます。":[[6,"十冊","10冊"]],"家でも一人で練習することができます。":[[3,"一人","1人"]],"ここで朝ご飯を食べることができます。":[[4,"ご飯","ごはん"]],"私はあまりお酒を飲みません。":[[0,"私","わたし"]],"日曜日はあまり出かけません。":[[7,"出かけ","出掛け"]],"私はスポーツがあまり好きではありません。":[[0,"私","わたし"]],"友達から全然連絡が来ない。":[[0,"友達","友だち"]],"私は英語が全然話せません。":[[0,"私","わたし"]],"子どもはもう寝た。":[[0,"子ども","こども"],[0,"子ども","子供"]],"もう一度言ってください。":[[2,"一度","1度"]],"水をもう一杯お願いします。":[[4,"一杯","1杯"]],"これをもう二つください。":[[5,"二つ","2つ"]],"公園をもう一周走ろう。":[[5,"一周","1周"]],"あともう五分待ちましょう。":[[4,"五分","5分"]],"ここにもう一泊したいです。":[[5,"一泊","1泊"]],"椅子をもう一つ持ってきてください。":[[5,"一つ","1つ"]],"もう一枚写真を撮りませんか。":[[2,"一枚","1枚"]],"パンをもう一つ食べてもいいですか。":[[5,"一つ","1つ"]],"あの子はまだ教室で勉強しています。":[[9,"勉強","べんきょう"]],"京都にまだ友達がいます。":[[5,"友達","友だち"]],"朝ご飯をまだ食べていません。":[[1,"ご飯","ごはん"]],"それを一つください。":[[3,"一つ","1つ"]],"それは私の時計です。":[[3,"私","わたし"]],"この本は誰のですか。":[[4,"誰","だれ"]],"そのボタンを一度押してください。":[[6,"一度","1度"]],"ここで昼ご飯を食べましょう。":[[4,"ご飯","ごはん"]],"ここから駅まで十分です。":[[7,"十分","10分"]],"私の家はあそこです。":[[0,"私","わたし"]],"こちらは私の先生の山田さんです。":[[4,"私","わたし"]],"受付はどちらですか。":[[0,"受付","受け付け"]],"私もそう思います。":[[0,"私","わたし"]],"私もいつかああなりたい。":[[0,"私","わたし"]],"りんごをこう切ります。":[[0,"りんご","林檎"]],"誰が家に来ましたか。":[[0,"誰","だれ"]],"駅まで誰と行きますか。":[[3,"誰","だれ"]],"誰に英語を習っていますか。":[[0,"誰","だれ"]],"今日は何を勉強しますか。":[[5,"勉強","べんきょう"]],"なぜ日本語を勉強するのですか。":[[6,"勉強","べんきょう"]],"どうして朝ご飯を食べなかったの？":[[5,"ご飯","ごはん"]],"玄関に誰かいますよ。":[[3,"誰","だれ"]],"誰か窓を開けてください。":[[0,"誰","だれ"]],"誰かが庭で話しています。":[[0,"誰","だれ"]],"教室には誰もいません。":[[4,"誰","だれ"]],"誰にもこのことを話しません。":[[0,"誰","だれ"]],"昨日は誰も来なかった。":[[3,"誰","だれ"]],"私の質問に誰も答えませんでした。":[[0,"私","わたし"],[5,"誰","だれ"]],"りんごはいくつ要りますか。":[[0,"りんご","林檎"]],"この部屋は一泊いくらですか。":[[5,"一泊","1泊"]],"木にりんごがいくつありますか。":[[2,"りんご","林檎"]],"雑誌を二冊買いました。":[[3,"二冊","2冊"]],"家にテレビが一台あります。":[[6,"一台","1台"]],"うどんを二つお願いします。":[[4,"二つ","2つ"]],"留学生が三人来ました。":[[4,"三人","3人"]],"はがきを五枚送りました。":[[4,"五枚","5枚"]],"池に魚が六匹います。":[[4,"六匹","6匹"]],"卵を三個割ります。":[[2,"三個","3個"]],"靴下を二足選びました。":[[3,"二足","2足"]],"お茶を一杯飲みたいです。":[[3,"一杯","1杯"]],"プールで三十分泳ぎました。":[[4,"三十分","30分"]],"一人二枚ずつ取ってください。":[[0,"一人","1人"],[2,"二枚","2枚"]],"毎日漢字を五つずつ覚えます。":[[5,"五つ","5つ"]],"子供にりんごを一つずつあげました。":[[0,"子供","子ども"],[3,"りんご","林檎"],[7,"一つ","1つ"]],"毎月千円ずつお金をためています。":[[2,"千円","1000円"]],"一人ずつ中に入ってください。":[[0,"一人","1人"]],"赤と青を三本ずつください。":[[4,"三本","3本"]],"一日に手紙を十通ずつ書きます。":[[0,"一日","1日"],[6,"十通","10通"]],"毎朝十分ずつ走っています。":[[2,"十分","10分"]],"猫に魚を一匹ずつやりました。":[[4,"一匹","1匹"]],"一日中図書館で勉強していました。":[[7,"勉強","べんきょう"]],"昨日は一日中子どもと遊びました。":[[6,"子ども","こども"],[6,"子ども","子供"]],"友達と一晩中話しました。":[[0,"友達","友だち"]],"この曲なら私も歌える。":[[5,"私","わたし"]],"最後にみんなで歌おう。":[[3,"みんな","皆"]],"二人で机を運ぼう。":[[0,"二人","2人"]],"冷たい水を一杯飲もう。":[[5,"一杯","1杯"]],"みんなでいい方法を探そう。":[[0,"みんな","皆"]],"私の案が会議で選ばれた。":[[0,"私","わたし"]],"私のジュースを兄に飲まれた。":[[0,"私","わたし"]],"帰国の日に友達に見送られた。":[[5,"友達","友だち"]],"母は子どもに手を洗わせた。":[[2,"子ども","こども"],[2,"子ども","子供"]],"先生はみんなを一周走らせた。":[[3,"みんな","皆"],[7,"一周","1周"]],"長い間友達を待たせた。":[[3,"友達","友だち"]],"父は私に米を炊かせた。":[[2,"私","わたし"]],"駅員は乗客を一列に並ばせた。":[[6,"一列","1列"]],"最後の一曲だ、みんなで歌え！":[[3,"一曲","1曲"],[7,"みんな","皆"]],"目覚ましなしで六時に起きられる。":[[7,"六時","6時"]],"明日は五時に起きよう。":[[3,"五時","5時"]],"二つの値段を比べよう。":[[0,"二つ","2つ"]],"私のケーキは弟に食べられた。":[[0,"私","わたし"]],"子どもは母親に抱きしめられた。":[[0,"子ども","こども"],[0,"子ども","子供"]],"子どもに時計を見させた。":[[0,"子ども","こども"],[0,"子ども","子供"]],"私は彼に好きな席を決めさせた。":[[0,"私","わたし"]],"父は私に荷物を預けさせた。":[[2,"私","わたし"]],"スマホから切符を予約できる。":[[10,"できる","出来る"]],"この部屋で静かに勉強できます。":[[8,"勉強","べんきょう"]],"家からも会議に参加できる。":[[9,"できる","出来る"]],"一人でも安心して旅行できます。":[[0,"一人","1人"]],"チャットですぐに連絡できる。":[[10,"できる","出来る"]],"ここでは昼も食事できる。":[[8,"できる","出来る"]],"この公園では誰でも運動できます。":[[6,"誰","だれ"]],"京都で一晩宿泊しよう。":[[3,"一晩","1晩"]],"試合の前に十分準備しよう。":[[5,"十分","じゅうぶん"]],"今夜はみんなで外食しよう。":[[3,"みんな","皆"]],"私の小説が英語に翻訳された。":[[0,"私","わたし"]],"私は友達の結婚式に招待された。":[[0,"私","わたし"],[2,"友達","友だち"]],"私の荷物は別の町に配達された。":[[0,"私","わたし"]],"課長は私に結果を報告させた。":[[3,"私","わたし"]],"母は子どもに部屋を掃除させた。":[[2,"子ども","こども"],[2,"子ども","子供"]],"あきらめずにもっと勉強しろ！":[[9,"勉強","べんきょう"]],"金曜日なら一人で食べに来られる。":[[5,"一人","1人"]],"明日は誰よりも早く来よう。":[[3,"誰","だれ"]],"次はみんなを連れて来よう。":[[2,"みんな","皆"]],"セールが始まったらもう一度来よう。":[[11,"一度","1度"]],"本番の前にもう一度下見に来よう。":[[7,"一度","1度"]],"試験の前に友達に来られて、勉強できなかった。":[[5,"友達","友だち"],[13,"勉強","べんきょう"]],"熱があるのに友達に来られて、休めなかった。":[[6,"友達","友だち"]],"医者は私を次の日も来させた。":[[3,"私","わたし"]],"コーチはみんなを一時間早く来させた。":[[4,"みんな","皆"],[8,"一時間","1時間"]],"ご飯だぞ、早く来い！":[[0,"ご飯","ごはん"]],"コーチに十キロ走らされた。":[[4,"十キロ","10キロ"]],"友達に怖い映画を見させられた。":[[0,"友達","友だち"]],"みんなの前で一人で歌わされた。":[[0,"みんな","皆"],[6,"一人","1人"]],"このことは誰にも話すな！":[[5,"誰","だれ"]],"もう九時だから寝なさい。":[[2,"九時","9時"]],"友達にきちんと謝りなさい。":[[0,"友達","友だち"]],"休みには一人で温泉に行くつもりです。":[[4,"一人","1人"]],"電車は十時に着く予定です。":[[3,"十時","10時"]],"三日目は奈良を回る予定です。":[[0,"三日","3日"]],"新しい店は四月に開く予定です。":[[5,"四月","4月"]],"公演は九時に終わる予定です。":[[3,"九時","9時"]],"今夜は十時からシステムを止める予定です。":[[3,"十時","10時"]],"私から先に説明しようと思います。":[[0,"私","わたし"]],"帰国前に友達を家に招こうと思っています。":[[4,"友達","友だち"]],"四月から大阪で働くことになりました。":[[0,"四月","4月"]],"旅行の日程が変わって、一泊することになった。":[[11,"一泊","1泊"]],"明日から一週間入院することになりました。":[[4,"一週間","1週間"]],"急に私が司会をすることになった。":[[2,"私","わたし"]],"来年新しい駅ができることになっています。":[[7,"できる","出来る"]],"この寮では夜十時に門を閉めることになっている。":[[6,"十時","10時"]],"面会は受付で名前を書くことになっています。":[[3,"受付","受け付け"]],"出発の十五分前に集まることになっています。":[[3,"十五分","15分"]],"ごみは朝八時までに出すことになっています。":[[4,"八時","8時"]],"毎月一万円ずつ貯金することにしている。":[[2,"一万円","10000円"]],"寝る前に十ページ読むことにしている。":[[4,"十ページ","10ページ"]],"人の秘密は誰にも話さないことにしている。":[[5,"誰","だれ"]],"混む時間を避けて出かけるようにします。":[[8,"出かけ","出掛け"]],"忙しくても友達に連絡するようにしている。":[[5,"友達","友だち"]],"出かける前に窓を確かめるようにしている。":[[0,"出かけ","出掛け"]],"練習して百メートル泳げるようになった。":[[4,"百メートル","100メートル"]],"妹は一人で靴が履けるようになった。":[[2,"一人","1人"]],"友達の自転車を直してあげた。":[[0,"友達","友だち"]],"友達に席を取ってもらった。":[[0,"友達","友だち"]],"友達が傘を貸してくれた。":[[0,"友達","友だち"]],"先生が私の名前を覚えてくれていた。":[[3,"私","わたし"]],"先生が私のために一曲弾いてくださった。":[[3,"私","わたし"],[8,"一曲","1曲"]],"先生にもう一度説明してほしい。":[[5,"一度","1度"]],"みんなに意見を出してほしい。":[[0,"みんな","皆"]],"子どもには元気に育ってほしい。":[[0,"子ども","こども"],[0,"子ども","子供"]],"この話は誰にも言わないでほしい。":[[4,"誰","だれ"]],"私の机を勝手に触らないでほしい。":[[0,"私","わたし"]],"子どもの前でけんかをしないでほしい。":[[0,"子ども","こども"],[0,"子ども","子供"]],"一日自由な時間があったら、京都を歩きたい。":[[0,"一日","1日"]],"薬を飲んでも熱が下がらなかったら、もう一度来てください。":[[19,"一度","1度"]],"私が店長だったら、朝も店を開けます。":[[0,"私","わたし"]],"猫が一匹飼えたら、何と名付ける？":[[2,"一匹","1匹"]],"教室に入ったら、誰もいなかった。":[[8,"誰","だれ"]],"卵を二つ割ったら、よく混ぜてください。":[[2,"二つ","2つ"]],"久しぶりに電話をしたら、友達はもう大阪に住んでいた。":[[12,"友達","友だち"]],"少し塩を入れれば、もっとおいしくなる。":[[12,"おいし","美味し"]],"月に一万円ずつ貯めれば、一年で十二万円になる。":[[2,"一万円","10000円"],[12,"一年","1年"],[15,"十二万円","120000円"]],"今から始めれば、五時までに終わります。":[[8,"五時","5時"]],"このペースで走れば、一時間で着ける。":[[10,"一時間","1時間"]],"辛くなければ、子どもも食べられる。":[[7,"子ども","こども"],[7,"子ども","子供"]],"そんなに忙しいなら、私が代わります。":[[10,"私","わたし"]],"一人で住むなら、この広さで十分です。":[[0,"一人","1人"],[13,"十分","じゅうぶん"]],"牛乳を温めると、表面に薄い膜ができる。":[[15,"できる","出来る"]],"私が家に帰ると、犬が玄関まで走ってくる。":[[0,"私","わたし"]],"暗証番号を三回間違えると、カードが使えなくなります。":[[5,"三回","3回"]],"冷めてもこのスープはおいしい。":[[10,"おいし","美味し"]],"一晩寝ても、疲れが取れなかった。":[[0,"一晩","1晩"]],"雨でも子どもは外で遊びたがる。":[[3,"子ども","こども"],[3,"子ども","子供"]],"一人でも旅行は楽しめます。":[[0,"一人","1人"]],"一度上司と話したらどうですか？":[[0,"一度","1度"]],"買う前に一度着てみたらどう？":[[4,"一度","1度"]],"この書類は誰に渡したらいいですか？":[[5,"誰","だれ"]],"週末はきれいに晴れるといいね。":[[3,"きれい","綺麗"]],"娘に友達ができるといいな。":[[2,"友達","友だち"],[5,"できる","出来る"]],"一本早い電車に乗ればよかった。":[[0,"一本","1本"]],"色もきれいだし、これにします。":[[2,"きれい","綺麗"]],"約束は守るし、人にも優しいし、信頼できる。":[[17,"できる","出来る"]],"明日は試験だし、まだ不安なので、もう少し勉強する。":[[20,"勉強","べんきょう"]],"色がきれいだ。それに、安い。":[[2,"きれい","綺麗"]],"意見は違う。それでも、いい友達だ。":[[13,"友達","友だち"]],"あんなに勉強したのに、不合格だった。":[[4,"勉強","べんきょう"]],"半額なのに、誰も買わない。":[[6,"誰","だれ"]],"留学するために、日本語を勉強している。":[[12,"勉強","べんきょう"]],"友達を迎えるために、駅へ行った。":[[0,"友達","友だち"]],"子どもが届くように、低い所に置いた。":[[0,"子ども","こども"],[0,"子ども","子供"]],"皆が分かるように、図を描いた。":[[0,"皆","みんな"]],"駅まで行くのに十分かかる。":[[7,"十分","10分"]],"だめでも一度頼んでみよう。":[[4,"一度","1度"]],"後で食べるから私の分は残しておいて。":[[7,"私","わたし"]],"今は彼を一人にしておこう。":[[4,"一人","1人"]],"飲み物は冷蔵庫で冷やしとくよ。":[[0,"飲み物","飲みもの"]],"集合場所はみんなに伝えといたよ。":[[5,"みんな","皆"]],"切符は私が買っとくね。":[[3,"私","わたし"]],"牛乳を一本買っといて。":[[3,"一本","1本"]],"あと一周、一気に走ってしまおう。":[[2,"一周","1周"]],"弟のプリン、私が食べちゃった。":[[6,"私","わたし"]],"漫画を一晩で読んじゃった。":[[3,"一晩","1晩"]],"あの話、もうみんなに言っちゃった。":[[6,"みんな","皆"]],"入り口に地図が貼ってあります。":[[0,"入り口","入口"]],"子どもたちはこれから多くのことを覚えていく。":[[0,"子ども","こども"],[0,"子ども","子供"]],"今日は昼ご飯を食べていく。":[[4,"ご飯","ごはん"]],"父はかばんを持って会社へ出ていった。":[[2,"かばん","鞄"]],"子犬が私の方へ走ってきた。":[[3,"私","わたし"]],"友達が弟を連れてきた。":[[0,"友達","友だち"]],"駅の前で友達が待っていた。":[[4,"友達","友だち"]],"今日はまだ朝ご飯を食べていない。":[[6,"ご飯","ごはん"]],"料理をたくさん残してすみません。":[[3,"たくさん","沢山"]],"誰もけがをしなくてよかった。":[[0,"誰","だれ"]],"二人はいつもけんかをしてばかりいる。":[[0,"二人","2人"]],"二、三日で熱は下がるでしょう。":[[2,"三日","3日"]],"この量なら二人で十分でしょう。":[[5,"二人","2人"],[8,"十分","じゅうぶん"]],"もう子どもたちは寝ただろう。":[[2,"子ども","こども"],[2,"子ども","子供"]],"ここにもいつか駅ができるだろう。":[[9,"できる","出来る"]],"こんなにたくさんは食べられないだろう。":[[4,"たくさん","沢山"]],"答えが二つあるかもしれない。":[[3,"二つ","2つ"]],"このカレーは子どもには辛いかもしれない。":[[6,"子ども","こども"],[6,"子ども","子供"]],"昨日説明したから、みんな分かるはずだ。":[[9,"みんな","皆"]],"今朝入れたから、かばんにあるはずだ。":[[8,"かばん","鞄"]],"もう四月だ。今は暖かいはずだ。":[[2,"四月","4月"]],"切符には三時とある。もう始まるはずだ。":[[4,"三時","3時"]],"鍵は私が持っている。彼が入れるはずがない。":[[2,"私","わたし"]],"まだ誰にも言っていない。彼が知っているはずがない。":[[2,"誰","だれ"]],"百円しかない。そのかばんが買えるはずがない。":[[0,"百円","100円"],[9,"かばん","鞄"]],"このケーキ、本当においしそうですね。":[[9,"おいし","美味し"]],"あと一点がどうしても取れそうにない。":[[2,"一点","1点"]],"この机は重くて一人では動かせそうにない。":[[7,"一人","1人"]],"友達によるとここのパンはおいしいそうだ。":[[0,"友達","友だち"],[12,"おいし","美味し"]],"新聞によると来年橋ができるそうです。":[[10,"できる","出来る"]],"みんな困った顔だ。問題が難しいようだ。":[[0,"みんな","皆"]],"犬が元気に走っている。もう大丈夫なようだ。":[[13,"大丈夫","だいじょうぶ"]],"隣から物音がする。誰かいるみたいだ。":[[9,"誰","だれ"]],"二人はずいぶん仲がいいみたいだ。":[[0,"二人","2人"]],"あれ、私たち乗り過ごしたみたい。":[[3,"私","わたし"]],"みんな帰ったね。今日は休みみたいだ。":[[0,"みんな","皆"]],"駅前に映画館ができるらしい。":[[7,"できる","出来る"]],"子どもらしい素直な質問だ。":[[0,"子ども","こども"],[0,"子ども","子供"]],"また二階で足音がする。":[[2,"二階","2階"]],"あれだけ勉強したんだ。きっと受かるよ。":[[4,"勉強","べんきょう"]],"ここは秋もきっときれいだろう。":[[8,"きれい","綺麗"]],"私の趣味は絵本を集めることです。":[[0,"私","わたし"]],"一人で旅行することが夢だ。":[[0,"一人","1人"]],"彼が私を呼ぶのを聞いた。":[[2,"私","わたし"]],"子どもが歌うのを聞いた。":[[0,"子ども","こども"],[0,"子ども","子供"]],"私が苦手なのは作文です。":[[0,"私","わたし"]],"二人が出会ったのは京都だ。":[[0,"二人","2人"]],"会議で質問したのは私です。":[[9,"私","わたし"]],"一番おいしかったのは焼き魚だ。":[[2,"おいし","美味し"]],"私が降りるのは次の駅です。":[[0,"私","わたし"]],"母が選んだのは青いかばんだ。":[[9,"かばん","鞄"]],"秋の京都はとてもきれいだと思います。":[[8,"きれい","綺麗"]],"塩はもう十分だと思う。":[[4,"十分","じゅうぶん"]],"家に誰かいると思う。":[[2,"誰","だれ"]],"そのかばんはあなたに合うと思います。":[[2,"かばん","鞄"]],"彼女は一人で行きたいと言った。":[[3,"一人","1人"]],"友達は明日も泳ぐと言った。":[[0,"友達","友だち"]],"友人から沖縄の海はきれいだと聞いた。":[[9,"きれい","綺麗"]],"駅前に公園ができると聞いた。":[[6,"できる","出来る"]],"友達からこの映画は短いと聞いた。":[[0,"友達","友だち"]],"この町は水がおいしいと言われている。":[[6,"おいし","美味し"]],"この木は樹齢千年だと言われている。":[[6,"千年","1000年"]],"母と私はよく似ていると言われている。":[[2,"私","わたし"]],"この歌は百年前にできたとされている。":[[4,"百年","100年"]],"この魚は冬が一番おいしいとされている。":[[8,"おいし","美味し"]],"参加できるかどうか今日中に教えてください。":[[2,"できる","出来る"]],"会議に誰が出るか教えてください。":[[3,"誰","だれ"]],"二つのうちどちらが安いか比べてみよう。":[[0,"二つ","2つ"]],"これから会議を始めるところです。":[[7,"始める","はじめる"]],"ちょうどかばんを選んでいるところです。":[[4,"かばん","鞄"]],"友達が今帰ったところだ。":[[0,"友達","友だち"]],"昼ご飯を食べたばかりなのに、もうお腹がすいた。":[[1,"ご飯","ごはん"]],"二人は昨日会ったばかりだ。":[[0,"二人","2人"]],"子どもが寝ている間、本を読んでいた。":[[0,"子ども","こども"],[0,"子ども","子供"]],"友達が話している間、静かに聞いた。":[[0,"友達","友だち"]],"試合の間、みんな立っていた。":[[5,"みんな","皆"]],"買い物の間に、財布を落とした。":[[0,"買い物","買物"]],"朝ご飯を食べないまま家を出た。":[[1,"ご飯","ごはん"]],"けんかしたまま二人は別れた。":[[7,"二人","2人"]],"九時に工場の機械が動き始める。":[[0,"九時","9時"],[11,"始める","はじめる"]],"子どもが自分でご飯を食べ始めた。":[[0,"子ども","こども"],[0,"子ども","子供"],[7,"ご飯","ごはん"]],"ご飯を食べ終わったら、皿を洗おう。":[[0,"ご飯","ごはん"]],"五キロを走り終わると、汗だくだった。":[[0,"五キロ","5キロ"]],"私が話し終わるまで、待ってください。":[[0,"私","わたし"]],"十年も手紙を送り続けた。":[[0,"十年","10年"]],"父は二時間車を運転し続けた。":[[2,"二時間","2時間"]],"道が分からず一時間も歩き続けた。":[[6,"一時間","1時間"]],"それを聞いてみんなが笑い出した。":[[6,"みんな","皆"]],"子どもが寝ているうちに、掃除を済ませた。":[[0,"子ども","こども"],[0,"子ども","子供"]],"声が出るうちに、たくさん歌いたい。":[[8,"たくさん","沢山"]],"電車が来ないうちに、飲み物を買った。":[[10,"飲み物","飲みもの"]],"朝は五分おきにバスが来る。":[[2,"五分","5分"]],"一日おきにプールで泳ぐ。":[[0,"一日","1日"]],"十分おきに写真を一枚撮ります。":[[0,"十分","10分"],[8,"一枚","1枚"]],"二日おきに花に水をやる。":[[0,"二日","2日"]],"百メートルおきに街灯が立っている。":[[0,"百メートル","100メートル"]],"一時間おきに短い休憩を取る。":[[0,"一時間","1時間"]],"バスは二時間おきにホテルを出る。":[[3,"二時間","2時間"]],"一曲おきに短い話を入れた。":[[0,"一曲","1曲"]],"三分おきに鍋の中を見てください。":[[0,"三分","3分"]],"雨の日は一時間おきに空を見る。":[[4,"一時間","1時間"]],"夏は食べ物が腐りやすい。":[[2,"食べ物","食べもの"]],"駅の入り口が奥にあって分かりにくい。":[[2,"入り口","入口"]],"みんなの前では質問がしづらい。":[[0,"みんな","皆"]],"この店は一人では入りづらい。":[[4,"一人","1人"]],"友達への謝り方が分からない。":[[0,"友達","友だち"]],"子どもは注射を嫌がる。":[[0,"子ども","こども"],[0,"子ども","子供"]],"妹は一人で寝るのを寂しがる。":[[2,"一人","1人"]],"子どもはにんじんを食べるのを嫌がる。":[[0,"子ども","こども"],[0,"子ども","子供"]],"彼は一人で仕事をしたがる。":[[2,"一人","1人"]],"祖母は私の歌を聞きたがっている。":[[3,"私","わたし"]],"妹は私の服を着たがる。":[[2,"私","わたし"]],"子どもがお腹を痛がっている。":[[0,"子ども","こども"],[0,"子ども","子供"]],"彼は一人で行くのを嫌がっている。":[[2,"一人","1人"]],"子どもが熱いお茶を嫌がっている。":[[0,"子ども","こども"],[0,"子ども","子供"]],"クラスに一人目立ちたがりがいる。":[[4,"一人","1人"]],"怖がりの私は夜の山に行けない。":[[4,"私","わたし"]],"子どもたちは元気に遊んでいる。":[[0,"子ども","こども"],[0,"子ども","子供"]],"魚をきれいに食べた。":[[2,"きれい","綺麗"]],"時間をもう一度確かめる必要がある。":[[5,"一度","1度"]],"二人でゆっくり話す必要がある。":[[0,"二人","2人"]],"今は一人の時間が必要だ。":[[2,"一人","1人"]],"四月でも雪が降ることがある。":[[0,"四月","4月"]],"財布には百円しかない。":[[4,"百円","100円"]],"漢字は三つしか覚えていない。":[[3,"三つ","3つ"]],"昨日は二時間しか眠れなかった。":[[3,"二時間","2時間"]],"休みは二日しか取れなかった。":[[3,"二日","2日"]],"うちには私しかいない。":[[4,"私","わたし"]],"冷蔵庫の中は飲み物ばかりだ。":[[6,"飲み物","飲みもの"]],"声を聞くだけで誰か分かる。":[[7,"誰","だれ"]],"一度読むだけで覚えられる。":[[0,"一度","1度"]],"千円だけで夕飯が食べられる。":[[0,"千円","1000円"]],"私は兄ほど速く走れない。":[[0,"私","わたし"]],"私は妹ほど歌が上手ではない。":[[0,"私","わたし"]],"私の部屋は兄の部屋ほど広くない。":[[0,"私","わたし"]],"ここで十分ほどお待ちください。":[[3,"十分","10分"]],"教室には三十人ほどいます。":[[4,"三十人","30人"]],"大阪に一週間ほどいた。":[[3,"一週間","1週間"]],"修理に五千円ほどかかった。":[[3,"五千円","5000円"]],"駅まで二キロほどあります。":[[3,"二キロ","2キロ"]],"鍋に水を一杯ほど入れた。":[[4,"一杯","1杯"]],"毎晩十ページほど読みます。":[[2,"十ページ","10ページ"]],"庭に花を十本ほど植えた。":[[4,"十本","10本"]],"会議に五人ほど来た。":[[3,"五人","5人"]],"毎朝三十分ほど走っている。":[[2,"三十分","30分"]],"昼ご飯も食べられないくらい忙しかった。":[[1,"ご飯","ごはん"]],"ほっぺたが落ちるくらいこの桃はおいしい。":[[15,"おいし","美味し"]],"二人で持てるくらいの小さな机です。":[[0,"二人","2人"]],"靴を一度に五足も買った。":[[2,"一度","1度"],[5,"五足","5足"]],"バスを一時間も待った。":[[3,"一時間","1時間"]],"今日は宿題が十ページもある。":[[6,"十ページ","10ページ"]],"弟はご飯を四杯も食べた。":[[2,"ご飯","ごはん"],[5,"四杯","4杯"]],"旅先で写真を千枚も撮った。":[[6,"千枚","1000枚"]],"一日に会議が六回もあった。":[[0,"一日","1日"],[6,"六回","6回"]],"この家には部屋が八つもある。":[[8,"八つ","8つ"]],"毎日十キロも泳ぐ。":[[2,"十キロ","10キロ"]],"昨日は電話で三時間も話した。":[[6,"三時間","3時間"]],"一晩で本を三冊も読んだ。":[[0,"一晩","1晩"],[5,"三冊","3冊"]],"質問に一つも答えられなかった。":[[3,"一つ","1つ"]],"朝から水を一滴も飲んでいない。":[[5,"一滴","1滴"]],"現金は一円も持っていない。":[[3,"一円","1円"]],"約束の場所に一人も来なかった。":[[6,"一人","1人"]],"今月は本を一冊も読まなかった。":[[5,"一冊","1冊"]],"この町には一度も来たことがない。":[[5,"一度","1度"]],"夜は車が一台も通らなかった。":[[4,"一台","1台"]],"今日は一点も取れなかった。":[[3,"一点","1点"]],"今は一分も待てない。":[[2,"一分","1分"]],"この授業は誰でも受けられます。":[[5,"誰","だれ"]],"私は何でも食べられます。":[[0,"私","わたし"]],"ごみ出しとか掃除とかは私の仕事だ。":[[11,"私","わたし"]],"店にはかばんとか靴とかがあるよ。":[[3,"かばん","鞄"]],"休みの日は買い物とか散歩とかをするよ。":[[5,"買い物","買物"]],"スマホなどはかばんに入れてください。":[[6,"かばん","鞄"]],"私以外は全員正解だった。":[[0,"私","わたし"]],"参加は十八歳以上の方に限ります。":[[3,"十八歳","18歳"]],"合格には六十点以上が必要です。":[[4,"六十点","60点"]],"三千円以上買うと袋がもらえます。":[[0,"三千円","3000円"]],"経験が二年以上ある人を探しています。":[[3,"二年","2年"]],"五人以上なら団体割引があります。":[[0,"五人","5人"]],"毎晩七時間以上寝るようにしている。":[[2,"七時間","7時間"]],"三人以上で一つ頼んでください。":[[0,"三人","3人"],[5,"一つ","1つ"]],"毎日一ページ以上読むようにしている。":[[2,"一ページ","1ページ"]],"駅まで歩いて二十分以上かかる。":[[6,"二十分","20分"]],"部屋が二つ以上ある家を探しています。":[[3,"二つ","2つ"]],"予算は一万円以下に抑えたい。":[[3,"一万円","10000円"]],"作文は四百字以下で書いてください。":[[3,"四百字","400字"]],"十度以下で冷蔵してください。":[[0,"十度","10度"]],"この道は時速三十キロ以下で走る。":[[6,"三十キロ","30キロ"]],"十二歳以下の子どもは無料です。":[[0,"十二歳","12歳"],[6,"子ども","こども"],[6,"子ども","子供"]],"画像は一枚五メガバイト以下にしてください。":[[3,"一枚","1枚"]],"荷物は十キロ以下にしてください。":[[3,"十キロ","10キロ"]],"家賃が八万円以下の部屋がいい。":[[3,"八万円","80000円"]],"参加できるのは十五歳以下の子どもです。":[[2,"できる","出来る"],[7,"十五歳","15歳"],[13,"子ども","こども"],[13,"子ども","子供"]],"各グループは四人以下でお願いします。":[[6,"四人","4人"]],"三歳未満の子どもは無料です。":[[0,"三歳","3歳"],[5,"子ども","こども"],[5,"子ども","子供"]],"身長が百二十センチ未満だと乗れません。":[[3,"百二十センチ","120センチ"]],"残高が千円未満になった。":[[3,"千円","1000円"]],"六十点未満の人は追試を受けます。":[[0,"六十点","60点"]],"入社して一年未満の社員です。":[[4,"一年","1年"]],"距離は一キロ未満なので歩きます。":[[3,"一キロ","1キロ"]],"この店では千円未満でも食事ができます。":[[5,"千円","1000円"]],"使える時間は一回一時間未満です。":[[6,"一回","1回"],[8,"一時間","1時間"]],"この部屋の広さは六畳未満だ。":[[8,"六畳","6畳"]],"五百円未満の品物を集めました。":[[0,"五百円","500円"]],"お一人様につき一個まで買えます。":[[1,"一人","1人"],[7,"一個","1個"]],"ここに車を止めると三十分につき百円かかります。":[[9,"三十分","30分"],[15,"百円","100円"]],"一部屋につき鍵を二本お渡しします。":[[8,"二本","2本"]],"学生一人につき一冊配ります。":[[2,"一人","1人"],[7,"一冊","1冊"]],"一件につき二十分ほどかかります。":[[0,"一件","1件"],[5,"二十分","20分"]],"招待券一枚につき二名まで入場できます。":[[3,"一枚","1枚"],[8,"二名","2名"]],"一人につき本は五冊まで借りられます。":[[0,"一人","1人"],[7,"五冊","5冊"]],"一皿につきパンが一つ付きます。":[[0,"一皿","1皿"],[8,"一つ","1つ"]],"千円につき十円戻ります。":[[0,"千円","1000円"],[5,"十円","10円"]],"一日につき写真を十枚送れます。":[[0,"一日","1日"],[8,"十枚","10枚"]],"みんなの好きな色は赤の次に青だった。":[[0,"みんな","皆"]],"家族で父の次に早く起きるのは私だ。":[[14,"私","わたし"]],"先生のようにきれいな字を書きたい。":[[6,"きれい","綺麗"]],"妹みたいな友達がいる。":[[5,"友達","友だち"]],"父は子どもみたいに笑った。":[[2,"子ども","こども"],[2,"子ども","子供"]],"店の前においしそうなケーキが並んでいる。":[[4,"おいし","美味し"]],"棚に丈夫そうなかばんがあった。":[[7,"かばん","鞄"]],"彼はおいしそうにパンを食べた。":[[2,"おいし","美味し"]],"友達が寂しそうに手を振った。":[[0,"友達","友だち"]],"先生は心配そうに私を見た。":[[8,"私","わたし"]],"子どもたちは楽しそうに海で遊んでいた。":[[0,"子ども","こども"],[0,"子ども","子供"]],"家賃について一つ質問があります。":[[6,"一つ","1つ"]],"朝ご飯について皆に聞いた。":[[1,"ご飯","ごはん"],[7,"皆","みんな"]],"試合について二人で話した。":[[6,"二人","2人"]],"彼は誰に対しても親切だ。":[[2,"誰","だれ"]],"彼は私に対して冷たい。":[[2,"私","わたし"]],"私の質問に対して先生はこう答えた。":[[0,"私","わたし"]],"友達として一つ言いたいことがある。":[[0,"友達","友だち"],[5,"一つ","1つ"]],"親として子どもを守りたい。":[[4,"子ども","こども"],[4,"子ども","子供"]],"町の人として何ができるだろう。":[[8,"できる","出来る"]],"私にとって家族が一番大切だ。":[[0,"私","わたし"]],"子どもにとって遊びも勉強だ。":[[0,"子ども","こども"],[0,"子ども","子供"],[10,"勉強","べんきょう"]],"私にとって料理は楽しみです。":[[0,"私","わたし"]],"この町ではりんごからお酒を作る。":[[5,"りんご","林檎"]],"出かける直前に忘れ物に気がついた。":[[0,"出かけ","出掛け"]],"誰も予定の変更に気がつかなかった。":[[0,"誰","だれ"]],"試合が三時に始まった。":[[3,"三時","3時"]],"かばんのひもが切れた。":[[0,"かばん","鞄"]],"私が電源を切った。":[[0,"私","わたし"]],"私たちは会議の日を決めた。":[[0,"私","わたし"]],"私が紙を半分に切った。":[[0,"私","わたし"]],"冷蔵庫で飲み物が冷えている。":[[4,"飲み物","飲みもの"]],"ここに本が一冊落ちている。":[[5,"一冊","1冊"]],"お店に服がきれいに並べてある。":[[5,"きれい","綺麗"]],"私は先生にほめられた。":[[0,"私","わたし"]],"私は仲間に励まされた。":[[0,"私","わたし"]],"私は友達に駅で呼び止められた。":[[0,"私","わたし"],[2,"友達","友だち"]],"私は店の人に名前を聞かれた。":[[0,"私","わたし"]],"この橋は百年前に造られた。":[[4,"百年","100年"]],"友達に途中で帰られて、一人になった。":[[0,"友達","友だち"],[11,"一人","1人"]],"駅で電車に先に行かれて、三十分待った。":[[12,"三十分","30分"]],"母は子どもを公園で遊ばせた。":[[2,"子ども","こども"],[2,"子ども","子供"]],"コーチは子どもたちを少し休ませた。":[[4,"子ども","こども"],[4,"子ども","子供"]],"上司は私を先に帰らせた。":[[3,"私","わたし"]],"私の話がみんなを笑わせた。":[[0,"私","わたし"],[4,"みんな","皆"]],"母は私を駅で待たせた。":[[2,"私","わたし"]],"雨の日は子どもを外に出させない。":[[4,"子ども","こども"],[4,"子ども","子供"]],"先生は私に黒板を消させた。":[[3,"私","わたし"]],"コーチは私に道具を運ばせた。":[[4,"私","わたし"]],"父は私に重い箱を持たせた。":[[2,"私","わたし"]],"母は私に宿を選ばせた。":[[2,"私","わたし"]],"母は子どもにお金を払わせた。":[[2,"子ども","こども"],[2,"子ども","子供"]],"私は先生に廊下に立たされた。":[[0,"私","わたし"]],"私は上司に残業をさせられた。":[[0,"私","わたし"]],"友人に一時間も待たされた。":[[3,"一時間","1時間"]],"みんなの前でピアノを弾かされた。":[[0,"みんな","皆"]],"一度自分で考えさせてください。":[[0,"一度","1度"]],"もう一度試合に出させてください。":[[2,"一度","1度"]],"この曲を私に歌わせてください。":[[4,"私","わたし"]],"今日は私に料理を作らせてください。":[[3,"私","わたし"]],"このかばんを一度持たせてください。":[[2,"かばん","鞄"],[6,"一度","1度"]],"次は私に運転させてください。":[[2,"私","わたし"]],"私たちの写真を撮ってくれませんか？":[[0,"私","わたし"]],"この機械を一度見てくれませんか？":[[5,"一度","1度"]],"漢字の読み方をもう一度教えてもらえませんか？":[[9,"一度","1度"]],"夕方子どもを迎えに行ってもらえませんか？":[[2,"子ども","こども"],[2,"子ども","子供"]],"あと五分だけ待ってもらえませんか？":[[2,"五分","5分"]],"私の話を少し聞いてもらえませんか？":[[0,"私","わたし"]],"領収書を一枚書いていただけませんか？":[[4,"一枚","1枚"]],"水をもう一杯持ってきていただけませんか？":[[4,"一杯","1杯"]],"足元に十分お気をつけください。":[[3,"十分","じゅうぶん"]],"熱いので十分ご注意ください。":[[4,"十分","じゅうぶん"]],"どちらのかばんをご購入になりますか？":[[4,"かばん","鞄"]],"お荷物は私がお持ちします。":[[4,"私","わたし"]],"入り口で皆様をお待ちします。":[[0,"入り口","入口"]],"先生に一つお尋ねします。":[[3,"一つ","1つ"]],"私がお茶をお入れします。":[[0,"私","わたし"]],"私がお名前をお調べします。":[[0,"私","わたし"]],"私がお部屋までご案内します。":[[0,"私","わたし"]],"お金の払い方をもう一度ご説明します。":[[9,"一度","1度"]],"今度の公演にお二人をご招待します。":[[7,"二人","2人"]],"おいしい店を一つご紹介します。":[[0,"おいし","美味し"],[6,"一つ","1つ"]],"私が本日の担当でございます。":[[0,"私","わたし"]],"お会計は全部で二千円でございます。":[[7,"二千円","2000円"]],"会議室は本館の三階でございます。":[[7,"三階","3階"]],"一点ご相談がございます。":[[0,"一点","1点"]],"入り口の右に案内所がございます。":[[0,"入り口","入口"]],"これ、私に似合うかな？":[[3,"私","わたし"]],"あの歌、誰の歌かな？":[[4,"誰","だれ"]],"あの人は誰かしら？":[[4,"誰","だれ"]],"この味で大丈夫かしら？":[[4,"大丈夫","だいじょうぶ"]],"お茶をもう一杯飲むかい？":[[5,"一杯","1杯"]],"一人でここまで走ってきたのかい？":[[0,"一人","1人"]],"やればできるじゃないか。":[[3,"できる","出来る"]],"このパン、おいしいじゃないか。":[[5,"おいし","美味し"]],"京都は私の第二の故郷だと言ってもいい。":[[3,"私","わたし"]],"二人は兄弟のようだと言ってもいい。":[[0,"二人","2人"]],"この値段なら十分安いと言ってもいい。":[[6,"十分","じゅうぶん"]],"駅前でみんなを待ってる。":[[3,"みんな","皆"]],"もうご飯を食べてるの？":[[2,"ご飯","ごはん"]],"これは私の傘じゃない。":[[3,"私","わたし"]],"電話をかけたのは私じゃない。":[[8,"私","わたし"]],"もう一度あんな町に行きたい。":[[2,"一度","1度"]],"私にはそんな難しい問題は解けない。":[[0,"私","わたし"]],"明日はどんな勉強をしますか？":[[6,"勉強","べんきょう"]],"二人はだんだん仲良くなった。":[[0,"二人","2人"]],"娘はだんだん一人でできるようになった。":[[6,"一人","1人"],[9,"できる","出来る"]],"子どもはどんどん大きくなる。":[[0,"子ども","こども"],[0,"子ども","子供"]],"三回目でやっと合格した。":[[0,"三回","3回"]],"一時間待ってやっとバスが来た。":[[0,"一時間","1時間"]],"十年ぶりにやっと友達に会えた。":[[0,"十年","10年"],[8,"友達","友だち"]],"一週間かかってようやく熱が下がった。":[[0,"一週間","1週間"]],"三年かかってようやく新しい橋ができた。":[[0,"三年","3年"]],"けんかの後、二人はようやく仲直りした。":[[6,"二人","2人"]],"日本でぜひ勉強したいです。":[[5,"勉強","べんきょう"]],"一度ぜひお会いしたいです。":[[0,"一度","1度"]],"さっき昼ご飯を食べた。":[[4,"ご飯","ごはん"]],"例えば、朝は誰が料理をしますか？":[[6,"誰","だれ"]],"例えば、二人で店を開くのはどう？":[[4,"二人","2人"]],"宿の近くには店が多い。例えば、本屋が三つもある。":[[18,"三つ","3つ"]],"弟が寝ている間、私は静かに本を読んでいた。":[[8,"私","わたし"]],"授業の間、みんな先生の話を聞いていた。":[[5,"みんな","皆"]],"電車に乗っている間、友達とずっと話していた。":[[10,"友達","友だち"]],"兄が泳いでいる間、私は横で見ていた。":[[9,"私","わたし"]],"私がいない間、犬は玄関で待っていた。":[[0,"私","わたし"]],"友人が旅行している間、私が毎朝庭の花に水をやった。":[[11,"私","わたし"]],"写真展が開かれている間、入口では学生が交代で案内をした。":[[12,"入口","入り口"]],"母が料理をしている間に、私がお皿を並べた。":[[12,"私","わたし"]],"お風呂に入っている間に、電話が二回かかってきた。":[[15,"二回","2回"]],"私がいない間に、誰か来ましたか。":[[0,"私","わたし"],[8,"誰","だれ"]],"ご飯が温かいうちに、一緒に食べよう。":[[0,"ご飯","ごはん"]],"子供が寝ているうちに、仕事を終えたい。":[[0,"子供","子ども"]],"雨が降らないうちに、買い物に行こう。":[[10,"買い物","買物"]],"何度も書くうちに、字がきれいになった。":[[11,"きれい","綺麗"]],"食事の最中に、友達が来た。":[[7,"友達","友だち"]],"買い物の途中で、母に会いました。":[[0,"買い物","買物"]],"一度ここで食べて以来、ずっとこの店が好きだ。":[[0,"一度","1度"]],"卒業して以来、一度もあの先生に会っていない。":[[7,"一度","1度"]],"友達にカメラをもらって以来、毎週末花の写真を撮っている。":[[0,"友達","友だち"]],"手を洗ってからでないと、ご飯は食べられません。":[[12,"ご飯","ごはん"]],"日付を一日間違えて、申し込みに間に合わなくなるところだった。":[[3,"一日","1日"]],"日本に来たばかりの友達を駅まで迎えに行った。":[[9,"友達","友だち"]],"生まれたばかりの猫が三匹いる。":[[10,"三匹","3匹"]],"一週間ぶりに空が晴れた。":[[0,"一週間","1週間"]],"一か月ぶりに家でご飯を作った。":[[0,"一か月","1か月"],[8,"ご飯","ごはん"]],"五年ぶりに友達と泳いだ。":[[0,"五年","5年"],[5,"友達","友だち"]],"十日ぶりにゆっくり寝た。":[[0,"十日","10日"]],"二年ぶりに大学の友達と話した。":[[0,"二年","2年"],[8,"友達","友だち"]],"三か月ぶりに自転車で学校へ行った。":[[0,"三か月","3か月"]],"八年ぶりにふるさとを訪ね、町の変化に驚いた。":[[0,"八年","8年"]],"このチームは十二年ぶりに全国大会で優勝した。":[[6,"十二年","12年"]],"駅前の店の数が五年ぶりに増加に転じた。":[[7,"五年","5年"]],"朝は十分ごとにバスが来ます。":[[2,"十分","10分"]],"一ページ読むごとに、新しい言葉を書く。":[[0,"一ページ","1ページ"]],"一キロ走るごとに、水を少し飲む。":[[0,"一キロ","1キロ"]],"曲が終わるごとに、みんなが手をたたいた。":[[9,"みんな","皆"]],"三十分ごとに、時計を見る。":[[0,"三十分","30分"]],"山を百メートル登るごとに、空気が冷たく感じられた。":[[2,"百メートル","100メートル"]],"一章書き終えるごとに、先生に読んでもらった。":[[0,"一章","1章"]],"製品を十個作るごとに、一つを選んで重さを確認する。":[[3,"十個","10個"],[11,"一つ","1つ"]],"花には一日おきに水をやる。":[[3,"一日","1日"]],"この電車は十五分おきに出ます。":[[5,"十五分","15分"]],"二日おきに、店の前の写真を替えます。":[[0,"二日","2日"]],"道の横に五十メートルおきに木がある。":[[4,"五十メートル","50メートル"]],"月曜日から一日おきに漢字のテストがある。":[[5,"一日","1日"]],"朝は十分おきに少し水を飲む。":[[2,"十分","10分"]],"この本には一ページおきに絵がある。":[[5,"一ページ","1ページ"]],"道の両側に二十メートルおきに小さな明かりがついている。":[[5,"二十メートル","20メートル"]],"夜中も二時間おきに赤ちゃんが目を覚ます。":[[3,"二時間","2時間"]],"花の開く様子を五分おきに撮影し、一つの動画にした。":[[7,"五分","5分"],[16,"一つ","1つ"]],"三月から四月にかけて、大学の近くはにぎやかになる。":[[0,"三月","3月"],[4,"四月","4月"]],"ベルが鳴るとともに、子供たちが走り出した。":[[10,"子供","子ども"]],"音楽が始まるとともに、子供たちが歌い出した。":[[11,"子供","子ども"]],"村の子供は減る一方だ。":[[2,"子供","子ども"]],"子供が成長し、食費は増える一方だ。":[[0,"子供","子ども"]],"姉が教えてくれたおかげで、一人で料理ができた。":[[13,"一人","1人"]],"毎日読んだおかげで、漢字をたくさん覚えた。":[[13,"たくさん","沢山"]],"地域の人が川をきれいにしたおかげで、再び魚が戻ってきた。":[[7,"きれい","綺麗"]],"犬が靴を隠したせいで、出かけるのが遅くなった。":[[11,"出かけ","出掛け"]],"日本語が十分に話せなかったために、希望の仕事に就けなかった。":[[4,"十分","じゅうぶん"]],"電池が切れたために、友達に連絡できなかった。":[[10,"友達","友だち"]],"話し合いによって、二人の誤解が解けた。":[[9,"二人","2人"]],"作業を分けることによって、一人の負担を減らした。":[[13,"一人","1人"]],"靴がないことから、兄はもう出かけたと思った。":[[13,"出かけ","出掛け"]],"かばんがまだあることから、友達は学校にいると思った。":[[0,"かばん","鞄"],[13,"友達","友だち"]],"水のきれいな場所にしか住めない魚がいることから、この川の水質はよいと考えられる。":[[2,"きれい","綺麗"]],"毎日練習した結果、一人で泳げるようになった。":[[9,"一人","1人"]],"漢字を毎日書いた結果、テストで百点を取った。":[[15,"百点","100点"]],"友達と相談した結果、今年は近くの山へ行くことにした。":[[0,"友達","友だち"]],"喜びのあまり、子供は跳び上がった。":[[7,"子供","子ども"]],"合格したいと思うあまり、一日に何冊も参考書を買い込んだ。":[[12,"一日","1日"]],"友達だからこそ、本当のことを話した。":[[0,"友達","友だち"]],"一度失敗したからこそ、次は気をつけたい。":[[0,"一度","1度"]],"新しい仕事だからこそ、一つずつ確かめて進めよう。":[[11,"一つ","1つ"]],"今日は私の誕生日です。というわけで、みんなでケーキを食べましょう。":[[3,"私","わたし"],[18,"みんな","皆"]],"父も母も仕事です。というわけで、今日は私が料理をします。":[[19,"私","わたし"]],"二人の予定が合うのは水曜日だけです。というわけで、水曜に会うことになりました。":[[0,"二人","2人"]],"昨夜は二時間しか寝なかったの？眠いわけだ。":[[3,"二時間","2時間"]],"一箱に六個で四箱。全部で二十四個になるわけだ。":[[0,"一箱","1箱"],[3,"六個","6個"],[6,"四箱","4箱"],[12,"二十四個","24個"]],"子供が寝ていたものだから、小さな声で話したんです。":[[0,"子供","子ども"]],"安かったものだから、つい二つ買ってしまった。":[[12,"二つ","2つ"]],"久しぶりに友達に会ったものだから、つい話し込んでしまった。":[[5,"友達","友だち"]],"教室に入ると、誰もいなかった。":[[7,"誰","だれ"]],"家に戻ると、机の上に一通の手紙が置いてあった。":[[10,"一通","1通"]],"この氷に塩を加えると、表面の温度が下がり始める。":[[20,"始める","はじめる"]],"記録を調べてみると、同じ名前が二度入力されていた。":[[15,"二度","2度"]],"暑ければ暑いほど、水がおいしく感じる。":[[11,"おいし","美味し"]],"ご飯と卵さえあれば、朝ご飯が作れる。":[[0,"ご飯","ごはん"],[11,"ご飯","ごはん"]],"駅にさえ着けば、後は一人で行けます。":[[10,"一人","1人"]],"友達さえ来てくれれば、店を開けられる。":[[0,"友達","友だち"]],"一つだけ食べるとしたら、どれを選びますか。":[[0,"一つ","1つ"]],"日本で勉強するとしたら、何を学びたいですか。":[[3,"勉強","べんきょう"]],"一週間暇だとしたら、何をしますか。":[[0,"一週間","1週間"]],"この町に駅ができるとしたら、どこが便利かな。":[[6,"できる","出来る"]],"一つ百円だとすれば、五つで五百円だ。":[[0,"一つ","1つ"],[2,"百円","100円"],[10,"五つ","5つ"],[13,"五百円","500円"]],"全員来るとすれば、椅子が二つ足りない。":[[12,"二つ","2つ"]],"毎月千円ずつためるとすれば、一年で一万二千円になる。":[[2,"千円","1000円"],[14,"一年","1年"],[17,"一万二千円","12000円"]],"もう家を出たとすれば、あと十分で着くはずだ。":[[13,"十分","10分"]],"全員が五分ずつ発表するとすれば、会議には最低一時間は必要だ。":[[3,"五分","5分"],[22,"一時間","1時間"]],"休む場合は、朝九時までに電話してください。":[[7,"九時","9時"]],"住所に変更がある場合は、一週間以内にお知らせください。":[[12,"一週間","1週間"]],"一人でやらないことには、難しさは分からない。":[[0,"一人","1人"]],"水を入れないことには、ご飯は炊けない。":[[11,"ご飯","ごはん"]],"父が帰らない限り、晩ご飯は始まらない。":[[10,"ご飯","ごはん"]],"学生である限り、毎日勉強したい。":[[10,"勉強","べんきょう"]],"私が知っている限りでは、店は日曜日も開いています。":[[0,"私","わたし"]],"時間がある限り、私も手伝います。":[[8,"私","わたし"]],"私が見た限りでは、店の中には誰もいなかった。":[[0,"私","わたし"],[14,"誰","だれ"]],"記録を調べた限りでは、同じ事故は過去に一度も起きていない。":[[19,"一度","1度"]],"もっと早く勉強を始めればよかった。":[[5,"勉強","べんきょう"]],"一人で抱え込まずに、周りの人に相談すればいいのに。":[[0,"一人","1人"]],"一日しかなかったとしても、海に行きたい。":[[0,"一日","1日"]],"おいしかったとしても、そんなに食べられません。":[[0,"おいし","美味し"]],"全員が賛成したとしても、すぐに実行できるわけではない。":[[17,"できる","出来る"]],"たとえ一人でも、元気に暮らしたい。":[[3,"一人","1人"]],"たとえ忙しくても、家族とご飯を食べたい。":[[12,"ご飯","ごはん"]],"たとえ離れて暮らしても、友達でいたい。":[[12,"友達","友だち"]],"いくら電話しても、誰も出ない。":[[9,"誰","だれ"]],"いくら忙しくても、朝ご飯だけは食べる。":[[10,"ご飯","ごはん"]],"弟は自分で食べたくせに、私のせいにした。":[[12,"私","わたし"]],"自分は練習しないくせに、私には毎日走れと言う。":[[12,"私","わたし"]],"兄は私の本を借りるくせに、自分のは貸してくれない。":[[2,"私","わたし"]],"この店は安いわりに料理がおいしい。":[[12,"おいし","美味し"]],"三時間勉強したわりに、あまり覚えていない。":[[0,"三時間","3時間"],[3,"勉強","べんきょう"]],"荷物が多いわりに、かばんは軽かった。":[[9,"かばん","鞄"]],"この服は百円にしては丈夫だ。":[[4,"百円","100円"]],"今日は四月にしては暑い。":[[3,"四月","4月"]],"朝の八時にしては、電車がすいていた。":[[2,"八時","8時"]],"築三十年の建物にしては、外から見るとずいぶん新しく見える。":[[1,"三十年","30年"]],"休みが長いと、うれしい反面、友達に会えなくて寂しい。":[[14,"友達","友だち"]],"この料理はおいしい反面、作るのに時間がかかる。":[[5,"おいし","美味し"]],"この学校は勉強に力を入れる一方で、スポーツも大切にしている。":[[5,"勉強","べんきょう"]],"少ないながらも、みんなでお金を出し合った。":[[8,"みんな","皆"]],"悪いと知りながらも、友達に本当のことを言えなかった。":[[10,"友達","友だち"]],"飲み物はここに置いてもかまいません。":[[0,"飲み物","飲みもの"]],"飲み物は冷たいお茶でもかまいません。":[[0,"飲み物","飲みもの"]],"寒いにもかかわらず、子供たちは外で泳いでいる。":[[10,"子供","子ども"]],"駅から遠いにもかかわらず、この店には毎日たくさんの人が来る。":[[20,"たくさん","沢山"]],"何度も案内を出したにもかかわらず、申し込みは一件もなかった。":[[22,"一件","1件"]],"休みとはいえ、宿題はたくさんある。":[[10,"たくさん","沢山"]],"安いとはいえ、二つも買えない。":[[7,"二つ","2つ"]],"近いとはいえ、歩くと一時間かかる。":[[10,"一時間","1時間"]],"子供とはいえ、自分のことは自分でできる。":[[0,"子供","子ども"],[16,"できる","出来る"]],"一人で住んでいるとはいえ、毎日母に電話している。":[[0,"一人","1人"]],"今日は姉の代わりに私が掃除する。":[[9,"私","わたし"]],"パンの代わりに、朝はご飯を食べます。":[[10,"ご飯","ごはん"]],"友達が車を出す代わりに、私がガソリン代を払った。":[[0,"友達","友だち"],[12,"私","わたし"]],"出張中の部長の代わりに、私が会議で報告することになった。":[[12,"私","わたし"]],"父は子供に対してとても優しい。":[[2,"子供","子ども"]],"姉が海を選んだのに対して、私は山を選んだ。":[[13,"私","わたし"]],"兄の本が千円なのに対して、私の本は五百円だ。":[[4,"千円","1000円"],[13,"私","わたし"],[17,"五百円","500円"]],"昼は一時間に三本あるのに対して、夜は一本しかない。":[[2,"一時間","1時間"],[6,"三本","3本"],[18,"一本","1本"]],"人がたくさん並んでいる。この店はおいしいに違いない。":[[2,"たくさん","沢山"],[16,"おいし","美味し"]],"駅に誰もいない。電車はもう出たに違いない。":[[2,"誰","だれ"]],"同じ形の道具が見つかった。二つの村には交流があったに違いない。":[[13,"二つ","2つ"]],"名前を書かなければ、誰のか分からないに決まっている。":[[10,"誰","だれ"]],"今出ても、九時の電車には間に合わないに決まっている。":[[5,"九時","9時"]],"一人で全部やるなんて、大変に決まっている。":[[0,"一人","1人"]],"一週間前に知らせるだけでは、予定が合わない人もいるに決まっている。":[[0,"一週間","1週間"]],"今から歩いて、五分で着くわけがない。":[[7,"五分","5分"]],"まだ一歳の子が一人で買い物できるわけがない。":[[2,"一歳","1歳"],[7,"一人","1人"],[10,"買い物","買物"],[13,"できる","出来る"]],"この大きな家が百円で買えるわけがない。":[[7,"百円","100円"]],"一人でケーキを十個も食べられるわけがない。":[[0,"一人","1人"],[7,"十個","10個"]],"一度も練習しないで、急に上手になるわけがない。":[[0,"一度","1度"]],"毎晩三時間しか寝ないで、元気でいられるわけがない。":[[2,"三時間","3時間"]],"ここから空港まで五十キロもある。歩いて間に合うわけがない。":[[8,"五十キロ","50キロ"]],"一度読んだだけで、内容をすべて理解したわけではない。":[[0,"一度","1度"]],"長く勉強すればよく分かるとは限らない。":[[2,"勉強","べんきょう"]],"一人でいる人が寂しいとは限らない。":[[0,"一人","1人"]],"たくさん練習した人がいつも勝つとは限らない。":[[0,"たくさん","沢山"]],"希望を出しても、その日に予約できるとは限らない。":[[14,"できる","出来る"]],"一つ百円なら、三つで三百円だということだ。":[[0,"一つ","1つ"],[2,"百円","100円"],[7,"三つ","3つ"],[10,"三百円","300円"]],"友達の話では、この町は夏も涼しいということだ。":[[0,"友達","友だち"]],"参加者は十人で、椅子は八つだ。二つ足りないということだ。":[[4,"十人","10人"],[11,"八つ","8つ"],[15,"二つ","2つ"]],"市の発表では、川の水が以前よりきれいになったということだ。":[[15,"きれい","綺麗"]],"靴がない。もう出かけたとみえる。":[[7,"出かけ","出掛け"]],"みんな傘を持っている。外は雨だとみえる。":[[0,"みんな","皆"]],"机の上に本が多い。ずいぶん勉強したとみえる。":[[13,"勉強","べんきょう"]],"荷物を持つ人が駅に集まっている。連休の旅行に出かけるとみえる。":[[22,"出かけ","出掛け"]],"今、誰かに呼ばれたような気がする。":[[2,"誰","だれ"]],"今日、誰が来るんだっけ。":[[3,"誰","だれ"]],"来週の水曜日は私が店に出るんでしたっけ。":[[7,"私","わたし"]],"友達がまた会いたいって言ってたよ。":[[0,"友達","友だち"]],"受付の人が、入場には予約が必要だって言っていました。":[[0,"受付","受け付け"]],"今日は友達に会えそうにない。":[[3,"友達","友だち"]],"家の仕事はみんなでするべきだ。":[[5,"みんな","皆"]],"子供に答えを教える前に、自分で考える時間を与えるべきだ。":[[0,"子供","子ども"]],"子供の前で大声で話すべきではない。":[[0,"子供","子ども"]],"友達の間違いを笑うべきではない。":[[0,"友達","友だち"]],"日本語が上手になりたいなら、たくさん話すことだ。":[[14,"たくさん","沢山"]],"友達を作りたいなら、自分から声をかけることだ。":[[0,"友達","友だち"]],"同じ失敗を防ぎたければ、原因を一つずつ確かめることだ。":[[15,"一つ","1つ"]],"明日は九時に駅に集まることになっている。":[[3,"九時","9時"]],"掃除はみんなですることになっている。":[[3,"みんな","皆"]],"毎朝水を一杯飲むようにしている。":[[4,"一杯","1杯"]],"家では子供の話をよく聞くようにしている。":[[3,"子供","子ども"]],"お腹がすいたときは食べ物を買いに行かないようにしている。":[[9,"食べ物","食べもの"]],"買い物の際はなるべく袋をもらわないようにしている。":[[0,"買い物","買物"]],"ご飯を食べようとしたとき、友達が来た。":[[0,"ご飯","ごはん"],[13,"友達","友だち"]],"財布を出そうとしたら、かばんの中になかった。":[[11,"かばん","鞄"]],"子供が一人で水を飲もうとしている。":[[0,"子供","子ども"],[3,"一人","1人"]],"子供は野菜を食べようとしない。":[[0,"子供","子ども"]],"あの人は私の話を聞こうとしない。":[[4,"私","わたし"]],"誰も先生の質問に答えようとしない。":[[0,"誰","だれ"]],"一度間違えただけだよ。泣くことはない。":[[0,"一度","1度"]],"友達なんだから、そんなに気を使うことはないよ。":[[0,"友達","友だち"]],"まだ始めたばかりだ。一人で全部やることはない。":[[10,"一人","1人"]],"たった一度負けたからといって、自信をなくすことはない。":[[3,"一度","1度"]],"みんな忙しいので、私がやるしかない。":[[0,"みんな","皆"],[9,"私","わたし"]],"お金が足りないので、一つだけ買うしかない。":[[10,"一つ","1つ"]],"今日は誰も来られない。日を変えるほかない。":[[3,"誰","だれ"]],"修理できる人がいないため、専門の会社に依頼するほかない。":[[2,"できる","出来る"]],"店には私しかいない。今、帰るわけにはいかない。":[[3,"私","わたし"]],"友達と約束した。人に話すわけにはいかない。":[[0,"友達","友だち"]],"友達のお金だから、勝手に使うわけにはいかない。":[[0,"友達","友だち"]],"私の誕生日パーティーだ。遅れるわけにはいかない。":[[0,"私","わたし"]],"仲間が練習しているのに、私だけ休むわけにはいかない。":[[12,"私","わたし"]],"私の間違いだ。きちんと謝らないわけにはいかない。":[[0,"私","わたし"]],"店長が病気なので、私が店に行かないわけにはいかない。":[[9,"私","わたし"]],"子供が泣いている。様子を見に行かないわけにはいかない。":[[0,"子供","子ども"]],"母が心配している。私も連絡しないわけにはいかない。":[[9,"私","わたし"]],"日本語を勉強するための本を探しています。":[[4,"勉強","べんきょう"]],"子供のための椅子を買った。":[[0,"子供","子ども"]],"母として、子供のことが心配です。":[[5,"子供","子ども"]],"友達として、本当のことを言いたい。":[[0,"友達","友だち"]],"好きな音楽について、友達と話した。":[[10,"友達","友だち"]],"テストに関して、一つ質問があります。":[[8,"一つ","1つ"]],"日本語の勉強に関して、何か聞きたいことはありますか。":[[4,"勉強","べんきょう"]],"食べ物に関する本を読みました。":[[0,"食べ物","食べもの"]],"犬に対する子どもの気持ちが変わった。":[[5,"子ども","こども"],[5,"子ども","子供"]],"友達に対する言い方に気をつけよう。":[[0,"友達","友だち"]],"子どもに対する親の期待は大きい。":[[0,"子ども","こども"],[0,"子ども","子供"]],"私にとって漢字は面白い。":[[0,"私","わたし"]],"彼にとって君は大切な友達だ。":[[10,"友達","友だち"]],"選手にとって休むことも練習の一つだ。":[[14,"一つ","1つ"]],"学生にとって一万円は大きなお金だ。":[[6,"一万円","10000円"]],"小さな会社にとって一人の退職が大きな問題になることもある。":[[9,"一人","1人"]],"友達の話によると、あの店は安いらしい。":[[0,"友達","友だち"]],"新聞によると、町に新しい学校ができるそうだ。":[[15,"できる","出来る"]],"子どもの年に応じて本を選ぶ。":[[0,"子ども","こども"],[0,"子ども","子供"]],"子どもに合わせてゆっくり歩いた。":[[0,"子ども","こども"],[0,"子ども","子供"]],"友達の休みに合わせて旅行の日を決めた。":[[0,"友達","友だち"]],"靴に合わせてかばんを買った。":[[6,"かばん","鞄"]],"取引先の都合に合わせて会議の開始を一時間遅らせた。":[[17,"一時間","1時間"]],"五年前に比べて仕事の量が倍になった。":[[0,"五年","5年"]],"この試合において彼は三点を取った。":[[10,"三点","3点"]],"日本語の勉強において聞くことはとても大切だ。":[[4,"勉強","べんきょう"]],"家庭においても子どもの話を聞くことが必要だ。":[[7,"子ども","こども"],[7,"子ども","子供"]],"この町において観光は重要な仕事の一つだ。":[[16,"一つ","1つ"]],"友達を通して今の先生を知った。":[[0,"友達","友だち"]],"この町は一年を通して暖かい。":[[4,"一年","1年"]],"スポーツを通して友達が増えた。":[[8,"友達","友だち"]],"旅行を通して一人で行動する楽しさを知った。":[[6,"一人","1人"]],"この地域では一年を通じて強い風が吹く。":[[6,"一年","1年"]],"今日は漢字を中心に勉強しよう。":[[9,"勉強","べんきょう"]],"友達を中心に十人ほどが集まった。":[[0,"友達","友だち"],[6,"十人","10人"]],"これは子ども向けの本です。":[[3,"子ども","こども"],[3,"子ども","子供"]],"この店には学生向けの安い昼ご飯がある。":[[13,"ご飯","ごはん"]],"これは日本語を勉強する人向けの映画です。":[[7,"勉強","べんきょう"]],"絵が多いので、この本は子ども向きだ。":[[11,"子ども","こども"],[11,"子ども","子供"]],"このお茶は冷たくてもおいしくて夏向きだ。":[[10,"おいし","美味し"]],"軽いのでこのかばんは旅行向きだ。":[[6,"かばん","鞄"]],"この魚は毎日食べたいほどおいしい。":[[12,"おいし","美味し"]],"昼休みも取れないほど忙しい日が一週間続いた。":[[15,"一週間","1週間"]],"妹は私ほど速く泳げない。":[[2,"私","わたし"]],"お茶くらい私が入れます。":[[5,"私","わたし"]],"卵を焼くぐらい僕にもできる。":[[10,"できる","出来る"]],"この靴はきれいなだけでなく歩きやすい。":[[4,"きれい","綺麗"]],"この本は子どもだけでなく大人にも人気がある。":[[4,"子ども","こども"],[4,"子ども","子供"]],"このかばんは軽いばかりでなく丈夫だ。":[[2,"かばん","鞄"]],"この魚はおいしいばかりでなく安い。":[[4,"おいし","美味し"]],"公園は子どもばかりでなく親の集まる場所でもある。":[[3,"子ども","こども"],[3,"子ども","子供"]],"私は彼の名前さえ知らなかった。":[[0,"私","わたし"]],"今は百円さえ持っていない。":[[2,"百円","100円"]],"これこそ私が食べたかった味だ。":[[4,"私","わたし"]],"遠くに住む友達まで会いに来てくれた。":[[5,"友達","友だち"]],"弟は私の分まで食べた。":[[2,"私","わたし"]],"かばんの中の切符までぬれた。":[[0,"かばん","鞄"]],"そんな高い物なんか私には買えない。":[[9,"私","わたし"]],"四月に雪が降るなんて思わなかった。":[[0,"四月","4月"]],"私なんかが一番になるとは思わなかった。":[[0,"私","わたし"]],"失敗なんか気にせず、もう一度挑戦してみよう。":[[12,"一度","1度"]],"私はここで働く一人にすぎない。":[[0,"私","わたし"],[7,"一人","1人"]],"これは一つの例にすぎない。":[[3,"一つ","1つ"]],"私は家の前を通ったにすぎない。":[[0,"私","わたし"]],"勝ったのは一度にすぎない。":[[5,"一度","1度"]],"この機械は道具の一つにすぎない。":[[8,"一つ","1つ"]],"私の力になったのは母の言葉にほかならない。":[[0,"私","わたし"]],"私が旅で得たものは友達にほかならない。":[[0,"私","わたし"],[9,"友達","友だち"]],"この成功は皆が協力した結果にほかならない。":[[5,"皆","みんな"]],"子どもの顔はご飯粒だらけだ。":[[0,"子ども","こども"],[0,"子ども","子供"],[6,"ご飯粒","ごはん粒"]],"今夜は母と二人きりだ。":[[5,"二人","2人"]],"一度会ったきり、彼には会っていない。":[[0,"一度","1度"]],"父は朝出かけたきり、まだ帰らない。":[[3,"出かけ","出掛け"]],"手元にあるのはこの一枚きりだ。":[[9,"一枚","1枚"]],"先生と二人きりで話した。":[[3,"二人","2人"]],"映画館へは一度行ったきりだ。":[[5,"一度","1度"]],"高齢の父を一人きりにしておくのが心配だ。":[[5,"一人","1人"]],"一度報道されたきり、その後の様子は伝えられていない。":[[0,"一度","1度"]],"一人で外食するくらいなら、家で食べたい。":[[0,"一人","1人"]],"答えを見るくらいなら、もう一度自分で考える。":[[13,"一度","1度"]],"一人でいるくらいなら、外へ出よう。":[[0,"一人","1人"]],"急いで帰るくらいなら、もう一泊したほうがいい。":[[13,"一泊","1泊"]],"四月から英語を習い始めた。":[[0,"四月","4月"]],"父は朝ご飯を作り始めた。":[[3,"ご飯","ごはん"]],"子どもたちは笑顔で歌い始める。":[[0,"子ども","こども"],[0,"子ども","子供"],[11,"始める","はじめる"]],"みんなが歌い終わると、母が笑った。":[[0,"みんな","皆"]],"お金を払い終わった時、友達が来た。":[[11,"友達","友だち"]],"朝ご飯を作り終わる前に、子どもが起きた。":[[1,"ご飯","ごはん"],[12,"子ども","こども"],[12,"子ども","子供"]],"記入し終わった用紙は受付にお出しください。":[[10,"受付","受け付け"]],"妹は三時間も歌い続けた。":[[2,"三時間","3時間"]],"母は六十歳まで働き続けました。":[[2,"六十歳","60歳"]],"この机をもう十年も使い続けている。":[[6,"十年","10年"]],"会えなくても二人は手紙を書き続けた。":[[6,"二人","2人"]],"三人で一つの曲を作り上げた。":[[0,"三人","3人"],[3,"一つ","1つ"]],"姉は一年で本を書き上げた。":[[2,"一年","1年"]],"友達と長い時間をかけて絵を描き上げた。":[[0,"友達","友だち"]],"母が私の服を縫い上げてくれた。":[[2,"私","わたし"]],"彼らは十年かけて今の会社を築き上げた。":[[3,"十年","10年"]],"初めて十キロを走り切った。":[[3,"十キロ","10キロ"]],"一日でお金を全部使い切った。":[[0,"一日","1日"]],"二人で大きな魚を食べ切った。":[[0,"二人","2人"]],"私は彼の話を信じ切っていた。":[[0,"私","わたし"]],"こんなにたくさんは食べ切れない。":[[4,"たくさん","沢山"]],"一日ではこの町を回り切れない。":[[0,"一日","1日"]],"楽しい話が多くて一日では話し切れない。":[[8,"一日","1日"]],"荷物が多くて一人では持ち切れない。":[[6,"一人","1人"]],"一つの理由だけではこの変化を説明し切れない。":[[0,"一つ","1つ"]],"バスに乗りかけた時、友達に会った。":[[10,"友達","友だち"]],"作りかけの歌を友達に聞かせた。":[[7,"友達","友だち"]],"この文をもう一度書き直してください。":[[6,"一度","1度"]],"写真が暗いので、もう一度撮り直した。":[[10,"一度","1度"]],"よく聞こえず友達に聞き直した。":[[6,"友達","友だち"]],"二人で日本語を教え合っている。":[[0,"二人","2人"]],"みんなで仕事のことを話し合った。":[[0,"みんな","皆"]],"二人はお菓子を分け合った。":[[0,"二人","2人"]],"試合の後、二人は手を握り合った。":[[5,"二人","2人"]],"旅行の写真を友達と見せ合った。":[[6,"友達","友だち"]],"子どもたちはおもちゃを貸し合っている。":[[0,"子ども","こども"],[0,"子ども","子供"]],"二人で弁当のおかずを取り替え合った。":[[0,"二人","2人"]],"難しい問題を見て、一人で考え込んだ。":[[9,"一人","1人"]],"友達の家で夜まで話し込んだ。":[[0,"友達","友だち"]],"今週はみんな疲れ気味だ。":[[3,"みんな","皆"]],"友達が今日は元気がない。少し風邪気味らしい。":[[0,"友達","友だち"]],"試験の前でみんな緊張気味だ。":[[5,"みんな","皆"]],"彼は時々子どもっぽい。":[[4,"子ども","こども"],[4,"子ども","子供"]],"私は黒っぽい服を選んだ。":[[0,"私","わたし"]],"友達を笑うなんて、本当に許しがたい。":[[0,"友達","友だち"]],"どちらの絵もよくて一つには決めがたい。":[[9,"一つ","1つ"]],"この条件は私には受け入れがたい。":[[5,"私","わたし"]],"子どもの頃の町には今も離れがたい気持ちがある。":[[0,"子ども","こども"],[0,"子ども","子供"]],"二つの案にはそれぞれ長所があり、優劣をつけがたい。":[[0,"二つ","2つ"]],"みんなが静かだと質問をしづらい。":[[0,"みんな","皆"]],"受付が開いた場所にあり個人的なことを相談しづらい。":[[0,"受付","受け付け"]],"弟は一人でいると寂しがる。":[[2,"一人","1人"]],"子どもは新しい服を欲しがる。":[[0,"子ども","こども"],[0,"子ども","子供"]],"子どもは何でも知りたがる。":[[0,"子ども","こども"],[0,"子ども","子供"]],"母はこの映画をもう一度見たがっている。":[[9,"一度","1度"]],"新人は一人で仕事を進めたがるが、まず相談してほしい。":[[3,"一人","1人"]],"大人のやり方をまねしたがる子どもの気持ちを大切にしたい。":[[13,"子ども","こども"],[13,"子ども","子供"]],"電車の中で一時間も立ちっぱなしだった。":[[5,"一時間","1時間"]],"早く友達に会いたくてたまらない。":[[2,"友達","友だち"]],"一人だと寂しくてたまらない。":[[0,"一人","1人"]],"あのかばんがほしくてしょうがない。":[[2,"かばん","鞄"]],"一人でいると寂しくてしょうがない。":[[0,"一人","1人"]],"あと一点で負けたことが悔しくてならない。":[[2,"一点","1点"]],"誰かの意見に従ってばかりいると自分で判断する力が育たない。":[[0,"誰","だれ"]],"私の部屋に勝手に入ってほしくない。":[[0,"私","わたし"]],"子どもには一人で川へ行ってほしくない。":[[0,"子ども","こども"],[0,"子ども","子供"],[5,"一人","1人"]],"遠いから一人で帰ってほしくない。":[[4,"一人","1人"]],"友達の家に一晩泊まらせてもらった。":[[0,"友達","友だち"],[5,"一晩","1晩"]],"今日は私に料理をさせてもらう。":[[3,"私","わたし"]],"買う前に一度使わせてもらった。":[[4,"一度","1度"]],"皆様の前で一曲歌わせていただきます。":[[5,"一曲","1曲"]],"お名前をもう一度確認させていただきます。":[[6,"一度","1度"]],"お茶を一杯飲ませていただきます。":[[3,"一杯","1杯"]],"お茶をもう一杯入れてもらえませんか？":[[5,"一杯","1杯"]],"受付の人に申し込みの方法を説明してもらえないかと尋ねた。":[[0,"受付","受け付け"]],"彼は友達というより兄のような人だ。":[[2,"友達","友だち"]],"日本の小説といえば、留学中に読んだ一冊が忘れられない。":[[17,"一冊","1冊"]],"きみはもう一人でできるじゃないか。":[[5,"一人","1人"],[8,"できる","出来る"]],"これ、前よりずっとおいしいじゃないか。":[[9,"おいし","美味し"]],"一人で決めずに皆の意見を聞くべきじゃないか。":[[0,"一人","1人"],[7,"皆","みんな"]],"母の作るパンといったら、本当においしいんだ。":[[15,"おいし","美味し"]],"今日の試験といったら、一つも答えられなかった。":[[11,"一つ","1つ"]],"バスが一日一本なんて、不便ったらありゃしない。":[[3,"一日","1日"],[5,"一本","1本"]],"みんなの前で名前を間違えて、恥ずかしいったらありゃしない。":[[0,"みんな","皆"]],"あと一点だったのに、悔しいったらありゃしない。":[[2,"一点","1点"]],"一つ百円だ。したがって、三つで三百円になる。":[[0,"一つ","1つ"],[2,"百円","100円"],[12,"三つ","3つ"],[15,"三百円","300円"]],"今日は三割引だ。したがって、千円の物は七百円になる。":[[14,"千円","1000円"],[19,"七百円","700円"]],"家族は五人で、席は四つだ。したがって、一つ足りない。":[[3,"五人","5人"],[9,"四つ","4つ"],[19,"一つ","1つ"]],"三勝で優勝が決まる。したがって、あと一回勝てばよい。":[[18,"一回","1回"]],"この山には道が一本しかない。したがって、帰りも同じ道を通る。":[[7,"一本","1本"]],"部屋が狭い。そのため、席を二つ減らした。":[[13,"二つ","2つ"]],"母が留守だった。そのため、私が夕飯を作った。":[[13,"私","わたし"]],"彼は約束を守る。それゆえ、皆が彼を信じている。":[[13,"皆","みんな"]],"彼は私の友達だ。それゆえ、本当のことを話した。":[[2,"私","わたし"],[4,"友達","友だち"]],"この本には絵が多い。それゆえ、子どもにも分かりやすい。":[[15,"子ども","こども"],[15,"子ども","子供"]],"一人の力には限りがある。それゆえ、仲間が必要だ。":[[0,"一人","1人"]],"簡単そうに見えた。ところが、一問も解けなかった。":[[14,"一問","1問"]],"十分な説明が行われた。それにもかかわらず、住民の不安は残った。":[[0,"十分","じゅうぶん"]],"漢字は難しい。それでも、勉強は楽しい。":[[12,"勉強","べんきょう"]],"部屋は小さい。それでも、私はここが好きだ。":[[12,"私","わたし"]],"子どもは何度も転んだ。それでも、一人で歩こうとした。":[[0,"子ども","こども"],[0,"子ども","子供"],[16,"一人","1人"]],"結論が出るまで十年かかった。それでも、研究を続けた意味はあった。":[[7,"十年","10年"]],"本は借りられます。ただし、一人三冊までです。":[[13,"一人","1人"],[15,"三冊","3冊"]],"友達を呼んでいい。ただし、夜は静かにしてね。":[[0,"友達","友だち"]],"おかわりはできます。ただし、ご飯だけです。":[[14,"ご飯","ごはん"]],"誰でも走れます。ただし、靴を履いてください。":[[0,"誰","だれ"]],"家で働いてもよい。ただし、週に一度は出社すること。":[[15,"一度","1度"]],"兄は料理ができる。もっとも、卵を焼くだけだ。":[[5,"できる","出来る"]],"歩けば十分で着く。もっとも、道に迷わなければの話だ。":[[3,"十分","10分"]],"一人でも寂しくない。むしろ、気が楽だ。":[[0,"一人","1人"]],"彼は先生というより、むしろ友達のようだ。":[[13,"友達","友だち"]],"私が教えるつもりだったが、逆に教えてもらった。":[[0,"私","わたし"]],"たくさん書いたら、逆に読みにくくなった。":[[0,"たくさん","沢山"]],"私が休む時は彼が手伝う。逆に、彼が休む時は私が手伝う。":[[0,"私","わたし"],[21,"私","わたし"]],"兄は数学が好きだ。一方、私は絵が好きだ。":[[12,"私","わたし"]],"高齢者の数は増えている。一方、子どもの数は年々減っている。":[[15,"子ども","こども"],[15,"子ども","子供"]],"母の姉、つまり私のおばが来た。":[[7,"私","わたし"]],"千円の半分、つまり五百円です。":[[0,"千円","1000円"],[9,"五百円","500円"]],"約束は明日の朝、つまりあと十二時間後だ。":[[13,"十二時間","12時間"]],"六人で三個だ。つまり、一人半分ずつだ。":[[0,"六人","6人"],[3,"三個","3個"],[11,"一人","1人"]],"今日は二人とも暇だ。つまり、一緒に出かけられる。":[[3,"二人","2人"],[17,"出かけ","出掛け"]],"一つ買うと一つもらえる。つまり、二つで一つ分の値段だ。":[[0,"一つ","1つ"],[5,"一つ","1つ"],[16,"二つ","2つ"],[19,"一つ","1つ"]],"宿は駅から三キロだ。つまり、往復で六キロになる。":[[5,"三キロ","3キロ"],[17,"六キロ","6キロ"]],"申し込みには上司の許可がいる。つまり、一人では決められない。":[[19,"一人","1人"]],"調査した百人のうち八十人、つまり全体の八割が賛成した。":[[4,"百人","100人"],[9,"八十人","80人"],[19,"八割","8割"]],"一時間、すなわち六十分で終わる。":[[0,"一時間","1時間"],[8,"六十分","60分"]],"父の父、すなわち私の祖父だ。":[[8,"私","わたし"]],"一年の半分、すなわち六か月を海外で過ごした。":[[0,"一年","1年"],[10,"六か月","6か月"]],"百円を二枚、すなわち二百円を用意する。":[[0,"百円","100円"],[3,"二枚","2枚"],[10,"二百円","200円"]],"一キロ、すなわち千メートルを走る。":[[0,"一キロ","1キロ"],[8,"千メートル","1000メートル"]],"片付けも掃除も私がした。要するに、全部私がやった。":[[7,"私","わたし"],[19,"私","わたし"]],"授業は九時からです。なお、本を持ってきてください。":[[3,"九時","9時"]],"明日は休みます。なお、今日は八時までです。":[[14,"八時","8時"]],"映画は二時に始まります。なお、席は自由です。":[[3,"二時","2時"]],"昼ご飯は十二時です。なお、飲み物はご自分でお持ちください。":[[1,"ご飯","ごはん"],[4,"十二時","12時"],[13,"飲み物","飲みもの"]],"姉は東京に住んでいる。ちなみに、私は大阪だ。":[[16,"私","わたし"]],"今日は試験だ。ちなみに、私の誕生日でもある。":[[12,"私","わたし"]],"あの山が富士山だ。ちなみに、私は二度登った。":[[14,"私","わたし"],[16,"二度","2度"]],"こちらは私の友達です。ちなみに、私たちは同じ学校です。":[[4,"私","わたし"],[6,"友達","友だち"],[16,"私","わたし"]],"駅まで歩いて十分だ。ちなみに、自転車なら三分で着く。":[[6,"十分","10分"],[20,"三分","3分"]],"今年の参加者は百二十人だった。ちなみに、昨年は八十人だった。":[[7,"百二十人","120人"],[23,"八十人","80人"]],"明日、あるいはあさって出発します。":[[7,"あさって","明後日"]],"パンもしくはご飯をお選びください。":[[6,"ご飯","ごはん"]],"この料理はおいしい。しかも、作り方が簡単だ。":[[5,"おいし","美味し"]],"そもそも、何のために勉強するの？":[[10,"勉強","べんきょう"]],"そもそも、誰がそう言ったの？":[[5,"誰","だれ"]],"一日で行って帰る。いわゆる日帰り旅行だ。":[[0,"一日","1日"]],"出発に先立って、みんなで地図を見た。":[[8,"みんな","皆"]],"給食を始めるに先立って、食べられない物を保護者に聞いた。":[[3,"始める","はじめる"]],"引っ越すにあたって、古い服を友達にあげた。":[[14,"友達","友だち"]],"お買い物の際に、このカードをお見せください。":[[1,"買い物","買物"]],"海外へ行く際に、小さなかばんを買いました。":[[11,"かばん","鞄"]],"子どもの成長に伴って、服のサイズも変わる。":[[0,"子ども","こども"],[0,"子ども","子供"]],"父の転勤に伴って、私も転校した。":[[9,"私","わたし"]],"新しい生活に慣れるにつれて、友達が増えた。":[[14,"友達","友だち"]],"みんなが集まり次第、練習を始めよう。":[[0,"みんな","皆"]],"予定どおり納品できるかどうかは、材料を扱う会社との交渉次第だ。":[[7,"できる","出来る"]],"ベルが鳴るや否や、子どもたちは外へ走り出した。":[[9,"子ども","こども"],[9,"子ども","子供"]],"犬は私を見るや否や、しっぽを振り始めた。":[[2,"私","わたし"]],"子どもは象を見るや否や、大きな声で母を呼んだ。":[[0,"子ども","こども"],[0,"子ども","子供"]],"弟はご飯を食べたかと思うと、もうお菓子を探している。":[[2,"ご飯","ごはん"]],"二人はけんかしたかと思うと、もう一緒に遊んでいた。":[[0,"二人","2人"]],"先生が話し終わるか話し終わらないかのうちに、みんなが手を上げた。":[[22,"みんな","皆"]],"おもちゃを片づけるそばから、子どもがまた出す。":[[14,"子ども","こども"],[14,"子ども","子供"]],"会場の入り口は、床を磨くそばから来場者の足跡で汚れてしまう。":[[3,"入り口","入口"]],"みんなの前に立ったとたんに、歌詞を忘れてしまった。":[[0,"みんな","皆"]],"子どもたちの間で言葉の使い方が変わりつつある。":[[0,"子ども","こども"],[0,"子ども","子供"]],"十二月に入ってから、朝は寒くなるばかりだ。":[[0,"十二月","12月"]],"みんなで何度も相談したあげく、旅行は取りやめになった。":[[0,"みんな","皆"]],"一時間も並んだあげく、切符を買えなかった。":[[0,"一時間","1時間"]],"服を十着も着てみたあげく、何も買わずに帰った。":[[2,"十着","10着"]],"夜中まで勉強したあげく、朝寝坊した。":[[4,"勉強","べんきょう"]],"半日かけて直したあげく、動いたのは五分だけだった。":[[17,"五分","5分"]],"関係者が半年も議論を重ねたあげく、具体的な対策は一つも決まらなかった。":[[24,"一つ","1つ"]],"弟に話したばかりに、家族みんなに知られてしまった。":[[12,"みんな","皆"]],"おなかがすいていただけに、おにぎりがとてもおいしかった。":[[21,"おいし","美味し"]],"よく勉強しただけに、合格したときはうれしかった。":[[2,"勉強","べんきょう"]],"母は看護師だけあって、子どもの熱にすぐ気づいた。":[[11,"子ども","こども"],[11,"子ども","子供"]],"子どもに教えた経験があるだけあって、たとえ話が分かりやすい。":[[0,"子ども","こども"],[0,"子ども","子供"]],"このケーキは一時間並んだだけのことはある。":[[6,"一時間","1時間"]],"きれいな字だ。小さいころから習っただけのことはある。":[[0,"きれい","綺麗"]],"道に詳しいね。ここに十年住んだだけのことはある。":[[10,"十年","10年"]],"おいしいね。遠くから来ただけのことはある。":[[0,"おいし","美味し"]],"クラスの代表になったからには、みんなの意見を聞きたい。":[[15,"みんな","皆"]],"試合に出るからには、一度は勝ちたい。":[[10,"一度","1度"]],"親である以上は、子どもを守りたい。":[[8,"子ども","こども"],[8,"子ども","子供"]],"リーダーに選ばれた上は、みんなのために働きます。":[[12,"みんな","皆"]],"医者になると決めた上は、どんなに大変でも勉強を続ける。":[[20,"勉強","べんきょう"]],"サッカーをきっかけに、隣の子と友達になった。":[[15,"友達","友だち"]],"利用者からの一通の手紙をきっかけに、商品の形を見直すことになった。":[[6,"一通","1通"]],"卒業を契機に、仲間と勉強会を始めた。":[[10,"勉強","べんきょう"]],"写真が好きな母のことだから、カメラを持ってくるだろう。":[[18,"持ってくる","持って来る"]],"みんなが来るというものだから、料理をたくさん作った。":[[0,"みんな","皆"],[18,"たくさん","沢山"]],"友達が近いというものだから、駅から歩いたんです。":[[0,"友達","友だち"]],"子どもが頭が痛いというものだから、学校まで迎えに行った。":[[0,"子ども","こども"],[0,"子ども","子供"]],"先生が歌ってほしいというものだから、一曲だけ歌った。":[[18,"一曲","1曲"]],"親ゆえに、子どものことが心配なのだ。":[[5,"子ども","こども"],[5,"子ども","子供"]],"子どもを思うゆえに、父は厳しかった。":[[0,"子ども","こども"],[0,"子ども","子供"]],"責任が重いゆえに、一人で決めることはできない。":[[9,"一人","1人"]],"彼は多くのことができるゆえに、かえって進む道に迷った。":[[8,"できる","出来る"]],"戻れるものなら、もう一度子どもに戻りたい。":[[12,"子ども","こども"],[12,"子ども","子供"]],"弾けるものなら、私もあの曲を弾いてみたい。":[[8,"私","わたし"]],"代われるものなら、病気の子どもと代わってやりたい。":[[12,"子ども","こども"],[12,"子ども","子供"]],"ここで電話をかけようものなら、みんなににらまれる。":[[15,"みんな","皆"]],"祖母においしいと言おうものなら、ご飯を三杯も出される。":[[3,"おいし","美味し"],[16,"ご飯","ごはん"],[19,"三杯","3杯"]],"客の情報が外に漏れようものなら、会社は一度に信用を失うだろう。":[[19,"一度","1度"]],"友達が困っているとあれば、夜でも助けに行く。":[[0,"友達","友だち"]],"母の誕生日とあれば、私も料理を作ろう。":[[10,"私","わたし"]],"勉強に必要とあれば、高くてもその本を買います。":[[0,"勉強","べんきょう"]],"子どものためとあれば、変な顔もしてみせる。":[[0,"子ども","こども"],[0,"子ども","子供"]],"先生が来るとあれば、私も出席しよう。":[[10,"私","わたし"]],"地元の役に立つとあれば、喜んで私の店を貸そう。":[[15,"私","わたし"]],"あの二人が初めて共演するとあれば、遠方からも客が集まるだろう。":[[2,"二人","2人"]],"水曜日に限り、二人で千円です。":[[7,"二人","2人"],[10,"千円","1000円"]],"初めての方に限り、授業を一回無料で受けられます。":[[12,"一回","1回"]],"付き添いの方一名に限り、中に入れます。":[[6,"一名","1名"]],"保護者の同意がある場合に限り、提出期限を一週間延長できます。":[[20,"一週間","1週間"]],"早く帰った日に限って、家に誰もいない。":[[13,"誰","だれ"]],"この本は子どもに限らず、大人にも人気がある。":[[4,"子ども","こども"],[4,"子ども","子供"]],"絵の大きさを問わず、一人一点送れます。":[[10,"一人","1人"],[12,"一点","1点"]],"上手かどうかにかかわらず、みんなで歌いましょう。":[[13,"みんな","皆"]],"客の数にかかわらず、毎朝九時に店を開ける。":[[12,"九時","9時"]],"相手の返事いかんで、仕事を始める日が変わる。":[[13,"始める","はじめる"]],"成績いかんで、留学できるかどうかが決まります。":[[9,"できる","出来る"]],"祖母抜きでは、私の子ども時代は語れない。":[[7,"私","わたし"],[9,"子ども","こども"],[9,"子ども","子供"]],"家族の支え抜きでは、一人で店を続けられなかった。":[[10,"一人","1人"]],"町の人の協力なくしては、この川をきれいにできない。":[[16,"きれい","綺麗"]],"愛情なくしては、子どもは育てられない。":[[8,"子ども","こども"],[8,"子ども","子供"]],"今から片づけたとしたところで、一時間では終わらない。":[[15,"一時間","1時間"]],"今電話したとしたところで、誰も出ないだろう。":[[13,"誰","だれ"]],"少し安くなったとしたところで、私には買えない。":[[15,"私","わたし"]],"一人で迷っても始まらない。先生に相談しよう。":[[0,"一人","1人"]],"今さら誰が悪いかを話し合っても始まらない。まず直そう。":[[3,"誰","だれ"]],"以前のやり方と比べても始まらない。今できることを考えよう。":[[18,"できる","出来る"]],"部屋は広いものの、窓が一つしかない。":[[11,"一つ","1つ"]],"条件はいいものの、通勤に二時間もかかる。":[[12,"二時間","2時間"]],"太ると分かりつつも、ケーキをもう一つ食べた。":[[16,"一つ","1つ"]],"自分の力のなさを感じつつも、今できることを続けた。":[[15,"できる","出来る"]],"駅に近いとはいうものの、歩くと十五分かかる。":[[15,"十五分","15分"]],"休みとはいうものの、家の仕事がたくさんある。":[[15,"たくさん","沢山"]],"知り合いとはいうものの、顔を合わせたのは一度きりだ。":[[20,"一度","1度"]],"利用者が増えたとはいうものの、全体の一割にも達していない。":[[18,"一割","1割"]],"大雨にもかかわらず、みんな来てくれた。":[[10,"みんな","皆"]],"よく勉強したにもかかわらず、試験には落ちた。":[[2,"勉強","べんきょう"]],"一泊するにしても、着替えは必要だ。":[[0,"一泊","1泊"]],"狭いにしても、一人なら住めるだろう。":[[7,"一人","1人"]],"一人で住むにせよ、部屋は二つほしい。":[[0,"一人","1人"],[12,"二つ","2つ"]],"誰にせよ、台所には入れません。":[[0,"誰","だれ"]],"誰も来ないとしても、私はここで待ちます。":[[0,"誰","だれ"],[10,"私","わたし"]],"弟は謝るどころか、私に怒り出した。":[[9,"私","わたし"]],"少し食べるどころか、一人で全部食べてしまった。":[[10,"一人","1人"]],"本はたくさん読めばいいというものではない。":[[2,"たくさん","沢山"]],"会う回数が多ければ友達になれるというものではない。":[[9,"友達","友だち"]],"教える側が詳しく説明すれば、学ぶ側も理解できるというものではない。":[[20,"できる","出来る"]],"友達だからといって、失礼なことを言わないで。":[[0,"友達","友だち"]],"旅行といっても、近くの町に一泊するだけだ。":[[13,"一泊","1泊"]],"ピアノが弾けるといっても、一曲だけです。":[[13,"一曲","1曲"]],"庭といっても、木が一本あるだけだ。":[[9,"一本","1本"]],"山といっても、子どもでもすぐ登れる。":[[7,"子ども","こども"],[7,"子ども","子供"]],"毎日走るといっても、駅までの五分だけです。":[[14,"五分","5分"]],"海外勤務といっても、一年の大半は日本の事務所で仕事をする。":[[10,"一年","1年"]],"みんなの予想に反して、弟が勝った。":[[0,"みんな","皆"]],"先生の考えに反して、子どもたちは難しい本を選んだ。":[[10,"子ども","こども"],[10,"子ども","子供"]],"私の期待に反して、夏休みは短かった。":[[0,"私","わたし"]],"親の心配をよそに、子どもは高い木に登った。":[[9,"子ども","こども"],[9,"子ども","子供"]],"先生の注意をよそに、二人は話し続けた。":[[10,"二人","2人"]],"みんなの声をよそに、犬はボールをくわえて走り続けた。":[[0,"みんな","皆"]],"私の声をよそに、犬は川に入った。":[[0,"私","わたし"]],"こんな間違いは誰にでも起こり得る。":[[7,"誰","だれ"]],"最後の一分で結果は変わり得る。":[[3,"一分","1分"]],"親の一言は子どもの心を変え得る。":[[5,"子ども","こども"],[5,"子ども","子供"]],"同じ人が同じ時に二つの場所にいることはあり得ない。":[[8,"二つ","2つ"]],"その説明だけでは、子どもには理解し得ない。":[[9,"子ども","こども"],[9,"子ども","子供"]],"十年後の自分の姿は今の私には想像し得ない。":[[11,"私","わたし"]],"ご本人の住所は私からはお教えしかねます。":[[7,"私","わたし"]],"その考えには、私も賛成しかねる。":[[7,"私","わたし"]],"財布をそこに置くと、誰かに持っていかれかねない。":[[10,"誰","だれ"]],"そんな言い方をすると、友達を傷つけかねない。":[[11,"友達","友だち"]],"子どもが触ると、やけどをしかねない。":[[0,"子ども","こども"],[0,"子ども","子供"]],"もう二度と食べ物を捨てまいと決めた。":[[2,"二度","2度"],[5,"食べ物","食べもの"]],"この話は誰にも言うまい。":[[4,"誰","だれ"]],"あの辛い料理は子どもには食べられまい。":[[7,"子ども","こども"],[7,"子ども","子供"]],"あれだけ長い本は一日では読めまい。":[[8,"一日","1日"]],"確かめもせずに人を疑うことは二度とするまいと誓った。":[[14,"二度","2度"]],"この味は子どもには辛すぎるのではあるまいか。":[[4,"子ども","こども"],[4,"子ども","子供"]],"あの人は私たちの先生ではあるまいか。":[[4,"私","わたし"]],"四月に雪が降るとは、驚いた。":[[0,"四月","4月"]],"この小さい絵が百万円だとは、驚いた。":[[7,"百万円","1000000円"]],"私より妹のほうが速いとは、驚いた。":[[0,"私","わたし"]],"個人的な日記がこれほど貴重な史料になるとは、誰が想像しただろう。":[[22,"誰","だれ"]],"このかばんは昨日の客の物だと思われる。":[[2,"かばん","鞄"]],"この絵は子どもが描いたものだと思われる。":[[4,"子ども","こども"],[4,"子ども","子供"]],"筆跡の違いから、最後の一行は別の人が加えたものだと思われる。":[[11,"一行","1行"]],"この声は子どものころの友達の声に相違ない。":[[4,"子ども","こども"],[4,"子ども","子供"],[11,"友達","友だち"]],"模様のつながりから見て、二つの破片は同じ器の一部に相違ない。":[[12,"二つ","2つ"]],"かばんがない。電車に置き忘れたとしか思えない。":[[0,"かばん","鞄"]],"土が乾いている。誰も水をやらなかったとしか思えない。":[[8,"誰","だれ"]],"同じ数字が二度も並んでいる。入力の間違いだとしか思えない。":[[5,"二度","2度"]],"鍵が中にあるなら、まだ誰かが残っているとしか思えない。":[[11,"誰","だれ"]],"東京が正午なら、北京は午前十一時ということになる。":[[13,"十一時","11時"]],"週に二回なら、四週間で八回ということになる。":[[2,"二回","2回"],[7,"四週間","4週間"],[11,"八回","8回"]],"駅まで片道十分なら、往復で二十分ということになる。":[[5,"十分","10分"],[13,"二十分","20分"]],"姉が二十歳で私が十八歳なら、二歳違うということになる。":[[2,"二十歳","20歳"],[6,"私","わたし"],[8,"十八歳","18歳"],[14,"二歳","2歳"]],"九時から十二時までなら、授業は三時間ということになる。":[[0,"九時","9時"],[4,"十二時","12時"],[15,"三時間","3時間"]],"六人で三つなら、二人で一つということになる。":[[0,"六人","6人"],[3,"三つ","3つ"],[8,"二人","2人"],[11,"一つ","1つ"]],"八時の映画に行くなら、七時には家を出るということになる。":[[0,"八時","8時"],[11,"七時","7時"]],"往復で二時間なら、週五日で十時間を通勤に使うということになる。":[[3,"二時間","2時間"],[10,"五日","5日"],[13,"十時間","10時間"]],"全員の同意が必要なら、一人でも反対すれば実施できないということになる。":[[11,"一人","1人"]],"お金が足りないので、一つ諦めざるを得ない。":[[10,"一つ","1つ"]],"焼きたてのパンを見ると、一つ買わないではいられない。":[[12,"一つ","1つ"]],"続きが気になって、友達に聞かないではいられない。":[[9,"友達","友だち"]],"あの映画を見ると、子どものころを思い出さないではいられない。":[[9,"子ども","こども"],[9,"子ども","子供"]],"子猫の写真を見ると、友達に見せないではいられない。":[[10,"友達","友だち"]],"同僚が一人で仕事を抱えているのを見ると、手を貸さないではいられない。":[[3,"一人","1人"]],"川のごみを見ると、子どもたちの未来を心配せずにはいられない。":[[9,"子ども","こども"],[9,"子ども","子供"]],"熱が三日も続いたら、病院へ行かずには済まない。":[[2,"三日","3日"]],"一時間も遅れたら、相手に謝らないでは済まない。":[[0,"一時間","1時間"]],"大事な試合に出ないなら、みんなに理由を言わないでは済まない。":[[12,"みんな","皆"]],"弁当があれば、昼ご飯を買わずに済む。":[[8,"ご飯","ごはん"]],"弟が手伝ってくれれば、一人で掃除せずに済む。":[[11,"一人","1人"]],"一度登録しておけば、申し込みのたびに住所を入力せずに済む。":[[0,"一度","1度"]],"役割を明確にすれば、同じ作業を二人で繰り返さないで済む。":[[15,"二人","2人"]],"地図を見ることなく、一人で駅に着いた。":[[10,"一人","1人"]],"二人は一言も話すことなく、別れた。":[[0,"二人","2人"]],"朝ご飯を食べることなく、家を出た。":[[1,"ご飯","ごはん"]],"彼は一度も間違えることなく、最後まで歌った。":[[2,"一度","1度"]],"彼女は私の話を遮ることなく、終わりまで聞いてくれた。":[[3,"私","わたし"]],"周囲の批判に動じることなく、彼は十年にわたって調査を続けた。":[[16,"十年","10年"]],"私が合格したと聞いて、母はどんなに喜んだことだろう。":[[0,"私","わたし"]],"一人で待つのはどれほど寂しかったことだろう。":[[0,"一人","1人"]],"十年ぶりに会えた二人はどんなにうれしかったことだろう。":[[0,"十年","10年"],[8,"二人","2人"]],"母はどんなに私の将来を心配したことだろう。":[[6,"私","わたし"]],"友達が困ったときは、お互いに助け合うものだ。":[[0,"友達","友だち"]],"借りた物はきれいにして返すものだ。":[[5,"きれい","綺麗"]],"友達にうそをつくものではない。":[[0,"友達","友だち"]],"明日は五時に起きなくてはならない。":[[3,"五時","5時"]],"遅れたので、友達に謝らなくてはならない。":[[6,"友達","友だち"]],"休む日はだれかに店を頼まなくてはならない。":[[4,"だれ","誰"]],"道を一本間違えたが、地図を見るほどのことではない。":[[2,"一本","1本"]],"五分待っただけだ。怒るほどのことではない。":[[0,"五分","5分"]],"ボタンが一つ取れた。新しい服を買うほどのことではない。":[[4,"一つ","1つ"]],"一点取られただけだ。試合をあきらめるほどのことではない。":[[0,"一点","1点"]],"開始時刻が十分遅れるだけなら、改めて案内状を出すほどのことではない。":[[5,"十分","10分"]],"あの人は私の荷物を持ってくれたばかりか、駅の入り口まで案内してくれた。":[[4,"私","わたし"],[22,"入り口","入口"]],"ホテルを間違えたばかりか、予約の日まで一日ずれていた。":[[19,"一日","1日"]],"この本は子どものみならず、大人にも読まれている。":[[4,"子ども","こども"],[4,"子ども","子供"]],"引っ越しには家族はもとより、友達も来てくれた。":[[14,"友達","友だち"]],"父は車はもとより、船の運転もできる。":[[14,"できる","出来る"]],"机の上はもとより、引き出しの中もきれいだった。":[[16,"きれい","綺麗"]],"朝はパンはもちろん、ご飯も食べられます。":[[10,"ご飯","ごはん"]],"十分どころの話ではない。もう一時間も待った。":[[0,"十分","10分"],[14,"一時間","1時間"]],"一匹どころの話ではない。家には猫が八匹いる。":[[0,"一匹","1匹"],[17,"八匹","8匹"]],"一万円どころの話ではない。切符だけで三万円だ。":[[0,"一万円","10000円"],[18,"三万円","30000円"]],"駅まで一キロどころの話ではない。五キロはある。":[[3,"一キロ","1キロ"],[16,"五キロ","5キロ"]],"客は百人どころの話ではない。千人は来た。":[[2,"百人","100人"],[14,"千人","1000人"]],"一日どころの話ではない。終わるまでに一週間かかる。":[[0,"一日","1日"],[18,"一週間","1週間"]],"彼の本は十冊どころの話ではない。部屋いっぱいにある。":[[4,"十冊","10冊"]],"問い合わせの電話は一日に十件どころの話ではない。午前中だけで五十件も来る。":[[9,"一日","1日"],[12,"十件","10件"],[30,"五十件","50件"]],"残った席は二つや三つどころの話ではない。半分以上が空いている。":[[5,"二つ","2つ"],[8,"三つ","3つ"]],"調査の費用は当初の見積もりの二倍どころの話ではない。実際には五倍近くかかった。":[[14,"二倍","2倍"],[30,"五倍","5倍"]],"応募者は定員の二倍どころの話ではない。一つの枠に百人が集まった。":[[7,"二倍","2倍"],[19,"一つ","1つ"],[24,"百人","100人"]],"子どもが使う机は丈夫であるに越したことはない。長く使えるからだ。":[[0,"子ども","こども"],[0,"子ども","子供"]],"口頭で合意した内容も、後で確認できるように書面に残すに越したことはない。":[[15,"できる","出来る"]],"困ったときは一人で考えないに限る。":[[6,"一人","1人"]],"交通費は出ないが、昼ご飯がつくだけましだ。":[[10,"ご飯","ごはん"]],"一週間は不便だが、代わりの車を借りられるだけましだ。":[[0,"一週間","1週間"]],"時々話すが、まだ友達というほどではない。":[[8,"友達","友だち"]],"この小説には私自身の体験も少し入っているが、自伝というほどではない。":[[6,"私","わたし"]],"この山からの朝の海は一度は見るに値する。":[[10,"一度","1度"]],"子どもの意見もよく聞くに値する。":[[0,"子ども","こども"],[0,"子ども","子供"]],"このやり方は一度試すに値する。":[[6,"一度","1度"]],"寒い朝も子どもを見守る人たちの努力は尊敬に値する。":[[4,"子ども","こども"],[4,"子ども","子供"]],"仕事を始めたばかりで、一人で暮らすに足る収入はまだない。":[[11,"一人","1人"]],"荷物で席を三つ取るとは、迷惑極まりない。":[[5,"三つ","3つ"]],"約束の時間に二時間も遅れるのは無礼極まりない。":[[6,"二時間","2時間"]],"子どもを車に残して買い物に行くなんて、無責任極まりない。":[[0,"子ども","こども"],[0,"子ども","子供"],[9,"買い物","買物"]],"入り口は三つもあるのに案内が一つもなく、不親切極まりない。":[[0,"入り口","入口"],[4,"三つ","3つ"],[14,"一つ","1つ"]],"原因も調べずに担当者一人を責めるのは、不当極まりない。":[[10,"一人","1人"]],"母の手紙は私にはこの上ない贈り物だ。":[[5,"私","わたし"]],"困ったときの友達の一言はこの上ない力になる。":[[6,"友達","友だち"]],"海で泳ぐのは私にはこの上ない楽しみだ。":[[6,"私","わたし"]],"海外で暮らす私には、故郷の言葉を聞くときがこの上ない幸せだ。":[[6,"私","わたし"]],"目次も索引もない千ページの資料から一つの記述を探すのは、面倒この上ない。":[[8,"千ページ","1000ページ"],[17,"一つ","1つ"]],"この一か月というもの、毎週日曜日に家を探している。":[[2,"一か月","1か月"]],"ここ十日というもの、雨が一度も降っていない。":[[2,"十日","10日"],[12,"一度","1度"]],"猫がいなくなって二日というもの、ずっと探し続けた。":[[8,"二日","2日"]],"ここ一週間というもの、毎日家に電話している。":[[2,"一週間","1週間"]],"三年というもの、毎晩日本語を勉強した。":[[0,"三年","3年"],[14,"勉強","べんきょう"]],"ここ一か月というもの、朝になると隣の工事の音で目が覚める。":[[2,"一か月","1か月"]],"大会前の二週間というもの、部活の帰りには必ず仲間と走った。":[[4,"二週間","2週間"]],"ここ三年というもの、休日のほとんどを各地の民話の聞き取りに費やしてきた。":[[2,"三年","3年"]],"旅の日をめぐって、友達と意見が合わない。":[[9,"友達","友だち"]],"子どもの名前をめぐって、家族の話は夜まで続いた。":[[0,"子ども","こども"],[0,"子ども","子供"]],"前の試験の結果を踏まえて、勉強の仕方を変えた。":[[13,"勉強","べんきょう"]],"去年の反省を踏まえて、今年は入り口を二つに増やした。":[[14,"入り口","入口"],[18,"二つ","2つ"]],"過去の災害から得た教訓を踏まえて、夜間の避難訓練を始めることになった。":[[25,"始める","はじめる"]],"友達の地図をもとに、一人で店を探した。":[[0,"友達","友だち"],[10,"一人","1人"]],"子どもの話をもとに、短い劇を作った。":[[0,"子ども","こども"],[0,"子ども","子供"]],"古い歌をもとに、子どものための話を書いた。":[[8,"子ども","こども"],[8,"子ども","子供"]],"目的に沿った勉強のしかたを一緒に考えよう。":[[6,"勉強","べんきょう"]],"客の予算に沿った旅行プランを三つ用意した。":[[14,"三つ","3つ"]],"道は二キロにわたって車でいっぱいだった。":[[2,"二キロ","2キロ"]],"二人は十年にわたって手紙を書き続けた。":[[0,"二人","2人"],[3,"十年","10年"]],"五時間にわたって続いた試合が終わった。":[[0,"五時間","5時間"]],"父は三十年にわたってここで働いた。":[[2,"三十年","30年"]],"桜の木が一キロにわたって並んでいる。":[[4,"一キロ","1キロ"]],"夏休みの一か月にわたって、浜辺に流れ着くごみを数えた。":[[4,"一か月","1か月"]],"台風の影響で、百キロにわたって鉄道の運転が見合わせられた。":[[7,"百キロ","100キロ"]],"三週間にわたる船の旅が終わった。":[[0,"三週間","3週間"]],"一か月にわたる練習の後、試合に出た。":[[0,"一か月","1か月"]],"二時間にわたるコンサートはとても楽しかった。":[[0,"二時間","2時間"]],"父が二十年にわたる日記を見せてくれた。":[[2,"二十年","20年"]],"四年にわたる大学生活がもうすぐ終わる。":[[0,"四年","4年"]],"一年にわたる町の調査を始めた。":[[0,"一年","1年"]],"卒業の日に、四年にわたる二人の活動が終わった。":[[6,"四年","4年"],[12,"二人","2人"]],"十キロにわたる道路工事のため、山を回って帰った。":[[0,"十キロ","10キロ"]],"兄を通じて、今の友達と知り合った。":[[8,"友達","友だち"]],"この町は一年を通じて雨が少ない。":[[4,"一年","1年"]],"一緒に働くことを通じて、二人は友達になった。":[[12,"二人","2人"],[15,"友達","友だち"]],"祭りの期間を通じて、駅の広場では子どもの絵が見られる。":[[16,"子ども","こども"],[16,"子ども","子供"]],"この村ではりんごをはじめ、多くの果物を作っている。":[[5,"りんご","林檎"]],"兄をはじめ、家族みんなが試合を見に来た。":[[8,"みんな","皆"]],"英語に加えて、今は中国語も勉強中だ。":[[13,"勉強","べんきょう"]],"週に一度の授業に加えて、家での練習も必要です。":[[2,"一度","1度"]],"今日は母に代わって私が料理を作る。":[[9,"私","わたし"]],"病気の友達に代わって、私が手紙を読んだ。":[[3,"友達","友だち"],[11,"私","わたし"]],"社長に代わって、私がお礼を言いました。":[[8,"私","わたし"]],"忙しい姉に代わって、私が犬の散歩に行った。":[[10,"私","わたし"]],"熱を出した友人に代わって、私が結婚式の司会をした。":[[13,"私","わたし"]],"子どもの願いに応えて、日曜日に海へ行った。":[[0,"子ども","こども"],[0,"子ども","子供"]],"客の声に応えて、歌手はもう一曲歌った。":[[13,"一曲","1曲"]],"みんなの期待に応えて、兄は試合に勝った。":[[0,"みんな","皆"]],"一人でも食べたいという声に応えて、小さな鍋を用意した。":[[0,"一人","1人"]],"大きな拍手に応えて、歌手はもう一曲歌った。":[[15,"一曲","1曲"]],"もっと長く見たいという声に応えて、作品の公開期間を二週間延長することになった。":[[25,"二週間","2週間"]],"子どもの生活に即して、言葉の例を選ぶ。":[[0,"子ども","こども"],[0,"子ども","子供"]],"決まりに即して、一人ずつ名前を書いた。":[[8,"一人","1人"]],"一か月の収入に照らして、この家賃は高すぎる。":[[0,"一か月","1か月"]],"私の経験に照らして、一日では難しいと思う。":[[0,"私","わたし"],[10,"一日","1日"]],"新しい資料に照らして、年表の内容を一つずつ確認した。":[[17,"一つ","1つ"]],"私自身の経験に照らしてみると、学習時間の長さだけで効果を測るのは難しい。":[[0,"私","わたし"]],"私は優しい両親のもとで育った。":[[0,"私","わたし"]],"同じ決まりのもとで、みんなが生活している。":[[10,"みんな","皆"]],"同じ条件のもとで、二つのチームが速さを競った。":[[9,"二つ","2つ"]],"町をきれいにするという目的のもとに、店の人が協力した。":[[2,"きれい","綺麗"]],"助け合いの心のもとに、みんなが働いた。":[[11,"みんな","皆"]],"子どもの安全を第一にするという方針のもとに、通学路が決められた。":[[0,"子ども","こども"],[0,"子ども","子供"]],"これが父としての私の仕事だ。":[[8,"私","わたし"]],"友達としての意見を聞かせてほしい。":[[0,"友達","友だち"]],"学生としての最後の一日を友達と過ごした。":[[9,"一日","1日"],[12,"友達","友だち"]],"地図上では二つの島はとても近い。":[[5,"二つ","2つ"]],"子どもの誕生を境に、夫は早く帰るようになった。":[[0,"子ども","こども"],[0,"子ども","子供"]],"中学入学を境に、妹は一人で学校へ行くようになった。":[[10,"一人","1人"]],"駅前の店を皮切りに、町に三つの店を出した。":[[12,"三つ","3つ"]],"春の一冊を皮切りに、年内に五冊の本を出す。":[[2,"一冊","1冊"],[13,"五冊","5冊"]],"父の歌を皮切りに、一人ずつ歌を歌った。":[[9,"一人","1人"]],"この試合をもって、私は選手をやめます。":[[9,"私","わたし"]],"午後五時をもって、今日の受付を終えます。":[[2,"五時","5時"],[12,"受付","受け付け"]],"友達は旅行の費用から食事の時間に至るまで、全部決めた。":[[0,"友達","友だち"]],"最初のページから最後の一行に至るまでよく読んだ。":[[11,"一行","1行"]],"歌から踊りに至るまで、全部子どもたちが考えた。":[[13,"子ども","こども"],[13,"子ども","子供"]],"原料の産地から配送の経路に至るまで、消費者が確認できる仕組みだ。":[[24,"できる","出来る"]],"客が一人も来なくなるに至って、店は値段を下げた。":[[2,"一人","1人"]],"友達と会えなくなるに至って、やっとその大切さが分かった。":[[0,"友達","友だち"]],"何年も勉強を続け、今に至ってやっと答えが見えた。":[[3,"勉強","べんきょう"]],"部員が三人に減るに至って、やっと新しい仲間を探し始めた。":[[3,"三人","3人"]],"この料理はにおいからしておいしそうだ。":[[12,"おいし","美味し"]],"このかばんは色からして私の好みだ。":[[2,"かばん","鞄"],[11,"私","わたし"]],"この店は入口からしてほかの店と違う。":[[4,"入口","入り口"]],"私の日本語の先生からすると、この文は少し変なようだ。":[[0,"私","わたし"]],"子どもからすれば、この机は高すぎる。":[[0,"子ども","こども"],[0,"子ども","子供"]],"私からすれば、駅まで十分なら近いほうだ。":[[0,"私","わたし"],[10,"十分","10分"]],"学生からすれば、一食千円は高い。":[[10,"千円","1000円"]],"毎日使う私からすれば簡単だが、初めての人には分かりにくい画面だ。":[[4,"私","わたし"]],"過去の記録からすれば、決勝進出にはあと一秒縮める必要がある。":[[19,"一秒","1秒"]],"先生から見ると、私の字はまだ小さいらしい。":[[8,"私","わたし"]],"山の町で育った私から見ると、水平線まで見える通学路は新鮮だった。":[[7,"私","わたし"]],"道を覚えることにかけては、私には自信がある。":[[13,"私","わたし"]],"歌にかけては、姉は誰にも負けない。":[[9,"誰","だれ"]],"顔と名前を覚えることにかけては、受付のあの人は本当にすごい。":[[16,"受付","受け付け"]],"金曜日を除いて、毎朝九時に授業が始まる。":[[10,"九時","9時"]],"弟を除いて、家族はみんな魚が好きだ。":[[9,"みんな","皆"]],"台所を除いて、家の中はもうきれいだ。":[[13,"きれい","綺麗"]],"こちらの飲み物を除いて、全部百円です。":[[4,"飲み物","飲みもの"],[14,"百円","100円"]],"朝の二時間を除いて、この道はすいている。":[[2,"二時間","2時間"]],"最後の一問を除いて、全部答えられた。":[[3,"一問","1問"]],"交通費を除いて、旅行にかかったお金は全部で二万円だった。":[[21,"二万円","20000円"]],"集計にあたっては、回答に不備のあった十件を除いて、残りを分析した。":[[18,"十件","10件"]],"試合における私の役目は何ですか。":[[6,"私","わたし"]],"この町における車の数は十年で二倍になった。":[[11,"十年","10年"],[14,"二倍","2倍"]],"雨の中、十キロの道を歩き抜いた。":[[4,"十キロ","10キロ"]],"みんなが笑っても、彼は自分を信じ抜いた。":[[0,"みんな","皆"]],"難しい問題を二人で考え抜いた。":[[6,"二人","2人"]],"面白くて、一晩でこの本を読み通した。":[[5,"一晩","1晩"]],"こんなに長い歌を一人で歌い通すのは大変だ。":[[8,"一人","1人"]],"夏の夜、友達と朝まで話し通した。":[[4,"友達","友だち"]],"友達から聞いた秘密を、彼は卒業まで隠し通した。":[[0,"友達","友だち"]],"大会の全日程を一人で実況し通すのは、経験者でも容易ではない。":[[7,"一人","1人"]],"友達と話していて、先生の答えを聞き損なった。":[[0,"友達","友だち"]],"住所を一つ書き損なった。":[[3,"一つ","1つ"]],"遅く起きて、朝ご飯を食べ損なった。":[[7,"ご飯","ごはん"]],"締め切りを一日勘違いし、希望していた企業に応募し損なった。":[[5,"一日","1日"]],"忙しくて、昼ご飯を食べそびれた。":[[6,"ご飯","ごはん"]],"みんなが帰ったあとで、記念のカードを渡しそびれたことに気づいた。":[[0,"みんな","皆"]],"春の京都は私には忘れがたい。":[[5,"私","わたし"]],"二人とも上手で、どちらがいいか決めがたい。":[[0,"二人","2人"]],"子どもを失った親の悲しみは想像しがたい。":[[0,"子ども","こども"],[0,"子ども","子供"]],"その説明だけでは、私には理解しがたい。":[[9,"私","わたし"]],"人の手紙を読むのは私には許しがたい。":[[9,"私","わたし"]],"卒業旅行の最終日は、みんなと別れがたい気持ちになった。":[[10,"みんな","皆"]],"二つの会社にはそれぞれ違うよさがあり、どちらも捨てがたい。":[[0,"二つ","2つ"]],"忙しいと朝ご飯を抜きがちになる。":[[5,"ご飯","ごはん"]],"一人で仕事を始めてから、家にこもりがちになった。":[[0,"一人","1人"]],"友達がさびしげに手を振った。":[[0,"友達","友だち"]],"子どもがほしげな顔でお菓子を見ている。":[[0,"子ども","こども"],[0,"子ども","子供"]],"母は心配げに私の顔を見た。":[[6,"私","わたし"]],"子どもと壁に絵を描いたら、二人とも絵の具まみれになった。":[[0,"子ども","こども"],[0,"子ども","子供"],[13,"二人","2人"]],"朝から晩までおいしいものずくめの旅だった。":[[6,"おいし","美味し"]],"妹も私も試験に受かって、今週はいいことずくめだ。":[[2,"私","わたし"]],"初めての海外生活は、買い物も電車の乗り方も驚きずくめだった。":[[10,"買い物","買物"]],"早朝から取材が続き、移動中も打ち合わせという仕事ずくめの一日だった。":[[28,"一日","1日"]],"暖房をつけっぱなしにして、出かけてしまった。":[[13,"出かけ","出掛け"]],"受付を離れる際は、来客用の名簿を机に広げっぱなしにしないでください。":[[0,"受付","受け付け"]],"ケーキが多く、全部は売りきれずに十個も残った。":[[16,"十個","10個"]],"黒板の字を写しきれずに、友達のノートを借りた。":[[12,"友達","友だち"]],"服が箱に入りきれずに、二つの箱を使った。":[[11,"二つ","2つ"]],"注文が急増し、工場では対応しきれずに一時受付を停止した。":[[20,"受付","受け付け"]],"子どものころのかなわぬ夢を思い出した。":[[0,"子ども","こども"],[0,"子ども","子供"]],"祖母は別れ際に、「無理をせぬように」と私の手を握った。":[[19,"私","わたし"]],"解決の糸口さえ見つからぬまま、調査は三年目に入った。":[[18,"三年","3年"]],"十年ぶりなのに、昨日会ったかのように話せた。":[[0,"十年","10年"]],"犬が私の言葉が分かるかのようにうなずいた。":[[2,"私","わたし"]],"私もあんなふうに歌いたい。":[[0,"私","わたし"]],"二人であんなふうに暮らしたい。":[[0,"二人","2人"]],"友達を待ちつつ、手紙を書いた。":[[0,"友達","友だち"]],"この靴は一度履いた上で、買うか決めてください。":[[4,"一度","1度"]],"子どもを育てる上で、困ったことはありますか。":[[0,"子ども","こども"],[0,"子ども","子供"]],"猫を飼う上で、気をつけたいことを三つ紹介します。":[[16,"三つ","3つ"]],"このゲームは楽しい上に、言葉の勉強にもなる。":[[15,"勉強","べんきょう"]],"みんなで力を合わせてこそ、この仕事ができる。":[[0,"みんな","皆"],[18,"できる","出来る"]],"困った時に助け合ってこそ、本当の友達だ。":[[16,"友達","友だち"]],"実際に子どもと接しながら教え方を工夫してこそ、実習の意味がある。":[[3,"子ども","こども"],[3,"子ども","子供"]],"優れた技術も現場で活用されてこそ、社会に貢献できる。":[[22,"できる","出来る"]],"一日並んででも、あの歌手の歌を聞きたい。":[[0,"一日","1日"]],"うそをついてまで、友達に会いたくはない。":[[9,"友達","友だち"]],"友達を泣かせてまで、勝ちたいの？":[[0,"友達","友だち"]],"一人で全部やっていては、今日中に終わらない。":[[0,"一人","1人"]],"答えを見ていては、一人でできるようにならない。":[[9,"一人","1人"],[12,"できる","出来る"]],"風邪は軽く、一日休んで済んだのでほっとした。":[[6,"一日","1日"]],"本をなくしたが、千円払って済んだ。":[[8,"千円","1000円"]],"この問題は規則を一つ変えて済むほど単純なものではない。":[[8,"一つ","1つ"]],"母は四十歳にして初めて泳げるようになった。":[[2,"四十歳","40歳"]],"祖父は七十歳にして初めて飛行機に乗った。":[[3,"七十歳","70歳"]],"私は五回目にしてやっと試験に受かった。":[[0,"私","わたし"]],"姉は三十歳にして店を持った。":[[2,"三十歳","30歳"]],"十八歳にして初めて自分でご飯を炊いた。":[[0,"十八歳","18歳"],[12,"ご飯","ごはん"]],"彼は十歳にして自分の曲を作った。":[[2,"十歳","10歳"]],"三年に及ぶ修復を終え、完成から百年目にして時計台は再び時を刻み始めた。":[[0,"三年","3年"],[15,"百年","100年"]],"昼ご飯抜きで午後三時まで働いた。":[[1,"ご飯","ごはん"],[8,"三時","3時"]],"休み抜きで二時間も歩いた。":[[5,"二時間","2時間"]],"原稿抜きで一時間も話せるとは、さすが先生だ。":[[5,"一時間","1時間"]],"点数は抜きにして、勉強は楽しいですか。":[[9,"勉強","べんきょう"]],"私のことはさておき、お母さんはお元気ですか。":[[0,"私","わたし"]],"だれが悪いかはさておき、今はけがをした人を助けよう。":[[0,"だれ","誰"]],"勝てるかどうかはともかく、一度出てみたい。":[[13,"一度","1度"]],"演奏の出来はともかく、みんなで舞台に立てたのがうれしい。":[[11,"みんな","皆"]],"長期的な効果はともかく、短期間で売り上げが伸びた点は評価できる。":[[28,"できる","出来る"]],"毎朝八時に集まることとする。":[[2,"八時","8時"]],"夜十時からは静かにすることとする。":[[1,"十時","10時"]],"本は一人三冊まで借りられることとする。":[[2,"一人","1人"],[4,"三冊","3冊"]],"がっかりしたことに、買ったばかりの服が一度洗っただけで縮んだ。":[[19,"一度","1度"]],"興味深いことに、二つの地域にはよく似た祭りの習慣が残っている。":[[8,"二つ","2つ"]],"駅員さんの話すことには、次の電車は九時だそうだ。":[[17,"九時","9時"]],"友達が言うことには、今日は美術館が無料だそうだ。":[[0,"友達","友だち"]],"私が聞いたことには、来月、この広場で野外コンサートが開かれるそうだ。":[[0,"私","わたし"]],"昔は駅から友達と歩いて帰ったものだ。":[[5,"友達","友だち"]],"子どもは大きくなるのが早いものだ。":[[0,"子ども","こども"],[0,"子ども","子供"]],"雨の後の空は本当にきれいなものだ。":[[9,"きれい","綺麗"]],"一人で食べるご飯はなんだかさびしいものだ。":[[0,"一人","1人"],[6,"ご飯","ごはん"]],"もう二時間だ。これ以上待つものか。":[[2,"二時間","2時間"]],"友達を一人にするものか。":[[0,"友達","友だち"],[3,"一人","1人"]],"こんな話をだれが信じるものか。":[[5,"だれ","誰"]],"事情も聞かずに出された結論に、どうして納得できるものか。":[[21,"できる","出来る"]],"もう七時だ。いつまでも寝てはいられない。":[[2,"七時","7時"]],"友達が困っている。ただ見てはいられない。":[[0,"友達","友だち"]],"本番まであと十分だ。今は落ち込んではいられない。":[[6,"十分","10分"]],"一人で住んでいると、夜はさびしくてかなわない。":[[0,"一人","1人"]],"新しいかばんはポケットが少なくて不便でかなわない。":[[3,"かばん","鞄"]],"友達とけんかして、今は笑う気にはなれない。":[[0,"友達","友だち"]],"怖い映画を見て、一人で寝る気にはなれない。":[[8,"一人","1人"]],"食べ物を道に捨てる人の気が知れない。":[[0,"食べ物","食べもの"]],"お菓子のために五時間も並ぶ人の気が知れない。":[[7,"五時間","5時間"]],"出発直前まで空港で買い物をしている友人の気が知れない。":[[9,"買い物","買物"]],"次は一人でケーキを作ってみせる。":[[2,"一人","1人"]],"この本を一週間で読んでみせる。":[[4,"一週間","1週間"]],"なくした鍵は私が見つけてみせる。":[[6,"私","わたし"]],"創業者から託されたこの会社を、三年以内に必ず立て直してみせる。":[[15,"三年","3年"]]};
  // Reviewed, unambiguous number-counter spellings. The whole semantic
  // unit and its raw sentence span are pinned (e.g. 一日中, not every 一日).
  // This never parses arbitrary 十分, changes a sign, or repairs separators.
  const reviewedNumbers=new Map([
    ["一日中雨が降りました。",[[0,"一日中","1日中"]]],
    ["ここは一年中暖かいです。",[[3,"一年中","1年中"]]],
    ["一日中図書館で勉強していました。",[[0,"一日中","1日中"]]],
    ["あの島では一年中泳げます。",[[5,"一年中","1年中"]]],
    ["昨日は一日中子どもと遊びました。",[[3,"一日中","1日中"]]],
    ["あの木は一年中緑です。",[[4,"一年中","1年中"]]],
    ["この店は一年中開いています。",[[4,"一年中","1年中"]]],
    ["旅行が三日間だとすれば、服はこれで足りるだろう。",[[3,"三日間","3日間"]]],
    ["一人暮らしについて不安なことはありますか。",[[0,"一人暮らし","1人暮らし"]]],
    ["三日間探した末に、猫が見つかった。",[[0,"三日間","3日間"]]],
    ["一人暮らしをきっかけに、料理をするようになった。",[[0,"一人暮らし","1人暮らし"]]],
    ["この会には一年生に限らず、二年生も入れる。",[[5,"一年生","1年生"],[13,"二年生","2年生"]]],
    ["ここ三日間というもの、熱が下がらない。",[[2,"三日間","3日間"]]],
    ["島では三日間にわたって雨が降った。",[[3,"三日間","3日間"]]],
    ["三日間にわたるお祭りに多くの人が来た。",[[0,"三日間","3日間"]]],
    ["父は三月末をもって会社を辞めます。",[[2,"三月末","3月末"]]],
    ["私は五回目にしてやっと試験に受かった。",[[2,"五回目","5回目"]]],
    ["駆け出しのころは、取材先を探して一日中、町を歩き回ったものだ。",[[16,"一日中","1日中"]]],
    ["今日は一日中家にいます。",[[3,"一日中","1日中"]]],
    ["明日は一日中雨だ。",[[3,"一日中","1日中"]]],
    ["日曜日は一日中暇でした。",[[4,"一日中","1日中"]]],
    ["きのうは一日中寝ていた。",[[4,"一日中","1日中"]]],
    ["朝晴れていても、一日中晴れるとは限らない。",[[8,"一日中","1日中"]]],
    ["仕事を休めるものなら、一日中寝ていたい。",[[11,"一日中","1日中"]]],
    ["休み抜きでは、一日中走れない。",[[7,"一日中","1日中"]]],
    ["道を教えたが、一日中案内したというほどではない。",[[7,"一日中","1日中"]]],
    ["この部屋は一人暮らし向きだ。",[[5,"一人暮らし","1人暮らし"]]],
    ["一人暮らしの高齢者は人と話す機会が減りがちだ。",[[0,"一人暮らし","1人暮らし"]]],
    ["一人暮らしは自由な反面、時々寂しい。",[[0,"一人暮らし","1人暮らし"]]],
    ["雪は三日間降り続けた。",[[2,"三日間","3日間"]]],
  ]);
  // Reviewed same-lexeme spellings are local to the exact sentence and
  // source span. In particular, 時 here is とき (not じ), and 出来 is
  // attached to the same inflected verb, never a replacement in a noun.
  // In the ten ～くらい/ぐらい scenes, the counter and the marker are
  // separate slots so kanji, Arabic numbers and kana can be composed.
  const reviewedForms=new Map([
    ["昨日は天気がよかったです。",[[6,"よかった","良かった"]]],
    ["今日は気分がよくない。",[[6,"よくない","良くない"]]],
    ["昨日のテストはあまりよくなかった。",[[10,"よくなかった","良くなかった"]]],
    ["この席のほうがいいです。",[[7,"いい","良い"],[7,"いい","よい"]]],
    ["兄は目がいい。",[[4,"いい","良い"],[4,"いい","よい"]]],
    ["駅の近くならこの店がいいです。",[[10,"いい","良い"],[10,"いい","よい"]]],
    ["去年の旅行は本当によかった。",[[9,"よかった","良かった"]]],
    ["二人はとても仲がいいです。",[[8,"いい","良い"],[8,"いい","よい"]]],
    ["このラジオは音がよくないです。",[[8,"よくない","良くない"]]],
    ["弟はスキーができます。",[[6,"でき","出来"]]],
    ["父は英語が少しできます。",[[7,"でき","出来"]]],
    ["一人で料理ができますか。",[[6,"でき","出来"]]],
    ["私はピアノができます。",[[6,"でき","出来"]]],
    ["兄は車の運転ができます。",[[7,"でき","出来"]]],
    ["田中さんはパソコンができます。",[[10,"でき","出来"]]],
    ["弟は一人で洗濯ができます。",[[8,"でき","出来"]]],
    ["弟は一人で買い物ができます。",[[9,"でき","出来"]]],
    ["妹は勉強がよくできます。",[[7,"でき","出来"]]],
    ["父はテニスができます。",[[6,"でき","出来"]]],
    ["子どものとき、よく川で泳ぎました。",[[4,"とき","時"]]],
    ["京都へ行ったとき、このお寺を見ました。",[[6,"とき","時"]]],
    ["寒いときはこの上着を着ます。",[[2,"とき","時"]]],
    ["暇なときは何をしますか。",[[2,"とき","時"]]],
    ["家を出るとき、電気を消してください。",[[4,"とき","時"]]],
    ["漢字が分からないときは辞書を使います。",[[8,"とき","時"]]],
    ["病気のときは学校を休みます。",[[3,"とき","時"]]],
    ["料理をするときは手を洗います。",[[5,"とき","時"]]],
    ["家に帰ったとき、猫が玄関にいました。",[[5,"とき","時"]]],
    ["暑いときは水をたくさん飲みます。",[[2,"とき","時"]]],
    ["切符は早めに買ったほうがいいです。",[[12,"いい","良い"],[12,"いい","よい"],[9,"ほうが","方が"]]],
    ["今日は傘を持っていったほうがいい。",[[14,"いい","良い"],[14,"いい","よい"],[11,"ほうが","方が"]]],
    ["今夜は早く寝たほうがいいです。",[[10,"いい","良い"],[10,"いい","よい"],[7,"ほうが","方が"]]],
    ["分からないときは先生に聞いたほうがいいです。",[[17,"いい","良い"],[17,"いい","よい"],[14,"ほうが","方が"],[5,"とき","時"]]],
    ["明日の時間をもう一度聞いたほうがいい。",[[16,"いい","良い"],[16,"いい","よい"],[13,"ほうが","方が"]]],
    ["ここからはバスに乗ったほうがいいです。",[[14,"いい","良い"],[14,"いい","よい"],[11,"ほうが","方が"]]],
    ["出かける前に鍵をかけたほうがいいです。",[[14,"いい","良い"],[14,"いい","よい"],[11,"ほうが","方が"]]],
    ["買う前に一度着てみたほうがいいです。",[[13,"いい","良い"],[13,"いい","よい"],[10,"ほうが","方が"]]],
    ["まず家族に相談したほうがいい。",[[12,"いい","良い"],[12,"いい","よい"],[9,"ほうが","方が"]]],
    ["ここで少し休んだほうがいいです。",[[11,"いい","良い"],[11,"いい","よい"],[8,"ほうが","方が"]]],
    ["夜はこの道を通らないほうがいい。",[[13,"いい","良い"],[13,"いい","よい"],[10,"ほうが","方が"]]],
    ["寝る前にコーヒーを飲まないほうがいいです。",[[16,"いい","良い"],[16,"いい","よい"],[13,"ほうが","方が"]]],
    ["答えはまだ見ないほうがいい。",[[11,"いい","良い"],[11,"いい","よい"],[8,"ほうが","方が"]]],
    ["大雪の日は車を運転しないほうがいいです。",[[15,"いい","良い"],[15,"いい","よい"],[12,"ほうが","方が"]]],
    ["今はこのカメラを買わないほうがいい。",[[15,"いい","良い"],[15,"いい","よい"],[12,"ほうが","方が"]]],
    ["その話は人に言わないほうがいいです。",[[13,"いい","良い"],[13,"いい","よい"],[10,"ほうが","方が"]]],
    ["その牛乳はもう飲まないほうがいい。",[[14,"いい","良い"],[14,"いい","よい"],[11,"ほうが","方が"]]],
    ["今日は無理をしないほうがいいです。",[[12,"いい","良い"],[12,"いい","よい"],[9,"ほうが","方が"]]],
    ["雨の日は川で泳がないほうがいい。",[[13,"いい","良い"],[13,"いい","よい"],[10,"ほうが","方が"]]],
    ["私は五十メートル泳ぐことができます。",[[13,"でき","出来"]]],
    ["ここで切符を買うことができます。",[[11,"でき","出来"]]],
    ["姉はギターを弾くことができます。",[[11,"でき","出来"]]],
    ["図書館で本を十冊まで借りることができます。",[[16,"でき","出来"]]],
    ["この漢字を全部読むことができますか。",[[12,"でき","出来"]]],
    ["この部屋から海を見ることができます。",[[13,"でき","出来"]]],
    ["家でも一人で練習することができます。",[[13,"でき","出来"]]],
    ["ここで朝ご飯を食べることができます。",[[13,"でき","出来"]]],
    ["電話で部屋を予約することができます。",[[13,"でき","出来"]]],
    ["この公園では釣りをすることができます。",[[14,"でき","出来"]]],
    ["スマホから切符を予約できる。",[[10,"でき","出来"]]],
    ["この部屋で静かに勉強できます。",[[10,"でき","出来"]]],
    ["退院してやっと運動できた。",[[9,"でき","出来"]]],
    ["家からも会議に参加できる。",[[9,"でき","出来"]]],
    ["一人でも安心して旅行できます。",[[10,"でき","出来"]]],
    ["この店では商品を交換できます。",[[10,"でき","出来"]]],
    ["チャットですぐに連絡できる。",[[10,"でき","出来"]]],
    ["ここでは昼も食事できる。",[[8,"でき","出来"]]],
    ["来月からこの部屋に入居できます。",[[11,"でき","出来"]]],
    ["この公園では誰でも運動できます。",[[11,"でき","出来"]]],
    ["来年新しい駅ができることになっています。",[[7,"でき","出来"]]],
    ["娘に友達ができるといいな。",[[5,"でき","出来"]]],
    ["傘を家から持ってくればよかった。",[[11,"よかった","良かった"]]],
    ["昨日もっと復習すればよかった。",[[10,"よかった","良かった"]]],
    ["あの時素直に謝ればよかった。",[[9,"よかった","良かった"]]],
    ["旅行の前に地図を買えばよかった。",[[11,"よかった","良かった"]]],
    ["消す前に写真を保存すればよかった。",[[12,"よかった","良かった"]]],
    ["塩を入れすぎたから、先に味見すればよかった。",[[17,"よかった","良かった"]]],
    ["一本早い電車に乗ればよかった。",[[10,"よかった","良かった"]]],
    ["会議で自分の意見を言えばよかった。",[[12,"よかった","良かった"]]],
    ["昨日この靴を買わなければよかった。",[[12,"よかった","良かった"]]],
    ["昨夜はもっと早く寝ればよかった。",[[11,"よかった","良かった"]]],
    ["あの時留学してよかった。",[[7,"よかった","良かった"]]],
    ["晴れた日にここに来てよかった。",[[10,"よかった","良かった"]]],
    ["君に相談してよかった。",[[6,"よかった","良かった"]]],
    ["この靴を買ってよかった。",[[7,"よかった","良かった"]]],
    ["早めに病院に行ってよかった。",[[9,"よかった","良かった"]]],
    ["あの映画を最後まで見てよかった。",[[11,"よかった","良かった"]]],
    ["早く家に帰ってよかった。",[[7,"よかった","良かった"]]],
    ["仕事を変えてよかった。",[[6,"よかった","良かった"]]],
    ["バスに間に合ってよかった。",[[8,"よかった","良かった"]]],
    ["この店を選んでよかった。",[[7,"よかった","良かった"]]],
    ["誰もけがをしなくてよかった。",[[9,"よかった","良かった"]]],
    ["終電を逃さなくてよかった。",[[8,"よかった","良かった"]]],
    ["慌てて買わなくてよかった。",[[8,"よかった","良かった"]]],
    ["古い写真を捨てなくてよかった。",[[10,"よかった","良かった"]]],
    ["余計なことを言わなくてよかった。",[[11,"よかった","良かった"]]],
    ["試合中に雨が降らなくてよかった。",[[11,"よかった","良かった"]]],
    ["熱が出なくてよかった。",[[6,"よかった","良かった"]]],
    ["道に迷わなくてよかった。",[[7,"よかった","良かった"]]],
    ["お皿が割れなくてよかった。",[[8,"よかった","良かった"]]],
    ["会議に遅れなくてよかった。",[[8,"よかった","良かった"]]],
    ["ここにもいつか駅ができるだろう。",[[9,"でき","出来"]]],
    ["新聞によると来年橋ができるそうです。",[[10,"でき","出来"]]],
    ["駅前に映画館ができるらしい。",[[7,"でき","出来"]]],
    ["駅前に公園ができると聞いた。",[[6,"でき","出来"]]],
    ["この歌は百年前にできたとされている。",[[8,"でき","出来"]]],
    ["参加できるかどうか今日中に教えてください。",[[2,"でき","出来"]]],
    ["身動きできないくらい電車が混んでいた。",[[3,"でき","出来"]]],
    ["新しい道がやっとできた。",[[8,"でき","出来"]]],
    ["この町に駅ができるとしたら、どこが便利かな。",[[6,"でき","出来"]]],
    ["傘を持ってくればよかった。",[[8,"よかった","良かった"]]],
    ["もっと早く勉強を始めればよかった。",[[12,"よかった","良かった"]]],
    ["あの靴を買わなければよかった。",[[10,"よかった","良かった"]]],
    ["夜にこんなに食べなければよかった。",[[12,"よかった","良かった"]]],
    ["昨日母に電話すればよかった。",[[9,"よかった","良かった"]]],
    ["今朝はもっと早く起きればよかった。",[[12,"よかった","良かった"]]],
    ["バスではなく電車で行けばよかった。",[[12,"よかった","良かった"]]],
    ["あのときあんなことを言わなければよかった。",[[16,"よかった","良かった"],[2,"とき","時"]]],
    ["桜が咲いているときに写真を撮っておけばよかった。",[[19,"よかった","良かった"],[7,"とき","時"]]],
    ["引き受ける前に、仕事の内容を確かめればよかった。",[[19,"よかった","良かった"]]],
    ["締め切りまで待たずに、早めに申し込めばよかった。",[[19,"よかった","良かった"]]],
    ["新しい道路ができたとはいえ、朝の混雑はまだ続いている。",[[6,"でき","出来"]]],
    ["ご飯を食べようとしたとき、友達が来た。",[[10,"とき","時"]]],
    ["電車に乗ろうとしたとき、ドアが閉まった。",[[9,"とき","時"]]],
    ["議論が終わろうとしたとき、新たな問題が見つかった。",[[10,"とき","時"]]],
    ["新しい駅ができたのに伴って、バスの通る道が変わった。",[[5,"でき","出来"]]],
    ["彼は多くのことができるゆえに、かえって進む道に迷った。",[[8,"でき","出来"]]],
    ["写真を撮りたいときに限って、電池が切れる。",[[7,"とき","時"]]],
    ["お風呂に入っているときに限って、電話が鳴る。",[[9,"とき","時"]]],
    ["大切な話をするときに限って、声が出なくなる。",[[7,"とき","時"]]],
    ["化粧をしていないときに限って、知り合いにばったり会う。",[[8,"とき","時"]]],
    ["留学できたとしても、生活費は自分で払う。",[[2,"でき","出来"]]],
    ["新しい駅ができたのを境に、自転車で通う人が少なくなった。",[[5,"でき","出来"]]],
    ["自転車を雨の中に置きっぱなしにするのはよくない。",[[19,"よくない","良くない"]]],
    ["事情も聞かずに出された結論に、どうして納得できるものか。",[[21,"でき","出来"]]],
    ["息ができないぐらい速く走った。",[[2,"でき","出来"]]],
    ["きみはもう一人でできるじゃないか。",[[8,"でき","出来"]]],
    ["交換できます。ただし、今日中に来てください。",[[2,"でき","出来"]]],
    ["おかわりはできます。ただし、ご飯だけです。",[[5,"でき","出来"]]],
    ["昨夜はとてもよく眠れました。",[[6,"よく","良く"]]],
    ["朝はここで待たないほうがいいよ。",[[12,"いい","良い"],[12,"いい","よい"],[9,"ほうが","方が"]]],
    ["駅で十分くらい待ちました。",[[2,"十分","10分"],[4,"くらい","ぐらい"]]],
    ["クラスには二十人ぐらいいます。",[[5,"二十人","20人"],[8,"ぐらい","くらい"]]],
    ["この本は千円くらいでした。",[[4,"千円","1000円"],[6,"くらい","ぐらい"]]],
    ["毎朝三キロぐらい走ります。",[[2,"三キロ","3キロ"],[5,"ぐらい","くらい"]]],
    ["京都に一週間くらいいました。",[[3,"一週間","1週間"],[6,"くらい","ぐらい"]]],
    ["雪が十センチぐらい積もりました。",[[2,"十センチ","10センチ"],[6,"ぐらい","くらい"]]],
    ["祖父は七十歳くらいに見えます。",[[3,"七十歳","70歳"],[6,"くらい","ぐらい"]]],
    ["今日は四時間ぐらい働きました。",[[3,"四時間","4時間"],[6,"ぐらい","くらい"]]],
    ["一日で五十ページくらい読みました。",[[3,"五十ページ","50ページ"],[8,"くらい","ぐらい"]]],
    ["水をコップ一杯ぐらい入れます。",[[5,"一杯","1杯"],[7,"ぐらい","くらい"]]],
  ]);
  // Contextual equivalences from reviewed learner answers. Check both the
  // original exercise and its raw text (including the unchanged target).
  // The positions never alter the reference sentence or its audio key.
  const reviewedScenes=new Map([
    ['N2-04-01.1qy14o5',{
      ja:'企画は正式に認められたものの、予算が足りず実施のめどは立っていない。',target:'ものの',at:11,
      forms:[[0,'企画','案'],[0,'企画','あん'],[6,'認められた','承認された'],[6,'認められた','しょうにんされた']]
    }],
    ['N2-04-01.jlhuwr',{
      ja:'仕事は見つかったものの、家からとても遠い。',target:'ものの',at:8,
      forms:[[2,'は','が']]
    }],
    ['N3-01-06.v5ik2d',{
      ja:'仕事が終わるたびに、使った道具を元の場所に戻す。',target:'たびに',at:6,register:true,
      forms:[[22,'す','します']]
    }]
  ]);
  function reviewedScene(c){
    const a=reviewedScenes.get(c?.key);
    return a&&c.origin==='bank'&&c.ja===a.ja&&c.at===a.at&&c.answer===a.target?a:null;
  }
  function literalLocksRaw(source){
    if(!source||!/[「『]/.test(source))return [];
    return [...source.matchAll(/[「『]([^」』]+)[」』](?=(?:という(?:字|文字|漢字|名前|店名|題名|表記)|と(?:書|か)いて|と(?:表示|印刷)され))/g)]
      .map(m=>({start:m.index+1,end:m.index+m[0].length-1,value:m[1]}));
  }
  function literalLocks(reference,source,offset){
    if(typeof source!=='string'||source.slice(offset,offset+reference.length)!==reference)return [];
    const a=[];
    for(const q of literalLocksRaw(source)){
      const begin=Math.max(offset,q.start),end=Math.min(offset+reference.length,q.end);
      if(begin<end)a.push([clean(reference.slice(0,begin-offset)).length,clean(reference.slice(0,end-offset)).length]);
    }
    return a;
  }
  // The writing prompt and the grader must agree about the exact answer
  // span. A visible sign outside a blank, or quoted speech, is not a lock.
  function literalNotice(c,reference=c?.ja,offset=0){
    if(!reference)return '';
    const locks=literalLocks(reference,c?.ja,offset);
    if(!locks.length)return '';
    const text=clean(reference);
    const kanji=locks.some(([a,b])=>/[一-龯々]/.test(text.slice(a,b)));
    return '<p class="literal-notice"><strong>引号内请保留原文'+(kanji?'的汉字':'写法')+'，其余部分可以用假名。</strong></p>';
  }
  const potentialIds=new Set(['kGV','kIV','kSV','kKR']);
  const verbRegister=[['なかった','ませんでした'],['た','ました'],['ない','ません'],['る','ます']];
  const aruRegister=[['なかった','ありませんでした'],['あった','ありました'],['ない','ありません'],['ある','あります']];
  const iruRegister=[['いなかった','いませんでした'],['いた','いました'],['いない','いません'],['いる','います']];
  const dekiruRegister=verbRegister.map(pair=>pair.map(value=>'でき'+value));
  // The second pair is just another spelling of the same two styles.
  const writtenDekiru=dekiruRegister.map(pair=>[...pair,...pair.map(form=>'出来'+form.slice(2))]);
  const aspectRegister=['て','で'].flatMap(join=>iruRegister.map(pair=>pair.map(value=>join+value)));
  const lowerCopulas={suki:'好き',hate:'嫌い',skill:'上手',bad:'下手'};
  const upperCopulas={
    'N3-01-17':'一方','N3-02-10':'わけ','N3-05-06':'ということ','N3-05-07':'とのこと','N3-06-03':'こと',
    'N2-01-10':'次第','N2-01-17':'ばかり','N2-06-10':'もの','N2-12-03':'もの','N2-12-04':'もの'
  };
  function finalSpan(c,reference,offset){
    return c?.origin==='bank'&&reference&&Number.isInteger(offset)&&offset>=0&&offset<=c.at&&
      c.ja.slice(offset,offset+reference.length)===reference&&/^[。！!？?]*$/.test(c.ja.slice(offset+reference.length));
  }
  function registerMorphology(c,reference,offset){
    if(!finalSpan(c,reference,offset))return null;
    const id=c.id,copula=c.band?upperCopulas[id]:lowerCopulas[id],want=clean(reference);
    let pairs=c.band?null:potentialIds.has(id)?verbRegister:id==='aru'||id==='there'?aruRegister:
      id==='iru'?iruRegister:id==='can'||id==='ability'?
      (reviewedForms.get(c.ja)?.some(([i,word,form])=>i>=offset&&word==='でき'&&form==='出来'&&
        /^(?:ませんでした|ました|ません|ます|なかった|ない|た|る)か?[。！!？?]*$/.test(c.ja.slice(i+word.length)))?
        writtenDekiru:dekiruRegister):
      ['now','result','habit','u11166'].includes(id)?aspectRegister:null;
    if(!copula&&!pairs)return null;
    const question=/[？?]$/.test(c.ja)||want.endsWith('か');
    if(copula){
      if(question)return null; // Declarative copulas only; don't invent だか.
      pairs=[[copula+'だ',copula+'です'],[copula+'だった',copula+'でした']];
    }
    // Identify the longest ending on both sides before comparing groups.
    // Never reinterpret 来られなかった as 来られなかっ＋た, even
    // if the shorter suffix would make an otherwise matching string.
    function parse(value,submitted=false){
      let q=value.endsWith('か');
      if(q){if(!question)return null;value=value.slice(0,-1)}
      let best=null;
      for(let i=0;i<pairs.length;i++)for(let j=0;j<pairs[i].length;j++){
        const suffix=pairs[i][j];
        if(value.endsWith(suffix)&&(!best||suffix.length>best.suffix.length))
          best={i,j,suffix,stem:value.slice(0,-suffix.length),q};
      }
      if(!best||submitted&&question&&best.j%2===1&&!q)return null;
      return best;
    }
    const target=parse(want);
    return target&&{parse,target};
  }
  function potentialRegister(c,reference=c?.ja,offset=0){
    return !!(potentialIds.has(c?.id)&&registerMorphology(c,reference,offset));
  }
  function registerFlexible(c,reference=c?.ja,offset=0){
    return predicateRegister(c,reference,offset)||!!registerMorphology(c,reference,offset)||
      !!(reviewedScene(c)?.register&&finalSpan(c,reference,offset));
  }
  const formalAdjNegative=[['くありませんでした','くなかった'],['くありません','くない']];
  // Second independent audit: exact sentence/offset spellings for real counters and established forms.
  const auditSpellings=new Map([
    ["いくら忙しくても、朝ご飯だけは食べる。",[[10,"ご飯","御飯"]]],
    ["おかわりはできます。ただし、ご飯だけです。",[[14,"ご飯","御飯"]]],
    ["お茶などはお土産にどうですか。",[[2,"など","等"]]],
    ["ここで昼ご飯を食べましょう。",[[4,"ご飯","御飯"]]],
    ["ここで朝ご飯を食べることができます。",[[4,"ご飯","御飯"]]],
    ["この小さい絵が百万円だとは、驚いた。",[[7,"百","100"]]],
    ["この店ではパンやケーキなどを売っています。",[[11,"など","等"]]],
    ["この店には学生向けの安い昼ご飯がある。",[[13,"ご飯","御飯"]]],
    ["この量なら二人で十分でしょう。",[[5,"二","2"]]],
    ["こんなに間違いが多いと、もう一度書かないでは済まない。",[[14,"一","1"]]],
    ["ご飯が温かいうちに、一緒に食べよう。",[[0,"ご飯","御飯"]]],
    ["ご飯だぞ、早く来い！",[[0,"ご飯","御飯"]]],
    ["ご飯と卵さえあれば、朝ご飯が作れる。",[[0,"ご飯","御飯"],[11,"ご飯","御飯"]]],
    ["ご飯の前にお菓子を食べちゃいけないよ。",[[0,"ご飯","御飯"]]],
    ["ご飯を作るのは父です。",[[0,"ご飯","御飯"]]],
    ["ご飯を食べた後で散歩します。",[[0,"ご飯","御飯"]]],
    ["ご飯を食べようとしたとき、友達が来た。",[[0,"ご飯","御飯"]]],
    ["ご飯を食べ終わったら、皿を洗おう。",[[0,"ご飯","御飯"]]],
    ["さっき昼ご飯を食べた。",[[4,"ご飯","御飯"]]],
    ["その案はもう一度考えるに足る内容だ。",[[6,"一","1"]]],
    ["たとえ忙しくても、家族とご飯を食べたい。",[[12,"ご飯","御飯"]]],
    ["どうして朝ご飯を食べなかったの？",[[5,"ご飯","御飯"]]],
    ["にんじんなどの野菜を加える。",[[4,"など","等"]]],
    ["もうご飯を食べてるの？",[[2,"ご飯","御飯"]]],
    ["もう一度挑戦したとしたところで、方法が同じなら結果も変わらない。",[[2,"一","1"]]],
    ["もう一度聞いたとしたところで、意味は分からないだろう。",[[2,"一","1"]]],
    ["もう一度聴けるものなら、あの日の演奏を生で聴いてみたい。",[[2,"一","1"]]],
    ["やり直せるものなら、昨日のテストをもう一度受けたい。",[[19,"一","1"]]],
    ["スマホなどはかばんに入れてください。",[[3,"など","等"]]],
    ["パンの代わりに、朝はご飯を食べます。",[[10,"ご飯","御飯"]]],
    ["パンもしくはご飯をお選びください。",[[6,"ご飯","御飯"]]],
    ["一か月ぶりに家でご飯を作った。",[[8,"ご飯","御飯"]]],
    ["一万円どころの話ではない。切符だけで三万円だ。",[[0,"一","1"],[18,"三","3"]]],
    ["一人で住むなら、この広さで十分です。",[[0,"一","1"]]],
    ["一人で食べるご飯はなんだかさびしいものだ。",[[6,"ご飯","御飯"]]],
    ["一人ひとりの進み方に即して、宿題の量を変えている。",[[0,"一","1"]]],
    ["一人旅は気楽な反面、荷物を全部自分で運ぶ必要がある。",[[0,"一","1"]]],
    ["一泊二日、二人で一万円でした。",[[2,"二","2"],[5,"二","2"],[8,"一","1"]]],
    ["一緒にお昼ご飯を食べに行こう。",[[5,"ご飯","御飯"]]],
    ["一緒に昼ご飯を食べませんか。",[[4,"ご飯","御飯"]]],
    ["七時までに晩ご飯を作ります。",[[6,"ご飯","御飯"]]],
    ["予算は一万円以下に抑えたい。",[[3,"一","1"]]],
    ["交通費は出ないが、昼ご飯がつくだけましだ。",[[10,"ご飯","御飯"]]],
    ["交通費を除いて、旅行にかかったお金は全部で二万円だった。",[[21,"二","2"]]],
    ["京都ではお寺などを見ました。",[[6,"など","等"]]],
    ["京都では寺や神社などを巡った。",[[8,"など","等"]]],
    ["今夕ご飯を作っています。",[[2,"ご飯","御飯"]]],
    ["今夜は自分でご飯を作らなくてはいけない。",[[6,"ご飯","御飯"]]],
    ["今年の祭りは二日間の予定です。",[[6,"二","2"]]],
    ["今日の昼ご飯は魚とご飯でした。",[[4,"ご飯","御飯"],[9,"ご飯","御飯"]]],
    ["今日はまだ朝ご飯を食べていない。",[[6,"ご飯","御飯"]]],
    ["今日は昼ご飯を食べていく。",[[4,"ご飯","御飯"]]],
    ["今日合格すれば、もう一度受けずに済む。",[[10,"一","1"]]],
    ["休みの日は散歩などに行きます。",[[7,"など","等"]]],
    ["休みの日は自分でご飯を作る。",[[8,"ご飯","御飯"]]],
    ["会議が終わった。それから、みんなで昼ご飯を食べた。",[[18,"ご飯","御飯"]]],
    ["会議には部長や課長などが出席した。",[[9,"など","等"]]],
    ["何時から夕ご飯を作りますか。",[[5,"ご飯","御飯"]]],
    ["兄は三度目にして留学の夢をかなえた。",[[2,"三","3"]]],
    ["十八歳にして初めて自分でご飯を炊いた。",[[12,"ご飯","御飯"]]],
    ["十年後の自分の姿は今の私には想像し得ない。",[[0,"十","10"]]],
    ["午後二時までここで昼ご飯が食べられます。",[[10,"ご飯","御飯"]]],
    ["卒業から十年後、同じ会社で働くとは思わなかった。",[[4,"十","10"]]],
    ["取引先の社名を聞き損なって、もう一度確認させてもらった。",[[16,"一","1"]]],
    ["名前や住所などをここに書きます。",[[5,"など","等"]]],
    ["夏は水などをたくさん飲みます。",[[3,"など","等"]]],
    ["大雨による休校は今月二回目だ。",[[10,"二","2"]]],
    ["妹はピアノなどが弾けます。",[[5,"など","等"]]],
    ["子どもが自分でご飯を食べ始めた。",[[7,"ご飯","御飯"]]],
    ["子どもの顔はご飯粒だらけだ。",[[6,"ご飯","御飯"]]],
    ["子供たちは公園でサッカーなどをします。",[[12,"など","等"]]],
    ["学生にとって一万円は大きなお金だ。",[[6,"一","1"]]],
    ["家賃が八万円以下の部屋がいい。",[[3,"八","8"]]],
    ["弁当があれば、昼ご飯を買わずに済む。",[[8,"ご飯","御飯"]]],
    ["弟はご飯を四杯も食べた。",[[2,"ご飯","御飯"]]],
    ["弟はご飯を食べたかと思うと、もうお菓子を探している。",[[2,"ご飯","御飯"]]],
    ["彼女は四度目の挑戦にして初めて決勝に進んだ。",[[3,"四","4"]]],
    ["忙しいと朝ご飯を抜きがちになる。",[[5,"ご飯","御飯"]]],
    ["忙しくて、昼ご飯を食べそびれた。",[[6,"ご飯","御飯"]]],
    ["戻れるものなら、もう一度子どもに戻りたい。",[[10,"一","1"]]],
    ["手を洗ってからご飯を食べます。",[[7,"ご飯","御飯"]]],
    ["手を洗ってからでないと、ご飯は食べられません。",[[12,"ご飯","御飯"]]],
    ["授業では発音や文法などを学びます。",[[9,"など","等"]]],
    ["教科書の説明に照らして、答えをもう一度考えた。",[[17,"一","1"]]],
    ["教育、医療、福祉など幅広い分野にわたって、両市の交流が進んだ。",[[8,"など","等"]]],
    ["昨夜は家族四人で晩ご飯を作りました。",[[9,"ご飯","御飯"]]],
    ["昼ご飯はカレーではありませんでした。",[[1,"ご飯","御飯"]]],
    ["昼ご飯はカレーにします。",[[1,"ご飯","御飯"]]],
    ["昼ご飯は十二時ごろ食べます。",[[1,"ご飯","御飯"]]],
    ["昼ご飯は十二時です。なお、飲み物はご自分でお持ちください。",[[1,"ご飯","御飯"]]],
    ["昼ご飯も食べられないくらい忙しかった。",[[1,"ご飯","御飯"]]],
    ["昼ご飯を食べたばかりなのに、もうお腹がすいた。",[[1,"ご飯","御飯"]]],
    ["昼ご飯抜きで午後三時まで働いた。",[[1,"ご飯","御飯"]]],
    ["時間がなくて昼ご飯を食べませんでした。",[[7,"ご飯","御飯"]]],
    ["月に一万円ずつ貯めれば、一年で十二万円になる。",[[2,"一","1"],[12,"一","1"],[15,"十二","12"]]],
    ["月曜から金曜まで、つまり五日間休みます。",[[12,"五","5"]]],
    ["朝、犬にご飯をやります。",[[4,"ご飯","御飯"]]],
    ["朝ご飯について皆に聞いた。",[[1,"ご飯","御飯"]]],
    ["朝ご飯はいつもパンです。",[[1,"ご飯","御飯"]]],
    ["朝ご飯はパンではありません。",[[1,"ご飯","御飯"]]],
    ["朝ご飯をまだ食べていません。",[[1,"ご飯","御飯"]]],
    ["朝ご飯を作り終わる前に、子どもが起きた。",[[1,"ご飯","御飯"]]],
    ["朝ご飯を食べて、家を出ます。",[[1,"ご飯","御飯"]]],
    ["朝ご飯を食べないで学校へ行きました。",[[1,"ご飯","御飯"]]],
    ["朝ご飯を食べないまま家を出た。",[[1,"ご飯","御飯"]]],
    ["朝ご飯を食べなかった。だから、お腹がすいた。",[[1,"ご飯","御飯"]]],
    ["朝ご飯を食べることなく、家を出た。",[[1,"ご飯","御飯"]]],
    ["朝はパンかご飯を食べます。",[[5,"ご飯","御飯"]]],
    ["朝はパンはもちろん、ご飯も食べられます。",[[10,"ご飯","御飯"]]],
    ["朝は果物などを食べます。",[[4,"など","等"]]],
    ["机や椅子などを外に運んだ。",[[4,"など","等"]]],
    ["来月の一日に鍵を受け取る予定です。",[[3,"一","1"]]],
    ["毎月一万円ずつ貯金することにしている。",[[2,"一","1"]]],
    ["水を入れないことには、ご飯は炊けない。",[[11,"ご飯","御飯"]]],
    ["水泳などの運動が好きです。",[[2,"など","等"]]],
    ["海にごみを捨てるなど、非常識極まりない。",[[8,"など","等"]]],
    ["熱やせきなどがありますか？",[[4,"など","等"]]],
    ["父が帰らない限り、晩ご飯は始まらない。",[[10,"ご飯","御飯"]]],
    ["父は朝ご飯を作り始めた。",[[3,"ご飯","御飯"]]],
    ["犬にご飯をやらなくちゃ。",[[2,"ご飯","御飯"]]],
    ["町の人口はこの十年間減り続けている。",[[7,"十","10"]]],
    ["祖母においしいと言おうものなら、ご飯を三杯も出される。",[[16,"ご飯","御飯"]]],
    ["窓のない部屋から空が見えるなどあり得ない。",[[13,"など","等"]]],
    ["答えが分からないので、もう一度読むほかない。",[[13,"一","1"]]],
    ["誰と昼ご飯を食べましたか。",[[3,"ご飯","御飯"]]],
    ["遅く起きて、朝ご飯を食べ損なった。",[[7,"ご飯","御飯"]]],
    ["鉛筆や消しゴムなどを持ってきてください。",[[7,"など","等"]]],
    ["開票前に結果を発表するなど、手順を誤ったとしか思えない。",[[11,"など","等"]]],
    ["難しい言葉抜きでもう一度話してください。",[[10,"一","1"]]],
    ["顔を洗います。それから、朝ご飯を食べます。",[[13,"ご飯","御飯"]]],
    ["駅で新聞や雑誌などを買った。",[[7,"など","等"]]],
    ["鳥や魚などの写真を撮った。",[[3,"など","等"]]],
  ]);
  // These are intentionally whole-sentence, scene-local alternatives;
  // they are not available for fixed-width fills or unrelated lessons.
  const auditOpen=new Map([
    ['授業の間、みんな先生の話を聞いていた。',[
      'みんな、授業の間、先生の話を聞いていた。','みんな、授業の間、先生の話を聞いていました。',
      '授業の間、みんなが先生の話を聞いていた。','授業の間、みんなが先生の話を聞いていました。',
      'みんなは授業の間、先生の話を聞いていた。','みんなは授業の間、先生の話を聞いていました。']],
    ['展示に先立って、絵の写真を撮りました。',[
      '展示に先立って、私たちは絵の写真を撮りました。','展示に先立って、私たちは絵の写真を撮った。',
      '私たちは展示に先立って、絵の写真を撮りました。','私たちは展示に先立って、絵の写真を撮った。',
      '展示に先立って、絵の写真を撮った。']]
  ]);
  // Same-word spellings in reviewed sentences only. Positions are UTF-16 offsets.
  const contextSpellingAudit=new Map([
    ["そのとき、私は学生ではありませんでした。",[[2,"とき","時"]]],
    ["小さいときは折り紙が下手でした。",[[3,"とき","時"]]],
    ["ここは静かなので、よく勉強できます。",[[13,"でき","出来"]]],
    ["何度も練習したけれども、まだできません。",[[14,"でき","出来"]]],
    ["信号が赤いときは道を渡ってはいけない。",[[5,"とき","時"]]],
    ["今日中に手紙を送らないといけません。",[[0,"今日中","きょう中"]]],
    ["走るときは軽い靴がほしいです。",[[2,"とき","時"]]],
    ["出発の準備はもうできました。",[[8,"でき","出来"]]],
    ["試験の前に友達に来られて、勉強できなかった。",[[15,"でき","出来"]]],
    ["新しい橋ができて駅まで歩いて行けるようになった。",[[5,"でき","出来"]]],
    ["サイズが小さければ、交換できます。",[[12,"でき","出来"]]],
    ["今日中に返事が来なければ、明日電話します。",[[0,"今日中","きょう中"]]],
    ["サイズが合わない場合は、返品できます。",[[14,"でき","出来"]]],
    ["容量が足りない。それで、保存できない。",[[14,"でき","出来"]]],
    ["この絵を今日中に描いてしまう。",[[4,"今日中","きょう中"]]],
    ["今日中には仕事が終わりそうにない。",[[0,"今日中","きょう中"]]],
    ["参加できるかどうか今日中に教えてください。",[[9,"今日中","きょう中"],[2,"でき","出来"]]],
    ["予約したんですが、確認をお願いできますか？",[[15,"でき","出来"]]],
    ["少し大きいんですが、交換できますか？",[[12,"でき","出来"]]],
    ["昨夜は一睡もできなかった。",[[6,"でき","出来"]]],
    ["この店では千円未満でも食事ができます。",[[14,"でき","出来"]]],
    ["招待券一枚につき二名まで入場できます。",[[14,"でき","出来"]]],
    ["三年かかってようやく新しい橋ができた。",[[15,"でき","出来"]]],
    ["お金を払ってからでないと、持って帰ることはできません。",[[21,"でき","出来"]]],
    ["予定が決まってからでないと、部屋を予約できません。",[[19,"でき","出来"]]],
    ["参加者の人数が分かってからでないと、必要な予算を計算できません。",[[26,"でき","出来"]]],
    ["姉が教えてくれたおかげで、一人で料理ができた。",[[19,"でき","出来"]]],
    ["練習を続けたおかげで、最後まで走ることができた。",[[20,"でき","出来"]]],
    ["電池が切れたために、友達に連絡できなかった。",[[15,"でき","出来"]]],
    ["悲しみのあまり、姉は食事もできなかった。",[[13,"でき","出来"]]],
    ["外国で生活したからこそ、自分の国の良さに気づくことができた。",[[26,"でき","出来"]]],
    ["担当者が休みだったものですから、詳しい事情をお伝えできませんでした。",[[25,"でき","出来"]]],
    ["電話による予約はできません。",[[8,"でき","出来"]]],
    ["必要な数字さえそろえば、今日中に結果を出せます。",[[12,"今日中","きょう中"]]],
    ["事実を確認しないことには、その情報が正しいか判断できない。",[[24,"でき","出来"]]],
    ["学生の作品にしては、細かいところまでよくできている。",[[20,"でき","出来"]]],
    ["計算するときは、余白を使ってもかまわない。",[[4,"とき","時"]]],
    ["明日は休みとはいえ、あまり夜更かしはできない。",[[18,"でき","出来"]]],
    ["明日は休みだ。つまり、今日中に買う必要があるということだ。",[[11,"今日中","きょう中"]]],
    ["試験が終わった彼は笑っている。よくできたとみえる。",[[17,"でき","出来"]]],
    ["自分が悪いときはすぐに謝るべきだ。",[[5,"とき","時"]]],
    ["夜遅く帰るときは家に連絡するべきだ。",[[5,"とき","時"]]],
    ["体の調子が悪いときは無理せずに休むべきだ。",[[7,"とき","時"]]],
    ["眠いときに車を運転するべきではない。",[[2,"とき","時"]]],
    ["休むときは朝のうちに先生に伝えることになっている。",[[2,"とき","時"]]],
    ["出発するときに忘れ物がないか確かめるようにする。",[[4,"とき","時"]]],
    ["お腹がすいたときは食べ物を買いに行かないようにしている。",[[6,"とき","時"]]],
    ["忙しいときでもその日のうちに返事を書くようにしている。",[[3,"とき","時"]]],
    ["彼は走ることさえできなかった。",[[8,"でき","出来"]]],
    ["専門家でさえ理由を説明できない現象が残っている。",[[11,"でき","出来"]]],
    ["駅ができてから町の様子が変わり始めた。",[[2,"でき","出来"]]],
    ["結果に納得できず、同じ条件で実験をし直した。",[[5,"でき","出来"]]],
    ["所有するよりも必要なときだけ借りるという考え方が広まりつつある。",[[10,"とき","時"]]],
    ["久しぶりに会えただけに、帰るときはとても寂しかった。",[[14,"とき","時"]]],
    ["自分で作った物だけに、壊れたときは悲しかった。",[[14,"とき","時"]]],
    ["よく勉強しただけに、合格したときはうれしかった。",[[14,"とき","時"]]],
    ["簡単そうに見えるだけに、失敗したときは驚いた。",[[16,"とき","時"]]],
    ["責任が重いゆえに、一人で決めることはできない。",[[18,"でき","出来"]]],
    ["相手の力が分からないことには、どんな練習が必要か判断できない。",[[26,"でき","出来"]]],
    ["複数の資料を比べないことには、この数字が正しいかどうか判断できない。",[[29,"でき","出来"]]],
    ["出発の前日までに連絡があった場合に限り、予約を変更できます。",[[25,"でき","出来"]]],
    ["保護者の同意がある場合に限り、提出期限を一週間延長できます。",[[25,"でき","出来"]]],
    ["形式を問わず、未発表の作品であれば応募できます。",[[19,"でき","出来"]]],
    ["参加するかどうかにかかわらず、今日中に返事をください。",[[15,"今日中","きょう中"]]],
    ["当時の生活についての知識抜きでは、作品の背景は理解できない。",[[25,"でき","出来"]]],
    ["先生方の力なくしては、卒業はできなかった。",[[14,"でき","出来"]]],
    ["町の人の協力なくしては、この川をきれいにできない。",[[20,"でき","出来"]]],
    ["自信なくしては、大勢の前で堂々と話すことはできない。",[[21,"でき","出来"]]],
    ["本人確認ができない場合、登録内容の変更は承りかねます。",[[5,"でき","出来"]]],
    ["新しい橋ができれば、駅までの時間は短くなると考えられる。",[[5,"でき","出来"]]],
    ["地図にないので、この道は最近できたものだと思われる。",[[14,"でき","出来"]]],
    ["全員の同意が必要なら、一人でも反対すれば実施できないということになる。",[[22,"でき","出来"]]],
    ["近くに店ができたので、遠くまで行かずに済む。",[[5,"でき","出来"]]],
    ["かつての姿を損なうことなく、建物の内部を新しくすることができた。",[[28,"でき","出来"]]],
    ["初めての賞を手にしたとき、彼はどんなに誇らしかったことだろう。",[[10,"とき","時"]]],
    ["友達が困ったときは、お互いに助け合うものだ。",[[6,"とき","時"]]],
    ["自分が悪いときは先に謝るものだ。",[[5,"とき","時"]]],
    ["電車を待つときは並んで待つものだ。",[[5,"とき","時"]]],
    ["他人の文章を引用するときは、どこから取ったのかを明らかにするものだ。",[[10,"とき","時"]]],
    ["腹が立ったときに大事な決断をするものではない。",[[5,"とき","時"]]],
    ["道が分からないときは近くの人に聞くに限る。",[[7,"とき","時"]]],
    ["困ったときは一人で考えないに限る。",[[3,"とき","時"]]],
    ["行き詰まったときは、いったん図面から離れて現場に足を運ぶに限る。",[[6,"とき","時"]]],
    ["困ったときの友達の一言はこの上ない力になる。",[[3,"とき","時"]]],
    ["海外で暮らす私には、故郷の言葉を聞くときがこの上ない幸せだ。",[[18,"とき","時"]]],
    ["医者の意見に基づく新しい決まりができた。",[[16,"でき","出来"]]],
    ["一人で全部やっていては、今日中に終わらない。",[[12,"今日中","きょう中"]]],
    ["すべての判断を本社に任せていては、現地の変化に素早く対応できない。",[[28,"でき","出来"]]],
    ["当時の社会情勢を抜きにして、この作品の意味を正しく理解することはできない。",[[32,"でき","出来"]]],
    ["調査の対象は学生に限られている。したがって、結果をすべての年齢層に当てはめることはできない。",[[41,"でき","出来"]]],
    ["人も時間も足りない。要するに、今日中にはできない。",[[20,"でき","出来"],[15,"今日中","きょう中"]]],
    ["測定の回数が少なく、条件も異なる。要するに、この結果だけでは判断できない。",[[32,"でき","出来"]]],
    ["点検は明日実施します。なお、作業中も一部の機能は利用できます。",[[26,"でき","出来"]]],
  ]);
  function orthographicOptions(reference,source,offset,context=[]){
    if(typeof source!=='string'||source.slice(offset,offset+reference.length)!==reference)return [];
    const supplied=Object.hasOwn(orthography,source)?orthography[source]:[];
    const numbers=reviewedNumbers.get(source),forms=reviewedForms.get(source);
    const extra=auditSpellings.get(source),mixed=contextSpellingAudit.get(source);
    const candidates=numbers||forms||extra||mixed||context.length?[...supplied,...(numbers||[]),...(forms||[]),...(extra||[]),...(mixed||[]),...context]:supplied;
    return candidates.filter(([i,a])=>i>=offset&&i+a.length<=offset+reference.length&&source.slice(i,i+a.length)===a)
      .map(([i,a,b])=>[clean(reference.slice(0,i-offset)).length,clean(a),clean(b)]);
  }
  function alignedSpell(got,reference,pairs,variants=[],locks=[]){
    const want=clean(reference),options=new Map();
    function add(index,from,to){
      if(!from||!to||from===to||!want.startsWith(from,index)||locks.some(([l,h])=>index<h&&index+from.length>l))return;
      if(!options.has(index))options.set(index,[]);
      options.get(index).push([from,to]);
    }
    for(const [i,a,b] of variants)add(i,a,b);
    for(const [word,reading,i] of root.BiyoriContextReadings?.atomic?.(pairs)||pairs){
      const pos=clean(reference.slice(0,i)).length,a=clean(word),b=clean(reading);
      if(!/^[ぁ-ゖー]+$/.test(b))continue;
      add(pos,a,b);
      for(const k of sameReading[word+':'+b]||[])add(pos,a,k);
      if(word==='行'&&b==='ゆ'&&want.startsWith('行き先',pos))add(pos,a,'い');
      if(word==='皆'&&b==='みな'&&!/^皆(?:さん|様)/.test(want.slice(pos)))add(pos,a,'みんな');
      if(word==='開'&&b==='あ'&&/どあ[がは]$/.test(want.slice(0,pos))&&/^開[きくかい]/.test(want.slice(pos)))add(pos,a,'ひら');
      if(word==='何'&&want.startsWith('何と',pos))add(pos,a,b==='なん'?'なに':'なん');
      if(word==='七'&&want.startsWith('七時',pos))add(pos,a,b==='なな'?'しち':'なな');
      if(word==='六'&&b==='ろっ'&&want.startsWith('六きろ',pos))add(pos,a,'ろく');
      if(word.includes('十')&&/(?:じゅっ|じっ)(?=[かきくけこさしすせそたちつてとぱぴぷぺぽ])/.test(b))
        add(pos,a,b.replace(/じゅっ|じっ/,x=>x==='じゅっ'?'じっ':'じゅっ'));
      // Common intentional kana spellings, unlike arbitrary same-sound words.
      if(word==='友達')add(pos,a,'友だち');
      if(word==='子供')add(pos,a,'子ども');
    }
    for(const [surface,ruby] of [['美味しい','おいしい'],['綺麗','きれい'],['出来る','できる'],['下さい','ください'],['子供','こども'],['子ども','こども'],['友達','ともだち'],['友だち','ともだち'],['子供','子ども'],['友達','友だち']]){
      for(const [a,b] of [[surface,ruby],[ruby,surface]]){
        for(let i=want.indexOf(a);i!==-1;i=want.indexOf(a,i+a.length))add(i,a,b);
      }
    }
    const paths=Array.from({length:want.length+1},()=>new Set());paths[0].add(0);
    for(let i=0;i<want.length;i++)for(const j of paths[i]){
      if(got[j]===want[i])paths[i+1].add(j+1);
      for(const [a,b] of options.get(i)||[])if(got.startsWith(b,j))paths[i+a.length].add(j+b.length);
    }
    return paths.at(-1).has(got.length);
  }
  function match(c,input,reference=c.ja,offset=0,legacy=[],allowPredicate=true){
    if(c?.ja?.slice(offset,offset+reference.length)!==reference){
      const alternative=root.BiyoriContextReadings?.lookup(reference);
      if(alternative)return spell(input,reference,alternative,0,reference);
    }
    const pairs=readingsFor(c);
    const rp=pairs.length?pairs:legacy;
    const scene=reviewedScene(c);
    if(spell(input,reference,rp,offset,c?.ja,scene&&(!scene.register||allowPredicate)?scene.forms:undefined))return true;
    const got=clean(input),want=clean(reference);
    if(allowPredicate&&predicateRegister(c,reference,offset)){
      // Only this verified predicate span can change. These spelling pairs
      // are tied to its last word, not global 方/良 substitutions.
      const canonical=want.replace(/です$/,'');
      let stem=got.replace(/です$/,'');
      const negative=formalAdjNegative.find(([form])=>got.endsWith(form));
      if(negative&&canonical.endsWith(negative[1]))stem=got.slice(0,-negative[0].length)+negative[1];
      if(c.id==='good')stem=stem.replace(/良(?=くない$|かった$)/,'よ');
      if(c.id==='advice'||c.id==='avoid')stem=stem.replace(/方がいい$/,'ほうがいい');
      if(c.id==='wish')stem=stem.replace(/欲しい$/,'ほしい');
      const restored=stem+(want.endsWith('です')?'です':'');
      if(stem&&restored!==got&&spell(c.ja.slice(0,offset)+restored,c.ja,rp,0,c.ja))return true;
    }
    // The そこに N があります pattern explicitly permits both styles.
    const morph=(allowPredicate||c?.id==='there')&&registerMorphology(c,reference,offset);
    if(morph){
      const {parse,target}=morph,reply=parse(got,true);
      if(reply?.i===target.i&&spell(reply.stem+target.suffix+(target.q?'か':''),reference,rp,offset,c.ja))return true;
    }
    return false;
  }
  function spell(input,reference,readings=[],offset=0,source=reference,context=[]){
    const got=clean(input),want=clean(reference);
    if(!got||!want||got.length>720||want.length>720)return false;
    if(got===want)return true;
    const variants=orthographicOptions(reference,source,offset,context),locks=literalLocks(reference,source,offset);
    const packed=root.BiyoriContextReadings?.lookup(reference);
    const aligned=sliceReadings(reference,readings,offset);
    // An exact sentence-specific alignment takes precedence over a phrase
    // lookup, which in turn takes precedence over legacy dictionary cues.
    if(aligned.length||packed){
      const covered=aligned.reduce((n,[w])=>n+(w.match(/[一-龯々]/g)||[]).length,0);
      if(aligned.length&&covered===(reference.match(/[一-龯々]/g)||[]).length)return alignedSpell(got,reference,aligned,variants,locks);
      if(packed)return alignedSpell(got,reference,packed,variants,locks);
    }
    if(variants.length||locks.length)return alignedSpell(got,reference,aligned,variants,locks);
    // Legacy lessons can supply pairs without offsets. This fallback is
    // intentionally not used for the aligned banks above.
    const options=new Map(),add=(a,b)=>{if(!a||!b||a===b)return;if(!options.has(a[0]))options.set(a[0],[]);options.get(a[0]).push([a,b])};
    for(const [w,k] of [...baseReadings,...readings]){
      if(!w||!k||!/[一-龥々]/.test(w))continue;
      const a=clean(w),b=clean(k);if(!/^[ぁ-ゖー]+$/.test(b))continue;
      if(want.includes(a))add(a,b);
      if(['美味しい','綺麗','出来る','下さい','子供','子ども','友達','友だち'].includes(w)&&want.includes(b))add(b,a);
    }
    const paths=Array.from({length:want.length+1},()=>new Set());paths[0].add(0);
    for(let i=0;i<want.length;i++)for(const j of paths[i]){
      if(got[j]===want[i])paths[i+1].add(j+1);
      for(const [surface,ruby] of options.get(want[i])||[])if(want.startsWith(surface,i)&&got.startsWith(ruby,j))paths[i+surface.length].add(j+ruby.length);
    }
    return paths.at(-1).has(got.length);
  }
  // A verified reading contrast is a spelling error only if the rest of
  // this exact sentence matches. Never toggle voicing for a kanji globally.
  // The expected ruby comes from the same aligned spans as the answer view.
  const readingContrasts=[
    ['体育祭を開ける','開ける','あける','这里是「体育祭を開く（ひらく）」的可能形「開ける（ひらける）」，意思是能举行运动会，不读「あける」。'],
    ['ごみ箱','箱','はこ','「ごみ箱」读作「ごみばこ」。这里有连浊，「箱」读「ばこ」，不读单独使用时的「はこ」。'],
    ['全部箱','箱','ばこ','这里要断成「全部／箱に入れて」。意思是“全都放进箱子里”，「箱」独立使用，读「はこ」。'],
    ['腕時計','時計','とけい','「腕時計」读作「うでどけい」。这里「時計」的开头发生连浊，读「どけい」。'],
    ['みそ汁','汁','しる','「みそ汁」读作「みそじる」。这里「汁」发生连浊，读「じる」。'],
    ['在庫切れ','切れ','きれ','「在庫切れ」读作「ざいこぎれ」，意思是“缺货”。这里的「切れ」读「ぎれ」。']
  ];
  function readingIssue(c,input){
    const value=clean(input);
    if(!value||value.length>720||!c?.ja)return '';
    for(const [phrase,part,bad,note] of readingContrasts){
      if(!value.includes(bad)||!c.ja.includes(phrase))continue;
      const at=c.ja.indexOf(phrase)+phrase.length-part.length;
      const pairs=readingsFor(c);
      const idx=pairs.findIndex(([word,kana,pos])=>word===part&&pos===at&&kana!==bad);
      if(idx<0||alignedSpell(value,c.ja,pairs))continue;
      const contrast=pairs.slice();contrast[idx]=[part,bad,at];
      if(alignedSpell(value,c.ja,contrast))return note;
    }
    return '';
  }
  function numberJoinIssue(c,input){
    const value=clean(input);
    const combined=value.replace(/(\d)[\s。、，,.!！?？・「」『』"“”]+(?=\d)/g,'$1').replace(/[.,](?=\d)/g,'');
    if(!c?.ja||value===combined)return '';
    const refs=unique([c.ja,...array(c.alts)]);
    if(refs.some(ref=>match(c,value,ref))||!refs.some(ref=>match(c,combined,ref)))return '';
    return '数字中间的符号不能忽略。例如 5.0 不是 50，请核对题目的数值。';
  }
  // Diagnose a known mistake only when the rest of this same existence
  // sentence matches. The annotated particle being に does not make an
  // incorrect predicate a particle error.
  function existenceIssue(c,input){
    if(c?.id!=='there'||c.answer!=='に'||c.origin!=='bank')return null;
    const morph=registerMorphology(c,c.ja,0);
    if(!morph)return null;
    const {target,parse}=morph,value=clean(input),reply=parse(value,true);
    if(!reply)return null;
    const pairs=readingsFor(c),restored=reply.stem+target.suffix+(target.q?'か':'');
    const same=s=>spell(s,c.ja,pairs,0,c.ja);
    if(same(restored)){
      if(reply.i===target.i)return null;
      // aruRegister is ordered: past negative, past positive, non-past
      // negative, non-past positive. Do not call a polarity change tense.
      const time=(target.i<2)!==(reply.i<2),polarity=target.i%2!==reply.i%2;
      const tense=target.i<2?'过去':'非过去',positive=target.i%2?'肯定':'否定';
      return {type:time?'时态':'变形',
        note:time?'这是'+tense+'时态'+(polarity?'，并且要用'+positive+'形式':'')+'。比较句尾「'+aruRegister[target.i].join('／')+'」。':
          '这里需要'+positive+'形式：「'+aruRegister[target.i].join('／')+'」。'};
    }
    const head=c.ja.slice(0,c.at);
    for(const wrong of unique([...(particleChoices[c.answer]||[]),...c.distractors.filter(isParticle)])){
      if(wrong===c.answer)continue;
      for(let i=restored.indexOf(wrong);i>=0;i=restored.indexOf(wrong,i+wrong.length)){
        if(spell(restored.slice(0,i),head,pairs,0,c.ja)&&same(restored.slice(0,i)+c.answer+restored.slice(i+wrong.length)))
          return {type:'助词',note:'这里表示人或物存在的位置，用「に」，不用「'+wrong+'」。'};
      }
    }
    return null;
  }
  // Grade normal kana, punctuation, and register as before, but do not
  // let those leniencies turn a different written sign/name into the original.
  // Inspect the raw answer ONLY for spans that the notice promised to lock.
  // Quotation delimiters are optional; punctuation inside them is not.
  function preservesLiteral(source,raw){
    if(!source||!/[「『]/.test(source))return true;
    const spans=literalLocksRaw(source);
    if(!spans.length)return true;
    const text=String(raw??'').normalize('NFC');
    const quotes=[];
    for(const re of [/「([^「」]*)」/g,/『([^『』]*)』/g,/｢([^｢｣]*)｣/g,/“([^“”]*)”/g,/"([^"]*)"/g])
      for(const m of text.matchAll(re))quotes.push([m.index+1,m.index+m[0].length-1,m[1]]);
    let cursor=0;
    for(const {value} of spans){
      const literal=value.normalize('NFC');
      let i=text.indexOf(literal,cursor);
      while(i>=0){
        const end=i+literal.length;
        const around=quotes.filter(([l,h])=>l<=i&&end<=h);
        // Don't turn 「に入口」 or 「はると」 into the required name by
        // silently moving the quote boundary. One decorative quote around
        // an entire sentence is distinct from a quote around the target.
        if(!around.length||around.some(([l,h])=>l===i&&h===end)||
           around.every(([l,h])=>i>l&&end<h&&!clean(text.slice(0,l-1))&&!clean(text.slice(h+1))))break;
        i=text.indexOf(literal,i+1);
      }
      if(i<0)return false;
      cursor=i+literal.length;
    }
    return true;
  }
  // Reviewed same-meaning forms for specific conditional ～と scenes.
  // Keep the condition connector and tense; this is not free synonym grading.
  const conditionalToAlternatives=new Map([
    ['春になると、この川に魚が戻ってくる。',['春になると、この川に魚が戻ってきます。','春になると、魚がこの川に戻ってくる。','春になると、魚がこの川に戻ってきます。']],
    ['このボタンを押すと、画面が消えます。',['このボタンを押すと、画面が消える。','このボタンを押すと、画面は消えます。','このボタンを押すと、画面は消える。']],
    ['角を右に曲がると、郵便局があります。',['角を右に曲がると、郵便局がある。']],
    ['私が家に帰ると、犬が玄関まで走ってくる。',['私が家に帰ると、犬が玄関まで走ってきます。','家に帰ると、犬が玄関まで走ってくる。','家に帰ると、犬が玄関まで走ってきます。']],
    ['コーヒーを飲むと、夜眠れなくなる。',['コーヒーを飲むと、夜眠れなくなります。','コーヒーを飲むと、夜は眠れなくなる。','コーヒーを飲むと、夜は眠れなくなります。']],
    ['気温が下がると、窓が曇る。',['気温が下がると、窓が曇ります。']],
    ['テストが近づくと、図書館は混みます。',['テストが近づくと、図書館が混みます。','テストが近づくと、図書館は混む。','テストが近づくと、図書館が混む。']],
    ['母はこの歌を聞くと、いつも笑う。',['母はこの歌を聞くと、いつも笑います。']],
    ['暗証番号を三回間違えると、カードが使えなくなります。',['暗証番号を三回間違えると、カードが使えなくなる。','暗証番号を3回間違えると、カードが使えなくなります。','暗証番号を3回間違えると、カードが使えなくなる。']],
    ['ドアを開けると、猫が入ってきた。',['ドアを開けると、猫が入ってきました。','ドアを開けると、猫が中に入ってきました。']],
    ['ここを押すと、水が出ます。',['ここを押すと、水が出る。']],
    ['春になると、庭に花が咲きます。',['春になると、庭に花が咲く。','春になると、花が庭に咲きます。','春になると、花が庭に咲く。']],
    ['橋を渡ると、右に駅があります。',['橋を渡ると、右に駅がある。','橋を渡ると、右手に駅がある。']]
  ]);
  const isConditionalTo=c=>c?.origin==='bank'&&['u6651','N3-03-01'].includes(c.id)&&
    Number.isSafeInteger(c.at)&&c.at>=0&&c.answer.endsWith('と')&&c.ja.slice(c.at,c.at+c.answer.length)===c.answer;
  function conditionalToModels(c){
    if(!isConditionalTo(c))return [];
    const pos=c.at+c.answer.length-1;
    const base=[c.ja,pos,readingsFor(c)];
    const models=[base];
    for(const ref of unique([...c.alts,...(conditionalToAlternatives.get(c.ja)||[])])){
      const end=ref.indexOf(c.answer+'、');
      const asciiEnd=ref.indexOf(c.answer+',');
      const where=end!==-1?end:asciiEnd!==-1?asciiEnd:ref.startsWith(c.ja.slice(0,pos+1))?c.at:-1;
      if(where<0)continue;
      const mark=where+c.answer.length-1;
      models.push([ref,mark,root.BiyoriContextReadings?.lookup(ref)||[]]);
    }
    return models;
  }
  function conditionalToIssue(c,input){
    if(!clean(input).includes('を'))return null;
    for(const [ref,mark,readings] of conditionalToModels(c)){
      const wrong=ref.slice(0,mark)+'を'+ref.slice(mark+1);
      if(spell(input,wrong,readings,0,ref))return {type:'助词',note:'这里是条件「～と」，表示“一……就……”。动词后接「と」，不能写「を」。'};
    }
    return null;
  }
  // Reviewed N5 は models with a sentence-final nominal predicate. Do
  // not infer the part of speech merely because a model ends in です.
  const nominalTopicModels=new Set([
    '私は大学の一年生です。','明日は朝から雨です。','この店は今日休みです。',
    '朝ご飯はいつもパンです。','私の好きなことは映画を見ることです。',
    'トイレは階段の右です。'
  ]);
  const isNominalTopicModel=c=>c?.id==='wa'&&c.answer==='は'&&c.origin==='bank'&&nominalTopicModels.has(c.ja);
  const allowsTopicCopulaPlain=c=>isNominalTopicModel(c)&&c.ja==='私は大学の一年生です。';
  function nominalTopicStemMatches(c,stem){
    return !!stem&&stem.length<=240&&unique([c.ja,...array(c.alts)]).some(ref=>
      clean(ref).endsWith('です')&&match(c,stem+'です',ref,0,[],false));
  }
  function nounCopulaIssue(c,input,{fixed=false}={}){
    if(allowsTopicCopulaPlain(c)&&/^(?:大学|だいがく)の(?:一|1|いち)(?:年生|ねんせい)(?:だ|です)$/.test(clean(input))){
      return {type:'助词',title:'句子成立，但没练到「は」',
        note:'日常对话里可以省掉「我」。这题专练主题助词「は」，需要写出一个主题才能检验用法。'};
    }
    if(!isNominalTopicModel(c)||!nominalTopicStemMatches(c,clean(input)))return null;
    // Check the complete sentence, never treat an unrelated phrase's final
    // noun or a natural answer with だ as missing です.
    const plain=allowsTopicCopulaPlain(c)&&!fixed;
    return {type:'接续', title:plain?'句尾少了「だ／です」':'句尾少了「です」',
      note:'「は」用对了，它标记话题。后面是名词性谓语，'+
        (plain?'「一年生」后，普通体用「だ」，礼貌体用「です」，这题两种都可以。':
          '按参考句的礼貌说法，在名词后补「です」。')};
  }
  // Full-sentence composition only: alter a reviewed sentence-final
  // predicate or an explicitly redundant first-person topic. Never accept
  // a missing target, a missing predicate, or a change in tense/polarity.
  const compositionFixedIds=new Set('da desu datta deshita janai janakatta dewaarimasen dewaPast ipol masu masen mashita mx dict neg past vx godan ichidan suru kuru ja exist courtesy ohum ghum kGV kIV kSV req3'.split(' '));
  const composePairs=[
    ...['て','で'].flatMap(t=>[['いる','います'],['いない','いません'],['いた','いました'],['いなかった','いませんでした']].map(([x,y])=>[t+x,t+y])),
    ['んだ','んです'],['のだ','のです'],['のだった','のでした'],
    ['分かる','分かります'],['分からない','分かりません'],['分かった','分かりました'],['分からなかった','分かりませんでした'],
    ['わかる','わかります'],['わからない','わかりません'],['わかった','わかりました'],['わからなかった','わかりませんでした'],
    ['なる','なります'],['なった','なりました'],['ならない','なりません'],['ならなかった','なりませんでした'],
    ['ある','あります'],['あった','ありました'],['ない','ありません'],['なかった','ありませんでした'],
    ['する','します'],['した','しました'],['しない','しません'],['しなかった','しませんでした'],
    ...[['書','く','き','いた','か'],['聞','く','き','いた','か'],['歩','く','き','いた','か'],['行','く','き','った','か'],
      ['読','む','み','んだ','ま'],['飲','む','み','んだ','ま'],['待','つ','ち','った','た'],['持','つ','ち','った','た'],
      ['話','す','し','した','さ'],['出','る','ま','た',''],['食べ','る','ま','た',''],['見','る','ま','た',''],
      ['帰','る','り','った','ら'],['取','る','り','った','ら'],['買','う','い','った','わ'],['使','う','い','った','わ'],
      ['作','る','り','った','ら'],['寝','る','ま','た',''],['起き','る','ま','た',''],['開け','る','ま','た',''],
      ['閉め','る','ま','た',''],['覚え','る','ま','た',''],['忘れ','る','ま','た',''],['終わ','る','り','った','ら'],['休','む','み','んだ','ま'],
      ['始ま','る','り','った','ら'],['降','る','り','った','ら'],['送','る','り','った','ら']].flatMap(([v,d,stem,p,n])=>{
        const t=stem==='ま'?v:v+stem;
        return [[v+d,t+'ます'],[v+p,t+'ました'],[v+n+'ない',t+'ません'],[v+n+'なかった',t+'ませんでした']];
    }),
    ['いい','いいです'],['よくない','よくないです'],['良かった','良かったです'],['よかった','よかったです'],
    ['難しい','難しいです'],['楽しい','楽しいです'],['おいしい','おいしいです'],['寒い','寒いです'],
    ['高い','高いです'],['忙しい','忙しいです'],['長い','長いです'],['新しい','新しいです']
  ];
  // Longest first stops e.g. the generic negative ない from intercepting
  // 分からない. Do not use that generic pair: it is a stand-alone predicate.
  const verifiedComposePairs=composePairs.filter(p=>!['ある','あった','ない','なかった'].includes(p[0]))
    .sort((a,b)=>Math.max(b[0].length,b[1].length)-Math.max(a[0].length,a[1].length));
  function relaxedComposition(c,input,{fixed=false,compositionFixed=fixed}={}){
    if(c?.origin!=='bank'||!c.answer||!Number.isInteger(c.at)||c.at<0||
       c.ja.slice(c.at,c.at+c.answer.length)!==c.answer||/[「『？?]/.test(c.ja+c.zh))return false;
    const raw=noEnd(c.ja), edge=c.at+c.answer.length, candidates=new Map();
    const stamps=root.BiyoriContextReadings?.atomic?.(readingsFor(c))||readingsFor(c);
    const add=(t,sp)=>{if(t&&t!==raw&&!candidates.has(t))candidates.set(t,sp)};
    const endings=[[raw,stamps]];
    const locks=compositionFixed||compositionFixedIds.has(c.id)||/敬语|尊敬语|自谦语|请用.*体|礼貌地|郑重地/.test(c.zh);
    if(!locks){
      for(const [plain,polite] of verifiedComposePairs){
        const tail=raw.endsWith(polite)?polite:raw.endsWith(plain)?plain:'';
        if(!tail)continue;
        const at=raw.length-tail.length;
        // The exact んです/んだ pair tests the same explanatory grammar.
        if(at<edge&&!(c.id==='explain'&&at===c.at&&tail===c.answer&&plain==='んだ'))continue;
        if(plain==='行った'&&stamps.some(([w,k,i])=>i===at&&w==='行'&&k==='おこな'))continue;
        const next=raw.slice(0,at)+(tail===plain?polite:plain);
        endings.push([next,stamps]);add(next,stamps);
        break;
      }
      if(isNominalTopicModel(c)&&raw.endsWith('です')){
        const next=raw.slice(0,-2)+'だ';endings.push([next,stamps]);add(next,stamps);
      }
    }
    if(/我(?!们)/.test(c.zh))for(const [t,sp] of endings){
      const m=/(?:^|[、，,])(?:私|わたし|わたくし|僕|ぼく|俺|おれ)(?:は|が(?=知っている限りでは))/.exec(t);
      if(!m)continue;
      const from=m.index+(/[、，,]/.test(m[0][0])?1:0), n=m[0].length-(from-m.index);
      if(from<edge&&from+n>c.at)continue;
      // Keep a contrastive topic, an explicit possessor, a focused が,
      // and any other person or plural. Only は at clause start qualifies.
      if(c.id==='contrast'||/而我|至于我|只有我|连我|我则/.test(c.zh))continue;
      const reduced=t.slice(0,from)+t.slice(from+n);
      add(reduced,sp.filter(([w,,at])=>at+w.length<=from||at>=from+n)
        .map(([w,k,at])=>[w,k,at<from?at:at-n]));
    }
    // This N4 prompt translates the explanatory ending as “其实”.
    // An explicit 実は is also a natural way to express it, but んです
    // or んだ still has to appear because it is the lesson target.
    if(c.key==='explain.lsldo'){
      for(const [t,sp] of endings){
        const spelled=t.replace('お金をためて','お金を貯めて');
        for(const word of new Set([t,spelled])){
          add(word,sp);
          for(const prefix of ['実は','じつは','私は','わたしは','実は私は','じつはわたしは'])
            add(prefix+word,sp.map(([w,k,at])=>[w,k,at+prefix.length]));
        }
      }
    }
    return [...candidates].some(([ref,rd])=>spell(input,ref,rd,0,ref));
  }
  function judge(c,input,options={}){
    // Preserve old verdicts except where a narrowly checked full-sentence
    // alternative matches before diagnosis. A hint never changes grading.
    const standard=judgeUnlocked(c,input,options);
    const v=options.composition&&standard!=='ok'&&standard!=='empty'&&relaxedComposition(c,input,options)?'ok':standard;
    return v==='ok'&&!preservesLiteral(c?.ja,input)?'wrong':v;
  }
  function judgeUnlocked(c,input,{readings=[],fixed=false,normalize=clean,allowPredicate=!fixed}={}){
    const value=normalize(input);if(!value)return 'empty';
    if(c.band&&(auditOpen.get(c.ja)||[]).some(ref=>clean(value)===clean(ref)))return 'ok';
    const refs=unique([c.ja,...c.alts]);
    for(const ref of refs){
      const forms=[ref];
      if(!fixed&&!(ref===c.ja&&predicateRegister(c))&&/いです[。！!?？]?$/.test(ref)&&!/(?:きれい|嫌い|いないでください)です[。！!?？]?$/.test(ref))
        forms.push(noEnd(ref).replace(/です$/,''));
      if(!fixed&&/^私は/.test(ref)&&c.id!=='wa'&&c.id!=='contrast')forms.push(ref.slice(2));
      if(!forms.some(x=>match(c,value,x,ref===c.ja&&x===ref.slice(2)?2:0,readings,allowPredicate)))continue;
      if(ref!==c.ja&&((c.id==='gstate'&&!/は.+が.+/.test(clean(ref)))||(isParticle(c.answer)&&!clean(ref).includes(clean(c.answer)))))return 'translation';
      return 'ok';
    }
    const ordinary=clean(value);
    if(!fixed&&allowPredicate&&allowsTopicCopulaPlain(c)&&ordinary.endsWith('だ')&&
       nominalTopicStemMatches(c,ordinary.slice(0,-1)))return 'ok';
    if((!fixed||c.band&&c.band!=='jlpt')&&conditionalToModels(c).slice(1).some(([ref,,pairs])=>spell(value,ref,pairs,0,ref)))return 'ok';
    if(conditionalToIssue(c,value))return 'wrong';
    const order=root.BiyoriGrammarOrder?.judge(c,value,{readings});
    if(order==='ok'||order==='wrong')return order;
    if(readingIssue(c,value)||numberJoinIssue(c,value))return 'wrong';
    if(existenceIssue(c,value)||nounCopulaIssue(c,value,{fixed}))return 'wrong';
    // A one-particle substitution in exactly this model is diagnosable.
    if(isParticle(c.answer)&&gap(c)){
      const g=gap(c),wrong=particleChoices[c.answer]||[];
      if(wrong.some(v=>match(c,value,g.head+v+g.tail,0,readings)))return 'wrong';
    }
    if(!c.band&&polarityIssue(c,value))return 'wrong';
    return 'compare';
  }
  // Only diagnose an attested final verb, at the same tense, when
  // restoring that one ending matches the ENTIRE original sentence.
  // No negation-word search, dictionary-form guessing, or bag of words.
  const polarityStems=/(?:起き|撮り|食べ|飲み|読み|書き|聞き|話し|歩き|走り|買い|使い|作り|働き|着き|帰り|待ち|行き|見|来|泳ぎ|通れ|来られ|入れ|開け|閉め|練習し|勉強し|確認し|準備し|連絡し|[てで]い)$/u;
  const polarityTails=[['ませんでした','ました',false],['ました','ませんでした',true],['ません','ます',false],['ます','ません',true]];
  const aspectTails=['て','で'].flatMap(j=>[['いなかった','いた',false],['いた','いなかった',true],
    ['いない','いる',false],['いる','いない',true]].map(([a,b,p])=>[j+a,j+b,p]));
  function polarityIssue(c,input){
    if(c?.origin!=='bank'||/[「『？?]/.test(c.ja)||/[？?]/.test(c.zh))return null;
    const source=noEnd(c.ja),got=clean(input);
    if(!got)return null;
    const tail=polarityTails.find(([a])=>source.endsWith(a));
    const pairs=tail&&polarityStems.test(source.slice(0,-tail[0].length))?[tail]:[];
    const aspect=aspectTails.find(([a])=>source.endsWith(a));if(aspect)pairs.push(aspect);
    if(source.endsWith('撮りました'))for(const opp of ['撮らなかった','とらなかった'])pairs.push(['撮りました',opp,true]);
    if(source.endsWith('起きます'))for(const opp of ['起きない','おきない'])pairs.push(['起きます',opp,true]);
    for(const [a,b,pos] of pairs){
      if(!got.endsWith(b)||!spell(got.slice(0,-b.length)+a,c.ja,readingsFor(c),0,c.ja))continue;
      return {type:'变形',note:'句尾的肯否反了。题意是'+(pos?'肯定':'否定')+'，参考句尾是「'+a+'」；「'+b+'」表达的是'+(pos?'否定':'肯定')+'。'};
    }
    return null;
  }
  // A gap can use only the original span or a whole, authored and
  // validated alternative with exactly the same visible text on both sides.
  // No full-sentence guesses, omitted topics or reordered words can earn
  // points in a fixed cloze simply because they appear elsewhere as aliases.
  function gapJudge(c,input,g=gap(c,true),options={}){
    const v=gapJudgeUnlocked(c,input,g,options);
    return v==='ok'&&g&&!preservesLiteral(c?.ja,g.head+(options.rawInput??input)+g.tail)?'wrong':v;
  }
  function gapJudgeUnlocked(c,input,g,{readings=[],fixed=false,judgeWhole}={}){
    if(!clean(input))return 'empty';
    if(!g?.answer||g.head+g.answer+g.tail!==c?.ja)return 'wrong';
    if(match(c,input,g.answer,g.head.length,readings,!fixed))return 'ok';
    const whole=g.head+input+g.tail;
    const locked=text=>literalLocks(text,text,0).map(([lo,hi])=>clean(text).slice(lo,hi));
    const literal=locked(c.ja).join('\u0000');
    let outcome='wrong';
    for(const ref of c.alts){
      if(ref.length<=g.head.length+g.tail.length||!ref.startsWith(g.head)||!ref.endsWith(g.tail)||(literal&&locked(ref).join('\u0000')!==literal))continue;
      // The alias owns its exact quote spans and occurrence readings.
      if(!spell(whole,ref,root.BiyoriContextReadings?.lookup(ref)||[],0,ref))continue;
      const verdict=judgeWhole?judgeWhole(ref):judge(c,ref,{readings,fixed:true,allowPredicate:!fixed});
      if(verdict==='ok')return 'ok';
      if(verdict==='translation')outcome=verdict;
    }
    return outcome;
  }
  const api=Object.freeze({bank,card,gap,forms,mixed,plan,valid,shuffle,judge,spell,annotated,hintSafe,clean,isParticle,
    readingsFor,match,sliceReadings,readingMissing,readingIssue,numberJoinIssue,existenceIssue,nounCopulaIssue,allowsTopicCopulaPlain,conditionalToIssue,polarityIssue,potentialRegister,predicateRegister,registerFlexible,gapJudge,literalNotice,
    recent,seen,emit,previous,exerciseId});
  root.BiyoriGrammarContext=api;
  if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window==='object'?window:globalThis);
