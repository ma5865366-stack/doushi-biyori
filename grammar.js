const classNames=['','五段动词','一段动词','不规则动词']
const formNames=['ます形','て形','ない形','た形','なかった形','意志形','ば形','可能形','被动形','使役形']
const uses=['礼貌地叙述现在、习惯或将来的动作','连接动作，或接「ください」表示请求','普通体的非过去否定','普通体的过去或完成','普通体的过去否定','表示意愿或邀请','表示假设条件','表示有能力做某事，或条件允许','表示受到某一动作的影响','表示让、叫或允许别人做某事']
const rows={う:'いわえおって',く:'きかけこいて',ぐ:'ぎがげごいで',す:'しさせそして',つ:'ちたてとって',ぬ:'になねのんで',ぶ:'びばべぼんで',む:'みまめもんで',る:'りられろって'}
function forms(o,kana=false){
 const w=kana?o.k:o.w, last=w.slice(-1), b=w.slice(0,-1),s=w.slice(0,-2)
 if(o.c===3){
 if(o.w==='来る')return (kana?'きます きて こない きた こなかった こよう くれば こられる こられる こさせる':'来ます 来て 来ない 来た 来なかった 来よう 来れば 来られる 来られる 来させる').split(' ')
 return 'します して しない した しなかった しよう すれば できる される させる'.split(' ').map(t=>s+t)
 }
 if(o.c===2)return 'ます て ない た なかった よう れば られる られる させる'.split(' ').map(t=>b+t)
 const r=rows[last],t=o.w==='行く'?'って':r.slice(4),n=o.w==='ある'?'':b+r[1]
 return [b+r[0]+'ます',b+t,n+'ない',b+t[0]+(t[1]==='て'?'た':'だ'),n+'なかった',b+r[3]+'う',b+r[2]+'ば',b+r[2]+'る',b+r[1]+'れる',b+r[1]+'せる']
}
function allowed(o){
 let a=formNames.map((_,i)=>i)
 if(['ある','いる','死ぬ','始まる','決まる','閉まる','開く','変わる','増える','減る','続く','下がる','役立つ','含む','間に合う','知る','遅れる','上がる','慣れる','止まる'].includes(o.w))a=a.filter(i=>i<5||i===6)
 if(['思う','休む','住む','話す'].includes(o.w)) a=a.filter(i=>i!==8||o.w==='話す')
 return a
}
function rule(o,i){
 const f=forms(o,true)[i],l=o.k.slice(-1)
 if(o.c===3)return o.w==='来る'?'「来る」是カ变动词。这里「来」读作「'+f[0]+'」，整词读作「'+f+'」。':'サ变动词，把「する」换成「'+f.slice(o.k.length-2)+'」'+(o.k.length>2?'，前面的名词保留。':'。')
 if(o.c===2)return '一段动词，去掉词尾「る」，再加「'+f.slice(o.k.length-1)+'」。'+([7,8].includes(i)?'可能形和被动形相同，要根据上下文区分。':'')
 if(o.w==='ある'&&[2,4].includes(i))return '「ある」的否定是特例，直接变成「ない」'+(i===4?'，过去否定是「なかった」。':'。')
 if(o.w==='行く'&&[1,3].includes(i))return '「行く」是特例，词尾「く」变成「'+f.slice(-2)+'」，这里用促音「っ」。'
 const end=f.slice(o.k.length-1)
 if([1,3].includes(i))return '五段动词，以「'+({'う':'う・つ・る','つ':'う・つ・る','る':'う・つ・る','ぬ':'ぬ・ぶ・む','ぶ':'ぬ・ぶ・む','む':'ぬ・ぶ・む'}[l]||l)+'」结尾时，词尾换成「'+end+'」。'
 return '五段动词，把「'+l+'」换成'+['い','','あ','','あ','お','え','え','あ','あ'][i]+'段的「'+end[0]+'」，再加「'+end.slice(1)+'」。'
}
// Conversions are restricted to counter expressions used in the grammar bank.
function numericCounter(s){
 return s.replace(/^([一二三四五六七八九])(十)?(?=回|冊|人|時|分|日中|週間|つ)/,(_,d,t)=>String('〇一二三四五六七八九'.indexOf(d))+(t?'0':''))
}
const rubyRE=/([一-龥々ヶ]+)\[([^\]]+)\]/g
const plain=s=>s.replace(rubyRE,'$1').replace(/[*/]/g,'')
const reading=s=>s.replace(rubyRE,'$2').replace(/[*/]/g,'')
const jp=s=>s.replace(/[*/]/g,'').replace(rubyRE,'<ruby>$1<rt>$2</rt></ruby>')
const ordered=o=>o.ex.split('/').map(plain)
const shuffle=a=>{let b=[...a];for(let i=b.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[b[j],b[i]]=[b[i],b[j]]}return b}
