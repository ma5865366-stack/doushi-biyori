/* Grammar practice word banks. Reads no learning history, mutates no app records. */
globalThis.GrammarWordBank = (() => {
  'use strict';
  function unpack(s,n){const a=atob(s),b=new Uint8Array(n);let i=0,j=0;while(i<a.length){const f=a.charCodeAt(i++);if(f<128){for(let z=f+1;z;z--)b[j++]=a.charCodeAt(i++);}else{const o=a.charCodeAt(i++)*256+a.charCodeAt(i++);if(!o||o>j)throw Error('invalid practice packet');for(let z=f-125;z;z--){b[j]=b[j-o];j++;}}}if(j!==n)throw Error('invalid practice length');return JSON.parse(new TextDecoder().decode(b));}
  const records = unpack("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",15827);
  const id = s => typeof s === 'string' && /^[A-Za-z0-9_.:-]+$/.test(s) ? s : ''
  const word = (word,kana,zh,pos) => Object.freeze({word,kana,zh,pos})
  const hira = s => s.replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96))
  // Stable order across reloads. Rotate if the seeded shuffle happened to keep
  // the source order, so the cards never reveal Japanese word order.
  function shuffled(key,input){
    const a = []
    const seen = new Set()
    if(!Array.isArray(input))return a
    for(const item of input){
      if(!item||!['word','kana','zh','pos'].every(k=>typeof item[k]==='string'&&item[k].trim()))continue
      const k=item.word+'|'+item.kana
      if(seen.has(k))continue
      seen.add(k); a.push(word(item.word,hira(item.kana),item.zh,item.pos))
    }
    const origin=a.slice()
    let n=2166136261
    for(const c of String(key)) n=Math.imul(n^c.charCodeAt(0),16777619)
    n=n>>>0||1
    for(let i=a.length-1;i>0;i--){
      n^=n<<13; n^=n>>>17; n^=n<<5
      const j=(n>>>0)%(i+1)
      ;[a[i],a[j]]=[a[j],a[i]]
    }
    if(a.length>1&&a.every((v,i)=>v===origin[i]))a.push(a.shift())
    return a
  }
  const bank = new Map(records.map(([key,prompt,words,answers,note])=>[key,Object.freeze({key,prompt,words:Object.freeze(shuffled(key,words.map(v=>word(...v)))),answers:Object.freeze(answers),note})]))
  const get = key => bank.get(id(key)) || null
  const kinds=['名词','五段动词','一段动词','不规则动词','い形容词','な形容词','副词','接续词','连体词','请求表达']
  const pronoun = /^(これ|それ|あれ|どれ|ここ|そこ|あそこ|どこ|こちら|そちら|あちら|どちら|誰|何)$/
  const determiner = /^(この|その|あの|どの|こんな|そんな|あんな|どんな)$/
  const counter = /^[一二三四五六七八九十百千万何\d]+(?:つ|人|冊|回|円|日|時間|時|分|週間|日間|秒|歳)$/
  const demonstratives={この:'这个',その:'那个',あの:'那个',どの:'哪个'}
  const dictionaryOverrides = {
    '一緒に': ['一緒','いっしょ','一起','名词'],
    'お待ちください': ['待つ','まつ','等待','五段动词'],
    'ご確認ください': ['確認する','かくにんする','确认','サ变动词'],
    'お帰りになる': ['帰る','かえる','回去','五段动词'],
    'ご利用になる': ['利用する','りようする','使用','サ变动词'],
    'お届けします': ['届ける','とどける','送达','一段动词'],
    'ご案内します': ['案内する','あんないする','引导','サ变动词'],
    'ございます': ['ある','ある','有；在','五段动词'],
    'いくら': ['いくら','いくら','多少钱','副词'],
    'いくつ': ['いくつ','いくつ','几个','数量词']
  }
  const structural=/^(?:私|わたし|わたくし|ください|です|でした|だ|だった|ます|ません|ませんでした|は|が|を|に|へ|と|で|の|か|や|も|から|まで|[。、！？!?.,]+)$/
  // Legacy prompts already have independently structured dictionary-form
  // lexemes w/k/m/c. Never infer a dictionary form from t.x, t.p, t.y or e.ja.
  function forLegacy(e){
    if(!e||!id(e.id)||!Number.isInteger(e.i)||!Array.isArray(e.ts))return []
    const out=[]
    for(const t of e.ts) {
      if(!t||typeof t.w!=='string'||typeof t.k!=='string'||typeof t.m!=='string'||!t.w||!t.k||!t.m||structural.test(t.w))continue
      if(Object.hasOwn(dictionaryOverrides,t.w)){out.push(word(...dictionaryOverrides[t.w]));continue}
      const d=t.w.slice(0,2)
      if(Object.hasOwn(demonstratives,d)&&t.w.length>2&&t.k.startsWith(d)&&t.m.length>2){
        // e.g. この図書館 is a determiner and a noun, not one dictionary entry.
        out.push(word(d,d,demonstratives[d],'连体词'),word(t.w.slice(2),t.k.slice(2),t.m.slice(2),'名词'))
        continue
      }
      const pos=pronoun.test(t.w)?'代词':determiner.test(t.w)?'连体词':counter.test(t.w)?'数量词':
        t.c===3?(t.w==='来る'?'カ变动词':'サ变动词'):kinds[t.c]
      const zh=t.w==='高い'&&e.ts.some(v=>v?.w==='背')?'高（个子）':t.m
      if(pos)out.push(word(t.w,t.k,zh,pos))
    }
    return shuffled('legacy:'+e.id+':'+e.i,out)
  }
  function html(words,esc){
    if(!words.length)return ''
    const e=typeof esc==='function'?esc:s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])
    return '<ul class="grammar-wordbank">'+words.map(v=>'<li><span class="grammar-wordbank-kana" lang="ja">'+e(v.kana)+'</span><b lang="ja">'+e(v.word)+'</b><small>'+e(v.zh)+' · '+e(v.pos)+'</small></li>').join('')+'</ul>'
  }
  return Object.freeze({get,forLegacy,shuffled,html,keys:()=>Array.from(bank.keys())})
})()
