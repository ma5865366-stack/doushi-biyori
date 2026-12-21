/* Grammar map only. Resume depends on validated existing state; no new storage keys. */
const GrammarHome=(()=>{
 'use strict';
 const e=x=>esc(x??'');
 const symbol=(path,extra='')=>'<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" '+extra+'>'+path+'</svg>';
 const blocks=symbol('<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>');
 const LEVELS=[
  ['5','基础起步','#g-catalog','助词、活用、简单造句'],
  ['4','基础进阶','#g-catalog','条件、授受、复句'],
  ['3','中级表达','grammar-n32.html#n3','复句、推测、转折'],
  ['2','中高级表达','grammar-n32.html#n2','复杂逻辑与书面表达'],
 ];
 const ordered=level=>globalThis.BiyoriGrammarPath?.path(list,level)||list.filter(a=>a.ch[0]===level);
 const first=()=>ordered('5')[0]||list[0];
 const sections=()=>['5','4'].flatMap(level=>(globalThis.BiyoriGrammarPath?.sections(list,level)||
  [{title:'原有目录',rows:list.filter(a=>a.ch[0]===level),number:1,hint:''}])
  .map(unit=>({...unit,level})));
 const palette=[['key','重点'],['rule','接续'],['example','正确例句'],['trap','易错']];
 let fLevel='',fStatus='',fPriority='',fQuery='';
 const tiers={SS:'核心必练',A:'重点掌握',B:'补充掌握'};
 const reviewCore=new Set(['relative','past','ix','place','person','obj','kara','auto','ga','experience']);
 const needsReview=id=>reviewCore.has(id)||(globalThis.GrammarPriorities?.retest?.includes?.(id)??false);
 function tier(id){
  const labels=globalThis.GrammarPriorities?.byId;
  if(!labels||!Object.hasOwn(labels,id))return '';
  const val=labels[id];
  return typeof val==='string'&&Object.hasOwn(tiers,val)?val:'';
 }
 function focusBadge(id){
  const t=tier(id);
  if(!t)return '';
  const info=globalThis.GrammarPriorities;
  const baseline=Array.isArray(info?.baselineOnly)&&info.baselineOnly.includes(id);
  const title=baseline?'原表未单列，暂标 A':'学习优先级：'+t+' · '+tiers[t];
  return '<span class="gh-keymark" data-priority="'+t+'" title="'+title+'">'+t+' · '+(baseline?'暂定':tiers[t])+'</span>';
 }
 const legend=()=>'<div class="gh-legend" aria-label="教学颜色说明">'+palette.map(([name,t])=>'<span class="gh-'+name+'"><i aria-hidden="true"></i>'+t+'</span>').join('')+'</div>';
 const upper=s=>String(s||'').normalize('NFKC').toLocaleLowerCase();
 function legacy(){
  const r=db.resume;
  if(!r||!Object.hasOwn(by,r.id)||!Number.isInteger(r.i)||r.i<0||r.i>7||!Number.isInteger(r.idx)||!by[r.id].examples[r.idx])return null;
  if(r.round&&(!Array.isArray(r.round.h)||r.round.h.length>=10||r.round.id!==r.id))return null;
  const a=by[r.id];
  return {kind:'legacy',name:a.name,level:a.ch[0],detail:'继续上次停下的题目',id:a.id};
 }
 function primary(){
  let x=GrammarStudio.homeResume();
  const legacyRound=legacy();
  // An actual pending question beats an unused or next-in-sequence bookmark.
  if(!x||x.pending===false)x=legacyRound||x;
  if(x?.kind==='legacy'){
   return {current:x,html:'<button type="button" class="gh-start" data-act="resume"><span><b>继续上次学习</b><small>N'+e(x.level)+' · '+e(x.name)+' · '+e(x.detail)+'</small></span></button>'};
  }
  if(x){
   return {current:x,html:'<a class="gh-start" href="#'+e(x.href)+'"><span><b>继续上次学习</b><small>N'+e(x.level)+' · <span lang="ja">'+e(x.name)+'</span> · '+e(x.detail)+'</small></span></a>'};
  }
  const a=first();
  return {current:null,html:a?'<a class="gh-start" href="#studio/'+e(a.id)+'/line"><span><b>从 N5 开始</b><small lang="ja">'+e(a.name)+' · 第一个语法点</small></span></a>':''};
 }
 function item(a){
  return '<a class="block gh-card" href="#learn/'+e(a.id)+'"><div class="row spread"><div class="gh-card-label"><b lang="ja">'+e(a.name)+'</b>'+focusBadge(a.id)+(needsReview(a.id)?'<span class="gh-retest">优先复测</span>':'')+'</div>'+badge(a.id)+'</div><small>'+e(a.mean)+'</small></a>';
 }
 function map(){
  const {current,html}=primary();
  const labels=LEVELS.map(([n,title,target,help])=>{
   const here=current?.level===n?'<small class="gh-last">上次学习</small>':'';
   const inner='<strong>N'+n+'</strong><span class="book-level-label"><b>'+title+'</b>'+here+'<small>'+help+'</small></span><span class="book-next" aria-hidden="true">›</span>';
   return target[0]==='#'?'<button type="button" data-gh-level="'+n+'" class="gh-level">'+inner+'</button>':
    '<a href="'+target+'" class="gh-level">'+inner+'</a>';
  }).join('');
  const point=(current&&by[current.id])||first();
  const start=point?'<div class="book-pick"><div class="book-tag">N'+e(point.ch[0])+'　·　'+(current?'上次的语法':'从这句开始')+'</div><h1 id="gh-title" lang="ja">'+e(point.name)+'</h1><p>'+e(point.mean)+'</p></div>':'<h1 id="gh-title">语法地图</h1>';
  app.innerHTML='<div class="gn-map gh-map">'+
  '<section class="book-lead" aria-labelledby="gh-title">'+start+
  '<div class="book-cta">'+html+'<a class="book-group" href="grammar-group.html">'+blocks+'分组复习 <small>保留原分组</small></a></div></section>'+
  '<section class="gh-levels" aria-labelledby="gh-lv-title"><div class="gh-head"><h2 id="gh-lv-title">语法目录</h2><small>按级别选择</small></div><div class="gh-level-grid">'+labels+'</div></section>'+
  '<section class="gh-learning-route" aria-labelledby="gh-route-title"><div class="gh-head"><h2 id="gh-route-title">按顺序学</h2></div><p>参考《标日》的先修思路编排，先学会基本句和活用，再进复句。不是教材逐课复刻，也不改变原记录。</p>'+GrammarStudio.lineLinks()+'</section>'+
  '<details class="gh-tools"><summary>学习工具<span>造句、辨析、复习</span></summary>'+
  '<div class="gh-shortcuts">'+link('提示造句','compose')+link('综合练习','mix')+link('易混辨析','contrast')+link('动词变形表','forms')+link('全部薄弱点','wrong')+
  '<a class="btn" href="grammar-n32.html#mix">N3 / N2 易混辨析</a></div></details>'+
  '<div class="gn-catalog" id="g-catalog" tabindex="-1"><div class="gh-head"><h2>基础语法目录</h2><small>按新学习顺序</small></div>'+
  '<div class="gn-search"><input type="search" id="search" aria-label="搜索基础语法" placeholder="搜语法、接续、中文或例句" value="'+e(fQuery)+'"><select id="level" aria-label="按级别筛选"><option value="">全部级别</option><option value="5">N5</option><option value="4">N4</option></select><select id="filter" aria-label="按学习状态筛选"><option value="">全部状态</option>'+states.map((s,i)=>'<option value="'+i+'">'+e(s)+'</option>').join('')+'</select>'+(Object.keys(globalThis.GrammarPriorities?.byId||{}).length?'<select id="g-priority" aria-label="按学习优先级筛选"><option value="">全部优先级</option><option value="retest">优先复测</option>'+Object.entries(tiers).map(([p,l])=>'<option value="'+p+'">'+p+' · '+l+'</option>').join('')+'</select>':'')+'</div>'+
  legend()+(globalThis.GrammarPriorities?.byId?'<p class="gh-legend-caption">SS / A / B 是学习优先级，不是掌握程度。原表未单列的条目暂标 A。</p>':'')+'<div class="catalog-tools"><span role="status" id="g-count"></span><button type="button" id="g-reset" hidden>清除筛选</button></div><div id="results"></div></div>'+
  '<small class="gn-sources">编排参考 <a href="https://www.pep.com.cn/products/jc/dwhytsh/201711/t20171107_1920490.shtml">人民教育出版社《新版中日交流标准日本语》</a>。分级是学习参考，非官方考纲。 <a href="https://jlptsensei.com/jlpt-n5-grammar-list/">JLPT Sensei</a> · <a href="https://bunpro.jp/grammar_points">Bunpro</a> · <a href="https://japanesetest4you.com/pdf/jt4u-infographic-n4-4-printable.pdf">JapaneseTest4You</a></small></div>';
  $('level').value=fLevel;$('filter').value=fStatus;if($('g-priority'))$('g-priority').value=fPriority;
  function update(){
   fQuery=$('search').value.trim();fLevel=$('level').value;fStatus=$('filter').value;fPriority=$('g-priority')?.value||'';
   const term=upper(fQuery);
   const visible=sections().filter(u=>!fLevel||u.level===fLevel).map(u=>({...u,matches:u.rows.filter(a=>{
    if(fStatus!==''&&state(a.id)!==Number(fStatus)||(fPriority==='retest'?!needsReview(a.id):fPriority&&tier(a.id)!==fPriority))return false;
    return !term||[a.name,a.mean,a.rule,a.ch,u.title,...SceneSingle.bank(a).flatMap(x=>[x.ja,x.zh,x.scene]),...a.examples.map(x=>x.ja)].some(x=>upper(x).includes(term));
   })})).filter(u=>u.matches.length);
   const filtered=!!(term||fLevel||fStatus||fPriority);
   const count=visible.reduce((total,u)=>total+u.matches.length,0);
   $('g-count').textContent=(fLevel?'N'+fLevel+' · ':'')+count+' 条语法';
   $('g-reset').hidden=!filtered;
   for(const el of app.querySelectorAll('[data-gh-level]'))el.setAttribute('aria-pressed',String(el.dataset.ghLevel===fLevel));
   $('results').innerHTML=visible.length?visible.map((u,i)=>fold('N'+u.level+' · '+String(u.number).padStart(2,'0')+'　'+e(u.title)+' · '+u.matches.length,
    '<p class="gh-unit-hint">'+e(u.hint)+'</p>'+grid(u.matches.map(item).join('')),!!(term||fStatus||fPriority||i===0))).join(''):'<p class="gh-empty" role="status">没有匹配项，试试清除筛选。</p>';
  }
  for(const k of ['search','level','filter','g-priority'])$(k)?.addEventListener('input',update);
  update();
  // This event lives on the replaced subtree rather than in the app router.
  const root=app.querySelector('.gh-map');
  root.addEventListener('click',ev=>{
   if(ev.target.closest('#g-reset')){
    for(const id of ['level','filter','g-priority','search']){const field=$(id);if(field)field.value='';}
    update();$('search').focus();return;
   }
   const b=ev.target.closest('button[data-gh-level]');
   if(!b)return;
   $('level').value=b.dataset.ghLevel;$('filter').value='';if($('g-priority'))$('g-priority').value='';$('search').value='';update();
   $('g-catalog').focus({preventScroll:true});$('g-catalog').scrollIntoView({block:'start'});
  });
 }
 function routeNote(a){
  const unit=sections().find(u=>u.rows.includes(a));
  const path=ordered(a.ch[0]),index=path.indexOf(a),next=path[index+1];
  if(!unit||index<0)return '';
  return '<div class="gh-unit-note"><small>学习主线 · 第 '+unit.number+' 单元 · '+e(unit.title)+' · '+(index+1)+' / '+path.length+'</small>'+
   (next?link('下一语法：'+e(next.name),'learn/'+next.id,'btn'):'<small>本级主线末尾</small>')+'</div>';
 }
 return {map,focusBadge,routeNote};
})();

// Keep navigation a single row; dismiss the route picker on selection or Escape.
(()=>{
 const menu=document.getElementById('book-nav-menu');
 if(!menu)return;
 document.addEventListener('click',event=>{
   if(menu.open&&(!menu.contains(event.target)||event.target.closest('a')))menu.open=false;
 });
 document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&menu.open){menu.open=false;menu.querySelector('summary')?.focus();}
 });
 window.addEventListener('hashchange',()=>{menu.open=false;});
})();
