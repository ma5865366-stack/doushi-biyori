(() => {
  'use strict';
  const $=id=>document.getElementById(id),ev=window.BiyoriEvidence,day=window.BiyoriDay;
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
    $('examples').replaceChildren();$('retry').hidden=true;$('retry-n5').hidden=true;$('retry-n4').hidden=true;
    const advancedLinks=$('advanced-review-links');
    advancedLinks.replaceChildren();advancedLinks.hidden=true;
    let data;
    try{data=day.timeline()}
    catch{
      message('无法读取本机小结。请检查浏览器存储设置。');
      $('metric').textContent='暂无可核对的记录';$('comparison').textContent=$('review').textContent='';
      return;
    }
    const {now,before,due,deferredCount}=data,count=now.independent.length;
    const metrics=[
      ['已作答',now.attempts,'题'],['首次独立答对',now.independentAnswers,'题'],['提示后答对',now.assisted,'题'],
      ['答错',now.errors,'题'],['原题订正',now.corrected,'题'],['跨天新语境验证',now.verified,'题'],
      ['累计稳定掌握',data.stable.length,'项'],['待订正或到期',data.remaining,'项']
    ];
    const table=$('todayStats');table.replaceChildren();
    for(const [name,n,unit] of metrics){
      const div=document.createElement('div'),term=document.createElement('dt'),value=document.createElement('dd');
      term.textContent=name;value.textContent=n+' '+unit;div.append(term,value);table.append(div);
    }
    const extra=[now.reviewOnly?'熟悉题或对照练习 '+now.reviewOnly+' 题':'',now.skipped?'跳过 '+now.skipped+' 题':'',now.pendingCheck?'待核对 '+now.pendingCheck+' 题':''].filter(Boolean);
    $('moreStats').textContent=extra.join(' · ');
    const list=$('corrections');list.replaceChildren();
    const retryGroup=$('originals');
    if(retryGroup.hidden&&data.corrections.length===1&&data.corrections[0].source==='n4')retryGroup.open=true;
    retryGroup.hidden=!data.corrections.length;
    $('originalCount').textContent=(data.corrections.some(x=>x.kind!=='grammar')?'待订正的原题':'待订正的语法原题')+' · '+data.corrections.length;
    for(const entry of data.corrections){
      const li=document.createElement('li'),a=document.createElement('a');
      a.href=entry.href||(entry.kind==='special'?'listen.html':'bunpo.html#wrong');
      a.textContent=entry.level+(entry.source==='n5-course'?' 搭配练习 · ':entry.source==='n4'?' 词汇 · ':' ')+entry.name+' · '+entry.mode+' › '+(entry.source==='grammar-group'?'回到分组':entry.source==='legacy'?'打开错题本':'原题复测');
      li.append(a);list.append(li);
    }
    message(data.warning);
    $('metric').classList.toggle('empty',!count);
    $('metric').textContent=count?'独立答对 '+count+' 项 · '+now.independentAnswers+' 题':
      now.attempts?'今天还没有独立答对的项目。':now.read?'今天已经认读过了，试着不看提示写一遍。':'今天还没有作答记录。';
    const examples=now.first.concat(now.independent.filter(x=>!now.first.includes(x))).slice(0,3);
    examples.forEach(x=>{
      const li=document.createElement('li'),term=document.createElement('b'),what=document.createElement('span');
      term.lang='ja';term.textContent=x.name;what.textContent=(now.first.includes(x)?'首次 · ':'')+x.level+' '+x.mode;
      li.append(term,what);$('examples').append(li);
    });
    const delta=count-before.independent.length;
    $('comparison').textContent=!before.attempts?'还没有昨天的作答记录。':!now.attempts?'昨天独立答对 '+before.independent.length+' 项。':
      '昨天独立答对 '+before.independent.length+' 项，今天'+(delta===0?'与昨天持平。':(delta>0?'多 ':'少 ')+Math.abs(delta)+' 项。');
    for(const [source,title] of [['n5-calendar','N5 间隔复习'],['n4-calendar','N4 到期听写']]){
      const words=due.filter(x=>x.source===source);
      if(!words.length)continue;
      const link=$('retry-'+words[0].level.toLowerCase());
      link.href=day.dueURL(words[0]);link.textContent=title+' · '+words.length+' 词 ›';link.hidden=false;
    }
    const linked=due.filter(x=>x.source==='n5-course-calendar');
    if(linked.length){
      const link=document.createElement('a');link.id='retry-n5-course';
      link.href=day.dueURL(linked[0]);link.textContent='N5 搭配练习 · 到期 '+linked.length+' 词 ›';advancedLinks.append(link);
    }
    const advancedNames={'advanced-group':'词库分组复习','advanced-context':'语境练习与错题'};
    const other=due.find(x=>x.source!=='n5-calendar'&&x.source!=='n5-course-calendar'&&x.source!=='n4-calendar'&&x.source!=='advanced-group');
    for(const level of ['N3','N2','补充'])for(const [source,title] of Object.entries(advancedNames)){
      const rows=due.filter(x=>x.level===level&&x.source===source);
      if(!rows.length)continue;
      const link=rows.includes(other)?$('retry'):document.createElement('a');
      link.href=day.dueURL(rows[0]);link.textContent=level+' '+title+' · '+rows.length+' 词 ›';
      if(link.id)link.hidden=false;else advancedLinks.append(link);
    }
    advancedLinks.hidden=!advancedLinks.childElementCount;
    const notes=[data.pendingCount?'待订正 '+data.pendingCount+' 题':'',now.corrected?'原题订正 '+now.corrected+' 题':'',due.length?'到期复习 '+due.length+' 项任务':'',
      deferredCount?deferredCount+' 项留到明天再练':''].filter(Boolean);
    $('review').textContent=notes.join(' · ')||'暂无到期复习。';
    if(other&&other.source!=='advanced-context'){
      $('retry').href=day.dueURL(other);$('retry').textContent=other.kind==='grammar'?'换个场景复习 ›':'再练一题 ›';$('retry').hidden=false;
    }
  }
  if(!ev||!day){
    $('metric').textContent='小结组件没有完整加载。';
    message('请联网刷新，原学习记录不会被改动。');
    $('export').disabled=$('import').disabled=true;return;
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
  window.addEventListener('pageshow',paint);
  window.addEventListener('biyori:upper-merged',paint);
  window.addEventListener('biyori:merged',paint);
  window.addEventListener('storage',e=>{
    if(e.key===null||e.key==='biyori.union.1'||e.key==='biyori.n5.v1'||e.key==='biyori.n5.daily.v1'||e.key==='biyori.advanced.v1'||e.key==='doushi-biyori:grammar-n32:standalone:1'||e.key?.startsWith('biyori.evidence.v1.')||e.key?.startsWith('biyori.grammar.upper.v1.')||e.key?.startsWith('biyori.grammar.defer.v1.'))paint();
  });
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)paint()});
  paint();
})();
