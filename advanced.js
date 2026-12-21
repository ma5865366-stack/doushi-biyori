// Advanced deck: original file indices never change. Independent of N4 / N5.
(()=>{
'use strict';
const KEY='biyori.advanced.v1', STEPS=['study','meaning','reverse','spelling','recall','dictation','context'];
const int=(n,max)=>Number.isInteger(n)&&n>=1&&n<=max;
const text=s=>typeof s==='string'&&!!s.trim();
const norm=s=>String(s||'').normalize('NFKC').trim().replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));
// Spacing variation is allowed for a Japanese headword, not mixed numeric,
// Latin, punctuation, a way of spelling a long vowel, or sentence matching.
const wordNorm=s=>{
  const n=norm(s);
  return /^[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}々ー・\s]+$/u.test(n)?n.replace(/\s/g,''):n;
};
const ready=w=>!!w&&w.status==='ready'&&[w.w,w.k,w.z].every(text);
// These forms are already attested in the source deck. Apply them after
// validating its immutable level signature and joining the original examples.
// Keep the original word for media keys and old supplemental review rows.
const preferredForms=new Map([
  ['卒直','率直'],['田ぼ','田んぼ'],['レクリェーション','レクリエーション']
]);
// Same reading and dictionary sense in this deck, not simply a translation match.
// そっと / そうっと, for example, differ in emphasis and in the audio.
const alternateForms=new Map([
  ['堀',['濠']],['濠',['堀']],['斜',['斜め']],['斜め',['斜']],
  ['たまたま',['偶々','偶']],['偶',['偶々']],
  ['入れ物',['入物','入れもの','いれ物']],['皮膚',['皮ふ']],['日本',['にっぽん']],['白髪',['はくはつ']]
]);
// Reviewed same-word, same-reading forms, tied to immutable card identity.
const publishedOkurigana=new Map([
  [4,["当てはまる","あてはまる","当て嵌まる"]],
  [723,["締め切り","しめきり","締切り"]],
  [1432,["日当たり","ひあたり","日当り"]],
  [1612,["手続き","てつづき","手続"]],
  [1792,["虫歯","むしば","むし歯"]],
  [2200,["田植え","たうえ","田植"]],
  [2954,["売り上げ","うりあげ","売上げ"]],
  [3139,["申し込む","もうしこむ","申込む"]]
]);
function learningWord(w){
  const primary=preferredForms.get(w.w),attested=publishedOkurigana.get(w.id);
  const extra=attested?.[0]===w.w&&attested[1]===w.k?[attested[2]]:[];
  const forms=[...(alternateForms.get(w.w)||[]),...extra];
  if(!primary&&!forms.length)return w;
  const next={...w};
  if(primary&&w.alts?.includes(primary)){
    next.sourceForm=w.w;next.w=primary;
    if(w.k===w.w)next.k=primary;
  }
  next.alts=[...new Set([w.w,...(w.alts||[]),...(forms||[])])].filter(s=>s!==next.w&&s!==next.k);
  // Blank out the whole written form, not just the first character of 斜め or 偶々.
  const c=w.cloze;
  const complete=c&&forms?.find(s=>s.length>c.surface.length&&s.startsWith(c.surface)&&c.after.startsWith(s.slice(c.surface.length)));
  if(complete)next.cloze={...c,surface:complete,after:c.after.slice(complete.length-c.surface.length)};
  return next;
}
// Prompt first, followed (when needed) by related spellings from the lower
// levels or common alternatives. Extra entries trigger a retry, never credit.
// Prefer grammatical form, register, or the context of the approved example.
const writingHints=new Map([
  ['なぞなぞ',['谜语（猜谜游戏，叠词）']],['謎',['谜团（如故事结尾解开的谜）']],
  ['食料',['食品（如外出前采购、储备的吃食）','食糧','食品','しょくひん']],
  ['食物',['生物摄取营养时吃的东西（生物学用语）','食べ物','たべもの','食品','しょくひん']],
  ['ダイヤモンド',['钻石（外来语全称）']],['ダイヤ',['钻石（外来语简称）','ダイア']],
  ['追う',['追随、追赶（五段动词，如目光追随）']],['追い掛ける',['追赶（一段复合动词，如小狗追球）']],
  ['ともかく',['暂且不论（如价格先不说）']],['どうせ',['反正、横竖（如反正都要去）']],
  ['オーバーコート',['大衣（外来语全称）','コート']],['オーバー',['大衣（外来语简称，取前半段）','コート']],
  ['花嫁',['婚礼上的新娘（两个汉字）']],['嫁',['新娘（单字，也指儿媳）']],
  ['入れ物',['装东西的器皿（和语，如装纽扣的盒子）']],
  ['容器',['盛东西的器皿（汉语词，如带盖的盛器）']],
  ['そっと',['轻轻地、悄悄地（普通说法，三拍）']],['そうっと',['轻轻地、悄悄地（强调说法，四拍）']],
  ['ショップ',['店铺、商店（外来语）','店','みせ']],['店屋',['店铺、商店（和语，两个汉字）','店','みせ']],
  ['製造',['生产、制造（如工厂批量生产玩具）','生産','せいさん']],
  ['製作',['制作（如工坊按订单做家具）','制作']],['作製',['制作（如制作模型或试样）','作成']],
  ['肌',['皮肤（单字，如冬天皮肤干燥）']],['皮膚',['皮肤（医学用语，两个汉字）']],
  ['誤り',['错误、差错（和语，如文章中的错误）','間違い','まちがい']],['ミス',['失误、差错（外来语）','エラー']],
  ['お昼',['午饭（和语，也指中午）','昼ご飯','昼ごはん','ひるごはん','昼食','ちゅうしょく']],
  ['ランチ',['午餐（外来语）','昼食','ちゅうしょく']],
  ['改めて',['另找时间再做（如时间确定后再联系）','もう一度','もういちど']],
  ['再び',['又一次（如森林又恢复了宁静）','また','もう一度','もういちど']],
  ['堀',['护城河、壕沟','お堀','お濠','おほり','壕']],['濠',['护城河、壕沟','お堀','お濠','おほり','壕']],
  ['標準',['标准、规格（如枕头的常规尺寸）']],['基準',['标准、准则（如选择学校的判断依据）']],
  ['願う',['祝愿、祈愿（如愿家人幸福）','祈る','いのる']],['望む',['期望、盼望（这个词也有眺望之意）','希望する','きぼうする']],
  ['ごめんなさい',['对不起（完整说法，六拍）','すみません']],['ごめん',['对不起（熟人间的简短说法）','すみません']],
  ['斜め',['倾着的、对角线方向的']],['斜',['倾着的、对角线方向的']],
  ['支払う',['支付、付款（动词）','払う','はらう','支払いをする']],
  ['支払い',['支付、付款（名词）','払い','はらい','お支払い','おしはらい','支払']],
  ['ウール',['羊毛（外来语）']],['羊毛',['绵羊的毛（汉语词）']],
  ['たまたま',['碰巧、恰好（叠词）','偶然','ぐうぜん']],['偶',['碰巧、恰好（叠词）','偶然','ぐうぜん']],
  ['学習',['学习（偏书面，如制定学习计划）','勉強','べんきょう']],
  ['食う',['吃（较粗犷的口语，五段动词）','食べる','たべる']],
  ['何々',['某某（代指未具体说出的名称，叠词）','何','なに','なん']],
  ['者',['……的人（用于规章、通知等书面语）','人','ひと']],
  ['文芸',['文学艺术（如小说、诗歌等创作）','文学','ぶんがく']],
  ['泳ぎ',['游泳、泳技（由动词转成的名词）','泳ぐ','およぐ','水泳','すいえい']],
  ['組',['班级（接在班号后面的单字）','クラス']],
  ['グラス',['玻璃杯（如葡萄酒杯）','コップ']],
  ['茶',['龙井、铁观音这类饮品的统称（不带礼貌前缀）','お茶','おちゃ']],
  ['ミルク',['牛奶（外来语）','牛乳','ぎゅうにゅう']],
  ['独り',['单独一人（强调独处）','一人']]
]);
const writingClue=w=>writingHints.get(w.w)?.[0]||w.z;
const glossKey=z=>z.normalize('NFKC').trim().replace(/[\s、/;，,。；·・]+/gu,';').replace(/^;|;$/g,'');
function retryIndex(words){
  const groups=new Map(),byId=new Map();
  for(const w of words)if(ready(w)){
    const key=glossKey(w.z);
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(w);
  }
  for(const group of groups.values())for(const w of group){
    const alternatives=writingHints.get(w.w)?.slice(1)||[];
    for(const peer of group)if(peer.id!==w.id)alternatives.push(peer.w,peer.k,...(peer.alts||[]));
    if(alternatives.length)byId.set(w.id,new Set(alternatives.filter(text).map(wordNorm)));
  }
  return byId;
}
function accepts(w,value,phase){
  const a=wordNorm(value);
  if(!ready(w)||!a)return false;
  if(wordNorm(w.w)===a||wordNorm(w.k)===a)return true;
  // The curated Han-containing alternatives are same-reading orthographies.
  // Kana-only alternatives may use a different reading (明後日 → みょうごにち);
  // the audio prompt tests only the exact reading played for this card.
  return (phase!=='dictation'||/\p{Script=Han}/u.test(a))&&(w.alts||[]).some(v=>text(v)&&wordNorm(v)===a);
}
// Match the entire clue the learner can actually copy, using the same
// normalization and attested forms as the ordinary grader. A word embedded
// in a definition does not turn every exercise for that word into a kana test.
const hasHan=s=>/\p{Script=Han}/u.test(s);
const isReading=s=>/^[ぁ-ゖァ-ヶゝゞヽヾー・]+$/u.test(s);
const matchesWriting=(w,value,phase,surface)=>
  accepts(w,value,phase)||!!surface&&norm(value)===norm(surface);
const copyableClue=(w,clue=writingClue(w),surface)=>
  hasHan(wordNorm(clue))&&matchesWriting(w,clue,'recall',surface);
// A complete Chinese sense, not just a shared substring, may itself disclose
// an accepted Japanese spelling. Split only at top-level gloss separators;
// punctuation in quoted examples, brackets and explanatory parentheses does
// not create an independent sense.
function senseParts(clue){
  const brackets={'(':')','[':']','{':'}','「':'」','『':'』','《':'》','〈':'〉','【':'】','“':'”','‘':'’','"':'"'};
  const top=[],stack=[];
  let current='';
  for(const c of clue.normalize('NFKC')){
    if(stack.at(-1)===c) stack.pop();
    else if(Object.hasOwn(brackets,c)) stack.push(brackets[c]);
    if(!stack.length&&/[;,、/。]/u.test(c)){if(current.trim())top.push(current.trim());current='';}
    else current+=c;
  }
  if(current.trim())top.push(current.trim());
  return top;
}
// Boundary parentheses are grammatical/meaning annotations in the gloss.
 // Strip only complete balanced boundary notes; don't mine substrings, join
 // across an internal note, or use a hanzi appearing only inside the note.
function withoutBoundaryNotes(part){
  let s=part.trim();
  for(;;){
    let start=0,end=s.length;
    if(s[0]==='('){
      let depth=0;
      for(let i=0;i<s.length;i++){
        if(s[i]==='(')depth++;
        if(s[i]===')'&&--depth===0){start=i+1;break;}
      }
    }
    if(s.at(-1)===')'){
      let depth=0;
      for(let i=s.length-1;i>=start;i--){
        if(s[i]===')')depth++;
        if(s[i]==='('&&--depth===0){end=i;break;}
      }
    }
    if(start===0&&end===s.length)return s;
    s=s.slice(start,end).trim();
  }
}
function copyableCluePart(w,clue=writingClue(w),surface){
  if(!ready(w)||copyableClue(w,clue,surface))return '';
  for(const part of senseParts(clue)){
    const plain=withoutBoundaryNotes(part);
    for(const candidate of [part,plain]){
      if(copyableClue(w,candidate,surface))return candidate;
    }
  }
  return '';
}
const readingWord=w=>copyableClue(w)||!!copyableCluePart(w);
const readingPrompt=(w,phase)=>['spelling','recall'].includes(phase)&&readingWord(w);
function writingVerdict(w,value,phase,readingOnly,surface){
  if(!matchesWriting(w,value,phase,surface))return 'wrong';
  return readingOnly&&!isReading(wordNorm(value))?'kana-required':'correct';
}
const readingChoice=(w,phase)=>['meaning','reverse'].includes(phase)&&readingWord(w);
const practiceNames={meaning:'看汉字选读音',reverse:'看假名选汉字',spelling:'提示拼写读音',recall:'看中文默写读音'};
const practiceShort={meaning:'选读音',reverse:'选汉字',spelling:'提示读音',recall:'默写读音'};
const readingPresentations={meaning:'han-to-kana',reverse:'kana-to-han',spelling:'read-spelling',recall:'read-recall'};
const readingPresentation=(w,phase)=>readingPrompt(w,phase)||readingChoice(w,phase)?readingPresentations[phase]:undefined;
const pureHan=s=>/^[\p{Script=Han}々]+$/u.test(wordNorm(s));
// A kana-first card can still have a disclosed accepted kanji variant
// (e.g. ねずみ / 鼠). Use that orthography for BOTH recognition directions,
// not a kana prompt with the same kana among the answers.
const recognitionSpelling=w=>hasHan(w.w)?w.w:copyableCluePart(w)||w.w;
function choicePresentation(w,phase){
  if(!readingChoice(w,phase))return {label:phase==='meaning'?writingClue:peer=>peer.w};
  if(phase==='meaning')return {label:peer=>peer.k,eligible:peer=>isReading(wordNorm(peer.k))};
  const target=recognitionSpelling(w),label=peer=>peer.id===w.id?target:peer.w;
  return {label,eligible:peer=>pureHan(target)?pureHan(label(peer)):hasHan(label(peer))};
}
// Additional homophones in the N5/N4 banks + common IME conversions.
// They only prompt for kana in audio-only dictation; never award credit.
const extraSounds=new Map([
  'あう 会う 合う 逢う','あき 秋','あける 開ける','あと 後','いえ 家','いち 一',
  'いつか 五日','いま 今','いる 要る','おく 置く 億','かう 買う','かえす 返す',
  'かえる 帰る 変える','かく 書く','かた 方','かてい 家庭','かみ 紙 髪','かわ 川 河',
  'かんじ 漢字','きく 聞く 聴く','きのう 昨日','きゅう 九 急','きる 切る 着る','くもり 曇り',
  'くらい 暗い','ご 五','こうえん 公園','さく 咲く','さす 差す','した 下',
  'しめる 閉める 締める','じゅう 十','しる 知る','しろ 白','すむ 住む 済む','せん 千 線',
  'せんせい 先生','せんたく 洗濯','たつ 立つ','つく 着く 付く','つくる 作る','つとめる 勤める',
  'でんき 電気','とし 年','とぶ 飛ぶ','とる 取る 撮る','なか 中','ならう 習う',
  'のぼる 登る','のる 乗る','はく 履く','はし 橋 箸','はち 八','はなす 話す',
  'はる 春 貼る','ばん 晩','ひく 引く 弾く','ひとり 一人','ふく 吹く 服','ふる 降る',
  'ぼうし 帽子','まち 町','まつ 待つ','みる 見る 観る','め 目','もの 物',
  'ゆうべ 昨夜','よる 夜 寄る','れい 零','いがい 以外','いし 石','いじょう 以上',
  'うえる 植える','うつ 打つ','うつす 写す','うつる 移る','おくる 送る','おこる 怒る',
  'おや 親','おわり 終わり','かがく 科学','かじ 火事','かよう 通う','かわく 乾く',
  'かわる 変わる','きかい 機会','きしゃ 汽車','きみ 君','きゅうこう 急行','きょうかい 教会',
  'こうがい 郊外','こうこう 高校','こうどう 講堂','こしょう 故障','さがす 探す','し 市',
  'しかる 然る','じしん 地震','しま 島','しゅうかん 習慣','じんこう 人口','すみ 隅',
  'せき 席','ち 血','ちゅうしゃ 注射','つける 漬ける 付ける 附ける','つる 釣る','でんとう 電灯',
  'とめる 止める','なおす 直す','なる 鳴る','なれる 慣れる','にる 似る','ひ 日 火',
  'ふつう 普通','ほうそう 放送','まわり 周り','むし 虫','もっとも 最も','やく 焼く',
  'よう 用','ようい 用意','ようじ 用事','わかれる 別れる','わく 沸く'
].map(s=>{const [reading,...words]=s.split(' ');return [reading,words]}));
// Confirmed identical audio slices in the pinned voice manifest. Treat
// only these exact pairs as ambiguous; never equate ー and う globally.
const audioTwins=new Map([
  [351,['コーチ','コーチ',1019,'耕地','こうち','教练（外来语）']],
  [1019,['耕地','こうち',351,'コーチ','コーチ','农田（汉字词）']],
  [2880,['コード','コード',2138,'高度','こうど','程序里的代码（外来语）']],
  [2138,['高度','こうど',2880,'コード','コード','离地或高于海平面的距离（汉字词）']]
]);
function audioTwinClue(w,value,words){
  const row=audioTwins.get(w.id);
  if(!row||w.w!==row[0]||w.k!==row[1])return '';
  const other=words[row[2]];
  if(!ready(other)||other.id!==row[2]||other.w!==row[3]||other.k!==row[4])return '';
  const a=wordNorm(value);
  return a===wordNorm(other.w)||a===wordNorm(other.k)?row[5]:'';
}
function ambiguous(w,value,words){
  const input=wordNorm(value),reading=wordNorm(w.k);
  if(audioTwinClue(w,value,words)||extraSounds.get(reading)?.includes(input))return true;
  return !!input&&words.some(other=>other.id!==w.id&&ready(other)&&wordNorm(other.k)===reading&&
    [other.w,...(other.alts||[])].some(v=>wordNorm(v)===input));
}
function cloze(w){
  const c=w?.cloze;
  if(!ready(w)||!text(w.ex)||!text(w.exZh)||!c||typeof c.before!=='string'||typeof c.after!=='string'||!text(c.surface)
    ||c.before+c.surface+c.after!==w.ex||!(c.before+c.after).replace(/[\s。？！、.!?]/g,''))return null;
  return [w.w,w.k,c.surface,...(w.alts||[])].filter(text).some(s=>[c.before,c.after].some(side=>norm(side).includes(norm(s))))?null:c;
}
// Check a supplied surface against the original word or a plausible inflected
// stem. This is a structural guard, not a replacement for editorial review.
function matchesSurface(w,surface){
  if(!ready(w)||!text(surface)||surface!==surface.trim())return false;
  const form=norm(surface);
  return [w.w,w.k,...(w.alts||[])].filter(text).map(norm).some(base=>{
    if(base===form)return true;
    if(!/動詞|动词|五段|一段|形容詞|形容词|サ变|サ変/u.test(w.pos||''))return false;
    const stem=base.endsWith('する')?base.slice(0,-2):base.slice(0,-1);
    return !!stem&&form.startsWith(stem)&&/^[ぁ-ゖー]{0,15}$/u.test(form.slice(stem.length));
  });
}
function applyExamples(words,partition,n2,n3){
  if(!partition)return words;
  const n2Ids=new Set(partition.n2),n3Ids=new Set([...partition.n3,...partition.other]);
  const bounded=(v,max)=>text(v)&&v.length<=max&&!/[<>\u0000-\u001f]/.test(v);
  return words.map((w,id)=>{
    if(!ready(w)||id!==w.id||cloze(w))return w;
    const bank=n2Ids.has(id)?n2:n3Ids.has(id)?n3:null;
    if(!bank||!Object.hasOwn(bank,id))return w;
    const x=bank[id],c=x?.cloze;
    if(!x||x.w!==w.w||x.exSrc?.kind!=='original'||!bounded(x.ex,240)||!bounded(x.exZh,260)||
      !/[ぁ-ヿ]/u.test(x.ex)||!/[\p{Script=Han}]/u.test(x.exZh)||!matchesSurface(w,c?.surface))return w;
    // Copy an allowlist only: no replacement of original word/reading,
    // dictionary source, reviewed imagery, status, alternatives or stable ID.
    const next={...w,ex:x.ex,exZh:x.exZh,exSrc:{kind:'original'},
      cloze:{before:c.before,surface:c.surface,after:c.after},
      collocation:(!text(w.collocation)||x.replacesCollocation===w.collocation)&&bounded(x.collocation,120)?x.collocation:w.collocation};
    if(!cloze(next))return w;
    // 大辞泉「幼稚」 (https://kotobank.jp/word/%E5%B9%BC%E7%A8%9A-653216):
    // the approved example uses the adjectival sense, not a period of infancy.
    if(id===2708&&w.w==='幼稚'&&w.k==='ようち'&&w.z==='幼儿期；婴幼儿期'&&w.pos==='名词'&&
      c.surface==='幼稚'&&(/考えが$/.test(c.before)&&c.after.startsWith('で')||c.after.startsWith('な'))){
      next.z='幼稚；（想法、做法）不成熟；年幼（另义）';next.pos='名词・な形容词';
    }
    const plain=v=>norm(v).replace(/[\p{P}\p{Z}\s〜~]/gu,'');
    if(bounded(x.collocation,36)&&plain(x.collocation)&&plain(x.collocation)!==plain(next.collocation))
      next.additionalCollocation=x.collocation;
    return next;
  });
}
// A review uses an attested phrase, a separately written sentence or the
// original sentence. A changed question format alone is never "unseen".
function exerciseKey(w,text){
  let hash=2166136261;
  for(const c of text.normalize('NFKC').replace(/[\s。、！？,.!?]/g,''))hash=Math.imul(hash^c.codePointAt(0),16777619);
  return w.id+'.'+(hash>>>0).toString(36);
}
function reviewOptions(w,supplements){
  const rows=[],used=new Set();
  if(!ready(w))return rows;
  const add=(ex,exZh,c,mode,original=false)=>{
    if(!text(ex)||!text(exZh)||!matchesSurface(w,c?.surface)||!cloze({...w,ex,exZh,cloze:c}))return;
    const key=exerciseKey(w,ex);
    if(used.has(key)||(!original&&w.ex&&exerciseKey(w,w.ex)===key))return;
    used.add(key);rows.push({key,ex,exZh,c,mode,original});
  };
  const extra=supplements?.[w.id];
  if(Array.isArray(extra)&&extra[0]===(w.sourceForm||w.w))for(const row of extra.slice(1)){
    if(!Array.isArray(row)||!text(row[0])||!text(row[1]))continue;
    const parts=/^([^【】]*)【([^【】]+)】([^【】]*)$/.exec(row[0]);
    if(!parts)continue;
    const [,before,surface,after]=parts;
    add(before+surface+after,row[1],{before,surface,after},'应用');
  }
  for(const phrase of [w.collocation,w.additionalCollocation])if(text(phrase)&&!/[()（）→…，,；;、〜～/／«»「」<>]/.test(phrase)&&!w.ex?.includes(phrase)){
    const [before,after,...rest]=phrase.split(w.w);
    if(after!==undefined&&!rest.length&&(before+after).length>=2&&!['する','です','した','して','だろう'].includes(before+after))
      add(phrase,writingClue(w),{before,surface:w.w,after},'搭配');
  }
  if(cloze(w)){
    const key=exerciseKey(w,w.ex);
    if(!used.has(key))rows.push({key,ex:w.ex,exZh:w.exZh,c:w.cloze,mode:'应用',original:true});
  }
  return rows;
}
function reviewChoice(w,evidence,supplements,observed=evidence?.recentIds||[]){
  const rows=reviewOptions(w,supplements),seen=evidence?.recentIds||[],known=new Set(observed);
  if(evidence?.needsCorrection){
    const original=rows.find(x=>x.key===evidence.lastExerciseId);
    if(original)return {...original,fresh:false,correction:true};
  }
  const fresh=rows.find(x=>!x.original&&!known.has(x.key));
  if(fresh)return {...fresh,fresh:true};
  const alt=rows.find(x=>!known.has(x.key))||
    rows.slice().sort((a,b)=>seen.indexOf(a.key)-seen.indexOf(b.key))[0];
  return alt?{...alt,fresh:false}:null;
}
function hiddenTarget(zh,w,c){
  // Chinese cognates can disclose the actual Japanese spelling.
  const mask=[w.w,w.k,c?.surface,...(w.alts||[])].filter(text).sort((a,b)=>b.length-a.length);
  return mask.reduce((s,a)=>s.replaceAll(a,'（　）'),zh);
}
// In a transfer question (free input), an intentionally displayed kanji
// cognate can distinguish the sense without exposing the required kana.
// Ordinary fill-ins keep the stricter word masking. Never decide this after
// masking a genuine meaning down to an empty placeholder.
const reviewCognateReasons=new Map([
  ['温度','物体或环境的冷热程度'],['体温','身体的冷热程度'],['角度','两条线形成的夹角'],
  ['握手','双方伸手相握'],['加速度','速度随时间的变化率']
]);
function reviewPrompt(w,row){
  const readingOnly=copyableClue(w,row.exZh,row.c.surface)||!!copyableCluePart(w,row.exZh,row.c.surface);
  if(!readingOnly)return {clue:hiddenTarget(row.exZh,w,row.c),readingOnly:false};
  const reason=reviewCognateReasons.get(row.exZh);
  const clue=row.exZh+(reason?'（'+reason+'）':'');
  return {clue,readingOnly:true};
}
function date(d=new Date()){
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
}
const intervals=[1,3,7,14,30,60], slots=['active','drill','review'];
const fresh=()=>({ver:1,size:10,goal:29,seen:{},notes:{},cards:{},active:null,drill:null,review:null,last:0,scope:null,auto:true,trans:false,chain:true,speed:0.9});
const readingSteps=['meaning','reverse','spelling','recall'];
const roundProof=()=>({pending:{},step:null});
function primeReadingRound(r,words){
  const proof=roundProof(),at=STEPS.indexOf(r.phase),remaining=new Set(r.queue);
  for(const phase of readingSteps){
    const index=STEPS.indexOf(phase);
    if(index>at)break;
    const ids=r.ids.filter(i=>readingWord(words[i])&&(index<at||!remaining.has(i)));
    if(ids.length)proof.pending[phase]=ids;
  }
  // Keep the exact in-flight queue (and the typed draft bound to it).
  // Only the already passed, now-obsolete tasks get a later targeted retry.
  r.readingProof=proof;
}
function createRound(ids,kind,words,audible){
  const valid=[...new Set(ids.filter(i=>ready(words[i])))];
  if(!valid.length)return null;
  const audio=valid.filter(i=>audible(words[i])),examples=valid.filter(i=>cloze(words[i]));
  const phase=kind==='errors'?'meaning':'study';
  return {kind,ids:valid,phase,queue:valid.slice(),missed:[],audio,examples,readingProof:roundProof()};
}
function stageIDs(r,phase=r.phase){
  if(r.readingProof?.step===phase)return r.readingProof.pending[phase];
  return phase==='dictation'?r.audio:phase==='context'?r.examples:r.ids;
}
function nextStage(r,last,shuffle){
  const proof=r.readingProof;
  if(!proof?.step){
    for(let i=STEPS.indexOf(r.phase)+1;i<STEPS.length;i++){
      if(r.focus&&STEPS[i]!=='recall')continue;
      const p=STEPS[i],ids=stageIDs(r,p);
      if(ids.length){
        r.phase=p;r.queue=shuffle(ids,last);
        if(r.focus&&r.held?.length){const held=new Set(r.held);r.queue.sort((a,b)=>Number(held.has(b))-Number(held.has(a)))}
        return true;
      }
    }
  }
  if(proof&&!r.focus){
    if(proof.step)delete proof.pending[proof.step];
    const step=readingSteps.find(phase=>proof.pending[phase]?.length);
    if(step){
      r.phase=proof.step=step;r.queue=shuffle(proof.pending[step],last);
      return true;
    }
  }
  return false;
}
function schedule(p,r,now){
  const today=date(now);
  for(const id of r.ids){
    const old=p.cards[id];
    const reset=r.missed.includes(id);
    if(old&&!reset&&old.due>today)continue; // replay does not push a future deadline back
    const streak=reset||!old?0:Math.min(old.streak+1,intervals.length-1);
    const target=new Date(now);target.setDate(target.getDate()+intervals[streak]);
    p.cards[id]={streak,last:today,due:date(target)};
  }
}
function record(p,id,phase,ok,input,now){
  if(ok){
    if(p.notes[id]?.[phase])p.notes[id][phase].corrected=true;
    return;
  }
  const notes=p.notes[id]||(p.notes[id]={});
  notes[phase]={count:(notes[phase]?.count||0)+1,last:String(input||'').slice(0,180),date:date(now),corrected:false};
}
function grade(p,slot,ok,input,shuffle,now=new Date()){
  const r=p[slot],id=r.queue.shift(),phase=r.phase;
  if(phase!=='study')record(p,id,phase,ok,input,now);
  if(!ok){
    r.queue.push(id);
    if(!r.missed.includes(id))r.missed.push(id);
  }else if(phase==='study'&&!p.seen[id])p.seen[id]=date(now);
  if(r.queue.length)return false;
  if(nextStage(r,id,shuffle))return false;
  if(slot!=='drill')schedule(p,r,now);
  p[slot]=null;
  return true;
}
// Keep the original N4/N5 helper untouched. Avoid homophones, same-dictionary
// variants, common synonyms and identical sense fragments as distractors.
function options(id,ids,pool,words,shuffle,presentation){
  const out=[],used=new Set(),labels=new Set();
  const add=i=>{
    const w=words[i];
    if(!ready(w)||presentation?.eligible&&!presentation.eligible(w))return;
    const label=presentation&&wordNorm(presentation.label(w));
    if(presentation&&(!label||labels.has(label)))return;
    const keys=[w.w,w.k,...(w.alts||[]),...w.z.split(/[、，,；;／/。]/).map(s=>s.replace(/[（(].*?[）)]/g,''))].filter(text).map(norm).filter(Boolean);
    if(keys.some(k=>used.has(k)))return;
    if(label)labels.add(label);
    keys.forEach(k=>used.add(k));out.push(i);
  };
  add(id);
  for(const i of shuffle(ids)){if(out.length===4)break;add(i)}
  if(out.length<4){
    const start=Math.floor(Math.random()*pool.length);
    for(let j=0;j<pool.length&&out.length<4;j++)add(pool[(j+start)%pool.length]);
  }
  return shuffle(out);
}
function valid(p,words){
  const obj=o=>o&&typeof o==='object'&&!Array.isArray(o);
  const isID=i=>Number.isInteger(i)&&i>=0&&i<words.length;
  const idMap=(o,fn)=>obj(o)&&Object.keys(o).every(k=>String(+k)===k&&isID(+k)&&ready(words[+k])&&fn(o[k]));
  const day=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
  if(!obj(p)||p.ver!==1||!int(p.size,100)||!int(p.goal,words.length)||!isID(p.last)
    ||(p.scope!=null&&p.scope!==Math.floor(p.last/p.size))
    ||![.7,.8,.9,1,1.1].includes(p.speed)||!['auto','trans','chain'].every(k=>typeof p[k]==='boolean')
    ||!idMap(p.seen,day)||!idMap(p.cards,x=>obj(x)&&day(x.due)&&day(x.last)&&Number.isInteger(x.streak)&&int(x.streak+1,intervals.length))
    ||!idMap(p.notes,n=>obj(n)&&Object.keys(n).every(k=>STEPS.includes(k)&&obj(n[k])&&int(n[k].count,Number.MAX_SAFE_INTEGER)&&
       typeof n[k].last==='string'&&n[k].last.length<=180&&typeof n[k].corrected==='boolean'&&day(n[k].date))))return false;
  return slots.every(slot=>{
    const r=p[slot];
    if(r===null)return true;
    const kinds={active:['group','daily'],drill:['single','errors'],review:['review']};
    if(!obj(r)||!kinds[slot].includes(r.kind)||!STEPS.includes(r.phase)||!['ids','queue','audio','examples','missed'].every(k=>
      Array.isArray(r[k])&&r[k].length<=words.length&&new Set(r[k]).size===r[k].length&&r[k].every(isID)))return false;
    if(r.focus===true&&(slot!=='active'||r.kind!=='group'||r.ids.length>20||!['study','recall'].includes(r.phase)))return false;
    const all=new Set(r.ids),proof=r.readingProof;
    if(r.focus===true&&r.held!==undefined&&(!Array.isArray(r.held)||new Set(r.held).size!==r.held.length||r.held.some(i=>!all.has(i))))return false;
    if(proof!==undefined&&(!obj(proof)||!obj(proof.pending)||
      !(proof.step===null||readingSteps.includes(proof.step)&&proof.step===r.phase&&Object.hasOwn(proof.pending,proof.step))||
      !Object.entries(proof.pending).every(([phase,ids])=>readingSteps.includes(phase)&&Array.isArray(ids)&&
        ids.length>0&&ids.length<=r.ids.length&&new Set(ids).size===ids.length&&ids.every(i=>all.has(i)))))return false;
    const targets=new Set(stageIDs(r));
    return r.queue.length>0&&r.ids.every(i=>ready(words[i]))&&r.queue.every(i=>targets.has(i))&&
      r.examples.every(i=>all.has(i)&&cloze(words[i]))&&r.audio.every(i=>all.has(i))&&r.missed.every(i=>all.has(i));
  });
}
// Derive sections by exact existing word/reading identity; IDs do not change.
function buildLevelPartition(words,tags){
  if(tags&&typeof tags.tags==='string'){
    const key=JSON.stringify(words.map(w=>[w.w,w.k]));
    let signature=2166136261;
    for(let i=0;i<key.length;i++)signature=Math.imul(signature^key.charCodeAt(i),16777619);
    if((signature>>>0)!==tags.signature||tags.tags.length!==words.length||!/^[012345]+$/.test(tags.tags))return null;
    tags=words.map((w,i)=>[w.w,w.k,tags.tags[i]==='0'?null:'N'+tags.tags[i]]);
  }
  if(!Array.isArray(tags)||tags.length!==words.length)return null;
  const out={n3:[],n2:[],other:[]};
  for(let i=0;i<words.length;i++){
    const r=tags[i],w=words[i];
    if(!Array.isArray(r)||r[0]!==w.w||r[1]!==w.k||![null,'N1','N2','N3','N4','N5'].includes(r[2]))return null;
    out[r[2]==='N3'?'n3':r[2]==='N2'?'n2':'other'].push(i);
  }
  return out;
}
const laneFields=['last','scope','size','goal',...slots];
function laneView(base,lane,ids){
  if(lane==='all')return base;
  const old=base.lanes?.[lane],at=new Map(ids.map((id,i)=>[id,i]));
  const defaults={last:at.has(base.last)?base.last:ids[0],scope:null,size:base.size,goal:Math.min(base.goal,ids.length),active:null,drill:null,review:null};
  if(!old||!at.has(old.last)||!int(old.size,100)||!int(old.goal,ids.length)||
    old.scope!=null&&Math.floor(at.get(old.last)/old.size)!==old.scope||
    !slots.every(s=>old[s]===null||Array.isArray(old[s]?.ids)&&old[s].ids.every(i=>at.has(i))))return {...base,...defaults};
  return {...base,...Object.fromEntries(laneFields.map(k=>[k,old[k]]))};
}
function lanePack(original,next,lane){
  if(lane==='all')return next;
  const out={...next,lanes:{...original.lanes,[lane]:Object.fromEntries(laneFields.map(k=>[k,next[k]]))}};
  for(const k of laneFields)out[k]=original[k];
  return out;
}
function validDeck(base,words,partition){
  if(!valid(base,words))return false;
  if(base.lanes===undefined)return true;
  if(!base.lanes||typeof base.lanes!=='object'||Array.isArray(base.lanes))return false;
  return Object.entries(base.lanes).every(([k,v])=>{
    if(!['n3','n2','other'].includes(k)||!v||!laneFields.every(f=>Object.hasOwn(v,f)))return false;
    if(!valid({...base,...Object.fromEntries(laneFields.map(f=>[f,v[f]])),scope:null},words)||
      !(v.scope===null||Number.isInteger(v.scope)&&v.scope>=0&&v.scope<=words.length))return false;
    const ids=partition?.[k],i=ids?.indexOf(v.last);
    return !ids||i>=0&&(v.scope===null||v.scope===Math.floor(i/v.size))&&v.goal<=ids.length&&
      slots.every(s=>v[s]===null||v[s].ids.every(id=>ids.includes(id)));
  });
}
function cas(storage,raw,next){
  if(storage.getItem(KEY)!==raw)return false;
  storage.setItem(KEY,next);
  return storage.getItem(KEY)===next;
}
if(typeof module!=='undefined'&&module.exports){
  module.exports={KEY,STEPS,learningWord,writingClue,retryIndex,exerciseKey,reviewOptions,reviewChoice,hiddenTarget,applyExamples,matchesSurface,date,ready,norm,accepts,copyableClue,copyableCluePart,readingPrompt,writingVerdict,readingChoice,choicePresentation,reviewPrompt,readingPresentation,cloze,createRound,primeReadingRound,stageIDs,nextStage,grade,record,schedule,valid,fresh,cas,options,ambiguous,buildLevelPartition,laneView,lanePack,validDeck};
  return;
}

const $=id=>document.getElementById(id);
const baseWords=window.ADVANCED_WORDS;
// This time-line needs a fixed 'now' landmark. Use the same study-only
// painter for both the word card and its enlarged view; retain the original.
const originalMedia=window.AdvancedMedia;
const artWord=w=>w?.sourceForm&&w.sourceForm===baseWords[w.id]?.w?baseWords[w.id]:w;
const media=originalMedia&&Object.freeze({...originalMedia,art(w){
  const nextArt=originalMedia.art(artWord(w));
  if(w?.w==='先々月'&&!nextArt.includes('data-pack-art='))return '<div class="art advArt" aria-hidden="true" style="aspect-ratio:1"><img alt="例：现在是 5 月。沿箭头往前数两个月，到 3 月。" decoding="async" width="600" height="600" src="calendar-offset.svg"></div>';
  return nextArt;
},sceneDetails:w=>originalMedia.sceneDetails?.(artWord(w))});
if(media)window.AdvancedMedia=media;
const stage=$('stage');
if(!Array.isArray(baseWords)||!baseWords.length||!baseWords.every((w,i)=>w.id===i&&text(w.w))||typeof Ten==='undefined'||typeof Spelling==='undefined'){
  stage.innerHTML='<div class="sheet panel">词库没有完整载入，请刷新重试。未更改学习进度。</div>';
  return;
}
const partition=buildLevelPartition(baseWords,window.BIYORI_ADVANCED_LEVELS);
// The image fallback in advanced-reviewed-scenes.js looks up original keys here.
window.ADVANCED_WORDS=applyExamples(baseWords,partition,window.BiyoriAdvancedExamplesN2,window.BiyoriAdvancedExamplesN3);
const words=window.ADVANCED_WORDS.map(learningWord);
const retryForms=retryIndex(words);
function relatedAnswer(w,field){
  if(!retryForms.get(w.id)?.has(wordNorm(field.value)))return false;
  const result=$('feedback');
  result.textContent='这是相关的说法，不计分，也不记错。请按「'+writingClue(w)+'」再试一次。';
  result.scrollIntoView?.({block:'nearest'});field.focus({preventScroll:true});field.select();
  return true;
}
const every=words.map(w=>w.id);
const missingExamples=words.some(w=>ready(w)&&!cloze(w));
const requested=new URLSearchParams(location.search).get('level');
const lane=partition&&['n3','n2','other'].includes(requested)&&partition[requested].length?requested:'all';
const focusBook=lane==='n3'||lane==='n2';
document.body.classList.toggle('focusBook',focusBook);
const labels={all:'全部进阶词汇',n3:'N3 词汇',n2:'N2 词汇',other:'补充词汇'};
const all=lane==='all'?every:partition[lane],pool=all.filter(i=>ready(words[i])),position=new Map(all.map((i,n)=>[i,n]));
const scopeInfo=$('levelInfo');
$('levelTitle').textContent=labels[lane];
if($('levelGrammar')&&(lane==='n3'||lane==='n2')){$('levelGrammar').href='grammar-n32.html#'+lane;$('levelGrammar').textContent=lane.toUpperCase()+' 语法';}
$('levelWordlist').textContent=({all:'进阶',n3:'N3',n2:'N2',other:'补充'})[lane]+' 词表';
document.title=labels[lane]+'｜动词日和';
if(partition){
  for(const a of $('levelNav').querySelectorAll('[data-lane]')){
    const k=a.dataset.lane;
    const max=k==='all'?every.length:partition[k].length;
    a.setAttribute('aria-label',labels[k]+'，'+max+' 词');
    a.title=labels[k]+' · '+max+' 词';
    if(k===lane)a.setAttribute('aria-current','page');
    if(!max)a.hidden=true;
  }
}else{
  $('levelNav').hidden=true;
  scopeInfo.textContent='分级资料暂未匹配当前词库，已保留全部词条和学习记录。';
}
if(lane==='other')scopeInfo.textContent='补充词汇包含不属于 N3、N2 或暂未找到可靠级别标签的词；不强行分级。';
const indexed=words.map(w=>norm([w.w,w.k,w.z,writingHints.get(w.w)?.[0],...(w.alts||[])].join(' ')).toLowerCase());
const audible=w=>!!media?.available(w),escape=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const phaseTitle=(w,phase)=>readingPrompt(w,phase)||readingChoice(w,phase)?practiceNames[phase]:Ten.names[phase];
const readingInstruction='提示里有日语写法，请用假名作答。';
function kanaRewrite(field,grade){
  const withoutPunctuation=field.value.normalize('NFKC').trim().replace(/[。！？.!?]+$/u,'');
  if(grade(withoutPunctuation)!=='kana-required')return false;
  $('feedback').textContent='请用假名写出读音。本次不计分，也不记错。';
  return true;
}
const answerForm=(readingOnly,label)=>'<form id="spell" autocomplete="off"><label for="answer">'+
  (readingOnly?'写出假名读音':label)+'</label><input lang="ja" id="answer" maxlength="100" placeholder="'+
  (readingOnly?'输入平假名或片假名':'输入日语')+'" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" aria-describedby="emptyAnswer"><button id="check" class="main" type="submit">检查</button></form><p id="emptyAnswer" role="status"></p>';
// Validation belongs to the current answer form, not the page/audio status.
const emptyAnswerText='先输入答案，或点「想不起来」。';
function setEmptyAnswer(field,empty){
  const tip=$('emptyAnswer');
  if(!tip||!field||field!==$('answer')||!field.isConnected)return;
  if(empty){
    field.setAttribute('aria-invalid','true');
    tip.textContent=emptyAnswerText;
    field.focus();
  }else{
    field.removeAttribute('aria-invalid');
    if(tip.textContent)tip.textContent='';
  }
}
function clearAnswerNotice(){
  setEmptyAnswer($('answer'),false);
  const shared=$('tips');
  if(shared?.textContent===emptyAnswerText)shared.textContent='';
}
function bindEmptyAnswer(field){
  const clear=e=>{if(!e.isComposing&&field.value.trim())setEmptyAnswer(field,false)};
  field.addEventListener('input',clear);
  field.addEventListener('compositionend',clear);
}
const btn=(id,label,cl='',disabled=false)=>'<button type="button" id="'+id+'" class="'+cl+'"'+(disabled?' disabled':'')+'>'+escape(label)+'</button>';
const opt=(value,label)=>'<option value="'+value+'">'+escape(label)+'</option>';
const on=(id,run)=>{if($(id))$(id).onclick=run};
const say=s=>{$('tips').textContent=s};
const compact=window.matchMedia('(max-width:739px)');
let listOffset=0, listAnchor=null, returnY=0;
function planOpen(yes){
  $('plan').classList.toggle('isOpen',yes);
  $('showPlan').setAttribute('aria-expanded',String(yes));
  $('showPlan').textContent=yes?'收起计划':'学习计划';
}
function showList(yes,selected=false){
  if(yes&&((!focusBook&&!compact.matches)||view!=='browse'||mode!=='card'||$('aside').hidden))return;
  const workspace=$('workspace');
  const was=workspace.classList.contains('listOpen');
  if(yes===was)return;
  if(yes){
    returnY=window.scrollY;
    stopSound();
    planOpen(false);
    if(!blocked)say('');
  }else{listOffset=$('rows').scrollTop;listAnchor=id}
  workspace.classList.toggle('listOpen',yes);
  document.body.classList.toggle('viewList',yes);
  $('openList').setAttribute('aria-expanded',String(yes));
  if(yes){
    window.scrollTo(0,0);
    $('levelWordlist').focus({preventScroll:true});
    $('rows').scrollTop=listOffset;
    const current=$('rows').querySelector('[aria-current=true]');
    if(current&&listAnchor!==id)centerRow(current);
  }else if(focusBook||compact.matches){
    window.scrollTo(0,selected?0:returnY);
    (selected?stage:$('openList')).focus({preventScroll:true});
  }
}
function centerRow(current){
  const box=$('rows').getBoundingClientRect(), row=current.getBoundingClientRect();
  if(row.top<box.top||row.bottom>box.bottom)
    $('rows').scrollTop+=row.top-box.top-(box.height-row.height)/2;
}
compact.addEventListener?.('change',()=>{
  showList(false);planOpen(false);
  if(!compact.matches&&!$('aside').hidden)list(true);
});
// A blank field is already an open exercise, but must not create a fake
// draft. Keep only an anonymous, per-prompt latch shared by the tabs. A
// card cannot create it; a successful submission retires that exact turn.
function advancedAid(tab){
  const prefix='biyori.resume.adv-open.v1.',pending=new Map();
  const key=(id,scope)=>prefix+scope+'.'+id;
  function read(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}}
  function begin(id,task,options={}){
    const ticket=tab.begin(id,task,options),scope=task.split(':')[0];
    if(!scope.endsWith('-transfer')&&!/:(recall|dictation|spelling)$/.test(task))return ticket;
    const k=key(id,scope),old=read(k);
    let turn=old;
    const continuing=options.hold||options.resume||old?.day===date()&&pending.get(ticket)?.nonce===old?.nonce;
    if(!continuing||old?.task!==task||typeof old?.nonce!=='string'){
      turn={task,day:date(),nonce:crypto.getRandomValues(new Uint32Array(3)).join('-'),shown:false};
      try{localStorage.setItem(k,JSON.stringify(turn))}catch{return ticket}
    }
    pending.set(ticket,{k,nonce:turn.nonce});
    if(turn.shown===true)tab.note(ticket);
    return ticket;
  }
  function hinted(ticket){
    const ref=pending.get(ticket),turn=ref&&read(ref.k);
    if(turn?.shown===true&&turn.nonce===ref.nonce)tab.note(ticket);
    return tab.hinted(ticket);
  }
  function show(k,nonce){
    const turn=read(k);
    if(turn?.shown!==false||typeof turn.nonce!=='string'||nonce&&nonce!==turn.nonce)return;
    try{localStorage.setItem(k,JSON.stringify({...turn,shown:true}))}catch{}
  }
  function note(ticket){
    tab.note(ticket);
    const ref=pending.get(ticket);
    if(ref)show(ref.k,ref.nonce);
  }
  function expose(id,decks){
    tab.expose(id);
    for(const deck of decks)for(const slot of ['browse','transfer',...slots])show(key(id,deck+'-'+slot));
  }
  function done(ticket){
    const ref=pending.get(ticket);
    if(ref&&read(ref.k)?.nonce===ref.nonce)try{localStorage.removeItem(ref.k)}catch{}
    pending.delete(ticket);tab.done(ticket);
  }
  function clear(task=''){
    tab.clear(task);
    const start=prefix+task.replace(/:$/,'.');
    for(const [ticket,ref] of pending)if(ref.k.startsWith(start))pending.delete(ticket);
    try{for(const k of Object.keys(localStorage))if(k.startsWith(start))localStorage.removeItem(k)}catch{}
  }
  // Preserve the result in the original tab even if another tab has already
  // closed the shared turn when this tab becomes visible again.
  window.addEventListener('storage',e=>{
    if(!e.key?.startsWith(prefix)||!e.newValue)return;
    let turn;try{turn=JSON.parse(e.newValue)}catch{return}
    if(turn?.shown===true)for(const [ticket,ref] of pending)
      if(ref.k===e.key&&turn.nonce===ref.nonce)tab.note(ticket);
  });
  function draftHints(ticket,kind,identity){
    return {...tab.draftHints(ticket,kind,identity),isAssisted:()=>hinted(ticket)};
  }
  return {...tab,begin,hinted,note,expose,done,clear,draftHints};
}
const wordAid=advancedAid(Spelling.wordPracticeAid('advanced',date)),aidScope=which=>lane+'-'+which+':'
const reviewPlan=window.BiyoriAdvancedSchedule;
const kinds={group:'分组学习',daily:'今日学习',review:'词库分组复习',single:'单词练习',errors:'错题重练'};
let raw=null,damaged=false,canonical=fresh(),p=laneView(canonical,lane,all),blocked='',slot='',view='browse',mode='card',id=0,filter='all',page=0,play=false;
const readAutoKey='biyori.advanced.voice.v2';
try{play=localStorage.getItem(readAutoKey)==='yes'}catch{}
const persistAuto=()=>{try{localStorage.setItem(readAutoKey,play?'yes':'no')}catch{}};
let roundToken=0,pageToken=0,soundToken=0,locked=false,playing=false,imported=null,groupSize=0,lastReady=null,answerClip=null;
function stopSound(){
  soundToken++;playing=false;media?.stop();
  if(answerClip){answerClip.pause();answerClip.onended=answerClip.onerror=null;answerClip=null}
}
window.addEventListener('biyori:quietchange',e=>{if(e.detail?.enabled&&playing){stopSound();say('');audioLabels()}});
function reset(){
  roundToken++;stopSound();locked=false;
  if($('answer'))Spelling.cancel($('answer'));
  clearAnswerNotice();
  say('');
}
function frozen(msg){
  blocked=msg;reset();locked=true;
  $('notice').hidden=false;$('notice').innerHTML=escape(msg)+' '+btn('reload','刷新进度');
  on('reload',()=>location.reload());
  if($('prefs').open)$('importStatus').textContent=msg;
  $('notice').scrollIntoView?.({block:'nearest'});
}
function commit(next){
  if(blocked){say(blocked);return false}
  const encoded=JSON.stringify(next);
  try{
    if(!cas(localStorage,raw,encoded)){
      frozen('进度已在其他页面更新。为避免覆盖，请刷新后继续。');return false;
    }
    raw=encoded;canonical=next;p=laneView(canonical,lane,all);return true;
  }catch{
    frozen('未能保存，操作没有生效。请检查浏览器存储或先导出进度。');return false;
  }
}
function write(change){
  const next=JSON.parse(JSON.stringify(p));change(next);return commit(lanePack(canonical,next,lane));
}
// Progress, mistake state and the summary journal describe one answer. All
// three commit together; no queue advancement or answer feedback on failure.
async function saveWordScore(change,details,active){
  const expected=raw;
  try{
    const result=await window.BiyoriStudyWrite.transaction(tx=>{
      if(!active()||$('prefs').open)return null;
      if(expected!==raw||tx.read(KEY)!==expected)return {stale:true};
      const old=JSON.parse(JSON.stringify(p)),now=new Date();
      const detail=details(now);
      const publish=detail?evidence.stage(tx,detail):null;
      change(old,now);
      const next=lanePack(canonical,old,lane);
      tx.set(KEY,next);
      return {next,publish};
    });
    if(!result)return false;
    if(result.stale){
      if(active())frozen('进度已在其他页面更新。为避免覆盖，请刷新后继续。');
      return false;
    }
    raw=JSON.stringify(result.next);canonical=result.next;p=laneView(canonical,lane,all);
    result.publish?.();
    return true;
  }catch(error){
    if(active()){
      let externalChange=false;
      try{externalChange=raw!==localStorage.getItem(KEY)}catch{}
      if(error?.message?.includes('无法确认已还原'))frozen('无法确认学习记录已恢复，请保留备份并刷新核对。');
      else if(externalChange)checkStored();
      else say('本次作答未保存，没有计分或推进。请检查存储后再点「检查」或重选答案。');
    }
    return false;
  }
}
try{
  raw=localStorage.getItem(KEY);
  if(raw!==null){
    const saved=JSON.parse(raw);
    if(!validDeck(saved,words,partition))throw Error('schema');
    canonical=saved;p=laneView(canonical,lane,all);
  }
}catch{
  damaged=raw!==null;
  frozen(damaged&&missingExamples?'例句资料未完整载入，暂时无法核对原进度。请联网刷新，原记录已保留。':damaged?'原进度格式异常。请在设置中导出原始记录，再恢复有效的进阶备份。':'无法读取原进度，已暂停写入，请检查浏览器存储。');
}
function checkStored(){
  try{if(localStorage.getItem(KEY)!==raw)frozen('进度已在其他页面更新。请刷新后继续。')}
  catch{frozen('存储不可用，已暂停写入。')}
}
window.addEventListener('storage',e=>{if(e.key===KEY||e.key===null)checkStored()});
window.addEventListener('pageshow',e=>{
  if(e.persisted)clearAnswerNotice(); // Back/forward cache restores the old DOM.
  checkStored();stats();refreshVisibleStatus();audioLabels();markVisibleReadings();
});
window.addEventListener('pagehide',()=>{
  stopSound();pageToken++;play=false;
  if($('answer'))Spelling.cancel($('answer'));
  clearAnswerNotice();
});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){stopSound();if($('answer'))Spelling.cancel($('answer'))}
  else{checkStored();stats();refreshVisibleStatus();audioLabels();markVisibleReadings()}
});
window.BiyoriDayChange(()=>{
  if(blocked)return;
  if(view==='schedule'){
    const y=window.scrollY,focus=document.activeElement?.id;
    review();if(focus)document.getElementById(focus)?.focus({preventScroll:true});window.scrollTo(0,y);
  }else{stats();if(view==='browse')refreshVisibleStatus()}
});
function countToday(){const day=date();return all.filter(i=>p.seen[i]===day).length}
function due(){
  const today=date();
  return reviewPlan?.group(lane,today,canonical).map(x=>x.id)??
    pool.filter(i=>p.cards[i]?.due<=today).sort((a,b)=>p.cards[a].due.localeCompare(p.cards[b].due));
}
function contextDue(){return reviewPlan?.context(lane)??[]}
function trouble(i){return Object.values(p.notes[i]||{}).some(n=>!n.corrected)}
function notebookProjection(){
  const exact=new Map(),pending=new Set(pool.filter(trouble)),today=date();
  // Word-card status and this notebook use the same journal projection.
  // A pending transfer is visible even when no legacy per-phase note exists.
  for(const [i,profile] of vocabStatuses().profiles){
    const errors=profile.unresolved.filter(e=>e.day<=today&&['advanced','transfer'].includes(e.source));
    if(!errors.length||!ready(words[i]))continue;
    exact.set(i,errors.sort((x,y)=>y.at-x.at));pending.add(i);
  }
  return {exact,pending};
}
function syncNotebookCount(pending=notebookProjection().pending){
  $('noteCount').textContent=pending.size+' 词待订正'+(p.drill?' · 有暂停练习':'');
}
function summary(r){return (r.readingProof?.step?'读音补测 · ':'')+phaseTitle(words[r.queue[0]],r.phase)+' · 剩 '+r.queue.length+' 词'}
function stats(){
  const done=all.filter(i=>p.cards[i]).length,n=due().length,ctx=contextDue().length;
  $('total').textContent=labels[lane]+'  /  '+all.length.toLocaleString('en-US')+' 词';
  const todayDone=countToday();
  $('today').textContent=todayDone+' / '+p.goal;
  $('daily').setAttribute('aria-label','今日已认读 '+todayDone+' 词，目标 '+p.goal+' 词，查看进度与设置');
  $('todayFill').style.width=Math.min(100,100*todayDone/p.goal)+'%';
  // N2 lists two reference-only entries. Only teachable words count toward mastery.
  $('bar').style.width=(100*done/Math.max(1,lane==='n2'?pool.length:all.length))+'%';
  $('stats').innerHTML=['已通过整组 '+done,'未通过整组 '+(pool.length-done),'分组复习到期 '+n,'语境与错题到期 '+ctx,...(all.length!==pool.length?['待核定 '+(all.length-pool.length)]:[])].map(t=>'<span>'+t+'</span>').join('');
  $('groupHint').textContent=p.active?summary(p.active):'每组 '+p.size+' 词 · 可调整';
  $('groupAction').textContent=p.active?'继续'+kinds[p.active.kind]:'选组练习';
  $('showPlan').classList.toggle('hasWork',!!(p.active||p.review||p.drill||n||ctx));
  syncNotebookCount();
  $('newHint').textContent=p.active?'将继续上次练习':todayDone>=p.goal?'今日目标已达成':'还需 '+(p.goal-todayDone)+' 个新词';
  $('dueCount').textContent=(p.review?'分组进行中':'分组 '+n+' 词')+' · 语境与错题 '+ctx+' 词';
  $('reviewDay').classList.toggle('due',!!(n||ctx||p.review));
  if(view==='browse')syncStatusHeader();
}
function audioLabels(){
  const w=words[id],enabled=audible(w);
  const audioName=play?'关闭自动朗读':enabled?'朗读当前词并开启自动朗读':'没有可用声音，查看朗读设置';
  $('enableSpeech').setAttribute('aria-label',audioName);
  $('enableSpeech').title=audioName;
  $('enableSpeech').setAttribute('aria-pressed',String(play));
  $('speechText').textContent=play?'自动开':enabled?'自动读':'朗读设置';
  if($('readWord'))$('readWord').disabled=!enabled;
  for(const key of ['readSentence','slowSentence'])if($(key))$(key).disabled=!media?.sentenceAvailable?.(w);
  $('voiceInfo').textContent='单词：'+(media?.label(w)||'暂无语音')+'。例句：'+(media?.sentenceLabel?.(w)||'暂无语音')+'。';
  if($('speakStatus'))$('speakStatus').textContent=media?.label(w)||'暂无语音';
  if($('skipAudio'))$('skipAudio').hidden=enabled&&lastReady!==false;
}
function sound(which='card',rate,after,sense,studyAuto=false){
  const sentence=which==='sentence';
  // Never use a delayed card event to read the answer to a new exercise.
  if(which==='card'&&stage.dataset.phase!=='study'||sentence&&
    !(stage.dataset.phase==='study'||locked&&(stage.dataset.phase==='context'||focusBook&&['spelling','recall'].includes(stage.dataset.phase))))return;
  const w=words[id],token=++soundToken;
  media?.stop();
  if(answerClip){answerClip.pause();answerClip=null}
  const fail=message=>{
    if(token!==soundToken)return;
    playing=false;lastReady=false;say(message||'无法播放，请再试一次。');audioLabels();
  };
  if(sense&&(sentence||which==='word')){
    const audio=answerClip=new Audio(sentence?sense.sentence:sense.word);
    audio.playsInline=true;audio.playbackRate=window.BiyoriGrammarRate?.rate(rate)??(rate||.9);audio.preservesPitch=true;
    playing=true;lastReady=null;say('正在朗读…');
    audio.onended=()=>{if(token===soundToken){playing=false;answerClip=null;say('');after?.()}};
    const replay=sentence?'听完整例句':'听单词';
    audio.onerror=()=>fail('读音未载入，请点「'+replay+'」重试。');
    audio.play().catch(()=>fail('自动播放受限，请点「'+replay+'」。'));
    return;
  }
  if(sentence?!media?.sentenceAvailable?.(w):!audible(w))return fail('暂时没有可用的日语声音，请检查设备语音。');
  const method=sentence?'speakSentence':which==='card'&&p.chain&&w.ex&&window.BiyoriCardControls?.mode()!=='off'?'speakCard':'speakWord';
  playing=true;lastReady=null;audioLabels();say('正在朗读…');
  const started=media[method](w,{studyProsody:studyAuto||focusBook&&stage.dataset.phase==='study',rate:window.BiyoriGrammarRate?.rate(rate)??(rate||.9),onEnd:()=>{if(token===soundToken){playing=false;lastReady=true;say(stage.dataset.phase==='dictation'?'播放完毕，可以作答。':'');audioLabels();after?.()}},onError:fail});
  if(!started&&playing)fail();
}
if(window.speechSynthesis?.addEventListener)window.speechSynthesis.addEventListener('voiceschanged',audioLabels);
function buildGroups(size,select,browse=false){
  const choices=[opt('',browse?'全部词条':'自动选未通过词')];
  for(let n=0;n<all.length;n+=size){
    const ids=all.slice(n,n+size).filter(i=>ready(words[i]));
    const count=ids.filter(i=>p.cards[i]).length;
    choices.push(opt(n/size,'第 '+(1+n/size)+' 组 · '+(n+1)+'–'+Math.min(n+size,all.length)+(ids.length&&count===ids.length?' ✓':'')));
  }
  select.innerHTML=choices.join('');
}
function range(size,group){
  return !group?all:all.slice(+group*size,(+group+1)*size);
}
// The card stepper, list, count and pager share one filtered scope.
// Search and UI state stay local; the saved deck keeps original numeric IDs.
const filterNames={all:'全部',new:'未学',read:'已认读',practicing:'练习中',errors:'待订正',known:'已通过',due:'到期复习',stable:'稳定掌握',pending:'待核定'};
let statusProjection,lastListedStatuses;
function vocabStatuses(){
  const today=date(),journal=window.BiyoriEvidence,revision=journal?.revision;
  if(statusProjection?.deck===p&&statusProjection.today===today&&statusProjection.revision===revision)return statusProjection;
  const levels={n3:'N3',n2:'N2',other:'补充'};
  const rows=new Map();
  for(const row of journal?.list('word',levels[lane])??[]){
    if(position.has(row.id)&&row.level===journal.levelFor(row.id))rows.set(row.id,row);
  }
  const state=new Map();
  for(const i of all){
    const note=rows.get(i),card=p.cards[i];
    // Existing group completion is not the same as independent transfer mastery.
    // Both remain distinct from a single answer and yield to pending/due work.
    state.set(i,!ready(words[i])?'pending':trouble(i)||note?.needsCorrection?'errors':
      (card?.last<=today&&card?.due<=today)||(note?.day<=today&&note?.due&&note.dueAt<=today)?'due':
      note?.mastery==='稳定掌握'?'stable':card?'known':
      note?.attempts>0||Object.keys(p.notes[i]||{}).length?'practicing':
      p.seen[i]||note?'read':'new');
  }
  return statusProjection={deck:p,today,revision,state,profiles:rows};
}
function matching(projection){
  const query=norm($('search').value).toLowerCase(),scope=range(p.size,$('group').value);
  if(!query&&filter==='all')return scope;
  const {state}=projection||vocabStatuses();
  return scope.filter(i=>(!query||indexed[i].includes(query))&&(filter==='all'||state.get(i)===filter));
}
function statusHeader(i){
  return '<span id="wordStatus" data-state="'+vocabStatuses().state.get(i)+'"><span id="wordStatusLabel">'+
    filterNames[vocabStatuses().state.get(i)]+'</span><small id="wordStatusDate"></small></span>';
}
function syncStatusHeader(projection=vocabStatuses()){
  if(view!=='browse'||!$('wordStatus'))return;
  const key=projection.state.get(id),due=p.cards[id]?.due;
  $('wordStatus').dataset.state=key;
  $('wordStatusLabel').textContent=filterNames[key];
  $('wordStatusDate').textContent=due?' · 分组复习 '+due:'';
}
function refreshVisibleStatus(){
  if(blocked||document.hidden)return;
  if(view==='notebook'){notebook(notebookPage);return}
  syncNotebookCount();
  if(view!=='browse')return;
  const projection=vocabStatuses();
  if(mode==='card'&&lastListedStatuses!==projection)list(true,projection);
  else syncStatusHeader(projection);
}
// Journal-only updates (including a transfer review in another tab) need
// not force a reload of the unaffected, already open vocabulary card.
window.addEventListener('biyori:evidence-changed',()=>queueMicrotask(refreshVisibleStatus));
function syncBrowseScope(items){
  const filtered=filter!=='all'||!!$('search').value.trim();
  const at=items.indexOf(id);
  $('browseScope').hidden=!filtered||mode!=='card'||view!=='browse';
  $('browseSummary').textContent=!items.length?'没有匹配，保留当前词卡':at<0?'匹配 '+items.length+' 词，未切换词卡':'筛选结果　'+(at+1)+' / '+items.length;
  if($('known')&&view==='browse')$('known').textContent=items.some(i=>i!==id)?'记为已认读，下一词':'标记已认读';
}
function clearRefinements(){
  // Clearing visible filters is read-only. Save the browsing preference
  // only while our snapshot is current; a stale tab must never overwrite it.
  if(!blocked&&$('group').value!=='')write(q=>{q.scope=null});
  $('group').value='';$('search').value='';setFilter('all');
  list(true);
}
function navigation(items){
  $('prev').disabled=$('next').disabled=!items.length||items.length===1&&items[0]===id;
}
function list(auto=false,projection=vocabStatuses()){
  const items=matching(projection),limit=40;
  lastListedStatuses=projection;
  navigation(items);syncBrowseScope(items);syncStatusHeader(projection);
  if(auto&&items.includes(id))page=Math.floor(items.indexOf(id)/limit);
  page=Math.max(0,Math.min(page,Math.ceil(items.length/limit)-1));
  const start=page*limit;
  $('rows').innerHTML=items.slice(start,start+limit).map(i=>{
    const w=words[i],key=projection.state.get(i),style=key==='pending'?'pending':key==='errors'?'again':
      ['known','stable'].includes(key)?'done':'';
    return '<button data-id="'+i+'" data-state="'+key+'" aria-current="'+(i===id)+'" class="'+style+'"><span lang="ja">'+escape(w.w)+'</span><small>'+filterNames[key]+'</small></button>';
  }).join('')||'<p class="noWords">没有符合条件的词。<br>试试其他关键词，或清空筛选。</p>';
  $('count').textContent=items.length.toLocaleString('en-US')+' 词';
  const narrowed=$('group').value!==''||filter!=='all'||!!$('search').value.trim();
  $('listScope').hidden=!narrowed;
  $('scopeLabel').textContent=[$('group').value!==''?'第 '+(+($('group').value)+1)+' 组':'',filter!=='all'?filterNames[filter]:'',$('search').value.trim()?'搜索结果':''].filter(Boolean).join(' · ');
  $('earlier').disabled=page===0;$('later').disabled=(page+1)*limit>=items.length;
  $('pageInfo').textContent=items.length?(page+1)+' / '+Math.ceil(items.length/limit):'0 / 0';
  const current=$('rows').querySelector('[aria-current=true]');
  if(auto&&current)centerRow(current);
  else{$('rows').scrollTop=0;listOffset=0}
}
function setFilter(next){
  filter=next;page=0;
  for(const el of $('filters').querySelectorAll('button'))el.setAttribute('aria-pressed',String(el.dataset.filter===filter));
}
function openBrowse(i){
  const scope=$('group').value;
  const fromShelf=focusBook&&view==='browse'&&mode==='card'&&['library','card'].includes(new URL(location.href).searchParams.get('view'));
  if(fromShelf)rememberShelf();
  const index=scope&&range(p.size,scope).includes(i)?Number(scope):null;
  if(!position.has(i)||!write(q=>{q.last=i;q.scope=index}))return false;
  slot='';view='browse';id=i;
  if(scope&&index===null)$('group').value='';
  if(!ready(words[i]))mode='card';
  if(fromShelf)navigateBook('card',i);
  showList(false,true);
  window.BiyoriResume?.mark('adv',{lane,id,phase:mode,slot:'browse'});
  draw();
  return true;
}
function shift(d){
  const rows=matching().filter(i=>mode==='card'||ready(words[i]));
  if(!rows.length||rows.length===1&&rows[0]===id){
    if(mode==='card')draw();
    say(rows.length?'当前范围只有这一个词。':'当前范围已没有匹配的词，请调整筛选。');
    return;
  }
  const at=rows.indexOf(id);
  // Marking a word read can remove it from "未学". Pick the next
  // surviving neighbour rather than jumping back to the first result.
  const target=at>=0?rows[(at+rows.length+d)%rows.length]:
    d>0?rows.find(i=>i>id)??rows[0]:rows.slice().reverse().find(i=>i<id)??rows[rows.length-1];
  if(openBrowse(target))revealStage();
}
function shell(name,testing){
  window.BiyoriResume?.unpin('adv');
  reset();view=name;lastReady=null;
  if(focusBook){$('focusBookEntry').hidden=true;document.body.classList.remove('focusLanding')}
  const browsing=view==='browse';
  if(testing){showList(false);$('browseScope').hidden=true}
  if(!browsing)planOpen(false);
  document.body.classList.toggle('inExercise',!browsing);
  $('openList').hidden=testing;
  $('workspace').classList.toggle('testing',testing);
  $('aside').hidden=testing;
  $('toolbar').hidden=!browsing;
  $('enableSpeech').hidden=!(browsing&&mode==='card'&&ready(words[id])||view==='round'&&p[slot]?.phase==='study');
  $('footNav').hidden=!browsing;
  if(groupSize!==p.size){
    groupSize=p.size;buildGroups(p.size,$('group'),true);
    if(p.scope!=null)$('group').value=String(p.scope);
  }
  stats();audioLabels();
}
function revealStage(){
  if(!stage.getBoundingClientRect)return;
  const rect=stage.getBoundingClientRect();
  const header=document.querySelector('header').getBoundingClientRect().bottom;
  if(rect.top<header-2||rect.top>innerHeight*.55)stage.scrollIntoView({block:'start'});
}
function panel(title,body,ident='panel'){
  slot='';shell(ident,true);
  delete stage.dataset.phase;
  stage.innerHTML='<div class="sheet" id="'+ident+'"><div class="head"><h2>'+escape(title)+'</h2>'+btn('pause','返回词卡')+'</div><div class="panel">'+body+'</div></div>';
  on('pause',home);stage.focus({preventScroll:true});revealStage();
}
function home(){slot='';view='browse';mode='card';id=p.last;draw();revealStage()}
function focusBookLanding(){
  shell('browse',false);
  const entry=$('focusBookEntry');entry.hidden=false;
  $('focusBookTitle').textContent=labels[lane];
  document.body.classList.add('focusLanding');
  $('focusBookQuick').textContent=p.active?'继续本组':'开始背词';
  $('focusBookQuickSetup').hidden=true;window.scrollTo(0,0);
}
function quickFocusBook(){
  if(blocked)return;
  if(p.active)return resume('active');
  const setup=$('focusBookQuickSetup');setup.hidden=false;
  setup.innerHTML='<label for="focusBookQuickSize">这组背几个词？</label><select id="focusBookQuickSize">'+[5,10,15,20].map(n=>'<option '+(n===10?'selected':'')+'>'+n+'</option>').join('')+'</select><button type="button" id="focusBookQuickStart" class="main">开始本组</button><p id="focusBookQuickStatus" role="status"></p>';
  $('focusBookQuickSize').focus();
  on('focusBookQuickStart',()=>{
    const size=+$('focusBookQuickSize').value;
    if(![5,10,15,20].includes(size))return;
    const ids=pool.filter(i=>!p.cards[i]).slice(0,size);
    if(!ids.length){$('focusBookQuickStatus').textContent='没有未完成的新词，可到词库或复习练习。';return}
    start('active',ids,'group',size,true);
  });
}
function actions(...buttons){return '<div class="actions">'+buttons.join('')+'</div>'}
function exampleRuby(w, from, to){
  return window.BiyoriRuby?.word(w.id,w.ex,from,to) ??
    window.BiyoriN2Ruby?.word(w.id,w.ex,from,to) ?? null;
}
function sentenceButtons(label){
  return btn('readSentence',label,'mini')+btn('slowSentence','慢速 0.68×','mini');
}
const toShownReading=value=>BiyoriReadingDisplay.kana(value);
const loanReading=w=>toShownReading(w.k)!==w.k;
const answerReading=w=>'<span lang="'+(loanReading(w)?'ja-Hira':'ja')+'"'+(loanReading(w)?' data-hiragana-display="1"':'')+' data-answer-reading="'+w.id+'">'+escape(toShownReading(w.k))+'</span>';
function card(w,controls){
  const long=w.w.length>=8?'xlong':w.w.length>=5?'long':'';
  const c=cloze(w),target=c&&c.surface===w.w&&w.k!==w.w&&/\p{Script=Han}/u.test(w.w)?
    '<ruby>'+escape(w.w)+'<rt>'+escape(w.k)+'</rt></ruby>':escape(c?.surface);
  const example=exampleRuby(w,c?.before.length,c?c.before.length+c.surface.length:undefined)??(c?escape(c.before)+'<b>'+target+'</b>'+escape(c.after):escape(w.ex));
  const alts=(w.alts||[]).filter(x=>x!==w.w&&x!==w.k);
  return '<div class="entry"><div class="term"><div class="kana">'+(loanReading(w)?'':answerReading(w))+'</div><h2 class="'+long+'" lang="ja">'+escape(w.w)+'</h2>'+
    (loanReading(w)?'<div class="kana">'+answerReading(w)+'</div>':'')+(window.BiyoriAdvancedStudy?.pitch(w)||'')+
    (ready(w)?'<p>'+escape(writingClue(w))+'</p>'+(window.BiyoriWordPOS?.render('',w.id,w.pos,w.w)||'<small>'+escape(w.pos)+'</small>')+(alts.length?'<small>亦作 '+alts.map(escape).join('、')+'</small>':'')+
      btn('readWord','听单词','speak')+'<small id="speakStatus" class="srOnly"></small>':'<p class="pending">读音或释义待核定</p><small>保留原词，暂不判分。</small>'+(w.note?'<small>'+escape(w.note)+'</small>':''))+
    '</div>'+(media?.art(w)||'')+'</div>'+controls+
    (ready(w)&&text(w.ex)&&text(w.exZh)?'<div class="example"><div class="row"><small>例句</small><div>'+btn('toggleZh',p.trans?'隐藏中文':'显示中文','mini')+sentenceButtons('听例句')+'</div></div><div class="jp" lang="ja">'+example+'</div><p id="translation"'+(p.trans?'':' hidden')+'>'+escape(w.exZh)+'</p></div>':
      ready(w)?'<div class="example"><small>暂无核定双语例句，不出例句题。</small></div>':'')+
    (window.BiyoriAdvancedStudy?.note(w)||'')+
    (media?.sceneDetails?.(w)||'')+
    (ready(w)&&(w.collocation||w.note)?'<details class="example" data-collocations><summary>搭配与辨析</summary>'+
      (w.collocation?'<div class="jp" lang="ja">'+escape(w.collocation)+'</div>':'')+
      (w.additionalCollocation?'<div class="jp" lang="ja">'+escape(w.additionalCollocation)+'</div>':'')+
      (w.note?'<p>'+escape(w.note)+'</p>':'')+'</details>':'');
}
function bindAudio(sense){
  on('readWord',()=>sound('word',undefined,undefined,sense));on('readSentence',()=>sound('sentence',undefined,undefined,sense));
  on('slowSentence',()=>sound('sentence',.68,undefined,sense));
  on('toggleZh',()=>{
    if(!write(q=>{q.trans=!q.trans}))return;
    $('translation').hidden=!p.trans;$('toggleZh').textContent=p.trans?'隐藏中文':'显示中文';
  });
  audioLabels();
}
// For authored images without a figure caption, describe the verified image,
// not a guessed scene inferred from the dictionary gloss.
const artDescriptions=new Map([
  ['vocab-action/v2-advanced-27-9ad397c299d0.webp','一名男子站在公交站，抬起戴表的手腕，望向驶近的公交车。车马上就到了。']
]);
function attachArtViewer(w){
  const figure=stage.querySelector('.entry .advArt');
  const img=figure?.querySelector('img');
  if(!img||!(figure.hasAttribute('data-pack-art')||img.getAttribute('src')?.startsWith('vocab-action/')||
    w.w==='先々月'&&img.getAttribute('src')==='calendar-offset.svg'))return;
  const description=artDescriptions.get(img.getAttribute('src'))||'';
  if(description)img.alt=description;
  figure.removeAttribute('aria-hidden');
  const zoom=document.createElement('button');
  zoom.type='button';zoom.className='zoomArt';
  zoom.setAttribute('aria-label','放大配图');
  zoom.setAttribute('aria-haspopup','dialog');
  zoom.setAttribute('aria-controls','artViewer');
  zoom.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6m0-6-7 7M4 14v6h6m-6 0 7-7"/></svg>';
  figure.appendChild(zoom);
  const open=()=>{
    if(!figure.isConnected||stage.dataset.phase!=='study'||$('artViewer').open||
      (figure.hasAttribute('data-pack-art')&&!img.naturalWidth))return;
    $('artTitle').innerHTML=escape(w.w)+'　'+answerReading(w);
    $('largeArt').alt=img.alt;
    $('largeArt').src=img.src;
    $('artCaption').textContent=figure.querySelector('figcaption')?.textContent||description||w.z;
    $('artViewer').showModal();observeReadings();
  };
  zoom.onclick=open;img.onclick=open;
}
const evidence=window.BiyoriEvidence;
const wordModes={study:'认读',meaning:'选义',reverse:'选词',spelling:'拼写',recall:'默写',dictation:'听写',context:'语境'};
const wordExerciseId=(w,phase)=>phase==='context'||phase==='study'?exerciseKey(w,w.ex||'study'):w.id+'.'+phase.slice(0,8);
function wordResult(w,phase,ok,attempted=true,repeat=false,exposed=false){
  if(!ready(w)||phase==='study'&&!ok)return;
  const mode=wordModes[phase];
  const result=phase==='study'?'read':ok?'correct':attempted?'incorrect':'skip';
  return {source:'advanced',kind:'word',level:evidence.levelFor(w.id),id:w.id,exerciseId:wordExerciseId(w,phase),mode,result,
    presentation:readingPresentation(w,phase),
    ok,independent:!!ok&&!repeat&&!exposed&&['recall','dictation'].includes(phase),fresh:false,hint:phase==='spelling'||exposed,
    repeat,revealed:!ok||exposed,errorType:ok?'':phase==='dictation'?'听辨':phase==='meaning'?'辨义':phase==='context'?'语境':phase==='reverse'?'选词':'拼写'};
}
// Use every recorded context for this word, not just the 24 most recent
// hints in its profile. A forgotten old example is still not a new one.
function wordContexts(id,level,events=evidence.history()){
  return new Set(events.filter(e=>e.kind==='word'&&e.id===id&&e.level===level).map(e=>e.exerciseId));
}
function transferCoverage(w,record,seen){
  const days=Math.min(3,record?.independentDays||0);
  const spare=reviewOptions(w,window.BiyoriTransferExamples).filter(row=>!row.original&&!seen.has(row.key)).length;
  const shortage=Math.max(0,3-days-spare);
  return '跨天独立新语境 '+days+' / 3 天。还有 '+spare+' 道未练的新语境。'+
    (shortage?'题库还缺至少 '+shortage+' 道；不影响分组复习。':'')+' 原句或旧题不计为新语境。';
}
function reviewScopeFromURL(){
  const scope=new URLSearchParams(location.search).get('reviewScope');
  return scope&&/^[a-z0-9-]{1,32}$/.test(scope)?scope:null;
}
function reviewReturnURL(fallback='learning-center.html#review'){
  const scope=reviewScopeFromURL();
  return scope?'learning-center.html?'+new URLSearchParams({scope,reviewReturn:'1'})+'#review':fallback;
}
function transfer(i,request){
  if(!evidence||!position.has(i)||!ready(words[i])||blocked)return false;
  const w=words[i],level=evidence.levelFor(i),events=evidence.history(true),record=evidence.get('word',level,i);
  if(!record?.due&&!request)return false;
  const pending=record?.unresolved.filter(e=>!request||e.exerciseId===request.exerciseId&&
    (!request.source||e.source===request.source)&&(!request.mode||e.mode===request.mode)).at(-1);
  if(request&&!pending)return false;
  if(pending?.source==='advanced'){
    const phase=STEPS.find(k=>k!=='study'&&wordModes[k]===pending.mode&&wordExerciseId(w,k)===pending.exerciseId);
    return phase&&showWordCorrection(w,phase,pending);
  }
  const seen=wordContexts(i,level,events);
  const exact=pending?.source==='transfer'?reviewOptions(w,window.BiyoriTransferExamples)
    .find(x=>x.key===pending.exerciseId&&x.mode===pending.mode):null;
  const row=exact?{...exact,fresh:false,correction:true}:pending?null:reviewChoice(w,record,window.BiyoriTransferExamples,seen);
  if(!row)return false;
  const sameContext=e=>e.kind==='word'&&e.level===level&&e.id===i&&e.exerciseId===row.key;
  const isAttempt=e=>sameContext(e)&&e.source==='transfer';
  const openedCount=events.filter(isAttempt).length;
  slot='';id=i;shell('transfer',true);stage.dataset.phase='transfer';
  $('rows').replaceChildren();
  const caption=row.correction?'原题订正':row.original?'原句巩固':
    row.fresh?(row.mode==='搭配'?'新搭配验证':'新语境验证'):'旧语境巩固';
  const title=row.mode==='搭配'?'词义：':'';
  const {clue,readingOnly}=reviewPrompt(w,row);
  const gradeInput=value=>writingVerdict(w,value,'recall',readingOnly,row.c.surface);
  stage.innerHTML='<div class="sheet"><div class="head"><span>'+escape(level)+' · '+caption+'</span><a class="advanceLink" href="'+escape(reviewReturnURL())+'">返回复习安排</a></div>'+
    '<div class="prompt"><small>'+(readingOnly?'写出词条的假名读音':'写出词条原形或假名')+'</small><h2 lang="ja">'+escape(row.c.before)+'<mark class="blank">？</mark>'+escape(row.c.after)+'</h2>'+
    '<p>'+title+escape(clue)+'</p>'+(readingOnly?'<small>请用平假名或片假名写出这个词的日语读音，不要照抄提示中的汉字。</small>':'')+'</div>'+
    '<p id="transferProgress" aria-live="polite">'+escape(transferCoverage(w,record,seen))+'</p>'+
    answerForm(readingOnly,'日语单词或假名')+
    actions(btn('hintTransfer','看首音'),btn('skip','想不起来'))+'<div id="feedback" role="status" aria-live="polite"></div></div>';
  const field=$('answer'),turn=roundToken,resume=window.BiyoriResume;
  bindEmptyAnswer(field);
  const identity=[i,row.key,row.correction],ref={id:i,lane,phase:'context-'+row.key.replace('.','-')};
  const prior=resume?.current('transfer',ref)||resume?.current('transfer',{id:i,lane});
  let hint=prior?.sub==='hint'&&(prior.phase===ref.phase||!prior.phase&&resume?.hasDraft('transfer',identity));
  const meta={...ref,sub:hint?'hint':'open',review:row.correction===true};
  resume?.mark('transfer',meta);
  const aid=wordAid.begin(i,aidScope('transfer')+row.key+':'+openedCount+':'+!!row.correction,
    {resume:!!resume?.hasDraft('transfer',identity)||prior?.phase===ref.phase&&date(new Date(prior.at))===date()||
      performance.getEntriesByType('navigation')[0]?.type==='reload'&&new URLSearchParams(location.search).get('transfer')===String(i)});
  const drop=resume?.bind(field,'transfer',meta,identity,100,wordAid.draftHints(aid,'transfer',identity));
  if(wordAid.hinted(aid))drop?.refresh?.();
  on('hintTransfer',()=>{hint=true;wordAid.note(aid);meta.sub='hint';window.BiyoriResume?.mark('transfer',meta);$('hintTransfer').disabled=true;say('开头读作「'+Array.from(w.k)[0]+'」 · '+w.pos+'，这题不计独立答对。')});
  if(hint)$('hintTransfer').click();
  async function checkTransfer(skip=false){
    if(blocked||locked||turn!==roundToken||!field.isConnected||Spelling.busy(field)||$('prefs').open)return;
    const input=field.value.trim();
    if(!input&&!skip){setEmptyAnswer(field,true);return}
    setEmptyAnswer(field,false);
    if(!skip&&readingOnly&&kanaRewrite(field,gradeInput)){field.focus();return}
    const ok=!skip&&gradeInput(input)==='correct';
    if(!skip&&!ok&&relatedAnswer(w,field)){
      hint=true;wordAid.note(aid);meta.sub='hint';window.BiyoriResume?.mark('transfer',meta);return;
    }
    hint=hint||wordAid.hinted(aid);
    locked=true;Spelling.cancel(field);stopSound();
    const active=()=>turn===roundToken&&field.isConnected&&!blocked;
    let grade;
    try{
      grade=await window.BiyoriStudyWrite.transaction(tx=>{
        if(!active())return null;
        // Re-read while holding the shared write lock: a rendered “new”
        // context is not proof that another tab hasn't completed it yet.
        const history=evidence.history(true).filter(sameContext),count=history.length,attempts=history.filter(isAttempt);
        const parallel=attempts.length>openedCount;
        const now=Date.now(),today=evidence.ymd(new Date(now));
        // A same-millisecond replay must sort after the answer it followed.
        const at=Math.max(now,(history.findLast(e=>e.day===today)?.at??0)+1);
        const pending=evidence.get('word',level,i)?.unresolved.some(e=>e.source==='transfer'&&e.mode===row.mode&&e.exerciseId===row.key);
        const correction=ok&&pending===true;
        if(parallel&&(!ok||attempts.at(-1)?.day!==today))return {stale:true};
        const fresh=row.fresh&&!count&&!correction&&!hint,independent=ok&&fresh;
        const publish=evidence.stage(tx,{at,kind:'word',level,id:i,exerciseId:row.key,source:'transfer',mode:row.mode,
          result:skip?'skip':ok?'correct':'incorrect',ok,independent,fresh,repeat:!row.fresh||count>0,
          hint,revealed:!ok,errorType:ok?'':row.mode==='搭配'?'搭配':'语境'});
        return {publish,correction,independent,parallel};
      });
    }catch{
      if(active()){locked=false;say('本次未保存，也没有计分。请检查本地存储后重试。');}
      return;
    }
    if(!grade)return;
    grade.publish?.();
    wordAid.done(aid);drop?.();resume?.clear('transfer',ref);
    if(!active())return;
    const latest=evidence.get('word',level,i);
    $('transferProgress').textContent=transferCoverage(w,latest,wordContexts(i,level));
    $('skip').hidden=$('hintTransfer').hidden=true;field.readOnly=true;$('check').disabled=true;say('');
    const returnURL=reviewReturnURL('learning-center.html');
    const summaryLink='<a class="advanceLink" href="'+escape(returnURL)+'">'+
      (returnURL.includes('#review')?'返回复习安排':'今日小结')+'</a>';
    if(grade.stale){
      $('feedback').innerHTML='<p>另一标签已提交这个语境，本次'+(ok?'不重复计入。':'不重复记错。')+'</p>'+actions(summaryLink);
      return;
    }
    field.classList.add(ok?'ok':'wrong');
    const message=ok?grade.correction?'已订正，不计独立答对':hint?'提示后答对':
      grade.independent?'独立答对':grade.parallel?'另一标签已提交，本次只记熟悉练习':'旧题答对，不新增跨天验证':'对照完整用法，再试一次';
    $('feedback').innerHTML=Ten.feedback(ok,message)+'<p><b lang="ja">'+escape(w.w)+'（'+answerReading(w)+'）</b> · '+escape(writingClue(w))+'</p>'+
      '<p lang="ja">'+escape(row.ex)+'</p><p>'+escape(row.exZh)+'</p>'+
      actions((!ok?btn('retryTransfer','再试一次','main')+
        (reviewScopeFromURL()?btn('transferNotebook','查看错题本'):''):'')+summaryLink);
    on('retryTransfer',()=>{if(!transfer(i,{exerciseId:row.key,source:'transfer',mode:row.mode}))home()});
    on('transferNotebook',()=>notebook());
    $('feedback').scrollIntoView({block:'nearest'});observeReadings();
  }
  field.onkeydown=e=>{if(e.key==='Enter'&&(Spelling.busy(field)||e.isComposing||e.keyCode===229))e.preventDefault()};
  $('spell').onsubmit=e=>{e.preventDefault();Spelling.submit(field,()=>checkTransfer(),()=>say('请先确认日语输入法候选字。'))};
  on('skip',()=>checkTransfer(true));stage.focus({preventScroll:true});revealStage();return true;
}
let focused=null;
function showWordCorrection(w,phase,ticket){
  if(phase==='context'&&!cloze(w))return false;
  slot='';id=w.id;shell('correction',true);stage.dataset.phase=phase;
  dropAdv=null;
  $('rows').replaceChildren();
  const ref={id:w.id,lane,phase:'word-'+ticket.exerciseId.replace('.','-'),sub:phase};
  const identity=[lane,w.id,ticket.source,ticket.mode,ticket.exerciseId,ticket.at];
  focused={ref,identity,ticket};
  window.BiyoriResume?.mark('transfer',ref);
  activeAid=wordAid.begin(w.id,aidScope('correction')+phase,{resume:true});
  const prev=p.drill?'<a id="resumePausedDrill" class="advanceLink" href="advanced.html?level='+lane+'&amp;continue=drill">'+
    (p.drill.kind==='single'?'继续原单练':'继续原错题重练')+'</a>':'';
  const head='<div class="head"><span>'+escape(ticket.level)+' · 原题订正'+'</span>'+
    '<div>'+prev+' <a class="advanceLink" href="'+escape(reviewReturnURL())+'">返回复习安排</a></div></div>';
  quiz(head,w,phase,{ids:[w.id]},focused);
  stage.focus({preventScroll:true});revealStage();return true;
}
const wordDraftIdentity=(deck,which,id,phase,r)=>[deck,which,id,phase,r?.queue.length,r?.ids];
const disclosedReading='[data-answer-reading]';
function markVisibleReading(reading){
  const w=words[reading.dataset.answerReading];
  const expected=reading.dataset.hiraganaDisplay==='1'?toShownReading(w?.k):w?.k;
  if(document.hidden||!ready(w)||!reading.isConnected||reading.textContent!==expected||$('prefs').open)return;
  const style=getComputedStyle(reading);
  if(style.visibility!=='visible'||style.opacity==='0'||![...reading.getClientRects()].some(rect=>
    rect.width>0&&rect.height>0&&reading.contains(document.elementFromPoint(rect.left+rect.width/2,rect.top+rect.height/2))))return;
  if(reading.tagName==='RT'){
    // A clipped furigana fragment or a reading separated from its
    // headword is not the complete answer.
    const ruby=reading.parentElement,base=document.createRange();
    base.selectNodeContents(ruby.firstChild);
    const fullyVisible=(node,rect)=>{
      if(rect.width<=0||rect.height<=0||rect.left<0||rect.top<0||
        rect.right>document.documentElement.clientWidth||rect.bottom>innerHeight)return false;
      const dx=Math.min(1,rect.width/4),dy=Math.min(1,rect.height/4);
      return [rect.left+dx,rect.right-dx].every(x=>[rect.top+dy,rect.bottom-dy].every(y=>
        node.contains(document.elementFromPoint(x,y))));
    };
    if(!fullyVisible(reading,reading.getBoundingClientRect())||!fullyVisible(ruby,base.getBoundingClientRect()))return;
  }
  const classified=['n3','n2','other'].find(k=>partition?.[k]?.includes(w.id));
  const decks=new Set([lane,'all',classified].filter(Boolean));
  wordAid.expose(w.id,decks);
  if(!window.BiyoriResume?.markDraftAssisted)return;
  for(const deck of decks){
    const progress=deck===lane?p:laneView(canonical,deck,deck==='all'?every:partition[deck]);
    const mark=(which,phase,r)=>window.BiyoriResume.markDraftAssisted('adv',wordDraftIdentity(deck,which,w.id,phase,r));
    mark('browse','recall');
    for(const which of slots){
      const r=progress[which];
      if(r?.queue[0]===w.id&&!['study','meaning','reverse','context'].includes(r.phase))mark(which,r.phase,r);
    }
  }
}
// Only explicit, visible readings are answers. Do not infer them from
// a kanji heading, a correction link or text elsewhere in a notebook row.
function markVisibleReadings(){
  if(!document.hidden)document.querySelectorAll(disclosedReading).forEach(markVisibleReading);
}
const readingObserver=window.IntersectionObserver&&new IntersectionObserver(entries=>{
  for(const entry of entries)if(entry.isIntersecting)markVisibleReading(entry.target);
},{threshold:[0,.5,1]});
function observeReadings(){
  readingObserver?.disconnect();
  for(const answer of document.querySelectorAll(disclosedReading)){
    readingObserver?.observe(answer);markVisibleReading(answer);
  }
}
window.addEventListener('focus',markVisibleReadings);
// A sticky bar can cover a ruby even when its intersection ratio is 1.
// Recheck its hit-test as the learner scrolls out from behind the bar.
let rubyFrame=0;
window.addEventListener('scroll',()=>{
  if(rubyFrame||document.hidden||stage.dataset.phase!=='study')return;
  rubyFrame=requestAnimationFrame(()=>{
    rubyFrame=0;
    stage.querySelectorAll('rt[data-answer-reading]').forEach(markVisibleReading);
  });
},{passive:true});
document.addEventListener('copy',markVisibleReadings);
document.addEventListener('pointerdown',e=>{
  if(e.target.closest?.('.entry,.example,.noteRow,#feedback,#artViewer'))markVisibleReadings();
});
$('prefs').addEventListener('close',markVisibleReadings);
$('artViewer').addEventListener('close',markVisibleReadings);
function arrangeFocusBook(){
  const sheet=stage.querySelector('.sheet'),entry=sheet?.querySelector('.entry'),term=entry?.querySelector('.term'),
    art=entry?.querySelector('.advArt'),heading=term?.querySelector('h2');
  if(!art||!heading)return;
  const create=className=>Object.assign(document.createElement('div'),{className});
  const media=create('focusMedia'),picture=create('focusPicture'),context=create('focusContext'),meta=create('focusWordControls');
  while(heading.nextSibling)meta.append(heading.nextSibling);
  term.append(meta);picture.append(art);
  for(const child of sheet.querySelectorAll(':scope > .example:not(details),:scope > .wu-memory'))context.append(child);
  media.append(picture,context);entry.append(media);sheet.classList.add('focusCard');
}
function spellingContextFocusBook(w,revealed=false){
  if(!w.ex||!w.exZh)return '';
  const c=cloze(w);
  if(!revealed&&(!c||readingPrompt(w,'recall')))return '';
  const jp=revealed?(exampleRuby(w)??escape(w.ex)):
    escape(c.before)+'<span class="focusBlank" aria-label="目标词">＿＿＿</span>'+escape(c.after);
  // A Chinese translation can contain an accepted Japanese spelling verbatim.
  const spellings=[w.w,w.k,...(w.alts||[])].map(v=>v.normalize('NFKC'));
  const kanaForms=spellings.filter(v=>isReading(norm(v))).flatMap(v=>[norm(v),norm(v).replace(/[ぁ-ゖ]/gu,c=>String.fromCharCode(c.charCodeAt(0)+96))]);
  const zh=revealed?w.exZh:hiddenTarget(w.exZh.normalize('NFKC'),{...w,alts:[...spellings,...kanaForms]},c);
  return '<div class="focusSpellContext"><small>'+(revealed?'完整例句':'把单词填进例句')+'</small><p lang="ja">'+jp+'</p><p lang="zh-CN">'+escape(zh)+'</p></div>';
}
function study(head,w,r){
  stage.innerHTML='<div class="sheet">'+head+card(w,ready(w)?'<div class="actions recognitionActions">'+btn('again',r?(focusBook?'待复习':'再看一次'):(focusBook?'待复习':'放进错题本'),'againBtn')+btn('known','认识，下一词','main')+'</div>':'')+'</div>';
  // A scrolled example can show the complete reading even when the
  // vocabulary header is off-screen. Distinguish the marked target from
  // unrelated words and partial ruby for an inflected form.
  for(const reading of stage.querySelectorAll('.example .jp b ruby > rt')){
    if(reading.parentElement.firstChild?.textContent===w.w&&reading.textContent===w.k)
      reading.dataset.answerReading=String(w.id);
  }
  if(focusBook)arrangeFocusBook();
  observeReadings();
  attachArtViewer(w);
  if(!r)syncBrowseScope(matching());
  if(focusBook){
    const items=r?r.queue:matching(),at=r?0:items.indexOf(w.id);
    if(at>=0&&items.length>1)media?.warmArt(
      words[r?items[1]:items[(at+1)%items.length]],
      r?null:words[items[(at+items.length-1)%items.length]]);
  }
  bindAudio();
  const details=stage.querySelector('details[data-collocations]');
  if(w.collocation&&details)details.ontoggle=()=>{
    if(details.open&&details.isConnected&&evidence)for(const phrase of [w.collocation,w.additionalCollocation].filter(text))evidence.append({source:'advanced',kind:'word',level:evidence.levelFor(w.id),id:w.id,
      exerciseId:exerciseKey(w,phrase),mode:'搭配',result:'read'});
  };
  const earlier=r?.ids.slice(0,r.ids.indexOf(w.id)).reverse().find(i=>!r.queue.includes(i));
  if(r){
    const actions=stage.querySelector('.sheet > .head');
    if(actions){
      const previous=document.createElement('button');previous.type='button';previous.id='studyPrevious';
      previous.className='mini';previous.textContent='上一词';previous.disabled=earlier===undefined;
      actions.insertBefore(previous,$('pause'));
    }
    on('studyPrevious',()=>{
      if(earlier===undefined||blocked||locked||p[slot]!==r)return;
      if(!write(q=>q[slot].queue.unshift(earlier)))return;
      draw();revealStage();($('studyPrevious')?.disabled?$('known'):$('studyPrevious'))?.focus({preventScroll:true});
    });
  }
  on('known',e=>submit(true,'',null,false,e.detail===0));
  on('again',e=>{if(locked)return;if(r)submit(false,'',null,r.focus===true,e.detail===0);else if(write(q=>record(q,id,'recall',false,'手动收藏',new Date()))){
    stats();list(true);say('已加入错题本，可随时重练。');$('again').disabled=true;
  }});
  const visible=()=>id===w.id&&stage.dataset.phase==='study'&&
    (r?view==='round'&&p[slot]===r:view==='browse'&&mode==='card'&&!document.body.classList.contains('viewList')&&!$('workspace').classList.contains('listOpen'))&&
    !$('prefs').open&&!$('artViewer').open;
  const auto=window.BiyoriCardControls?.bind(stage,{
    active:visible,previous:$(r?'studyPrevious':'prev'),next:$(r?'known':'next'),example:$('readSentence'),stop:stopSound,
    autoRead:ok=>{if(!window.BiyoriQuiet?.enabled())sound('word',undefined,()=>{if(ok()&&!window.BiyoriQuiet?.enabled()&&!$('readSentence')?.disabled)sound('sentence')},undefined,true)},
    loop:{level:lane==='n3'?'N3':lane==='n2'?'N2':null,ids:r?r.ids:matching(),current:w.id,gloss:w.z,group:!!r,anchor:$(r?'pause':'wordStatus')}
  });
  if(!auto&&play&&ready(w)&&!window.BiyoriQuiet?.enabled())sound();
}
let dropAdv,activeAid;
function draw(resumeAid=false){
  dropAdv=activeAid=null;
  const r=slot?p[slot]:null;
  if(slot&&!r){home();return}
  if(r)id=r.queue[0];
  const w=words[id];
  if(!r&&!ready(w))mode='card';
  const phase=r?r.phase:mode==='spell'?'recall':'study';
  shell(r?'round':'browse',!!r||phase!=='study');
  let head;
  if(r){
    $('rows').replaceChildren();
    head=(r.focus?'':Ten.track(phase,readingPresentation(w,phase)?practiceShort[phase]:undefined))+'<div class="head"><span>'+(r.focus?(phase==='study'?'认读词卡':'例句拼写'):kinds[r.kind])+' · '+(r.readingProof?.step?'读音补测 · ':'')+'剩 '+r.queue.length+' / '+stageIDs(r).length+'</span>'+btn('pause','暂停')+'</div>';
  }else{
    head='<div class="head"><span>第 '+(Math.floor(position.get(id)/p.size)+1)+' 组 · '+(position.get(id)+1)+' / '+all.length+'</span>'+statusHeader(id)+'</div>';
    for(const button of $('modes').querySelectorAll('button')){
      const yes=button.dataset.mode===mode;
      button.classList.toggle('active',yes);button.setAttribute('aria-pressed',String(yes));
      button.disabled=!ready(w)&&button.dataset.mode==='spell';
    }
    $('single').textContent=p.drill?(p.drill.kind==='errors'?'继续错题':'继续单练'):'练这个词';
    $('single').disabled=!p.drill&&!ready(w);
    if(phase==='study')list(true);
    else{
      $('rows').replaceChildren();
      navigation(matching().filter(i=>ready(words[i])));
    }
  }
  stage.dataset.phase=phase;
  if(r)window.BiyoriResume?.mark('adv',{lane,id,phase,slot});
  if(r||phase!=='study')window.BiyoriResume?.pin('adv',{lane,id,phase:r?phase:mode,slot:r?slot:'browse'});
  if(phase==='study')study(head,w,r);
  else{activeAid=wordAid.begin(w.id,aidScope(slot||'browse')+phase,{hold:!!r,resume:resumeAid===true});quiz(head,w,phase,r)}
  syncStatusHeader();
  on('pause',r?.focus?focusBookLanding:home);
}
function quiz(head,w,phase,r,target){
  const choice=Ten.choice(phase),meaning=phase==='meaning',dict=phase==='dictation',ctx=phase==='context';
  const soundChoice=readingChoice(w,phase),readingOnly=readingPrompt(w,phase);
  const gradeInput=value=>writingVerdict(w,value,phase,readingOnly);
  let prompt='<div class="prompt">'+(dict?'':'<small>'+phaseTitle(w,phase)+'</small>');
  if(dict)prompt+='<h2>听读音，写出单词</h2><p>同音词优先写假名。</p>'+btn('readWord','播放读音','speak')+btn('skipAudio','声音不可用，略过本词听写','mini');
  else if(ctx){
    const c=cloze(w);
    prompt+='<h2 lang="ja">'+escape(c.before)+'<mark class="blank">？</mark>'+escape(c.after)+'</h2><p>'+escape(hiddenTarget(w.exZh,w,c))+'</p><small>选择空缺处对应的词条，词形随句子变化。</small>';
  }else prompt+='<h2 lang="'+(meaning||soundChoice?'ja':'zh')+'">'+
    escape(meaning?(soundChoice?recognitionSpelling(w):w.w):soundChoice?w.k:writingClue(w))+'</h2>'+
    (readingOnly?'<p>'+readingInstruction+'</p>':'')+(phase==='spelling'?Ten.hint(w.k):'');
  prompt+='</div>';
  if(focusBook&&['spelling','recall'].includes(phase))prompt+=spellingContextFocusBook(w);
  let task;
  if(choice){
    const presentation=choicePresentation(w,phase);
    // All four expressions fit before から. Only 先々月 means "上上个月".
    // Scope this to the reviewed bilingual prompt and the active deck.
    const timePeers=ctx&&w.w==='先々月'&&w.ex==='先々月から、毎朝駅まで歩いています。'&&
      w.exZh==='从上上个月开始，我每天早上都走路去车站。'
      ?['先々週','中旬','月末'].map(term=>pool.find(i=>words[i].w===term)):null;
    const choices=options(w.id,timePeers?.every(Number.isInteger)?timePeers:r.ids,pool,words,Ten.shuffle,presentation);
    task='<div class="choices">'+choices.map(i=>'<button type="button" data-choice="'+i+'" lang="'+(meaning&&!soundChoice?'zh':'ja')+'">'+escape(presentation.label(words[i]))+'</button>').join('')+'</div>';
  }else task=answerForm(readingOnly,'写出单词或假名');
  const markup=['spelling','recall'].includes(phase)?media?.art(w):'';
  const exercise=prompt+task+actions(btn('skip','想不起来'))+'<div id="feedback" role="status" aria-live="polite"></div>';
  // Mount once for this word and retain the same image when feedback updates.
  // Keep dictation, context, and choice prompts unchanged.
  stage.innerHTML='<div class="sheet">'+head+(markup?
    '<div class="spell-result-with-art spell-prompt-with-art"><div class="spell-result-copy">'+exercise+
    '</div><div class="spell-result-art spell-prompt-art" role="img" aria-label="本词配图">'+markup+'</div></div>':
    exercise)+'</div>';
  for(const b of stage.querySelectorAll('[data-choice]'))b.onclick=()=>{if(b.isConnected)submit(+b.dataset.choice===id,b.textContent,b)};
  if(!choice){
    const field=$('answer');
    bindEmptyAnswer(field);
    const meta=target?.ref||{lane,id,phase:r?phase:mode,slot:r?slot:'browse'};
    const identity=target?.identity||wordDraftIdentity(lane,meta.slot,id,phase,r),draftKind=target?'transfer':'adv';
    dropAdv=window.BiyoriResume?.bind(field,draftKind,meta,identity,100,wordAid.draftHints(activeAid,draftKind,identity));
    if(wordAid.hinted(activeAid))dropAdv?.refresh?.();
    $('spell').onsubmit=e=>{
      e.preventDefault();
      Spelling.submit(field,()=>{
      if(!field.isConnected||field!==$('answer')||Spelling.busy(field)||locked)return;
      if(!field.value.trim()){setEmptyAnswer(field,true);return}
      setEmptyAnswer(field,false);
      if(dict&&lastReady!==true){submit(false,field.value);return}
      if(readingOnly&&kanaRewrite(field,gradeInput)){field.focus();return}
      const ok=gradeInput(field.value)==='correct';
      if(!ok&&Spelling.promptWordFormat(field,$('feedback'),v=>gradeInput(v)==='correct'||dict&&ambiguous(w,v,words)))return;
      if(!ok&&!dict&&relatedAnswer(w,field))return;
      if(!ok&&dict&&ambiguous(w,field.value,words)){
        const cue=audioTwinClue(w,field.value,words);
        if(cue){
          wordAid.note(activeAid);dropAdv?.refresh?.();
          say('仅凭这段录音无法区分，不计分也不记错。本题指「'+cue+'」，请再写一次。');
        }else say('你写的是同音词，不记错。请改用假名再试一次。');
        field.focus();return;
      }
      submit(ok,field.value);
      },()=>say('请先确认日语输入法候选字。'));
    };
    field.onkeydown=e=>{if(e.key==='Enter'&&(Spelling.busy(field)||e.isComposing||e.keyCode===229))e.preventDefault()};
  }
  on('skip',()=>{if(!($('answer')&&Spelling.busy($('answer'))))submit(false,'')});
  if(dict){bindAudio();on('skipAudio',skipAudio)}
}
Spelling.watch(stage,'#answer',field=>{
  const phase=stage.dataset.phase;
  if(phase==='transfer'||phase==='dictation'&&lastReady!==true||locked||blocked||document.hidden||$('prefs').open||field!==$('answer'))return;
  const w=words[id],readingOnly=readingPrompt(w,phase);
  const gradeInput=value=>writingVerdict(w,value,phase,readingOnly);
  if(readingOnly&&kanaRewrite(field,gradeInput))return;
  if(gradeInput(field.value)==='correct')submit(true,field.value);
});
function skipAudio(){
  if(view==='correction'&&!locked&&stage.dataset.phase==='dictation'&&!$('skipAudio').hidden){
    say('未进行听写，原题仍待订正。可返回复习安排，稍后再来。');return;
  }
  if(locked||!slot||p[slot]?.phase!=='dictation'||$('skipAudio').hidden)return;
  const r=p[slot];
  if(!write(q=>{
    const a=q[slot];a.audio=a.audio.filter(i=>i!==id);a.queue.shift();
    if(!a.queue.length&&!nextStage(a,id,Ten.shuffle)){
      if(slot!=='drill')schedule(q,a,new Date());
      q[slot]=null;
    }
  }))return;
  wordAid.done(activeAid);dropAdv?.();
  if(p[slot])draw();else finish({...r,audio:r.audio.filter(i=>i!==id)});
  say('该词未参加听写，不记为听写通过。');
}
async function submit(ok,input,selected,hold=false,keepFocus=false){
  if(blocked||locked||!['round','browse','correction'].includes(view)||$('prefs').open)return;
  const r=slot?p[slot]:null,phase=stage.dataset.phase,w=words[id];
  const target=view==='correction'?focused:null;
  if(r&&(r.queue[0]!==id||phase!==r.phase))return;
  if(phase==='dictation'&&lastReady!==true){say(playing?'等读音播完再提交。':lastReady===false?'读音未播放成功，请重试或略过本词听写，本次不记分。':'请先播放这道题的读音，再提交答案。');return}
  if($('answer')&&Spelling.busy($('answer')))return;
  if(ok&&['spelling','recall','dictation'].includes(phase)&&
    writingVerdict(w,input,phase,readingPrompt(w,phase))!=='correct')return;
  const retry=!!target||!!p.notes[id]?.[phase]&&!p.notes[id][phase].corrected;
  let exposed=wordAid.hinted(activeAid);
  const turn=roundToken,generation=pageToken,field=$('answer'),aid=activeAid;
  setEmptyAnswer(field,false);
  const active=()=>turn===roundToken&&generation===pageToken&&!blocked;
  locked=true;stopSound();
  if(field){Spelling.cancel(field);field.readOnly=true}
  const saved=await saveWordScore((q,now)=>{
    if(hold&&r?.focus&&phase==='study'){
      const round=q[slot];
      round.queue.shift();round.held=[...new Set([...(round.held||[]),id])];
      if(!round.queue.length)nextStage(round,id,Ten.shuffle);
    }else if(r)grade(q,slot,ok,input,Ten.shuffle,now);
    else if(phase==='study'){if(ok&&!q.seen[w.id])q.seen[w.id]=date(now)}
    else record(q,w.id,phase,ok,input,now);
  },now=>{
    exposed=exposed||wordAid.hinted(aid);
    const detail=wordResult(w,phase,ok,!!input,retry||r?.readingProof?.step===phase,exposed);
    return detail?{...detail,at:now.getTime()}:null;
  },active);
  if(!active())return;
  if(!saved){locked=false;if(field)field.readOnly=false;return}
  wordAid.done(activeAid);dropAdv?.();
  if(target&&ok)window.BiyoriResume?.clear('transfer',target.ref);
  if(r){
    if(!p[slot]){clearRoundBookmark(slot);window.BiyoriResume?.unpin('adv')}
    else window.BiyoriResume?.pin('adv',{lane,id:p[slot].queue[0],phase:p[slot].phase,slot});
  }
  if(phase==='study'){
    if(r){draw();revealStage()}else{stats();if(ok)shift(1)}
    if(focusBook&&keepFocus)($('answer')||$(hold?'again':'known'))?.focus({preventScroll:true});
    if(!ok)say(hold?'已排到本组拼写前面。':'已排到本轮末尾。');
    return;
  }
  stats();say('');
  if($('answer')){$('answer').classList.add(ok?'ok':'wrong');$('answer').readOnly=true;$('check').disabled=true}
  $('skip').hidden=true;if($('skipAudio'))$('skipAudio').remove();
  for(const b of stage.querySelectorAll('[data-choice]')){
    b.disabled=true;
    if(+b.dataset.choice===id)b.classList.add('correct');
    else if(b===selected)b.classList.add('incorrect');
  }
  const done=r&&!p[slot],nextPhase=r?p[slot]?.phase:null;
  const lastInView=!r&&ok&&!matching().some(i=>i!==id&&ready(words[i]));
  const label=target?(ok?'返回复习安排':'再试原题'):done?'查看本组结果':lastInView?'返回词卡':!r&&!ok?'再试一次':nextPhase&&nextPhase!==phase?'开始'+phaseTitle(words[p[slot].queue[0]],nextPhase):'下一题';
  const message=ok?(target?'已订正，不计独立答对':exposed?'提示后答对':'答对了'):r?'已记入错题本，排到本轮末尾':'已记入错题本，请再试一次';
  const result=$('feedback');
  const focusBookSpelling=focusBook&&['spelling','recall'].includes(phase);
  const sense=focusBookSpelling&&ok&&typeof AnswerSenses!=='undefined'?AnswerSenses.resolved(w.w,w.k,input):null;
  const pronounce=['spelling','recall'].includes(phase)&&!!String(input||'').trim();
  result.innerHTML=Ten.feedback(ok,message)+
    '<p class="'+(ok?'passText':'keep')+'"><strong lang="ja">'+escape(w.w)+'</strong>（'+(sense?escape(toShownReading(sense.reading)):answerReading(w))+'） · '+escape(sense?sense.meaning:writingClue(w))+'</p>'+
    (!ok&&input?'<small>你的答案：'+escape(input)+'</small>':
     ok&&!sense&&phase!=='dictation'&&!Ten.choice(phase)&&toShownReading(Spelling.writtenReading(input,w.k))!==toShownReading(w.k)?
     '<small>本次读音：'+escape(toShownReading(Spelling.writtenReading(input,w.k)))+'；上方为词卡常用读音。</small>':'')+
    (phase==='context'?'<p lang="ja">'+(exampleRuby(w)??escape(w.ex))+'</p><p>'+escape(w.exZh)+'</p>'+sentenceButtons('听完整例句'):'')+
    (focusBookSpelling?(sense?'<div class="focusSpellContext"><small>本次读音的完整例句</small><p lang="ja">'+AnswerSenses.jp(sense)+'</p><p>'+escape(sense.zh)+'</p></div>':spellingContextFocusBook(w,true))+(sense||w.ex&&w.exZh?sentenceButtons('听完整例句'):''):'')+
    (! $('readWord')?btn('readWord','听单词','mini'):'')+actions(btn('after',label,'main'));
  if(pronounce){
    const pos=window.BiyoriWordPOS?.render('',w.id,w.pos,w.w);
    if(pos)result.insertAdjacentHTML('afterbegin','<div class="spell-result-pos">'+pos+'</div>');
  }
  if(sense&&['一日','開く'].includes(w.w)&&stage.querySelector('.spell-prompt-art')){
    const note=document.createElement('small');
    note.textContent='右图是原词卡「'+w.w+'（'+toShownReading(w.k)+'）」的配图，不是本次其他读法的例句。';
    result.append(note);
  }
  bindAudio(sense);if(sense){$('readSentence').disabled=false;$('slowSentence').disabled=false}result.scrollIntoView?.({block:'nearest'});observeReadings();
  on('after',()=>{
    if(turn!==roundToken||blocked)return;
    if(target){
      if(ok){location.href=reviewReturnURL();return}
      if(!transfer(w.id,target.ticket))home();
      return;
    }
    if(done)return finish(r);
    if(lastInView)return home();
    if(r)draw();else if(ok)shift(1);else draw();
    revealStage();
    if($('answer'))$('answer').focus({preventScroll:true});
  });
  const after=!target&&ok&&p.auto&&!done&&!lastInView?()=>Spelling.proceed($('after'),()=>generation===pageToken&&turn===roundToken&&!blocked&&!playing&&!$('prefs').open&&p.auto):undefined;
  if(pronounce&&!window.BiyoriQuiet?.enabled())sound('word',undefined,after,sense,focusBook);else after?.();
}
function clearRoundBookmark(which){
  const resume=window.BiyoriResume;
  if(!resume||!slots.includes(which)||p[which])return;
  resume.clear('adv',{lane,slot:which});
  // A migrated backup or older client may only have kept the interrupted
  // drill's link. Recover a real remaining queue, never a default word.
  if(which!=='drill')return;
  const remaining=slots.filter(s=>p[s]?.queue.length);
  if(remaining.some(s=>resume.current('adv',{lane,slot:s})))return;
  const fallback=remaining[0],r=p[fallback];
  if(r)resume.mark('adv',{lane,slot:fallback,id:r.queue[0],phase:r.phase});
}
function finish(r){
  wordAid.clear(aidScope(slot));
  clearRoundBookmark(slot);
  const complete=r.kind!=='single'&&r.kind!=='errors';
  const next=complete?[...new Set(r.ids.map(i=>p.cards[i]?.due))].sort()[0]:null;
  panel('本组完成','<p>'+kinds[r.kind]+' · '+r.ids.length+' 词全部完成，'+r.missed.length+' 词曾重练。</p>'+
    (r.focus?'<p>已完成认读和例句拼写。听写、选词等题型可在复习中练习。</p>':'<p>听写 '+r.audio.length+' / '+r.ids.length+' 词 · 例句选词 '+r.examples.length+' / '+r.ids.length+' 词。没有可用读音或核定例句的对应题目不计入通过数。</p>')+
    (complete?'<p>已加入间隔复习，最近一次在 '+escape(next)+'。</p>':'<p>本次为独立练习，没有改动分组或复习日期。</p>')+
    actions(btn('reviewNotes','查看错题本'),btn('continueGroup','选择下一组','main'))+'<div class="reportLinks"><a class="advanceLink" href="learning-center.html">今日小结</a><a class="advanceLink" href="./">返回今日学习</a></div>','finished');
  on('reviewNotes',()=>notebook());on('continueGroup',r.focus?()=>{focusBookLanding();quickFocusBook()}:groupSetup);
}
function resume(which){
  if(!p[which])return;
  if(!p[which].readingProof&&!write(q=>primeReadingRound(q[which],words)))return;
  slot=which;draw();stage.focus({preventScroll:true});revealStage();
}
function start(which,ids,kind,size,focus=false){
  if(p[which])return resume(which);
  const r=createRound(ids,kind,words,audible);
  if(!r){say('没有可练习的词条。');return}
  if(focus)r.focus=true;
  if(write(q=>{q[which]=r;if(size&&size!==q.size){q.size=size;q.scope=null}})){
    wordAid.clear(aidScope(which));
    resume(which);
    if(!focus&&!r.audio.length)say('本组暂时没有可用的日语读音，将跳过听写。');
  }
}
function groupSetup(){
  if(p.active)return resume('active');
  panel('分组练习','<label for="groupSize">每组词数（1–100）<input id="groupSize" value="'+p.size+'" type="number" min="1" max="100" step="1" inputmode="numeric"></label>'+
    '<label for="groupPick">练习范围<select id="groupPick"></select></label><label for="groupJump">直达组号<input id="groupJump" type="number" placeholder="自动" min="1" step="1" inputmode="numeric"></label><p id="groupPreview" role="status"></p>'+
    '<p>先认读和双向选词，再拼写、默写、听写和例句选词。中日写法相同的词加练日语读音。答错后会在本轮末尾再遇到，全部通过才加入复习。</p>'+
    '<p>今日小结把选词义、选日语和例句选词算作练习。只有当天首次作答且未用提示、未回看答案的默写和听写才计入独立答对。</p>'+
    '<p>无可用读音或核定例句时，略过对应题型，不算该项通过。</p>'+actions(btn('groupStart','开始本组','main')),'groupSetup');
  const size=$('groupSize'),pick=$('groupPick'),jump=$('groupJump');
  function selected(){
    return !pick.value?pool.filter(i=>!p.cards[i]).slice(0,+size.value):range(+size.value,pick.value).filter(i=>ready(words[i]));
  }
  function preview(){
    const validSize=int(+size.value,100);
    pick.disabled=jump.disabled=!validSize;
    if(validSize)jump.max=String(Math.ceil(all.length/+size.value));
    if(validSize&&jump.value&&!int(+jump.value,+jump.max)){
      $('groupPreview').textContent='组号应在 1 到 '+jump.max+' 之间。';
      $('groupStart').disabled=true;return;
    }
    const ids=validSize?selected():[],omitted=validSize&&pick.value?range(+size.value,pick.value).length-ids.length:0;
    $('groupStart').disabled=!ids.length;
    $('groupPreview').textContent=!validSize?'请填写 1 到 100 的整数。':ids.length?
      '本组 '+ids.length+' 词 · 听写 '+ids.filter(i=>audible(words[i])).length+' · 例句 '+ids.filter(i=>cloze(words[i])).length+
      (omitted?' · 略过 '+omitted+' 个待核定词':''):'本范围没有可练习的词，请换一组。';
  }
  function repick(){
    if(int(+size.value,100))buildGroups(+size.value,pick);
    jump.value='';
    preview();
  }
  size.oninput=repick;size.onchange=()=>{if(!pick.options.length)repick();else preview()};
  pick.onchange=()=>{jump.value=pick.value?String(+pick.value+1):'';preview()};
  jump.oninput=()=>{
    if(!jump.value||int(+jump.value,+jump.max))pick.value=jump.value?String(+jump.value-1):'';
    preview();
  };
  repick();
  if($('group').value){pick.value=$('group').value;pick.onchange()}
  on('groupStart',()=>{if(int(+size.value,100)&&!$('groupStart').disabled)start('active',selected(),'group',+size.value)});
}
function daily(){
  if(p.active)return resume('active');
  const {state}=vocabStatuses();
  const need=p.goal-countToday(),ids=pool.filter(i=>state.get(i)==='new').slice(0,Math.min(100,Math.max(0,need),p.size));
  if(ids.length)start('active',ids,'daily');
  else{
    panel('今日学习', '<p>'+(need<=0?'今天的新词目标已达成。':'没有未学的新词了。')+' 已认读 '+countToday()+' 词，整组通过才加入复习。</p>'+actions(btn('learnMore','继续分组'),btn('toReview','查看复习任务','main')));
    on('learnMore',groupSetup);on('toReview',review);
  }
}
function review(){
  const items=due(),contexts=contextDue(),nextContext=reviewPlan?.nextContext(lane),dates={};
  for(const i of all){const card=p.cards[i];if(card)dates[card.due]=(dates[card.due]||0)+1;}
  panel('复习日程','<h3>词库分组复习</h3><p>到期 '+items.length+' 词。每次通过后间隔 1、3、7、14、30、60 天，答错后从 1 天重新开始。</p>'+
    (p.review||items.length?actions(btn('reviewStart',p.review?'继续分组复习：'+summary(p.review):
      '分组复习最早到期的 '+Math.min(items.length,p.size)+' 词','main')):'')+
    '<h3>语境练习与错题</h3><p>到期 '+contexts.length+' 词。稳定掌握需要在三个不同日期各独立答对一道新语境。缺少新语境时仍可巩固旧题，但不计入这三天。</p>'+
    (contexts.length?actions(btn('reviewContext',contexts[0].needsCorrection?'开始语境练习与错题':'开始到期语境练习','main')):'')+
    (nextContext?'<p>下一次语境练习：<time id="contextNextDate" datetime="'+escape(nextContext)+'">'+escape(nextContext)+'</time>。</p>':'')+
    (Object.keys(dates).length?'<h3>分组复习日期</h3>'+Object.keys(dates).sort().map(t=>'<div class="noteRow"><strong>'+escape(t)+'</strong><span>'+dates[t]+' 词</span></div>').join(''):'<p>完成第一组后，分组复习日期会显示在这里。</p>'),'schedule');
  on('reviewStart',()=>start('review',items.slice(0,p.size),'review'));
  on('reviewContext',()=>{if(!transfer(contexts[0].id)){review();say('这个复习任务已变动，请重新选择。')}});
}
let notebookPage=0;
function notebook(n=0){
  const {exact,pending}=notebookProjection();
  const ids=pool.filter(i=>p.notes[i]||exact.has(i)).sort((a,b)=>Number(pending.has(b))-Number(pending.has(a))||b-a);
  const legacy=ids.filter(i=>p.notes[i]);
  n=notebookPage=Math.min(n,Math.max(0,Math.ceil(ids.length/25)-1));
  const batch=ids.slice(n*25,n*25+25),levels={N3:'n3',N2:'n2','补充':'other'},scope=reviewScopeFromURL();
  const visible=new Set(batch),attempts=new Map();
  for(const event of evidence?.history(true)||[]){
    if(event.source!=='advanced'||!visible.has(event.id)||!['incorrect','skip'].includes(event.result))continue;
    const current=attempts.get(event.exerciseId)||{last:null,count:0,styles:new Set()};
    current.last=event;current.count++;current.styles.add(event.presentation||'');
    attempts.set(event.exerciseId,current);
  }
  panel('错题本','<p>'+labels[lane]+' · '+ids.length+' 词有记录 · <strong id="advancedPendingWords">'+pending.size+' 词待订正</strong>。标有「回练本题」的是原题；旧笔记可用词汇重练。</p>'+
    actions(btn('retryErrors',p.drill?'继续'+kinds[p.drill.kind]:'重练前 '+Math.min(legacy.length,p.size)+' 个记录词','main',!p.drill&&!legacy.length))+
    (scope?'<div class="reportLinks"><a class="advanceLink" href="'+escape(reviewReturnURL())+'">返回复习安排</a></div>':'')+
    batch.map(i=>{
      const entries=Object.entries(p.notes[i]||{}),details=entries.map(([phase,entry])=>{
        const events=attempts.get(i+'.'+phase.slice(0,8)),latest=events?.last.day===entry.date?events.last:null;
        const name=latest?.presentation?practiceNames[phase]:Ten.names[phase];
        const mixed=events?.styles.size>1||latest?.presentation&&events.count<entry.count;
        const count=mixed?'最近：'+name+' · 本阶段累计 '+entry.count+' 次':name+' × '+entry.count;
        return count+' · '+(entry.corrected?'已订正':'待订正')+(entry.last?' · '+escape(entry.last):'');
      }).join('<br>');
      const w=words[i],header=entries.length?'<button class="noteRow" data-note="'+i+'"><strong lang="ja">'+escape(w.w)+'</strong><span>'+answerReading(w)+' · '+escape(w.z)+'</span><small>'+details+'</small></button>':'';
      return header+(exact.get(i)||[]).map(e=>{
        const href='advanced.html?'+new URLSearchParams({level:levels[e.level],transfer:String(i),retry:e.exerciseId,retrySource:e.source,retryMode:e.mode,
          ...(scope?{reviewScope:scope}:{})});
        const shown=e.source==='advanced'&&Object.keys(readingPresentations).find(k=>readingPresentations[k]===e.presentation&&wordModes[k]===e.mode);
        const label=shown?practiceNames[shown]:e.mode==='搭配'?'搭配填空':e.mode==='应用'?'语境填空':e.mode;
        return '<a class="noteRow" href="'+escape(href)+'"><strong lang="ja">'+escape(w.w)+'</strong><span>'+escape(label)+' · 待订正</span><small>回练本题 · '+escape(e.day)+'</small></a>';
      }).join('');
    }).join('')+(ids.length>25?actions(btn('prevNotes','上一页','',n===0),btn('nextNotes','下一页','',(n+1)*25>=ids.length)):''),
    'notebook');
  observeReadings();
  on('prevNotes',()=>notebook(n-1));on('nextNotes',()=>notebook(n+1));
  on('retryErrors',()=>start('drill',legacy.slice(0,p.size),'errors'));
  for(const b of stage.querySelectorAll('[data-note]'))b.onclick=()=>{mode='card';openBrowse(+b.dataset.note);revealStage()};
}
function prefs(){
  stopSound();if($('answer'))Spelling.cancel($('answer'));
  imported=null;$('confirm').hidden=true;$('importStatus').textContent='';
  for(const k of ['auto','chain','trans'])$(k).checked=p[k];
  $('goalStatus').hidden=true;
  // Keep p.speed in old backups, but the shared selector now controls every card.
  $('goal').value=p.goal;audioLabels();
  window.PagesVoice?.settings?.($('prefs'));
  window.BiyoriQuiet?.mount($('prefs'));
  $('prefs').showModal();$('prefs').scrollTop=0;
}
for(const k of ['auto','chain','trans','goal'])$(k).onchange=()=>{
  const value=k==='goal'?+$(k).value:$(k).checked;
  if(k==='goal')$('goalStatus').hidden=true;
  if(k==='goal'&&!int(value,all.length)){
    $('goal').value=p.goal;$('goalStatus').hidden=false;
    $('goalStatus').textContent='目标应在 1 到 '+all.length+' 之间。原目标已保留。';return;
  }
  if(!write(q=>{q[k]=value}))return;
  if($('translation')){$('toggleZh').textContent=p.trans?'隐藏中文':'显示中文';$('translation').hidden=!p.trans}
  stats();
};
on('export',()=>{
  try{
    if(!damaged&&localStorage.getItem(KEY)!==raw)throw Error('changed');
    const journal=damaged?null:evidence?.projectWords();
    if(!damaged&&localStorage.getItem(KEY)!==raw)throw Error('changed');
    const source=damaged?raw:JSON.stringify({deck:KEY,count:words.length,progress:canonical,
      ...(journal&&Object.keys(journal.journals).length?{evidence:journal}:{})});
    const blob=new Blob([source],{type:'application/json'});
    if(blob.size>16e6)throw Error('size');
    const url=URL.createObjectURL(blob),link=document.createElement('a');
    link.href=url;link.download=(damaged?'日和-异常进度原文-':'日和-进阶词汇-')+date()+'.json';
    document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),15000);
  }catch{$('importStatus').textContent='未能生成完整的进阶备份。未修改任何记录；可在整合备份中分项核对。'}
});
let importSequence=0;
on('import',()=>{$('file').value='';$('file').click()});
$('file').onchange=async()=>{
  const seq=++importSequence,file=$('file').files[0];imported=null;$('confirm').hidden=true;
  try{
    if(!file||file.size>16e6)throw Error();
    const data=JSON.parse(await file.text());
    if(seq!==importSequence||!$('prefs').open)return;
    if(!data||data.deck!==KEY||data.count!==words.length||!validDeck(data.progress,words,partition))throw Error();
    let plan;
    if(Object.hasOwn(data,'evidence')){
      evidence.inspectWords(data.evidence);
      plan=evidence.preview(data.evidence);
    }
    imported={progress:data.progress,plan};$('confirm').hidden=false;
    $('importStatus').textContent='备份含 '+Object.keys(data.progress.cards).length+' 个已通过词'+
      (plan?'，可合并 '+plan.added+' 条新的进阶学习记录。':'。旧备份没有作答日志，已有统计不会被覆盖。')+
      '将替换当前进阶词库的安排。建议先导出当前记录。';
  }catch{if(seq===importSequence)$('importStatus').textContent='无法读取或合并这份进阶备份，原进度没有改变。'}
  if($('prefs').open)$('importStatus').scrollIntoView({block:'nearest'});
};
on('confirm',async()=>{
  if(!imported||$('confirm').disabled)return;
  const {progress,plan}=imported,expected=raw;
  $('confirm').disabled=true;
  try{
    if(plan){
      // New archives restore the deck and its validated journal together;
      // a stale tab or failed write must not leave half of a restoration.
      await window.BiyoriStudyWrite.transaction(tx=>{
        if(tx.read(KEY)!==expected||plan.reads.some(([k,old])=>tx.read(k)!==old))
          throw Error('记录已在其他页面更新。请重新选择备份，原记录未覆盖。');
        tx.set(KEY,progress);
        for(const {key,raw} of plan.writes)tx.set(key,JSON.parse(raw));
      });
      raw=JSON.stringify(progress);canonical=progress;p=laneView(canonical,lane,all);
      evidence.invalidate();
    }else{
      if(damaged)blocked=''; // preserve the existing old-file repair flow
      if(!commit(progress))return;
    }
    if(plan)blocked='';
    wordAid.clear();damaged=false;groupSize=0;$('notice').hidden=true;$('prefs').close();home();say('已恢复进阶词汇进度。');
  }catch(e){
    imported=null;$('confirm').hidden=true;
    $('importStatus').textContent=e?.message||'未能恢复进阶进度，原记录已保留。';
  }finally{$('confirm').disabled=false}
});
$('prefs').onclose=()=>{importSequence++;imported=null};
// Book navigation is tab-local and separate from progress, scores and backups.
function shelfState(){
  return {lane,query:$('search').value.slice(0,160),filter,page,group:$('group').value,offset:$('rows').scrollTop,
    expanded:[...stage.querySelectorAll('details')].map((el,i)=>el.open?i:-1).filter(i=>i>=0)};
}
function bookURL(kind,word=id){
  const u=new URL(location.href);
  for(const k of ['view','word','continue','review','retry','retryMode','retrySource','notebook','transfer','resume'])u.searchParams.delete(k);
  if(kind!=='landing')u.searchParams.set('view',kind);
  if(kind==='card')u.searchParams.set('word',String(word));
  return u
}
function rememberShelf(){
  if(!focusBook||view!=='browse'||mode!=='card'||!['library','card'].includes(new URL(location.href).searchParams.get('view')))return;
  try{history.replaceState({...history.state,biyoriShelf:shelfState()},'')}catch{}
}
function navigateBook(kind,word=id){
  if(!focusBook)return;
  const u=bookURL(kind,word);
  if(u.href===location.href)return;
  const snapshot=shelfState();
  history.pushState({...history.state,biyoriShelf:snapshot},'',u)
}
function restoreBook(){
  if(!focusBook)return false;
  const u=new URL(location.href),kind=u.searchParams.get('view');
  if(!['library','card'].includes(kind))return false;
  const st=history.state?.biyoriShelf,good=st?.lane===lane;
  slot='';mode='card';view='browse';
  const key=u.searchParams.get('word');
  id=kind==='card'&&/^\d{1,5}$/.test(key||'')&&position.has(+key)?+key:p.last;
  showList(false);draw();
  $('search').value=good?String(st.query||'').slice(0,160):'';
  setFilter(good&&Object.hasOwn(filterNames,st.filter)?st.filter:'all');
  if(good&&[...$('group').options].some(x=>x.value===st.group))$('group').value=st.group;
  page=good&&Number.isInteger(st.page)?Math.max(0,st.page):0;list();
  if(kind==='library'){showList(true);$('rows').scrollTop=good&&Number.isFinite(st.offset)?Math.max(0,st.offset):0}
  else if(good&&Array.isArray(st.expanded)){
    [...stage.querySelectorAll('details')].forEach((el,i)=>el.open=st.expanded.includes(i))
  }
  return true;
}
if(focusBook){
  on('focusBookQuick',quickFocusBook);
  on('focusBookReview',review);on('focusBookNotebook',()=>notebook());on('focusBookFullGroup',groupSetup);
  $('focusBookEntryBack').hidden=false;
  on('focusBookEntryBack',()=>{rememberShelf();navigateBook('landing');showList(false);focusBookLanding()});
  on('focusBookLibrary',()=>{navigateBook('library');home();showList(true);rememberShelf()});
  window.addEventListener('pagehide',rememberShelf);
  document.addEventListener('toggle',e=>{if(stage.contains(e.target))rememberShelf()},true);
  let scrollSave; $('rows').addEventListener('scroll',()=>{clearTimeout(scrollSave);if(document.body.classList.contains('viewList'))scrollSave=setTimeout(()=>{if(document.body.classList.contains('viewList'))rememberShelf()},160)},{passive:true});
  window.addEventListener('popstate',()=>{
    if(restoreBook())return;
    const u=new URL(location.href);
    if(!['continue','transfer','review','retry','notebook','resume'].some(k=>u.searchParams.has(k))){showList(false);focusBookLanding()}
    else location.reload();
  });
}
on('settings',prefs);on('daily',prefs);on('learnGroup',groupSetup);on('newDay',daily);on('reviewDay',review);
on('openNotebook',()=>notebook());on('single',()=>start('drill',[id],'single'));
on('prev',()=>shift(-1));on('next',()=>shift(1));
on('enableSpeech',()=>{
  if(!audible(words[id])&&!play)return prefs();
  play=!play;persistAuto();
  if(play&&window.BiyoriQuiet?.enabled())say('静音学习已开启，可以点「听单词」手动播放。');
  else if(play)sound();else{stopSound();say('已关闭自动朗读。')}
  audioLabels();
});
$('group').onchange=()=>{
  const ids=range(p.size,$('group').value);
  $('search').value='';setFilter('all');
  if(!openBrowse(ids[0]))$('group').value=p.scope==null?'':String(p.scope);
};
$('modes').onclick=e=>{
  const b=e.target.closest('[data-mode]');if(!b||b.disabled||mode===b.dataset.mode)return;
  mode=b.dataset.mode;
  window.BiyoriResume?.mark('adv',{lane,id,phase:mode,slot:'browse'});
  draw();revealStage();
};
$('filters').innerHTML=Object.entries(filterNames).filter(([k])=>k!=='pending'||all.length!==pool.length).map(([k,s])=>'<button data-filter="'+k+'" aria-pressed="'+(k===filter)+'">'+s+'</button>').join('');
$('filters').onclick=e=>{
  const b=e.target.closest('[data-filter]');if(!b)return;
  setFilter(b.dataset.filter);
  list();rememberShelf();
};
$('search').oninput=()=>{page=0;list();rememberShelf()};
$('search').onkeydown=e=>{
  if(e.key!=='Enter'||e.isComposing||e.keyCode===229)return;
  const first=$('rows').querySelector('[data-id]');
  if(first){e.preventDefault();first.click()}
};
on('clearList',clearRefinements);
on('resetBrowse',clearRefinements);
on('showPlan',()=>planOpen(!$('plan').classList.contains('isOpen')));
on('openList',()=>{if(focusBook)navigateBook('library');showList(true);rememberShelf()});
on('closeList',()=>{rememberShelf();if(focusBook)navigateBook('card');showList(false)});
on('closeArt',()=>$('artViewer').close());
$('artViewer').onclose=()=>{$('largeArt').removeAttribute('src');$('largeArt').alt='';$('artCaption').textContent='';$('artTitle').textContent=''};
document.addEventListener('keydown',e=>{
  if(e.defaultPrevented||e.isComposing||e.keyCode===229||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey||$('prefs').open||$('artViewer').open)return;
  if(e.key==='Escape'&&$('workspace').classList.contains('listOpen')){
    if(e.target===$('search')&&$('search').value)return;
    e.preventDefault();$('closeList').click();return;
  }
  if(e.key==='Escape'&&$('plan').classList.contains('isOpen')){planOpen(false);$('showPlan').focus();return}
});
$('rows').onclick=e=>{const b=e.target.closest('[data-id]');if(b){openBrowse(+b.dataset.id);revealStage()}};
on('earlier',()=>{page--;list();rememberShelf()});on('later',()=>{page++;list();rememberShelf()});
$('goal').max=String(all.length);
id=p.last;
const params=new URLSearchParams(location.search),fromDaily=params.get('continue'),reviewId=params.get('transfer');
const retryId=params.get('retry'),retrySource=params.get('retrySource'),retryMode=params.get('retryMode');
const retryRequest=retryId===null?null:{exerciseId:retryId,source:retrySource,mode:retryMode};
const openSchedule=params.get('review')==='group';
const openLibrary=focusBook&&params.get('view')==='library';
const pinnedAdv=window.BiyoriResume?.pinned('adv');
const requestedAdv=(reviewId===null&&!fromDaily&&!openSchedule?pinnedAdv:null)||
  (window.BiyoriResume?.requested('adv')?window.BiyoriResume.current('adv',{lane,slot:'browse'}):null);
if(!blocked&&requestedAdv?.lane===lane&&requestedAdv.slot==='browse'&&position.has(requestedAdv.id)&&
 ['card','spell'].includes(requestedAdv.phase)){
  id=requestedAdv.id;mode=requestedAdv.phase;
}
const activeSlot=slots.includes(fromDaily)?fromDaily:(!openLibrary&&!fromDaily&&reviewId===null&&pinnedAdv?.lane===lane&&slots.includes(pinnedAdv.slot)?pinnedAdv.slot:null);
if(!blocked&&focusBook&&reviewId===null&&!fromDaily&&!openSchedule&&params.get('notebook')!=='1'&&!(pinnedAdv?.lane===lane&&(slots.includes(pinnedAdv.slot)&&p[pinnedAdv.slot]||pinnedAdv.slot==='browse'&&pinnedAdv.phase==='spell'))&&restoreBook()){}
else if(!blocked&&params.get('notebook')==='1')notebook();
else if(!blocked&&openSchedule)review();
else if(!blocked&&activeSlot&&p[activeSlot])resume(activeSlot);
else if(reviewId===null||!/^\d{1,4}$/.test(reviewId)||!transfer(Number(reviewId),retryRequest)){
  draw(!!(requestedAdv?.lane===lane&&requestedAdv.slot==='browse'&&requestedAdv.id===id&&requestedAdv.phase==='spell'));
  if(!blocked&&(reviewId!==null||fromDaily))say('上次练习已结束或记录已变动，可以从当前词卡继续。');
  if(!blocked&&focusBook&&reviewId===null&&!fromDaily){
    if(openLibrary){if(mode!=='card'){mode='card';draw()}showList(true)}
    else if(!requestedAdv&&!params.has('view'))focusBookLanding();
  }
}
})();
