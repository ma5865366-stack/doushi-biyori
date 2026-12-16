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
  const clean=s=>String(s??'').normalize('NFKC').toLowerCase()
    .replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96))
    .replace(/[\s。、，,.!！?？・「」『』"“”]/g,'');
  const noEnd=s=>s.replace(/[。！？!?]+$/,'');
  const strip=s=>clean(s).replace(/です$/,'');
  const hash=s=>{let n=2166136261;for(const c of s)n=Math.imul(n^c.codePointAt(0),16777619);return n>>>0};
  const exerciseId=(id,ja)=>id+'.'+hash(id+'|'+clean(ja)).toString(36);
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
    rough:'しか まで ばかり',extent:'しか まで ばかり',many:'しか より など',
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
  function inflections(c){
    const a=c.answer;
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
    const rejected=new Set([clean(ans),...c.alts.map(clean)]);
    const candidates=unique(pool).filter(v=>{
      if(!str(v)||accepted.has(clean(head+v+tail))||rejected.has(clean(v)))return false;
      rejected.add(clean(v));return true;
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
    '私:わたし':['わたくし'],'明日:あした':['あす'],'明日:あす':['あした'],
    '昨日:きのう':['さくじつ'],'昨夜:さくや':['ゆうべ'],'昨夜:ゆうべ':['さくや'],
    '毎月:まいつき':['まいげつ'],'毎年:まいとし':['まいねん'],
    '皆:みんな':['みな'],'二十歳:はたち':['にじゅっさい','にじっさい'],
    '七時:しちじ':['ななじ'],'七時間:しちじかん':['ななじかん'],
    '描:か':['えが'],'描:えが':['か'],'三階:さんがい':['さんかい'],'何階:なんがい':['なんかい'],
    '故郷:こきょう':['ふるさと'],'日本:にほん':['にっぽん'],'得:う':['え']
  };
  function alignedSpell(got,reference,pairs){
    const want=clean(reference),options=new Map();
    function add(index,from,to){
      if(!from||!to||from===to||!want.startsWith(from,index))return;
      if(!options.has(index))options.set(index,[]);
      options.get(index).push([from,to]);
    }
    for(const [word,reading,i] of root.BiyoriContextReadings?.atomic?.(pairs)||pairs){
      const pos=clean(reference.slice(0,i)).length,a=clean(word),b=clean(reading);
      if(!/^[ぁ-ゖー]+$/.test(b))continue;
      add(pos,a,b);
      for(const k of sameReading[word+':'+b]||[])add(pos,a,k);
      if(word==='何'&&want.startsWith('何と',pos))add(pos,a,b==='なん'?'なに':'なん');
      if(word==='七'&&want.startsWith('七時',pos))add(pos,a,b==='なな'?'しち':'なな');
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
  function match(c,input,reference=c.ja,offset=0,legacy=[]){
    if(c?.ja?.slice(offset,offset+reference.length)!==reference){
      const alternative=root.BiyoriContextReadings?.lookup(reference);
      if(alternative)return spell(input,reference,alternative,0);
    }
    const pairs=readingsFor(c);
    return spell(input,reference,pairs.length?pairs:legacy,offset);
  }
  function spell(input,reference,readings=[],offset=0){
    const got=clean(input),want=clean(reference);
    if(!got||!want||got.length>720||want.length>720)return false;
    if(got===want)return true;
    const packed=root.BiyoriContextReadings?.lookup(reference);
    const aligned=sliceReadings(reference,readings,offset);
    // An exact sentence-specific alignment takes precedence over a phrase
    // lookup, which in turn takes precedence over legacy dictionary cues.
    if(aligned.length||packed){
      const covered=aligned.reduce((n,[w])=>n+(w.match(/[一-龯々]/g)||[]).length,0);
      if(aligned.length&&covered===(reference.match(/[一-龯々]/g)||[]).length)return alignedSpell(got,reference,aligned);
      if(packed)return alignedSpell(got,reference,packed);
    }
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
  function judge(c,input,{readings=[],fixed=false,normalize=clean}={}){
    const value=normalize(input);if(!value)return 'empty';
    const refs=unique([c.ja,...c.alts]);
    for(const ref of refs){
      const forms=[ref];
      if(!fixed&&/いです[。！!?？]?$/.test(ref)&&!/(?:きれい|嫌い|いないでください)です[。！!?？]?$/.test(ref))
        forms.push(noEnd(ref).replace(/です$/,''));
      if(!fixed&&/^私は/.test(ref)&&c.id!=='wa'&&c.id!=='contrast')forms.push(ref.slice(2));
      if(!forms.some(x=>match(c,value,x,ref===c.ja&&x===ref.slice(2)?2:0,readings)))continue;
      // Only an authored alternative at the exact approximation slot may
      // switch voicing. No other particle or surrounding text is relaxed.
      if(ref!==c.ja&&c.id==='about'&&/^[くぐ]らい$/.test(c.answer)&&c.at>=0&&
        ref===c.ja.slice(0,c.at)+(c.answer==='くらい'?'ぐらい':'くらい')+c.ja.slice(c.at+c.answer.length))return 'ok';
      if(ref!==c.ja&&((c.id==='gstate'&&!/は.+が.+/.test(clean(ref)))||(isParticle(c.answer)&&!clean(ref).includes(clean(c.answer)))))return 'translation';
      return 'ok';
    }
    const order=root.BiyoriGrammarOrder?.judge(c,value,{readings});
    if(order==='ok'||order==='wrong')return order;
    // A one-particle substitution in exactly this model is diagnosable.
    if(isParticle(c.answer)&&gap(c)){
      const g=gap(c),wrong=particleChoices[c.answer]||[];
      if(wrong.some(v=>match(c,value,g.head+v+g.tail,0,readings)))return 'wrong';
    }
    return 'compare';
  }
  const api=Object.freeze({bank,card,gap,forms,mixed,plan,valid,shuffle,judge,spell,annotated,hintSafe,clean,isParticle,
    readingsFor,match,sliceReadings,readingMissing,
    recent,seen,emit,previous,exerciseId});
  root.BiyoriGrammarContext=api;
  if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window==='object'?window:globalThis);
