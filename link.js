const Linker=(()=>{
const key='biyori.union.1',n5='biyori.n5.daily.v1',today=()=>new Date().toLocaleDateString('sv-SE'),read=(k,def={})=>JSON.parse(localStorage.getItem(k)||'null')??def
function mix(n){
 let a=Array.from({length:n},(_,i)=>i),seed=295127
 for(let i=n-1;i>0;i--){seed=seed*16807%2147483647;let j=seed%(i+1);[a[i],a[j]]=[a[j],a[i]]}
 return a
}
function stats(){
 const d=today(),g=read(key),p=read(n5),vs=Object.entries(g.v||{}).filter(([id])=>id.startsWith('b')).map(([,v])=>v),gs=Object.values(g.g||{}),s=g.s||{}
 const linked=typeof Study==='undefined'||!Study.linked?{cards:[],due:[]}:Study.linked(g,d,false)
 const ids=(obj,pred)=>Object.entries(obj||{}).filter(([,x])=>pred(x)).map(([id])=>+id)
 const distinct=(a,b)=>new Set([...a,...b.map(x=>x.id)]).size
 const new5=distinct(ids(read('biyori.n5.v1'),x=>x.date===d),linked.cards.filter(x=>x.born===d))
 const due5=ids(p.cards,x=>x.born<d&&(!x.due||x.due<=d)),reviewed=x=>x.last===d&&x.born&&x.born<d
 let due=a=>a.filter(x=>x.due&&x.due<=d).length,done=a=>a.filter(x=>x.born===d||x.date===d).length
 const used=[...vs,...gs].filter(reviewed).length+distinct(ids(p.cards,reviewed),linked.cards.filter(reviewed))
 return {remain:Math.max(0,(s.cap||150)-used),used,words:new5+done(vs),newG:done(gs),dueG:due(gs),dueV:due(vs)+distinct(due5,linked.due),due5:due5.length,goal:p.goal||29,goalG:s.newG||3,goalV:s.newV||15,weak:gs.filter(x=>x.fail).length}
}
function home(){
 try{let a=stats();return '<section style="margin:14px 0;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><a class="nycourse" style="flex:1 1 245px;margin:0;background:#eeeaff;color:#6435ba" href="bunpo.html"><b style="color:inherit">语法 · N5 / N4</b><span>今日 '+a.newG+' / '+a.goalG+'　待复习 '+a.dueG+'</span></a><a class="nycourse" style="flex:1 1 245px;margin:0" href="bunpo.html#four"><b>N4 进阶词库</b><span>637 词 · 乱序学习</span></a><a style="color:#2766bf;padding:8px" href="bunpo.html#today">今日任务 · 新词 '+a.words+'　待复习 '+a.dueV+'　薄弱语法 '+a.weak+'</a></section>'}catch{return '<a href="bunpo.html">语法与 N4 词库</a>'}
}
setInterval(()=>{if(!document.hidden)try{const t=read('biyori.minutes.1'),d=today();t[d]=(t[d]||0)+15;localStorage.setItem('biyori.minutes.1',JSON.stringify(t))}catch{}},15000)
return {key,n5,read,stats,home,mix,today}
})()
