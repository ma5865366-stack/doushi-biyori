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
   const {born,familiar,s,q,hint,n,ef,gap,due,last,pending,legacyPractice}=cards[i]
   if(!date(born)||![s,q].every(v=>[0,1,2,3,4].includes(v))||
     !Number.isInteger(n)||n<0||n>100000||!Number.isFinite(ef)||ef<1.3||ef>4||
     !Number.isInteger(gap)||gap<0||gap>365||!(due===''||date(due))||!(last===''||date(last)))throw Error('复习记录错误')
   out.cards[i]={born,familiar:!!familiar,s,q,hint:!!hint,n,ef,gap,due,last}
   if(legacyPractice!==undefined){
    if(legacyPractice!==true||s!==3&&q!==3)throw Error('N5 相近复练状态无效')
    out.cards[i].legacyPractice=true
   }
   if(pending!==undefined){
    if(!pending||typeof pending!=='object'||Array.isArray(pending)||due||!Object.keys(pending).length||
      !Object.entries(pending).every(([k,r])=>['s','q'].includes(k)&&cards[i][k]===2&&window.BiyoriEvidence?.n5PendingOK(i,k,r)))
     throw Error('N5 复习原题编号无效')
    out.cards[i].pending=Object.fromEntries(Object.entries(pending).map(([k,r])=>[k,{task:r.task,at:r.at}]))
   }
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
  x.due='';x.s=x.q=0;x.hint=false;delete x.pending;delete x.legacyPractice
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
  if(x.pending){
   delete x.pending[k]
   if(!Object.keys(x.pending).length)delete x.pending
  }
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
 // N5 搭配与语法 has a separate single-task schedule in the shared
 // course. Never copy its answers into the two-task daily cards (or vice
 // versa). Return only canonical IDs, validated calendar days and enums.
 function linked(plan,day,history=true){
  const valid=id=>typeof id==='string'&&/^a(?:0|[1-9]\d{0,2})$/.test(id)&&index(+id.slice(1))
  const cards=[],due=[],latest=new Map(),tickets=new Map()
  if(history&&Array.isArray(plan?.log))for(const e of plan.log){
   if(e?.mode!=='词汇'||!valid(e.id)||!['spelling','dictation'].includes(e.phase)||typeof e.ok!=='boolean'||
      !Number.isSafeInteger(e.time)||e.time<Date.UTC(2015,0,1)||e.time>Date.now()+60000||e.d>day||!date(e.d)||
      e.time-Date.parse(e.d)<-14*3600000||e.time-Date.parse(e.d)>36*3600000)continue
   const key=e.id+'/'+e.phase
   if(!latest.has(e.id)||e.time>=latest.get(e.id).time)latest.set(e.id,e)
   if(!tickets.has(key)||e.time>=tickets.get(key).time)tickets.set(key,e)
  }
  const pending=[...tickets.values()].filter(e=>!e.ok).sort((a,b)=>b.time-a.time)
    .map(e=>({id:+e.id.slice(1),phase:e.phase}))
  const retry=new Map(pending.map(e=>[e.id,e.phase]))
  if(plan?.v&&typeof plan.v==='object'&&!Array.isArray(plan.v))for(const [key,c] of Object.entries(plan.v)){
   if(!valid(key)||!c||!date(c.due))continue
   const id=+key.slice(1),rec={id,dueAt:c.due,born:date(c.born)?c.born:'',last:date(c.last)?c.last:''}
   cards.push(rec)
   if(c.due<=day)due.push({id,dueAt:c.due,kind:'word',level:'N5',source:'n5-course-calendar',
     lastAt:latest.get(key)?.time||0,phase:retry.get(id)||latest.get(key)?.phase||'spelling'})
  }
  due.sort((a,b)=>a.dueAt.localeCompare(b.dueAt)||b.lastAt-a.lastAt||String(a.id).localeCompare(String(b.id)))
  return {cards,due,pending}
 }
 // A strictly longer, shared history can advance its own review card.
 // Different branches, ambiguous dates or a stale export keep local state.
 function linkedExtensions(local,incoming){
  const histories=plan=>{
   const by=new Map()
   for(const e of plan.log){
    const id=e.mode==='词汇'?e.id:e.err
    if(typeof id!=='string'||!/^a(?:0|[1-9]\d{0,2})$/.test(id)||!index(+id.slice(1)))continue
    if(!by.has(id))by.set(id,[])
    by.get(id).push(e)
   }
   return by
  }
  const added={},next=histories(incoming),same=e=>JSON.stringify({...e,fixed:undefined})
  for(const [id,old] of histories(local)){
   const rows=next.get(id),x=local.v[id],y=incoming.v[id]
   if(!x||!y||!rows||old.length>=rows.length||!date(x.born)||x.born!==y.born||
      x.last!==old.at(-1).d||y.last!==rows.at(-1).d||!Number.isInteger(x.n)||!(x.n>=0)||
      !old.every((e,i)=>same(e)===same(rows[i])&&(!e.fixed||e.fixed===rows[i].fixed))||
      !rows.every((e,i)=>e.mode==='词汇'&&['spelling','dictation'].includes(e.phase)&&typeof e.ok==='boolean'&&
       date(e.d)&&Number.isSafeInteger(e.time)&&e.time<=Date.now()+60000&&e.time-Date.parse(e.d)>=-14*3600000&&
       e.time-Date.parse(e.d)<=36*3600000&&(!i||e.time>rows[i-1].time&&e.d>=rows[i-1].d)))continue
   // Recompute the suffix from our local state; never take a foreign
   // card by itself or transfer an unrelated field from a backup.
   const card={...x}
   for(const e of rows.slice(old.length)){
    card.n=!e.ok?0:card.last===e.d?Math.max(1,card.n):card.n+1
    card.fail=e.ok?0:(card.fail||0)+1
    if(!e.ok)card.miss=true
    else if(card.n>=3)delete card.miss
    card.last=e.d
   }
   const gap=incoming.s?.gap?.[Math.min(4,Math.max(0,card.n-1))]
   if(!Number.isInteger(gap)||gap<1||gap>365)continue
   card.due=plus(card.last,gap)
   if(['n','fail','miss','last','due'].every(k=>card[k]===y[k]))added[id]=card
  }
  return added
 }
 return {plus,goal,empty,load,sync,lists,next,score,missed,flag,linked,linkedExtensions}
})()
