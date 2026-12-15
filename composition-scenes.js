/* Choose new scenes from a user's local vocabulary context without modifying vocabulary. */
(function(root){
 'use strict';
 function read(storage,key){try{const item=JSON.parse(storage.getItem(key));return item&&typeof item==='object'?item:{}}catch{return {}}}
 const list=a=>Array.isArray(a)?a:[];
 const pos=n=>Number.isInteger(n)&&n>=0;
 const groupSize=(n,fallback)=>Number.isInteger(n)&&n>=1&&n<=673?n:fallback;
 function mix(n){
  const a=Array.from({length:n},(_,i)=>i);let seed=295127;
  for(let i=n-1;i>0;i--){seed=seed*16807%2147483647;const j=seed%(i+1);[a[i],a[j]]=[a[j],a[i]]}
  return a;
 }
 function n4id(s){return typeof s==='string'&&/^b\d+$/.test(s)?Number(s.slice(1)):-1}
 function context(level,storage,decks){
  const recent=new Set(),near=new Set(),num=Number(level?.[1]);
  const add=(where,deck,ids)=>{for(const i of list(ids).slice(0,100))if(pos(i)&&typeof deck[i]==='string')where.add(deck[i])};
  function adjacent(order,anchor,size,finished,deck,hasActive){
   const i=order.indexOf(anchor);
   if(i>=0){
    if(!hasActive)add(recent,deck,order.slice(i,i+size));
    add(near,deck,order.slice(i+(hasActive?1:size)).filter(j=>!finished.has(j)&&!recent.has(deck[j])).slice(0,size));
   }else add(near,deck,order.filter(j=>!finished.has(j)).slice(0,size));
  }
  if(!decks||!Number.isInteger(num)||num<2||num>5)return {recent,near};
  if(num===5){
   const data=read(storage,'biyori.n5.groups.v1'),deck=decks.n5;
   const active=list(data.active?.ids).filter(i=>pos(i)&&i<deck.length),size=groupSize(data.size,10);
   add(recent,deck,active);
   const order=data.active?.pick?deck.map((_,i)=>i):mix(deck.length);
   const browse=read(storage,'n5.plan.v2').pos?.id;
   adjacent(order,active.at(-1)??browse,size,new Set(list(data.done)),deck,active.length>0);
  }else if(num===4){
   const db=read(storage,'biyori.union.1'),deck=decks.n4;
   const active=list(db.n4Group?.ids).map(n4id).filter(i=>pos(i)&&i<deck.length),size=groupSize(db.n4Size,10);
   add(recent,deck,active);
   adjacent(mix(deck.length),active.at(-1),size,new Set(list(db.n4Done).map(n4id)),deck,active.length>0);
  }else{
   const db=read(storage,'biyori.advanced.v1'),deck=decks.advanced.map(r=>r[0]);
   const order=decks.advanced.flatMap((r,i)=>r[1]===num?[i]:[]);
   const valid=new Set(order),lane=db.lanes?.['n'+num]??{};
   const active=list(lane.active?.ids).filter(i=>valid.has(i)),size=groupSize(lane.size,10);
   add(recent,deck,active);
   const completed=new Set(Object.keys(db.cards??{}).map(Number));
   adjacent(order,active.at(-1)??lane.last,size,completed,deck,active.length>0);
  }
  return {recent,near};
 }
 const hash=s=>{let n=2166136261;for(const c of s)n=Math.imul(n^c.charCodeAt(0),16777619);return n>>>0};
 const wordArray=v=>Array.isArray(v)&&v.length>=4&&v.slice(0,3).every(x=>typeof x==='string'&&x.trim())&&Number.isInteger(v[3])&&v[3]>=2&&v[3]<=5;
 function sceneOK(scene,level){
  const n=Number(level?.[1]);
  return Boolean(Array.isArray(scene)&&scene.length===3&&typeof scene[0]==='string'&&scene[0].trim()&&
   typeof scene[1]==='string'&&scene[1].trim()&&Array.isArray(scene[2])&&scene[2].length>0&&scene[2].length<=20&&scene[2].every(w=>wordArray(w)&&w[3]>=n));
 }
 function shuffle(words,seed){
  const out=words.slice();let s=hash(seed)||1;
  for(let i=out.length-1;i>0;i--){s^=s<<13;s^=s>>>17;s^=s<<5;const j=(s>>>0)%(i+1);[out[i],out[j]]=[out[j],out[i]]}
  if(out.length>1&&out.every((x,i)=>x===words[i]))out.push(out.shift());
  return out;
 }
 function freezeRows(rows,level,storage,data=root.BiyoriCompositionData){
  if(!data?.byId||!data?.decks)return null;
  try{
   const {recent,near}=context(level,storage,data.decks),out=Object.create(null);
   const lowerRecent=new Set();
   for(let lower=Number(level[1])+1;lower<=5;lower++)for(const word of context('N'+lower,storage,data.decks).recent)lowerRecent.add(word);
   for(const row of rows){
    const candidates=Object.hasOwn(data.byId,row.id)?data.byId[row.id]:[];
    let best=null,bestScore=-Infinity;
    for(const [i,scene] of list(candidates).entries()){
     if(!sceneOK(scene,level))continue;
     const hits=scene[2].reduce((n,w)=>n+(recent.has(w[0])?8:near.has(w[0])?4:lowerRecent.has(w[0])?1:0),0);
     const score=hits+(hash(row.id+':'+i)%100)/1000;
     if(score>bestScore){bestScore=score;best=scene}
    }
    if(best)out[row.id]=[best[0],best[1],shuffle(best[2],row.id+':'+best[1]).map(w=>w.slice())];
   }
   return out;
  }catch{return null}
 }
 function restore(scene,level){
  if(!sceneOK(scene,level))return null;
  return {prompt:scene[0],refs:[scene[1]],words:scene[2].map(([word,kana,zh,_level,pos])=>({word,kana,zh,pos})),kind:'guided',freshScene:true};
 }
 const api={context,freezeRows,restore};
 if(typeof module==='object'&&module.exports)module.exports=api;else root.BiyoriCompose=api;
})(typeof window==='object'?window:globalThis);
