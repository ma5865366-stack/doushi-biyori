const {list,lex,sets}=lessons,by=Object.fromEntries(list.map(a=>[a.id,a])),{key,n5,read,stats,mix,today}=Linker
const indexes={},wordBank={},lookup={},order=mix(637).map(i=>'b'+i)
for(const [prefix,data] of [['a',bank],['b',four]])data.forEach(([w,k,m],i)=>{let id=prefix+i;wordBank[id]=[w,k,m];(lookup[w]??=[]).push(id)})
const kana=s=>s.normalize('NFKC').replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96))
 .replace(/\d+(?:[.,]\d+)*/g,n=>/^[1-9]\d{0,2}(?:,\d{3})+$/.test(n)?n.replace(/,/g,''):n)
 .replace(/[\s、。！？!?，,.]+/g,(mark,i,t)=>{
  if(!/\d/.test(t[i+mark.length]||''))return '';
  const before=t[i-1]||'';
  if(/\d/.test(before))return mark;
  // Match the grammar context grader: 日,2人 is a clause comma, not a number.
  if(mark.trim()===','&&/[\p{L}々]/u.test(before))return '';
  return /[.,]$/.test(mark)?mark:'';
 })
const split=s=>s.split(' ')
function ref(w){
 const [k,m]=lex[w],ids=lookup[w]||[],id=ids.find(i=>kana(wordBank[i][1])===kana(k))||(!['開く','十分'].includes(w)&&ids[0])||'w'+w
 wordBank[id]??=[w,k,m];return id
}
function pos(w){
 if(split('会う 貸す 返す 乗る 間に合う ある 分かる 行く 呼ぶ 泣く 歩く 泳ぐ 遊ぶ 休む 働く 走る 帰る 降る 閉まる 開く 聞く 読む 言う 書く 買う 作る 持つ 着く 頼む 渡す 飲む 出す 探す 取る 入る 歌う 話す 終わる 向かう 困る もらう 洗う 運ぶ 使う なる 鳴る 待つ 撮る 知る 気がつく 違う 戻る 乗る').includes(w))return 1
 if(split('決める いる 起きる 出る 寝る 食べる あげる くれる 見る 出かける 降りる 逃げる 忘れる 褒める 開ける 閉める できる 遅れる 増える 見える 聞こえる 教える 調べる 晴れる').includes(w))return 2
 if(w==='来る'||w.endsWith('する'))return 3
 if(split('静か きれい にぎやか 有名 便利 元気 上手 下手 好き 嫌い 安全 必要 大事').includes(w))return 5
 if(w==='ください')return 9
 if(w.endsWith('い')&&!split('おととい あさって はい 間違い 匂い お待ちください ご確認ください いくら どれ').includes(w))return 4
 return /^(よく|あまり|全然|もう|まだ|きっと|なかなか|ほとんど|ぜひ|急に|さっき|だんだん|どんどん|やっと|ようやく|一緒に|全部|一番|どう|なぜ)$/.test(w)?6:/^(それ|そして|しかし|だから|でも|または|例えば)/.test(w)?7:/^(この|こんな|どんな)$/.test(w)?8:0
}
const types=['名词','五段','一段','不规则','イ形','ナ形','副词','接续词','连体词','请求表达']
function inf(w,f='',h=false){
 let k=lex[w][0],v=h?k:w,c=pos(w),b=v.slice(0,-1)
 if(!f)return v
 if(c>0&&c<4){
 let [m,e,n,t,x,o,y,l,u,a]=forms({w,k,c},h),s=m.slice(0,-2)
 return {m,e,n,t,x,o,b:y,k:l,u:u.slice(0,-1),c:a,c0:a.slice(0,-1),f:a.slice(0,-1)+'られ',r:c===3?w==='来る'?h?'こい':'来い':v.slice(0,-2)+'しろ':c===2?b+'ろ':y.slice(0,-1),s,mn:s+'ません',mt:s+'ました',mx:s+'ませんでした',z:n.slice(0,-1)+'く',z2:n.slice(0,-1),kz:l.slice(0,-1)+'なく',t0:e.slice(0,-1)}[f]
 }
 if(c===4){if(w==='いい')b='よ';return {pol:v+'です',t:b+'かった',x:b+'くなかった',n:b+'くない',e:b+'くて',i:b,ad:b+'く',z2:b+'くな'}[f]}
 return v+({d:'だ',pol:'です',t:'だった',n:'じゃない',x:'じゃなかった',e:'で',pt:'でした',pn:'ではありません',px:'ではありませんでした'}[f]??'ERROR')
}
const tails={'前':'まえ','後':'あと','場合':'ばあい','思':'おも','聞':'き','言':'い','始':'はじ','続':'つづ','出':'だ','終':'お','方':'かた','間':'あいだ','中':'ちゅう','必要':'ひつよう','以上':'いじょう','以下':'いか','以外':'いがい','未満':'みまん','次':'つぎ'}
function expand(a,[j,z],i){
 let sub=w=>sets[w]?.[i]||w
 let ts=j.split('.').map(t=>{
 let [base,p='']=t.replace('*','').split('/'),[left,s='']=base.split('+'),[q,f='']=left.split(':'),w=sub(q),id=ref(w),[k,m]=lex[w],c=pos(w)
 let x=inf(w,f),y=inf(w,f,true)
 if(['u','f'].includes(f)&&!s){x+='る';y+='る'}
 if(!x||x.includes('ERROR'))throw Error([a.id,w,f])
 return {w,k,m,id,c,f,s,p,x:x+s,y:y+s.replace(/必要|場合|以上|以下|以外|未満|[一-龥]/g,r=>tails[r]||r),star:t.startsWith('*')}
 })
 let zh=z.replace(/[A-Z]+/g,q=>lex[sub(q)]?.[1]||q).replace(/·/g,''),ja=ts.map(t=>t.x+t.p).join('')+(/？$/.test(z)?'？':/！$/.test(z)?'！':'。')
 return {ts,zh,ja,focus:ts.find(t=>t.star),id:a.id}
}
for(let a of list){
 a.examples=[]
 for(let pair of a.ex)for(let i=0;i<(/[A-Z]/.test(pair[0])?6:1);i++){
 let e=expand(a,pair,i)
 if(a.examples.some(x=>x.ja===e.ja))continue
 e.i=a.examples.length;a.examples.push(e)
 for(let id of new Set(e.ts.map(t=>t.id)))(indexes[id]??=[]).push(e)
 }
}
const roma={}
for(const line of ['aあいうえお','kかきくけこ','gがぎぐげご','sさしすせそ','zざじずぜぞ','tたちつてと','dだぢづでど','nなにぬねの','hはひふへほ','bばびぶべぼ','pぱぴぷぺぽ','mまみむめも','rらりるれろ','yや_ゆ_よ','wわ___を','xぁぃぅぇぉ']){
 let r=line[0]==='a'?'':line[0]
 Array.from(line.slice(1)).forEach((h,i)=>{if(h!=='_')roma[r+'aiueo'[i]]=h})
}
Object.assign(roma,{shi:'し',chi:'ち',tsu:'つ',fu:'ふ',ji:'じ',xtu:'っ',ltu:'っ',xtsu:'っ',nn:'ん',n:'ん','-':'ー',"n'":'ん'})
for(let [r,h] of Object.entries({ky:'き',gy:'ぎ',sh:'し',sy:'し',ch:'ち',ty:'ち',ny:'に',hy:'ひ',by:'び',py:'ぴ',my:'み',ry:'り',j:'じ',zy:'じ',xy:''}))'auo'.split('').forEach((v,i)=>roma[r+v]=h+'ゃゅょ'[i])
function romanKana(s){
 let out=''
 while(s){
 if(/^([bcdfghjklmpqrstvwxyz])\1|^tch/.test(s)){out+='っ';s=s.slice(1);continue}
 let q=[4,3,2,1].map(n=>s.slice(0,n)).find(k=>Object.hasOwn(roma,k)&&!(k==='nn'&&/^nn[aeiouy]/.test(s)))||s[0]
 out+=roma[q]||q;s=s.slice(q.length)
 }
 return out
}
// Grading may ignore punctuation. The explicit conversion/previews are
// editors: preserve separators, spaces, numerals and existing Japanese.
function norm(s){return romanKana(kana(s.toLowerCase()))}
function convertInputKana(s){
 return s.replace(/(?:[nｎ]'(?=[aiueoyａｉｕｅｏｙ])|[a-zａ-ｚ])+|[ァ-ヶヽヾｦ-ﾟ][\u3099\u309aァ-ヶヽヾｦ-ﾟ]*/giu,(value,offset,text)=>{
  const spelling=value.normalize('NFKC').toLowerCase();
  if(/^[a-z]/.test(spelling)){
   if(/\p{Nd}/u.test(text[offset-1]||'')||/\p{Nd}/u.test(text[offset+value.length]||''))return value;
   const converted=romanKana(spelling);
   return /[a-z]/.test(converted)?value:converted;
  }
  return spelling.replace(/[ァ-ヶヽヾ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));
 });
}
const initial=()=>({g:{},v:{},log:[],s:{cap:150,newV:15,newG:3,minutes:90,goal:'N2',date:'2027-07-01',gap:[1,3,7,14,30],known:60,review:25},round:{}})
// N4 and grammar share a single record. Read the value and its comparison
// token from the same snapshot, including when the first tab has no data yet.
let unionLastSaved=localStorage.getItem(key),db=JSON.parse(unionLastSaved||'null')??initial(),p5=read(n5),r5=read('biyori.n5.v1')
const staleUnion='另一页面已更新学习进度。本页没有覆盖，请刷新后继续。'
const currentUnion=()=>localStorage.getItem(key)===unionLastSaved
function saveUnion(next){
 const raw=JSON.stringify(next)
 if(!currentUnion())throw Error(staleUnion)
 localStorage.setItem(key,raw);unionLastSaved=raw
}
function save(next=db){
 try{saveUnion(next);db=next;return true}
 catch(err){alert(err.message===staleUnion?staleUnion:'浏览器无法保存，请立即导出进度。');return false}
}
function bucket(id){
 let i=id.slice(1),x=id[0]==='a'?p5.cards?.[i]:db.v[id],rec=id[0]==='a'?r5[i]:null,d=today()
 if(db.v[id]?.miss&&db.v[id]?.fail)return 3; if(x?.born===d||rec?.date===d)return 1
 if(x?.born>=Study.plus(d,-6)&&x.n<3)return 0
 if(x?.due&&x.due<=d)return 2
 if(x?.fail||x?.miss||rec?.s===2||x?.q===2||x?.s===2||db.log.some(l=>l.err===id&&l.type==='词汇'&&!l.fixed))return 3
 return x||rec?4:id[0]==='w'?6:5
}
const tags=['近期未稳','今日新词','到期','易错','已学','新词','拓展']
function rank(e,review=false){
 let b=[...new Set(e.ts.filter(t=>!/[。、]/.test(t.w)).map(t=>t.id))].map(bucket),s=db.s
 let weak=db.log.slice(-20).filter(x=>x.ok===false).length>5,known=s.known+(review?-20:10)+(weak?8:0),rev=s.review+(review?22:-8)
 let score=b.map(v=>v===4?known:v<4?rev*1.9+12-v*3:v===5?100-s.known-s.review:0)
 return score.reduce((a,b)=>a+b,0)/b.length-5*Math.max(0,b.filter(v=>v>4).length-1)
}
function schedule(x,ok,weight,d=today()){
 x.born??=d;x.n??=0;x.fail=ok?0:(x.fail||0)+1
 if(!ok)x.n=0
 else if(!x.last||x.last!==d)x.n+=weight
 else x.n=Math.max(x.n,weight)
 if(ok&&x.n>=3)delete x.miss;x.last=d;x.due=Study.plus(d,db.s.gap[Math.min(4,Math.max(0,Math.floor(x.n)-1))])
}
const history=id=>db.log.filter(x=>x.id===id&&x.ok!==null&&x.mode!=='词汇')
function state(id){
 const x=db.g[id],h=history(id)
 if(x?.fail)return x.fail>1?4:3
 // Never promote a new context round from same-day repetitions or self checks.
 // Legacy records keep the old rules until new measured attempts exist.
 if(h.some(l=>l.exerciseId||/^studio-context-/.test(l.kind))){
  const evidence=window.BiyoriGrammarContext?.previous(id,'N'+by[id].ch[0])
  if(evidence?.needsCorrection)return 3
  if(evidence?.mastery==='稳定掌握')return 2
  const productive=h.filter(l=>l.independent===true&&l.ok&&!l.hint&&!l.revealed&&!l.repeat&&['排序','造句','拼写'].includes(l.mode))
  if(!evidence?.mastery&&new Set(productive.map(l=>l.d)).size>=3&&new Set(productive.map(l=>l.exerciseId)).size>=3&&h.slice(-3).every(l=>l.ok))return 2
  return 1
 }
 if(!h.length)return 0
 return h.length>=3&&x.n>=2&&h.slice(-3).every(l=>l.ok)&&h.some(l=>l.mode==='造句')&&new Set(h.map(l=>l.d)).size>=2?2:1
}
function size(h){
 let score=h.reduce((n,l)=>n+(l.ok?l.w:0),0)/h.reduce((n,l)=>n+l.w,0)
 return h.length<3?3:score>=.9?3:score>=.8?5:score>=.6?7:10
}
const oldErrors=[['雨を降','雨が降','ga','自动词「降る」的主体用が'],['寒なかった','寒くなかった','ix','寒い去い，接くなかった'],['仕事を働','働','auto','働く不把仕事当宾语。也可说仕事をする'],['もらわなった','もらわなかった','vx','もらう先变もらわない，再换なかった'],['忘れなった','忘れなかった','vx','忘れない的い换成かった'],['誕生日からので','誕生日なので','node','名词直接加なので'],['洗ってをあげ','洗ってあげ','u4664','て形直接接あげる']]
// Other registers are valid only for these sentence-final predicates.
function politeVariants(e,t){
 if(t!==e.ts.at(-1))return []
 if(['ipast','ineg'].includes(e.id)&&t.c===4)return [t.x+'です',t.y+'です']
 if(e.id==='need'&&t.x.endsWith('必要がある'))return [t.x,t.y].map(v=>v.slice(0,-2)+'あります')
 return []
}
function matches(e,s){
 const check=(ts,s)=>{
 let rest=new Set([s])
 for(let t of ts){
 let parts=[t.p]
 if(['に','へ'].includes(t.p)&&['行く','来る','帰る','向かう'].includes(ts.at(-1).w)&&['dest','dir'].includes(e.id))parts=['に','へ']
 if(e.id==='toward'&&t.p==='に対して')parts.push('にたいして')
 // These elisions belong only to these reviewed negative-verb prompts,
 // not to every occurrence of を or で in a learner's sentence.
 if(e.id==='vx'&&e.ja==='先生に質問をしなかった。'&&t.w==='質問'&&t.p==='を')parts=['を','']
 if(e.id==='vx'&&e.ja==='実習の後で会社に戻らなかった。'&&t.w==='後'&&t.p==='で')parts=['で','']
 let v=[t.x,t.y,...politeVariants(e,t)]
 if(e.id==='ix'&&t===e.ts.at(-1)&&t.c===4&&t.f==='x'&&!t.p&&!t.s){
  for(const plain of [t.x,t.y])if(plain.endsWith('くなかった'))v.push(plain+'です',plain.slice(0,-4)+'ありませんでした')
 }
 if(numericCounter(t.x)!==t.x)v.push(numericCounter(t.x))
 if(t===ts.at(-1)&&!t.s&&[1,2,3].includes(t.c)){
 const alt={'':'m',t:'mt',x:'mx',n:'mn',m:'',mt:'t',mn:'n',mx:'x'}[t.f]
 if(alt!==undefined)v.push(inf(t.w,alt),inf(t.w,alt,true))
 }
 if(t===ts.at(-1)&&t.c===4&&!t.s&&!t.f)v.push(t.x+'です',t.y+'です')
 if(t===ts.at(-1)&&t.x.endsWith('だ'))v.push(t.x.slice(0,-1)+'です',t.y.slice(0,-1)+'です')
 let opts=v.flatMap(x=>parts.map(p=>kana(x+p)))
 rest=new Set([...rest].flatMap(r=>opts.filter(o=>r.startsWith(o)).map(o=>r.slice(o.length))))
 }
 return rest.has('')
 }
 let ts=e.ts,variants=[ts]
 if(ts.length>2&&['は','が','で','を',''].includes(ts[0].p)&&['で','に','を',''].includes(ts[1].p)&&!ts[0].s&&!ts[1].s&&(ts[0].p==='で'||ts[1].p==='で'||/^(昨日|今日|明日|先週|来週|毎日|今朝)$/.test(ts[0].w)))variants.push([ts[1],ts[0],...ts.slice(2)])
 return variants.some(v=>check(v,s)||(!ts.some(t=>['は','が'].includes(t.p)&&/兄|父|母|姉|妹|弟|友達|先生/.test(t.w))&&/^(私|わたし)は/.test(s)&&check(v,s.replace(/^(私|わたし)は/,''))))
}
function assess(e,input){
 const s=norm(input)
 if(matches(e,s))return {ok:true}
 for(let [bad,good,err,why] of oldErrors)if(s.includes(bad)&&matches(e,s.replace(bad,good)))return {ok:false,err,why,type:err==='ga'?'助词':'变形'}
 // Distinguish polarity from register for an explicit final past verb.
 // Match the entire sentence after replacing only its confirmed predicate.
 const last=e.ts.at(-1);
 if(last&&!last.s&&!last.p&&[1,2,3].includes(last.c)&&!/[？?「『]/.test(e.ja)){
  const negative=['x','mx'].includes(last.f),positive=['t','mt'].includes(last.f);
  if(negative||positive)for(const form of negative?['t','mt']:['x','mx'])for(const hiragana of [false,true]){
   const suffix=kana(inf(last.w,form,hiragana));
   if(suffix&&s.endsWith(suffix)&&matches(e,s.slice(0,-suffix.length)+kana(hiragana?last.y:last.x))){
    return {ok:false,err:'vx',type:'语义',why:'肯否答反了。题目要求过去'+(negative?'否定':'肯定')+'，参考「'+last.x+'」；「'+suffix+'」是过去'+(negative?'肯定':'否定')+'。'};
   }
  }
 }
 for(let t of e.ts){
 if(['x','t','mn','mx','n','mt'].includes(t.f)&&[1,2,3,4].includes(t.c)){
 const f={x:'t',t:'x',mn:'m',mx:'mt',n:'',mt:'mx'}[t.f]
 for(let h of [true,false]){
 let a=inf(t.w,f,h)
 if(a&&s.includes(kana(a))&&matches(e,s.replace(kana(a),kana(t.x))))return {ok:false,err:t.c===4?'ix':['x','mx'].includes(t.f)?'vx':t.f==='n'?'neg':'past',type:'语义',why:'核对肯否信息，应写「'+t.x+'」。'}
 }
 }
 for(let group of [sets.A,sets.D,sets.IT,sets.P,sets.F,sets.S,['先週','来週','今週','今日','昨日','明日']])if(group.includes(t.w))for(let v of group)if(v!==t.w&&s.includes(kana(v))&&matches(e,s.replace(kana(v),kana(t.w))))return {ok:false,err:t.id,type:'词汇',why:v+' 应换成 '+t.w}
 }
 return {ok:null,why:'这个表达超出了本地可核对的范围，已保留待批改，不计错。'}
}
