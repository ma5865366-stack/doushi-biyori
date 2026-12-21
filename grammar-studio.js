// Grammar practice reads local vocabulary for hints. It never changes word records or lesson data.
const GrammarStudio = (() => {
  const prefix = 'biyori.grammar.studio.v1.'
  const modes = ['识别','填空','排序','拼写','填空']
  const names = ['辨认含义','选词填空','还原句子','提示拼写','独立默写']
  const field = (key, value) => {
    try {
      if (value === undefined) return JSON.parse(localStorage.getItem(prefix+key))
      if (value == null) localStorage.removeItem(prefix+key)
      else localStorage.setItem(prefix+key, JSON.stringify(value))
      return true
    } catch { return null }
  }
  // The legacy examples mark an entire token. In これは, for example, the
  // demonstrative is the learning target, not the following topic particle.
  const wordFocus=new WeakSet(['this','here','way','question','which'].flatMap(id=>by[id].examples.map(e=>e.focus)))
  const particle=t=>part(t)&&!wordFocus.has(t)
  const target = t => particle(t) ? t.p : t.x
  const reading = t => particle(t) ? t.p.replace('対','たい').replace('予定','よてい') : t.y
  function studioRuby(word,k){
    if(kana(word)===kana(k))return esc(word)
    let end=word.length,tail=k.length
    while(end>1&&tail>1&&word[end-1]===k[tail-1]){end--;tail--}
    return ruby(word.slice(0,end),k.slice(0,tail))+esc(word.slice(end))
  }
  const only = (items, count) => [...new Set(items.filter(Boolean))].slice(0,count)
  const setsOf=(...rows)=>Object.fromEntries(rows.flatMap(row=>{
    const words=row.split(' ')
    return words.map(w=>[w,words])
  }))
  const choiceSets=setsOf('これ それ あれ どれ','この その あの どの','ここ そこ あそこ どこ',
    'こちら そちら あちら どちら','どう こう そう ああ','こんな そんな あんな どんな',
    '一冊 二冊 三冊 四冊 五冊 六冊','一回 二回 三回 四回 五回 六回',
    '誰 何 いつ どこ','なぜ いつ どこから 誰と','一日中 一日後 一日前 一日おきに',
    '何冊 何人 何時 何回','いくらですか いつですか どこですか 何ですか',
    'そして でも だから または','それから それでも 例えば それで',
    'しかし それに それとも つまり','もう まだ たまに 必ず',
    'きっと まず ほとんど ぜひ','全然 あまり ときどき よく',
    'だんだん 急に さっき やっと','どんどん ようやく たまに なかなか',
    'の予定だ の後だ の前だ の途中だ')
  // These meanings overlap in natural Japanese; do not pit them against
  // one another without a narrower context.
  const overlap=setsOf('must must2 must3 must4','req req2 req3 please','u7916 u8078 u8244',
    'now doing habit result remain','soshite sorekara u8421','demo shikashi u8676',
    'finally atlast','hear rash','just recent','hard pain','te seq','u5733 u5888 u6036 u6496',
    'u7548 u7317 advice','u2978 u3096 u3210 u3323','u3474 u3604 u3753','daro desho',
    'godan ichidan suru kuru masu dict','desu da ipol ipos','masen neg dewaarimasen janai',
    'deshita datta mashita past ipast','janakatta dewaPast ix vx mx','exist aru there','iru live',
    'u10062 u10189 u10323','alone bakari shika only','about rough around','etc nado toka ya',
    'material raw','u9746 u9850 u9957','intent u10465','u4491 change become',
    'u2642 forced','cGV cIV cSV cKR causeA causeT','uGV uIV uSV uKR direct indirectP',
    'ability can kGV kIV kSV kKR','someone nobody any','owner nom','which or',
    'dir dest end','see seem','give provide','likeN simN likeV simV','aboutto begin')
  const meaningChoices={
    godan:['去る后加活用结尾','する不规则变化','来る随形式改变读音'],
    ichidan:['按活用行换词尾','する不规则变化','来る随形式改变读音'],
    suru:['按活用行换词尾','去る后加活用结尾','来る随形式改变读音'],
    kuru:['按活用行换词尾','去る后加活用结尾','する不规则变化']
  }
  const tailSets=setsOf('だ だった じゃない じゃなかった','です でした ではありません ではありませんでした',
    'になる になった にする にします',
    'ことにする ことにした ことになった ことになっている','ようにする ようにしている ようになった ようになる',
    'し なら のに から','ので けど とき まま','いる いない いた いなかった',
    'あげた くれた もらった ほしい','みる おく しまう いく','始めた 終わった 続けた 出した',
    'やすい にくい すぎた なさい','ながら たい たくない ましょう')
  function options(a,e,meaning) {
    const t=e.focus, correct=meaning ? a.mean : target(t)
    const related=shuffle(list.filter(b=>b.ch===a.ch && b.id!==a.id))
    let pool=[]
    if(meaning){
      pool=meaningChoices[a.id]||related.concat(list).filter(b=>!overlap[a.id]?.includes(b.id)).map(b=>b.mean)
    } else if(choiceSets[correct]){
      pool=choiceSets[correct]
    } else if(particle(t)){
      pool=['が','を','に','で','と','の','から','まで','より','も','へ','は']
      // Exclude common alternate particles from a single-answer exercise.
      const groups=[['に','へ','まで'],['は','が','も'],['に','から'],['に','と'],['を','から'],['を','が','は'],['から','で'],['まで','へ']]
      for(const group of groups) if(group.includes(correct)) pool=pool.filter(p=>!group.includes(p))
    } else if(t.c>=1 && t.c<=5 || t.f){
      const forms=t.c<=3 && t.c>0 ? ['', 'n','t','x','e','o','b','m','mt','mn','mx']
        :t.c===4 ? ['','t','x','n','e'] : ['d','t','n','x','pol','pt','pn','px']
      pool=forms.map(f=>inf(t.w,f)).filter(v=>v&&!v.includes('ERROR'))
      pool=pool.filter(v=>!matches(e,norm(replace(e,v))))
    } else if(t.s && t.x.startsWith(t.w)) {
      pool=['にする','になる','でした','ではない','にします','になります'].map(s=>t.w+s)
    }
    if(!meaning) {
      const tail=t.s||(!particle(t)&&[0,5].includes(t.c)?t.x.slice(t.w.length):'')
      const focused=['し','から'].includes(tail)&&t.f==='d'?['だし','なら','なのに','だから'].map(v=>t.w+v):
        tailSets[tail]&&t.x.endsWith(tail)?tailSets[tail].map(v=>t.x.slice(0,-tail.length)+v):[]
      const others=related.map(b=>target(b.examples[e.i%b.examples.length].focus))
      const preferred=shuffle(focused).concat(shuffle(pool))
      pool=only(preferred.filter(v=>!accepts(e,v)),3)
      if(pool.length<3)pool.push(...others.concat(['に','は','も','でも','と','を','で','から','まで']).filter(v=>!accepts(e,v)))
    }
    return shuffle(only([correct,...pool.filter(v=>norm(v)!==norm(correct))],4))
  }
  function replace(e,value){
    return e.ts.map(t=>!t.star ? t.x+t.p : particle(t) ? t.x+value : value+t.p).join('')+e.ja.at(-1)
  }
  function pieces(e){
    const out=[]
    for(const t of e.ts){
      if(/[。、]/.test(t.w)) continue
      const base=t.f?inf(t.w,t.f):t.w
      if(t.s && base && t.x===base+t.s && (t.c===0 || !t.f || ['t','e','n','x'].includes(t.f))){
        out.push(base,t.s)
      } else if(t.x.startsWith(t.w) && t.w!==t.x && [0,5].includes(t.c)){
        out.push(t.w,t.x.slice(t.w.length))
      } else out.push(t.x)
      if(t.p)out.push(t.p)
    }
    return out
  }
  function scrambled(e){
    const row=pieces(e), chips=shuffle(row)
    if(chips.join('')===row.join(''))chips.push(chips.shift())
    return chips
  }
  // This supplemental question belongs to the studio only; the shared lesson list stays intact.
  function question(a,index,mode){
    if(a.id==='deshita' && mode===2){
      const ts=[
        {w:'彼',k:'かれ',x:'彼',y:'かれ',c:0,p:'は'},
        {w:'先生',k:'せんせい',x:'先生でした',y:'せんせいでした',f:'',s:'でした',c:0,p:'か',star:true}
      ]
      return {ts,id:a.id,i:index,ja:'彼は先生でしたか？',zh:'他曾经是老师吗？',focus:ts[1]}
    }
    const e=a.examples[index]
    if(a.id==='u3096' && e){
      const focus={...e.focus,p:'の予定だ'}
      return {...e,ts:[e.ts[0],focus],focus}
    }
    return e
  }
  const alternatives={
    dest:['へ'],dir:['に'],leave:['から'],receive:['へ'],about:['ぐらい','ほど'],rough:['くらい','ぐらい'],
    why:['どうして','何故'],only:['だけ'],etc:['など'],nado:['など'],around:['頃','ごろに','頃に'],
    finally:['ようやく'],atlast:['やっと'],which:['どっち'],zen:['ぜんぜん'],almost:['殆ど'],
    u3096:['の予定です','のよていです'],there:['あります']
  }
  const fixedStyle={da:'普通体',desu:'礼貌体',datta:'普通体',deshita:'礼貌体',janai:'普通体',
    janakatta:'普通体',dewaarimasen:'礼貌体',dewaPast:'礼貌体',ipol:'礼貌体',masu:'礼貌体',
    masen:'礼貌体',mashita:'礼貌体',mx:'礼貌体',dict:'普通体',neg:'普通体',past:'普通体',vx:'普通体',
    godan:'礼貌体',ichidan:'礼貌体',suru:'礼貌体',kuru:'礼貌体',ja:'口语缩略形式',
    exist:'郑重语',there:'普通体或一般礼貌体'}
  function variants(e){
    const t=e.focus,result=[target(t),reading(t),...alternatives[e.id]||[],...politeVariants(e,t)]
    if(e.id==='person'&&e.ts.at(-1).w==='書く')result.push('へ')
    if(!particle(t)&&t.s){
      const stem=inf(t.w,t.f),k=inf(t.w,t.f,true)
      if(stem&&k&&t.x===stem+t.s)result.push(k+t.s,stem+t.y.slice(k.length))
    }
    if(!fixedStyle[e.id]&&t===e.ts.at(-1)&&!t.s&&!particle(t)){
      if(t.c>=1&&t.c<=3){
        const alt={'':'m',t:'mt',x:'mx',n:'mn',m:'',mt:'t',mn:'n',mx:'x'}[t.f]
        if(alt!==undefined)result.push(inf(t.w,alt),inf(t.w,alt,true))
      }
      if(t.c===4&&!t.f)result.push(t.x+'です',t.y+'です')
      if(t.x.endsWith('だ'))result.push(t.x.slice(0,-1)+'です',t.y.slice(0,-1)+'です')
    }
    const swaps={janai:['じゃない','ではない'],janakatta:['じゃなかった','ではなかった'],
      dewaarimasen:['ではありません','じゃありません'],dewaPast:['ではありませんでした','じゃありませんでした'],
      advice:['ほう','方'],avoid:['ほう','方'],prefer:['ほう','方'],when:['とき','時'],must4:['なきゃ','なくちゃ'],
      please:['ください','下さい'],dont:['ください','下さい'],permit:['いい','良い'],u2642:['らせられた','らされた'],
      forced:['ませられた','まされた']}
    const swap=swaps[e.id]
    if(swap)result.push(...result.map(v=>v.replace(...swap)))
    for(const value of [...result])if(numericCounter(value)!==value)result.push(numericCounter(value))
    return result
  }
  const formsFor=new WeakMap()
  function accepts(e,input){
    const t=e.focus,got=norm(input)
    if(!got)return false
    // Accept phonetic romanization, not misspelled kana (e.g. わ for は).
    if(particle(t)&&({wa:'は',o:'を',e:'へ'})[input.trim().normalize('NFKC').toLowerCase()]===t.p)return true
    if(!formsFor.has(e))formsFor.set(e,new Set(variants(e).map(norm)))
    return formsFor.get(e).has(got)
  }
  // The study map, daily diagnostic and focused drills must ask for the
  // same blank as the studio. Keep full-sentence grading separate.
  function drill(a,base){
    const example=question(a,base.i,4),t=example.focus
    return {example,ans:target(t),reading:reading(t),particle:particle(t),style:fixedStyle[a.id],
      accepts:value=>accepts(example,value)}
  }
  function renderSentence(e,blank=''){
    return '<div class="gs-ja" lang="ja">'+e.ts.map(t=>{
      const left=studioRuby(t.x,t.y)
      if(!t.star)return left+t.p
      if(!blank && e.id==='deshita' && t.x===t.w+'でした')
        return studioRuby(t.w,t.k)+'<strong>でした</strong>'+t.p
      const marked=blank || '<strong>'+(particle(t)?studioRuby(t.p,reading(t)):left)+'</strong>'
      return particle(t) ? left+marked : marked+t.p
    }).join('')+e.ja.at(-1)+'</div>'
  }
  function voice(text,rate) {
    if(playGrammarClip(text,rate))return
    stop()
    const synth=window.speechSynthesis, Utterance=window.SpeechSynthesisUtterance
    if(!synth||!Utterance)return speak(text)
    try{
      const u=new Utterance(text), voices=synth.getVoices()
      const japanese=voices.find(v=>/^ja\b/i.test(v.lang))
      if(!japanese && voices.length)return speak(text)
      if(japanese)u.voice=japanese
      u.lang='ja-JP';u.rate=rate;fallbackVoice=u
      u.onerror=()=>{ if(fallbackVoice===u)speak(text) }
      u.onend=()=>{ if(fallbackVoice===u)fallbackVoice=null }
      synth.speak(u)
    }catch{ speak(text) }
  }
  function autoVoice(text){
    // Keep the autoplay decision at the automatic call site, so even an
    // older cached voice library cannot override the saved quiet setting.
    if(window.BiyoriQuiet?.enabled?.())return
    try{if(localStorage.getItem('biyori.study.quiet.v1')==='1')return}catch{}
    if(window.PagesVoice?.auto?.(text)===true)voice(text,.9)
  }
  function explain(a,e,mode){
    const t=e.focus
    if(a.id==='deshita' && mode===2)return '先生＋でした＋か　·　「でした」表过去，「か」放句尾提问'
    if(a.id==='u10323'&&mode!==0)return '飲む → 飲んでしまった → 飲んじゃった　·　'+rule(a)
    const steps=particle(t) ? [t.x+'＋'+t.p] : only([t.w, t.f==='x'&&t.c>0&&t.c<4?inf(t.w,'n'):t.s&&inf(t.w,t.f),t.x],3)
    return (mode===0 ? a.mean : steps.join(' → '))+'　·　'+rule(a)
  }
  const rule=a=>revised[a.id]?.[0]||(a.id==='way'?'こちら＋が＋名词＋です':a.rule)
  function reason(a,e,m,val){
    const t=e.focus,got=norm(val),answer=target(t)
    if(m===0)return '这里是「'+answer+'」在句中的作用：'+a.mean+'。'+note(a)
    if(m===2){
      const chunks=pieces(e)
      let i=0,rest=got
      while(i<chunks.length&&rest.startsWith(norm(chunks[i])))rest=rest.slice(norm(chunks[i++]).length)
      if(i<chunks.length)return (i?'「'+chunks[i-1]+'」后要接':'这句参考语序从')+'「'+chunks[i]+'」'+(i?'。':'开始。')+'按词块看：'+chunks.join(' → ')
    }
    if(got===norm(e.ja)&&got!==norm(answer))return '整句内容对了，输入框只需要填空缺的部分。'
    if(particle(t)){
      if(got===norm(t.x+answer))return '「'+t.x+'」已经在空格前，不用再写一遍。'
      if(t.p==='は'&&got==='わ'||t.p==='へ'&&got==='え'||t.p==='を'&&got==='お')return '助词读作「'+got+'」，书写时要用「'+t.p+'」。'
      return '「'+t.x+'」后用「'+t.p+'」来'+a.mean+'。'+note(a)
    }
    if(a.id==='exist'&&['ある','あります'].includes(got)||a.id==='there'&&got==='ございます')
      return '意思相符，这一题练习'+fixedStyle[a.id]+'。请改用「'+answer+'」。'
    if(fixedStyle[a.id]&&matches(e,norm(replace(e,val))))return '意思相符，这一题专练'+fixedStyle[a.id]+'。请改用「'+answer+'」。'
    if(t.f==='x'&&t.c>0&&t.c<4){
      const nai=inf(t.w,'n')
      return '先把「'+t.w+'」变为「'+nai+'」，再把末尾的「い」换成「かった」。'+(t.c===1?'五段动词要保留「'+nai.slice(-3,-2)+'」这一拍。':'')
    }
    if(a.id==='kGV'&&answer.endsWith('る')&&(got===norm(t.w)||got===norm(t.k))){
      return '「'+t.w+'」还是原形。要表达“能”，把末尾「'+t.w.at(-1)+'」换成「'+answer.at(-2)+'」，再加「る」：'+answer+'。'
    }
    if(a.id==='cIV')return '「'+t.w+'」是一段动词，去掉词尾「る」，接「させる」：'+t.w.slice(0,-1)+'＋させる → '+answer+'。'
    if(a.id==='cSV')return '保留「'+t.w.slice(0,-2)+'」，把「する」换成「させる」：'+answer+'。'
    if(a.id==='u10323')return note(a)
    if(a.id==='ix')return 'い形容词先去掉末尾的「い」，再接「くなかった」。'
    if(t.s==='し')return t.f==='d'?'名词和な形容词在普通体非过去肯定时接「だし」，不是「なし」。':'动词和い形容词用普通形直接接「し」，不要另加「だ」。'
    if(t.s&&got===norm(inf(t.w,t.f)))return '前面的变形对了，还要接「'+t.s+'」来表达「'+a.mean+'」。'
    if(t.s&&got.endsWith(norm(t.s))&&t.f)return '句尾「'+t.s+'」对了，检查前面的接续：「'+t.w+'」要变成「'+inf(t.w,t.f)+'」。'
    return note(a)
  }
  function writeResult(a,e,m,val,ans,ok){
    // A vocabulary tab can have written a newer shared snapshot; never overwrite it.
    try {
      if(localStorage.getItem(key)!==unionLastSaved)return false
      const d=today(), mode=modes[m], kind='studio-'+m, w=m<2 ? .5 : 1
      const x={...db.g[a.id],read:db.g[a.id]?.read||d}
      schedule(x,ok,w,d)
      const log=db.log.map(l=>ok && !l.ok && l.id===a.id && l.i===e.i && l.kind===kind ? {...l,fixed:d}:l)
      log.push({id:a.id,i:e.i,mode,kind,time:Date.now(),d,w,ok,val,ans,raw:zh(e),...(ok?{}:{
        err:a.id,why:explain(a,e,m)+'。'+reason(a,e,m,val),type:m===2?'语序':m===0?'辨义':particle(e.focus)&&a.id!=='u3096'?'助词':mode})})
      const next={...db,g:{...db.g,[a.id]:x},log}
      saveUnion(next)
      db=next
      return true
    }catch{return false}
  }
  function resume(id){
    const a=by[id], s=field(id)
    if(a&&s?.ctx)return validContext(s,id)?s:null
    if(!a || !s || !Array.isArray(s.queue) || !Array.isArray(s.indices) || s.indices.length!==6 ||
      !s.indices.every(i=>Number.isInteger(i)&&a.examples[i]) ||
      !s.queue.length || s.queue.length>5 || !s.queue.every(m=>Number.isInteger(m)&&names[m]) ||
      new Set(s.queue).size!==s.queue.length || !Number.isSafeInteger(s.missed) || s.missed<0 ||
      !Number.isSafeInteger(s.skipped) || s.skipped<0 || typeof s.intro!=='boolean')return null
    return s
  }
  // Expose only read-only progress metadata for the new map.
  function homeResume(){
    const last=field('last'), locate=id=>typeof id==='string'&&Object.hasOwn(by,id)?by[id]:null
    const resumeMeta=(a,s)=>({pending:true,id:a.id,name:a.name,level:a.ch[0],href:'studio/'+a.id+(s.flow===true?'/line':''),
      detail:s.intro?'讲解 '+(Number.isInteger(s.step)&&s.step>=0&&s.step<3?s.step+1:1)+' / 3':ctxProgress(s)})
    const stated=locate(last), exact=stated&&resume(stated.id)
    if(exact)return resumeMeta(stated,exact)
    const candidates=['5','4'].map(l=>locate(field('line'+l))).filter(a=>a&&['5','4'].includes(a.ch[0]))
    const recency=a=>Array.isArray(db.log)?db.log.reduce((at,x)=>x.id===a.id&&/^studio-/.test(x.kind)&&Number.isFinite(x.time)?Math.max(at,x.time):at,0):0
    const active=candidates.map(a=>[a,resume(a.id)]).filter(([,s])=>s).sort(([a],[b])=>recency(b)-recency(a))
    if(active.length)return resumeMeta(...active[0])
    // The pointer can also be advanced after finishing a complete lesson.
    // Only a same-level completed predecessor is evidence of a real continuation.
    const next=candidates.map(a=>{const path=pathFor(a.ch[0]),prior=path[path.indexOf(a)-1],legacy=list.filter(p=>p.ch[0]===a.ch[0]),old=legacy[legacy.indexOf(a)-1];return [a,Math.max(prior?recency(prior):0,old?recency(old):0)]}).filter(([,at])=>at>0).sort(([,a],[,b])=>b-a)
    if(next.length){
      const [a]=next[0]
      return {pending:false,id:a.id,name:a.name,level:a.ch[0],href:'studio/'+a.id+'/line',detail:'下一项语法'}
    }
    return null
  }
  const pathFor=level=>globalThis.BiyoriGrammarPath?.path(list,level)||list.filter(a=>a.ch[0]===level)
  const pathLink=a=>'studio/'+a.id+'/line'
  function launch(point){
    const last=field('last'), id=point?.id || (typeof last==='string'&&Object.hasOwn(by,last)?last:'deshita')
    const progress=resume(id), a=by[id]
    const continueLine=progress?.flow===true
    const single=`<a class="gs-launch" href="#studio/${id}${continueLine?'/line':''}"><span><b>${progress?'继续语法精练':'语法精练'}${point?'':' · '+esc(a.name)}</b><small>${progress?ctxProgress(progress)+'　':''}${progress&&!progress.ctx||!(C?.bank(id,'N'+a.ch[0]).length>=4)?'辨义、填空、组句、拼写、默写':progress?.ctx&&!progress.ctx.limit?'从辨义、填空到独立造句和综合应用':'先练 4 题，需要时再换个场景试 1 题'}</small></span><span aria-hidden="true">→</span></a>`
    if(point)return single
    return lineLinks()+single
  }
  function lineLinks(){
    const levels=['5','4'].map(level=>{
      const path=pathFor(level), lastId=field('line'+level)
      const start=path.find(a=>a.id===lastId)||path[0]
      if(!start)return ''
      return link('<b>N'+level+' '+(lastId===start.id?'继续连练':'连续练习')+'</b><small>'+esc(start.name)+' · '+(path.indexOf(start)+1)+' / '+path.length+' 个语法点</small>',pathLink(start),'gs-line-link')
    })
    return '<div class="gs-paths">'+levels.join('')+'</div>'
  }
  const action=(label,name,cls='',extra='')=>`<button type="button" class="${cls}" data-gs="${name}" ${extra}>${label}</button>`
  const speaker='<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9h4l5-5v16l-5-5H3zM16 8q3 4 0 8M19 5q6 7 0 14"/></svg>'
  function example(e){
    return `<div class="gs-example"><div class="gs-example-tag">正确例句</div>${renderSentence(e)}<div class="gs-between"><span>${esc(zh(e))}</span>${'<div class="gs-audio">'+action(speaker+' 朗读','sound')+action('慢速','slow')+'</div>'}</div></div>`
  }
  // First encounter: teach one existing example, then test on other sentences.
  // Each setup is commentary for that example, not an extra textbook quote.
  const guided={
    kGV:[1,'朋友约你明天去游泳。你想说时间安排得开，能去游，不是已经决定要去。','找「泳ぐ」最后一拍。ぐ 和 げ 在同一行，把 ぐ 换成 げ，再加 る，前面的「泳」不动。','泳ぐ → 泳げ ＋ る → 泳げる','「泳ぐ」说的是游泳这件事；「泳げる」才说能游。少了最后的 る，「泳げ！」就成了命令“游！”'],
    oGV:[0,'周末想约朋友一起走走。怎样把“走路”变成“咱们走吧”？','歩く 的词尾 く 换成同一行的 こ，再接 う。这里是在邀请对方一起做。','歩く → 歩こ ＋ う → 歩こう','「歩こう」是提议一起走；「歩ける」说能走。注意 こ 和 け 的区别。'],
    uGV:[0,'你正准备走，朋友叫了你一声。现在从你的角度来讲这件事。','呼ぶ 的 ぶ 换成 ば，再接 れる。事情已经发生，所以最后的 る 换成 た。','呼ぶ → 呼ばれる → 呼ばれた','「友達を呼んだ」是叫了朋友；「友達に呼ばれた」是被朋友叫了。两句话里，发出动作的人换了。'],
    cGV:[0,'你想让哥哥走一段路。想一想，谁是实际走路的人？','歩く 的 く 换成 か，再接 せる。这里用 を 标记实际走路的人。','歩く → 歩か ＋ せる → 歩かせる','「兄が歩く」是哥哥走路；「兄を歩かせる」还多了一个让哥哥走路的人。'],
    rGV:[0,'听到一句很强硬的口令：“现在就走！”先体会它和普通请求的语气差别。','歩く 的 く 换成 け，到这里就停。','歩く → 歩け','「歩け」是命令；礼貌地请别人走路，用「歩いてください」。'],
    kIV:[3,'医生说这个月还要忌口。说到想吃的东西，你想告诉朋友：“下个月就能吃了。”','食べる 是一段动词。去掉末尾的 る，留下 食べ，再接 られる。','食べる → 食べ ＋ られる → 食べられる','「食べたい」是想吃；「食べられる」在这里说条件允许，不是在说愿望。'],
    kSV:[0,'这周一直没空锻炼，到了周末终于能运动了。怎么说这个“能”？','先保留动作名词 運動，把后面的 する 整体换成 できる。','運動する → 運動 ＋ できる → 運動できる','「運動する」是做运动；「運動できる」是能运动。不要把两个结尾叠成「運動するできる」。'],
    kKR:[0,'朋友问你几点能到。你看了车次，七点能来。','来る 的读音从 くる 变成 こられる。注意汉字虽然没换，开头已经从 く 变成 こ。','来る（くる） → 来られる（こられる）','「七時に来る」是在说到达安排，「七時に来られる」则回答能不能来。'],
    wa:[0,'朋友已经知道你有个哥哥，接着问他是做什么的。先把“哥哥”这个话题接住。','先说这句话在谈谁，把 は 紧贴在这个人后面。稍停一下，再说他的身份。','兄 ＋ は → 兄は ｜ 学生です','回答“哥哥是做什么的”说「兄は学生です」。若对方问“谁是学生”，强调是哥哥，就可以说「兄が学生です」。这里 は 写作 は，读 わ。'],
    contrast:[0,'大家在确认谁要一起出门。哥哥要去，朋友却不去。','先把两个人分别放到 は 前面，再用一正一反的动词说出差别。','兄は ＋ 行く ｜ 友達は ＋ 行かない','换成「友達も行く」，就是朋友也去。两个 は 并排，才把这两种不同的选择对照起来。'],
    ga:[0,'门铃响了。有人问“谁来了？”你看了一眼门口。','先想“来了”这个动作是谁做的。在这个人后面接 が，再接过去发生的动作 来た。','友達 ＋ が → 友達が ｜ 来た','这里要回答“谁”，用「友達が」。说「友達は」则先把朋友当作话题，接着交代他的情况。'],
    gstate:[0,'要介绍哥哥的外貌，你想突出他的个子。先分清谈的是谁、高的是哪一部分。','兄 后的 は 提出话题；背 后的 が 指出「高い」描述的是身高。','兄は ｜ 背 ＋ が ｜ 高い','「兄が高い」没有说明高的是身材。日语通常用「背が高い」说人个子高。'],
    obj:[0,'你在家看书。句子里有“家”和“书”，哪个是你读的东西？','把“读什么”的答案放到 を 前面，再说 読む。动作发生的地方单独用 で。','家で ｜ 本 ＋ を ｜ 読む','「家で」回答在哪里读；「本を」回答读什么。助词 を 读 お，写的时候仍用 を。'],
    path:[0,'散步时你穿过了公园。强调的是走过的路，而不是要去的目的地。','在经过的空间后接 を，句尾用移动动词交代怎样经过。','公園 ＋ を ｜ 歩く','「公園に行く」把公园当目的地；「公園を歩く」把公园当走过的空间。'],
    leave:[0,'你告诉家里人自己几点离开学校。现在学校是出发地，还是目的地？','学校是离开的地方，在 学校 后接 を。七時 后面的 に 只交代时间。','七時に ｜ 学校 ＋ を ｜ 出る','「学校に入る」是进去；「学校を出る」是从学校出来。'],
    time:[0,'室友问你每天几点起床。你要说一个具体时刻：七点。','先把 七時 和 に 连接起来，给后面的起床动作定一个时间。','七時 ＋ に ｜ 起きます','具体时刻说「七時に」；表示相对时间的「明日」通常直接放在动作前。'],
    place:[0,'有人在找哥哥。你只需要告诉对方他在哪里。','有生命的人或动物用 いる 表示存在，所在位置用 に 标出来。','兄は ｜ 家 ＋ に ｜ いる','「家にいる」只说人在家；「家で勉強する」说在家学习，で 标出动作地点。'],
    action:[0,'朋友问你在哪儿学习。你要说的不是“我在家”，而是“我在家学习”。','学习是一个活动，把场所 家 放到 で 前面，再说具体做的事。','家 ＋ で ｜ 勉強する','「家にいる」说明人在哪里；「家で勉強する」说明在哪里做这件事。'],
    deshita:[0,'老师问昨天有什么安排。你回想了一下：昨天开会。要礼貌地谈过去，句尾放什么？','先看 会議，它是名词。礼貌地说现在或将来用 です；说昨天的安排，整个换成 でした。','会議です → 会議 ＋ でした → 会議でした','名词说「会議でした」，动词则说「会議をしました」。不要把名词直接接成「会議ました」。'],
    neg:[0,'同学问你今天休不休息。你打算继续做事，想用普通体说“不休息”。','休む 是五段动词。把最后的 む 换成同一行的 ま，再加 ない。','休む → 休ま ＋ ない → 休まない','「休まない」说不休息，「休まなかった」说当时没休息。注意保留 ま，不能直接写「休ない」。'],
    vx:[8,'昨天哥哥在家。别人问他写信了没有，你要回答“没写”。先想“不写”，再把它放到过去。','書く 的 く 先变 か，加 ない 得到 書かない。只把最后的 い 换成 かった，保留前面的 か 和 な。','書く → 書かない → 書かなかった','「書なかった」漏了从 く 变来的 か。读成「か・か・な・かっ・た」，前两个 か 都要读出来。'],
    u7916:[0,'同学问你学校怎么样。你觉得既安静又方便。先说“安静”，再顺势补充第二个优点。','静か 是な形容词。先把“很安静”说完整：静かだ。保留判断词 だ，再接 し，把后面的优点带出来。','静か → 静かだ → 静かだし','「静かな学校」里的 な 用来修饰名词；列举优点用「静かだし」。い形容词则直接说「安いし」。'],
    u8078:[0,'你为什么喜欢这家店？离得近、环境又安静。两条理由可以一条一条接起来。','近い 是い形容词，直接加 し。静か 是な形容词，在这里先加 だ，再接 し。','近い ＋ し ｜ 静かだ ＋ し ｜ 好きだ','这里两个 し 并列理由，听起来还可能有别的原因；不要把「近いし」写成「近いだし」。'],
    u8244:[0,'有人问你为什么常去这家店。先提到离得近，再解释它方便，最后说出结果。','前一条用 し 并列。第二条用 ので 引向结果；便利 为な形容词，在 ので 前接 な。','近いし ｜ 便利 ＋ な ＋ ので ｜ よく行く','接 し 用「便利だし」；接 ので 则是「便利なので」。连接方式变了，だ 也要换成 な。']
  }
  // Contrast one near neighbour within the same skill, never a random distractor.
  const neighbour={}
  for(const row of [
    'wa ga','contrast also','gstate ga','obj path','leave dest','time around','place action','person with','receive get','purpose dest','tool action','material raw','group with','sum num','dir dest','and ya','quote with','owner replace','etc ya','from until','origin end','deadline until','than compare','only shika','about around','ask or','ne yo yone','naa u2759',
    'da desu','datta deshita','janai dewaarimasen','janakatta dewaPast','ipos ipol','ineg ix','ipast deshita','good ineg','masu masen','mashita mx','dict neg','past vx','te past','godan ichidan','suru kuru','aru iru','there live','where who','im nam','relative nom','like hate','topic like','suki skill','bad skill','know can',
    'seq after','now result habit','before later','when after','kute decon','tari seq','naide nakute','nagara seq','soshite sorekara','kara node','dakara demo','but kedo keredo','shikashi demo','please dont','permit ban','cha ban','optional ban','must must2 must3 must4','want unwant','wish want','invite inviteq','offer invite','advice avoid','prefer most','which most','change make','become choose','excess hard','experience sometimes','ability can','amari zen','already yet','again already','still yet','give provide','this these','here way','how what','question why','someone nobody','price counter','each interval','freq counter','whole middle',
    'kGV rGV','oGV rGV','uGV cGV','kIV uIV','oIV rIV','cIV uIV','kSV oSV','uSV cSV','rSV oSV','kKR uKR','oKR rKR','cKR uKR','u2642 cGV','u2853 please','u2978 u3096','u3210 u3323','u3474 u3753','u3604 u3474','u3898 u4059','u4205 u4491','u4348 u4059','u4664 u4906','u4779 u4906','u5030 u4664','u5161 u5295','u5456 u5576','u5733 u5888','u6036 u6496','u6185 u6335','u6651 u5733','u6789 u6898 u7029','u7144 u6496','u7317 u7548','u7431 u7647','u7761 u7548','u7916 u8078 u8244','u8421 u8541 u8676','u8823 u9473','u8970 u9125','u9286 u8970','u9647 u9746','u9850 u9746','u9957 u9746','u10062 u10189','u10323 u10062','u10465 result','u10591 u10824','u10728 u10958','u11057 u11166','u11278 u11431','u11598 u11719','u11864 habit',
    'desho daro','maybe hazu never','looks hear','notlook unlikely','you mitai','rash typ','seem see','sense sound','kit maybe','koto no','nowo koto','focus topic','think say','heard say','name fact','said held','tte say','whether indirect','explain lead','aboutto doing just','recent just','duration within','keep now','begin sudden','finish continue','while within','easy hard','pain hard','method easy','emotion feels','wants want','prone emotion','quality im','advi advna','need needs','bakari only','alone shika','less extent','rough about','many none','even none','suggest any','toka nado','except only','above below','under below','per each','next most','likeN likeV','simN simV','lookN lookV','aboutN toward','as perspective','vary perspective','notice sense','auto trans','remain intent','direct indirectP','causeA causeT','forced direct','let req','req2 req3','oreq greq','ores ohum','gres ghum','courtesy exist','kana kashira','kai jan','call think','teru now','ja janai','such what','naka almost','grad rapid','finally atlast','please2 kit','abrupt grad','earlier recent','either and','example etc'
  ]){
    const ids=row.split(' ')
    ids.forEach((id,i)=>neighbour[id]??=ids[(i+1)%ids.length])
  }
  const lens={
    51:'先看动作和人、物的关系，再看名词后面的小词。',
    52:'先想事情发生在什么时候，再看句尾怎样变化。',
    53:'先找到这句话说的人或物，再看前后如何补充说明。',
    54:'先看时间线：动作在继续，还是已经结束？有两个动作时，再看它们的先后。',
    55:'读到前半句先停一下，想想后面是补充、解释还是转折。',
    56:'先听说话的语气：说话人希望自己或对方做什么？',
    57:'先抓住话题，再看句尾给它加了什么信息。',
    58:'先分清谁给、谁收，再看说话人站在哪一边。',
    59:'先确认说话人指的是什么，再看这个词在句子里的位置。',
    41:'先找动作本身，再听词尾：这里表达的是谁的意愿或处境？',
    42:'注意事情是谁决定的，以及现在说的是打算、安排，还是已经做完。',
    43:'谁做了这件事？谁从中得到帮助？先把这两个人分清。',
    44:'先分出前提和结果，再看说话人想把它们怎样连起来。',
    45:'读到中间停一下。前半句和后半句是什么关系？',
    46:'先找出做了什么，再留意后面补上的语气或状态。',
    47:'这个判断从哪儿来？先想想是自己看到、听别人说，还是推测。',
    48:'找出句中哪一部分被当作一整件事来讲。',
    49:'把事情放在时间线上，看看动作进行到了哪一步。',
    410:'先抓住原来的动作或性质，留意词尾补充的意思。',
    411:'留意说话人是怎样看待这个数量或范围的。',
    412:'找出标记前后的两部分，它们之间是什么关系？',
    413:'分清谁在做、谁受到影响，再读动词的结尾。',
    414:'先想谁做这个动作、是对谁说话，再听礼貌的程度。',
    415:'把标出的部分和句尾连起来理解，听听说话人的口气。'
  }
  const revised={
    kGV:['五段动词：词尾换到同行え段，再加 る','换到え段后还要接 る；停在え段往往是命令。'],
    oGV:['五段动词：词尾换到同行お段，再加 う','意志形用于提议或表达意愿，不是客观预测。'],
    rGV:['五段动词：词尾换到同行え段','命令语气很强，日常请求可用 てください。'],
    uGV:['五段动词：词尾换到同行あ段（う→わ），加 れる','动作发出者可用 に 标记。注意谁受到了影响。'],
    cGV:['五段动词：词尾换到同行あ段（う→わ），加 せる','看清谁让谁做，原来的宾语仍用 を。'],
    kIV:['一段动词：去掉 る，接 られる','有能力或条件做某事。与一段被动形同形，要看上下文。'],
    kSV:['サ变动词：把 する 换成 できる','用 できる 替换 する，不要把它们叠加。'],
    kKR:['来る（くる）→ 来られる（こられる）','前面的 来 从 く 变成 こ；这里讲能不能来。'],
    oKR:['来る（くる）→ 来よう（こよう）','注意 来 在意志形里读 こ。'],
    uKR:['来る（くる）→ 来られる（こられる）','注意谁来了，又是谁因此受到影响。'],
    cKR:['来る（くる）→ 来させる（こさせる）','让人来用 来させる，不是 来られる。'],
    rKR:['来る（くる）→ 来い（こい）','语气强烈，礼貌请求用 来てください。'],
    u6185:['い形容词去掉 い，接 ければ','安い 变成 安ければ，不保留末尾的 い。'],
    u7916:['普通形＋し；名词和な形容词在非过去肯定时用 だし','说 静かだし，不是 静かなし；说 安いし，不是 安いだし。'],
    neg:['五段换到あ段（う→わ）＋ない；一段去る＋ない；する→しない，来る→こない','買う 变 買わない，特殊动词 ある 的否定是 ない。'],
    vx:['先变成 ない 形，再把末尾的 い 换成 かった','不要跳过 ない 形这一步：書く → 書かない → 書かなかった。'],
    ga:['名词＋が＋谓语','这里 が 标出动作的主体；谓语也可以是他动词。']
  }
  const note=a=>revised[a.id]?.[1]||a.note
  function worked(e){
    const t=e.focus
    if(e.id==='u10323')return ['飲む','飲んでしまった','飲んじゃった']
    if(e.id==='cIV'||e.id==='cSV')return [t.w,t.w.slice(0,e.id==='cIV'?-1:-2)+' ＋ させる',t.x]
    if(particle(t))return [t.x+' ＋ '+t.p,t.x+t.p]
    if(t.w===t.x){
      // Independent words do not inflect here. Show the actual adjacent blocks.
      const i=e.ts.indexOf(t),focus=t.x+t.p
      const span=e.ts.slice(Math.max(0,i-1),i+2).filter(v=>!/[。、]/.test(v.w)).map(v=>v.x+v.p)
      return [focus,span.join(' ｜ ')].filter((v,j)=>!j||v!==focus)
    }
    const stem=t.f?inf(t.w,t.f):t.w
    const step=t.f==='x'&&t.c>0&&t.c<4?inf(t.w,'n'):t.s&&stem&&t.x===stem+t.s?stem+' ＋ '+t.s:
      t.x.startsWith(t.w)?t.w+' ＋ '+t.x.slice(t.w.length):''
    return only([t.w,step,t.x],3)
  }
  // Labels refer to the sentence, not just a dictionary gloss (背が高い = tall).
  const labels={
    kGV:['时间 · 明天','能力或条件 · 能游泳'],oGV:['时间 · 周末','提议 · 一起走吧'],
    uGV:['谁叫的 · 朋友','经历 · 被叫了'],cGV:['谁走 · 哥哥','使役 · 让他走'],rGV:['时间 · 现在','命令 · 走！'],
    kIV:['时间 · 下个月','条件允许 · 能吃'],kSV:['时间 · 周末','有条件 · 能运动'],kKR:['时刻 · 七点','能来'],
    wa:['话题 · 哥哥','说明 · 是学生'],contrast:['对照一 · 哥哥','去','对照二 · 朋友','不去'],
    ga:['谁来了 · 朋友','动作 · 来了'],gstate:['话题 · 哥哥','哪方面 · 身高','性质 · 高'],
    obj:['地点 · 在家','读什么 · 书','动作 · 读'],path:['经过的空间 · 公园','移动 · 走路'],
    leave:['时间 · 七点','离开的地方 · 学校','动作 · 离开'],time:['时刻 · 七点','动作 · 起床'],
    place:['话题 · 哥哥','位置 · 在家','人或动物的存在'],action:['活动地点 · 在家','动作 · 学习'],
    deshita:['话题 · 昨天','过去的安排 · 有会议'],neg:['时间 · 今天','否定 · 不休息'],
    vx:['时间 · 昨天','话题 · 哥哥','地点 · 在家','写什么 · 信','过去否定 · 没写'],
    u7916:['话题 · 学校','特点一 · 安静','特点二 · 方便'],
    u8078:['话题 · 这家店','理由一 · 近','理由二 · 安静','评价 · 喜欢'],
    u8244:['话题 · 这家店','理由一 · 近','理由二 · 方便','频率 · 经常','动作 · 去']
  }
  function dissect(a,e){
    const tags={まで:'终点',の:'修饰',へ:'方向',より:'比较基准',や:'部分列举'}
    return '<div class="gs-parts">'+e.ts.filter(t=>!/[。、]/.test(t.w)).map((t,i)=>{
      const label=t.star?a.mean:t.p==='に'&&/時$/.test(t.w)?'时刻':t.p==='は'?'话题':
        !t.p&&/^(昨日|今日|明日|週末|毎日|来週|今|先週|来月)$/.test(t.w)?'时间':
        t===e.ts.at(-1)?'句尾':tags[t.p]
      return '<div'+(t.star?' class="gs-keypart"':'')+'><b lang="ja">'+studioRuby(t.x,t.y)+esc(t.p)+'</b><small>'+esc(labels[a.id]?.[i]||label||t.m)+'</small></div>'
    }).join('')+'</div>'
  }
  function contrast(a){
    if(guided[a.id])return guided[a.id][4]
    const b=by[neighbour[a.id]]
    return (b?'「'+a.name+'」：'+a.mean+'；「'+b.name+'」：'+b.mean+'。':'')+note(a)
  }
  // Optional second contrast: hold the situation fixed and change a single
  // grammatical decision. No task, scoring, timer or new vocabulary state.
  const secondLook={
    kGV:['换个动词，换哪一拍？','書く → 書ける','写 → 能写。把 く 换成 け，再接 る。','書く → 書こう','写 → 写吧。こ 后面是 う，这次是在提议，不是在说能力。'],
    vx:['换成一段动词还要换到あ段吗？','書く → 書かない → 書かなかった','五段动词先变词尾，保留 か。','食べる → 食べない → 食べなかった','一段动词先去掉 る。两种动词都先找 ない 形，最后一步完全相同。'],
    neg:['同样以 る 结尾，为什么变法不一样？','帰る → 帰らない','帰る 是五段，词尾 る 变成 ら。','食べる → 食べない','食べる 是一段，去掉 る。先确认词类，不要光看最后一个假名。'],
    u7916:['把“安静”换成“便宜”','静かだし、便利だ。','又安静又方便。な形容词在这里保留 だ。','安いし、便利だ。','又便宜又方便。安い 本身就能结句，直接接 し。'],
    wa:['换成介绍姐姐，问题怎么问？','姉は会社員です。','“你姐姐做什么工作？”已经在聊姐姐，新信息是职业。','姉が会社員です。','“家里谁是公司职员？”从几个人里指出姐姐，焦点落在“姐姐”上。'],
    ga:['再听一组：老师和同学','先生が来た。','“刚才谁来了？”用 が 指出是老师。','先生は来た。','“那老师呢？”老师已是话题，也可能在对比同学有没有来。'],
    u8078:['两条理由如何收尾？','近いし、静かだし、好きだ。','把两项并排列出，让人感到可能还有别的优点。','近いし、静かなので、好きだ。','后面换成 ので，明确把前面的情况接到喜欢的原因上。'],
    u8244:['第二个理由换个词类','近いし、便利なので、よく行く。','便利 是な形容词，ので 前接 な。','近いし、安いので、よく行く。','安い 是い形容词，直接接 ので。']
  }
  function compareMore(id){
    const x=secondLook[id]
    if(!x)return ''
    return '<details class="gs-more"><summary>再看一组对比</summary><b>'+esc(x[0])+'</b>'+
      [1,3].map(i=>'<p><b lang="ja">'+esc(x[i])+'</b><br>'+esc(x[i+1])+'</p>').join('')+'</details>'
  }
  const modelIndex=a=>guided[a.id]?.[0]??0
  const chapters=['听懂场景','学会接续','拆句辨析']
  const spellRule=a=>rule(a).replace(/ナ形?な/g,'な形容词＋な').replace(/ナ形?/g,'な形容词').replace(/イ形?/g,'い形容词').replace(/N/g,'名词').replace(/V/g,'动词').replace(/S/g,'句子')
  function introPage(a,step,reviewing,extra=null){
      const id=a.id, tip=guided[id], model=question(a,modelIndex(a),-1)
      const label=step===1?'词是怎样接起来的？':'连起来读一遍'
      const legend='<ol class="gs-stages">'+chapters.map((v,j)=>'<li '+(j===step?'aria-current="step"':'')+'><span>0'+(j+1)+'</span>'+v+'</li>').join('')+'</ol>'
      const scene=tip?tip[1]:'想用日语表达：“'+zh(model)+'”'
      const hint=tip?a.mean:a.mean+'　·　'+lens[a.ch.split(' ')[0]]
      const t=model.focus
      const guide=tip?tip[2]:particle(t)?'找到「'+t.x+'」，在它后面接「'+t.p+'」。这里的作用是：'+a.mean+'。':
        t.x!==t.w?'从「'+t.w+'」出发，跟着下面的变化读到「'+t.x+'」。这里表达的是「'+a.mean+'」。':
        '这里的「'+t.x+'」不用变形。留意它和前后词块的位置，连起来表达「'+a.mean+'」。'
      const line=tip?tip[3]:worked(model).join(' → ')
      const display=extra?contextExample(extra,'换个场景'):example(model)
      const page=step===0?
        '<h1 lang="ja">'+esc(a.name)+'</h1><h2>'+esc(scene)+'</h2>'+'<p class="gs-listen gh-core"><b>重点</b>'+esc(hint)+'</p>'+display:
        step===1?'<h2>'+esc(label)+'</h2><p>'+esc(guide)+'</p><div class="gs-steps" lang="ja">'+esc(line)+'</div><div class="gs-rule"><b>接续</b><span>'+esc(spellRule(a))+'</span></div>'+display:
        '<h2>'+esc(label)+'</h2>'+dissect(a,model)+display+'<div class="gs-trap"><b>易错与辨析</b><p>'+esc(contrast(a))+'</p></div>'+compareMore(id)
      const advance=step<2?action((step===0?'看看怎么接':'拆开这句话')+'　→','forward','gs-primary'):
        action((reviewing?'回到这道题':'开始练习')+'　→','begin','gs-primary')
      const back=step>0?action('‹ 上一步','back','gs-skip'):''
      return legend+'<div class="gs-kicker">'+esc(step?a.name:a.ch.replace(/^\d+\s*/,''))+GrammarHome.focusBadge(a.id)+'</div>'+page+
        '<div class="gs-actions">'+back+advance+'</div>'+(reviewing&&step<2?action('回到这道题','return','gs-skip'):'')
    }
  // Keep a complete v1 round on its original prompts and comparator. New
  // context rounds use the same lesson/bookmark IDs but a separate payload.
  const C=window.BiyoriGrammarContext
  const labelsCtx=['辨认含义','选词填空','还原句子','独立填写','提示造句','综合应用']
  const modesCtx=['识别','填空','排序','拼写','造句','辨析']
  const addMode=(items,m)=>items.includes(m)?items:[...items,m]
  const ctxProgress=s=>s?.ctx?'已完成 '+((s.ctx.limit||6)-s.queue.length)+' / '+(s.ctx.limit||6):'已通过 '+(5-s.queue.length)+' / 5'
  function validContext(s,id){
    return !!C?.valid(s?.ctx,id)&&Array.isArray(s.queue)&&s.queue.length>0&&s.queue.length<=6&&
      (s.ctx.limit===undefined||([4,5].includes(s.ctx.limit)&&s.queue.length<=s.ctx.limit&&
        Number.isInteger(s.ctx.bonus)&&s.ctx.bonus>=0&&s.ctx.bonus<6&&
        (s.ctx.limit===5?s.queue.at(-1)===s.ctx.bonus:!s.queue.includes(s.ctx.bonus))))&&
      s.queue.every(m=>Number.isSafeInteger(m)&&!!s.ctx.deck[m])&&new Set(s.queue).size===s.queue.length&&
      Number.isSafeInteger(s.missed)&&s.missed>=0&&Number.isSafeInteger(s.skipped)&&s.skipped>=0&&
      Number.isInteger(s.step)&&s.step>=0&&s.step<3&&typeof s.intro==='boolean'&&
      Number.isInteger(s.independent)&&s.independent>=0&&s.independent<=6
  }
  function contextCards(a,historical=false){
    const id=a.id,level='N'+a.ch[0],cards=C.bank(id,level)
    if(!historical)return cards
    const add=c=>{if(c&&!cards.some(x=>x.key===c.key))cards.push(c)}
    // Resolve old exercise IDs only: never sample these legacy or
    // independently authored entries to populate a new scene round.
    const composition=window.BiyoriCompositionData?.byId?.[id]
    if(Array.isArray(composition))for(const [zh,ja,words] of composition){
      add(C.card(id,{ja,zh,words},'compose'))
    }
    for(const e of a.examples){
      const q=question(a,e.i,4),t=q.focus,answer=target(t),start=q.ts.indexOf(t)
      const before=q.ts.slice(0,start).map(v=>v.x+v.p).join('')+(particle(t)?t.x:'')
      add(C.card(id,{ja:q.ja,zh:zh(q),answer,answerStart:before.length,chunks:q.ts.map(x=>x.x+x.p),legacyIndex:e.i},'legacy'))
    }
    return cards
  }
  // Reuse the existing native verb conjugator only for an exact dictionary
  // match. Ambiguous spellings (e.g. two verbs sharing a surface form) do
  // not produce guessed inflections. N5 choices stay in basic tense/polarity.
  const contrastForm={dict:-1,past:3,te:1,neg:2,vx:4,kGV:7,kIV:7,kSV:7,
    oGV:5,oIV:5,oSV:5,u6036:6,u5733:10,u5888:10}
  let paradigms
  function competingVerbs(c){
    if(!Object.hasOwn(contrastForm,c.id))return []
    if(!paradigms){
      paradigms=new Map()
      for(const [w,[k]] of Object.entries(lex)){
        const group=pos(w)
        if(group<1||group>3)continue
        const paradigm=forms({w,k,c:group})
        const [masu,follow,negative,past,negPast]=paradigm
        const store=(index,surface,choices)=>{
          const slot=index+'|'+surface
          paradigms.set(slot,paradigms.has(slot)?[]:choices)
        }
        const basics=[w,negative,past,negPast]
        store(-1,w,basics)
        for(const index of [1,2,3,4,5,6,7])store(index,paradigm[index],basics)
        store(10,past+'ら',[follow+'も',negative+'から',masu])
      }
    }
    return paradigms.get(contrastForm[c.id]+'|'+c.answer)||[]
  }
  function contextAffinity(c){
    // Respect the learner's existing two adjustable percentages; their
    // remainder belongs to new/extension vocabulary. Only unambiguous hits
    // in the actual Japanese sentence participate. A tie-break, not a quota.
    const recent=Math.max(0,Math.min(100,db.s.review)),known=db.s.known
    const weights=[known,recent,Math.max(0,100-known-recent)],scores=[]
    const text=c.ja
    for(const [word,ids] of Object.entries(lookup)){
      if(ids.length!==1||!/([一-龥々]|[ァ-ヶー]{2})/.test(word)||!text.includes(word))continue
      const type=bucket(ids[0])
      scores.push(weights[type===4?0:type<4?1:2]/15)
    }
    let affinity=0
    try{affinity=Number(window.BiyoriEvidence?.affinity?.(text))||0}catch{}
    return (scores.length?scores.reduce((a,b)=>a+b,0)/scores.length:0)+Math.min(3,affinity)
  }
  function wordsFor(c,hidden=[]){
    // Never infer an occurrence by a substring (e.g. 空 in 空いて, 箱 in ごみ箱).
    return window.BiyoriContextHints?.get(c,hidden)||[]
  }
  function readingPairs(c){
    const aligned=C.readingsFor(c);if(aligned.length)return aligned
    const pairs=[...wordsFor(c)],text=[c.ja,...c.alts].join(' ')
    for(const [w,[k]] of Object.entries(lex))if(text.includes(w))pairs.push([w,k])
    for(const [w,ids] of Object.entries(lookup))if(ids.length===1&&text.includes(w))pairs.push([w,wordBank[ids[0]][1]])
    return pairs
  }
  function contextSentence(c,blank=null,targetGap=null){
    const g=targetGap||C.gap(c)
    const pairs=blank?[]:readingPairs(c)
    const part=(text,at)=>{
      if(blank)return esc(text)
      if(!pairs.length||!Number.isInteger(pairs[0][2]))return C.annotated(text,pairs,studioRuby,esc)
      let out='',from=0
      for(const [word,kana,p] of C.sliceReadings(text,pairs,at)){
        out+=esc(text.slice(from,p))+studioRuby(word,kana);from=p+word.length
      }
      return out+esc(text.slice(from))
    }
    const start=g?.head.length??-1,end=start+(g?.answer.length||0)
    // Keep a noun and its particle on one line on a small phone. Use the
    // source string for all text, so commas and bracketed dialogue survive.
    const stops=[0];let cursor=0
    for(const token of c.chunks){
      const pos=c.ja.indexOf(token,cursor)
      if(pos<0)continue
      if(pos&&!(start<pos&&pos<end))stops.push(pos)
      cursor=pos+token.length
    }
    stops.push(c.ja.length)
    const text=stops.slice(0,-1).map((lo,j)=>{
      const hi=stops[j+1],token=c.ja.slice(lo,hi)
      const out=g&&lo<=start&&end<=hi?
        part(c.ja.slice(lo,start),lo)+(blank??'<strong>'+part(g.answer,start)+'</strong>')+part(c.ja.slice(end,hi),end):part(token,lo)
      return '<span class="gs-sense">'+out+'</span>'
    }).join('')
    return '<div class="gs-ja" lang="ja">'+text+'</div>'
  }
  function contextExample(c,tag='参考例句'){
    return '<div class="gs-example"><div class="gs-example-tag">'+esc(tag)+(c.scene?' · '+esc(c.scene):'')+'</div>'+
      contextSentence(c)+'<div class="gs-between"><span>'+esc(c.zh)+'</span><div class="gs-audio">'+
      action(speaker+' 朗读','sound')+action('慢速','slow')+'</div></div></div>'
  }
  function contextNotice(a){
    app.innerHTML='<div id="gs" class="gs gh-studio"><section><h2>'+esc(a.name)+'</h2>'+
      '<p role="alert">这道题的资料没能载入。原进度已保留，联网刷新后可以继续。</p>'+link('返回语法地图','map')+'</section></div>'
  }
  function openContext(a,{flow,successor,chain,cursor,lineKey,due,original}){
    const id=a.id, level='N'+a.ch[0], model=question(a,modelIndex(a),-1)
    const cards=contextCards(a,!!(original||due||field(id)?.ctx)),find=k=>cards.find(x=>x.key===k)
    const short=!!(due||original),stateKey=due?'due.'+id:original?'retry.'+id+'.'+original[1]+'.'+original[2]:id
    const draftKey='draft.'+stateKey,total=()=>short?1:s.ctx.limit||6
    const bank=cards.filter(c=>c.origin==='bank')
    const prior=C.previous(id,level)
    function fresh(){
      const last=prior.stage===3?prior.lastReviewMode:prior.stage===1?(prior.focusMode||prior.lastMode):prior.lastMode
      const index=['纠错','日译中'].includes(last)?5:modesCtx.indexOf(last)
      const dueMode=prior.stage>=14?4:prior.stage>=7?5:prior.stage>=3?(index===3?2:3):index<0?3:index
      // Keep v1 six-slot snapshots addressable, but never require six
      // answers in a new round. Existing sessions have no limit field.
      let queue=original?[+original[1]]:due?[dueMode]:[0,1,2,3,4,5]
      // Automated spaced review deliberately differs from voluntary retry.
      // Never spend a new review on a pending original if a different exercise exists.
      const avoid=new Set([prior.lastExerciseId,prior.focusExerciseId,...(prior.unresolved||[]).map(e=>e.exerciseId)])
      const choose=pool=>C.plan(id,level,pool,{model:model.ja,modes:queue,extra:short?0:2,affinity:contextAffinity,varyProduction:!short})
      const ctx=due?choose(bank.filter(c=>!avoid.has(c.key)))||choose(bank.filter(c=>c.key!==prior.lastExerciseId))||choose(bank):choose(cards)
      if(!ctx)return null
      if(!short){
        queue=prior.stage>=7?[1,2,4,5]:prior.lastMode==='造句'?[0,2,3,4]:[0,1,3,4]
        const available=[5,2,3,1,0].filter(m=>!queue.includes(m))
        ctx.limit=4
        ctx.bonus=available.find(m=>ctx.fresh.includes(m))??available[0]
      }
      if(original){
        ctx.deck[queue[0]]=id+'.'+original[2]
        ctx.fresh=[];ctx.repeat=queue.slice();ctx.revealed=queue.slice()
      }
      return {ctx,queue,step:0,intro:!short,missed:0,skipped:0,independent:0,flow}
    }
    let s=field(stateKey)||fresh()
    if(!validContext(s,id)||s.queue.some(m=>!find(s.ctx.deck[m]))||s.ctx.intro.some(k=>!find(k))||
      (!short&&s.ctx.deck.some(x=>!x))||(short&&s.queue.length!==1))return contextNotice(a)
    let raw=JSON.stringify(field(stateKey)),warning=false,feedback='',reviewing=false,reviewStep=0
    let m,c,ans,choices,chips,picks,mixed,blank,draft='',readings,shown,compare='',hints=false
    function saveRound(next){
      if(raw!==JSON.stringify(field(stateKey)))return false
      const checkpoint=next.queue.length?next:null
      if(!field(stateKey,checkpoint))return false
      raw=JSON.stringify(checkpoint)
      if(checkpoint)window.BiyoriResume?.mark('lower',{id,sub:due?'due':original?original[0]:flow?'line':''})
      else window.BiyoriResume?.clear('lower',{id})
      return true
    }
    function checkpoint(next){
      if(!saveRound(next)){warning=true;return false}
      s=next;warning=false
      if(!short&&s.queue.length){
        field('last',id)
        if(flow&&chain.findIndex(x=>x.id===field(lineKey))<=cursor)field(lineKey,id)
      }
      return true
    }
    function rememberDraft(){
      if(s.intro||reviewing||!c||feedback||raw!==JSON.stringify(field(stateKey)))return
      field(draftKey,{seed:s.ctx.seed,m,key:c.key,picks,text:draft})
      window.BiyoriResume?.mark('lower',{id,sub:due?'due':original?original[0]:flow?'line':''})
    }
    function start(){
      stop();feedback='';compare='';hints=false;reviewing=false;draft='';picks=[]
      m=s.queue[0];c=find(s.ctx.deck[m])
      if(!s.queue.length)return draw()
      if(!c)return contextNotice(a)
      blank=C.gap(c,m===3);readings=readingPairs(c)
      if(m===0){
        ans=a.mean
        choices=contextMeanings(a,c)
      }
      if(m===1){ans=c.answer;choices=C.forms(c,bank,competingVerbs(c))}
      if(m===2){
        ans=c.ja;chips=C.shuffle(c.chunks,s.ctx.seed+c.key)
        if(C.clean(chips.join(''))===C.clean(c.ja))chips.push(chips.shift())
      }
      if(m===3)ans=blank.answer
      if(m===4)ans=c.ja
      if(m===5){mixed=window.BiyoriGrammarContrast?.mixed(a,c,cards)||C.mixed(c,cards);ans=mixed.answer;choices=mixed.choices}
      const saved=field(draftKey)
      if(saved?.seed===s.ctx.seed&&saved.key===c.key&&saved.m===m){
        if(m===2&&Array.isArray(saved.picks)&&new Set(saved.picks).size===saved.picks.length&&
          saved.picks.every(i=>Number.isInteger(i)&&i>=0&&i<chips.length))picks=saved.picks
        if(typeof saved.text==='string')draft=saved.text.slice(0,240)
      }
      if(checkpoint(s)&&!s.intro)C.seen(id,c.key)
      draw()
    }
    function head(){
      const intro=s.intro||reviewing,at=total()-s.queue.length
      const back=original?'#wrong':due?'./':'#map',caption=original?'错题本':due?'返回今日学习':'语法地图'
      const line=original?'原题复测':due?'到期复习':flow?'连续练习 · '+(cursor+1)+' / '+chain.length+' 点':'语法精练'
      return '<div class="gs-mast"><div class="gs-between"><a href="'+back+'">‹ '+caption+'</a><span lang="ja" class="gs-folio">文法ノート</span><span class="gs-level">'+level+'</span></div>'+
        '<div class="gs-statusline"><b>'+line+'</b><span>'+(intro?'讲解 '+((reviewing?reviewStep:s.step)+1)+' / 3':'已完成 '+at+' / '+total())+'</span></div>'+
        '<div class="gs-track" '+(intro?'hidden':'')+' role="progressbar" aria-label="本项练习进度" aria-valuenow="'+at+'" aria-valuemin="0" aria-valuemax="'+total()+'"><span style="width:'+100*at/total()+'%"></span></div></div>'
    }
    function intro(){
      const step=reviewing?reviewStep:s.step
      const extra=step>0?find(s.ctx.intro[step-1]):null
      shown=extra||model
      if(!warning&&extra)C.seen(id,extra.key)
      const page=introPage(a,step,reviewing,extra)
      
      const coverage=s.ctx.limit?'先练 4 题 · 最多加练 1 题':'多场景练习'
      return !step?page.replace('<h1 lang="ja">','<small class="gs-context-count">'+esc(coverage)+'</small><h1 lang="ja">'):page
    }
    function orderArea(){
      const placed=picks.map((n,j)=>action(esc(chips[n]),'remove:'+j,'gs-picked','aria-label="移除 '+esc(chips[n])+'"')).join('')
      return '<div lang="ja" class="gs-slots">'+(placed||'<small lang="zh-CN">按顺序点选下方词块</small>')+'</div>'+
        '<div class="gs-tools">'+action('撤回','undo','',picks.length?'':'disabled')+action('清空','clear','',picks.length?'':'disabled')+'</div>'+
        '<div lang="ja" class="gs-bank">'+chips.map((x,i)=>action(esc(x),'pick:'+i,'',picks.includes(i)?'disabled':'')).join('')+'</div>'
    }
    function hintBank(){
      const bank=C.shuffle(wordsFor(c,m===3?[ans]:[]).filter(([w,k])=>C.hintSafe(c,ans,w,k,readings)),c.key)
      if(!bank.length)return '<div class="gs-hint"><b>想一想</b> 先找出谁做什么，再核对时间、肯否和语气。</div>'
      return '<div class="gs-hint"><b>原形提示</b><div class="gs-lexemes">'+bank.map(([w,k,z])=>'<span><span lang="ja">'+studioRuby(w,k)+'</span><small>'+esc(z)+'</small></span>').join('')+'</div></div>'
    }
    function compositionBank(){
      // The normal prompt includes dictionary words, never the connective or
      // a whole answer. Use the verified, context-aligned vocabulary first.
      const authored=c.words.map(x=>Array.isArray(x)?x:[x?.ja,x?.kana,x?.zh])
      let source=window.BiyoriContextHints?.select?.(c)?.map(x=>x.a)||wordsFor(c)
      if(!source.length&&c.origin!=='bank')source=authored
      if(m===3)source=[...source,...authored.filter(([w,k,z])=>typeof w==='string'&&w&&blank.answer.includes(w)&&
        !source.some(([a,,meaning])=>a===w||meaning===z||a.includes(w)))]
      const seen=new Set()
      const items=source.filter(([w,k,z])=>{
        if(![w,k,z].every(x=>typeof x==='string'&&x)||/^(?:私|わたし|わたくし|です|ます)$/.test(kana(w))||C.isParticle(w)||
           !C.hintSafe(c,ans,w,k,readings))return false
        const key=kana(w)+'|'+kana(k);if(seen.has(key))return false
        seen.add(key);return true
      })
      const bank=(m===4?window.BiyoriComposeWords?.get(c):null)??C.shuffle(items,s.ctx.seed+'|compose|'+c.key)
      if(!bank.length)return ''
      const positions=bank.map(([w])=>c.ja.indexOf(w))
      if(bank.length>1&&positions.every((at,i)=>at>=0&&(!i||at>positions[i-1])))bank.push(bank.shift())
      const chips=([w,k,z,kind])=>{
        // Use only matching headword/reading pairs. For an ambiguous hit,
        // show the POS shared across the exact dictionary records.
        const groups=(lookup[w]||[]).filter(id=>kana(wordBank[id]?.[1]||'')===kana(k)&&/^[ab]\d+$/.test(id))
          .map(id=>window.BiyoriWordPOS?.kinds?.(id[0]==='a'?'N5':'N4',Number(id.slice(1)),'',w)
            ?.filter(x=>x.type!=='note').map(x=>x.label)||[])
        const tags=kind?[kind]:groups.length?groups[0].filter(x=>groups.every(g=>g.includes(x))):w==='一年生'&&k==='いちねんせい'?['名词']:[]
        const glyph=studioRuby(w,k) + (w!==k&&kana(w)===kana(k)?'<small>'+esc(k)+'</small>':'')
        return '<span><span lang="ja">'+glyph+'</span><small>'+esc(z)+(tags.length?' · '+esc(tags.join('／')):'')+'</small></span>'
      }
      return '<div class="gs-hint compose-reference" role="group" aria-label="词汇库"><b>词汇库</b><small>给原形，不给语序和助词搭配。</small><div class="gs-lexemes">'+bank.map(chips).join('')+'</div></div>'
    }
    function prompt(){
      shown=c
      const choice=m===0||m===1||m===5
      const title=['标出的部分在句里有什么作用？','选出最合适的表达',window.BiyoriGrammarOrder?.prompt(c)||'请按照原句顺序排列','写出缺少的完整词组','用日语写出完整句子',mixed?.title][m]
      let body='<div class="gs-between"><div class="gs-kicker">'+labelsCtx[m]+'</div>'+action('回看讲解','revisit','gs-skip')+'</div><h2>'+esc(title)+'</h2>'
      const gap='<span class="gs-gap" aria-label="空格">　</span>'
      if(choice){
        if(m===0)body+=contextSentence(c)
        else if(m===5&&mixed.kind==='translate')body+='<div class="gs-ja" lang="ja">'+esc(c.ja)+'</div>'
        else{
          body+=contextSentence(c,m===5&&mixed.kind==='fix'?'<strong class="gs-correction">'+esc(mixed.wrong)+'</strong>':gap)
          body+='<p>'+esc(c.zh)+'</p>'
          if(m===1)body+='<small>'+esc([fixedStyle[id],a.mean.includes(c.answer)?'':a.mean].filter(Boolean).join(' · '))+'</small>'
        }
        const jp=m===1||m===5&&mixed.kind!=='translate'
        body+='<div class="gs-options '+(jp?'gs-forms':'')+'">'+choices.map((v,j)=>action('<span>'+'ABCD'[j]+'</span>'+esc(v),'choose:'+j,'',jp?'lang="ja"':'')).join('')+'</div>'
      }else if(m===2)body+='<p class="gs-zh">'+esc(c.zh)+'</p>'+orderArea()
      else{
        if(m===3)body+=contextSentence(c,gap,blank)
        body+='<p class="gs-zh">'+esc(c.zh)+'</p>'
        if(fixedStyle[id])body+='<small>本题用'+esc(fixedStyle[id])+'</small>'
        else if(C.registerFlexible(c,ans,m===3?blank.head.length:0)||(m===4&&C.allowsTopicCopulaPlain?.(c)))body+='<small>普通体、礼貌体均可，时态和肯否不变。</small>'
        body+=C.literalNotice?.(c,m===3?blank.answer:c.ja,m===3?blank.head.length:0)||''
        const label=m===3?'补全词组，不只填助词':'日语作答'
        if(m===3||m===4)body+=compositionBank()
        body+='<label class="gs-write"><span>'+label+'</span><textarea id="gs-input" rows="'+(m===3?1:3)+'" maxlength="240" autocomplete="off" autocapitalize="off" autocorrect="off" lang="ja" spellcheck="false" enterkeyhint="done"></textarea></label>'+
          '<div class="gs-between">'+(m===3?action(hints?'收起提示':'看提示','hint','gs-skip'):'')+action('清空','clear','gs-skip')+'</div>'+
          (m===3&&hints?hintBank():'')+'<div role="status" id="gs-alert" class="orange"></div>'
      }
      return body+'<div class="gs-actions">'+action(s.ctx.limit?'我还不会':'看答案再练','skip','gs-skip')+(choice?'':action('检查','check','gs-primary',m===2&&picks.length!==chips.length?'disabled':''))+'</div>'
    }
    function explainContext(){
      return '<div class="gs-why"><b>'+esc(a.name)+'</b>　'+esc(a.mean)+'<p>'+esc(spellRule(a))+'</p><p>'+esc(c.note||note(a))+'</p></div>'
    }
    function comparison(){
      const reason=compare==='translation'?'这句译法自然，但没有用到本题要练的句型。':'你的说法与参考不同，本地题库无法判断对错。'
      return '<div role="status"><div class="gs-kicker">对照句子</div><h2>'+reason+'</h2><p class="gs-answer" lang="ja">'+esc(draft)+'</p>'+
        contextExample(c)+explainContext()+'<p>核对助词、接续和意思。自评只留记录，不算独立答对。</p></div>'+
        '<div class="gs-actions">'+action('存为待核对','self')+action('再写一次','rewrite','gs-primary')+'</div>'
    }
    function finish(){
      const next=list[(list.indexOf(a)+1)%list.length]
      const onward=original?link('返回错题本','wrong','gs-primary'):due?'<a href="./" class="gs-primary">返回今日学习</a>':
        flow?(successor?link('接着练 · '+esc(successor.name),pathLink(successor),'gs-primary'):link('返回语法地图','map','gs-primary')):
        link('下一项 · '+esc(next.name),'studio/'+next.id,'gs-primary')
      const pending=s.ctx.self.length
      const helped=new Set([...s.ctx.assisted,...s.ctx.revealed].filter(n=>!s.ctx.self.includes(n))).size
      const familiar=Math.max(0,total()-s.independent-pending-helped)
      const counts=[s.ctx.limit&&s.missed?'待订正 '+s.missed+' 题':'',s.ctx.limit&&s.skipped?'看过答案 '+s.skipped+' 题':'',
        helped>(s.ctx.limit?s.missed+s.skipped:0)?'提示或订正后完成 '+(helped-(s.ctx.limit?s.missed+s.skipped:0))+' 题':'',familiar?'已见语境 '+familiar+' 题':'',pending?'待核对 '+pending+' 题':''].filter(Boolean)
      const title=pending?'你已写完，接下来核对表达':s.independent===total()?'这一轮都靠自己答对了':s.missed||s.skipped?s.ctx.limit?'今天就练到这儿，明天再巩固':'订正也是进步':'本轮完成'
      const work=[...new Set([...s.ctx.repeat,...s.ctx.assisted])].filter(m=>!s.ctx.self.includes(m))
      const focus=work.length?'<p class="gs-result-focus">下次重点练：'+work.map(m=>'<span>'+labelsCtx[m]+'</span>').join('、')+'</p>':''
      const review=C.previous(id,level)
      const corrections=(review.unresolved||[]).filter(e=>e.source==='studio'&&e.result==='incorrect'&&find(e.exerciseId))
      const redo=corrections.map(e=>{
        const n=['纠错','日译中'].includes(e.mode)?5:modesCtx.indexOf(e.mode)
        return n<0?'':link('订正原题 · '+labelsCtx[n],'studio/'+id+'/ctx-'+n+'-'+e.exerciseId.split('.')[1])
      }).join('')
      const dueDate=s.ctx.limit&&work.length?Study.plus(today(),1):review.dueAt||db.g[id]?.due
      return '<div class="gs-kicker">'+esc(a.name)+'</div><h2>'+title+'</h2><div class="gs-result-score"><span>新语境独立答对</span><strong>'+s.independent+' <small>/ '+total()+'</small></strong></div>'+
        (counts.length?'<p>'+counts.join(' · ')+'</p>':'')+
        focus+(pending?'<p>'+link('到错题本核对句子','wrong')+'</p>':'')+
        (dueDate?'<p>下次复习：'+esc(dueDate)+'。</p>':'')+
        (redo?'<p>可以先订正原题，不占本轮题量。到期复习另换场景。</p><div class="gs-actions">'+redo+'</div>':'')+
        '<div class="gs-actions">'+(original?'':due||flow?'<a href="learning-center.html">今日小结</a>':action('再练一轮','restart'))+onward+'</div>'
    }
    function draw(keep=false){
      const body=feedback||(s.intro||reviewing?intro():!s.queue.length?finish():compare?comparison():prompt())
      const view=feedback||compare?'answer':s.intro||reviewing?'intro':!s.queue.length?'finish':'practice'
      app.innerHTML='<div id="gs" class="gs gh-studio gs-context" data-view="'+view+'">'+head()+
        (warning?'<p role="alert" class="orange">本次进度未写入。请刷新加载最新记录，或检查浏览器存储空间。</p>':'')+
        '<section>'+body+'</section></div>'
      const root=$('gs')
      root.onclick=ev=>{
        const b=ev.target.closest('button[data-gs]');if(!b||b.disabled||!root.isConnected||root!==$('gs'))return
        ev.stopPropagation()
        const [cmd,index]=b.dataset.gs.split(':');respond(cmd,+index)
      }
      const input=$('gs-input')
      if(input){
        input.value=draft
        input.oninput=()=>{draft=input.value;rememberDraft()}
        // Never auto-submit an unfinished phrase or free sentence, even
        // when the learner has typed a valid shorter prefix.
        Spelling.watch(root,'#gs-input',()=>{})
        input.onkeydown=ev=>{
          if(ev.key==='Enter'&&!ev.shiftKey&&!ev.repeat&&!ev.isComposing&&ev.keyCode!==229&&!Spelling.busy(input)){
            ev.preventDefault();respond('check')
          }
        }
      }
      if(!keep)scrollTo(0,0)
    }
    function evidence(result){
      const {fresh,assisted,revealed,repeat}=s.ctx
      const hint=assisted.includes(m),exposed=revealed.includes(m)||['skip','reveal','self'].includes(result)
      const repeated=repeat.includes(m)||!fresh.includes(m)
      const ok=result==='correct'?true:result==='incorrect'?false:null
      const type=m===0?'辨义':m===2?'语序':m===5&&mixed.kind==='translate'?'辨义':
        id==='auto'||id==='trans'?'自他动词':C.isParticle(c.answer)&&!(id==='there'&&[3,4].includes(m))?'助词':
        ['past','vx','mx','ipast','ix','mashita'].includes(id)?'时态':m===4?'造句':m===3?'拼写':'接续'
      const event={kind:'grammar',at:Date.now(),source:'studio',level,id,exerciseId:c.key,
        mode:m===5?(mixed.kind==='fix'?'纠错':mixed.kind==='translate'?'日译中':'辨析'):modesCtx[m],
        result,ok,independent:ok===true&&!hint&&!exposed&&!repeated,fresh:fresh.includes(m)&&!repeat.includes(m),
        hint,revealed:exposed,repeat:repeated,errorType:ok===false||result==='skip'?type:''}
      return window.BiyoriEvidence?.withGrammarReviewPlan?.(event)||event
    }
    function saveResult(event,val,explanation){
      try{
        if(!currentUnion())return false
        const ev=window.BiyoriEvidence
        const d=ev?.ymd(new Date(event.at))||today(),ok=event.ok,mode=modesCtx[m],kind='studio-context-'+m
        const x={...db.g[id],read:db.g[id]?.read||d}
        const w=event.independent?(m<2 ? .5 : 1):ok===false?1:0
        // Corrections are valuable but must not inflate the independent
        // spacing counter, nor turn a read/self-rating into mastery.
        if(ok===false||event.independent)schedule(x,ok,w,d)
        const log=db.log.map(l=>ok===true&&l.ok!==true&&l.id===id&&l.kind===kind&&l.exerciseId===c.key&&!l.fixed?{...l,fixed:d}:l)
        const unresolved=log.some(l=>l.id===id&&l.ok===false&&!l.fixed&&l.exerciseId)
        if(ok===true&&unresolved)x.fail=Math.max(1,x.fail||0)
        else if(ok===true&&!unresolved&&x.fail){x.fail=0;x.due=Study.plus(d,1);x.last=d}
        // The course and the day planner must point at the same review date,
        // even if another question on this point was passed today.
        if(ev?.summarize)try{
          const events=ev.history().filter(e=>e.kind==='grammar'&&e.id===id)
          const schedule=ev.summarize([...events,{...event,day:d}],d)
          if(schedule?.dueAt)x.due=schedule.dueAt
        }catch{/* Existing course save is still available if the journal is unavailable. */}
        // i remains a valid legacy lesson anchor for old backups. Only
        // exerciseId + kind identifies an actual context prompt.
        log.push({id,i:c.legacyIndex??modelIndex(a),kind,mode,exerciseId:c.key,time:event.at,d,w,ok,
          independent:event.independent,revealed:event.revealed,hint:event.hint,repeat:event.repeat,
          val,ans,raw:m===0||m===5&&mixed.kind==='translate'?c.ja:c.zh,
          ...(ok?{}:{err:id,why:explanation,type:event.result==='self'?'待核对':event.errorType||'造句'})})
        const next={...db,g:{...db.g,[id]:x},log}
        saveUnion(next);db=next;return true
      }catch{return false}
    }
    function assisted(reveal=false){
      const ctx={...s.ctx,assisted:addMode(s.ctx.assisted,m)}
      if(reveal)ctx.revealed=addMode(ctx.revealed,m)
      if(!checkpoint({...s,ctx})){draw();return false}
      rememberDraft()
      return true
    }
    function grade(val,reason=''){
      if(feedback||!s.queue.length)return
      const skip=reason==='skip',self=reason==='self'
      let verdict=skip?'skip':self?'self':val===ans?'ok':'wrong'
      if(!skip&&!self){
        if(m===1&&verdict==='wrong'&&!fixedStyle[id]&&C.registerFlexible(c,ans,blank.head.length)&&
           C.match(c,val,ans,blank.head.length,readings))verdict='ok'
        if(m===2)verdict=window.BiyoriGrammarOrder?.judge(c,val,{sort:true})||
          ([c.ja,...c.alts].some(v=>C.clean(v)===C.clean(val))?'ok':'wrong')
        if(m===3){
          verdict=C.gapJudge(c,/[0-9０-９]/u.test(val)?val:norm(val),blank,{rawInput:val,readings,fixed:!!fixedStyle[id]&&id!=='there'})
          if(verdict==='wrong'&&C.readingMissing(c,ans)){
            $('gs-alert').textContent='这题的注音未载入，未扣分。请刷新后再试。';$('gs-input').focus();return
          }
        }
        if(m===4){
          verdict=C.judge(c,val,{readings,composition:true,fixed:!!fixedStyle[id],normalize:/[0-9０-９]/u.test(val)?C.clean:norm})
          if(verdict==='compare'){
            const message=window.BiyoriGrammarEntry?.message(val,c.zh)
            if(message||!/[ぁ-ゖァ-ヶ]/.test(val)||C.clean(val).length<3||C.clean(val)===C.clean(c.answer)){
              $('gs-alert').textContent=message||'请先用日语写出完整句子。';$('gs-input').focus();return
            }
          }
        }
      }
      // Chip answers have no text draft. Preserve the actual phrase order
      // as neutral evidence rather than routing to the free-text editor.
      if(m===2&&verdict==='compare')return grade(val,'self')
      if(verdict==='compare'||verdict==='translation'){
        if(!assisted(true))return
        compare=verdict;C.emit(evidence('reveal'));return draw()
      }
      const ok=verdict==='ok',event=evidence(ok?'correct':skip?'skip':self?'self':'incorrect')
      const readingNote=verdict==='wrong'&&m===4&&C.readingIssue?.(c,norm(val))
      const whole=verdict==='wrong'&&(m===3||m===4)?(m===3?blank.head+norm(val)+blank.tail:norm(val)):''
      const numberNote=whole&&C.numberJoinIssue?.(c,whole)
      const nounEndingIssue=m===4&&whole&&C.nounCopulaIssue?.(c,whole,{fixed:!!fixedStyle[id]})
      const syntaxIssue=nounEndingIssue||whole&&(C.conditionalToIssue?.(c,whole)||C.existenceIssue?.(c,whole)||(m===4&&C.polarityIssue?.(c,whole)))
      if(readingNote||numberNote||syntaxIssue)event.errorType=numberNote?'数值':readingNote?'拼写':syntaxIssue.type
      const pending=!(ok||self),ctx={...s.ctx}
      const next={...s,ctx,queue:s.queue.slice(1),independent:s.independent+Number(event.independent)}
      if(pending){
        if(!ctx.limit)next.queue.push(m)
        if(skip)next.skipped++;else next.missed++
        ctx.repeat=addMode(ctx.repeat,m);ctx.revealed=addMode(ctx.revealed,m)
      }
      if(self)ctx.self=addMode(ctx.self,m)
      const weak=ctx.limit&&!self&&(pending||event.hint||event.revealed)
      const added=weak&&ctx.limit===4
      if(added){
        ctx.limit=5
        next.queue.push(ctx.bonus)
      }
      const why=readingNote||numberNote||syntaxIssue?readingNote||numberNote||syntaxIssue.note:self?'不同表达，保留待核对，不计错。':m===2?'对照语序：'+c.chunks.join(' → '):
        m===3?'这里要写完整词组：'+ans+'。'+spellRule(a):
        m===5&&mixed.kind==='fix'?'把「'+mixed.wrong+'」改成「'+ans+'」。'+a.mean:
        a.mean+'。'+(c.note||note(a))
      const saved=saveRound(next)
      if(!saved||((!skip||ctx.limit)&&!saveResult(event,val,why))){
        if(saved)saveRound(s)
        warning=true;draw();return
      }
      field(draftKey,null);C.emit(event)
      if(weak||ctx.limit&&!next.queue.length&&[...ctx.assisted,...ctx.repeat].some(i=>!ctx.self.includes(i))){
        // Leave original scheduling/evidence and voluntary wrong-book
        // review untouched. The day planner skips only this local date.
        try{localStorage.setItem('biyori.grammar.defer.v1.'+id,Study.plus(today(),1))}catch{warning=true}
      }
      s=next;compare=''
      if(!short&&!s.queue.length){
        if(field('last')===id)field('last',null)
        if(flow&&field(lineKey)===id)field(lineKey,successor?.id??null)
      }
      const title=ok?(event.independent?'独立答对了':event.repeat?'这次答对了 · 熟悉语境':'提示后答对了'):
        self?'已存为待核对，不计分':nounEndingIssue?esc(nounEndingIssue.title):ctx.limit?skip?'看懂参考就好':'先看这一处，再试新场景':skip?'已看参考，稍后再练':'再想想，稍后重练'
      const nextText=!s.queue.length?'看本轮小结':ctx.limit===5&&s.queue.length===1?'换个场景试一次':!ctx.limit&&pending&&s.queue.length===1?'再试一次':'下一题'
      feedback='<div role="status"><div class="gs-kicker">'+labelsCtx[m]+'</div><h2 data-grade-result class="'+(ok?'green':'orange')+'">'+title+'</h2>'+
        (added?'<p>本轮只加 1 题，换个场景试试。其余留到明天。</p>':weak?'<p>本轮不再加题，明天再复习。</p>':'')+
        (!ok&&!skip?'<p class="'+(self?'gs-answer':'gs-wrong')+'">你的答案　'+esc(val)+'</p>':'')+
        (m!==2&&m!==4?'<p class="gs-answer">参考　'+esc(ans)+'</p>':'')+
        (ok&&(m===4||m===2)&&C.clean(val)!==C.clean(ans)?'<p class="gs-answer">'+(m===2?'你的语序也成立：':'')+'<span lang="ja">'+esc(val)+'</span></p>':'')+
        (nounEndingIssue?'<p class="gs-copula-note">'+esc(why)+'</p>':'')+
        contextExample(c)+(pending&&!nounEndingIssue?'<p>'+esc(why)+'</p>':'')+explainContext()+'</div>'+
        '<div class="gs-actions">'+action(nextText+'　→','next','gs-primary')+'</div>'
      draw()
      if(!skip&&!self){window.GrammarFeedback?.show(ok,$('gs').querySelector('[data-grade-result]'));autoVoice(c.ja)}
    }
    function respond(cmd,n){
      if(cmd==='sound'||cmd==='slow')return voice(shown.ja,cmd==='slow' ? .68 : .9)
      if(cmd==='revisit'&&!s.intro&&!feedback&&!compare&&s.queue.length&&!reviewing){
        if(!assisted())return
        stop();reviewing=true;reviewStep=0;return draw()
      }
      if(s.intro||reviewing){
        const step=reviewing?reviewStep:s.step
        if(cmd==='forward'&&step<2||cmd==='back'&&step>0){
          stop();const next=step+(cmd==='forward'?1:-1)
          if(reviewing)reviewStep=next
          else checkpoint({...s,step:next})
          return draw()
        }
        if(reviewing&&(cmd==='return'||cmd==='begin'&&step===2)){stop();reviewing=false;return draw()}
        if(cmd==='begin'&&s.intro&&step===2){
          if(!checkpoint({...s,intro:false}))return draw()
          C.emit({source:'studio',level,id,mode:'识别',exerciseId:C.exerciseId(id,model.ja),result:'read',ok:null,independent:false})
          return start()
        }
        return
      }
      if(cmd==='next'&&feedback)return start()
      if(cmd==='restart'&&!s.queue.length&&!feedback){
        const next=fresh();if(!next)return contextNotice(a)
        if(!checkpoint(next))return draw()
        return start()
      }
      if(feedback||!s.queue.length)return
      if(compare){
        if(cmd==='self')return grade(draft,'self')
        if(cmd==='rewrite'){compare='';draft='';rememberDraft();draw();$('gs-input')?.focus()}
        return
      }
      if(cmd==='skip')return grade('','skip')
      if(cmd==='choose'&&[0,1,5].includes(m)&&choices[n])return grade(choices[n])
      if(m===2){
        if(cmd==='pick'&&!picks.includes(n)&&chips[n])picks.push(n)
        if(cmd==='remove')picks.splice(n,1)
        if(cmd==='undo')picks.pop()
        if(cmd==='clear')picks=[]
        if(cmd==='check'&&picks.length===chips.length)return grade(picks.map(i=>chips[i]).join(''))
        rememberDraft();return draw(true)
      }
      if(m===3||m===4){
        const input=$('gs-input')
        if(cmd==='hint'){if(hints){hints=false;return draw(true)}if(assisted()){hints=true;draw(true)}return}
        if(cmd==='clear'){input.value=draft='';rememberDraft();$('gs-alert').textContent='';input.focus();return}
        if(cmd==='check')Spelling.submit(input,()=>{
          if(!input.isConnected||input!==$('gs-input')||feedback||Spelling.busy(input))return
          const val=input.value.trim()
          if(!norm(val)){$('gs-alert').textContent=m===4?'先写一句日语，再检查。':'先补全词组，再检查。';input.focus();return}
          draft=val;grade(val)
        },()=>{$('gs-alert').textContent='请先确认输入法选字。'})
      }
    }
    start()
  }
  function open(id,retry){
    const a=by[id]
    const single=/^[0-4]-\d+$/.test(retry) && !!a.examples[+retry.split('-')[1]]
    const flow=retry==='line'&&!single
    const level=a.ch[0], chain=flow?pathFor(level):[]
    const cursor=chain.indexOf(a), successor=chain[cursor+1]
    const lineKey='line'+level
    // Browser Back, reload or an older link can revisit a completed point.
    // Do not silently generate a new round or rewind the continuous bookmark.
    const bookmark=flow?field(lineKey):null
    const ahead=flow?chain.findIndex(point=>point.id===bookmark):-1
    if(ahead>cursor&&!resume(id)&&(db.g[id]?.born||db.log.some(x=>x.id===id&&x.ok===true&&/^studio-/.test(x.kind)))){
      const current=chain[ahead]
      app.innerHTML='<div id="gs" class="gs gh-studio" data-view="finish"><div class="gs-mast"><a href="#map">‹ 语法地图</a></div><section>'+
        '<div class="gs-kicker">N'+level+' 连续练习</div><h1>'+esc(a.name)+'</h1><p>你已练到第 '+(ahead+1)+' 个语法点，进度没有退回。</p>'+
        '<div class="gs-actions">'+link('单独再练本项','studio/'+id)+link('继续 · '+esc(current.name),pathLink(current),'gs-primary')+'</div></section></div>'
      scrollTo(0,0)
      return
    }
    const due=retry==='due',original=/^ctx-([0-5])-([a-z0-9]{1,8})$/.exec(retry||'')
    const saved=field(id)
    if(!single&&(saved?.ctx||original||due||!saved&&C?.bank(id,'N'+level).length>=4)){
      if(!C||(!due&&!original&&saved&&!validContext(saved,id)))return contextNotice(a)
      return openContext(a,{flow,successor,chain,cursor,lineKey,due,original})
    }
    if(!single&&!resume(id))return contextNotice(a)
    const length=single?1:5
    const fresh=()=>({step:0,indices:[modelIndex(a),...shuffle(a.examples.map(e=>e.i).filter(i=>i!==modelIndex(a))).slice(0,5)],queue:[0,1,2,3,4],missed:0,skipped:0,intro:true})
    let s=single?fresh():resume(id)
    // A legacy lead-in had a random example. Keep all ongoing question queues.
    if(s.intro){
      if(!Number.isInteger(s.step)||!chapters[s.step])s.step=0
      const i=s.indices.indexOf(modelIndex(a))
      if(i>0)s.indices[i]=s.indices[0]
      s.indices[0]=modelIndex(a)
    }
    if(single){
      const [m,i]=retry.split('-').map(Number)
      s.indices[m+1]=i;s.queue=[m];s.intro=false
    }
    let reviewing=false,reviewStep=0,draft=''
    let m,e,ans,choices,chips,picks,feedback='',warning=false,roundJSON
    const head=()=>`<div class="gs-mast"><div class="gs-between"><a href="${single?'#wrong':'#map'}">‹ ${single?'返回错题':'语法地图'}</a><span class="gs-folio" lang="ja">文法ノート</span><span class="gs-level">N${a.ch[0]}</span></div>
      <div class="gs-statusline"><b>${single?'原题复测':flow?'连续练习 · '+(cursor+1)+' / '+chain.length+' 点':'语法精练'}</b><span>${s.intro||reviewing?'讲解 '+((reviewing?reviewStep:s.step)+1)+' / 3':'已通过 '+(length-s.queue.length)+' / '+length}</span></div>
      <div ${s.intro||reviewing?'hidden':''} class="gs-track" role="progressbar" aria-label="本项练习进度" aria-valuenow="${length-s.queue.length}" aria-valuemin="0" aria-valuemax="${length}"><span style="width:${100*(length-s.queue.length)/length}%"></span></div></div>`
    function saveState(next=s){
      if(single)return true
      const raw=JSON.stringify(field(id))
      if(roundJSON!==undefined&&roundJSON!==raw)return false
      const state=next.queue.length?{...next,flow}:null
      if(!field(id,state))return false
      roundJSON=JSON.stringify(state)
      if(state){field('last',id);window.BiyoriResume?.mark('lower',{id})}
      else {if(field('last')===id)field('last',null);window.BiyoriResume?.clear('lower',{id})}
      return true
    }
    // Drafts are not answers and must not change the shared round checkpoint.
    const draftKey='draft.'+id
    const draftAt=()=>JSON.stringify([s.indices,s.queue,s.missed,s.skipped])
    function rememberDraft(){
      if(single||s.intro||m<2||roundJSON!==JSON.stringify(field(id)))return
      field(draftKey,m===2?{at:draftAt(),chips,picks}:{at:draftAt(),text:draft})
    }
    function restoreDraft(){
      if(single||s.intro||m<2)return
      const old=field(draftKey)
      if(old?.at!==draftAt())return
      if(m===2){
        if(!Array.isArray(old.chips)||JSON.stringify([...old.chips].sort())!==JSON.stringify(pieces(e).sort())||
          !Array.isArray(old.picks)||new Set(old.picks).size!==old.picks.length||
          !old.picks.every(i=>Number.isInteger(i)&&i>=0&&i<old.chips.length))return
        chips=old.chips;picks=old.picks
      }else if(typeof old.text==='string')draft=old.text.slice(0,90)
    }
    function start(){
      stop()
      m=s.queue[0];e=question(a,s.intro?s.indices[0]:s.indices[m+1],s.intro?-1:m)
      picks=[];draft='';feedback=''
      if(!s.intro && e){
        ans=m===0?a.mean:m===2?e.ja:target(e.focus)
        choices=m<2?options(a,e,m===0):[]
        chips=m===2?scrambled(e):[]
        restoreDraft()
      }
      warning=!saveState()
      if(flow&&s.queue.length&&!warning)field(lineKey,id)
      draw()
    }
    function intro(){return introPage(a,reviewing?reviewStep:s.step,reviewing)}
    function orderArea(){
      const picked=picks.map((n,j)=>action(esc(chips[n]),'remove:'+j,'gs-picked','aria-label="移除 '+esc(chips[n])+'"')).join('')
      return `<div class="gs-slots">${picked||'<small>按顺序点选下方词块</small>'}<span>${e.ja.at(-1)}</span></div>
        <div class="gs-tools">${action('撤回','undo','',picks.length?'':'disabled')}${action('清空','clear','',picks.length?'':'disabled')}</div>
        <div class="gs-bank">${chips.map((c,j)=>action(esc(c),'pick:'+j,'',picks.includes(j)?'disabled':'')).join('')}</div>`
    }
    function prompt(){
      const t=e.focus
      const gap='<span class="gs-gap" aria-label="空格">　</span>'
      const skip=action('跳过','skip','gs-skip')
      const check=action('检查','check','gs-primary',m===2&&picks.length!==chips.length?'disabled':'')
      const questionTitle=[meaningChoices[id]?'标出的动词怎样变形？':'标出的部分在句中有什么作用？','根据中文，选出合适的表达','请按照原句顺序排列','根据提示写出空缺部分','默写空缺部分'][m]
      let body=`<div class="gs-between"><div class="gs-kicker">${names[m]}</div>${single?'':action('回看讲解','revisit','gs-skip')}</div><h2>${questionTitle}</h2>`
      const cue=({wa:'把前面的名词作为话题',contrast:'比较两个不同的情况',ga:'标出动作主体',gstate:'标出具有这一性质的部分',
        path:'强调经过的路径',leave:'强调离开的地点',auto:'给自动词标出主体',trans:'给他动词标出宾语',
        u3096:'补全「计划」的表达，含连接成分',u7916:'并列叙述，暗示还有其他理由',u8078:'列举不止一个理由',u8244:'先并列理由，再交代原因',
        kara:'直接说出原因',node:'柔和地说明原因',u3474:'本人作出决定',u3753:'事情已有安排',
        looks:'从外观判断',hear:'转述听来的消息',u9746:'事先准备',u9850:'保持状态'})[id]
      const task=[fixedStyle[id],cue||(particle(t)?'只填助词':null)].filter(Boolean).join(' · ')
      if(task&&m!==0&&m!==2)body+='<small>'+esc(task)+'</small>'
      if(m<2){
        body+=renderSentence(e,m===0?'':gap)
        if(m===1)body+='<p>'+esc(zh(e))+'</p>'
        body+=`<div class="gs-options ${m===1?'gs-forms':''}">${choices.map((c,j)=>action('<span>'+('ABCD'[j])+'</span>'+esc(c),'choose:'+j)).join('')}</div>`
      }else if(m===2){
        body+='<p class="gs-zh">'+esc(zh(e))+'</p>'+orderArea()
      }else{
        const input='<input lang="ja" id="gs-input" type="text" aria-label="填写空缺部分" maxlength="90" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="done">'
        body+=renderSentence(e,input)+'<p>'+esc(zh(e))+'</p>'
        if(m===3){
          const hint=particle(t)?a.mean : t.x!==t.w?studioRuby(t.w,t.k)+'　'+a.mean:
            (reading(t).length>1?'首音「'+esc(reading(t)[0])+'」 · ':'')+a.mean
          body+='<div class="gs-hint"><b>提示</b> '+hint+'</div>'
        }
        body+='<div class="gs-between"><small>可用汉字、假名或罗马字</small>'+action('清空','clear','gs-skip')+'</div><div role="status" id="gs-alert" class="orange"></div>'
      }
      return body+'<div class="gs-actions">'+skip+(m<2?'':check)+'</div>'
    }
    function finish(){
      const next=list[(list.indexOf(a)+1)%list.length]
      const onward=single?link('返回错题','wrong','gs-primary'):
        flow?(successor?link('接着练 · '+esc(successor.name),pathLink(successor),'gs-primary'):link('返回语法地图','map','gs-primary')):
        link('下一项 · '+esc(next.name),'studio/'+next.id,'gs-primary')
      return `<div class="gs-kicker">练习完成</div><h1>${esc(a.name)}</h1><h2 class="green">${single?'原题已通过':flow&&!successor?'本级连续练习到达最后一项':'5 项练习全部通过'}</h2>
        <p>${s.missed||s.skipped?'答错 '+s.missed+' 次，跳过 '+s.skipped+' 次，均已重练通过。':'一次通过。'}${!warning&&db.g[id]?.due?'下次复习：'+db.g[id].due+'。':''}</p>
        ${single&&resume(id)?'<p>错题本复测独立计分，原练习中待完成的题目仍需在原处通过。</p>':''}
        <div class="gs-actions">${(single||flow?'':action('再练一轮','restart'))+onward}</div>`
    }
    function draw(reorder=false){
      const content=feedback || (s.intro||reviewing?intro():!s.queue.length?finish():prompt())
      app.innerHTML=`<div id="gs" class="gs gh-studio" data-view="${feedback?'answer':s.intro||reviewing?'intro':!s.queue.length?'finish':'practice'}">${head()}${warning?'<p class="orange" role="alert">进度未写入复习记录，未计分。请刷新以载入最新记录，或检查浏览器存储空间后重试。</p>':''}<section>${content}</section></div>`
      const root=$('gs')
      root.onclick=ev=>{
        const button=ev.target.closest('button[data-gs]')
        if(!button||button.disabled||root!==$('gs')||root.isConnected===false)return
        ev.stopPropagation()
        const [cmd,index]=button.dataset.gs.split(':')
        respond(cmd,+index)
      }
      if(!feedback&&!s.intro&&!reviewing&&s.queue.length&&m>=3){
        const input=$('gs-input')
        input.value=draft
        input.oninput=()=>{draft=input.value;rememberDraft()}
        Spelling.watch(root,'#gs-input',el=>{
          if(!feedback&&accepts(e,el.value))grade(el.value.trim(),false,true)
        })
        input.onkeydown=ev=>{
          if(ev.key==='Enter'&&!ev.isComposing&&ev.keyCode!==229&&!Spelling.busy(input)){
            ev.preventDefault();respond('check')
          }
        }
      }
      if(!reorder)scrollTo(0,0)
    }
    function grade(val,skipped=false,automatic=false){
      if(feedback||!s.queue.length)return
      const ok=!skipped && (m<2 ? val===ans : m===2 ? matches(e,norm(val)) : accepts(e,val))
      const updated={...s,queue:s.queue.slice(1)}
      if(!ok){updated.queue.push(m);if(skipped)updated.skipped++;else updated.missed++}
      // Save a reversible studio checkpoint first. A stale shared snapshot
      // or a quota error must never advance the queue or show "passed".
      const saved=saveState(updated)
      if(!saved||(!skipped&&!writeResult(a,e,m,val,ans,ok))){
        if(saved)saveState(s)
        warning=true
        draw()
        if(m>=3)$('gs-input').value=val
        return
      }
      if(!single)field(draftKey,null)
      warning=false
      s=updated
      if(flow&&!s.queue.length)field(lineKey,successor?.id??null)
      const label=ok?(automatic?'✓ 回答正确':'回答正确'):skipped?'已跳过 · 稍后重练':'再想一想 · 稍后重练'
      const next=s.queue.length?(!ok&&s.queue.length===1?'再试一次':'下一题'):'查看结果'
      feedback=`<div role="status"><div class="gs-kicker">${names[m]}</div>
        <h2 data-grade-result class="${ok?'green':'orange'}">${label}</h2>
        ${!ok&&!skipped?'<p class="gs-wrong">你的答案　'+esc(val)+'</p>':''}
        ${m===2?'':'<p class="gs-answer">'+(ok&&norm(val)!==norm(ans)?'✓ '+esc(val)+'　参考写法：':ok?'✓ ':'参考答案　')+esc(ans)+'</p>'}
        ${example(e)}
        <div class="gs-why"><b>${esc(a.name)}</b>　${esc(explain(a,e,m))}${!ok?'<p>'+esc(skipped?note(a):reason(a,e,m,val))+'</p>':''}</div></div>
        <div class="gs-actions">${flow&&!s.queue.length&&successor?link('接着练 · '+esc(successor.name),pathLink(successor),'gs-primary'):action(next+'　→','next','gs-primary')}</div>`
      draw()
      if(!skipped)window.GrammarFeedback?.show(ok,$('gs').querySelector('[data-grade-result]'))
      if(automatic&&ok){
        // Keep the feedback visible briefly; stop at the end of this point.
        if(s.queue.length)Spelling.proceed($('gs').querySelector('[data-gs="next"]'))
      }else if(!skipped)autoVoice(e.ja)
    }
    function respond(cmd,n){
      if(cmd==='sound'||cmd==='slow')return voice(reviewing?a.examples[modelIndex(a)].ja:e.ja,cmd==='slow' ? .68 : .9)
      if(cmd==='revisit'&&!single&&!s.intro&&!feedback&&s.queue.length&&!reviewing){
        stop();draft=m>=3?$('gs-input').value:'';rememberDraft();reviewing=true;reviewStep=0;return draw()
      }
      if(s.intro||reviewing){
        const step=reviewing?reviewStep:s.step
        if(cmd==='forward'&&step<2||cmd==='back'&&step>0){
          stop()
          const next=step+(cmd==='forward'?1:-1)
          if(reviewing)reviewStep=next
          else {s.step=next;warning=!saveState()}
          return draw()
        }
        if(reviewing&&(cmd==='return'||cmd==='begin'&&step===2)){
          stop();reviewing=false;draw()
          if(m>=3)$('gs-input').value=draft
          return
        }
        if(cmd==='begin'&&s.intro&&step===2){s.intro=false;return start()}
        return
      }
      if(cmd==='next'&&feedback)return start()
      if(cmd==='restart'&&!s.queue.length&&!feedback){s=fresh();return start()}
      if(feedback||s.intro||!s.queue.length)return
      if(cmd==='skip')return grade('',true)
      if(cmd==='choose'&&m<2&&choices[n])return grade(choices[n])
      if(m===2){
        if(cmd==='pick'&&!picks.includes(n)&&chips[n])picks.push(n)
        if(cmd==='remove')picks.splice(n,1)
        if(cmd==='undo')picks.pop()
        if(cmd==='clear')picks=[]
        if(cmd==='check'&&picks.length===chips.length)return grade(picks.map(i=>chips[i]).join(''))
        rememberDraft()
        return draw(true)
      }
      if(m>=3){
        const input=$('gs-input')
        if(cmd==='clear'){input.value=draft='';rememberDraft();$('gs-alert').textContent='';input.focus();return}
        if(cmd==='check')Spelling.submit(input,()=>{
          if(input.isConnected===false||input!==$('gs-input')||feedback||Spelling.busy(input))return
          const val=input.value.trim()
          if(!norm(val)){$('gs-alert').textContent='先填写空格，再检查。';input.focus();return}
          grade(val)
        },()=>{$('gs-alert').textContent='请先确认输入法选字。'})
      }
    }
    start()
  }
  function contextMeanings(a,c){
    const contrast=window.BiyoriGrammarContrast?.recognize(a,c)
    if(contrast)return contrast
    const id=a.id,ans=a.mean
    const sibling=list.filter(x=>x.id!==id&&x.ch===a.ch&&!overlap[id]?.includes(x.id)&&x.mean!==ans)
    const pool=meaningChoices[id]||C.shuffle(sibling,c.key).map(x=>x.mean)
    return C.shuffle(only([ans,...pool,...list.filter(x=>x.ch[0]===a.ch[0]&&x.mean!==ans&&!overlap[id]?.includes(x.id)).map(x=>x.mean)],4),c.key+'/recognition')
  }
  return {open,launch,drill,homeResume,lineLinks,contextCards,contextSentence,contextMeanings,wordsFor,readingPairs,contextAffinity,fixedStyle}
})()
