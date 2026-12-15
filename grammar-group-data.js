/* Grammar group adapter. Source catalogues are fetched as static text and decoded as JSON; never eval. */
window.GroupData=(()=>{
'use strict';
const levels=['N5','N4','N3','N2'];
function readObject(source,name){
 const at=new RegExp('(?:^|[\\r\\n])const\\s+'+name+'\\s*=\\s*(?=\\{)').exec(source);
 if(!at) throw Error('未找到语法数据：'+name);
 let start=at.index+at[0].length,depth=0,quoted=false,escape=false;
 for(let i=start;i<source.length;i++){
  const k=source[i];
  if(quoted){if(escape)escape=false;else if(k==='\\')escape=true;else if(k==='"')quoted=false;continue}
  if(k==='"'){quoted=true;continue}
  if(k==='{')depth++;
  else if(k==='}'&&--depth===0) return JSON.parse(source.slice(start,i+1));
 }
 throw Error('语法数据不完整：'+name);
}
let legacy,advanced;
async function loadCatalog(level){
 const base=['N5','N4'].includes(level);
 if(!levels.includes(level))throw Error('未识别语法等级');
 if(base){
  legacy??=fetchObject('./lessons.js','lessons').catch(e=>{legacy=null;throw e});
  const original=await legacy;
  if(!Array.isArray(original.list)||!original.lex||!original.sets)throw Error('基础语法数据格式不正确');
  const data=adaptLegacy(original,level);
  if(!data.length)throw Error('基础语法资料为空');
  return {rows:data,mix:[]};
 }
 advanced??=fetchObject('./grammar-n32.html','DATA').catch(e=>{advanced=null;throw e});
 const original=await advanced;
 if(!Array.isArray(original.rows))throw Error('进阶语法数据格式不正确');
 const data=original.rows.filter(x=>x.level===level);
 if(!data.length)throw Error('进阶语法资料为空');
 return {rows:data,mix:Array.isArray(original.mix)?original.mix:[]};
}
async function fetchObject(url,name){
 const response=await fetch(url,{credentials:'same-origin'});
 if(!response.ok)throw Error('加载语法资料失败');
 return readObject(await response.text(),name);
}
const tails={'前':'まえ','後':'あと','場合':'ばあい','思':'おも','聞':'き','言':'い','始':'はじ','続':'つづ','出':'だ','終':'お','方':'かた','間':'あいだ','中':'ちゅう','必要':'ひつよう','以上':'いじょう','以下':'いか','以外':'いがい','未満':'みまん','次':'つぎ'}
function adaptLegacy(original,level){
 const {list,sets,lex}=original,split=s=>s.split(' '),ref=w=>w;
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

 return list.filter(o=>'N'+o.ch[0]===level).map(o=>{
  const first=expand(o,o.ex[0],0);first.i=0;
  const other=(o.ex[1]?expand(o,o.ex[1],2):expand(o,o.ex[0],2));other.i=o.ex[1]?8:2;
  return {id:o.id,level,pattern:o.name,meaning:o.mean,connection:o.rule,note:o.note,chapterTitle:o.ch.slice(o.ch.indexOf(' ')+1),ja:first.ja,zh:tidy(first.zh),first,other};
 });
}
const tidy=s=>s.replace(/\[([^\]]+)\]/g,'$1');
const hash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.codePointAt(0),16777619);return h>>>0};
function shuffle(items,key){
 const a=items.slice(),seed=hash(key);
 let t=seed;
 for(let i=a.length-1;i>0;i--){t=(Math.imul(t,1664525)+1013904223)>>>0;const j=t%(i+1);[a[i],a[j]]=[a[j],a[i]]}
 return a;
}
function normal(s){
 return s.normalize('NFKC').trim().replace(/[ァ-ヶ]/g,x=>String.fromCharCode(x.charCodeAt(0)-96)).replace(/[\s、。！？!?，,.・]/g,'')
}
const isWord=new Set(['which','this','here','way','question']),legacyVariants={dest:['へ'],dir:['に'],leave:['から'],receive:['へ'],about:['ぐらい','ほど'],rough:['くらい','ぐらい'],why:['どうして','何故'],only:['だけ'],etc:['など'],nado:['など'],around:['頃','ごろに','頃に'],finally:['ようやく'],atlast:['やっと'],which:['どっち'],zen:['ぜんぜん'],almost:['殆ど'],u3096:['の予定です','のよていです'],there:['あります']};
// Match the same fully inflected stem + suffix in kana, kanji, or a mixture.
// Never strip arbitrary kanji, ignore a missing particle, or use prefix matching.
function basicVariants(example,forms){
 const t=example.focus,id=example.id,accepted=new Set(forms);
 if(t.s){
  const stem=t.x.slice(0,-t.s.length),kanaTail=t.s.replace(/必要|場合|以上|以下|以外|未満|[一-龥]/g,k=>tails[k]||k);
  if(t.y.endsWith(kanaTail)){
   accepted.add(stem+kanaTail);
   accepted.add(t.y.slice(0,-kanaTail.length)+t.s);
  }
 }
 if(id==='person'&&example.ts.at(-1).w==='書く')accepted.add('へ');
 const polite={compare:['遠いです','とおいです'],give:['あげました'],get:['もらいました'],provide:['くれました'],see:['見えます','みえます'],sound:['聞こえます','きこえます'],needs:['必要です','ひつようです']};
 for(const v of polite[id]||[])accepted.add(v);
 if(id==='toward')accepted.add('にたいして');
 if(t===example.ts.at(-1)){
  for(const word of [...accepted]){
   if(['ipast','ineg','ipos'].includes(id))accepted.add(word+'です');
   if(id==='need'&&word.endsWith('がある'))accepted.add(word.slice(0,-2)+'あります');
   if(['aru','iru','live'].includes(id))accepted.add(word==='ある'?'あります':'います');
  }
 }
 const swaps={janai:['じゃない','ではない'],janakatta:['じゃなかった','ではなかった'],
  dewaarimasen:['ではありません','じゃありません'],dewaPast:['ではありませんでした','じゃありませんでした'],
  advice:['ほう','方'],avoid:['ほう','方'],prefer:['ほう','方'],when:['とき','時'],must4:['なきゃ','なくちゃ'],
  please:['ください','下さい'],dont:['ください','下さい'],permit:['いい','良い'],u2642:['らせられた','らされた'],forced:['ませられた','まされた']};
 if(swaps[id])for(const word of [...accepted])accepted.add(word.replace(...swaps[id]));
 for(const word of [...accepted])accepted.add(numericCounter(word));
 return [...accepted];
}
// Readings belong to these exact cloze spans. In particular 法律上 is じょう,
// but 上で in 契約書の内容をよく確認した上で is うえで.
const writtenReadings={
 間:'あいだ',間に:'あいだに',最中に:'さいちゅうに',途中で:'とちゅうで',て以来:'ていらい',一方だ:'いっぽうだ',
 結果:'けっか',場合は:'ばあいは',ない限り:'ないかぎり',限り:'かぎり',反面:'はんめん',一方で:'いっぽうで',
 代わりに:'かわりに',に対して:'にたいして',に違いない:'にちがいない',に決まっている:'にきまっている',
 とは限らない:'とはかぎらない',ような気がする:'ようなきがする',気がする:'きがする',恐れがある:'おそれがある',
 に関して:'にかんして',に関する:'にかんする',に対する:'にたいする',に応じて:'におうじて',に合わせて:'にあわせて',
 に比べて:'にくらべて',を通して:'をとおして',を中心に:'をちゅうしんに',に沿って:'にそって',に基づいて:'にもとづいて',
 向け:'むけ',向き:'むき',始めた:'はじめた',終わった:'おわった',続けている:'つづけている',出した:'だした',
 上げた:'あげた',切った:'きった',切れない:'きれない',直した:'なおした',合っている:'あっている',込んでいた:'こんでいた',
 気味:'ぎみ',て仕方がない:'てしかたがない',
 に先立って:'にさきだって',際に:'さいに',に際して:'にさいして',に伴って:'にともなって',に従って:'にしたがって',
 次第:'しだい',次第で:'しだいで',次第だ:'しだいだ',や否や:'やいなや',かと思うと:'かとおもうと',末に:'すえに',
 以上は:'いじょうは',上は:'うえは',を契機に:'をけいきに',に限り:'にかぎり',に限って:'にかぎって',に限らず:'にかぎらず',
 を問わず:'をとわず',抜きでは:'ぬきでは',ても始まらない:'てもはじまらない',に反して:'にはんして',得る:'うる',得ない:'えない',
 ないとも限らない:'ないともかぎらない',と考えられる:'とかんがえられる',と思われる:'とおもわれる',に相違ない:'にそういない',
 としか思えない:'としかおもえない',と見られる:'とみられる',ざるを得なかった:'ざるをえなかった',ずには済まない:'ずにはすまない',
 ないでは済まない:'ないではすまない',ずに済んだ:'ずにすんだ',ないで済んだ:'ないですんだ',どころの話ではない:'どころのはなしではない',
 に越したことはない:'にこしたことはない',に限る:'にかぎる',に値する:'にあたいする',に足る:'にたる',極まりない:'きわまりない',
 この上ない:'このうえない',を踏まえて:'をふまえて',に基づく:'にもとづく',に沿った:'にそった',を通じて:'をつうじて',
 に加えて:'にくわえて',に代わって:'にかわって',に応えて:'にこたえて',に即して:'にそくして',に照らして:'にてらして',
 上:'じょう',を境に:'をさかいに',を皮切りに:'をかわきりに',に至るまで:'にいたるまで',に至って:'にいたって',
 から見ると:'からみると',を除いて:'をのぞいて',抜いた:'ぬいた',通した:'とおした',損なった:'そこなった',
 上で:'うえで',上に:'うえに',て済む:'てすむ',抜きで:'ぬきで',抜きにして:'ぬきにして',
 気にはなれない:'きにはなれない',気が知れない:'きがしれない',逆に:'ぎゃくに',一方:'いっぽう',要するに:'ようするに'
};
const advancedAliases={
 'N3-07-13':['を通じて','をつうじて'],'N3-08-03':['ぐらい'],'N3-08-14':['ぐらいなら'],
 'N2-05-01':['える'],'N2-08-08':['を通して','をとおして'],'N2-10-12':['切れずに'],
 'N2-12-09':['気がしれない','きが知れない'],'N2-12-13':['といったらありゃしない']
};
function splitBlank(example){
 const {ts}=example,i=ts.findIndex(t=>t.star);
 if(i<0)return null;
 const {x,y,p,f,s,w}=ts[i],split=t=>t.map(t=>t.x+t.p).join(''),e=example.ja.slice(-1);
 const part=s||f||!p||isWord.has(example.id)?{head:'',tail:p,answers:[x,y],hint:x!==w?w:''}:{head:x,tail:'',answers:[p],hint:''};
 if(example.id==='u3096')return {head:split(ts.slice(0,i))+x,tail:e,answers:['の予定だ','のよていだ',...legacyVariants.u3096],hint:''};
 return {head:split(ts.slice(0,i))+part.head,tail:part.tail+split(ts.slice(i+1))+e,answers:basicVariants(example,[...part.answers,...(legacyVariants[example.id]||[])]),hint:part.hint}
}
const overrides={
 'から～にかけて':'にかけて','わけだ':'わけです','ものだから':'ものですから',
 'ば～ほど':'ほど','さえ～ば':'さえ','たとえ～ても':'たとえ','いくら～ても':'いくら',
 'てもかまわない':'てもかまいません','とのことだ':'とのことです','ようにする':'ようにします',
 'ようとする':'ようとした','ようとしない':'としない','ほど～ない':'ほど',
 '始める':'始めた','終わる':'終わった','続ける':'続けている','出す':'出した','上げる':'上げた',
 '切る':'切った','直す':'直した','合う':'合っている','込む':'込んでいた','っぽい':'っぽく',
 'がる':'がって','たがる':'たがっている','ふりをする':'ふりをした','てならない':'でならない',
 'させてもらう':'せてもらった','させていただく':'せていただきます',
 'か～ないかのうちに':'かのうちに','かねる':'かねます','ざるを得ない':'ざるを得なかった',
 'ずにはいられない':'ずにはいられなかった','ずに済む':'ずに済んだ','ないで済む':'ないで済んだ',
 'ほどのことではない':'ほどのことではありません','というほどではない':'というほどではありません',
 '抜く':'抜いた','通す':'通した','損なう':'損なった','そびれる':'そびれた','がちになる':'がちになった',
 'っぱなしにする':'っぱなしにしない','ていては':'でいては'
};
function advancedBlank(row){
 const target=row.pattern.replace(/^～/,'');
 // Prefer the complete expression as it appears in the example. If short or repeated,
 // use the last matching clause on these explicitly verified cards.
 const opts=[overrides[target],...target.split(/[／/]/).map(s=>s.replace(/^～/,''))].filter(Boolean);
 for(const found of opts){
  const i=row.ja.lastIndexOf(found);
  if(i<0)continue;
  return {head:row.ja.slice(0,i),tail:row.ja.slice(i+found.length),answers:[found,writtenReadings[found],...(advancedAliases[row.id]||[])].filter(Boolean),hint:''};
 }
 return null;
}
function choicesFrom(rows,row,key){
 const useful=(r)=>r.id!==row.id&&r.concept!==row.id&&r.meaning!==row.meaning
   &&r.chapterTitle!==row.chapterTitle&&!r.meaning.includes(row.meaning)&&!row.meaning.includes(r.meaning);
 const options=[row.meaning,...new Set(shuffle(rows.filter(useful).map(r=>r.meaning),key)).values()].slice(0,4);
 return shuffle(options,key+'/options');
}
function objective(row,all){
 const blank=row.first?splitBlank(row.first):advancedBlank(row);
 if(blank)return {kind:'blank',...blank,prompt:row.zh,ref:row.ja,note:row.note};
 const options=choicesFrom(all,row,row.id+'/fill');
 return {kind:'choice',prompt:'下面这句话中，所学语法主要表达什么？',text:row.ja,choices:options,
  answer:options.indexOf(row.meaning),explain:row.note,ref:row.zh};
}
const scenarios={
 '时间与动作阶段':['讲说某件事发生或持续的时间。',['電車','街','待つ','終わる','会う','最近']],
 '原因、理由与结果':['说清一件事为什么发生。',['雨','電車','予定','遅れる','連絡する','決める']],
 '条件与假设':['设想一个条件，并说明条件成立或不成立会怎样。',['試験','勉強する','雨','続ける','出かける','時間']],
 '转折、对比与让步':['对比两件事，或说为什么结果出乎预期。',['店','値段','安い','便利','混む','借りる']],
 '推测、判断与说话者态度':['说说你看到了什么，又做出了怎样的判断。',['学校','電気','消える','窓','連絡する','見える']],
 '义务、建议、意志与决定':['谈谈自己或同伴要遵守的约定，或给一个建议。',['約束','間に合う','守る','連絡する','時間','遅れる']],
 '目的、对象、范围与关系':['从学习或生活中找一个场景，说清对象、目的或范围。',['留学','学校','先生','教材','準備する','相談する']],
 '程度、限定与强调':['描述一件事到了什么程度，或强调某个特别的方面。',['宿題','少し','多い','疲れる','終わる','忙しい']],
 '复合动词与状态表达':['用这个词尾描述一件正在做、已经做完、或经常做的事。',['宿題','小説','読む','書く','食べる','練習する']],
 '感情、反问与口语进阶':['写一句对朋友说的话，表达感受、询问或请求。',['友達','心配','助ける','疲れる','手伝う','楽しみ']],
 '时间、顺序与变化':['描述活动的前后顺序，或者变化的过程。',['会議','到着','連絡する','増える','始まる','進む']],
 '原因、理由与最终结果':['写一句解释一个决定或结果是怎么来的。',['予定','相談する','迷う','変更する','事情','結果']],
 '条件、假设与适用限制':['写一句假设、规则或限制条件。',['参加する','条件','年齢','費用','期限','間に合う']],
 '转折、让步与意外结果':['说说本来期待什么，实际结果却如何。',['練習する','忙しい','参加する','予定','期待する','間に合う']],
 '判断、可能性与逻辑推论':['根据线索，写一句可能性判断或结论。',['故障','見つかる','原因','困る','判断する','可能性']],
 '义务、必要性与无法避免':['写一句非做不可、无需做或忍不住要做的事。',['予定','変更する','謝る','笑う','準備する','手続き']],
 '程度、极限与评价':['表达对一件事的评价，或强调它到了什么程度。',['便利','期待する','値段','得意','努力する','作品']],
 '对象、范围、依据与社会关系':['用学校、公司或社区做背景的正式句子。',['学校','連絡','要望','規則','新制度','参加する']],
 '起点、终点与范围限定':['说清楚某件事从什么时候开始、持续到哪里，或从谁的角度看。',['卒業','旅行','取材','授業','地域','考える']],
 '动作方式、状态与复合动词':['写一次行动的过程或结果，比如坚持做完、做了一半或错过。',['宿題','読む','走る','聞く','開ける','やる']],
 '行为选择、前提与递进':['给自己的做法补上前提，或说说还要做什么。',['準備する','確認する','連絡する','契約','参加する','説明する']],
 '情感、主观评价与感叹':['写一句话表达感受、评价或强烈的决心。',['練習する','絶対','残念','間に合う','頑張る','合格する']],
 '连接词与文章逻辑':['先写一句背景，再用这个连接词接下一句。',['雨','出かける','予定','変える','友達','連絡する']]
};
const tinyLex={
 '電車':['でんしゃ','电车'],'街':['まち','街区'],'待つ':['まつ','等'],'終わる':['おわる','结束'],'会う':['あう','见面'],'最近':['さいきん','最近'],'雨':['あめ','雨'],'予定':['よてい','安排'],'遅れる':['おくれる','迟到、延误'],'連絡する':['れんらくする','联系'],'決める':['きめる','决定'],'試験':['しけん','考试'],'勉強する':['べんきょうする','学习'],'続ける':['つづける','继续'],'出かける':['でかける','出门'],'時間':['じかん','时间'],'店':['みせ','店'],'値段':['ねだん','价格'],'安い':['やすい','便宜'],'便利':['べんり','便利'],'混む':['こむ','拥挤'],'借りる':['かりる','借用'],'学校':['がっこう','学校'],'電気':['でんき','灯、电'],'消える':['きえる','熄灭'],'窓':['まど','窗户'],'見える':['みえる','看得见'],'約束':['やくそく','约定'],'間に合う':['まにあう','赶得上'],'守る':['まもる','遵守'],'留学':['りゅうがく','留学'],'先生':['せんせい','老师'],'教材':['きょうざい','教材'],'準備する':['じゅんびする','准备'],'相談する':['そうだんする','商量'],'宿題':['しゅくだい','作业'],'少し':['すこし','一点'],'多い':['おおい','多'],'疲れる':['つかれる','疲劳'],'忙しい':['いそがしい','忙'],'小説':['しょうせつ','小说'],'読む':['よむ','读'],'書く':['かく','写'],'食べる':['たべる','吃'],'練習する':['れんしゅうする','练习'],'友達':['ともだち','朋友'],'心配':['しんぱい','担心'],'助ける':['たすける','帮助'],'手伝う':['てつだう','帮忙'],'楽しみ':['たのしみ','期待'],'会議':['かいぎ','会议'],'到着':['とうちゃく','到达'],'増える':['ふえる','增加'],'始まる':['はじまる','开始'],'進む':['すすむ','推进'],'迷う':['まよう','犹豫'],'変更する':['へんこうする','更改'],'事情':['じじょう','原因、情况'],'結果':['けっか','结果'],'参加する':['さんかする','参加'],'条件':['じょうけん','条件'],'年齢':['ねんれい','年龄'],'費用':['ひよう','费用'],'期限':['きげん','期限'],'期待する':['きたいする','期待'],'故障':['こしょう','故障'],'見つかる':['みつかる','找到'],'原因':['げんいん','原因'],'困る':['こまる','为难'],'判断する':['はんだんする','判断'],'可能性':['かのうせい','可能性'],'謝る':['あやまる','道歉'],'笑う':['わらう','笑'],'手続き':['てつづき','手续'],'得意':['とくい','擅长'],'努力する':['どりょくする','努力'],'作品':['さくひん','作品'],'連絡':['れんらく','通知'],'要望':['ようぼう','期望、需求'],'規則':['きそく','规则'],'新制度':['しんせいど','新制度'],'卒業':['そつぎょう','毕业'],'旅行':['りょこう','旅行'],'取材':['しゅざい','采访'],'授業':['じゅぎょう','上课'],'地域':['ちいき','区域'],'考える':['かんがえる','考虑'],'走る':['はしる','跑'],'聞く':['きく','听、问'],'開ける':['あける','打开'],'やる':['やる','做'],'確認する':['かくにんする','确认'],'契約':['けいやく','合同'],'説明する':['せつめいする','说明'],'絶対':['ぜったい','绝对'],'残念':['ざんねん','遗憾'],'頑張る':['がんばる','努力'],'合格する':['ごうかくする','通过考试'],'変える':['かえる','改变']
};
function composition(row){
 const extra=window.GrammarLegacyPrompts?.[row.id]||window.GrammarWordBank?.get?.(row.id);
 if(extra?.prompt&&Array.isArray(extra.words)&&extra.answers?.length)
  return {prompt:extra.prompt,words:shuffle(extra.words,row.id+'/authored'),refs:extra.answers,note:extra.note||row.note,kind:'guided'};
 if(row.other&&row.other.ja!==row.ja){
  const base=row.other;
  let words=window.GrammarWordBank?.forLegacy?.(base);
  if(words&&!Array.isArray(words))words=words.words;
  if(!words?.length)words=shuffle([...new Map(base.ts.filter(x=>/[ぁ-ヶ一-龥々]/.test(x.w)&&!['、','。'].includes(x.w)).map(x=>[x.w,{word:x.w,kana:x.k,zh:x.m}])).values()],row.id+'/bank');
  return {prompt:tidy(base.zh),words,refs:[base.ja],note:row.note,kind:'guided'};
 }
 const defaultBank=['生活中任选一个场景，用本条语法写一句自然的话。',['友達','学校','会う','勉強する','最近','予定']];
 const [prompt,bank]=scenarios[row.chapterTitle]||defaultBank;
 const words=shuffle(bank,row.id+'/scene').map(word=>{const [kana,zh]=tinyLex[word];return {word,kana,zh}});
 return {prompt,words,refs:[row.ja],note:row.note,kind:'open'};
}
function groupOf(rows){
 const out=[];
 for(let i=0;i<rows.length;i+=10)out.push({id:rows[i].id,number:out.length+1,start:i+1,rows:rows.slice(i,i+10)});
 return out;
}
return {levels,loadCatalog,groupOf,objective,composition,choicesFrom,readObject,normal,tidy,shuffle,hash}
})();
