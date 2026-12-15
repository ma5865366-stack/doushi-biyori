// Numbered practice uses the full shelf, not just its unlearned remainder.
// The caller persists an ID snapshot; changing a size never edits a running set.
const GroupPicker=(()=>{
 function valid(pick,size,total,count){
  return Number.isInteger(pick)&&pick>0&&Number.isInteger(size)&&size>0&&size<=total&&
   count>0&&count===Math.min(size,total-(pick-1)*size)
 }
 const clean=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
 function form(size,total){
  return '<form id="groupSetup" class="pickStudio">'+
   '<div class="pickCover"><div><span class="pickCaption" lang="ja">ことばノート</span><h3>准备这一组</h3></div><span class="pickTotal">'+total+' 词</span></div>'+
   '<div class="pickFields"><div class="pickSize"><label for="groupSize"><span>01</span> 每组词数</label><input id="groupSize" type="number" inputmode="numeric" required min="1" max="'+total+'" value="'+size+'">'+
   '<div class="presets">'+[10,20,29,40].map(n=>'<button type="button" data-size="'+n+'">'+n+' 词</button>').join('')+'</div></div>'+
   '<div class="pickSet"><label for="groupPick"><span>02</span> 练习哪一组</label><select id="groupPick" aria-describedby="groupPreview"></select></div></div>'+
   '<div class="pickSummary"><div id="groupStats"></div><small id="groupPreview" aria-live="polite"></small><div id="groupSamples" lang="ja"></div></div>'+
   '<button type="submit" class="main" id="groupStart">开始学习</button></form>'
 }
 function bind({shelf,done=[],label,scope,arrange=ids=>ids,start}){
  const form=$('groupSetup'),field=$('groupSize'),picker=$('groupPick'),note=$('groupPreview'),submit=$('groupStart')
  const meter=$('groupStats'),samples=$('groupSamples')
  const totals=(first,second)=>{if(meter)meter.innerHTML='<span>'+first+'</span><span>'+second+'</span>'}
  const total=shelf.length,passed=new Set(done),complete=passed.size===total
  let groups=[],size
  function preview(){
   const n=+picker.value,ids=groups[n-1]
   if(ids){
    const count=ids.filter(i=>passed.has(i)).length
    totals('第 '+n+' 组 · '+ids.length+' 词','已通过 '+count+' / '+ids.length)
    note.textContent=count===ids.length?'这组已通过，可以重练，不会重复累计。':'整组练习，包含已学词。'
    if(samples)samples.innerHTML=arrange(ids).slice(0,3).map(id=>'<span>'+clean(label(id))+'</span>').join('')+(ids.length>3?'<span aria-hidden="true">…</span>':'')
    submit.textContent=(count===ids.length?'重练':'开始')+'第 '+n+' 组'
   }else{
    totals('自动选组','已通过 '+passed.size+' / '+total)
    if(samples)samples.innerHTML=''
    note.textContent='优先未学词，跳过已通过的词。选 40 词可对照词表分组。'
    submit.textContent='开始学习'
   }
  }
  function options(target){
   size=+field.value
   const invalid=!Number.isInteger(size)||size<1||size>total
   submit.disabled=picker.disabled=invalid
   form.querySelectorAll('[data-size]').forEach(b=>b.setAttribute?.('aria-pressed',String(+b.dataset.size===size)))
   if(invalid){if(meter)meter.innerHTML='';if(samples)samples.innerHTML='';note.textContent='请输入 1 到 '+total+' 之间的整数。';return}
   groups=Array.from({length:Math.ceil(total/size)},(_,i)=>shelf.slice(i*size,(i+1)*size))
   picker.innerHTML=(complete?'':'<option value="0">自动选词 · 新词优先</option>')+
    groups.map((ids,i)=>{
     const count=ids.filter(id=>passed.has(id)).length
     return '<option value="'+(i+1)+'">第 '+(i+1)+' 组 · '+(i*size+1)+'–'+(i*size+ids.length)+(count===ids.length?' · 已通过':count?' · 已过 '+count:'')+'</option>'
    }).join('')
   picker.value=String(target>0&&target<=groups.length?target:complete?1:0)
   preview()
  }
  field.oninput=()=>options(+picker.value)
  picker.onchange=preview
  form.querySelectorAll('[data-size]').forEach(b=>b.onclick=()=>{
   field.value=b.dataset.size
   options(+field.value===40&&scope()?scope():+picker.value)
  })
  form.onsubmit=e=>{
   e.preventDefault()
   const n=+picker.value
   if(size!==+field.value){options(n);if(n!==+picker.value)return}
   if(submit.disabled||(!n&&complete)||(n&&!groups[n-1]))return
   start(size,n,n?arrange(groups[n-1]).slice():undefined)
  }
  options(+field.value===40?scope():0)
 }
 return {form,bind,valid}
})()
