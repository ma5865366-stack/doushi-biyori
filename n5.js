const $=id=>document.getElementById(id),all=Linker.mix(bank.length),key='biyori.n5.v1',today=()=>new Date().toLocaleDateString('sv-SE')
let record={},g=0,mode=0,filter=0,id=0,undo=[],locked=false,volatile=false
function validRecord(obj){
 return !!obj && typeof obj==='object' && !Array.isArray(obj) && Object.entries(obj).every(([k,v])=>
   String(+k)===k && all.includes(+k) && v && [1,2].includes(v.s) &&
   typeof v.date==='string' && /^\d{4}-\d{2}-\d{2}$/.test(v.date))
}
function readRecord(raw=localStorage.getItem(key)){
 const x=JSON.parse(raw??'{}')
 if(!validRecord(x))throw Error('无法读取进度')
 return x
}
try{record=readRecord()}catch{volatile=true}
const state=i=>record[i]?.s||0,groupOf=i=>Math.floor(i/40)+1,labels=['未筛','已会','待复习']
const sameCard=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const writeNotice=(e,host=$('tips'))=>{host.textContent=/^(当前浏览器|学习记录|未能保存|这张词卡)/.test(e.message)?e.message:
 '无法安全读取或保存学习记录，本次未推进。原记录没有覆盖。'}
let working=false
async function shelfWrite(action,after,host=$('tips')){
 if(working)return
 working=true
 try{
  const saved=await BiyoriStudyWrite.transaction(action)
  if(saved){record=saved.record;N5Daily?.accept(saved.daily);saved.report?.();return after(saved)}
 }catch(e){writeNotice(e,host)}
 finally{working=false}
}
function stageMark(tx,n,s,attempt){
 const record=readRecord(tx.read(key)),daily=N5Daily.fromTx(tx,record),old=record[n],oldDaily=daily.cards[n]&&{...daily.cards[n]}
 if(old?.s!==s){
  record[n]={s,date:old?.date||today()}
  N5Daily.changeMark(daily,record,n,s)
  tx.set(key,record);N5Daily.stage(tx,daily)
 }
 const next=record[n],nextDaily=daily.cards[n]
 const receipt=old?.s!==s?{n,old,oldDaily,next,nextDaily,...attempt}:null
 return {record,daily,receipt}
}
async function markAndAdvance(s){
 const n=id,anchor=$('known'),ctx={group:g,filt:filter,visited:round.slice()}
 if(locked)return advance()
 await shelfWrite(tx=>anchor.isConnected?stageMark(tx,n,s,ctx):null,saved=>{
  if(saved.receipt)undo.push(saved.receipt)
  if(anchor.isConnected)advance();else stats()
 })
}
function pool(){return all.filter(i=>(!g||groupOf(i)===g)&&(!filter||state(i)===filter-1))}
function first(){const a=pool();return (filter?a[0]:a.find(i=>!state(i))??a.find(i=>state(i)===2)??a[0])??-1}
let prefs={ruby:true,trans:false,auto:false,autoWord:true,autoExample:true,rate:1,sentenceRate:.9},memo={},timer,errTimer,round=[],pending,assisted=false,playSerial=0
// The position moves on Next/Previous/filter changes. Hints belong to the word,
// not to that cursor. Keep only today's IDs; a later review starts clean.
const planKey='n5.plan.v2',spellHints=new Set(),spellPrompts=new Set()
let spellDay=today()
function readPlan(){
 const raw=localStorage.getItem(planKey);if(raw===null)return {}
 const x=JSON.parse(raw)
 if(!x||typeof x!=='object'||Array.isArray(x)||['prefs','pos'].some(k=>k in x&&(!x[k]||typeof x[k]!=='object'||Array.isArray(x[k]))))throw Error('无法读取 N5 位置')
 return x
}
function mergeSpellDay(x){
 const day=today()
 if(spellDay!==day){spellDay=day;spellHints.clear();spellPrompts.clear()}
 if(!x||x.spellDay&&x.spellDay!==day)return
 if(x.spellingAid===true&&all.includes(x.id))spellHints.add(x.id) // legacy active prompt
 for(const [ids,set] of [[x.spellHints,spellHints],[x.spellPrompts,spellPrompts]]){
  if(Array.isArray(ids)&&ids.length<=bank.length)for(const n of ids)if(Number.isInteger(n)&&n>=0&&n<bank.length)set.add(n)
 }
}
function hasSpellHint(n){
 try{mergeSpellDay(readPlan().pos)}catch{volatile=true}
 return spellHints.has(n)
}
function markActiveSpellAid(n){
 if(!mode||id!==n||locked)return
 assisted=true;if($('known'))$('known').textContent='稍后重练'
 dropCard?.refresh?.()
}
function noteSpellHint(n){
 mergeSpellDay()
 spellHints.add(n)
 markActiveSpellAid(n)
 remember()
}
try{const x=readPlan();Object.assign(prefs,x.prefs);if(x.prefs?.sentenceRate==null&&prefs.rate===.65)prefs.sentenceRate=.65;memo=x.pos||{}}catch{volatile=true}
const sentenceRates=[1,.9,.8,.65]
if(![1,.8,.65].includes(prefs.rate))prefs.rate=1
if(!sentenceRates.includes(prefs.sentenceRate))prefs.sentenceRate=Math.min(.9,prefs.rate)
function position(){
 mergeSpellDay()
 return {g,mode,filter,id,round,spellDay,spellHints:[...spellHints],spellPrompts:[...spellPrompts],
  ...(mode&&!locked&&spellHints.has(id)?{spellingAid:true}:{})}
}
function remember(){
 try{mergeSpellDay(readPlan().pos);localStorage.setItem(planKey,JSON.stringify({prefs,pos:position()}))}catch{volatile=true}
}
const shelfDraftIdentity=n=>[g,n,filter,round.length]
function restore(x,passive=false){
 mergeSpellDay(x)
 g=Number.isInteger(x.g)&&x.g>=0&&x.g<18?x.g:0;mode=x.mode===1?1:0;filter=[1,2,3].includes(x.filter)?x.filter:0
 round=Array.isArray(x.round)?[...new Set(x.round.filter(n=>all.includes(n)&&(!g||groupOf(n)===g)))]:[]
 const available=pool()
 if(x.id===-1 && round.length && !available.some(i=>!round.includes(i)&&(filter||state(i)!==1)))return show(-1,false,passive)
 // A card may leave its old filter after a wrong answer. Keep its exact
 // unfinished draft. A legacy draft has no hint flag, so migrate only when
 // its validated token matches this word and its old position records aid.
 const draft=mode&&window.BiyoriResume?.hasDraft('n5-card',shelfDraftIdentity(x.id))
 const oldAid=x.spellingAid===true||Array.isArray(x.spellHints)&&x.spellHints.includes(x.id)
 const exactSpelling=mode&&all.includes(x.id)&&(!g||groupOf(x.id)===g)&&(draft||oldAid&&spellHints.has(x.id))
 if((available.includes(x.id)||exactSpelling)&&!round.includes(x.id))return show(x.id,!!draft&&oldAid,passive)
 const next=available.filter(i=>!round.includes(i))
 show((filter?next[0]:next.find(i=>!state(i))??next.find(i=>state(i)===2))??(round.length?-1:first()),false,passive)
}
function stats(){
 $('prev').disabled=$('next').disabled=id<0||pool().length===0
 const flag=document.querySelector('#stage .head span:last-child')
 if(flag && id>=0)flag.textContent=labels[state(id)]
 const done=all.filter(i=>state(i)===1).length,again=all.filter(i=>state(i)===2).length
 globalThis.N5Daily?.sync()
 $('stats').innerHTML=(g?'<b>全库</b>':'')+['已会 '+done,'待复习 '+again,'未筛 '+(673-done-again)].map((x,i)=>'<span style="--c:'+['#13b786','#f4ab41','#9eadc3'][i]+'">'+x+'</span>').join('')
 $('bar').style.width=done/6.73+'%';$('orange').style.width=again/6.73+'%';$('undo').disabled=!undo.length
 // Keep focus on the active filter while the word list is refreshed.
 if(!$('filters').childElementCount)$('filters').innerHTML=['全部','未筛','已会','待复习'].map((t,n)=>'<button data-f="'+n+'">'+t+'</button>').join('')
 for(const b of $('filters').children){
  const on=+b.dataset.f===filter
  b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))
 }
 $('group').value=g
 for(const b of $('modes').children){
  b.classList.toggle('active',+b.dataset.m===mode);b.setAttribute('aria-pressed',String(+b.dataset.m===mode))
 }
 list()
}
function list(){
 const q=Spelling.kana($('search').value.toLowerCase())
 const a=pool().filter(i=>!q||bank[i].slice(0,4).some(t=>Spelling.kana(t).includes(q)))
 $('count').textContent=(g?'第 '+g+' 组 · ':'')+a.length+' 词'
 $('rows').innerHTML=a.map(i=>'<button data-i="'+i+'" '+(id===i?'aria-current="true" ':'')+'class="'+(id===i?'sel ':'')+['','done','again'][state(i)]+'"><small>'+String(i+1).padStart(3,'0')+'</small><span lang="ja">'+(mode&&(!locked||i!==id)?bank[i][2]:bank[i][0])+'</span><small>'+labels[state(i)]+'</small></button>').join('')||'<p>当前没有匹配词条</p>'
}
const soundIcon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2"><path d="M3 9H7L13 4V20L7 15H3Z" fill="currentColor" stroke-linejoin="round"/><path d="M16 8Q20 12 16 16M19 5Q26 12 19 19"/></svg>'
// N5 card image manifests: authored illustrations precede curated Noto fallbacks.
const n5Drawn=new Set([0,1,2,3,4,5,7,8,9,10,11,12,14,17,21,22,23,35,36,39,47,55,59,61,68,71,76,94,95,106,109,116,117,127,129,133,144,147,152,153,168,176,177,184,186,187,190,191,193,194,195,196,212,215,217,218,227,237,238,240,244,248,252,253,265,266,267,269,277,278,284,285,286,289,292,293,294,300,301,306,310,324,325,326,327,328,329,348,350,353,355,357,370,371,377,378,390,396,399,404,410,411,419,438,439,442,445,450,451,454,455,458,466,467,480,482,484,485,486,487,488,490,495,496,501,502,504,512,513,515,516,521,525,529,530,537,540,586,595,596,597,601,602,604,607,617,626,630,635,636,639,640,641,646,647,648,655,657,663,667,670])
const washes=["#e5f0fc","#eeeaf9","#e6f2e9","#fbece6","#faedd7"]
const n5ActionScenes=new Map([[37,"v2-n5-37-92887213ea22"],[101,"v2-n5-101-6789a1f36e2b"],[108,"v2-n5-108-66b7632db52c"],[132,"n5-132-r2"],[143,"v2-n5-143-b145d22bc7ba"],[221,"n5-221"],[387,"v2-n5-387-00793c58350e"],[588,"n5-588"],[669,"n5-669"],[475,"n5-475"],[262,"n5-262"],[535,"n5-535"],[575,"n5-575"],[0,"v2-n5-0-436038d65612"],[1,"v2-n5-1-3d759f6cc3dd"],[2,"v2-n5-2-507b8ffac911"],[3,"v2-n5-3-91c51a6ab83f"],[4,"v2-n5-4-570ceda4532b"],[5,"v2-n5-5-64295797260b"],[6,"v2-n5-6-e1184453f56b"],[7,"v2-n5-7-7fc3b8bac938"],[8,"v2-n5-8-3b7c97b35478"],[9,"v2-n5-9-9a4a64259a74"],[10,"v2-n5-10-36e7bb3d2709"],[11,"v2-n5-11-90b163e03c95"],[12,"v2-n5-12-5c9ec532c02d"],[13,"v2-n5-13-425c0e82ae4e"],[14,"v2-n5-14-9c944e42ca6e"],[15,"v2-n5-15-170d5f51f60f"],[16,"v2-n5-16-7c5eb11cac47"],[17,"v2-n5-17-1d97b9781d83"],[18,"v2-n5-18-0b2e4be8fc04"],[19,"v2-n5-19-761f21e17817"],[20,"v2-n5-20-0b3c1ca5a103"],[21,"v2-n5-21-d17cc5fdf872"],[22,"v2-n5-22-05fdb87027a6"],[23,"v2-n5-23-279a988c75cf"],[24,"v2-n5-24-9b7385f53755"],[25,"v2-n5-25-b8c8ed5bbeb5"],[26,"v2-n5-26-dc79c8b1d64d"],[27,"v2-n5-27-291a28a65981"],[28,"v2-n5-28-04454e00e78b"],[29,"v2-n5-29-0e4d546a00cc"],[30,"v2-n5-30-28a658300eca"],[31,"v2-n5-31-ca4b16b5079e"],[32,"v2-n5-32-ce624cd93025"],[33,"v2-n5-33-be378a0a4b2a"],[34,"v2-n5-34-d1e3e487a75a"],[35,"v2-n5-35-152c5809a316"],[36,"v2-n5-36-ad174d300cc8"],[38,"v2-n5-38-70dfab770a96"],[39,"v2-n5-39-55aa95a3ad2e"],[40,"v2-n5-40-2f1ef1dad4fb"],[41,"v2-n5-41-3c0890cfcda5"],[42,"v2-n5-42-fdd5ce46dea8"],[43,"v2-n5-43-d939e7d369df"],[44,"v2-n5-44-e3bdbc6ed971"],[45,"v2-n5-45-1742974e18fd"],[46,"v2-n5-46-59b0eac40016"],[47,"v2-n5-47-738300abee71"],[48,"v2-n5-48-547aa0180de7"],[49,"v2-n5-49-fa49bc5fcd58"],[50,"v2-n5-50-c6309d6b59bf"],[51,"v2-n5-51-206ddd1d8f15"],[52,"v2-n5-52-2321d6f5a5fc"],[53,"v2-n5-53-fa535ae14df3"],[54,"v2-n5-54-45990fde9506"],[55,"v2-n5-55-ff5392c78cf5"],[56,"v2-n5-56-f3a146c16fed"],[57,"v2-n5-57-1f7078930b29"],[58,"v2-n5-58-96401974715c"],[59,"v2-n5-59-8137547cad26"],[60,"v2-n5-60-000588c3166d"],[61,"v2-n5-61-5243431a33c3"],[62,"v2-n5-62-eb3455b6bfd9"],[63,"v2-n5-63-68afa5f0a974"],[64,"v2-n5-64-460a8ccc968b"],[65,"v2-n5-65-88ee1db031b7"],[66,"v2-n5-66-e05aae1ae876"],[67,"v2-n5-67-70513b32322a"],[68,"v2-n5-68-9602fc5295a8"],[69,"v2-n5-69-53e33191e501"],[70,"v2-n5-70-763231be7978"],[71,"v2-n5-71-93ad94e9a170"],[72,"v2-n5-72-f4ce1f000f91"],[73,"v2-n5-73-cf6b267c6fc3"],[74,"v2-n5-74-a1fa4c9f31c5"],[75,"v2-n5-75-5af82c24f0bd"],[76,"v2-n5-76-5a5df785e1c8"],[77,"v2-n5-77-50862d8fb76e"],[78,"v2-n5-78-ecea165c07b0"],[79,"v2-n5-79-211abb3cd29e"],[80,"v2-n5-80-0bf9aca04932"],[81,"v2-n5-81-a5229d40c237"],[82,"v2-n5-82-0c6a1b4d9517"],[83,"v2-n5-83-a9401473f192"],[84,"v2-n5-84-5a1e22367182"],[85,"v2-n5-85-966676189258"],[86,"v2-n5-86-9c8dbecc6138"],[87,"v2-n5-87-9db53bcf10e2"],[88,"v2-n5-88-ceaa5fd7d438"],[89,"v2-n5-89-f3a136080314"],[90,"v2-n5-90-ee38beac20fb"],[91,"v2-n5-91-dbe739b5bc5c"],[92,"v2-n5-92-589fff49bf8d"],[93,"v2-n5-93-2b93a99c4b79"],[94,"v2-n5-94-a90cb82f5632"],[95,"v2-n5-95-01e32e0b8c0a"],[96,"v2-n5-96-4aedd457324f"],[97,"v2-n5-97-03c3f67d246e"],[98,"v2-n5-98-dad6a6839ef7"],[99,"v2-n5-99-7be9f49feb13"],[100,"v2-n5-100-becba219499b"],[102,"v2-n5-102-8e85ddba43e5"],[103,"v2-n5-103-0aedda446dfa"],[104,"v2-n5-104-a2ba030174bc"],[105,"v2-n5-105-edf747ffa655"],[106,"v2-n5-106-04f436516d55"],[107,"v2-n5-107-96e5a760b83c"],[109,"v2-n5-109-6746f9ec4e4e"],[110,"v2-n5-110-5b6c92619a01"],[111,"v2-n5-111-83f19f6b1552"],[112,"v2-n5-112-1f46fd095a0b"],[113,"v2-n5-113-9d4a0902f52a"],[114,"v2-n5-114-4821fdcb6d53"],[115,"v2-n5-115-622e7137bdbf"],[116,"v2-n5-116-ab063ac55fc0"],[117,"v2-n5-117-f68a6b15a7a8"],[118,"v2-n5-118-4c95c36a109f"],[119,"v2-n5-119-7f97d3ecda19"],[120,"v2-n5-120-ca76e97da40f"],[121,"v2-n5-121-e7332ea90405"],[122,"v2-n5-122-a055e0f46c77"],[123,"v2-n5-123-e2500b7eecc1"],[124,"v2-n5-124-bd386170fcb6"],[125,"v2-n5-125-f63a8177055c"],[126,"v2-n5-126-497478e402da"],[127,"v2-n5-127-93721705f8f6"],[128,"v2-n5-128-6d9685bda879"],[129,"v2-n5-129-d08fba74a705"],[130,"v2-n5-130-b83aa7416ca7"],[131,"v2-n5-131-2ea4b7e0ad8e"],[133,"v2-n5-133-77ee3b9af203"],[134,"v2-n5-134-51bd520d2f73"],[135,"v2-n5-135-336377a8f597"],[136,"v2-n5-136-d497a3c97423"],[137,"v2-n5-137-d028cbd556ce"],[138,"v2-n5-138-03367e6a3e36"],[139,"v2-n5-139-de671aafe123"],[140,"v2-n5-140-2767cf842598"],[141,"v2-n5-141-fb5f56c1f47d"],[142,"v2-n5-142-5c7a506a9e4d"],[144,"v2-n5-144-7f04420ea961"],[145,"v2-n5-145-e3db2f17bada"],[146,"v2-n5-146-faa49f5f5037"],[147,"v2-n5-147-f2ceb09e0d80"],[148,"v2-n5-148-da7032c2c76a"],[149,"v2-n5-149-d4b56730a5c0"],[150,"v2-n5-150-43c759941330"],[151,"v2-n5-151-9673cfe6e6ba"],[152,"v2-n5-152-87b83c674ede"],[153,"v2-n5-153-51f2643b457c"],[154,"v2-n5-154-bd5ff1dd2dd6"],[155,"v2-n5-155-41b08120a47f"],[156,"v2-n5-156-db38624d8479"],[157,"v2-n5-157-7c0b25098c2a"],[158,"v2-n5-158-02eb69c233e2"],[159,"v2-n5-159-5782f9c533a6"],[160,"v2-n5-160-98c570374367"],[382,"v2-n5-382-b4391a07b57d"],[385,"v2-n5-385-cc789d94f0ca"],[389,"v2-n5-389-4f65a0d8bcda"],[392,"v2-n5-392-d6400913a52f"],[393,"v2-n5-393-53a3b1bc727b"],[394,"v2-n5-394-283167e53048"],[395,"v2-n5-395-b18d6293230d"],[397,"v2-n5-397-12f021d4cf04"],[400,"v2-n5-400-b8f7de408343"],[402,"v2-n5-402-89e2b3d03534"],[405,"v2-n5-405-3be02901d096"],[406,"v2-n5-406-a62884a97eb9"],[408,"v2-n5-408-7636f1beedcb"],[409,"v2-n5-409-53684314d2fa"],[412,"v2-n5-412-32aef4967867"],[415,"v2-n5-415-51aa210d7f1d"],[416,"v2-n5-416-f6fb28cc48f3"],[418,"v2-n5-418-226b988bf58f"],[421,"v2-n5-421-c5fec2d349a6"],[425,"v2-n5-425-f515df4f1ac4"],[430,"v2-n5-430-2c22d2763353"],[432,"v2-n5-432-707c065e80b6"],[433,"v2-n5-433-96a1320cf8d4"],[434,"v2-n5-434-aa067d32ddf7"],[436,"v2-n5-436-78e15c43027d"],[437,"v2-n5-437-8873b14614a3"],[443,"v2-n5-443-9450a0740b8b"],[364,"v2-n5-364-18e8aeb28e9a"],[365,"v2-n5-365-063d1e87aeb5"],[366,"v2-n5-366-2b5d8915367f"],[367,"v2-n5-367-f0211dc46bfe"],[368,"v2-n5-368-2d2d59643a2a"],[369,"v2-n5-369-6a1249a2ae43"],[372,"v2-n5-372-751844d2c155"],[373,"v2-n5-373-807bc58999b2"],[374,"v2-n5-374-0819ff45df4d"],[375,"v2-n5-375-a693045cda51"],[376,"v2-n5-376-2560a32c3095"],[377,"v2-n5-377-0c4cddca08ff"],[378,"v2-n5-378-946b78e24d0b"],[379,"v2-n5-379-6a2d0fee4d40"],[380,"v2-n5-380-18035b8c4fd2"],[381,"v2-n5-381-1ecca45296c6"],[383,"v2-n5-383-012e73ba447d"],[384,"v2-n5-384-cd20fdbdbc7b"],[386,"v2-n5-386-ea2a31261be3"],[388,"v2-n5-388-70fca1857188"],[390,"v2-n5-390-77a8807c13df"],[391,"v2-n5-391-9ab2acb25e50"],[396,"v2-n5-396-9b28ced9fb58"],[398,"v2-n5-398-f42a618442bf"],[399,"v2-n5-399-1381d513d461"],[401,"v2-n5-401-0045174f3998"],[403,"v2-n5-403-5cc64880cd80"],[404,"v2-n5-404-cf03f05c96b2"],[407,"v2-n5-407-69ce19ffc35e"],[410,"v2-n5-410-bfb901ada914"],[411,"v2-n5-411-71f8ae55a9db"],[413,"v2-n5-413-659aa0581702"],[414,"v2-n5-414-9a914462b839"],[417,"v2-n5-417-c5e93126cd98"],[419,"v2-n5-419-e5d3d37be64d"],[420,"v2-n5-420-dae5b22a6ab9"],[422,"v2-n5-422-9e10ff7bec7f"],[423,"v2-n5-423-79237ff66905"],[424,"v2-n5-424-64007a44eb37"],[426,"v2-n5-426-9e201fe219a9"],[427,"v2-n5-427-a9f56cac4d1a"],[428,"v2-n5-428-0c94ad4912cb"],[429,"v2-n5-429-0739aae3833f"],[431,"v2-n5-431-c64f964d82d1"],[438,"v2-n5-438-f8959ccc476e"],[439,"v2-n5-439-02c12b0e5b17"],[440,"v2-n5-440-8954808d875c"],[441,"v2-n5-441-5441e7e41ac2"],[442,"v2-n5-442-39c4c3572e85"],[161,"n5-161-05626851eb6f"],[162,"n5-162-aa0279b8081d"],[163,"n5-163-2cf21530abf7"],[165,"n5-165-e78745b2be6d"],[167,"n5-167-9dd91662b421"],[166,"n45-n5-166-06e0b85aa33e"],[169,"n45-n5-169-cd50496afc2b"],[170,"n45-n5-170-95765de4ff8b"],[171,"n45-n5-171-b2f2a92bcbba"],[172,"n45-n5-172-eaa212c573fc"],[173,"n45-n5-173-26fa46035689"],[174,"n45-n5-174-d681fc0a1f77"],[175,"n45-n5-175-3163121e5bc4"],[178,"n45-n5-178-fedab4c39c3d"],[179,"n45-n5-179-be15ec94f2f7"],[180,"n45-n5-180-f490fa8ad06a"],[181,"n45-n5-181-97a4113f11bd"],[182,"n45-n5-182-4ede2464c6f7"],[183,"n45-n5-183-9a4d2d5cffd3"],[185,"n45-n5-185-65f20cb50828"],[188,"n45-n5-188-eb0882384caa"],[189,"n45-n5-189-8c55ef20e98f"],[192,"n45-n5-192-f2cc46a39db9"],[197,"n45-n5-197-2c7bf567b9f2"],[198,"n45-n5-198-9d510fc138e1"],[199,"n45-n5-199-bba70330b943"],[200,"n45-n5-200-03fb542baaa8"],[201,"n45-n5-201-7f4eb3b74c40"],[203,"n45-n5-203-b12fcf82427c"],[204,"n45-n5-204-f09d9f80f886"],[205,"n45-n5-205-0aa8f3241efc"],[206,"n45-n5-206-e7450b909523"],[207,"n45-n5-207-b701d62e11fb"],[208,"n45-n5-208-dac8e0c118de"],[210,"n45-n5-210-76d33d07deed"],[211,"n45-n5-211-1fb42f68dd57"],[213,"n45-n5-213-612655dcb821"],[214,"n45-n5-214-077f19834af4"],[216,"n45-n5-216-95c16dbbc553"],[219,"n45-n5-219-2a77621f40fd"],[220,"n45-n5-220-0161f836a753"],[223,"n45-n5-223-a59a7ff750e3"],[225,"n45-n5-225-bf57e8ffaa2e"],[226,"n45-n5-226-44dcccb2c4e6"],[228,"n45-n5-228-88424a67d838"],[229,"n45-n5-229-a64bcfa28d93"],[230,"n45-n5-230-70128fcd4b67"],[231,"n45-n5-231-cae9ef88c6a4"],[232,"n45-n5-232-085dcf0e31cb"],[233,"n45-n5-233-02c34da5d86b"],[234,"n45-n5-234-532193995a9a"],[235,"n45-n5-235-e7fc983fd731"],[243,"n45-n5-243-e56a907f13c7"],[245,"n45-n5-245-d32b139d8520"],[246,"n45-n5-246-feaf6e68a269"],[247,"n45-n5-247-c87e74ecc11f"],[249,"n45-n5-249-33f20b76f6b3"],[250,"n45-n5-250-cbaf9f86ecde"],[251,"n45-n5-251-4ee1b4cf8bb6"],[255,"n45-n5-255-8c12fff094bf"],[257,"n45-n5-257-8789bb692aee"],[258,"n45-n5-258-c21eb1822fc5"],[260,"n45-n5-260-c9ca3a5740ee"],[261,"n45-n5-261-b8c00ca12ee3"],[263,"n45-n5-263-e2e33a726137"],[264,"n45-n5-264-99dc96394805"],[268,"n45-n5-268-b99f680c7893"],[270,"n45-n5-270-2afc72c0705a"],[271,"n45-n5-271-c1f3f6f6d91b"],[272,"n45-n5-272-64d624f1a5f1"],[273,"n45-n5-273-50c6927a3205"],[274,"n45-n5-274-a2e4f6f9cf55"],[275,"n45-n5-275-6cce031da094"],[276,"n45-n5-276-b8e576946465"],[279,"n45-n5-279-5527911420b2"],[280,"n45-n5-280-b016a5042174"],[282,"n45-n5-282-01865571d245"],[290,"n45-n5-290-e2fcc8d9a956"],[291,"n45-n5-291-b977824496ee"],[295,"n45-n5-295-829e0622cd53"],[296,"n45-n5-296-66d2d44d7aba"],[297,"n45-n5-297-24c56eefb86a"],[298,"n45-n5-298-bd8f90ac6386"],[299,"n45-n5-299-e6741a25d542"],[302,"n45-n5-302-ff559b8df0e3"],[304,"n45-n5-304-25e02e9e2839"],[305,"n45-n5-305-540f3cae77c9"],[307,"n45-n5-307-a28243340ffc"],[308,"n45-n5-308-5dc0fe4ae034"],[309,"n45-n5-309-c8980feef000"],[311,"n45-n5-311-7aa1b50830e4"],[312,"n45-n5-312-b7071833b4a7"],[313,"n45-n5-313-ed76fb8c26f4"],[314,"n45-n5-314-22ebd2aadf10"],[315,"n45-n5-315-f857d76cd0ee"],[316,"n45-n5-316-20844c38cc40"],[317,"n45-n5-317-e2e4279e3b61"],[318,"n45-n5-318-18e158dfb258"],[319,"n45-n5-319-1e869e4057d0"],[320,"n45-n5-320-e452f83c4d80"],[321,"n45-n5-321-6f48b471f9fe"],[322,"n45-n5-322-ff1bb6370ccf"],[323,"n45-n5-323-e2f180677df6"],[330,"n45-n5-330-e82a11013871"],[331,"n45-n5-331-d78dae66ba87"],[332,"n45-n5-332-63d8fcf203f3"],[334,"n45-n5-334-4b37a7d90078"],[335,"n45-n5-335-8053189c6d0f"],[338,"n45-n5-338-702aff1ecfc4"],[339,"n45-n5-339-9fed01e501c9"],[340,"n45-n5-340-ffe17b09ea3c"],[341,"n45-n5-341-af1175004622"],[342,"n45-n5-342-10d9c00eddad"],[345,"n45-n5-345-c1fe7c817540"],[346,"n45-n5-346-60713e4c58dc"],[347,"n45-n5-347-eee6012cf338"],[349,"n45-n5-349-c6d54c612aee"],[351,"n45-n5-351-0a0f73f4bbaf"],[352,"n45-n5-352-6504b8f8adb8"],[354,"n45-n5-354-24f8fdc490a9"],[356,"n45-n5-356-a2d8cea9fdda"],[358,"n45-n5-358-1fb9682aebb1"],[359,"n45-n5-359-c511cb124311"],[360,"n45-n5-360-1f14c02c1d60"],[363,"n45-n5-363-3196ee9e1ad1"],[444,"n45-n5-444-3defd5ec04ed"],[447,"n45-n5-447-0f8da6b04159"],[448,"n45-n5-448-f145e4b17558"],[452,"n45-n5-452-14f824756aff"],[453,"n45-n5-453-e4cc6f6c3160"],[456,"n45-n5-456-ea4d7e0ad93f"],[457,"n45-n5-457-b619cefcab62"],[459,"n45-n5-459-c94c29645818"],[460,"n45-n5-460-d1f302f672dd"],[461,"n45-n5-461-bcb463443268"],[463,"n45-n5-463-5db0c4611e48"],[464,"n45-n5-464-8ab003b93813"],[465,"n45-n5-465-1a1636d599bd"],[468,"n45-n5-468-f6430cdcc001"],[469,"n45-n5-469-696900334188"],[470,"n45-n5-470-d25f028580b2"],[471,"n45-n5-471-50a9d7a09831"],[472,"n45-n5-472-db7c823f852a"],[473,"n45-n5-473-ce0b6ece97a2"],[474,"n45-n5-474-136ea46c25c2"],[476,"n45-n5-476-9dff1c519ad1"],[477,"n45-n5-477-9f6aac911bba"],[479,"n45-n5-479-66759bba24dd"],[481,"n45-n5-481-cff04d7dca79"],[483,"n45-n5-483-2a23bd946403"],[489,"n45-n5-489-c84416d1e230"],[491,"n45-n5-491-ea6636b349eb"],[492,"n45-n5-492-6a6dc3e26761"],[493,"n45-n5-493-b03728c75557"],[494,"n45-n5-494-d9cc30da7cdc"],[497,"n45-n5-497-c97293c13875"],[498,"n45-n5-498-f420e4448447"],[499,"n45-n5-499-54e7048878b3"],[500,"n45-n5-500-fc888672563c"],[503,"n45-n5-503-6412de63e32a"],[505,"n45-n5-505-ae91cee8994e"],[506,"n45-n5-506-c29a134e591d"],[507,"n45-n5-507-aaa5ed68de10"],[508,"n45-n5-508-02195712988d"],[509,"n45-n5-509-29fef15b1076"],[510,"n45-n5-510-64620dbfc71e"],[511,"n45-n5-511-994c112caa54"],[514,"n45-n5-514-a0b53f975d19"],[517,"n45-n5-517-0bfeada92f0b"],[518,"n45-n5-518-6976ca44cebc"],[519,"n45-n5-519-f2f37b1a0085"],[520,"n45-n5-520-73caff6c4d30"],[522,"n45-n5-522-486f197539d4"],[523,"n45-n5-523-b40db05d0a88"],[524,"n45-n5-524-30eff5e063bb"],[526,"n45-n5-526-103e8412e6f6"],[527,"n45-n5-527-82a65d7dd71a"],[528,"n45-n5-528-f00c5da187fa"],[531,"n45-n5-531-9c303995799d"],[532,"n45-n5-532-0b0351fb6d4e"],[533,"n45-n5-533-e690f4c0345b"],[534,"n45-n5-534-c7ddc7226fc5"],[536,"n45-n5-536-4d262aa471d9"],[538,"n45-n5-538-ae535843e450"],[539,"n45-n5-539-9a00b3224882"],[541,"n45-n5-541-07d230ba1b42"],[542,"n45-n5-542-47895bef7435"],[543,"n45-n5-543-4692ed48bee1"],[544,"n45-n5-544-d4c363f057a1"],[545,"n45-n5-545-d7bda6a95afa"],[546,"n45-n5-546-0e7080323247"],[547,"n45-n5-547-3a9eceb2901f"],[548,"n45-n5-548-6ea91781a51e"],[549,"n45-n5-549-50657e791edb"],[550,"n45-n5-550-c8c8304797ca"],[551,"n45-n5-551-dca17dc00f34"],[553,"n45-n5-553-120c60d1e859"],[554,"n45-n5-554-ee706d9231f2"],[555,"n45-n5-555-15264cb98b50"],[556,"n45-n5-556-71f59be9bdd7"],[557,"n45-n5-557-95f2b57b7f6d"],[559,"n45-n5-559-4f2ef560ba78"],[560,"n45-n5-560-ffe52b6b59a5"],[561,"n45-n5-561-ebc221a18afb"],[562,"n45-n5-562-8bb847fbf607"],[563,"n45-n5-563-689ce39a9641"],[564,"n45-n5-564-e8dc8476da00"],[565,"n45-n5-565-7f71260faae4"],[566,"n45-n5-566-3ebba254e9a0"],[568,"n45-n5-568-8c7acc98ab22"],[569,"n45-n5-569-19a0ac440896"],[570,"n45-n5-570-7a279fca77b7"],[571,"n45-n5-571-66113cbc4601"],[572,"n45-n5-572-5003de183f02"],[573,"n45-n5-573-f6ceed8d4989"],[574,"n45-n5-574-e8f27affb307"],[576,"n45-n5-576-bee81bfba944"],[579,"n45-n5-579-392242b0545d"],[580,"n45-n5-580-32699fca9555"],[581,"n45-n5-581-e33223ef8fa4"],[582,"n45-n5-582-a2a70faed280"],[583,"n45-n5-583-687745c04f46"],[584,"n45-n5-584-303658ef740c"],[585,"n45-n5-585-99e644a78621"],[587,"n45-n5-587-592d1e16d632"],[589,"n45-n5-589-8ca76da98572"],[590,"n45-n5-590-119d243495ea"],[591,"n45-n5-591-75016537331f"],[592,"n45-n5-592-e7111148a0bb"],[593,"n45-n5-593-732633e36f69"],[594,"n45-n5-594-6e7cee158cab"],[600,"n45-n5-600-e3246a28b2fc"],[603,"n45-n5-603-9b65f74f60c8"],[605,"n45-n5-605-ef5ff505a3a5"],[606,"n45-n5-606-ae4946297386"],[608,"n45-n5-608-3812ec4ffffd"],[609,"n45-n5-609-f127eb46d444"],[625,"n45-n5-625-28348e1f57c2"],[632,"n45-n5-632-beea25187791"],[222,"n45-n5-222-d6a79d540b02"],[567,"n45-n5-567-882c1c583bdb"],[671,"n45-n5-671-2b51ae801e9d"],[611,"n45-n5-611-3efc0d88f4f4"],[662,"n45-n5-662-585ea408dcbf"],[616,"n45-n5-616-3059bfe0a563"],[628,"n45-n5-628-6eee251571f6"],[660,"n45-n5-660-9ad6467c5db7"],[435,"n45-n5-435-b838c07c0fac"],[649,"n45-n5-649-077b0c92f1b6"],[288,"n45-n5-288-0943645a98a4"],[558,"n45-n5-558-24816414a23a"],[552,"n45-n5-552-d712160e8b6a"],[634,"n45-n5-634-43b1471abf6f"],[642,"n45-n5-642-9c4ee8857ff6"],[610,"n45-n5-610-55c08ad2805d"],[343,"n45-n5-343-30fd7a275d2a"],[656,"n45-n5-656-d25f4f32d1ed"],[236,"n45-n5-236-bd8e1a20f840"],[618,"n45-n5-618-875a6b2efaa8"],[462,"n45-n5-462-310d4da821cc"],[224,"n45-n5-224-085d3bcd3c92"],[633,"n45-n5-633-82b8f0d4f383"],[622,"n45-n5-622-07702d6fef08"],[637,"n45-n5-637-eb487f775127"],[446,"n45-n5-446-9a92fc5dbff1"],[333,"n45-n5-333-0f80f79c70e4"],[281,"n45-n5-281-dfa933b61374"],[283,"n45-n5-283-f28d05dd7a67"],[651,"n45-n5-651-63fb2c3174ed"],[643,"n45-n5-643-16f802cd8a4d"],[478,"n45-n5-478-e01133793057"],[362,"n45-n5-362-35b25909da73"],[598,"n45-n5-598-bbb55b312862"],[621,"n45-n5-621-ac17516012e0"],[614,"n45-n5-614-d0670d9c4c70"],[654,"n45-n5-654-955940488361"],[361,"n45-n5-361-f63fed6fe067"],[631,"n45-n5-631-b53d34dddab4"],[242,"n45-n5-242-459fdeddd5b2"],[612,"n45-n5-612-2247a91568fc"],[287,"n45-n5-287-7b71cf7ab8ed"],[599,"n45-n5-599-1cf50c153317"],[209,"n45-n5-209-309d5a662e3c"],[665,"n45-n5-665-cf3d5603c443"],[653,"n45-n5-653-af93836f6bfa"],[578,"n45-n5-578-fe1513bb1a9a"],[672,"n45-n5-672-b4d609290411"],[613,"n45-n5-613-f33f688abfb1"],[336,"n45-n5-336-79802792304e"],[615,"n45-n5-615-c7cc7147c7ff"],[259,"n45-n5-259-21166f018c27"],[344,"n45-n5-344-2b7d71d8474e"],[664,"n45-n5-664-d8033f56ec8d"],[337,"n45-n5-337-f394cf5f883c"],[623,"n45-n5-623-b5e37d03ed1e"],[241,"n45-n5-241-ed19d4271711"],[202,"n45-n5-202-8c8932759d9e"],[256,"n45-n5-256-55f59499a358"],[254,"n45-n5-254-23cc9a92428a"],[629,"n45-n5-629-55b8b7ee38a1"],[666,"n45-n5-666-28f7d5ddd03e"],[659,"n45-n5-659-3d75d92d1f85"],[449,"n45-n5-449-1119f36319c7"],[668,"n45-n5-668-c05aedb53442"],[577,"n45-n5-577-967b281efb0d"],[239,"n45-n5-239-c6d3bda9ceb7"],[638,"n45-n5-638-e2a19a2b5265"],[624,"n45-n5-624-9fc492c16fee"],[658,"n45-n5-658-3d93ea220dbc"],[303,"n45-n5-303-834cfa486702"],[627,"n45-n5-627-3b96c4010ad1"],[619,"n45-n5-619-653ac83d32d2"],[164,"n45-n5-164-c8c675c5370a"],[652,"n45-n5-652-07eb335809a3"],[620,"n45-n5-620-97455172dee4"],[644,"n45-n5-644-49614d135295"],[661,"n45-n5-661-d246758f3e8b"],[645,"n45-n5-645-4ee8248f08e8"],[650,"n45-n5-650-a17d1a105b04"]])
const finishedArtCaptions=new Map([[366,"照片右边的人是谁？"],[367,"有人来到门口。"],[369,"向日葵渐渐长大了。"],[372,"花店离这里很近。"],[374,"附近有一家花店。"],[379,"现在正好四点。"],[380,"往汤里撒一点香草。"],[381,"他用计算器核对账单。"],[383,"下一位，请到柜台来。"],[384,"她拉着行李箱，到了旅馆。"],[386,"她用彩纸折了一只纸鹤。"],[387,"按一下开关，把台灯打开。"],[388,"他在这家公司工作。"],[391,"他力气很大，一次能搬两箱书。"],[396,"他拿着钥匙，正要出门。"],[398,"孩子已经会骑自行车了。"],[401,"这一页写完了。那么，接着写下一页吧。"],[403,"蛋糕做好了，不过太高了，放不进冰箱。"],[404,"他从电梯里走了出来。"],[407,"走廊的电灯亮着。"],[413,"这件外套怎么样？"],[414,"花盆为什么倒了？"],[417,"谢谢您把伞借给我。"],[419,"日历上圈出的是10号。"],[420,"我有时会来这家面包店买面包。"],[422,"请问，检票口在哪里？"],[423,"湖边是个安静的地方。"],[424,"一年里，春天樱花开，秋天枫叶红。"],[426,"请问，该往哪边走？"],[427,"咱们走哪边啊？"],[428,"这咖喱非常辣！"],[429,"请问，门外是哪位？"],[431,"您想要哪一把伞？"],[440,"这三样礼物里，你想选哪一个？"],[441,"这是削水果用的小刀。"],[442,"包里面装着便当和水壶。"]])
 function artCaption(id){
  const caption=finishedArtCaptions.get(id)
  return caption?'<p class="fcCaption" lang="zh-CN">画面 · '+caption+'</p>':''
 }
 function art(n){
 const actionScene=n5ActionScenes.get(n)
 if(actionScene)return '<div class="art n5ArtScene" aria-hidden="true" style="aspect-ratio:1"><img alt="" decoding="async" width="480" height="480" src="vocab-action/'+actionScene+'.webp"></div>'

 const [main,accent]=scenes[n]
 const pic=(file,cls='')=>'<img alt="" decoding="async" width="320" height="240" class="'+cls+'" src="'+file+'">'
 if(n5Drawn.has(n))return '<div class="art n5ArtScene" aria-hidden="true">'+pic('n5-scenes/'+n+'.svg')+'</div>'
 const stamp=accent.startsWith(':'),pair=!stamp,calendar=['1F4C5','1F4C6','1F5D3','1F522'].includes(main)
 // Counts, dates and units retain their human-readable quantities; the fallback icon is decorative.
 return '<div class="art n5ArtFallback'+(pair?' n5ArtPair':'')+'" aria-hidden="true" style="--wash:'+washes[n%washes.length]+'">'+(stamp&&calendar?'<div class="calendar">'+accent.slice(1)+'</div>':pic('n5art/'+main+'.svg')+(stamp?'<em>'+accent.slice(1)+'</em>':pair?pic('n5art/'+accent+'.svg','accent'):''))+'</div>'
}
let waitingWord=null, voiceNotice=null
function queueWord(){
 if(id<0||mode||!prefs.autoWord)return
 const el=$('audio')
 waitingWord=el
 // Allow the daily exercise to open before speaking the following card.
 queueMicrotask(speakVisibleWord)
}
function speakVisibleWord(){
 if(!waitingWord||document.hidden||$('prefs').open||$('dayDialog').open||$('groupDialog')?.hidden===false)return
 const el=waitingWord;waitingWord=null
 if(id>=0&&!mode&&prefs.autoWord&&el===$('audio'))readStudyCard(id,el,$('sentence'))
}
function sentenceSpeed(){
 return '<button type="button" class="mini sentenceSpeed sentenceSlow" aria-label="慢速朗读例句，0.68 倍">慢速</button>'
}
function bindSentence(button,source){
 const run=(el,kind)=>{
  // Hidden spelling answers and stale cards must never play, even on a queued click.
  if(!el.isConnected||el.closest('[hidden]'))return
  if(button===$('sentence')&&($('dayDialog').open||$('groupDialog')?.hidden===false))return
  play(el,source(),kind)
 }
 button.onclick=()=>run(button,'sentence')
 const slow=button.parentElement.querySelector('.sentenceSlow')
 if(slow)slow.onclick=()=>run(slow,'slowSentence')
}
function stop(){
 voiceNotice?.disconnect();voiceNotice=null
 PagesVoice.stop()
 for(const host of document.querySelectorAll('.n5VoiceTip'))host.textContent=''
 playSerial++;clearTimeout(timer);clearTimeout(errTimer)
 const player=$('player');player.onloadedmetadata=player.onplaying=player.onended=player.onerror=null;player.pause()
 $('player').controls=false
 document.querySelectorAll('.speaking').forEach(el=>el.classList.remove('speaking'))
}
function planNext(){
 clearTimeout(timer)
 if(!$('dayDialog').open&&$('groupDialog')?.hidden!==false&&locked&&prefs.auto&&!document.hidden&&!$('prefs').open){
  timer=setTimeout(()=>{if(prefs.auto&&!$('dayDialog').open&&$('groupDialog')?.hidden!==false&&locked&&!document.hidden&&!$('prefs').open)advance()},1700)
 }
}
function clip(n,sentence=false,preferNative=false){
 const [,k,,,native]=bank[n]
 if(!sentence){
  const headword='N5:'+n,wordIdentity=bank[n].slice(0,2)
  if(!preferNative&&PagesVoice.hasWord?.(headword,wordIdentity))return {say:k,headword,wordIdentity}
  return native?'n5sound/'+n+'.mp3':{say:k}
 }
 return sentenceClip(n,scenes[n].slice(2))
}
function sentenceClip(n,[left,right]){
 // Match the exact displayed sentence, not the ruby pronunciation or another
 // scene with the same headword. Preserve the old reading only for missing clips.
 const [w,k]=bank[n],text=(left+w+right).replace(/<rt>.*?<\/rt>|<[^>]+>/g,'')
 const fallbackText=PagesVoice.reading(left+k+right)
 return (PagesVoice.exampleIndexReady?.()===false||PagesVoice.hasExample?.(text))?{say:text,vocabExample:true,fallbackText}:{say:fallbackText}
}
// Only study cards may chain an example. Test prompts and manual replays stay single-clip.
function readStudyCard(n,wordButton,sentenceButton,group=false){
 play(wordButton,clip(n),group?'autoGroup':'auto',()=>{
  if(!prefs.autoWord||!prefs.autoExample||document.hidden||$('prefs').open||$('dayDialog').open)return
  if(!sentenceButton?.isConnected||sentenceButton!==$(group?'tenExample':'sentence'))return
  if(group?$('groupDialog').hidden:mode||id!==n||$('groupDialog')?.hidden===false)return
  play(sentenceButton,clip(n,true),'sentence',undefined,false)
 })
}
// onStart records an exposed spelling answer, after remains full-playback only
// (notably for group dictation and automatic example chaining).
function play(el,src,kind='word',after,reveal=!kind.startsWith('auto'),onStart){
 stop()
 if(!$('dayDialog').open)waitingWord=null
 $('dayTip').textContent=''
 const unlock=$('enableSpeech')
 if(unlock)unlock.remove()
 const rate=kind==='slowSentence'?0.68:(window.BiyoriGrammarRate?.rate()??(kind==='sentence'?0.9:prefs.rate))
 const serial=playSerial,p=$('player')
 el.classList.add('speaking');if(!volatile)$('tips').textContent=''
 let done=false,started=false
 function firstSound(){
  if(serial!==playSerial||done||started||!el.isConnected)return
  started=true;onStart?.()
 }
 function finish(failed,err){
  if(serial!==playSerial||done)return
  done=true;el.classList.remove('speaking')
  p.onloadedmetadata=p.onplaying=p.onended=p.onerror=null
  if(failed&&kind==='auto'&&err?.name==='NotAllowedError'){
   const button=document.createElement('button')
   button.id='enableSpeech';button.textContent='点一下，朗读当前词并开启自动读音'
   button.onclick=()=>{if(el===$('audio')&&!mode)play(el,src,'word',after)}
   $('stage').prepend(button)
   return
  }
  if(failed&&$('groupDialog')?.hidden===false){
   $('groupTip').textContent='播放失败，请再点一次播放。';return
  }
  if(failed&&onStart){
   const host=$('dayDialog').open?$('dayTip'):$('tips')
   host.textContent='播放失败，请点读音按钮重试。'
   return
  }
  if(failed){
   $('tips').textContent='请用下方播放器重试，或'
   p.controls=!$('dayDialog').open
   const a=document.createElement('a');a.href=src;a.target='_blank';a.rel='noopener';a.textContent='单独打开音频'
   if($('dayDialog').open){$('dayTip').textContent='播放失败，请重试或';$('dayTip').append(a);$('tips').textContent=''}else $('tips').append(a)
  }else if(after)after();else planNext()
 }
 if(typeof src==='object'){
  const host=$('dayDialog').open?$('dayTip'):$('groupDialog')?.hidden===false?$('groupTip'):
   el===$('sentence')||el.classList.contains('sentenceSlow')?$('sentenceVoiceTip'):el===$('audio')?$('wordVoiceTip'):$('tips')
  // Reveal an explicit manual browser playback retry next to the clicked card.
  if(reveal){
   voiceNotice=new MutationObserver(()=>{
    if(serial!==playSerial||document.hidden||!el.isConnected||!host.isConnected)return
    const choice=host.querySelector('#resumeDeviceVoice'),r=el.getBoundingClientRect()
    if(choice&&r.bottom>0&&r.top<innerHeight)host.scrollIntoView({block:'nearest',inline:'nearest'})
   })
   voiceNotice.observe(host,{childList:true,subtree:true})
  }
  return PagesVoice.play(src.say,{rate,host,headword:src.headword,wordIdentity:src.wordIdentity,vocabExample:src.vocabExample,fallbackText:src.fallbackText,onStart:firstSound,onEnd:()=>finish(false),onError:message=>{
    if(serial!==playSerial||done)return
    done=true;el.classList.remove('speaking');host.textContent=message
  }})
 }
 function applyRate(){
  if(serial!==playSerial)return
  p.preservesPitch=true
  if('webkitPreservesPitch' in p)p.webkitPreservesPitch=true
  p.defaultPlaybackRate=rate;p.playbackRate=rate
 }
 p.src=src;applyRate();p.onloadedmetadata=applyRate
 p.onplaying=firstSound;p.onended=()=>finish(false);p.onerror=()=>finish(true)
 try{
  if(navigator.audioSession)navigator.audioSession.type='playback'
 }catch{}
 try{p.play()?.catch(error=>finish(true,error))}catch(error){finish(true,error)}
}
function sentenceMarkup(n){
 const [w,k]=bank[n], [,,l,r]=scenes[n]
 const target=/[一-龥々]/.test(w)?'<ruby>'+w+'<rt>'+k+'</rt></ruby>':w
 let jp=l+'<b>'+target+'</b>'+r
 if(!prefs.ruby)jp=jp.replace(/<rt>.*?<\/rt>/g,'')
 return jp
}
function syncExampleTranslation(){
 const t=$('cn'),button=$('tr')
 if(!t||!button)return
 t.hidden=!prefs.trans
 button.textContent=prefs.trans?'隐藏中文':'显示中文'
 button.setAttribute?.('aria-expanded',String(prefs.trans))
}
function setExampleTranslation(show){
 prefs.trans=!!show
 remember()
 syncExampleTranslation()
 globalThis.N5Groups?.syncStudy(true)
}
function example(n){
 const jp=sentenceMarkup(n),cn=scenes[n][4]
 return '<div class="row"><small>例句</small><div><button class="mini" id="tr" aria-controls="cn" aria-expanded="'+prefs.trans+'">'+(prefs.trans?'隐藏中文':'显示中文')+'</button><button class="mini" id="sentence">'+soundIcon+' 朗读</button>'+sentenceSpeed()+'</div></div><div id="sentenceVoiceTip" class="n5VoiceTip" role="status"></div><div class="jp" lang="ja">'+jp+'</div><p id="cn" '+(prefs.trans?'':'hidden')+'>'+cn+'</p>'
}
function bindRecognition(groups=globalThis.N5Groups){
 const known=$('known'),single=$('singleKnown')
 if(mode||id<0||!known||!single||!groups)return
 const offer=groups.canStart(id)
 single.hidden=!offer
 single.textContent='从这个词开始 10 词练习 ›'
 single.onclick=offer?()=>groups.recognize(id):null
 known.textContent='认识，下一词'
}
// When a test is paused, only its unfinished word/phase may be helped by
// seeing the matching shelf card. A new tab can consult the latest bookmark
// from the same browser without reviving completed or unrelated drafts.
let shelfTask=null,shelfHead=null
function noteN5Test(kind){shelfTask=kind}
function latestShelfTask(){
 if(shelfTask)return shelfTask
 try{
  return JSON.parse(localStorage.getItem(window.BiyoriResume?.key)||'null')?.entries?.find(e=>
   e&&['n5-day','n5-group','n5-retry'].includes(e.kind))?.kind
 }catch{}
}
function seeShelfAnswer(){
 if(mode!==0||id<0||$('stage').hidden||$('groupDialog')?.hidden===false||
    !Spelling.wordAnswerVisible(shelfHead))return
 Spelling.liveWordHelp.expose('a'+id)
 Spelling.markN5ShelfWordDraft(id)
 Spelling.markCourseWordDraft('a'+id)
 const task=latestShelfTask()
 if(task==='n5-day')globalThis.N5Daily?.exposeShelf(id)
 else if(task==='n5-group')globalThis.N5Groups?.exposeShelf(id)
}
const shelfObserver=typeof IntersectionObserver==='function'?new IntersectionObserver(r=>{
 if(r.some(e=>e.isIntersecting))seeShelfAnswer()
}):null
function watchShelfAnswer(){
 const head=mode===0?document.querySelector('#stage .fcStudy .term .kana'):null
 if(head!==shelfHead){
  shelfObserver?.disconnect();shelfHead=head
  if(head)shelfObserver?.observe(head)
 }
 if(head)requestAnimationFrame(seeShelfAnswer)
}
let n5Ready=false,dropCard,shelfVisibleAid
function show(n,legacyDraftAid=false,passive=false){
 if(n!==id||n<0||locked){
  Spelling.liveWordHelp.done(shelfVisibleAid);shelfVisibleAid=null
 }
 waitingWord=null;stop();id=n;locked=false;dropCard=null
 const aided=hasSpellHint(n)
 if(n>=0&&mode){
  spellPrompts.add(n)
  // Opening a second tab may restore the shelf underneath a paused task.
  // Only an actual local move/edit makes free spelling the recent test.
  if(n5Ready)noteN5Test('n5-card')
 }
 assisted=!!(mode&&aided)
 stats();if(!passive)remember()
 if(mode&&n>=0)window.BiyoriResume?.pin('n5-card',{id:n,mode,g,filter,round})
 else window.BiyoriResume?.unpin('n5-card')
 $('tips').textContent=volatile?'当前浏览器无法安全保存进度。请先导出备份。':''
 if(n<0){
  const scope=all.filter(i=>!g||groupOf(i)===g)
  const remaining=scope.filter(i=>!state(i)).length,miss=scope.filter(i=>state(i)===2).length
  const title=round.length?'本轮已完成':['没有词条','没有未筛词','还没有已会的词','暂无待复习词'][filter]
  $('stage').innerHTML='<div class="sheet finish"><h2>'+title+'</h2><p>'+(g?'第 '+g+' 组':'全部 17 组')+' · 未筛 '+remaining+' 词 · 待复习 '+miss+' 词</p><button id="more">继续未筛</button><button id="retry">复习错词</button><button id="all">'+(g?'查看本组':'查看全部')+'</button>'+(g&&g<17?'<button id="nextGroup">进入第 '+(g+1)+' 组</button>':'')+'</div>'
  for(const [name,f] of [['more',1],['retry',3],['all',0]]){
   $(name).disabled=f>0&&!scope.some(i=>state(i)===f-1)
   $(name).onclick=()=>{filter=f;round=[];$('search').value='';show(first())}
  }
  if($('nextGroup'))$('nextGroup').onclick=()=>{g++;filter=0;round=[];$('search').value='';show(first())}
  watchShelfAnswer();return
 }
 const [w,k,z,a,u]=bank[n]
 const word=mode?z:w,reading=!!mode&&N5Reading.copyable(z,w,k,a)
 $('stage').innerHTML='<div class="sheet fcCard '+(mode?'fcSpell':'fcStudy')+'"><div class="head"><span>第 '+groupOf(n)+' 组　·　'+(n+1)+' / 673</span><span>'+labels[state(n)]+'</span></div><div class="entry"><div class="term">'+(mode?'<small>'+(reading?N5Reading.instruction:'看中文，写日语')+'</small>':'<div class="kana" lang="ja">'+k+'</div>')+'<h2 class="'+(word.length>4?'long':'')+'" lang="'+(mode?'zh':'ja')+'">'+word+'</h2>'+(mode?'':'<p>'+z+'</p>'+(a?'<small>也读 '+a+'</small>':''))+'<button class="speak" id="audio">'+soundIcon+(PagesVoice.hasWord?.('N5:'+n,bank[n])?'听单词':u?'真人读音':'日语朗读')+'</button>'+(!mode&&u&&PagesVoice.hasWord?.('N5:'+n,bank[n])?'<button type="button" class="legacy-word-voice" id="nativeWord">真人录音</button>':'')+'</div>'+(mode?'':art(n))+'</div><div id="wordVoiceTip" class="n5VoiceTip" role="status"></div>'+(mode?'':artCaption(n))+(mode?'<form id="spell"><input id="answer" lang="ja" placeholder="'+(reading?N5Reading.placeholder:'输入假名或日语写法')+'" aria-label="拼写答案" aria-describedby="feedback" enterkeyhint="done" autocorrect="off" autocomplete="off" spellcheck="false" autocapitalize="off"><button id="check">检查</button></form><div id="feedback" role="status"></div>':'')+'<div id="example" class="example" '+(mode?'hidden':'')+'>'+example(n)+'</div></div><div class="actions"><button class="againBtn" id="again">待复习</button><button class="main" id="known">'+(mode?'已会，跳过':'认识，下一词')+'</button></div>'+(mode?'':'<button id="singleKnown" hidden>用这个词开始 10 词练习</button>')
 $('audio').onclick=e=>{
  const button=e.currentTarget
  play(button,clip(n),'word',planNext,true,mode&&!locked?()=>{
   if(mode&&!locked&&id===n&&button===$('audio'))noteSpellHint(n)
  }:undefined)
 }
 if($('nativeWord'))$('nativeWord').onclick=e=>play(e.currentTarget,clip(n,false,true),'word')
 bindSentence($('sentence'),()=>clip(n,true))
 $('tr').onclick=()=>setExampleTranslation(!prefs.trans)
 $('again').onclick=()=>markAndAdvance(2)
 // A corrected word remains in review, even if the learner skips a retry.
 $('known').onclick=()=>markAndAdvance(mode&&(assisted||hasSpellHint(n)||Spelling.liveWordHelp.hinted(shelfVisibleAid))?2:1)
 if(!mode)bindRecognition()
 if(mode){
 $('spell').onsubmit=e=>{e.preventDefault();if(locked)advance();else Spelling.submit($('answer'),()=>grade(true),()=>{$('feedback').textContent='请先确认日语输入法的候选词，再点检查。'})}
 $('answer').oninput=e=>{
  noteN5Test('n5-card');clearTimeout(errTimer)
  const el=e.currentTarget
  if(!e.isComposing&&!Spelling.busy(el)&&wrongSubmissions.has(el)&&Spelling.kana(el.value)!==wrongSubmissions.get(el))wrongSubmissions.delete(el)
  el.className='';el.removeAttribute('aria-invalid');$('feedback').textContent=''
 }
 }
 if(!mode){
  const link=document.createElement('a')
  link.href='bunpo.html#word/a'+n;link.textContent='搭配与语法 ›'
  const extras=document.createElement('div');extras.className='fcExtras'
  extras.append($('singleKnown'),link);$('stage').append(extras)
 }
 if(n5Ready)window.BiyoriResume?.mark('n5-card',{id:n})
 if(mode){
  const revisit=!n5Ready&&['reload','back_forward'].includes(performance.getEntriesByType('navigation')[0]?.type)
  shelfVisibleAid=Spelling.liveWordHelp.begin('n5-card','a'+n,[g,filter,round.length].join(':'),{resume:revisit})
  // The same unfinished answer does not become independent just because
  // the calendar changes. Clean drafts on later days remain unaided.
  dropCard=window.BiyoriResume?.bind($('answer'),'n5-card',{id:n,cursor:{id:n,mode:1,g,filter,round:round.slice()}},shelfDraftIdentity(n),100,{
   onRestore:old=>{if(old??legacyDraftAid)assisted=true},
   isAssisted:()=>assisted||hasSpellHint(n)||Spelling.liveWordHelp.hinted(shelfVisibleAid)
  })
  if(assisted||Spelling.liveWordHelp.hinted(shelfVisibleAid))markActiveSpellAid(n)
 }
 watchShelfAnswer();queueWord()
 const el=$('rows').querySelector('.sel');if(el)$('rows').scrollTop=Math.max(0,el.offsetTop-95)
}
function advance(){
 if(id<0)return
 if(!round.includes(id))round.push(id)
 let a=pool().filter(i=>!round.includes(i))
 if(!filter){const fresh=a.filter(i=>!state(i));a=fresh.length?fresh:a.filter(i=>state(i)===2)}
 show(a[0]??-1);if(mode)$('answer')?.focus({preventScroll:true})
}
function errorHint(t,k){
 let i=0;while(i<k.length&&t[i]===k[i])i++
 const pos='第 '+(i+1)+(/[一-龯々]/.test(t+k)?' 个字':' 个假名'),x=t[i],y=k[i]
 const short={'っ':'小っ（促音）','ゃ':'小ゃ','ょ':'小ょ','ゅ':'小ゅ','ー':'长音符号「ー」'}
 const miss=y&&(!x||t.slice(i)===k.slice(i+1)||(t.length<k.length&&x===k[i+1]&&x!==y))
 let msg=miss?pos+'少了'+(short[y]||'「'+y+'」'):!y||t.slice(i+1)===k.slice(i)?pos+'多写了「'+x+'」':pos+'应为「'+y+'」，你写了「'+x+'」'
 return '拼错了 · '+msg+'<p lang="ja">'+t.slice(0,i)+'<mark>'+(miss?'＿':x)+'</mark>'+t.slice(miss?i:i+1)+'</p>'
}
function n5Accepts(w,val,k,alt,clue){
 // A null alternate means audio only: no written clue has been shown.
 if(alt===null)return Spelling.acceptsN5(w,val,k,null)
 const prompt=clue??bank.find(row=>row[0]===w&&row[1]===k)?.[2]
 return N5Reading.accepts(prompt,w,val,k,alt)
}
function renderSpellingPass(el,reading,source){
 const title=source==='notebook'?'已在错题本订正':source==='assisted'?(el.dataset.missed?'订正正确':'提示后答对'):'拼写通过'
 el.readOnly=true;el.className='ok'
 $('feedback').innerHTML=Ten.feedback(true,title)+'<p class="passText" lang="ja">'+bank[id][0]+'（'+reading+'）</p>'+
  (source!=='independent'?'<p class="keep">已保留在待复习，下次独立拼对后移出。</p>':'')
 $('example').hidden=false
 const entry=$('stage').querySelector('.entry')
 if(entry&&!entry.querySelector('.art'))entry.insertAdjacentHTML('beforeend',art(id))
 $('check').textContent='下一词';$('known').textContent='下一词'
 $('stage').querySelector('.fcCard').classList.add('fcPassed')
 $('answer').removeAttribute('aria-invalid');stats()
}
function syncNotebookSpelling(n,phase,val){
 const el=$('answer')
 // A different card, a completed card or a newer draft must stay untouched.
 if(phase!=='spelling'||n!==id||!mode||locked||!assisted||!el?.classList.contains('wrong')||
  !/^[ぁ-ゖー一-龯々]+$/.test(Spelling.kana(el.value)))return
 const [w,k,z,alt]=bank[n]
 if(!n5Accepts(w,val,k,alt,z))return
 Spelling.liveWordHelp.done(shelfVisibleAid)
 dropCard?.();locked=true;el.value=val
 renderSpellingPass(el,Spelling.writtenReading(val,k),'notebook')
}
const wrongSubmissions=new WeakMap()
async function grade(manual){
 clearTimeout(errTimer)
 const el=$('answer');if(!el||locked||working||Spelling.busy(el))return
 const n=id,val=el.value,t=Spelling.kana(val),[w,k,z,a]=bank[n],targets=[k,a].filter(Boolean).map(Spelling.kana)
 const fb=$('feedback')
 if(manual)Spelling.cancel(el)
 if(!t){if(manual)fb.textContent='请先输入答案。';return}
 const ok=n5Accepts(w,val,k,a,z)
 if(!ok&&N5Reading.neutral(z,w,k,a,el,fb))return
 if(!ok&&!manual)return
 if(!ok&&Spelling.promptWordFormat(el,fb,input=>n5Accepts(w,input,k,a,z)))return
 if(!ok&&Spelling.promptN5NearWord(bank[n],el,fb)){assisted=true;dropCard?.refresh?.();return}
 if(!ok&&!/^[ぁ-ゖー一-龯々]+$/.test(t)){
  el.className='wrong';el.setAttribute('aria-invalid','true');fb.textContent=N5Reading.copyable(z,w,k,a)?N5Reading.instruction:'请用日语汉字或假名作答。';return
 }
 if(!ok&&wrongSubmissions.get(el)===t){
  if(!fb.textContent)fb.textContent='这份答案已经检查过。请修改后再试，或翻到下一词。'
  return
 }
 const promptAid=assisted||hasSpellHint(n)||window.BiyoriResume?.isDraftAssisted('n5-card',shelfDraftIdentity(n))===true
 const ctx={group:g,filt:filter,visited:round.slice()},opened=shelfVisibleAid
 await shelfWrite(tx=>{
  if(!el.isConnected||id!==n||el.value!==val||locked)return null
  const aid=promptAid||Spelling.liveWordHelp.hinted(opened,tx.read)
  const saved=stageMark(tx,n,ok&&!aid?1:2,ctx)
  saved.report=N5Notebook.stage(tx,n,'fspell',ok,val,aid).commit
  saved.aided=aid
  return saved
 },saved=>{
  if(saved.receipt)undo.push(saved.receipt)
  if(!el.isConnected)return stats()
  if(ok){
   Spelling.liveWordHelp.done(opened)
   dropCard?.();locked=true
   renderSpellingPass(el,Spelling.writtenReading(val,k),saved.aided?'assisted':'independent')
   if(!manual&&prefs.auto)Spelling.proceed($('check'),()=>prefs.auto&&!$('dayDialog').open&&$('groupDialog')?.hidden!==false&&!$('prefs').open&&!document.querySelector('.speaking'))
   else if(!document.querySelector('.speaking'))planNext()
   return
  }
  wrongSubmissions.set(el,t);el.dataset.missed='1';noteSpellHint(n)
  el.className='wrong';el.setAttribute('aria-invalid','true')
  const written=/[一-龯々]/.test(t)
  const prefix=x=>{let j=0;while(x[j]&&x[j]===t[j])j++;return j}
  const target=written?Spelling.kana(w):targets.sort((x,y)=>prefix(y)-prefix(x))[0]
  $('known').textContent='稍后重练';fb.innerHTML=Ten.feedback(false,'还没答对 · 看看写法')+errorHint(t,target)
  if(w==='開ける'&&['開く','あく'].includes(t))fb.innerHTML+='<p>「窓が開く」是窗户开了。这题要表达把窗户打开，用「窓を開ける」。</p>'
  if(w==='開く'&&['開ける','あける'].includes(t))fb.innerHTML+='<p>「窓を開ける」是把窗户打开。这题要表达窗户开了，用「窓が開く」。</p>'
  fb.innerHTML+='<p>正确写法　'+w+'（'+k+(a?' / '+a:'')+'） · 已加入待复习</p>';el.select();stats()
 },fb)
}
Spelling.watch(document,'#answer',()=>{if(!$('dayDialog').open&&$('groupDialog')?.hidden!==false&&!$('prefs').open)grade(false)})
$('group').innerHTML='<option value="0">全部 17 组</option>'+Array.from({length:17},(_,i)=>'<option value="'+(i+1)+'">第 '+(i+1)+' 组 · '+(i*40+1)+'–'+Math.min((i+1)*40,673)+'</option>').join('')
$('group').onchange=e=>{g=+e.target.value;filter=0;round=[];$('search').value='';show(first())}
$('search').oninput=list
function focusN5Card(){
 const target=(mode?$('answer'):$('audio'))||$('group')
 const top=$('modes').closest('.toolbar')
 top.scrollIntoView({block:'start'})
 target.focus({preventScroll:true})
}
$('n5Lookup').onclick=()=>{
 $('aside').scrollIntoView({block:'start'})
 $('search').focus({preventScroll:true})
}
$('n5Back').onclick=focusN5Card
$('filters').onclick=e=>{if(e.target.dataset.f!=null){filter=+e.target.dataset.f;round=[];$('search').value='';show(first())}}
$('modes').onclick=e=>{if(e.target.dataset.m!=null){if(mode===+e.target.dataset.m)return;mode=+e.target.dataset.m;show(id);$('answer')?.focus({preventScroll:true})}}
$('rows').onclick=e=>{let b=e.target.closest('button');if(b){round=[];show(+b.dataset.i);if(innerWidth<781)focusN5Card()}}
$('undo').onclick=()=>{
 const previous=undo.at(-1);if(!previous)return
 const {n,old,oldDaily,next,nextDaily,group,filt,visited}=previous
 shelfWrite(tx=>{
  const record=readRecord(tx.read(key)),daily=N5Daily.fromTx(tx,record)
  if(!sameCard(record[n],next)||!sameCard(daily.cards[n],nextDaily))
   throw Error('这张词卡已在其他练习更新，未撤销。')
  if(old)record[n]=old;else delete record[n]
  if(oldDaily)daily.cards[n]=oldDaily
  Study.sync(daily,record,today())
  tx.set(key,record);N5Daily.stage(tx,daily);return {record,daily}
 },()=>{
  undo=undo.filter(x=>x!==previous);g=group;filter=filt;round=visited;$('search').value='';show(n)
 })
}
for(const [key,delta] of [['prev',-1],['next',1]])$(key).onclick=()=>{
 const a=pool();if(!a.length)return
 round=[];show(a[(a.indexOf(id)+delta+a.length)%a.length])
}
let importAttempt=0
$('settings').onclick=()=>{stop();importAttempt++;pending=null;$('status').textContent='';$('confirm').hidden=true;for(const k of ['ruby','trans','auto','autoWord','autoExample'])$(k).checked=!!prefs[k];$('rate').value=prefs.rate;PagesVoice.settings?.($('prefs'));$('prefs').showModal();$('prefs').scrollTop=0}
$('prefs').onclose=()=>{importAttempt++;pending=null;const startWord=!prefs.autoWord&&$('autoWord').checked;const changeTrans=prefs.trans!==$('trans').checked;for(const k of ['ruby','trans','auto','autoWord','autoExample'])prefs[k]=$(k).checked;prefs.rate=+$('rate').value;remember();globalThis.N5Groups?.syncStudy(changeTrans);if(id<0)return;planNext()
 if(changeTrans)syncExampleTranslation()
 const exampleLine=document.querySelector('#stage .jp');if(exampleLine)exampleLine.innerHTML=sentenceMarkup(id)
 if(!prefs.autoWord)$('enableSpeech')?.remove()
 if(startWord)queueWord()
 else speakVisibleWord()
}
$('export').onclick=()=>{
 const a=document.createElement('a');a.download='N5-673-'+today()+'.json'
 a.href=URL.createObjectURL(new Blob([JSON.stringify({project:'N5-673',record,pos:position(),daily:globalThis.N5Daily?.backup(),groups:globalThis.N5Groups?.snapshot(),notebook:globalThis.N5Notebook?.snapshot()})],{type:'application/json'}))
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),8000)
}
function importResult(message,ready){
 $('status').textContent=message;$('confirm').hidden=!ready
 const attempt=importAttempt
 requestAnimationFrame(()=>{
  if(attempt===importAttempt&&$('prefs').open)$('importResult').scrollIntoView({block:'nearest',inline:'nearest'})
 })
}
$('import').onclick=()=>{$('file').click()}
$('file').onchange=async e=>{
 const file=e.target.files[0];if(!file)return
 const attempt=++importAttempt, current=()=>attempt===importAttempt&&$('prefs').open
 pending=null;e.target.value='';$('confirm').hidden=true;$('status').textContent=''
 try{
 if(file.size>2000000)throw Error()
 const x=JSON.parse(await file.text())
 if(x.project!=='N5-673'||!validRecord(x.record)||!x.pos||typeof x.pos!=='object'||Array.isArray(x.pos))throw Error()
 const {g:group,filter:f,id:n,mode:m,round:visited=[]}=x.pos
 if(!Number.isInteger(group)||group<0||group>17||![0,1].includes(m)||![0,1,2,3].includes(f)||
    !(n===-1||all.includes(n)&&(!group||groupOf(n)===group))||
    !Array.isArray(visited)||visited.length>673||!visited.every(i=>all.includes(i)))throw Error()
 if(x.daily)globalThis.N5Daily?.validate(x.daily)
 if(x.groups)globalThis.N5Groups?.validate(x.groups)
 if(x.notebook)globalThis.N5Notebook?.validate(x.notebook)
 if(current()){
  pending={value:x,base:new Map([key,'biyori.n5.daily.v1','biyori.n5.groups.v1','biyori.n5.notebook.v1'].map(k=>[k,localStorage.getItem(k)]))};importResult('备份包含 '+Object.keys(x.record).length+' 条记录，恢复将替换当前 N5 进度。',true)
 }
 }catch{if(current())importResult('请选择本项目导出的 N5 备份。',false)}
}
$('confirm').onclick=async()=>{
 const selected=pending;if(!selected||working)return
 const x=selected.value;working=true;$('confirm').disabled=true
 try{
  const saved=await BiyoriStudyWrite.transaction(tx=>{
   for(const [k,v] of selected.base)if(tx.read(k)!==v)
    throw Error('学习记录在其他页面更新。请重新选择备份，本次没有覆盖。')
   const daily=Study.load(x.daily);Study.sync(daily,x.record,today())
   tx.set(key,x.record);N5Daily.stage(tx,daily)
   if(x.groups)N5Groups.stageRestore(tx,x.groups)
   if(x.notebook)N5Notebook.stageReplace(tx,x.notebook)
   return {record:x.record,daily}
  })
  record=saved.record;N5Daily.accept(saved.daily)
  if(x.groups)N5Groups.acceptRestore()
  volatile=false;undo=[];$('search').value='';restore(x.pos)
  if(pending===selected){pending=null;$('prefs').close()}
 }catch(e){if(pending===selected)importResult(e.message||'未能保存备份，本次没有覆盖。',true)}
 finally{working=false;$('confirm').disabled=false}
}
$('foot').ontoggle=()=>{if($('foot').open)$('credits').innerHTML=bank.map(([w,k,z,a,u]) =>u==='existing'?'<a href="credits.html">'+w+'</a>':u?'<a href="https://github.com/tofugu/japanese-vocabulary-pronunciation-audio/blob/9725e0e7d628ab616e8b14e126d3daa33eba8d36/lib/mp3/'+u+'">'+w+'</a>':'').filter(Boolean).join(' · ')}
$('dayDialog').addEventListener('close',()=>{watchShelfAnswer();speakVisibleWord()})
document.addEventListener('DOMContentLoaded',watchShelfAnswer,{once:true})
window.addEventListener('pageshow',watchShelfAnswer)
window.addEventListener('focus',seeShelfAnswer)
$('stage').addEventListener('copy',seeShelfAnswer)
window.addEventListener('pagehide',stop)
window.addEventListener('storage',e=>{
 if(e.key===planKey){
  if(hasSpellHint(id))markActiveSpellAid(id)
  return
 }
 if(e.key!==null&&![key,'biyori.n5.daily.v1'].includes(e.key))return
 try{record=readRecord();globalThis.N5Daily?.reload();stats()}
 catch{volatile=true;$('tips').textContent='进度读取失败，请先导出备份。'}
})
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){stop();return}
 stats();watchShelfAnswer();speakVisibleWord()
})
const n5Resume=window.BiyoriResume
const latestN5=n5Resume?.requested('n5-card')?n5Resume.current('n5-card'):null
const latestCursor=n5Resume?.n5Cursor(latestN5?.cursor)
restore(n5Resume?.pinned('n5-card')||(latestCursor?.id===latestN5?.id&&latestCursor)||memo,true)
n5Ready=true
