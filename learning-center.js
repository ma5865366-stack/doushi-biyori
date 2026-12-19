(() => {
  'use strict';
  const $=id=>document.getElementById(id),ev=window.BiyoriEvidence,day=window.BiyoriDay,notebook=window.BiyoriNotebookView;
  const message=s=>{$('status').textContent=s;$('status').hidden=!s};
  function showProgress(id,done,total,label){
    $(id+'Value').textContent=done===null?'记录暂时无法读取':label+' '+done.toLocaleString('zh-CN')+' / '+total.toLocaleString('zh-CN');
    $(id).hidden=done===null;
    $(id+'Left').textContent=done===null?'':done===total?(id==='words'?'可练词条已全部通过':'已完成全部自评'):
      '还有 '+(total-done).toLocaleString('zh-CN')+(id==='words'?' 词未通过':' 项未自评');
    if(done!==null){$(id).max=total;$(id).value=done}
  }
  function paint(){
    const d=new Date();
    $('today').textContent=(d.getMonth()+1)+' 月 '+d.getDate()+' 日';
    $('today').dateTime=ev.ymd(d);
    const n=day.n2();
    showProgress('words',n.passed,n.wordTotal,'已通过');
    showProgress('grammar',n.marked,n.grammarTotal,'已自评');
    $('scope').textContent='本站学习进度，不是考试预测。'+n.pending+' 个待核定词不参与判分。词库通过与语法自评不等于稳定掌握。';
    $('examples').replaceChildren();
    let data;
    try{data=day.timeline()}
    catch{
      message('无法读取本机小结。请检查浏览器存储设置。');
      $('metric').textContent='暂无可核对的记录';$('comparison').textContent='';
      $('todayStats').replaceChildren();$('moreStats').textContent='';paintReview(null);
      return;
    }
    const {now,before}=data,count=now.independent.length;
    const metrics=[
      ['已作答',now.attempts,'题'],['首次独立答对',now.independentAnswers,'题'],['提示后答对',now.assisted,'题'],
      ['答错',now.errors,'题'],['原题订正',now.corrected,'题'],['错后跨天验证',now.verified,'题'],
      ['词汇新语境验证',now.novelWordPoints,'项'],
      ['累计稳定掌握',data.stable.length,'项'],['待订正或到期（按知识点）',data.remaining,'项']
    ];
    const table=$('todayStats');table.replaceChildren();
    for(const [name,n,unit] of metrics){
      const div=document.createElement('div'),term=document.createElement('dt'),value=document.createElement('dd');
      term.textContent=name;value.textContent=n+' '+unit;div.append(term,value);table.append(div);
    }
    const extra=[now.reviewOnly?'熟悉题或对照练习 '+now.reviewOnly+' 题':'',now.skipped?'跳过 '+now.skipped+' 题':'',now.pendingCheck?'待核对 '+now.pendingCheck+' 题':''].filter(Boolean);
    $('moreStats').textContent=extra.join(' · ');
    message(data.warning);
    paintReview(data);
    $('metric').classList.toggle('empty',!count);
    $('metric').textContent=count?'独立答对 '+count+' 项 · '+now.independentAnswers+' 题':
      now.attempts?'今天还没有独立答对的项目。':now.read?'今天已经认读过了，试着不看提示写一遍。':'今天还没有作答记录。';
    const examples=now.first.concat(now.independent.filter(x=>!now.first.includes(x))).slice(0,3);
    examples.forEach(x=>{
      const li=document.createElement('li'),term=document.createElement('b'),what=document.createElement('span');
      term.lang='ja';term.textContent=x.name;what.textContent=(now.first.includes(x)?'首次 · ':'')+x.level+' '+notebook.modeLabel(x);
      li.append(term,what);$('examples').append(li);
    });
    const delta=count-before.independent.length;
    $('comparison').textContent=!before.attempts?'还没有昨天的作答记录。':!now.attempts?'昨天独立答对 '+before.independent.length+' 项。':
      '昨天独立答对 '+before.independent.length+' 项，今天'+(delta===0?'与昨天持平。':(delta>0?'多 ':'少 ')+Math.abs(delta)+' 项。');
  }
  const selector=$('reviewScope'),batch=25;
  let reviewState=null,shown=batch,shownDue=batch;
  const returnKey='biyori.review.return.v1',reviewSections=['originals','reviewDue','reviewModules'];
  function readReviewReturn(scope){
    try{
      const saved=JSON.parse(sessionStorage.getItem(returnKey));
      if(saved?.scope===scope&&Number.isFinite(saved.y)&&Array.isArray(saved.open)&&
        ['shown','shownDue'].every(k=>Number.isInteger(saved[k])&&saved[k]>=batch&&saved[k]<=10000))return saved;
    }catch{}
    return null;
  }
  // Save presentation only; nothing about answers or study records.
  $('review').addEventListener('click',e=>{
    const a=e.target.closest('a[href]');
    if(!a||e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey||
      !a.closest('#corrections, #reviewDueLinks, #moduleLinks'))return;
    const url=new URL(a.href),adv=new URL('advanced.html',location.href);
    const supported=url.searchParams.has('transfer')||url.searchParams.get('notebook')==='1'||url.searchParams.get('review')==='group';
    if(url.origin!==adv.origin||url.pathname!==adv.pathname||!supported)return;
    const scope=selector.value||'all';
    try{sessionStorage.setItem(returnKey,JSON.stringify({scope,shown,shownDue,y:window.scrollY,
      open:reviewSections.map(id=>$(id).open)}))}catch{}
    url.searchParams.set('reviewScope',scope);a.href=url.href;
  });
  function linkRow(list,href,label,meta=''){
    const li=document.createElement('li'),main=document.createElement(href?'a':'span');
    if(href)main.href=href;
    main.textContent=label;li.append(main);
    if(meta){const sub=document.createElement('small');sub.textContent=meta;li.append(sub)}
    list.append(li);
  }
  function dueItems(rows){
    const tasks=new Map();
    for(const row of rows){
      const url=day.dueURL(row);
      if(!url||url==='./')continue;
      const count=(tasks.get(url)?.count||0)+1;
      const label=({ 'n5-calendar':'N5 词汇 · 到期间隔复习','n4-calendar':'N4 词汇 · 到期听写',
        'n5-course-calendar':'N5 搭配练习 · 到期'+(row.phase==='dictation'?'听写':'拼写'),
        'advanced-group':row.level+' 词汇 · 词库分组复习',
        'advanced-context':row.level+' 词汇 · '+(row.needsCorrection?'语境练习与错题':'到期语境练习')})[row.source]||
        row.level+(row.kind==='grammar'?' 语法 · 换个场景复习':' 词汇 · 继续复习');
      tasks.set(url,{count,label});
    }
    return tasks;
  }
  function paintReview(next=reviewState){
    reviewState=next;
    const scope=selector.value||'all',same=row=>notebook?.matches(row,scope);
    const list=$('corrections'),dueList=$('reviewDueLinks'),modules=$('moduleLinks');
    list.replaceChildren();dueList.replaceChildren();modules.replaceChildren();
    const available=next&&notebook;
    selector.disabled=!available;
    const rows=available?next.corrections.filter(same):[],due=available?next.due.filter(same):[];
    const actions=available?dueItems(due):new Map();
    const lines=[next?.warning?'可核对的记录':'','待订正 '+rows.length+' 题','到期 '+due.length+' 项'];
    if(scope==='all'&&next?.deferredCount)lines.push(next.deferredCount+' 项留到明天');
    $('reviewCounts').textContent=available?lines.filter(Boolean).join(' · '):'暂时无法核对待订正与复习。';
    $('originalCount').textContent=available?'待订正 · '+rows.length+' 题':'待订正';
    $('dueCount').textContent=available?'到期复习 · '+due.length+' 项':'到期复习';
    $('reviewEmpty').textContent=available&&!rows.length?(next.warning?'未找到可核对的待订正记录，请查看各模块。':'此范围没有待订正的记录。'):'';
    $('dueEmpty').textContent=available&&!due.length?(next.warning?'未找到可核对的到期任务，请查看各模块。':'此范围没有到期任务。'):'';
    $('reviewMore').hidden=rows.length<=shown;$('dueMore').hidden=actions.size<=shownDue;
    for(const row of rows.slice(0,shown)){
      const level=row.kind==='special'?'专题':row.level;
      const source=({ 'n5-course':'搭配练习','grammar-group':'分组','verbs':'动词','advanced':'词汇','n4':'词汇','n5':'词汇' })[row.source];
      const label=[level+(source?' '+source:''),row.name,row.modeLabel].join(' · ');
      linkRow(list,row.href,label+(row.linkText?' › '+row.linkText:''),row.date||'未记录日期');
    }
    let i=0;
    for(const [href,{count,label}] of actions){
      if(i++>=shownDue)break;
      linkRow(dueList,href,label,count>1?'共 '+count+' 项任务':'');
    }
    if(due.length&&!actions.size)$('dueEmpty').textContent='这些任务暂时没有直达链接，请查看相关模块。';
    for(const row of notebook?.shortcuts||[])if(same(row)||scope==='dictation'&&(row.kind==='verb'||row.kind==='word'))
      linkRow(modules,row.href,row.text);
  }
  if(notebook){
    selector.replaceChildren();
    for(const [id,label] of Object.entries(notebook.scopeNames)){
      const opt=document.createElement('option');opt.value=id;opt.textContent=label;selector.append(opt);
    }
    const params=new URLSearchParams(location.search),requested=params.get('scope');
    if(Object.hasOwn(notebook.scopeNames,requested))selector.value=requested;
    if(params.get('reviewReturn')==='1'&&location.hash==='#review'){
      const saved=readReviewReturn(selector.value);
      if(saved){
        shown=saved.shown;shownDue=saved.shownDue;
        reviewSections.forEach((id,i)=>{$(id).open=saved.open[i]===true});
        // The fragment scroll happens during load. Restore after layout.
        const restore=()=>requestAnimationFrame(()=>requestAnimationFrame(()=>{
          if(location.hash==='#review'&&selector.value===saved.scope)
            window.scrollTo({top:saved.y,behavior:'instant'});
        }));
        if(document.readyState==='complete')restore();
        else window.addEventListener('load',restore,{once:true});
      }
    }
  }
  selector.onchange=()=>{
    const url=new URL(location.href);
    if(selector.value==='all')url.searchParams.delete('scope');else url.searchParams.set('scope',selector.value);
    url.searchParams.delete('reviewReturn');
    history.replaceState(history.state,'',url);
    shown=shownDue=batch;paintReview();
  };
  $('reviewMore').onclick=()=>{
    const first=$('corrections').children.length;shown+=batch;paintReview();
    $('corrections').children[first]?.querySelector('a')?.focus({preventScroll:true});
  };
  $('dueMore').onclick=()=>{
    const first=$('reviewDueLinks').children.length;shownDue+=batch;paintReview();
    $('reviewDueLinks').children[first]?.querySelector('a')?.focus({preventScroll:true});
  };
  if(!ev||!day||!notebook){
    $('metric').textContent='小结组件没有完整加载。';
    message('请联网刷新，原学习记录不会被改动。');
    paintReview(null);$('export').disabled=$('import').disabled=true;return;
  }
  function feedback(s){
    $('preview').textContent=s;
    $('preview').scrollIntoView?.({block:'nearest'});
  }
  let plan=null,seq=0;
  function clear(){plan=null;$('merge').hidden=true;seq++}
  $('export').onclick=()=>{
    clear();
    try{
      const data=ev.snapshot(),info=ev.inspect(data);
      if(!info.count&&!info.contexts)return feedback('暂无可导出的小结记录。');
      const blob=new Blob([JSON.stringify(data)],{type:'application/json'});
      if(blob.size>12e6)return feedback('小结记录超出导入限额。原记录已保留。');
      const url=URL.createObjectURL(blob),a=document.createElement('a');
      a.href=url;a.download='動詞日和-小结记录-'+ev.ymd()+'.json';
      document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),15000);
      feedback('已请求下载 '+info.count+' 条记录。请确认文件已保存。');
    }catch{feedback('小结记录无法完整读取或校验。没有修改本机数据。')}
  };
  $('import').onclick=()=>{clear();$('file').value='';$('preview').textContent='';$('file').click()};
  $('file').onchange=async()=>{
    clear();
    const n=seq,file=$('file').files[0];
    if(!file)return;
    if(file.size>12e6)return feedback('文件超过 12 MB，未导入。');
    try{
      const contents=await file.text();if(n!==seq)return;
      plan=ev.preview(JSON.parse(contents));
      $('merge').hidden=!(plan.added||plan.changedContexts);
      feedback('文件中有 '+plan.count+' 条记录。'+($('merge').hidden?'本机已包含这些记录。':
        '将新增 '+plan.added+' 条，更新 '+plan.changedContexts+' 个语法点的近期例句。去重后每个语法点保留最近 24 条，本机优先。'));
    }catch(e){
      if(n===seq)feedback(e.message?.startsWith('有同一批次')?e.message:'文件无效，或不是「小结记录」备份。没有导入。');
    }
  };
  $('merge').onclick=()=>{
    if(!plan)return;
    const current=plan;clear();
    try{current.apply();feedback('已合并小结记录。原课程进度未改动。');paint()}
    catch(e){feedback(/^(其他页面|合并未完成|合并中断)/.test(e.message)?e.message:'无法完成合并，请检查本机存储。')}
  };
  if(location.hash==='#backup')$('backup').open=true;
  window.BiyoriDayChange(paint);
  window.addEventListener('pageshow',paint);
  window.addEventListener('biyori:upper-merged',paint);
  window.addEventListener('biyori:merged',paint);
  window.addEventListener('storage',e=>{
    if(e.key===null||e.key==='biyori.union.1'||e.key==='biyori.n5.v1'||e.key==='biyori.n5.daily.v1'||e.key==='biyori.advanced.v1'||e.key==='biyori.n5.notebook.v1'||e.key==='doushi-biyori-v1'||
       e.key==='sentence-hearing-v1'||e.key==='doushi-biyori:grammar-n32:standalone:1'||e.key?.startsWith('biyori.evidence.v1.')||e.key?.startsWith('biyori.grammar.upper.v1.')||e.key?.startsWith('biyori.grammar.defer.v1.'))paint();
  });
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)paint()});
  paint();
})();
