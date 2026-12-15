// N5 only. Calendar arithmetic uses local date keys, never elapsed hours.
// Adapted from Wozniak's SM-2: https://super-memory.org/english/ol/sm2.htm
// Each word owns one unfinished attempt or a future review. A retry never
// becomes a fresh success just because it was answered correctly later today.
const Study=(()=>{
 function plus(day,days){
  const d=new Date(day+'T12:00:00Z')
  d.setUTCDate(d.getUTCDate()+days)
  return isNaN(d.getTime())?day:d.toISOString().slice(0,10)
 }
 const empty=()=>({goal:29,order:[],cards:{}})
 const index=i=>Number.isInteger(i)&&i>=0&&i<673
 const date=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&plus(d,0)===d&&d>='1900-01-01'&&d<'9999-01-01'
 const goal=n=>Number.isInteger(n)&&n>=1&&n<=673
 function load(raw){
  if(!raw)return empty()
  const {goal:g,order,cards}=raw
  if(!goal(g)||!Array.isArray(order)||order.length>673||!order.every(index)||new Set(order).size!==order.length||
    !cards||Object.keys(cards).length!==order.length)throw Error('计划数据不完整')
  const out=empty();out.goal=g;out.order=order.slice()
  for(const i of order){
   const {born,familiar,s,q,hint,n,ef,gap,due,last}=cards[i]
   if(!date(born)||![s,q].every(v=>[0,1,2,3,4].includes(v))||
     !Number.isInteger(n)||n<0||n>100000||!Number.isFinite(ef)||ef<1.3||ef>4||
     !Number.isInteger(gap)||gap<0||gap>365||!(due===''||date(due))||!(last===''||date(last)))throw Error('复习记录错误')
   out.cards[i]={born,familiar:!!familiar,s,q,hint:!!hint,n,ef,gap,due,last}
  }
  return out
 }
 function sync(p,record,day){
  p.order=p.order.filter(i=>{
   if(record[i]?.date===p.cards[i].born)return true
   delete p.cards[i];return false
  })
  for(const [key,r] of Object.entries(record)){
   const i=+key
   if(p.cards[i])continue
   const familiar=r.s===1,prior=r.date<day
   p.order.push(i)
   p.cards[i]={born:r.date,familiar,s:0,q:0,hint:false,n:prior&&familiar?2:0,ef:2.5,
     gap:prior?(familiar?6:1):0,due:prior?plus(r.date,familiar?6:1):'',last:prior?r.date:''}
  }
 }
 function lists(p,day){
  const fresh=[],due=[],future=[]
  for(const i of p.order){
   const x=p.cards[i]
   if(x.born===day)fresh.push(i)
   else if(!x.due||x.due<=day)due.push(i)
   if(x.due>day)future.push(i)
  }
  const byDate=(a,b)=>p.cards[a].due.localeCompare(p.cards[b].due)
  due.sort(byDate);future.sort(byDate)
  const goal=Math.min(p.goal,673-p.order.length+fresh.length)
  return {fresh,due,future,goal}
 }
 // 0 untested, 1 independent pass, 2 retry, 3 corrected, 4 omitted for mature cards.
 function prepare(x,day){
  if(!x.due||x.due>day)return
  x.due='';x.s=x.q=0;x.hint=false
  if(x.n>=2)x[x.n%2?'s':'q']=4
 }
 function next(p,ids,day){
  for(const i of ids)prepare(p.cards[i],day)
  for(const v of [0,2])for(const k of ['s','q']){
   const i=ids.find(i=>!p.cards[i].due&&p.cards[i][k]===v)
   if(i!==undefined)return {i,k,retry:v===2}
  }
  return null
 }
 const missed=x=>[x.s,x.q].some(v=>v===2||v===3)
 function score(x,k,ok,day){
  if(x.due||![0,2].includes(x[k]))return
  x[k]=ok?(x[k]===2?3:1):2
  if(!ok)return
  if(![x.s,x.q].every(v=>[1,3,4].includes(v)))return
  const grade=missed(x)?2:x.hint?3:x.familiar?5:4
  // Two unaided tasks plus self-rating "known" let a new word skip the one-day interval.
  x.n=grade<3?0:grade===3?1:(!x.last&&grade===5?2:x.n+1)
  x.gap=x.n<=1?1:x.n===2?6:Math.min(365,Math.ceil(x.gap*x.ef))
  x.ef=Math.max(1.3,Math.min(4,Math.round((x.ef+0.1-(5-grade)*(.08+(5-grade)*.02))*100)/100))
  x.due=plus(day,x.gap);x.last=day;x.familiar=grade>=4
 }
 function flag(x,day){
  if(!x)return
  x.familiar=false
  if(!x.due)return
  x.n=0;x.gap=1
  if(x.due>day)x.due=plus(day,1)
 }
 return {plus,goal,empty,load,sync,lists,next,score,missed,flag}
})()
