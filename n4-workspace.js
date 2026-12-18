// Presentation for the N4 routes; grammar and N5 keep their own workspaces.
const N4View=(()=>{
 let current,mode='all',scope=0,keepList=false,test=null,browseSearch=''
 const sound='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2"><path d="M3 9H7L13 4V20L7 15H3Z" fill="currentColor"/><path d="M16 8Q20 12 16 16M19 5Q26 12 19 19"/></svg>'
 const states={all:'全部',fresh:'未学',known:'已学',miss:'易错'},step=40
 const active=id=>db.n4Group?.ids.includes(id)
 function pool(){
  const term=kana($('search')?.value||'')
  return (scope?order.slice((scope-1)*step,scope*step):order).filter(id=>
   (mode==='all'||(mode==='fresh'?!db.v[id]?.born:mode==='known'?db.v[id]?.born:db.v[id]?.miss))&&
   (test==='hear'?String(order.indexOf(id)+1).includes(term):
    test==='spell'?kana(N4Groups.clue(id)).includes(term):four[id.slice(1)].some(x=>kana(x).includes(term))))
 }
 // In a test the unfiltered list contains only meanings or row numbers.
 // Unlike ordinary rows or status filters, these do not change on each answer.
 let maskedList=null
 function listings(reset=false){
  if(!$('n4Board')){maskedList=null;return}
  const result=$('results')
  const maskKey=test&&mode==='all'&&!reset?JSON.stringify([test,scope,$('search').value,order]):null
  if(maskKey&&maskedList?.key===maskKey&&maskedList.el===result)return
  maskedList=maskKey?{key:maskKey,el:result}:null
  const scroll=result.scrollTop,ids=pool()
  $('n4ListCount').textContent=ids.length+' 词'
  $('n4Filters').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.act==='filter '+mode)))
  result.innerHTML=ids.length?ids.map(id=>{
   if(test)return '<div class="n4MaskedRow">'+(test==='spell'?esc(N4Groups.clue(id)):'第 '+(order.indexOf(id)+1)+' 词')+'</div>'
   const [w,k,m]=wordBank[id],tag=bucket(id)
   return '<a href="#word/'+id+'" '+(current===id?'class="selected" aria-current="true"':'')+'><span><b lang="ja">'+esc(w)+'</b><small lang="ja">'+esc(k)+'</small></span><span><small>'+esc(m)+'</small><small class="'+(tag===3?'orange':db.v[id]?.born?'green':'')+'">'+tags[tag]+'</small></span></a>'
  }).join(''):'<p class="gray">没有符合条件的单词。</p>'
  result.scrollTop=reset?0:scroll
  if(keepList&&current){
   const sel=result.querySelector('.selected')
   if(sel&&(sel.offsetTop<result.scrollTop||sel.offsetTop+sel.offsetHeight>result.scrollTop+result.clientHeight))result.scrollTop=Math.max(0,sel.offsetTop-60)
  }
  keepList=false
 }
 function update(){
  const s=$('n4Metrics');if(!s)return
  const {due,fresh,count}=vlist(),pct=Math.min(100,count/db.s.newV*100),weak=order.filter(id=>db.v[id]?.miss).length
  const free=fresh.some(id=>!active(id))&&count<db.s.newV
  const canReview=due.some(id=>!active(id))&&stats().remain
  s.innerHTML='<div class="fcHeading"><h1><span>N4</span>进阶词汇</h1>'+
   '<a class="n4Goal" href="#plan" style="--fillday:'+pct+'%"><strong>'+count+'</strong><span><b>今日新词</b><small>目标 '+db.s.newV+' 词 ›</small></span></a></div>'+
   '<div class="fcQuick n4Tasks" role="group" aria-label="学习任务">'+
   '<button data-act="new" '+(free?'':'disabled')+'><b>'+(free?(count?'继续今日学习':'开始今日学习')+' ›':count>=db.s.newV||!fresh.length?'今日已完成':'本组学习中')+'</b></button>'+
   '<button data-act="due" '+(canReview?'':'disabled')+'><b>到期听写'+(due.length?' '+due.length:'')+'</b></button>'+
   (db.n4Group?'<a href="#four-group"><b>继续本组</b></a>':
    '<button type="button" id="n4SetupToggle" aria-controls="n4Setup" aria-expanded="'+($('n4Setup')?.hidden===false)+'"><b>选组练习</b></button>')+
   '<a href="#four-errors"><b>错题本</b></a></div>'
  $('n4Overview').innerHTML='<h2>学习进度 <small>共 '+four.length+' 词</small></h2>'+
   '<progress max="'+four.length+'" value="'+(four.length-fresh.length)+'" aria-label="N4 词库进度"></progress>'+
   '<p>已学 '+(four.length-fresh.length)+'　未学 '+fresh.length+'　易错 '+weak+'</p>'+
   '<p>分组　'+(db.n4Group?N4Groups.groupPhaseName(db.n4Group)+' · ':'')+'已通过 '+(db.n4Done?.length||0)+' / '+four.length+'</p>'+
   '<div class="n4AudioBar"><button id="n4AutoAudio" type="button" aria-pressed="'+(db.s.auto!==false)+'">自动朗读 · '+(db.s.auto!==false?'开':'关')+'</button><a href="credits.html#n4">读音来源</a></div>'
  $('n4AutoAudio').onclick=()=>{if(!save({...db,s:{...db.s,auto:db.s.auto===false}}))return;update();if(db.s.auto){$('n4Stage').querySelector('.n4Speak')?.click()}else stop()}
  const toggle=$('n4SetupToggle')
  if(toggle)toggle.onclick=()=>{const el=$('n4Setup');el.hidden=!el.hidden;toggle.setAttribute('aria-expanded',String(!el.hidden));if(!el.hidden)el.scrollIntoView?.({block:'nearest'})}
 }
 // An errored media element has no playable controls. Keep the inline
 // failure message and dismiss button, but do not show a dead player.
 function hideFailedControl(event){
  if($('n4Board')&&event.currentTarget.error)event.currentTarget.hidden=true
 }
 function mount(){
  if($('n4Board'))return
  $('audio').addEventListener('error',hideFailedControl)
  app.innerHTML='<div id="n4Board" class="n4Board"><div id="n4Metrics"></div><div id="n4Setup" hidden></div><div class="n4Workspace"><div id="n4Left"><div class="row n4Toolbar"><span id="n4Title"></span><div id="n4Modes"></div></div><div id="n4Stage"></div></div>'+
   '<aside id="n4Aside" aria-label="N4 词表"><div class="row"><h2>词表 <small id="n4ListCount"></small></h2><button type="button" id="n4Back" class="fcBack">回到练习 ↑</button></div><input id="search" type="search" placeholder="搜索单词、假名或中文" aria-label="搜索词表"><div id="n4Filters" class="n4Tabs">'+Object.entries(states).map(([f,title])=>btn(title,'filter '+f)).join('')+'</div>'+
   '<div class="row n4Scope"><select id="n4Scope" aria-label="浏览词表分组"><option value="0">全部 '+four.length+' 词</option>'+ Array.from({length:Math.ceil(four.length/step)},(_,i)=>'<option value="'+(i+1)+'">浏览第 '+(i+1)+' 组</option>').join('')+'</select>'+btn('重新打乱','shuffle')+'</div><div id="results" aria-label="词表搜索结果"></div></aside></div>'+
   '<div class="fcPlan"><div class="fcOverview" id="n4Overview"></div><div class="fcMore"><a href="#today">今日任务</a><a href="#map">语法地图</a><a href="n5.html">N5 基础</a><a href="advanced.html">N3–N2 词库</a></div></div></div>'
  $('n4Back').onclick=()=>{
   $('n4Left').scrollIntoView({block:'start'})
   const target=$('answer')||$('n4Left').querySelector('.n4Speak,#n4Modes a,#n4Modes button')
   target?.focus({preventScroll:true})
  }
  $('search').oninput=()=>listings(true)
  $('results').addEventListener('click',e=>{
   if(e.target.closest('a[href^="#word/"]')&&window.matchMedia('(max-width: 780px)').matches)
    $('n4Left').scrollIntoView({block:'start'})
  })
  $('n4Scope').value=scope
  $('n4Scope').onchange=e=>{
   scope=+e.target.value;listings(true)
   // The form is rendered before the user chooses a shelf. Follow the current
   // 40-word shelf, not the one that happened to exist during initial render.
   if(!db.n4Group&&+$('groupSize')?.value===step&&$('groupPick')){
    $('groupPick').value=String(scope||((db.n4Done?.length===four.length)?1:0))
    $('groupPick').onchange?.()
   }
  }
 }
 function frame(title,modes,content,id,testing=null){
  mount();current=id
  const search=$('search')
  if(testing!==test){
   if(!test)browseSearch=search.value
   search.value=testing?'':browseSearch
  }
  test=testing
  search.placeholder=test==='hear'?'按词表编号搜索':test==='spell'?'按中文搜索':'搜索单词、假名或中文'
  search.setAttribute('aria-label',search.placeholder)
  $('n4Title').innerHTML=title;$('n4Modes').innerHTML=modes
  if($('n4Lookup'))$('n4Lookup').onclick=()=>{
   $('n4Aside').scrollIntoView({block:'start'})
   $('search').focus({preventScroll:true})
  }
  $('n4Stage').innerHTML=content
  const setup=$('n4Setup');setup.hidden=true;setup.innerHTML=N4Groups.panel();N4Groups.bind()
  update();listings();N4Audio.bind();bindScene()
 }
 const tab=(label,on)=>'<span class="'+(on?'active':'')+'" '+(on?'aria-current="step"':'')+'>'+label+'</span>'
 function switches(id,selected){
  return '<div class="n4Tabs">'+
   (selected==='card'?tab('词卡',true):link('词卡','word/'+id))+
   (selected==='spell'?tab('拼写',true):btn('拼写','spell '+id))+
   (selected==='hear'?tab('听写',true):btn('听写','dictate '+id))+'</div>'
 }
 let showCn=(()=>{try{return localStorage.getItem('biyori-n4-show-cn')==='1'}catch{return false}})()
 const palette=['#c5e1ff','#ddd7ff','#ceefeb','#ffdbca','#ffe1a8','#d8efd2']
 const actionScenes=new Map([["b328","slipping"],["b46","v2-n4-46-fdd70b79e4ff"],["b80","v2-n4-80-60428ba55dcf"],["b93","v2-n4-93-c093064f153c"],["b103","v2-n4-103-83eed61e728d"],["b118","v2-n4-118-09ca58f87e29"],["b127","v2-n4-127-8b5e3399b831"],["b140","v2-n4-140-a0088fd4cee9"],["b415","n4-a-08"],["b324","n4-a-09"],["b368","n4-a-10"],["b449","n4-a-11"],["b464","n4-a-12"],["b493","n4-a-13"],["b531","n4-a-14"],["b548","n4-a-15"],["b587","n4-a-16"],["b35","v2-n4-35-ed5da3bba516"],["b94","v2-n4-94-0f84312e4512"],["b231","n4-b-03"],["b257","n4-b-04"],["b258","n4-b-05"],["b305","v2-n4-305-35705781658f"],["b376","n4-b-07"],["b377","n4-b-08"],["b398","n4-b-09"],["b401","n4-b-10"],["b403","n4-b-11"],["b410","n4-b-12"],["b439","n4-b-14"],["b458","n4-b-15"],["b349","v2-n4-349-1f4c3178ffb2"],["b568","n4-568"],["b583","n4-583"],["b430","n4-430"],["b605","n4-605"],["b141","v2-n4-141-88dd6945d9a9"],["b590","n4-590"],["b437","n4-437"],["b504","n4-504"],["b320","n4-320"],["b613","n4-613"],["b466","n4-466"],["b145","v2-n4-145-4f426d8e7b57"],["b514","n4-514"],["b0","v2-n4-0-916022f44e56"],["b1","v2-n4-1-d82bac65b84e"],["b2","v2-n4-2-78fdd9ad5664"],["b4","v2-n4-4-dfe34fb8f86f"],["b5","v2-n4-5-5ee3a35ac2a1"],["b6","v2-n4-6-eeaee8f2da31"],["b7","v2-n4-7-7535c040847b"],["b8","v2-n4-8-28aef1e8973f"],["b9","v2-n4-9-d39f161034ca"],["b10","v2-n4-10-198d5d591556"],["b11","v2-n4-11-877ed891ec46"],["b12","v2-n4-12-849d1c30b2ec"],["b14","v2-n4-14-77b2baa1d6bc"],["b15","v2-n4-15-a925f42a9879"],["b16","v2-n4-16-cb018c0c6127"],["b17","v2-n4-17-357460aa5b75"],["b18","v2-n4-18-ad87c28bdd1f"],["b19","v2-n4-19-c8f12a2916db"],["b20","v2-n4-20-db9d1434de93"],["b21","v2-n4-21-ddcbe191cb1b"],["b22","v2-n4-22-48e886298537"],["b23","v2-n4-23-1aa47f5dca84"],["b24","v2-n4-24-d565472d3f30"],["b25","v2-n4-25-66398c774fa3"],["b26","v2-n4-26-6d0fc7a67445"],["b27","v2-n4-27-ffc1f32b639b"],["b28","v2-n4-28-cf5b9156daf7"],["b29","v2-n4-29-e49816721c24"],["b30","v2-n4-30-db3a2ecbbf0d"],["b31","v2-n4-31-6ebd236b5744"],["b32","v2-n4-32-eb5093199666"],["b33","v2-n4-33-46ecf5de916d"],["b34","v2-n4-34-f94d35c0798f"],["b36","v2-n4-36-6fe27a34bd05"],["b37","v2-n4-37-46b84f896fba"],["b38","v2-n4-38-75edf094d72c"],["b39","v2-n4-39-5e7587c3adc9"],["b40","v2-n4-40-19e2241129af"],["b41","v2-n4-41-7f66b3669da3"],["b42","v2-n4-42-e403da469b5c"],["b43","v2-n4-43-725f181f4643"],["b44","v2-n4-44-d87a5d948707"],["b45","v2-n4-45-3a4ddba8afd9"],["b47","v2-n4-47-e44ea1e271b3"],["b48","v2-n4-48-46da6afb841e"],["b49","v2-n4-49-f0114f89a2ec"],["b50","v2-n4-50-c9ba37744a8d"],["b51","v2-n4-51-e670ab2b0d4a"],["b52","v2-n4-52-f357c3ef2295"],["b53","v2-n4-53-e0ee0d0f4d6a"],["b54","v2-n4-54-f34d0c061839"],["b55","v2-n4-55-26af765b190c"],["b56","v2-n4-56-3e41f294be13"],["b57","v2-n4-57-466d60e37cb5"],["b58","v2-n4-58-61257866022c"],["b59","v2-n4-59-b920de8e3db1"],["b60","v2-n4-60-7f38dd2eb251"],["b61","v2-n4-61-e83c04a1e05a"],["b62","v2-n4-62-3a90a02d773c"],["b63","v2-n4-63-b04d9fbe174e"],["b64","v2-n4-64-6a162039f20b"],["b65","v2-n4-65-49d6531e6c1e"],["b66","v2-n4-66-5fbf3be198a7"],["b67","v2-n4-67-0de2b4951ec6"],["b68","v2-n4-68-de4f3eefa3b7"],["b69","v2-n4-69-9be8b349a8f2"],["b70","v2-n4-70-2b9285441cdf"],["b71","v2-n4-71-d9e9745200c9"],["b72","v2-n4-72-f4f52810be9c"],["b73","v2-n4-73-ffa62ce33afb"],["b74","v2-n4-74-549b92aee820"],["b75","v2-n4-75-c8996e37fdb1"],["b76","v2-n4-76-5a12dda1172c"],["b77","v2-n4-77-2d0eeaa0df94"],["b78","v2-n4-78-cfab60e0313d"],["b79","v2-n4-79-0b1609e02bcb"],["b81","v2-n4-81-4dbbd6712d4e"],["b82","v2-n4-82-6ac3749b3e9e"],["b83","v2-n4-83-684671d0dcc4"],["b84","v2-n4-84-5a4d173235f4"],["b85","v2-n4-85-5aaa09f32fca"],["b86","v2-n4-86-d20efff17ecf"],["b87","v2-n4-87-c65868da9b39"],["b88","v2-n4-88-7a078a0f180a"],["b89","v2-n4-89-ecc88a0822bc"],["b90","v2-n4-90-185577a81b03"],["b91","v2-n4-91-6f8f59f7e78c"],["b92","v2-n4-92-3566aef73617"],["b95","v2-n4-95-44abcf5eb218"],["b96","v2-n4-96-3f258aba5a4d"],["b97","v2-n4-97-501aba39f943"],["b98","v2-n4-98-09220108883e"],["b99","v2-n4-99-8d9802754e91"],["b100","v2-n4-100-ff747879dbc1"],["b101","v2-n4-101-ea558b005014"],["b102","v2-n4-102-6a40a6c2c22f"],["b104","v2-n4-104-2b7097932ca6"],["b105","v2-n4-105-7c50fe73e6f1"],["b106","v2-n4-106-7527e5138c44"],["b107","v2-n4-107-acce7329b100"],["b108","v2-n4-108-eb51dbb90596"],["b109","v2-n4-109-4c79f2285cd4"],["b110","v2-n4-110-16743a3f38ea"],["b111","v2-n4-111-6d0b20cb0667"],["b112","v2-n4-112-5aae187d25f4"],["b113","v2-n4-113-6c7e94976c19"],["b115","v2-n4-115-c4d47bd41475"],["b116","v2-n4-116-91464b9464fa"],["b117","v2-n4-117-f3bdd44c709e"],["b119","v2-n4-119-90d1b2f4797a"],["b120","v2-n4-120-47f33e66e9be"],["b121","v2-n4-121-bbdb1197b7aa"],["b122","v2-n4-122-d09ed632b218"],["b123","v2-n4-123-4ccfc0dd1e07"],["b124","v2-n4-124-3632461d1f25"],["b125","v2-n4-125-0aeb65d6c26f"],["b126","v2-n4-126-b44e0f82437f"],["b114","v2-n4-114-83f5b07f063c"],["b128","v2-n4-128-dc3493c3f2ed"],["b129","v2-n4-129-f779b9c4db3e"],["b130","v2-n4-130-76075593e7d3"],["b131","v2-n4-131-7c91ef482ca7"],["b132","v2-n4-132-88f6ca5ad911"],["b133","v2-n4-133-175efd84a889"],["b134","v2-n4-134-4beb24d5db15"],["b135","v2-n4-135-536aba6d3202"],["b136","v2-n4-136-66b3cd8a043a"],["b137","v2-n4-137-7f1a5adf59c1"],["b138","v2-n4-138-30dea910b7f8"],["b139","v2-n4-139-7fe19e91a858"],["b142","v2-n4-142-259bd6a7d632"],["b143","v2-n4-143-350d3d406278"],["b144","v2-n4-144-609e99e564e0"],["b146","v2-n4-146-df2751bf7648"],["b147","v2-n4-147-73ea8ab401d5"],["b148","v2-n4-148-d0131bbef1bf"],["b149","v2-n4-149-9ea65b7e678c"],["b150","v2-n4-150-d87e601ddbee"],["b151","v2-n4-151-41c0767fcf19"],["b152","v2-n4-152-968315fa3b05"],["b153","v2-n4-153-b9fac1f056b1"],["b154","v2-n4-154-f9a5c9e30f97"],["b156","v2-n4-156-063cbc1fed77"],["b157","v2-n4-157-04cd33807515"],["b158","v2-n4-158-06ac2aed38d2"],["b289","v2-n4-289-0c0ed4d28984"],["b292","v2-n4-292-ca786adf226e"],["b296","v2-n4-296-de31b57383ec"],["b301","v2-n4-301-3efad904c8fc"],["b302","v2-n4-302-d2f9f2e8f6b5"],["b311","v2-n4-311-23db57534d60"],["b314","v2-n4-314-58156875ad2e"],["b315","v2-n4-315-7e021955022a"],["b335","v2-n4-335-4173e2656cd7"],["b339","v2-n4-339-11e2b0f18faf"],["b342","v2-n4-342-48ffef2f7717"],["b343","v2-n4-343-46b07cdc0eac"],["b345","v2-n4-345-6b44306fe9a3"],["b350","v2-n4-350-9ba0cc9c305b"],["b360","v2-n4-360-bc0e0d3aabf3"],["b362","v2-n4-362-57e8b1b3a8cf"],["b268","v2-n4-268-351ab0e7ad82"],["b269","v2-n4-269-f07c88f4cce9"],["b270","v2-n4-270-bc86c982de8e"],["b271","v2-n4-271-70b1bba798d7"],["b273","v2-n4-273-64be9d1e7bbd"],["b274","v2-n4-274-793c51351bc1"],["b275","v2-n4-275-7a541eb922e8"],["b276","v2-n4-276-84112e3465ba"],["b277","v2-n4-277-52338de066a4"],["b279","v2-n4-279-a635686ef773"],["b280","v2-n4-280-d7f34a8eef11"],["b281","v2-n4-281-353a2bc1c3e1"],["b282","v2-n4-282-a23c0ba24006"],["b283","v2-n4-283-e3b604c8980a"],["b284","v2-n4-284-f1e2cff29654"],["b285","v2-n4-285-c54e537fc9f4"],["b286","v2-n4-286-a76763cf7ac8"],["b287","v2-n4-287-ea782eaafc29"],["b288","v2-n4-288-d39a1cc1f540"],["b290","v2-n4-290-6e032ec7c2e0"],["b291","v2-n4-291-5e2818735578"],["b293","v2-n4-293-d1577aafc012"],["b294","v2-n4-294-26ad4b74e554"],["b295","v2-n4-295-dfd1332b87be"],["b297","v2-n4-297-8052699f1504"],["b298","v2-n4-298-1bb113b22bd3"],["b299","v2-n4-299-681eb2e0397f"],["b300","v2-n4-300-3c4c79ca4694"],["b303","v2-n4-303-617b83be9168"],["b304","v2-n4-304-12939a5df96a"],["b306","v2-n4-306-0ad9d0e4da61"],["b307","v2-n4-307-336509fa4967"],["b308","v2-n4-308-7c2bba88a2be"],["b309","v2-n4-309-a67732a2a42e"],["b310","v2-n4-310-bc987c5b1e6a"],["b312","v2-n4-312-b8248e5c0cff"],["b313","v2-n4-313-c44ce7d8c963"],["b332","v2-n4-332-33258514d248"],["b333","v2-n4-333-ca0778ea17d2"],["b334","v2-n4-334-026936b89fc8"],["b336","v2-n4-336-cc64e73feaa4"],["b337","v2-n4-337-9d5ce0fb36bc"],["b338","v2-n4-338-25772d1272cd"],["b340","v2-n4-340-493bfcbabc0f"],["b341","v2-n4-341-a4171607dcc6"],["b344","v2-n4-344-fcce64f86f28"],["b346","v2-n4-346-9370a89018df"],["b347","v2-n4-347-17f65c70f267"],["b348","v2-n4-348-d07aa514c948"],["b351","v2-n4-351-9d1353e26a4d"],["b352","v2-n4-352-7351aecb85f5"],["b353","v2-n4-353-2b13421b1aed"],["b354","v2-n4-354-e5f00b9a3a60"],["b355","v2-n4-355-586db1ed3d18"],["b356","v2-n4-356-bcb9ec820b5a"],["b357","v2-n4-357-da149ea36475"],["b358","v2-n4-358-76ee305d5163"],["b359","v2-n4-359-29a23b1fd139"],["b361","v2-n4-361-d8d2e09f3d6c"],["b363","v2-n4-363-0af89f614eda"],["b159","n45-n4-159-3991f657313d"],["b161","n45-n4-161-e175d1578923"],["b162","n45-n4-162-433f564c84b4"],["b163","n45-n4-163-f3c9c4f524be"],["b165","n45-n4-165-6da0f8099698"],["b167","n45-n4-167-e9772cb6ce9a"],["b168","n45-n4-168-1c3d82d92c26"],["b172","n45-n4-172-326575e12dde"],["b173","n45-n4-173-02025790eee4"],["b174","n45-n4-174-45e2c6eda98f"],["b176","n45-n4-176-18d1946a650d"],["b177","n45-n4-177-e80e565e4203"],["b178","n45-n4-178-d32745e83d6a"],["b179","n45-n4-179-b27ddfda3c4e"],["b180","n45-n4-180-9bca986b91bd"],["b182","n45-n4-182-d05ac9dc476e"],["b183","n45-n4-183-344e15301813"],["b184","n45-n4-184-05fada1eb8ec"],["b186","n45-n4-186-a46f2069478e"],["b187","n45-n4-187-228eac95d617"],["b189","n45-n4-189-eb2db6597cfd"],["b190","n45-n4-190-025cb1531f3c"],["b191","n45-n4-191-558d53878996"],["b192","n45-n4-192-c918583d45d8"],["b193","n45-n4-193-f982402f3cd3"],["b194","n45-n4-194-3c1fa103f123"],["b195","n45-n4-195-818437b1b5f0"],["b196","n45-n4-196-bc7a6948ee74"],["b200","n45-n4-200-fa07e816abba"],["b202","n45-n4-202-948aa6b1b8c9"],["b203","n45-n4-203-b7baace7d57a"],["b204","n45-n4-204-77765e4bb87a"],["b205","n45-n4-205-a772858767a7"],["b207","n45-n4-207-cf1d69a2cd5f"],["b208","n45-n4-208-22b4724d6b73"],["b210","n45-n4-210-3569f8ea143b"],["b211","n45-n4-211-0dc5d8f8ca2e"],["b212","n45-n4-212-5767c47a6d25"],["b213","n45-n4-213-ecfb755ae3a8"],["b215","n45-n4-215-51be6a56457a"],["b216","n45-n4-216-e90876061ab5"],["b217","n45-n4-217-2a5706cfb2fd"],["b218","n45-n4-218-c0e2075403b5"],["b219","n45-n4-219-27812e595695"],["b221","n45-n4-221-11cd348d2adc"],["b223","n45-n4-223-bef231a334c7"],["b224","n45-n4-224-8168c6b87d6d"],["b226","n45-n4-226-2bea9418239c"],["b227","n45-n4-227-299f93a0029d"],["b228","n45-n4-228-eceedf7385ea"],["b229","n45-n4-229-7ec9d3036685"],["b230","n45-n4-230-5e740059eed4"],["b232","n45-n4-232-ab8fabf28cd5"],["b233","n45-n4-233-9b3ed9946426"],["b234","n45-n4-234-8d684cd26c84"],["b238","n45-n4-238-d99854b3541a"],["b239","n45-n4-239-b8f2f9b5e36b"],["b240","n45-n4-240-4abb7ea7ee42"],["b241","n45-n4-241-fa45b55234a8"],["b242","n45-n4-242-4e5f10a477b7"],["b244","n45-n4-244-bb9f0ee2d12e"],["b245","n45-n4-245-e04c7b88d2e0"],["b246","n45-n4-246-9cda31e3a1dd"],["b249","n45-n4-249-2b1537fb4cbc"],["b256","n45-n4-256-b3976d520714"],["b259","n45-n4-259-0014a10ed3ad"],["b260","n45-n4-260-17c066c8c524"],["b261","n45-n4-261-32ba72ee38b4"],["b263","n45-n4-263-fbc12bc3afb7"],["b264","n45-n4-264-0b72260ff078"],["b265","n45-n4-265-ab9f5999ba72"],["b266","n45-n4-266-64b5777c4b19"],["b272","n45-n4-272-fa91cc4d7516"],["b316","n45-n4-316-349a2a341056"],["b318","n45-n4-318-66230bcd8e0e"],["b319","n45-n4-319-893fa3578dfe"],["b321","n45-n4-321-a5d01755e029"],["b322","n45-n4-322-7577efad03bd"],["b325","n45-n4-325-97933361b10e"],["b326","n45-n4-326-25c6603fbaa5"],["b327","n45-n4-327-8f9097d769dd"],["b329","n45-n4-329-9704e09d21d0"],["b330","n45-n4-330-ae62c5e12ce8"],["b331","n45-n4-331-09b26293ec13"],["b365","n45-n4-365-d3dca983edac"],["b366","n45-n4-366-3117315297ac"],["b367","n45-n4-367-3ebf0b94c35e"],["b375","n45-n4-375-a72557ef6d8c"],["b379","n45-n4-379-55d03d9fee8a"],["b380","n45-n4-380-9bb2c028c695"],["b381","n45-n4-381-b2f4cffa7c2f"],["b383","n45-n4-383-9c856247202c"],["b384","n45-n4-384-132d62a097a3"],["b386","n45-n4-386-9b6f98a371a3"],["b387","n45-n4-387-c7a1eb65c872"],["b388","n45-n4-388-9a51d6fddf17"],["b389","n45-n4-389-252ce7001cf4"],["b390","n45-n4-390-6db93f16bb35"],["b391","n45-n4-391-8ef14223e54c"],["b392","n45-n4-392-411153798da3"],["b394","n45-n4-394-b982ec3280bb"],["b395","n45-n4-395-b07d0da6bf8f"],["b397","n45-n4-397-503a226f5680"],["b399","n45-n4-399-5087c2858a78"],["b404","n45-n4-404-0ea0078930d4"],["b405","n45-n4-405-daa3a98040a7"],["b407","n45-n4-407-ef46f115fa6b"],["b408","n45-n4-408-35394ab92d4c"],["b411","n45-n4-411-bb9d5d9e7a16"],["b412","n45-n4-412-aeb909730d05"],["b413","n45-n4-413-076d136bd865"],["b414","n45-n4-414-d885770363d0"],["b416","n45-n4-416-a597e3df0440"],["b417","n45-n4-417-c136aa418caa"],["b418","n45-n4-418-5b22a6e5b22c"],["b420","n45-n4-420-f3741a57ec17"],["b421","n45-n4-421-80455a32330e"],["b422","n45-n4-422-42c09ebb1fb2"],["b423","n45-n4-423-2fa80f595a20"],["b424","n45-n4-424-7a74461d10ba"],["b426","n45-n4-426-d9ad71253eb6"],["b428","n45-n4-428-31dcb17628b5"],["b429","n45-n4-429-a7487eeb83c5"],["b432","n45-n4-432-3fffe39c9319"],["b433","n45-n4-433-6651fa61cac7"],["b434","n45-n4-434-f1210c2b19a6"],["b438","n45-n4-438-83b75a5eab53"],["b440","n45-n4-440-bf6496139178"],["b441","n45-n4-441-19c92cd64cd2"],["b445","n45-n4-445-b7028b0a965f"],["b448","n45-n4-448-3027edfc3f79"],["b451","n45-n4-451-1763e035e106"],["b454","n45-n4-454-a2e1a3950351"],["b455","n45-n4-455-4eab07870ed0"],["b456","n45-n4-456-d9cfb4504f71"],["b457","n45-n4-457-6383e6e319af"],["b459","n45-n4-459-afe812ec70a8"],["b460","n45-n4-460-30d7a5e9078f"],["b461","n45-n4-461-fe4e64a4509b"],["b463","n45-n4-463-ea2d49c8dd25"],["b467","n45-n4-467-75458a558c0d"],["b469","n45-n4-469-75e50a4fda9f"],["b470","n45-n4-470-b19225a9996b"],["b471","n45-n4-471-a23d51ba20fa"],["b472","n45-n4-472-516fec13f924"],["b474","n45-n4-474-9384e63a30a5"],["b476","n45-n4-476-bda4d6d62ebf"],["b477","n45-n4-477-634c5da699f0"],["b478","n45-n4-478-b63659462162"],["b479","n45-n4-479-5ccafb3810b3"],["b481","n45-n4-481-d63c980438f1"],["b482","n45-n4-482-cd888d431a46"],["b484","n45-n4-484-f2b9b675ae40"],["b485","n45-n4-485-18a04275b131"],["b487","n45-n4-487-281dde9e7745"],["b488","n45-n4-488-3a444b0f187a"],["b489","n45-n4-489-8e3a4e664a1a"],["b490","n45-n4-490-d64c4b5a9ae8"],["b491","n45-n4-491-3d0a29535959"],["b496","n45-n4-496-116591e2bb7e"],["b498","n45-n4-498-87a834c9f2dc"],["b499","n45-n4-499-87d9d5a42e9c"],["b500","n45-n4-500-dd82601c6347"],["b503","n45-n4-503-dc2e37f41100"],["b505","n45-n4-505-26b9dc224360"],["b506","n45-n4-506-b928ba570456"],["b508","n45-n4-508-d2e6111c118c"],["b509","n45-n4-509-28720dbc7cec"],["b510","n45-n4-510-a6f8b8b3d72c"],["b513","n45-n4-513-0f48e158121b"],["b515","n45-n4-515-68643a98c4bd"],["b516","n45-n4-516-6a17748e7143"],["b517","n45-n4-517-a7b4104018a9"],["b519","n45-n4-519-5e4e6649434d"],["b522","n45-n4-522-14aecc4e8c3a"],["b523","n45-n4-523-0a37516c9b69"],["b524","n45-n4-524-4be671fdfe59"],["b526","n45-n4-526-8f806b53187a"],["b528","n45-n4-528-bd1145ad1d88"],["b529","n45-n4-529-3bb9c605a1e2"],["b530","n45-n4-530-435fc6cf7b0a"],["b532","n45-n4-532-05fc892e0b43"],["b533","n45-n4-533-995999ad654b"],["b534","n45-n4-534-eab333af3947"],["b535","n45-n4-535-9d048e544fbd"],["b536","n45-n4-536-43bb2449189d"],["b538","n45-n4-538-812efa55f591"],["b539","n45-n4-539-1847323f7e23"],["b540","n45-n4-540-ae980d7cdf98"],["b541","n45-n4-541-66e7a691a907"],["b542","n45-n4-542-8e0cc78d0a65"],["b543","n45-n4-543-987daf943218"],["b545","n45-n4-545-debbea19bab6"],["b547","n45-n4-547-4e240aa414b9"],["b549","n45-n4-549-e8b9feb4365e"],["b552","n45-n4-552-b8a8334b6f94"],["b553","n45-n4-553-6a168a26d399"],["b555","n45-n4-555-d65d28e92882"],["b558","n45-n4-558-65be48fb4d19"],["b559","n45-n4-559-a051ab0ba80e"],["b563","n45-n4-563-9d7ddf75d2d5"],["b570","n45-n4-570-8cc43a720ee5"],["b571","n45-n4-571-06617e622708"],["b572","n45-n4-572-10a5780a5b81"],["b573","n45-n4-573-bd3f54295ec0"],["b575","n45-n4-575-07db2f68fa0c"],["b576","n45-n4-576-c404518c7bfc"],["b582","n45-n4-582-1813d0387a78"],["b584","n45-n4-584-adb1b942e5c4"],["b588","n45-n4-588-55c1080848e2"],["b599","n45-n4-599-24fcef8eb4dd"],["b603","n45-n4-603-51045b36f5b2"],["b619","n45-n4-619-177c3a71a39c"],["b621","n45-n4-621-614bbb19894c"],["b623","n45-n4-623-65e96f9f28ac"],["b636","n45-n4-636-0d497d80585b"],["b450","n45-n4-450-64b9dfd7dcdb"],["b594","n45-n4-594-fdc7767aa781"],["b512","n45-n4-512-d446a66ac888"],["b580","n45-n4-580-3df2d6a4c289"],["b495","n45-n4-495-cc93c50c7f3f"],["b537","n45-n4-537-8d093119509d"],["b370","n45-n4-370-d03451a0b531"],["b198","n45-n4-198-e6d2ed1644bd"],["b225","n45-n4-225-e999986c9319"],["b606","n45-n4-606-1f702de4a0cc"],["b626","n45-n4-626-79f19ffcbb1a"],["b589","n45-n4-589-91f6fa0fe840"],["b617","n45-n4-617-94fbe9bcd472"],["b597","n45-n4-597-94832819d946"],["b220","n45-n4-220-cbd96247da70"],["b206","n45-n4-206-76d48834a4b8"],["b566","n45-n4-566-807a7c37b5ed"],["b608","n45-n4-608-1b65d49c8af0"],["b625","n45-n4-625-bc100075ae0e"],["b267","n45-n4-267-d06f1b6600d2"],["b197","n45-n4-197-13757f07ffa9"],["b634","n45-n4-634-c7712a8a6b5f"],["b616","n45-n4-616-f8b2858dc21b"],["b486","n45-n4-486-f629eedb3758"],["b627","n45-n4-627-e838b6551010"],["b222","n45-n4-222-9a78e3a7999d"],["b452","n45-n4-452-141c60ac6d15"],["b525","n45-n4-525-0028f32d45d0"],["b615","n45-n4-615-aef9b46e9931"],["b364","n45-n4-364-2b6c040e4053"],["b607","n45-n4-607-20bc49ce1de8"],["b3","n45-n4-3-943d1ce32ee7"],["b544","n45-n4-544-7d37eda21016"],["b374","n45-n4-374-9cc89ad6da2e"],["b369","n45-n4-369-70e838020063"],["b554","n45-n4-554-3f608ffb978e"],["b199","n45-n4-199-c23fab79a25b"],["b632","n45-n4-632-ea783fc48665"],["b624","n45-n4-624-e30035be2a93"],["b610","n45-n4-610-50771c852b7e"],["b402","n45-n4-402-25a8fc9a4ed8"],["b546","n45-n4-546-4aeddc3b1167"],["b425","n45-n4-425-582121df45f2"],["b160","n45-n4-160-8cf8af507aaf"],["b431","n45-n4-431-fc4aef2a398c"],["b631","n45-n4-631-5b3145963a2a"],["b419","n45-n4-419-d567afb0044b"],["b378","n45-n4-378-669e75026f1c"],["b550","n45-n4-550-ef62fbfbc626"],["b602","n45-n4-602-8926ce0750bf"],["b622","n45-n4-622-f9f4a7d9c15d"],["b595","n45-n4-595-8f09bdf17ba5"],["b581","n45-n4-581-2194a34ae131"],["b494","n45-n4-494-a32f4a32ec24"]])
 const finishedArtCaptions=new Map([["b271","从蒸汽机车的时代，走到新干线运行的时代。"],["b274","为了明天，今晚好好休息吧。"],["b277","这家店卖各种商品。"],["b280","市民在说明会上提出了意见。"],["b282","社会上有从事各种工作的人。"],["b283","社长向新的合作方打了招呼。"],["b284","自行车停在门口，挡着他把箱子搬进去。"],["b286","公园白天开着门，大家可以自由进出。"],["b287","她养成了每天睡觉前读一会儿书的习惯。"],["b288","她把收信人的地址写在了信封上。"],["b290","锅里的米饭足够一家人吃，不用再煮了。"],["b291","她来出席会议，先在入口处领了名牌。"],["b293","摄影是他的爱好，一有空就出门拍花。"],["b294","为了准备比赛，他们先在球场上把球网架好。"],["b295","新同事站起身，向大家做了自我介绍。"],["b297","她带了本小说，在火车上慢慢读。"],["b298","她把请柬递给朋友，邀请对方来参加生日聚会。"],["b299","听说包裹下午送到，她一边记下一边说：“好的，我知道了。”"],["b300","他给玩具熊听诊，说自己将来想当医生。"],["b303","一位年轻女士捡起了掉在车厢地上的书，准备还给旁边的乘客。"],["b304","他在机场给家人打电话，告诉他们飞机晚点了。"],["b305","她拿出地图，查了查怎么走到邮局。"],["b308","看到旅客拿着地图找不到路，他热心地指了方向。"],["b309","猫一直不肯吃东西，她担心它是不是病了。"],["b310","她在报社上班，正在写一篇本地新闻稿。"],["b312","她打开水龙头，用量杯接了一些自来水。"],["b313","刚一开窗，她就发现外面比昨天冷多了。"],["b332","她刚推开窗，一只麻雀便落在了窗台上。"],["b333","骑车买菜、回家晾衣服，这就是她平常的生活。"],["b336","她在美术馆看到了很多西方古典油画。"],["b337","他一边转着地球仪，一边想着有一天要环游世界。"],["b341","生日会上，她招呼客人：“这蛋糕你一定得尝一块！”"],["b344","他照着说明书看了半天，还是完全不会用这台电饭锅。"],["b346","网球社的前辈在教她怎么握球拍。"],["b347","“这本书真有意思。”“我也这么想。”"],["b351","休息日，他跟爷爷一起到河边钓鱼。"],["b352","他用电脑软件整理了旅行照片。"],["b353","奶奶喜欢养花，今天又在院子里照料她那盆绣球。"],["b354","电车在站里停了很久，她因此上学迟到了。"],["b355","这家店离车站很近，而且一份咖喱才五百日元。"],["b356","这个箱子看起来很大，其实没那么重。"],["b357","已经快十点了，差不多该放下书睡觉了。"],["b358","“明天会下雪。”“这事我还真没听说。”"],["b359","公交车还没来，不用那么急，先喘口气。"],["b361","她是大学生，下课后在书店打工。"],["b363","他看了看线路图，大致知道该怎么走了。"]])
 function artCaption(id){
  const caption=finishedArtCaptions.get(id)
  return caption?'<p class="fcCaption" lang="zh-CN">画面 · '+caption+'</p>':''
 }
 function art(id){
  const actionScene=actionScenes.get(id)
  if(actionScene)return '<div class="n4Art" data-n4-picture="action" aria-hidden="true" style="--wash:#e2f0eb;aspect-ratio:1"><img alt="" decoding="async" width="600" height="600" src="vocab-action/'+actionScene+'.webp" style="inset:0;width:100%;height:100%;object-fit:cover;filter:none"></div>'
  const i=+id.slice(1),picture=typeof N4Artwork!=='undefined'?N4Artwork.render(i):''
  if(picture)return '<div class="n4Art" data-n4-picture="word" aria-hidden="true" style="--wash:#e2f0eb">'+picture+'</div>'
  const images=n4Visuals[i]
  if(!images)return ''
  return '<div class="n4Art n4Art'+images.length+(i===462?' n4ArtPair':'')+'" aria-hidden="true" style="--wash:'+n4Washes[i%n4Washes.length]+'">'+
   images.map(code=>'<img alt="" src="n5art/'+code+'.svg" decoding="async" width="96" height="96">').join('')+
   (i===462?'<span>≈</span>':'')+'</div>'
 }
 function card(id,soundAttrs,head,actions){
  const [w,k,m]=wordBank[id], [,zh,,parts]=N4Scenes[+id.slice(1)]
  const form=N4Groups.readingForm(id),alt=N4Groups.needsReading(id)&&w!==form?'<small lang="ja">另写作 '+esc(form)+'</small>':''
  const ai=window.PagesVoice?.hasWord?.('N4:'+id.slice(1),four[+id.slice(1)]),native=N4Audio.file(id);
  const jp=parts.map(([surface,reading,marked])=>{const x=reading?ruby(surface,reading):esc(surface);return marked?'<strong class="blue">'+x+'</strong>':x}).join('')
  return '<div class="n4Sheet"><div class="n4Head">'+head+'</div><div class="n4Entry"><div class="n4Term"><div lang="ja" class="n4Kana">'+esc(k)+'</div><h2 lang="ja" class="'+(w.length>4?'long':'')+'">'+esc(w)+'</h2>'+alt+'<p>'+esc(N4Groups.clue(id))+'</p><button '+soundAttrs+' class="n4Speak">'+sound+' '+(ai?'听单词':native[1])+'</button>'+(ai&&native[0]?btn('真人录音','n4native '+id,'legacy-word-voice'):'')+N4Audio.controls()+'</div>'+art(id)+'</div>'+artCaption(id)+
   '<div class="n4Example"><div class="row"><small>例句</small><div class="n4ExampleTools"><button type="button" id="n4Translate" aria-controls="n4Chinese" aria-expanded="'+showCn+'">'+(showCn?'隐藏中文':'显示中文')+'</button>'+btn(sound+' 朗读','n4example '+id)+btn('慢速 0.68×','n4slow '+id)+N4Audio.controls(true)+'</div></div><div class="jp" lang="ja">'+jp+'</div><p id="n4Chinese" '+(showCn?'':'hidden')+' lang="zh-CN">'+esc(zh)+'</p></div><div class="n4Actions">'+actions+'</div></div>'
 }
 function bindScene(){
  const toggle=$('n4Translate');if(!toggle)return
  toggle.onclick=()=>{
   showCn=!showCn;$('n4Chinese').hidden=!showCn
   toggle.textContent=showCn?'隐藏中文':'显示中文';toggle.setAttribute('aria-expanded',String(showCn))
   try{localStorage.setItem('biyori-n4-show-cn',showCn?'1':'0')}catch{}
  }
 }
 function browse(id,study=false){
  if(id)window.BiyoriResume?.mark('n4-card',{id,phase:study?'new':'card'})
  if(!id){mount();id=pool()[0]||order[0]}
  const i=order.indexOf(id),x=db.v[id]
  const offer=!db.n4Group&&!db.n4Done?.includes(id)
  const join='<button type="button" id="n4Join">从这个词开始 10 词练习 ›</button>'
  keepList=true
  frame(study?'<strong>今日学习</strong>':'<button id="n4Lookup" class="fcLookup" aria-controls="n4Aside">查词</button>',study?link('返回词库','four'):switches(id,'card'),
   card(id,'data-act="n4card '+id+'"','<span>第 '+(Math.floor(i/step)+1)+' 组　·　'+(i+1)+' / '+four.length+'</span><span>'+tags[bucket(id)]+'</span>',
   study?btn('需加强','weak '+id,'n4Again')+'<button id="n4Single" class="main" data-act="confirm '+id+'">认识，拼写确认</button>':
    btn('‹ 上一词','n4prev')+btn('下一词 ›','n4next','main'))+
    '<div class="fcExtras">'+(offer?join:'')+(study?btn('换一个','skip '+id):x?.due?'<small>下次复习 '+esc(x.due)+'</small>':'')+'</div>'+
    fold('搭配与语法',related(id)),id)
  courseWordAid.expose(id)
  if(offer)$('n4Join').onclick=()=>N4Groups.recognize(id)
  if(db.s.auto!==false)playN4Card(id)
 }
 function practice(id,hear,body,study=false){
  frame('<strong>'+(study?'今日拼写':'词库练习')+'</strong>',study?link('返回本词','four-study/'+id)+link('返回词库','four'):switches(id,hear?'hear':'spell'),'<div class="n4Sheet n4Test">'+body+'</div>',null,hear?'hear':'spell')
  $('answer')?.setAttribute('aria-label',hear?'听写答案':'拼写答案')
  $('feedback')?.setAttribute('aria-live','polite')
 }
 function group(g,id,cardHtml,retryOnly=false){
  const expected=g.queue[0],label=expected&&N4Groups.needsReading(expected)&&
   ({spelling:'提示读音',recall:'默写读音'}[g.phase])
  const inside=Ten.choice(g.phase)?cardHtml:cardHtml.replace('class="n4Sheet">','class="n4Sheet">'+Ten.track(g.phase,label)).replace('class="n4Sheet n4Test">','class="n4Sheet n4Test">'+Ten.track(g.phase,label))
  frame(retryOnly?'<strong>错题复测</strong>':'<strong>分组学习 · '+g.ids.length+' 词</strong>',retryOnly?'<button id="n4RetryBack">返回错题本</button>':'<button type="button" id="changeN4Group">重选分组</button>'+link('返回词库','four'),inside,id,g.phase==='study'?null:['spelling','recall'].includes(g.phase)?'spell':'hear')
  $('n4Left').scrollIntoView?.({block:'start'})
 }
 function change(delta){
  const ids=pool();if(!ids.length)return
  const idx=ids.indexOf(current),id=ids[idx<0?0:(idx+delta+ids.length)%ids.length]
  if(location.hash==='#word/'+id)return browse(id)
  location.hash='word/'+id
 }
 function filter(f){mode=f;listings(true)}
 return {update,listings,browse,practice,group,change,filter,card,sound}
})()
