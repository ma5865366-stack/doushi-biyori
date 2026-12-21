// Presentation for the N4 routes; grammar and N5 keep their own workspaces.
const N4View=(()=>{
 let current,mode='all',scope=0,keepList=false,test=null,browseSearch=''
 const sound='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2"><path d="M3 9H7L13 4V20L7 15H3Z" fill="currentColor"/><path d="M16 8Q20 12 16 16M19 5Q26 12 19 19"/></svg>'
 const states={all:'全部',fresh:'未学',known:'已学',miss:'易错'},step=40
 const shelfKey='biyori.n4.shelfView.v1';
 const readShelf=()=>{try{return JSON.parse(sessionStorage.getItem(shelfKey))||{}}catch{return {}}};
 function writeShelf(){
  if(!$('search')||test)return;
  const old=readShelf();try{sessionStorage.setItem(shelfKey,JSON.stringify({...old,mode,scope,q:$('search').value.slice(0,160),offset:$('results').scrollTop}))}catch{}
 }
 function saveCardFolds(){
  if(!/^#word\/b\d+$/.test(location.hash)||!$('n4Stage'))return;
  try{window.history.replaceState({...window.history.state,n4Open:[...$('n4Stage').querySelectorAll('details')].map((el,i)=>el.open?i:-1).filter(i=>i>=0)},'')}catch{}
 }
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
   return '<a href="#word/'+id+'" '+(current===id?'class="selected" aria-current="true"':'')+'><span><b lang="ja">'+esc(w)+'</b><small lang="ja">'+esc(BiyoriReadingDisplay.kana(k))+'</small></span><span><small>'+esc(m)+'</small><small class="'+(tag===3?'orange':db.v[id]?.born?'green':'')+'">'+tags[tag]+'</small></span></a>'
  }).join(''):'<p class="gray">没有匹配的词。</p>'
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
  s.innerHTML='<div class="fcHeading"><h1><span>N4</span>词汇</h1>'+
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
  window.BiyoriQuiet?.mount?.($('n4Overview').querySelector('.n4AudioBar'))
  $('n4AutoAudio').onclick=()=>{if(!save({...db,s:{...db.s,auto:db.s.auto===false}}))return;update();if(db.s.auto&&!window.BiyoriQuiet?.enabled?.()){const cue=$('n4Stage').querySelector('.n4Speak');if(cue?.dataset.studyWordId)playN4Card(cue.dataset.studyWordId);else cue?.click()}else stop()}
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
  app.innerHTML='<div id="n4Board" class="n4Board"><div id="n4Metrics"></div><section id="n4Entry" class="focusEntry" aria-labelledby="n4EntryTitle" hidden></section><div id="n4Setup" hidden></div><div class="n4Workspace"><div id="n4Left"><div class="row n4Toolbar"><span id="n4Title"></span><div id="n4Modes"></div></div><div id="n4Stage"></div></div>'+
   '<aside id="n4Aside" aria-label="N4 词表"><div class="row"><h2>词表 <small id="n4ListCount"></small></h2><button type="button" id="n4Back" class="fcBack">回到练习 ↑</button><a class="btn" href="#four">返回背词入口</a></div><input id="search" type="search" placeholder="搜索单词、假名或中文" aria-label="搜索词表"><div id="n4Filters" class="n4Tabs">'+Object.entries(states).map(([f,title])=>btn(title,'filter '+f)).join('')+'</div>'+
   '<div class="row n4Scope"><select id="n4Scope" aria-label="词表分组"><option value="0">全部 '+four.length+' 词</option>'+ Array.from({length:Math.ceil(four.length/step)},(_,i)=>'<option value="'+(i+1)+'">第 '+(i+1)+' 组</option>').join('')+'</select>'+btn('重新打乱','shuffle')+'</div><div id="results" aria-label="词表搜索结果"></div></aside></div>'+
   '<div class="fcPlan"><div class="fcOverview" id="n4Overview"></div><div class="fcMore"><a href="#today">今日任务</a><a href="#map">语法地图</a><a href="n5.html">N5 基础</a><a href="advanced.html">N3–N2 词库</a></div></div></div>'
  $('n4Back').onclick=()=>{
   $('n4Left').scrollIntoView({block:'start'})
   const target=$('answer')||$('n4Left').querySelector('.n4Speak,#n4Modes a,#n4Modes button')
   target?.focus({preventScroll:true})
  }
  const cached=readShelf();
  scope=Number.isInteger(cached.scope)&&cached.scope>=0&&cached.scope<=Math.ceil(four.length/step)?cached.scope:0;
  mode=Object.hasOwn(states,cached.mode)?cached.mode:'all';
  browseSearch=typeof cached.q==='string'?cached.q.slice(0,160):'';$('search').value=browseSearch;
  $('search').oninput=()=>{listings(true);writeShelf()};
  $('results').addEventListener('scroll',()=>{if(location.hash==='#four-library')writeShelf()},{passive:true});
  if(!window.__biyoriN4CardPagehide){window.__biyoriN4CardPagehide=true;addEventListener('pagehide',saveCardFolds)}
  $('n4Stage').addEventListener('toggle',e=>{if(e.target.matches('details'))saveCardFolds()},true);
  $('results').addEventListener('click',e=>{
   if(e.target.closest('a[href^="#word/"]')&&window.matchMedia('(max-width: 780px)').matches)
    $('n4Left').scrollIntoView({block:'start'})
  })
  $('n4Scope').value=scope
  $('n4Scope').onchange=e=>{
   scope=+e.target.value;listings(true);writeShelf()
   // The form is rendered before the user chooses a shelf. Follow the current
   // 40-word shelf, not the one that happened to exist during initial render.
   if(!db.n4Group&&+$('groupSize')?.value===step&&$('groupPick')){
    $('groupPick').value=String(scope||((db.n4Done?.length===four.length)?1:0))
    $('groupPick').onchange?.()
   }
  }
 }
 function frame(title,modes,content,id,testing=null,focusedStudy=false){
  mount();current=id
  $('n4Board').classList.remove('focusLanding','focusTest','focusGroup','focusShelf');$('n4Entry').hidden=true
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
  const setup=$('n4Setup');setup.hidden=true;
  // This view hides the full shelf, statistics and setup. Rebuild on return,
  // rather than rewriting several hundred hidden rows for every card.
  if(!focusedStudy){setup.innerHTML=N4Groups.panel();N4Groups.bind();update();listings()}
  N4Audio.bind();bindScene();arrange()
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
 const actionScenes=new Map([["b328","n45-n4-328-b0fc59f03315"],["b46","n45-n4-46-46fd68bf329a"],["b80","n45-n4-80-6c7b13bafbaa"],["b93","n45-n4-93-82e243b3f08a"],["b103","n45-n4-103-3560f8cac092"],["b118","n45-n4-118-44c3f5e5f097"],["b127","n45-n4-127-e942fa4d0ba4"],["b140","n45-n4-140-8497a93ec779"],["b415","n45-n4-415-5d6ed6b1a95a"],["b324","n45-n4-324-e22d2f6f8ca9"],["b368","n45-n4-368-af93e1dbe339"],["b449","n45-n4-449-57d6c88af9c9"],["b464","n45-n4-464-1376e33b0e95"],["b493","n45-n4-493-5ad2bf61d018"],["b531","n45-n4-531-8e388451f705"],["b548","n45-n4-548-d8d0f818c5af"],["b587","n45-n4-587-890eb840549d"],["b35","n45-n4-35-0c0c49ce0ba5"],["b94","n45-n4-94-03e3a4aca775"],["b231","n45-n4-231-b1331e10aee2"],["b257","n45-n4-257-fe5be5cad02c"],["b258","n45-n4-258-f1d995c38307"],["b305","n45-n4-305-4685f5922c34"],["b376","n45-n4-376-8ca3ce019dc1"],["b377","n45-n4-377-3dba1eb769b0"],["b398","n45-n4-398-547fd42f8c57"],["b401","n45-n4-401-d6a0e567f020"],["b403","n45-n4-403-e8a64d3d038f"],["b410","n45-n4-410-692031a37bad"],["b439","n45-n4-439-ef03fab2c083"],["b458","n45-n4-458-7da6cdb8f20c"],["b349","n45-n4-349-6dc32486345b"],["b568","n45-n4-568-a0ecc18640b7"],["b583","n45-n4-583-c8a04c98c002"],["b430","n45-n4-430-2706a6639ee9"],["b605","n45-n4-605-f8f96eaec1f2"],["b141","n45-n4-141-7416954222a5"],["b590","n45-n4-590-37a1faca0988"],["b437","n45-n4-437-a44979253797"],["b504","n45-n4-504-b3388505f811"],["b320","n45-n4-320-5b7791614185"],["b613","n45-n4-613-f7aa249d9a02"],["b466","n45-n4-466-d6695688f132"],["b145","n45-n4-145-42741c1772b9"],["b514","n45-n4-514-7ece378d9d24"],["b0","n45-n4-0-ce7546b9843c"],["b1","n45-n4-1-2b9f15370cb3"],["b2","n45-n4-2-f05d100bb68b"],["b4","n45-n4-4-d68d5cd4e924"],["b5","n45-n4-5-3606cd30543c"],["b6","n45-n4-6-b4eb8790b072"],["b7","n45-n4-7-a05cf1a9c8d8"],["b8","n45-n4-8-759f33cc0e99"],["b9","n45-n4-9-1d9931650925"],["b10","n45-n4-10-08612c38c0c5"],["b11","n45-n4-11-30f3da22c53d"],["b12","n45-n4-12-fb4bcbef492a"],["b14","n45-n4-14-e6c76c23b888"],["b15","n45-n4-15-87463e701a42"],["b16","n45-n4-16-622fc73cc93a"],["b17","n45-n4-17-3ba42cea4c98"],["b18","n45-n4-18-ebefdbbbaa0a"],["b19","n45-n4-19-00145002bcb8"],["b20","n45-n4-20-d89c921c01e3"],["b21","n45-n4-21-f56de84062b4"],["b22","n45-n4-22-a126b0a368df"],["b23","n45-n4-23-ffd82fddb281"],["b24","n45-n4-24-b842ccaf0466"],["b25","n45-n4-25-02d693569b04"],["b26","n45-n4-26-641c746fc444"],["b27","n45-n4-27-2620813fbc73"],["b28","n45-n4-28-02fd2879f406"],["b29","n45-n4-29-6b4b7b185fc9"],["b30","n45-n4-30-a3b7abba8e40"],["b31","n45-n4-31-ead7b0b2ef85"],["b32","n45-n4-32-485f8a332d8a"],["b33","n45-n4-33-059d49800a1e"],["b34","n45-n4-34-97b86b02a9ab"],["b36","n45-n4-36-1bc64027c6ac"],["b37","n45-n4-37-5d6b82650ba4"],["b38","n45-n4-38-a1e73b729cba"],["b39","n45-n4-39-98ad8fa27a1e"],["b40","n45-n4-40-eac7afbb5d28"],["b41","n45-n4-41-a7fb0056ff90"],["b42","n45-n4-42-d231beb17b27"],["b43","n45-n4-43-46e10cb72914"],["b44","n45-n4-44-f4ff1f7e3459"],["b45","n45-n4-45-e29dfa9f3a94"],["b47","n45-n4-47-4f99d701019f"],["b48","n45-n4-48-73fc01f297d1"],["b49","n45-n4-49-b6e769c81509"],["b50","n45-n4-50-212014d308e2"],["b51","n45-n4-51-c599e8342f6c"],["b52","n45-n4-52-f9352f8e52a3"],["b53","n45-n4-53-e6b423b370cd"],["b54","n45-n4-54-014092a62513"],["b55","n45-n4-55-c6f6cbb4c38d"],["b56","n45-n4-56-3512b66476ab"],["b57","n45-n4-57-f1a2596d0ee1"],["b58","n45-n4-58-559523cae2ab"],["b59","n45-n4-59-33f16c22344f"],["b60","n45-n4-60-78e718077abe"],["b61","n45-n4-61-1ffac5f602cf"],["b62","n45-n4-62-8eb3cba0a353"],["b63","n45-n4-63-63fbd95b74ce"],["b64","n45-n4-64-26ff363e7188"],["b65","n45-n4-65-74a91785ebaf"],["b66","n45-n4-66-cd0c1a705350"],["b67","n45-n4-67-be6516b3ce19"],["b68","n45-n4-68-b62c23557abe"],["b69","n45-n4-69-518c17dbb047"],["b70","n45-n4-70-24e2891f62f0"],["b71","n45-n4-71-4b364b72f728"],["b72","n45-n4-72-06cabc120520"],["b73","n45-n4-73-2d82d5e8dc94"],["b74","n45-n4-74-5a63c46c129c"],["b75","n45-n4-75-05776df6c7e8"],["b76","n45-n4-76-62aedf8f8fe6"],["b77","n45-n4-77-bfc4365838b4"],["b78","n45-n4-78-3e5c0bfff31b"],["b79","n45-n4-79-de36d47c0cd3"],["b81","n45-n4-81-396d6b75a034"],["b82","n45-n4-82-f5718016c74e"],["b83","n45-n4-83-9704bb1990eb"],["b84","n45-n4-84-f78155b4ede9"],["b85","n45-n4-85-e899644885dc"],["b86","n45-n4-86-6807cb9c1b69"],["b87","n45-n4-87-44599ddcc727"],["b88","n45-n4-88-fd84ff8719f0"],["b89","n45-n4-89-d4a75c039e39"],["b90","n45-n4-90-86644d62726b"],["b91","n45-n4-91-cf7a2056499c"],["b92","n45-n4-92-f6677f4b74e9"],["b95","n45-n4-95-145fe569bd89"],["b96","n45-n4-96-1aeccba41f97"],["b97","n45-n4-97-67a561775382"],["b98","n45-n4-98-0d84bc7387d2"],["b99","n45-n4-99-1bd4196921c7"],["b100","n45-n4-100-2b322ad2f40a"],["b101","n45-n4-101-a5df8fffe622"],["b102","n45-n4-102-2622e61ae504"],["b104","n45-n4-104-4147caaa9981"],["b105","n45-n4-105-2b13f0453801"],["b106","n45-n4-106-e2d0f07c657d"],["b107","n45-n4-107-52402796f12b"],["b108","n45-n4-108-2dc282200739"],["b109","n45-n4-109-39f1ccf305ef"],["b110","n45-n4-110-3a6aa0f864fe"],["b111","n45-n4-111-d3461a993366"],["b112","n45-n4-112-9c971548f209"],["b113","n45-n4-113-6a81d63bab8a"],["b115","n45-n4-115-a6333d81b77b"],["b116","n45-n4-116-d2585e0c42ab"],["b117","n45-n4-117-351ebd051617"],["b119","n45-n4-119-0421c433fc2b"],["b120","n45-n4-120-ee20bc12e525"],["b121","n45-n4-121-2af27048ad46"],["b122","n45-n4-122-ad448308573c"],["b123","n45-n4-123-c57ea6f695a4"],["b124","n45-n4-124-bc405a5ce5e4"],["b125","n45-n4-125-451d48d9cc8e"],["b126","n45-n4-126-1902f61e3f13"],["b114","n45-n4-114-4c99f1ec37ca"],["b128","n45-n4-128-f9a1c3e14883"],["b129","n45-n4-129-664598acf057"],["b130","n45-n4-130-813708b341e1"],["b131","n45-n4-131-770b24b9a99b"],["b132","n45-n4-132-8c8a62231678"],["b133","n45-n4-133-19fefbee4429"],["b134","n45-n4-134-8154330eb13b"],["b135","n45-n4-135-9ba9e9ad7b18"],["b136","n45-n4-136-246639681998"],["b137","n45-n4-137-7a4d15351c98"],["b138","n45-n4-138-c5f7ffedc581"],["b139","n45-n4-139-644d4ee8f6fc"],["b142","n45-n4-142-8ea0f761b0cd"],["b143","n45-n4-143-55461285d1e7"],["b144","n45-n4-144-3f7f87b54b8c"],["b146","n45-n4-146-9eb738e053c6"],["b147","n45-n4-147-e8023d8d3975"],["b148","n45-n4-148-35b682db8d66"],["b149","n45-n4-149-8f154c48c1cd"],["b150","n45-n4-150-6200317ab050"],["b151","n45-n4-151-dccab174c24e"],["b152","n45-n4-152-dd1a24d3c186"],["b153","n45-n4-153-c2f139fde064"],["b154","n45-n4-154-93d4c1b01dd8"],["b156","n45-n4-156-f552fff0aa6e"],["b157","n45-n4-157-449235680db2"],["b158","n45-n4-158-735d73b97a19"],["b289","n45-n4-289-fb6cdd06130e"],["b292","n45-n4-292-cf0a98c0a03b"],["b296","n45-n4-296-7bdd4802a101"],["b301","n45-n4-301-776d94cceb25"],["b302","n45-n4-302-f03911207752"],["b311","n45-n4-311-0a69c422f6dc"],["b314","n45-n4-314-9262f90ae5fb"],["b315","n45-n4-315-4b1c7d174f84"],["b335","n45-n4-335-a79ba4719199"],["b339","n45-n4-339-78654a0e7769"],["b342","n45-n4-342-ffba1c3bae16"],["b343","n45-n4-343-f95db3e12884"],["b345","n45-n4-345-b013faab5126"],["b350","n45-n4-350-827e5b4aa12e"],["b360","n45-n4-360-2e221a2651db"],["b362","n45-n4-362-64a89891cbb8"],["b268","n45-n4-268-16224cdc7edd"],["b269","n45-n4-269-8088ab2496b2"],["b270","n45-n4-270-92f3ab911be1"],["b271","n45-n4-271-e985f9692e4e"],["b273","n45-n4-273-94194b63634d"],["b274","n45-n4-274-bbaedb364f4d"],["b275","n45-n4-275-35432abaf9d8"],["b276","n45-n4-276-7abc980d78d4"],["b277","n45-n4-277-8bb8808b4434"],["b279","n45-n4-279-e5c8fe4a6bb1"],["b280","n45-n4-280-0b67cc5e0224"],["b281","n45-n4-281-1917842fa38b"],["b282","n45-n4-282-ad0f9288f125"],["b283","n45-n4-283-69a3d2e1c6d1"],["b284","n45-n4-284-23f9ffc8a9ef"],["b285","n45-n4-285-6ad9b9478243"],["b286","n45-n4-286-f6d5d82edd7f"],["b287","n45-n4-287-d71a32a4e215"],["b288","n45-n4-288-83e8aa9cc969"],["b290","n45-n4-290-0e9680f912fb"],["b291","n45-n4-291-b321d3bb0246"],["b293","n45-n4-293-e06fb6fa5bbd"],["b294","n45-n4-294-606b17a31625"],["b295","n45-n4-295-da903da94ecd"],["b297","n45-n4-297-ae5b75c8fd09"],["b298","n45-n4-298-2dccb373ed44"],["b299","n45-n4-299-6d9e8204d5b4"],["b300","n45-n4-300-5f49c71e610f"],["b303","n45-n4-303-806a0ea50e0d"],["b304","n45-n4-304-143ec3aa29e0"],["b306","n45-n4-306-c070ae0a481a"],["b307","n45-n4-307-c14d58fdacfd"],["b308","n45-n4-308-b480b19710fa"],["b309","n45-n4-309-ae33746b3d10"],["b310","n45-n4-310-f9c6e390ec38"],["b312","n45-n4-312-6c59b050831c"],["b313","n45-n4-313-e33b5de18b55"],["b332","n45-n4-332-c6add919591c"],["b333","n45-n4-333-6eaebe809f15"],["b334","n45-n4-334-85a29f492c02"],["b336","n45-n4-336-b41cc184ba15"],["b337","n45-n4-337-e1833c31f71e"],["b338","n45-n4-338-f96d5010612a"],["b340","n45-n4-340-03e094dc80af"],["b341","n45-n4-341-81cb6c3976e4"],["b344","n45-n4-344-21e8ab5ecba4"],["b346","n45-n4-346-597747731bf6"],["b347","n45-n4-347-33382e303fed"],["b348","n45-n4-348-01953b9d0539"],["b351","n45-n4-351-4119bc6e9af2"],["b352","n45-n4-352-6c0c364c80b8"],["b353","n45-n4-353-3f03afc6dcae"],["b354","n45-n4-354-c91c5e29b56f"],["b355","n45-n4-355-60651f7fa258"],["b356","n45-n4-356-62544361ee06"],["b357","n45-n4-357-f79ed645c466"],["b358","n45-n4-358-5f5fe01a37ad"],["b359","n45-n4-359-81ad3f867285"],["b361","n45-n4-361-1446c41eb038"],["b363","n45-n4-363-a55236fb55dd"],["b159","n45-n4-159-3991f657313d"],["b161","n45-n4-161-e175d1578923"],["b162","n45-n4-162-433f564c84b4"],["b163","n45-n4-163-f3c9c4f524be"],["b165","n45-n4-165-6da0f8099698"],["b167","n45-n4-167-e9772cb6ce9a"],["b168","n45-n4-168-1c3d82d92c26"],["b172","n45-n4-172-326575e12dde"],["b173","n45-n4-173-02025790eee4"],["b174","n45-n4-174-45e2c6eda98f"],["b176","n45-n4-176-18d1946a650d"],["b177","n45-n4-177-e80e565e4203"],["b178","n45-n4-178-d32745e83d6a"],["b179","n45-n4-179-b27ddfda3c4e"],["b180","n45-n4-180-9bca986b91bd"],["b182","n45-n4-182-d05ac9dc476e"],["b183","n45-n4-183-344e15301813"],["b184","n45-n4-184-05fada1eb8ec"],["b186","n45-n4-186-a46f2069478e"],["b187","n45-n4-187-228eac95d617"],["b189","n45-n4-189-eb2db6597cfd"],["b190","n45-n4-190-025cb1531f3c"],["b191","n45-n4-191-558d53878996"],["b192","n45-n4-192-c918583d45d8"],["b193","n45-n4-193-f982402f3cd3"],["b194","n45-n4-194-3c1fa103f123"],["b195","n45-n4-195-818437b1b5f0"],["b196","n45-n4-196-bc7a6948ee74"],["b200","n45-n4-200-fa07e816abba"],["b202","n45-n4-202-948aa6b1b8c9"],["b203","n45-n4-203-b7baace7d57a"],["b204","n45-n4-204-77765e4bb87a"],["b205","n45-n4-205-a772858767a7"],["b207","n45-n4-207-cf1d69a2cd5f"],["b208","n45-n4-208-22b4724d6b73"],["b210","n45-n4-210-3569f8ea143b"],["b211","n45-n4-211-0dc5d8f8ca2e"],["b212","n45-n4-212-5767c47a6d25"],["b213","n45-n4-213-ecfb755ae3a8"],["b215","n45-n4-215-51be6a56457a"],["b216","n45-n4-216-e90876061ab5"],["b217","n45-n4-217-2a5706cfb2fd"],["b218","n45-n4-218-c0e2075403b5"],["b219","n45-n4-219-27812e595695"],["b221","n45-n4-221-11cd348d2adc"],["b223","n45-n4-223-bef231a334c7"],["b224","n45-n4-224-8168c6b87d6d"],["b226","n45-n4-226-2bea9418239c"],["b227","n45-n4-227-299f93a0029d"],["b228","n45-n4-228-eceedf7385ea"],["b229","n45-n4-229-7ec9d3036685"],["b230","n45-n4-230-5e740059eed4"],["b232","n45-n4-232-ab8fabf28cd5"],["b233","n45-n4-233-9b3ed9946426"],["b234","n45-n4-234-8d684cd26c84"],["b238","n45-n4-238-d99854b3541a"],["b239","n45-n4-239-b8f2f9b5e36b"],["b240","n45-n4-240-4abb7ea7ee42"],["b241","n45-n4-241-fa45b55234a8"],["b242","n45-n4-242-4e5f10a477b7"],["b244","n45-n4-244-bb9f0ee2d12e"],["b245","n45-n4-245-e04c7b88d2e0"],["b246","n45-n4-246-9cda31e3a1dd"],["b249","n45-n4-249-2b1537fb4cbc"],["b256","n45-n4-256-b3976d520714"],["b259","n45-n4-259-0014a10ed3ad"],["b260","n45-n4-260-17c066c8c524"],["b261","n45-n4-261-32ba72ee38b4"],["b263","n45-n4-263-fbc12bc3afb7"],["b264","n45-n4-264-0b72260ff078"],["b265","n45-n4-265-ab9f5999ba72"],["b266","n45-n4-266-64b5777c4b19"],["b272","n45-n4-272-fa91cc4d7516"],["b316","n45-n4-316-349a2a341056"],["b318","n45-n4-318-66230bcd8e0e"],["b319","n45-n4-319-893fa3578dfe"],["b321","n45-n4-321-a5d01755e029"],["b322","n45-n4-322-7577efad03bd"],["b325","n45-n4-325-97933361b10e"],["b326","n45-n4-326-25c6603fbaa5"],["b327","n45-n4-327-8f9097d769dd"],["b329","n45-n4-329-9704e09d21d0"],["b330","n45-n4-330-ae62c5e12ce8"],["b331","n45-n4-331-09b26293ec13"],["b365","n45-n4-365-d3dca983edac"],["b366","n45-n4-366-3117315297ac"],["b367","n45-n4-367-3ebf0b94c35e"],["b375","n45-n4-375-a72557ef6d8c"],["b379","n45-n4-379-55d03d9fee8a"],["b380","n45-n4-380-9bb2c028c695"],["b381","n45-n4-381-b2f4cffa7c2f"],["b383","n45-n4-383-9c856247202c"],["b384","n45-n4-384-132d62a097a3"],["b386","n45-n4-386-9b6f98a371a3"],["b387","n45-n4-387-c7a1eb65c872"],["b388","n45-n4-388-9a51d6fddf17"],["b389","n45-n4-389-252ce7001cf4"],["b390","n45-n4-390-6db93f16bb35"],["b391","n45-n4-391-8ef14223e54c"],["b392","n45-n4-392-411153798da3"],["b394","n45-n4-394-b982ec3280bb"],["b395","n45-n4-395-b07d0da6bf8f"],["b397","n45-n4-397-503a226f5680"],["b399","n45-n4-399-5087c2858a78"],["b404","n45-n4-404-0ea0078930d4"],["b405","n45-n4-405-daa3a98040a7"],["b407","n45-n4-407-ef46f115fa6b"],["b408","n45-n4-408-35394ab92d4c"],["b411","n45-n4-411-bb9d5d9e7a16"],["b412","n45-n4-412-aeb909730d05"],["b413","n45-n4-413-076d136bd865"],["b414","n45-n4-414-d885770363d0"],["b416","n45-n4-416-a597e3df0440"],["b417","n45-n4-417-c136aa418caa"],["b418","n45-n4-418-5b22a6e5b22c"],["b420","n45-n4-420-f3741a57ec17"],["b421","n45-n4-421-80455a32330e"],["b422","n45-n4-422-42c09ebb1fb2"],["b423","n45-n4-423-2fa80f595a20"],["b424","n45-n4-424-7a74461d10ba"],["b426","n45-n4-426-d9ad71253eb6"],["b428","n45-n4-428-31dcb17628b5"],["b429","n45-n4-429-a7487eeb83c5"],["b432","n45-n4-432-3fffe39c9319"],["b433","n45-n4-433-6651fa61cac7"],["b434","n45-n4-434-f1210c2b19a6"],["b438","n45-n4-438-83b75a5eab53"],["b440","n45-n4-440-bf6496139178"],["b441","n45-n4-441-19c92cd64cd2"],["b445","n45-n4-445-b7028b0a965f"],["b448","n45-n4-448-3027edfc3f79"],["b451","n45-n4-451-1763e035e106"],["b454","n45-n4-454-a2e1a3950351"],["b455","n45-n4-455-4eab07870ed0"],["b456","n45-n4-456-d9cfb4504f71"],["b457","n45-n4-457-6383e6e319af"],["b459","n45-n4-459-afe812ec70a8"],["b460","n45-n4-460-30d7a5e9078f"],["b461","n45-n4-461-fe4e64a4509b"],["b463","n45-n4-463-ea2d49c8dd25"],["b467","n45-n4-467-75458a558c0d"],["b469","n45-n4-469-75e50a4fda9f"],["b470","n45-n4-470-b19225a9996b"],["b471","n45-n4-471-a23d51ba20fa"],["b472","n45-n4-472-516fec13f924"],["b474","n45-n4-474-9384e63a30a5"],["b476","n45-n4-476-bda4d6d62ebf"],["b477","n45-n4-477-634c5da699f0"],["b478","n45-n4-478-b63659462162"],["b479","n45-n4-479-5ccafb3810b3"],["b481","n45-n4-481-d63c980438f1"],["b482","n45-n4-482-cd888d431a46"],["b484","n45-n4-484-f2b9b675ae40"],["b485","n45-n4-485-18a04275b131"],["b487","n45-n4-487-281dde9e7745"],["b488","n45-n4-488-3a444b0f187a"],["b489","n45-n4-489-8e3a4e664a1a"],["b490","n45-n4-490-d64c4b5a9ae8"],["b491","n45-n4-491-3d0a29535959"],["b496","n45-n4-496-116591e2bb7e"],["b498","n45-n4-498-87a834c9f2dc"],["b499","n45-n4-499-87d9d5a42e9c"],["b500","n45-n4-500-dd82601c6347"],["b503","n45-n4-503-dc2e37f41100"],["b505","n45-n4-505-26b9dc224360"],["b506","n45-n4-506-b928ba570456"],["b508","n45-n4-508-d2e6111c118c"],["b509","n45-n4-509-28720dbc7cec"],["b510","n45-n4-510-a6f8b8b3d72c"],["b513","n45-n4-513-0f48e158121b"],["b515","n45-n4-515-68643a98c4bd"],["b516","n45-n4-516-6a17748e7143"],["b517","n45-n4-517-a7b4104018a9"],["b519","n45-n4-519-5e4e6649434d"],["b522","n45-n4-522-14aecc4e8c3a"],["b523","n45-n4-523-0a37516c9b69"],["b524","n45-n4-524-4be671fdfe59"],["b526","n45-n4-526-8f806b53187a"],["b528","n45-n4-528-bd1145ad1d88"],["b529","n45-n4-529-3bb9c605a1e2"],["b530","n45-n4-530-435fc6cf7b0a"],["b532","n45-n4-532-05fc892e0b43"],["b533","n45-n4-533-995999ad654b"],["b534","n45-n4-534-eab333af3947"],["b535","n45-n4-535-9d048e544fbd"],["b536","n45-n4-536-43bb2449189d"],["b538","n45-n4-538-812efa55f591"],["b539","n45-n4-539-1847323f7e23"],["b540","n45-n4-540-ae980d7cdf98"],["b541","n45-n4-541-66e7a691a907"],["b542","n45-n4-542-8e0cc78d0a65"],["b543","n45-n4-543-987daf943218"],["b545","n45-n4-545-debbea19bab6"],["b547","n45-n4-547-4e240aa414b9"],["b549","n45-n4-549-e8b9feb4365e"],["b552","n45-n4-552-b8a8334b6f94"],["b553","n45-n4-553-6a168a26d399"],["b555","n45-n4-555-d65d28e92882"],["b558","n45-n4-558-65be48fb4d19"],["b559","n45-n4-559-a051ab0ba80e"],["b563","n45-n4-563-9d7ddf75d2d5"],["b570","n45-n4-570-8cc43a720ee5"],["b571","n45-n4-571-06617e622708"],["b572","n45-n4-572-10a5780a5b81"],["b573","n45-n4-573-bd3f54295ec0"],["b575","n45-n4-575-07db2f68fa0c"],["b576","n45-n4-576-c404518c7bfc"],["b582","n45-n4-582-1813d0387a78"],["b584","n45-n4-584-adb1b942e5c4"],["b588","n45-n4-588-55c1080848e2"],["b599","n45-n4-599-24fcef8eb4dd"],["b603","n45-n4-603-51045b36f5b2"],["b619","n45-n4-619-177c3a71a39c"],["b621","n45-n4-621-614bbb19894c"],["b623","n45-n4-623-65e96f9f28ac"],["b636","n45-n4-636-0d497d80585b"],["b450","n45-n4-450-64b9dfd7dcdb"],["b594","n45-n4-594-fdc7767aa781"],["b512","n45-n4-512-d446a66ac888"],["b580","n45-n4-580-3df2d6a4c289"],["b495","n45-n4-495-cc93c50c7f3f"],["b537","n45-n4-537-8d093119509d"],["b370","n45-n4-370-d03451a0b531"],["b198","n45-n4-198-e6d2ed1644bd"],["b225","n45-n4-225-e999986c9319"],["b606","n45-n4-606-1f702de4a0cc"],["b626","n45-n4-626-79f19ffcbb1a"],["b589","n45-n4-589-91f6fa0fe840"],["b617","n45-n4-617-94fbe9bcd472"],["b597","n45-n4-597-94832819d946"],["b220","n45-n4-220-cbd96247da70"],["b206","n45-n4-206-76d48834a4b8"],["b566","n45-n4-566-807a7c37b5ed"],["b608","n45-n4-608-1b65d49c8af0"],["b625","n45-n4-625-bc100075ae0e"],["b267","n45-n4-267-d06f1b6600d2"],["b197","n45-n4-197-13757f07ffa9"],["b634","n45-n4-634-c7712a8a6b5f"],["b616","n45-n4-616-f8b2858dc21b"],["b486","n45-n4-486-f629eedb3758"],["b627","n45-n4-627-e838b6551010"],["b222","n45-n4-222-9a78e3a7999d"],["b452","n45-n4-452-141c60ac6d15"],["b525","n45-n4-525-0028f32d45d0"],["b615","n45-n4-615-aef9b46e9931"],["b364","n45-n4-364-2b6c040e4053"],["b607","n45-n4-607-20bc49ce1de8"],["b3","n45-n4-3-943d1ce32ee7"],["b544","n45-n4-544-7d37eda21016"],["b374","n45-n4-374-9cc89ad6da2e"],["b369","n45-n4-369-70e838020063"],["b554","n45-n4-554-3f608ffb978e"],["b199","n45-n4-199-c23fab79a25b"],["b632","n45-n4-632-ea783fc48665"],["b624","n45-n4-624-e30035be2a93"],["b610","n45-n4-610-50771c852b7e"],["b402","n45-n4-402-25a8fc9a4ed8"],["b546","n45-n4-546-4aeddc3b1167"],["b425","n45-n4-425-582121df45f2"],["b160","n45-n4-160-8cf8af507aaf"],["b431","n45-n4-431-fc4aef2a398c"],["b631","n45-n4-631-5b3145963a2a"],["b419","n45-n4-419-d567afb0044b"],["b378","n45-n4-378-669e75026f1c"],["b550","n45-n4-550-ef62fbfbc626"],["b602","n45-n4-602-8926ce0750bf"],["b622","n45-n4-622-f9f4a7d9c15d"],["b595","n45-n4-595-8f09bdf17ba5"],["b581","n45-n4-581-2194a34ae131"],["b494","n45-n4-494-a32f4a32ec24"],["b13","n45-n4-13-c084b6de85a4"],["b155","n45-n4-155-1810049dcd0b"],["b164","n45-n4-164-4172b826c929"],["b166","n45-n4-166-bbb04cce5a45"],["b169","n45-n4-169-13ed9d0285c9"],["b170","n45-n4-170-ab6d558afe58"],["b171","n45-n4-171-d3cd2218c266"],["b175","n45-n4-175-ccc568ac6cb1"],["b181","n45-n4-181-dfe1e67b6fe3"],["b185","n45-n4-185-064d64faa43c"],["b188","n45-n4-188-73a20669446a"],["b201","n45-n4-201-0c81e720961b"],["b209","n45-n4-209-ee4787211f0a"],["b214","n45-n4-214-fc9ae0614a90"],["b235","n45-n4-235-142bc1dc76e4"],["b236","n45-n4-236-170f1cd7331f"],["b237","n45-n4-237-ae3904f1055e"],["b243","n45-n4-243-040a40461ae7"],["b247","n45-n4-247-d5d9b97fed60"],["b248","n45-n4-248-cab8905ba75e"],["b250","n45-n4-250-b8721b9a7438"],["b251","n45-n4-251-e914f436f0cd"],["b252","n45-n4-252-0aa8cafd7896"],["b253","n45-n4-253-fb0696834d83"],["b254","n45-n4-254-2dd8a393faf0"],["b255","n45-n4-255-e667da9f723f"],["b262","n45-n4-262-f04b7035bfe1"],["b278","n45-n4-278-f632c0cdacbe"],["b317","n45-n4-317-dacf1c74c521"],["b323","n45-n4-323-dcd62e3d1a39"],["b371","n45-n4-371-c62dabe77208"],["b372","n45-n4-372-b917053641e4"],["b373","n45-n4-373-38d162156355"],["b382","n45-n4-382-62ef40cf3eff"],["b385","n45-n4-385-7eed2fcc511c"],["b393","n45-n4-393-23f439850ed6"],["b396","n45-n4-396-7500b37a480e"],["b400","n45-n4-400-574118d9a71b"],["b406","n45-n4-406-611f3790d3a3"],["b409","n45-n4-409-e3c039f4158f"],["b427","n45-n4-427-6ee70716c610"],["b435","n45-n4-435-6111cd9a6f15"],["b436","n45-n4-436-5e997a9ee37d"],["b442","n45-n4-442-83fc3b9835ca"],["b443","n45-n4-443-9e28f01776f8"],["b444","n45-n4-444-be6354a9907c"],["b446","n45-n4-446-a7a1a9f115b6"],["b447","n45-n4-447-ece1700aaa49"],["b453","n45-n4-453-83508e5fc144"],["b462","n45-n4-462-177a10887d26"],["b465","n45-n4-465-b7f78be61b00"],["b468","n45-n4-468-7075649ef00e"],["b473","n45-n4-473-563aed3b053a"],["b475","n45-n4-475-73c63a242bb8"],["b480","n45-n4-480-7d695923b334"],["b483","n45-n4-483-5e08f8175c53"],["b492","n45-n4-492-fdaa0bc5e654"],["b497","n45-n4-497-8677dc745a63"],["b501","n45-n4-501-f91833870aca"],["b502","n45-n4-502-3897539f2b5d"],["b507","n45-n4-507-339a6970f9ae"],["b511","n45-n4-511-de0c3c05da51"],["b518","n45-n4-518-d496a45593d0"],["b520","n45-n4-520-30db96f50206"],["b521","n45-n4-521-6527dbb77ffd"],["b527","n45-n4-527-4ab869243e93"],["b551","n45-n4-551-ea9fe04a854d"],["b556","n45-n4-556-04032d4e47d5"],["b557","n45-n4-557-ac06e5bf0c1a"],["b560","n45-n4-560-e582353a7c60"],["b561","n45-n4-561-68307fa2f79e"],["b562","n45-n4-562-97ab0e1bc2a8"],["b564","n45-n4-564-96b4290a61dd"],["b565","n45-n4-565-0253775497e8"],["b567","n45-n4-567-7d8c38206c1b"],["b569","n45-n4-569-6e1221d5cdd8"],["b574","n45-n4-574-540839976db8"],["b577","n45-n4-577-61efaf856ecd"],["b578","n45-n4-578-451b3f64ac36"],["b579","n45-n4-579-2e36f4b639d2"],["b585","n45-n4-585-16edf10e45d5"],["b586","n45-n4-586-58f3fbcb30e9"],["b591","n45-n4-591-b43ad3d573fa"],["b592","n45-n4-592-0e2bdd0136b8"],["b593","n45-n4-593-5d51ac18c35d"],["b596","n45-n4-596-5501830c73e0"],["b598","n45-n4-598-181acf208a03"],["b600","n45-n4-600-057eab7a1964"],["b601","n45-n4-601-e0592248ec26"],["b604","n45-n4-604-566b708a6c74"],["b609","n45-n4-609-0871d60752bf"],["b611","n45-n4-611-d013b5b2c8e2"],["b612","n45-n4-612-af37fe8f581f"],["b614","n45-n4-614-b7d36d6395d3"],["b618","n45-n4-618-98570ea2c68e"],["b620","n45-n4-620-519e0a44be60"],["b628","n45-n4-628-f6739ddf4cda"],["b629","n45-n4-629-fab1a6e58b47"],["b630","n45-n4-630-dca66fdb0296"],["b633","n45-n4-633-af59c81b7d99"],["b635","n45-n4-635-9f9dce4f951d"]])
 const finishedArtCaptions=new Map([])
 function artCaption(id){
  const caption=finishedArtCaptions.get(id)
  return caption?'<p class="fcCaption" lang="zh-CN">画面 · '+caption+'</p>':''
 }
 function photo(id){
  const name=actionScenes.get(id);return name?'vocab-action/'+name+'.webp':null
 }
 // Mount a single photo with the prompt; feedback updates only the left column.
 function spellPromptArt(host,id,group=false){
  const src=photo(id);
  if(!host||!src||host.querySelector('.spell-result-art'))return;
  if(group){
   const copy=document.createElement('div');
   copy.className='spell-result-copy';
   copy.append(...host.childNodes);
   host.append(copy);
  }
  const img=new Image();
  img.className='spell-result-art spell-prompt-art';
  img.alt='本题配图';
  img.decoding='async';
  img.width=img.height=600;
  img.src=src;
  host.classList.add('spell-result-with-art','spell-prompt-with-art','n4SpellArt');
  host.append(img);
 }
 function spellResultNotes(host,id,sense){
  if(!host)return;
  const [w,k]=wordBank[id],pos=window.BiyoriWordPOS?.render('N4',+id.slice(1),'',w);
  if(pos&&!host.querySelector('.spell-result-pos'))host.insertAdjacentHTML('afterbegin','<div class="spell-result-pos">'+pos+'</div>');
  const img=host.closest('.n4SpellArt')?.querySelector('.spell-result-art');
  if(!img)return;
  img.alt='「'+w+'」的词卡配图';
  if(sense&&['一日','開く'].includes(w)){
   const note=document.createElement('small');
   note.textContent='右图是原词卡「'+w+'（'+BiyoriReadingDisplay.kana(k)+'）」的配图，不是本次其他读法的例句。';
   host.append(note);
  }
 }
 function art(id){
  const actionScene=photo(id)
  if(actionScene)return '<div class="n4Art" data-n4-picture="action" aria-hidden="true" style="--wash:#e2f0eb;aspect-ratio:1"><img alt="" decoding="async" width="600" height="600" src="'+actionScene+'" style="inset:0;width:100%;height:100%;object-fit:cover;filter:none"></div>'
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
  const addons=window.N4StudyAddons;
  const jp=parts.map(([surface,reading,marked])=>{const x=reading?ruby(surface,reading):esc(surface);return marked?'<strong class="blue">'+x+'</strong>':x}).join('')
  return '<div class="n4Sheet">'+(head?'<div class="n4Head">'+head+'</div>':'')+'<div class="n4Entry"><div class="n4Term">'+(addons?addons.reading(k):'<div lang="ja" class="n4Kana">'+esc(k)+'</div>')+'<h2 lang="ja" class="'+(w.length>4?'long':'')+'">'+esc(w)+'</h2>'+(addons?.reading(k,true)||'')+(addons?.pitch(id,w,k)||'')+(window.BiyoriWordPOS?.render('N4',+id.slice(1),'',w)||window.BiyoriWordUsage?.marks(w,k)||'')+alt+'<p>'+esc(N4Groups.clue(id))+'</p><button '+soundAttrs+' data-study-word-id="'+esc(id)+'" class="n4Speak">'+sound+' '+(ai?'听单词':native[1])+'</button>'+(ai&&native[0]?btn('真人录音','n4native '+id,'legacy-word-voice'):'')+N4Audio.controls()+'</div>'+art(id)+'</div>'+artCaption(id)+
   '<div class="n4Example"><div class="row"><small>例句</small><div class="n4ExampleTools"><button type="button" id="n4Translate" aria-controls="n4Chinese" aria-expanded="'+showCn+'">'+(showCn?'隐藏中文':'显示中文')+'</button>'+btn(sound+' 朗读','n4example '+id)+btn('慢速 0.68×','n4slow '+id)+N4Audio.controls(true)+'</div></div><div class="jp" lang="ja">'+jp+'</div><p id="n4Chinese" '+(showCn?'':'hidden')+' lang="zh-CN">'+esc(zh)+'</p></div>'+(addons?.memory(id,w,k,parts.map(x=>x[0]).join(''))||'')+'<div class="n4Actions">'+actions+'</div></div>'
 }
 function bindScene(){
  const toggle=$('n4Translate');if(!toggle)return
  toggle.onclick=()=>{
   showCn=!showCn;$('n4Chinese').hidden=!showCn
   toggle.textContent=showCn?'隐藏中文':'显示中文';toggle.setAttribute('aria-expanded',String(showCn))
   try{localStorage.setItem('biyori-n4-show-cn',showCn?'1':'0')}catch{}
  }
 }
 function arrange(){
  const card=$('n4Stage').querySelector('.n4Sheet:has(>.n4Entry)'),entry=card?.querySelector('.n4Entry');
  const term=entry?.querySelector('.n4Term'),art=entry?.querySelector('.n4Art'),heading=term?.querySelector('h2');
  if(!art||!heading)return;
  const create=className=>Object.assign(document.createElement('div'),{className});
  const media=create('focusMedia'),picture=create('focusPicture'),context=create('focusContext'),meta=create('focusWordControls');
  while(heading.nextSibling)meta.append(heading.nextSibling);
  term.append(meta);picture.append(art);
  const caption=card.querySelector('.fcCaption');if(caption)picture.append(caption);
  for(const child of card.querySelectorAll(':scope > .n4Example,:scope > .wu-memory'))context.append(child);
  media.append(picture,context);entry.append(media);card.classList.add('focusCard');
 }
 function landing(){
  mount();
  const board=$('n4Board'),entry=$('n4Entry');
  board.classList.remove('focusTest','focusGroup','focusShelf');board.classList.add('focusLanding');
  $('n4Stage').replaceChildren();$('n4Setup').hidden=true;entry.hidden=false;
  entry.innerHTML='<h1 id="n4EntryTitle">N4 词汇</h1><p>背一组词，或到词库查找单词。</p><div class="focusEntryActions">'+
   (db.n4Group?link('继续本组','four-group','btn main'):'<button type="button" id="n4Quick" class="main">开始背词</button>')+
   link('查看词库','four-library','btn')+'</div><div id="n4QuickSetup" hidden></div><details class="focusSecondary"><summary>复习和错题</summary><div class="focusEntryActions">'+
   link('到期听写','four-due')+link('错题本','four-errors')+'</div></details>';
  if($('n4Quick'))$('n4Quick').onclick=()=>{
   const setup=$('n4QuickSetup');setup.hidden=false;
   setup.innerHTML='<label for="n4QuickSize">这组背几个词？</label><select id="n4QuickSize">'+[5,10,15,20].map(n=>'<option '+(n===10?'selected':'')+'>'+n+'</option>').join('')+'</select><button type="button" id="n4QuickStart" class="main">开始本组</button><p id="n4QuickStatus" role="status"></p>';
   $('n4QuickSize').focus();
   $('n4QuickStart').onclick=()=>{if(!N4Groups.quick(+$('n4QuickSize').value))$('n4QuickStatus').textContent='没有可开始的新词组，可到词库或复习练习。'};
  };
  update();window.scrollTo(0,0);
 }
 function browse(id,study=false){
  if(id)window.BiyoriResume?.mark('n4-card',{id,phase:study?'new':'card'})
  if(!id){mount();id=pool()[0]||order[0]}
  const i=order.indexOf(id),x=db.v[id]
  const offer=!db.n4Group&&!db.n4Done?.includes(id)
  const canStartReading=!study&&canStudyN4(id)&&vlist().count<db.s.newV
  const startReading=canStartReading?'<a class="n4StudyStart" href="#four-study/'+id+'">背这个词</a>':''
  const join='<button type="button" id="n4Join">从此词开始一组（10 词）</button>'
  keepList=true
  frame(study?'<strong>今日学习</strong>':'<button id="n4Lookup" class="fcLookup" aria-controls="n4Aside">查词</button>',study?link('返回词库','four-library'):switches(id,'card'),
   card(id,'data-act="n4card '+id+'"','<span>第 '+(Math.floor(i/step)+1)+' 组　·　'+(i+1)+' / '+four.length+'</span><span>'+tags[bucket(id)]+'</span>',
   study?btn('需加强','weak '+id,'n4Again')+'<button id="n4Single" class="main" data-act="confirm '+id+'">认识，拼写确认</button>':
    btn('‹ 上一词','n4prev')+btn('下一词 ›','n4next')+startReading)+
    (!study?'<p id="n4WordGuide">翻词不计进度；拼写通过才算已学。</p>':'')+
    (offer||study||x?.due?'<div class="fcExtras">'+(offer?join:'')+(study?btn('换一个','skip '+id):x?.due?'<small>下次复习 '+esc(x.due)+'</small>':'')+'</div>':'')+
    fold('搭配与语法',related(id)),id)
  courseWordAid.expose(id)
  if(offer)$('n4Join').onclick=()=>N4Groups.recognize(id)
  const isShelf=location.hash==='#four-library';
  $('n4Board').classList.toggle('focusShelf',isShelf);
  if(isShelf){$('results').scrollTop=Number(readShelf().offset)||0;$('n4Aside').scrollIntoView({block:'start'});}
  else if(Array.isArray(window.history.state?.n4Open)){
    [...$('n4Stage').querySelectorAll('details')].forEach((el,i)=>el.open=window.history.state.n4Open.includes(i));
  }
  if(!isShelf){
   const ids=pool(),at=ids.indexOf(id);
   if(at>=0&&ids.length>1)window.BiyoriCardFlip?.warm(photo(ids[(at+1)%ids.length]),photo(ids[(at+ids.length-1)%ids.length]));
   const stage=$('n4Stage');
   const auto=window.BiyoriCardControls?.bind(stage,{
    active:()=>stage.querySelector('[data-study-word-id]')?.dataset.studyWordId===id&&!$('n4Board').classList.contains('focusShelf'),
    previous:stage.querySelector('[data-act="n4prev"]'),next:stage.querySelector('[data-act="n4next"]'),
    example:stage.querySelector('[data-act^="n4example "]'),stop,
    autoRead:ok=>!window.BiyoriQuiet?.enabled?.()&&speak(wordBank[id][1],id,false,false,false,()=>{if(ok()&&!window.BiyoriQuiet?.enabled?.())playN4Example(id)},false,true),
    loop:{level:'N4',ids,current:id,gloss:wordBank[id][2],anchor:stage.querySelector('.n4Speak')}
   });
   if(!auto&&db.s.auto!==false&&!window.BiyoriQuiet?.enabled?.())playN4Card(id,window.BiyoriCardControls?.mode()!=='off')
  }
 }
 function practice(id,hear,body,study=false){
  frame('<strong>'+(study?'今日拼写':'单词练习')+'</strong>',study?link('返回本词','four-study/'+id)+link('返回词库','four-library'):switches(id,hear?'hear':'spell'),'<div class="n4Sheet n4Test">'+body+'</div>',null,hear?'hear':'spell')
  $('n4Board').classList.toggle('focusTest',!hear)
  if(!hear)spellPromptArt($('n4Stage').querySelector('.n4Test'),id)
  $('answer')?.setAttribute('aria-label',hear?'听写答案':'拼写答案')
  $('feedback')?.setAttribute('aria-live','polite')
 }
 function group(g,id,cardHtml,retryOnly=false){
  const expected=g.queue[0],label=expected&&N4Groups.needsReading(expected)&&
   ({spelling:'提示读音',recall:'默写读音'}[g.phase])
  const inside=Ten.choice(g.phase)?cardHtml:cardHtml.replace('class="n4Sheet">','class="n4Sheet">'+Ten.track(g.phase,label)).replace('class="n4Sheet n4Test">','class="n4Sheet n4Test">'+Ten.track(g.phase,label))
  frame(retryOnly?'<strong>错题复测</strong>':'<strong>分组学习 · '+g.ids.length+' 词</strong>',retryOnly?'<button id="n4RetryBack">返回错题本</button>':'<button type="button" id="changeN4Group">重选分组</button>'+(g.focus?link('暂停','four'):link('返回词库','four-library')),inside,id,g.phase==='study'?null:['spelling','recall'].includes(g.phase)?'spell':'hear',g.phase==='study')
  $('n4Board').classList.toggle('focusGroup',g.phase==='study')
  const spelling=['spelling','recall'].includes(g.phase)
  $('n4Board').classList.toggle('focusTest',spelling)
  if(spelling&&expected)spellPromptArt($('groupFeedback')?.parentElement,expected,true)
  if(g.phase==='study'){
   const head=$('n4Stage').querySelector('.n4Head');
   if(head){const controls=document.createElement('span');controls.className='focusHeadNav';controls.append(...$('n4Modes').childNodes);head.append(controls)}
   if(window.scrollY)window.scrollTo({top:0,behavior:'instant'})
   window.BiyoriCardFlip?.warm(photo(g.ids[g.cursor+1]),photo(g.ids[g.cursor-1]));
  }else $('n4Left').scrollIntoView?.({block:'start'})
 }
 function change(delta){
  const ids=pool();if(!ids.length)return
  const idx=ids.indexOf(current),id=ids[idx<0?0:(idx+delta+ids.length)%ids.length]
  if(location.hash==='#word/'+id)return browse(id)
  location.hash='word/'+id
 }
 function filter(f){mode=f;listings(true);writeShelf()}
 return {update,listings,landing,browse,practice,group,change,filter,card,sound,spellResultNotes}
})()
