const $=s=>document.querySelector(s),main=$('main'),dialog=$('dialog')
const paths={
 book:'M12 6c-3-2-6-2-10-1v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-4-1-7-1-10 1v14',
 pen:'M13 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8M17 3l4 4M19 2l3 3-12 12-5 1 1-5z',
 library:'M4 4v16M9 4v16M14 5l4-1 4 15-4 1z',
 errors:'M7 4H5Q3 4 3 6v14q0 2 2 2h14q2 0 2-2V6q0-2-2-2h-2M8 2h8v5H8zM9 12l6 6m0-6-6 6',
 settings:'M10 2h4l.8 2.8 2 .9 2.7-1.1 2 3.5-2.1 2.2v3.4l2.1 2.2-2 3.5-2.7-1.1-2 .9L14 22h-4l-.8-2.8-2-.9-2.7 1.1-2-3.5 2.1-2.2v-3.4L2.5 8.1l2-3.5 2.7 1.1 2-.9zM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0',
 audio:'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 4q7 8 0 16',
 star:'M12 2l3.15 6.37 7.03 1.02-5.09 4.97 1.2 7.01L12 18.05l-6.29 3.32 1.2-7.01-5.09-4.97 7.03-1.02z',
 down:'M6 9l6 6 6-6',right:'M9 5l7 7-7 7',left:'M15 5l-7 7 7 7',
 stack:'M12 2l10 5-10 5L2 7zM2 12l10 5 10-5M2 17l10 5 10-5',
 cross:'M6 6l12 12M6 18L18 6',check:'M4 12l5 5L20 6',
 repeat:'M3 10a9 9 0 1 1 1.5 7M3 4v6h6',
 swap:'M3 7h17l-4-4M21 17H4l4 4',bubble:'M5 4h14q3 0 3 3v9q0 3-3 3H9l-5 3v-4q-2 0-2-3V7q0-3 3-3M7 10h10M7 14h6',
 }
const icon=n=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[n]+'"/></svg>'
function btn(a,label,cl='',v='',title=''){return '<button type="button" data-a="'+a+'" data-v="'+v+'" class="'+cl+'" '+(title?'aria-label="'+title+'" title="'+title+'"':'')+'>'+label+'</button>'}
const useHuman=s=>!allAI()&&Object.hasOwn(nativeIDs,s)
const hasRecording=s=>Object.hasOwn(synthIDs,s)||useHuman(s)
const audio=(s,id='')=>hasRecording(s)?btn('speak',icon('audio'),'audio',s,'朗读'+(id||s)):''
const opt=(a,v,t,on)=>btn(a,t,'opt'+(on?' on':''),v)
const clean=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))
let state={version:1,stars:[],known:[],again:[],pack:'3',session:null,days:{},mistakes:[],rate:1,repeats:1,auto:true,ruby:true,quiz:null,practice:{mode:4,range:'3',form:'mix',amount:10}}
const KEY='doushi-biyori-v1'
const progressStore=HomeProgress.open(KEY)
const initialProgress=progressStore.read();if(initialProgress?.version===1)Object.assign(state,initialProgress)
delete state.voice
let page=0,modalId,modalType='',search='',scope='all',group=0,timer
const day=(offset=0)=>{const d=new Date();d.setDate(d.getDate()-offset);return [d.getFullYear(),d.getMonth()+1,d.getDate()].join('-')}
function homeArt(i){return window.BiyoriFinalArt?.attributes('home',i,()=>picture(i)) || ('src="'+picture(i)+'"');}
function toast(t){let el=$('#toast');(dialog.open?dialog:document.body).append(el);el.textContent=t;el.className='show';clearTimeout(timer);timer=setTimeout(()=>el.className='',2400)}
function save(){return progressStore.write(state)}
const mark=()=>{state.days[day()]=(state.days[day()]||0)+1}
const toggle=(arr,id,yes)=>{if(yes&&!arr.includes(id))arr.push(id);else if(!yes&&arr.includes(id))arr.splice(arr.indexOf(id),1)}
function header(){
 let n=0,t=state.days[day()]?0:1;while(state.days[day(t+n)])n++
 const tab=(i,text,name)=>btn('nav',icon(name)+text,page===i?'active':'',i)
 $('nav').innerHTML=tab(0,'学习','book')+btn('bunpo',icon('library')+'语法')+tab(1,'练习','pen')+tab(2,'词库','stack')+tab(3,'动词错题本','errors')
 $('nav .active')?.setAttribute('aria-current','page')
 $('.utilities').innerHTML=(n?'<span class="counter" title="动词连续学习天数">连续 <b>'+n+'</b> 天</span>':'')+'<a href="learning-center.html" class="deskTasks">今日小结</a>'+btn('settings',icon('settings'),'','','学习设置')
}
const packs={mix:'循序学习',5:'N5 基础动词',4:'N4 进阶动词',3:'N3 应用动词',star:'我的收藏',again:'再学一次'}
function pool(key){return words.filter(o=>key==='mix'||key==='all'||key==o.level||(key==='star'&&state.stars.includes(o.i))||(key==='again'&&state.again.includes(o.i))||(key==='known'&&state.known.includes(o.i)))}
function newSession(key=state.pack){
 let ids=pool(key).map(o=>o.i)
 if(!ids.length)return false
 state.pack=key
 let list=ids.filter(i=>!state.known.includes(i)&&!state.again.includes(i))
 if(key==='star')list=ids.filter(i=>!state.known.includes(i))
 else if(key==='again')list=ids
 else if(!list.length)list=ids.filter(i=>state.again.includes(i))
 if(!list.length)list=shuffle(ids)
 state.session={list:list.slice(0,10),idx:0,answers:{},done:false};save();return true
}
function progress(n,total){return '<div class="pro"><div class="track"><i style="width:'+100*n/total+'%"></i></div><span class="count"><b>'+n+'</b> / '+total+'</span></div>'}
const star=(i,cl='fav')=>btn('star',icon('star'),cl+(state.stars.includes(i)?' starred':''),i,state.stars.includes(i)?'取消收藏':'收藏动词')
const exampleJapanese=o=>o.ex.split('/').map(s=>(s[0]==='*'?'<span class="blue">':'')+(state.ruby?jp(s):plain(s))+(s[0]==='*'?'</span>':'')).join('')
const example=o=>'<div><div class="caption">'+icon('bubble')+'例句 · 日语朗读</div>'+btn('studio','分段精读 · 听写','studyEntry',o.i)+'<div class="sentence" lang="ja"><span>'+exampleJapanese(o)+'</span>'+audio(plain(o.ex),'例句')+'</div><p class="trans">'+o.zh+'</p></div>'
const chips=o=>'<div class="chips"><span class="chip">N'+o.level+'</span><span class="chip">'+classNames[o.c]+'</span><span class="chip">'+o.v+'</span><span class="chip">'+(useHuman(o.w)?'真人录音':'Kokoro 合成录音')+'</span></div>'
const titleword=o=>'<div lang="ja"><div class="kana">'+o.k+'</div><div class="meaning '+(o.w.length>4?'long extra':o.w.length===4?'long':'')+'"><strong>'+o.w+'</strong>'+audio(o.w)+'</div></div>'
function empty(h,p,b){return '<section class="panel empty"><img src="logo.svg" alt=""><h2>'+h+'</h2><p class="muted">'+p+'</p>'+b+'</section>'}
function deskContext(){return {session:state.session,quiz:state.quiz,pack:packs[state.pack]||'动词练习',modes}}
const spellDay=()=>new Date().toLocaleDateString('sv-SE')
const spellAid=b=>b.audioAid===true||b.cardAid===true
function validConsults(x){
 return !!x&&/^\d{4}-\d{2}-\d{2}$/.test(x.day)&&Array.isArray(x.ids)&&x.ids.length<=words.length&&
  x.ids.every(i=>Number.isInteger(i)&&i>=0&&i<words.length)
}
const consultedToday=()=>validConsults(state.spellConsults)&&state.spellConsults.day===spellDay()?state.spellConsults.ids:[]
function sawSpellingAnswer(id){
 const b=state.quiz,q=b?.items[b.idx]
 if(q?.mode!==4||q.id!==id||b.answer)return false
 // Only seeing the answer after this question has opened is a hint. Carry
 // that exposure across switching views (or restarting the same word today).
 const ids=consultedToday(),changed=b.cardAid!==true||!ids.includes(id)
 if(changed){
  b.cardAid=true
  state.spellConsults={day:spellDay(),ids:ids.includes(id)?ids:[...ids,id]}
 }
 return changed
}
function learn(consult=false){
 if(!state.session&&!newSession())newSession('mix')
 let s=state.session,o=words[s.list[s.idx]]
 const cover=BiyoriHome.render(deskContext())
 let top=cover+'<div class="intro deskIntro" id="deskVerbs" tabindex="-1"><h2>动词卡</h2>'+progress(s.done?s.list.length:s.idx+1,s.list.length)+btn('packs',icon('stack')+(state.pack==='mix'?'切换词组':packs[state.pack])+icon('down'),'select')+'</div>'
 if(s.done){
 let rest=s.list.filter(i=>s.answers[i]!==1)
 const again=rest.filter(i=>s.answers[i]===0).length,unrated=rest.length-again
 const report='本轮自评：认识 '+(s.list.length-rest.length)+' 个，再学一次 '+again+' 个，未自评 '+unrated+' 个。'
 const retryLabel=unrated?(again?'回看这 ':'补评这 '):'复习这 '
 main.innerHTML=top+empty(unrated?'本组已浏览完':'本组认读完成',report, '<div class="flex" style="justify-content:center">'+(rest.length?btn('retry',retryLabel+rest.length+' 个','btn'):'')+btn('practiceHere','本组练习','btn')+btn('spellHere','开始本组拼写','primary')+btn('nextPack','继续认读','btn')+'<a class="btn deskReport" href="learning-center.html">今日小结</a>'+'</div>');return}
 main.innerHTML=top+'<article class="card"><div class="scene"><div class="sceneText">'+chips(o)+star(o.i)+titleword(o)+'<div class="gloss">'+o.m+'</div></div><img class="sceneImage" '+homeArt(o.i)+' alt="" decoding="async"></div><div class="example">'+example(o)+'<div class="tools">'+btn('spellOne',icon('pen')+'拼写','expander',o.i)+btn('forms',icon('swap')+'动词变形'+icon('down'),'expander',o.i)+'</div>'+'</div></article><div class="actions">'+btn('prev',icon('left')+'<span>上一个</span>','ghost','','上一个')+btn('rate',icon('repeat')+'再学一次','secondary',0)+btn('rate',icon('check')+'记住了','primary',1)+btn('next','<span>下一个</span>'+icon('right'),'ghost','','下一个')+'</div><div class="hints"><span><kbd>空格</kbd>朗读</span><span><kbd>1</kbd>再学一次</span><span><kbd>2</kbd>记住了</span><span><kbd>←</kbd><kbd>→</kbd>切换</span></div>'
 if(consult)sawSpellingAnswer(o.i)
 $('[data-a="prev"]').disabled=!s.idx
 armReading(o.w)
}
function render(consult=false){stopReading();main.dataset.page=String(page);header();[learn,practice,library,errors][page](consult);return save()}
function go(i,consult=true){stopReading();closeBox();page=i;render(consult);scrollTo(0,0)}
function goStudy(){BiyoriHome.remember('verbs');go(0);BiyoriHome.focusStudy()}
function modal(t,body,type){
 modalType=type;document.body.append($('#toast'));dialog.innerHTML='<div class="row dialogtop"><h2 id="modalTitle">'+t+'</h2>'+btn('close',icon('cross'),'close','','关闭')+'</div><div class="modal">'+body+'</div>'
 if(!dialog.open)dialog.showModal();dialog.scrollTop=0
 if(type==='settings'){window.BiyoriQuiet?.mount(dialog.querySelector('.modal'));spellingAudio=null;armReading('食べる')}
}
function closeBox(){
 if(!dialog.open)return
 const type=modalType
 stopReading();document.body.append($('#toast'));dialog.close();modalType=''
 if(page!==0||!state.session||state.session.done)return
 const o=words[state.session.list[state.session.idx]]
 if(type==='settings'){
  // Keep the current card, scroll position and focused control; update only its content.
  const line=$('main .sentence > span'),badge=$('main .chips .chip:last-child')
  if(line)line.innerHTML=exampleJapanese(o)
  if(badge)badge.textContent=useHuman(o.w)?'真人录音':'Kokoro 合成录音'
 }
 armReading(o.w)
}
dialog.addEventListener('cancel',e=>{e.preventDefault();closeBox()})
dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeBox()}})
function showPacks(){modal('选择学习词组','<a class="nycourse" href="newyear.html?v=16" data-desk="season"><b>正月</b><span>4 组 · 40 项</span></a><p class="sub spacer">每组最多 10 个。切换词组后保留已学记录，重新安排本组。</p>'+['mix',5,4,3,'again','star'].map(k=>{let a=pool(k);return btn('pack','<span>'+packs[k]+'<span class="sub">'+(k==='mix'?'从 N5 到 N3，优先学习新词':k==='star'||k==='again'?'共 '+a.length+' 个动词':'已记住 '+a.filter(o=>state.known.includes(o.i)).length+' / '+a.length)+'</span></span>'+(k==state.pack?icon('check'):icon('right')),'pick '+(k==state.pack?'blue':''),k)}).join('')+'<p class="sub spacer">N5～N3 为建议学习阶段。可在词库浏览全部 100 个动词。</p>','packs')}
function showRules(i,active=1,detail=false){
 if(sawSpellingAnswer(i))save()
 modalId=i;let o=words[i],a=forms(o),k=forms(o,true),all=allowed(o)
 const details=detail?'<div class="illustrated"><img alt="'+o.m+'" '+homeArt(i)+'></div><div class="spacer">'+chips(o)+'</div><div class="row"><strong>'+o.k+'　'+o.m+'</strong>'+audio(o.w)+star(i,'icon')+'</div>'+example(o):''
 modal(o.w+' · '+(detail?'词条':'动词变形'),details+'<div class="tabs">'+all.map(j=>opt('rule',j,formNames[j],active===j)).join('')+'</div><div class="rule"><div class="row">'+formNames[active]+' · '+uses[active]+'</div><strong lang="ja">'+o.w+'　→　'+highlight(o,a[active])+'</strong><div class="blue" lang="ja">'+k[active]+' '+audio(a[active])+'</div>'+rule(o,active)+'</div><h3>常用变形 · 日语朗读</h3>'+all.map(j=>'<div class="line">'+btn('rule',formNames[j],j===active?'blue':'',j)+'<div lang="ja"><strong>'+a[j]+'</strong><div class="sub">'+k[j]+'</div></div>'+audio(a[j])+'</div>').join('')+'<p class="sub spacer">按词义选取常用形式，点击名称查看变形过程。</p>',detail?'detail':'forms')
}
function highlight(o,w){let n=o.c===3?o.w.length-2:o.w.length-1;if(o.w==='ある'&&w[0]!=='あ')n=0;return w.slice(0,n)+'<em>'+w.slice(n)+'</em>'}
function settings(){
 const choice=(id,name,options,cur)=>'<label class="option">'+name+'<select id="'+id+'">'+options.map(([v,t])=>'<option value="'+clean(v)+'" '+(v===cur?'selected':'')+'>'+clean(t)+'</option>').join('')+'</select></label>'
 modal('学习设置',choice('voiceChoice','发音来源',[[0,'真人优先 · 合成补齐'],[1,'仅用 Kokoro 合成录音']],+allAI())+choice('speed','朗读速度',[.65,.8,.9,1,1.1].map(v=>[v,v+' 倍']),state.rate)+choice('repeats','每次朗读',[1,2,3].map(v=>[v,v+' 遍']),state.repeats||1)+[['auto','翻到下一张时自动读单词'],['ruby','显示例句上方的假名']].map(([v,t])=>'<label class="option">'+t+'<input type="checkbox" id="'+v+'" '+(state[v]?'checked':'')+'></label>').join('')+'<div class="flex spacer">'+btn('speak',icon('audio')+'试听单词','opt','食べる')+btn('speak',icon('audio')+'试听例句','opt',plain(words[0].ex))+'</div><p class="sub" >100 个动词原形都有真人录音。例句和变形使用 Kokoro 合成录音，语音偏好与正月词组共用。</p><details><summary class="sub">录音来源</summary><p class="sub"><a href="credits.html">真人录音与 AI 语音来源</a> · Tofugu、WaniKani、Kanji alive、Fukujinzuke。</p></details><h3 class="spacer">动词学习记录</h3><p class="muted">已记住 '+state.known.length+' / 100　待复习 '+state.again.length+'　收藏 '+state.stars.length+'</p><p class="sub spacer">此处只备份 100 个动词的记录，不含分级词库和语法。换设备或清理浏览器前，请分别导出。</p><div class="flex">'+btn('export','导出进度','btn')+btn('import','导入进度','btn')+'</div>','settings')
}
const player=document.createElement('audio')
player.setAttribute('playsinline','');player.controls=true;player.preload='auto'
const dock=document.createElement('section')
dock.className='listenDock'
dock.innerHTML='<div class="listenActions"><span role="status"></span>'+btn('swapAudio','没声音？换个方式播放','link')+'</div>'
dock.append(player)
let currentButton=null,activeWord=null,spellingAudio=null,spellingPlaybackDone=null
function clearPlaying(){
 currentButton?.classList.remove('playing');currentButton=null
}
const verbAudioPlayer=makeRecordingPlayer(player,(event,label)=>{
 dock.querySelector('span').textContent=(useHuman(activeWord)?'真人录音':'Kokoro 合成录音')+' · '+label
 // Even a partial first repetition reveals the spelling. Loading, blocked
 // playback and unrelated audio must not affect this prompt.
 if(event==='playing'&&spellingAudio){
  const {quiz,item}=spellingAudio
  if(page===1&&quiz===state.quiz&&quiz.items[quiz.idx]===item&&!quiz.answer&&!quiz.audioAid){
   quiz.audioAid=true;save()
   if($('#spellHintStatus'))$('#spellHintStatus').textContent='已听提示，本题不计独立答对。'
  }
 }
 if(event==='done'||event==='error'||event==='incomplete'){
  const next=spellingPlaybackDone;spellingPlaybackDone=null;clearPlaying()
  if(event==='done')next?.()
 }
 if(event==='error'){player.hidden=false;toast('未能播放，请点播放器上的 ▶ 再试。')}
})
function stopReading(){
 spellingPlaybackDone=null;verbAudioPlayer.stop();clearPlaying();spellingAudio=null
 activeWord=null;dock.remove()
}
function armReading(text){
 if(!hasRecording(text))return false
 const native=useHuman(text),id=native?nativeIDs[text]:synthIDs[text]
 const url=(native?'native/':'ai/')+id+'.mp3'
 const data=native?verbAudio[id]:null
 verbAudioPlayer.select({key:url,url,data},state.rate)
 activeWord=text
 player.hidden=verbAudioPlayer.mode()!=='播放器二'
 dock.querySelector('span').textContent=(native?'真人录音':'Kokoro 合成录音')+' · 待播放'
 const parent=dialog.open?dialog.querySelector('.modal'):main
 if(dock.parentNode!==parent)parent.append(dock)
 return true
}
function speak(text,el,swap=false,repeats=state.repeats,onDone=null,answerPlayback=false){
 spellingPlaybackDone=null;clearPlaying()
 if(!armReading(text))return toast('暂时无法载入读音。')
 const quiz=state.quiz,item=quiz?.items[quiz.idx]
 spellingAudio=!answerPlayback&&page===1&&!dialog.open&&item?.mode===4&&!quiz.answer&&text===words[item.id].w&&
  (el?.closest('.spellhint')||swap&&spellingAudio)?{quiz,item}:null
 currentButton=el;el?.classList.add('playing')
 if(swap)player.hidden=false
 spellingPlaybackDone=onDone;verbAudioPlayer.play(repeats,swap)
}
window.addEventListener('biyori:quietchange',e=>{if(e.detail?.enabled){const next=spellingPlaybackDone;stopReading();next?.()}})
window.addEventListener('pagehide',stopReading)
function library(consult=false){main.innerHTML='<div class="head"><h1>动词词库</h1><a href="n5.html" data-desk="n5" class="nycourse">N5 词汇</a><a href="bunpo.html#four" data-desk="n4" class="nycourse">N4 词汇</a><a href="advanced.html?level=n3" data-desk="n3" class="nycourse">N3 词汇</a><a href="advanced.html?level=n2" data-desk="n2" class="nycourse">N2 词汇</a><a href="grammar-n32.html#n3" data-desk="grammar3" class="nycourse">N3 语法</a><a href="grammar-n32.html#n2" data-desk="grammar2" class="nycourse">N2 语法</a><span class="muted">已记住 '+state.known.length+' / 100</span></div><input type="search" placeholder="搜索日语、假名或中文" id="search" aria-label="搜索动词" value="'+clean(search)+'"><div class="tabs">'+['all','5','4','3','star','again','known'].map((k,i)=>opt('scope',k,['全部','N5','N4','N3','收藏','待复习','已记住'][i],scope===k)).join('')+'</div><div class="tabs">'+['全部类型',...classNames.slice(1),'自动词','他动词'].map((t,i)=>opt('group',i,t,group===i)).join('')+'</div><div id="list"></div>';list(consult)}
const normalize=s=>s.trim().normalize('NFKC').replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt()-96)).replace(/[。\s]/g,'')
function list(consult=false){
 const door=window.BiyoriDoorLookup,doorQuery=door?.matches(search);
 let arr=pool(scope).filter(o=>(!group||o.c===group||(group>=4&&[group===4?'自动词':'他动词','自他两用'].includes(o.v)))&&
  (doorQuery?door.entry(o.w,o.k):normalize(o.w+o.k+o.m).includes(normalize(search))))
 function doorExample(o){
  const row=doorQuery&&door.entry(o.w,o.k);
  return row?'<small class="sub"><strong lang="ja">'+row.pattern+'</strong> · '+row.note+'</small>':'';
 }
 if(search.trim())arr.sort((a,b)=>Number(b.k===normalize(search)||b.w===search)-Number(a.k===normalize(search)||a.w===search))
 // The generic library contains almost every answer. Only an exact search
 // for the active word, not opening the index or browsing unrelated rows,
 // is a deliberate consultation.
 const sought=normalize(search),hit=consult&&sought?arr.find(o=>[o.w,o.k,o.m].map(normalize).includes(sought)):null
 if(hit&&sawSpellingAnswer(hit.i))save()
 $('#list').innerHTML='<p class="sub">'+arr.length+' 个动词</p>'+(arr.length?'<section class="panel library">'+arr.map(o=>'<div class="line">'+btn('detail','<strong lang="ja">'+o.w+'</strong><span class="muted" lang="ja">'+o.k+'</span><span>'+o.m+'</span>'+doorExample(o),'',o.i)+'<span class="tag">N'+o.level+' · '+classNames[o.c]+'</span>'+audio(o.w)+star(o.i,'icon')+'</div>').join('')+'</section>':empty('这里还没有动词','试试更换关键词或筛选条件。',btn('clear','查看全部','primary')))
}
const spellingPOS=o=>window.BiyoriWordPOS?.render('',o.i,'动词・'+o.v,o.w)||'<span class="wordKinds" aria-label="词性与自他分类"><span class="posChip">'+clean(o.v||'动词')+'</span></span>';
const spellingArt=i=>'<img class="spell-result-art spell-prompt-art" '+homeArt(i)+' alt="本词配图" decoding="async">';
const spellingResult=(copy,i)=>'<div class="spell-result-with-art spell-prompt-with-art"><div class="spell-result-copy">'+copy+'</div>'+spellingArt(i)+'</div>';
function spellMissResult(o,value=''){
 const status=$('#missLive');
 if(status)status.innerHTML=value?retryMessage(o,value)+'<div>'+spellingPOS(o)+'</div>':'';
}
function spellingPanel(o,b,done){
 let markup='<div class="spellhint">'+btn('speak',icon('audio')+'听读音','opt',o.w,'听读音')+'</div>'
 if(done){
  const typed=normalize(b.answer.val),target=/[一-龯々]/.test(typed)?o.w:o.k
  return markup+'<div class="spelled" lang="ja">'+[...typed].map((k,i)=>'<span class="'+(b.answer.ok||k===target[i]?'good':'bad')+'">'+clean(k)+'</span>').join('')+'</div>'
 }
 markup+='<div id="spellHintStatus" role="status" class="sub">'+(b.cardAid?'已查看词卡，本题不计独立答对。':b.audioAid?'已听提示，本题不计独立答对。':'')+'</div>'
 const miss=b.singleMiss&&normalize(b.draft||'')===normalize(b.singleMiss)
 return markup+'<form id="typed" class="spellform"><div class="row"><input type="text" lang="ja" id="answer" aria-label="拼写答案" value="'+clean(b.draft||'')+'" aria-describedby="missLive"'+(miss?' aria-invalid="true"':'')+' spellcheck="false" autocapitalize="off" autocomplete="off" inputmode="text" enterkeyhint="done" autocorrect="off" placeholder="输入日语汉字或假名"></div><div id="missLive" role="status" style="color:#c33">'+(miss?retryMessage(o,b.singleMiss)+'<div>'+spellingPOS(o)+'</div>':'')+'</div><button type="submit" class="primary full">检查拼写</button></form>'
}
function firstDifference(o,value){
 let user=normalize(value),i=0
 if(/[一-龯々]/.test(user))return '请核对汉字和送假名。你写的是「'+clean(user)+'」，正确写法是「'+o.w+'」。'
 while(i<o.k.length&&user[i]===o.k[i])i++
 if(i===o.k.length)return '词尾多写了「'+clean(user.slice(i))+'」。'
 return '第 '+(i+1)+' 个假名'+(i===user.length?'漏写了「'+o.k[i]+'」。':'应为「'+o.k[i]+'」，你写的是「'+clean(user[i])+'」。')
}
function retryMessage(o,value){
 const hint=Spelling.matches(o.w,o.k,normalize(value))?'请只输入单词，不用加标点。':firstDifference(o,value)
 return '还差一点，再试一次。已记入错题本。'+hint
}
const modes=['假名识义','动词变形','组句练习','动词分类','单词拼写']
const descriptions=['看假名，选出中文意思','输入日语，独立完成变形','按中文提示排列日语词块','判断五段、一段或不规则','看中文或听读音，拼对自动通过']
function practice(){
 if(state.quiz)return quiz()
 let p=state.practice
 main.innerHTML='<div class="head"><h1>动词专项练习</h1>'+btn('nav',icon('errors')+'动词错题本 · '+state.mistakes.length,'select',3)+'</div><section class="panel"><a class="nycourse" href="listen.html#challenge" data-desk="listen"><b>进阶拼写</b><span>40 个新动词 · 可跳过熟词</span></a><h3>练习方式</h3><div class="grid">'+modes.map((m,i)=>btn('mode',icon(['book','swap','bubble','library','pen'][i])+'<span>'+m+'<span class="sub">'+descriptions[i]+'</span></span>','choice '+(p.mode===i?'on':''),i)).join('')+'</div><h3>练习范围</h3><div class="tabs">'+['5','4','3','mix','star','again','known'].map((k,i)=>opt('range',k,['N5','N4','N3','全部','我的收藏','待复习','已记住'][i],p.range===k)).join('')+'</div>'+(p.mode===1?'<h3>目标变形</h3><div class="tabs">'+opt('form','mix','混合',p.form==='mix')+formNames.map((f,i)=>opt('form',i,f,p.form==i)).join('')+'</div>':'')+'<h3>每组题数</h3><div class="tabs">'+[3,5,10].map(n=>opt('amount',n,n+' 题',p.amount===n)).join('')+'</div><p class="sub spacer">每次一题，答错自动收录。可用动词少于题数时，以实际数量为准。</p>'+btn('start','开始练习','primary full')+'</section>'
}
const key=q=>[q.id,q.mode,q.f].join('_')
const spellCorrection=(b,q)=>q?.mode===4&&b.wrong.some(a=>key(a)===key(q))
const unresolvedRoundErrors=b=>{
 const pending=new Set(state.mistakes.map(key))
 return b.wrong.filter(q=>pending.has(key(q)))
}
const clock=v=>Number.isSafeInteger(v)&&v>=Date.UTC(2015,0,1)&&v<=Date.now()+86400000
function putMistake(q){
 const id=key(q),old=state.mistakes.find(x=>key(x)===id)
 const missAt=Math.max(Date.now(),clock(old?.missAt)?old.missAt+1:0,(state.resolvedMistakes?.[id]?.at||0)+1)
 const item={id:q.id,mode:q.mode,f:q.f,missAt}
 if(old)state.mistakes[state.mistakes.indexOf(old)]=item;else state.mistakes.push(item)
}
function resolveMistake(q,correctedAt=Date.now()){
 const id=key(q),miss=state.mistakes.find(x=>key(x)===id)
 if(!miss)return false
 const missAt=clock(miss.missAt)?miss.missAt:null
 const ledger=state.resolvedMistakes??={}
 const at=Math.max(correctedAt,(missAt||0)+1,(ledger[id]?.at||0)+1)
 ledger[id]={at,missAt};state.mistakes=state.mistakes.filter(a=>key(a)!==id)
 return true
}
function validMistakeHistory(d,checkQuestion){
 if(!d.mistakes.every(q=>q.missAt===undefined||clock(q.missAt)))return false
 const ledger=d.resolvedMistakes
 return (d.quiz?.audioAid===undefined||typeof d.quiz.audioAid==='boolean')&&
  (d.quiz?.cardAid===undefined||typeof d.quiz.cardAid==='boolean')&&
  (d.spellConsults===undefined||validConsults(d.spellConsults))&&
  (d.quiz?.assisted===undefined||Number.isInteger(d.quiz.assisted)&&d.quiz.assisted>=0&&d.quiz.assisted<=d.quiz.items.length)&&
  (ledger===undefined||ledger&&typeof ledger==='object'&&!Array.isArray(ledger)&&Object.keys(ledger).length<=1500&&Object.entries(ledger).every(([k,v])=>{
   const [id,mode,f]=k.split('_').map(Number),q={id,mode,f}
   return key(q)===k&&checkQuestion(q)&&clock(v?.at)&&(v.missAt===null||clock(v.missAt)&&v.at>v.missAt)
  }))
}
function start(arr=null,mode=state.practice.mode,retry=false,singleSpell=false){
 let p=state.practice,items=retry?arr:shuffle(arr||pool(p.range)).filter(o=>mode!==1||p.form==='mix'||allowed(o).includes(+p.form)).slice(0,arr?arr.length:p.amount).map(o=>({id:o.i,mode,f:mode===1?(p.form==='mix'?shuffle(allowed(o))[0]:+p.form):-1}))
 if(!items.length)return toast('当前范围没有可用词条，试试其他范围或变形。')
 state.quiz={items,idx:0,score:0,retry,wrong:[],...(singleSpell?{singleSpell:true}:{})};prepare();go(1)
}
function upgradeQuiz(s){
 const b=s.quiz,q=b?.items[b.idx]
 // A pre-update spelling error might have been saved as final; reopen it for correction.
 if(q?.mode===4&&b.answer?.ok===false){
  b.singleMiss=b.draft=String(b.answer.val??'');b.answer=null
 }
}
function prepare(){
 let b=state.quiz,q=b.items[b.idx];b.answer=null;b.picked=[];b.draft="";delete b.singleMiss;delete b.audioAid;delete b.cardAid
 if(!q)return
 if(q.mode===4&&consultedToday().includes(q.id))b.cardAid=true
 const o=words[q.id]

 if(q.mode===0)b.choices=shuffle([q.id,...shuffle(words.filter(x=>x.k!==o.k&&x.m.split('，')[0]!==o.m.split('，')[0])).slice(0,3).map(x=>x.i)])
 if(q.mode===2){
 let r=ordered(o).map((_,i)=>i)
 b.order=shuffle(r);if(b.order.join()===r.join())b.order.reverse()
 }
}
function promptName(q){let o=words[q.id];return q.mode===1?o.w+' · '+formNames[q.f]:o.w+' · '+modes[q.mode]}
function quiz(){
 let b=state.quiz,q=b.items[b.idx]
 if(q)window.BiyoriResume?.mark('verb-quiz')
 else window.BiyoriResume?.clear('verb-quiz')
 if(!q){const pending=unresolvedRoundErrors(b),summary=b.singleSpell&&b.corrected?'原题已订正，已移出待订正；本题不计独立答对。':b.corrected||b.assisted?'共 '+b.items.length+' 题，独立答对 '+b.score+' 题'+(b.corrected?'，订正通过 '+b.corrected+' 题':'')+(b.assisted?'，提示后答对 '+b.assisted+' 题':'')+'。':'共 '+b.items.length+' 题，答对 '+b.score+' 题，正确率 '+Math.round(100*b.score/b.items.length)+'%。';main.innerHTML=empty('练习完成',summary,'<div class="flex" style="justify-content:center">'+btn('finish','返回练习','btn')+(pending.length?btn('retake','重练本组错题','primary'):btn('nav','返回今日学习','btn',0))+'<a class="btn deskReport'+(pending.length?'':' primary')+'" href="learning-center.html">今日小结</a>'+'</div>');return}
 let o=words[q.id],done=!!b.answer,mode=q.mode
 let title=[o.k,o.w,o.zh,o.w,o.m][mode],hint=['选择对应的中文意思','写出这个动词的「'+formNames[q.f]+'」','按原句语序组合词块，点击已选词块可以撤回','这个动词属于哪一类？','用汉字或假名拼出原形，拼对自动通过'][mode]
 let body=''
 if(mode===4)body=spellingPanel(o,b,done)
 if(mode===1)body='<form id="typed"><input lang="ja" type="text" class="answer" id="answer" aria-label="变形答案" autocomplete="off" autocapitalize="off" placeholder="输入假名或汉字" '+(done?'disabled value="'+clean(b.answer.val)+'"':'value="'+clean(b.draft||'')+'"')+'>'+(done?'':'<button class="primary full" type="submit">检查答案</button>')+'</form>'
 if(mode===0||mode===3)body='<div class="grid">'+(mode===0?b.choices:[1,2,3]).map(i=>{let ok=mode===0?i===o.i:i===o.c;return btn('pick',mode===0?words[i].m:classNames[i],'choice '+(done?(ok?'good':b.answer.val===i?'bad':''):''),i)}).join('')+'</div>'
 if(mode===2){
 const chunks=ordered(o).map(x=>x.replace(/[。、？]/g,''))
 body='<div class="wordbank slots" lang="ja">'+(b.picked.length?b.picked.map(i=>btn('remove',chunks[i],'opt on',i)).join(''):'<span class="sub">点击下方词块开始</span>')+'</div>'+(done?'':'<div class="wordbank" lang="ja">'+b.order.filter(i=>!b.picked.includes(i)).map(i=>btn('add',chunks[i],'opt',i)).join('')+'</div>'+btn('check','检查答案','primary full'))
 }
 if(done&&mode!==4)body=body.replaceAll('<button ','<button disabled ')
 const exercise='<p class="muted">'+hint+'</p><h2 lang="'+(mode===2||mode===4?'zh':'ja')+'">'+title+' '+(mode===0||mode===3?audio(o.w,'单词'):'')+'</h2>'+(mode===1||mode===3?'<p class="muted">'+o.k+' · '+o.m+'</p>':mode===0&&words.some(x=>x.i!==o.i&&x.k===o.k)?'<p class="muted">'+classNames[o.c]+' · '+o.v+'</p>':'')+body+(done?feedback(q,b.answer.ok)+btn('advance',b.idx+1===b.items.length?'查看结果':'下一题','primary full'):'')
 main.innerHTML='<div class="intro"><h1>'+(b.retry?'错题重练':modes[mode])+'</h1>'+progress(b.idx+1,b.items.length)+btn('quit','结束','select')+'</div><section class="panel quiz">'+(mode===4?spellingResult(exercise,q.id):exercise)+'</section>'
 if(mode===4&&!done)$('#answer').focus({preventScroll:true})
}
function feedback(q,ok){
 let o=words[q.id],m=q.mode
 let line=m===1?forms(o)[q.f]+'（'+forms(o,true)[q.f]+'）':m===2?jp(o.ex):o.w+'（'+BiyoriReadingDisplay.kana(o.k)+'） · '+(m===0||m===4?o.m:classNames[o.c])
 let note=m===4?(ok?jp(o.ex)+' '+o.zh:firstDifference(o,state.quiz.answer.val)):m===1?rule(o,q.f):m===3?(o.c===1?(o.k.endsWith('る')?'虽然以「る」结尾，它仍是五段动词。':'词尾在不同假名段间变化。'):'')+'ます形是「'+forms(o)[0]+'」，て形是「'+forms(o)[1]+'」。':m===2?'参考语序以谓语「'+plain(o.ex.split('*')[1]).replace('。','')+'」收尾。'+(ok?'':'其他语序也可能成立，本题按词卡原句核对。'):jp(o.ex)+' '+o.zh
 return '<div class="feedback '+(ok?'good':'bad')+'"><strong>'+(ok?(m===4?Spelling.badge(spellCorrection(state.quiz,q)?'订正正确':spellAid(state.quiz)?'提示后答对':'拼写通过'):'回答正确'):m===2?'和原句语序不同':'再看一下正确答案')+'</strong>'+(m===4?'<div>'+spellingPOS(o)+'</div>':'')+'<p lang="ja">'+line+' '+audio(m===1?forms(o)[q.f]:m===2?plain(o.ex):o.w)+'</p><p>'+note+((m===0||(m===4&&ok))?audio(plain(o.ex),'例句'):'')+'</p>'+btn('detail','查看词条与变形','link',o.i)+'</div>'
}
// The local daily report only receives an item ID and grading flags.
function verbEvidence(q,result,assisted=false,retry=false){
 const mode=['选义','变形','排序','分类','拼写'][q.mode]||'认读'
 window.BiyoriEvidence?.append({kind:'verb',source:'verbs',id:q.id,level:'N'+words[q.id].level,
  exerciseId:q.id+'.v'+(q.mode??'r')+(q.f>=0?q.f:''),mode,result,ok:result==='correct',
  independent:result==='correct'&&!assisted&&!retry,fresh:false,hint:assisted,repeat:retry,
  errorType:result==='incorrect'?['辨义','变形','语序','辨义','拼写'][q.mode]:'',at:Date.now()})
}
function check(val){
 if(!progressStore.canWrite())return
 let b=state.quiz,q=b?.items[b.idx];if(!q||b.answer)return
 let o=words[q.id],ok
 if(q.mode===4){
 val=val.trim()
 if(!normalize(val))return toast('请先拼写单词')
 ok=Spelling.matches(o.w,o.k,val)
 if(!ok){
  // Keep the same form live: do not create a final answer or move the quiz.
  // An unchanged resubmission does not count as another study attempt.
  const changed=!b.singleMiss||normalize(val)!==normalize(b.singleMiss)
  if(changed)mark()
  if(!b.wrong.some(x=>key(x)===key(q)))b.wrong.push(q)
  if(changed)putMistake(q)
  const retry=!!b.retry,aid=spellAid(b)
  b.singleMiss=val;b.draft=val;save().then(saved=>{if(saved&&changed)verbEvidence(q,'incorrect',aid,retry)})
  stopReading()
  const input=$('#answer')
  if(input){
   input.setAttribute('aria-invalid','true')
   // Keep keyboard focus, but let the learner replace the entire spelling.
   input.focus({preventScroll:true});input.select()
  }
  spellMissResult(o,val)
  if(changed&&!window.BiyoriQuiet?.enabled())speak(o.w,null,false,1,null,true)
  return
 }
 }
 if(q.mode===0)ok=val===o.i
 if(q.mode===3)ok=val===o.c
 if(q.mode===1){if(!normalize(val))return toast('请先输入答案');ok=[forms(o)[q.f],forms(o,true)[q.f]].includes(normalize(val))}
 if(q.mode===2){
 if(b.picked.length!==b.order.length)return toast('还有词块没有用完')
 let chunks=ordered(o).map(x=>x.replace(/[。、？]/g,''))
 ok=b.picked.map(i=>chunks[i]).join('')===chunks.join('')}
 const corrected=spellCorrection(b,q),aid=q.mode===4&&spellAid(b),retry=!!b.retry
 stopReading();b.answer={val,ok};mark()
 if(ok){
  // Closing this exact original ticket does not imply independent mastery.
  if(corrected)b.corrected=(b.corrected||0)+1
  else if(aid)b.assisted=(b.assisted||0)+1
  else b.score++
  resolveMistake(q)
 }
 else{b.wrong.push(q);putMistake(q)}
 render().then(saved=>{if(saved)verbEvidence(q,ok?'correct':'incorrect',corrected||aid,retry)})
}
function errors(){let a=state.mistakes;main.innerHTML='<div class="head"><h1>动词错题本</h1><span class="muted">'+a.length+' 道待订正</span></div><p class="sub">这里只列动词专项练习。<a href="learning-center.html#review">查看跨课程待订正与复习 ›</a></p>'+(a.length?'<section class="panel"><div class="row"><p class="sub">同一道题答对后会自动移出。</p>'+btn('redo','重练错题','primary')+'</div>'+a.map((q,i)=>'<div class="line">'+btn('detail','<span>'+promptName(q)+'<span class="sub" style="display:block">'+words[q.id].m+'</span></span>','',q.id)+btn('single','重练','opt',i)+'</div>').join('')+'</section>':empty('暂时没有错题','练习中答错的题目会自动出现在这里。',btn('nav','去练习','primary',1)))}
function move(d,rate){
 if(!progressStore.canWrite())return
 BiyoriHome.remember('verbs')
 stopReading()
 let s=state.session,id=s.list[s.idx]
 if(rate!==undefined){
 s.answers[id]=rate;toggle(state.again,id,rate===0);toggle(state.known,id,rate===1);mark()
 }
 if(s.idx+d>=s.list.length)s.done=true
 else s.idx=Math.max(0,s.idx+d)
 render(true).then(saved=>{if(saved&&rate!==undefined)verbEvidence({id},'read')})
 if(s.done)BiyoriHome.focusStudy()
 if(state.auto&&!s.done&&!window.BiyoriQuiet?.enabled())speak(words[s.list[s.idx]].w,$('.meaning .audio'))
}
const openStudio=createStudio(()=>{verbAudioPlayer.stop();clearPlaying()})
function action(a,v,el){
 const n=+v,s=state.session,b=state.quiz
 switch(a){
 case 'deskStudy':window.BiyoriResume?.mark('verb-card');return BiyoriHome.focusStudy()
 case 'bunpo':BiyoriHome.remember('grammar');location.href='bunpo.html#map';return
 case 'nav':if(n===1&&b&&b.idx===b.items.length)state.quiz=null;return go(n)
 case 'studio':if(sawSpellingAnswer(n))save();return openStudio(n,words[n],state.rate)
 case 'swapAudio':if(activeWord)return speak(activeWord,null,true);return
 case 'speak':return speak(v,el)
 case 'settings':return settings()
 case 'packs':return showPacks()
 case 'pack':if((v!==state.pack||v==='star'||v==='again')&&!newSession(v))return toast('这个词组还没有动词');return goStudy()
 case 'star':{if(!progressStore.canWrite())return;toggle(state.stars,n,!state.stars.includes(n));const yes=state.stars.includes(n);save().then(saved=>{if(saved)toast(yes?'已加入收藏':'已取消收藏')});if(page===0)learn();if(page===2)list();if(dialog.open)el.outerHTML=star(n,'icon');return}
 case 'forms':case 'detail':return showRules(n,1,a==='detail')
 case 'rule':return showRules(modalId,n,modalType==='detail')
 case 'close':return closeBox()
 case 'rate':return move(1,n)
 case 'prev':return move(-1)
 case 'next':return move(1)
 case 'retry':state.session={list:s.list.filter(i=>s.answers[i]!==1),answers:{},idx:0,done:false};return goStudy()
 case 'nextPack':if(!newSession())newSession('mix');return goStudy()
 case 'spellOne':case 'spellHere':
 if(b&&b.idx<b.items.length)return modal('开始拼写？','<p class="spacer">当前练习会结束，已有错题保留。</p>'+btn('doSpell','开始拼写','primary',v),'confirm')
 case 'doSpell':return start(v===''?s.list.map(i=>words[i]):[words[n]],4,false,v!=='')
 case 'practiceHere':if(b&&b.idx<b.items.length)return modal('切换到本组练习？','<p class="spacer">当前练习会结束，已有错题保留。</p>'+btn('here','开始本组练习','primary'),'confirm')
 case 'here':return start(s.list.map(i=>words[i]),0)
 case 'scope':scope=v;return library()
 case 'group':group=n;return library()
 case 'clear':scope='all';search='';group=0;return library()
 case 'mode':case 'range':case 'form':case 'amount':state.practice[a]=['range','form'].includes(a)?v:n;save();return practice()
 case 'start':return start()
 case 'add':if(!b.picked.includes(n))b.picked.push(n);save();return quiz()
 case 'remove':b.picked=b.picked.filter(i=>i!==n);save();return quiz()
 case 'pick':return check(n)
 case 'check':return check('')
 case 'advance':if(!b?.answer||b.items[b.idx]?.mode===4&&!b.answer.ok)return;stopReading();b.idx++;prepare();render();return scrollTo(0,0)
 case 'quit':return modal('结束本次练习？','<p class="spacer">本组尚未完成，答错的题目会保留在错题本。</p><div class="flex">'+btn('close','继续练习','btn')+btn('finish','结束练习','primary')+'</div>','confirm')
 case 'finish':window.BiyoriResume?.clear('verb-quiz');state.quiz=null;return go(1)
 case 'retake':{const pending=unresolvedRoundErrors(b);return pending.length?start(pending,0,true):quiz()}
 case 'redo':case 'single':
 if(b&&b.idx<b.items.length)return modal('开始错题重练？','<p class="spacer">当前练习将结束，已有错题保留。</p>'+btn('yesRedo','开始重练','primary',a==='single'?v:'all'),'confirm')
 case 'yesRedo':return start(a==='redo'||v==='all'?shuffle(state.mistakes).slice(0,10):[state.mistakes[n]],0,true)
 case 'export':{
 let url=URL.createObjectURL(new Blob([JSON.stringify(state)],{type:'application/json'})),link=document.createElement('a');link.href=url;link.download='动词日和-'+day()+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),2000);break}
 case 'import':$('#upload').click();break
 case 'accept':if(pending&&progressStore.canWrite()){state=pending;upgradeQuiz(state);delete state.voice;pending=null;save().then(saved=>{if(saved)toast('已导入学习记录')});go(0,false)}break
 }
}
let pending
function valid(d){
 const id=i=>Number.isInteger(i)&&!!words[i],ids=a=>Array.isArray(a)&&a.every(id),q=x=>id(x.id)&&[0,1,2,3,4].includes(x.mode)&&(x.mode===1?allowed(words[x.id]).includes(x.f):x.f===-1)
 let s=d.session,b=d.quiz,p=d.practice
 return d.version===1&&['5','4','3','mix','again','star'].includes(d.pack)&&ids(d.again)&&ids(d.known)&&ids(d.stars)&&Array.isArray(d.mistakes)&&d.mistakes.every(q)&&validMistakeHistory(d,q)&&Number.isFinite(d.rate)&&(!d.repeats||[1,2,3].includes(d.repeats))&&Object.values(d.days).every(Number.isInteger)&&[0,1,2,3,4].includes(p.mode)&&[3,5,10].includes(p.amount)&&typeof p.range==='string'&&typeof p.form==='string'&&s&&ids(s.list)&&Number.isInteger(s.idx)&&id(s.list[s.idx])&&s.answers&&(!b||(b.items.every(q)&&b.wrong.every(q)&&(!b.singleSpell||(b.singleSpell===true&&b.items.length===1&&b.items[0].mode===4&&!b.retry))&&(!b.singleMiss||(b.items[b.idx]?.mode===4&&typeof b.singleMiss==='string'))&&(!Object.hasOwn(b,'corrected')||(Number.isInteger(b.corrected)&&b.corrected>=0&&b.corrected<=b.items.length))&&Number.isInteger(b.score)&&Number.isInteger(b.idx)&&b.idx>=0&&b.idx<=b.items.length&&(!b.answer||['string','number'].includes(typeof b.answer.val))&&(b.idx===b.items.length||(b.items[b.idx].mode!==0||ids(b.choices))&&(b.items[b.idx].mode!==2||ids(b.picked)&&ids(b.order)))))
}
$('#upload').onchange=async e=>{
 let file=e.target.files[0];if(!file)return;e.target.value=''
 try{if(file.size>1000000)throw Error();let d=JSON.parse(await file.text());if(!valid(d))throw Error();pending=d;modal('导入学习记录？','<p class="spacer">备份中有 '+d.known.length+' 个已记住的动词。导入会替换此浏览器中的现有进度。</p><div class="flex">'+btn('close','取消','btn')+btn('accept','确认导入','primary')+'</div>','confirm')}catch{toast('无法读取，请选择由动词日和导出的 JSON 文件。')}
}
document.addEventListener('input',e=>{if(e.target.id==='answer'&&[1,4].includes(state.quiz?.items[state.quiz.idx]?.mode)){state.quiz.draft=e.target.value;window.BiyoriResume?.mark('verb-quiz');if($('#missLive'))spellMissResult();e.target.removeAttribute('aria-invalid');save()}if(e.target.id==='search'){search=e.target.value;list(true)}})
document.addEventListener('change',e=>{let x=e.target;if(x.id==='voiceChoice'){stopReading();setAI(+x.value);armReading('食べる');return}if(x.id==='speed'||x.id==='repeats'){stopReading();state[x.id==='speed'?'rate':'repeats']=+x.value;}else if(['auto','ruby'].includes(x.id))state[x.id]=x.checked;else return;save();if(dialog.open&&modalType==='settings')armReading('食べる');else if(page===0)learn()})
document.addEventListener('click',e=>{let el=e.target.closest('[data-a]');if(el&&!el.disabled)action(el.dataset.a,el.dataset.v,el)})
function submitSpelling(input,auto=false){
 const b=state.quiz,q=b?.items[b.idx]
 if(input!==$('#answer')||page!==1||dialog.open||q?.mode!==4||b.answer||Spelling.busy(input))return
 if(auto&&!Spelling.matches(words[q.id].w,words[q.id].k,input.value))return
 Spelling.cancel(input)
 check(input.value)
 if(b.answer?.ok){
  const button=main.querySelector('[data-a="advance"]'),word=words[q.id].w;
  const next=()=>Spelling.proceed(button,()=>page===1&&!dialog.open&&state.quiz===b&&b.items[b.idx]===q);
  if(hasRecording(word)&&!window.BiyoriQuiet?.enabled())speak(word,main.querySelector('.feedback .audio'),false,1,next,true);
  else next();
 }
}
Spelling.watch(document,'#answer',el=>submitSpelling(el,true))
document.addEventListener('submit',e=>{
 if(e.target.id!=='typed')return
 e.preventDefault()
 const input=$('#answer'),b=state.quiz,q=b?.items[b.idx]
 if(!input||!q)return
 if(q.mode===4){
  Spelling.submit(input,()=>submitSpelling(input),()=>{
   const status=$('#missLive')
   if(status)status.textContent='请先确认日语输入法的候选词。'
  })
 }else if(!Spelling.busy(input))check(input.value)
})
document.addEventListener('keydown',e=>{
 if(e.defaultPrevented||document.querySelector('dialog[open]')||e.metaKey||e.altKey||e.ctrlKey||e.isComposing||e.keyCode===229||e.repeat||page!==0||!state.session||state.session.done)return
 const target=e.target
 if(target.isContentEditable||target.closest?.('input,select,textarea,audio,video,[role="textbox"],.desk,header'))return
 if(e.key===' '){
  if(target.closest?.('button,summary,a[href],[role="button"],[role="link"]'))return
  const play=$('.meaning .audio')
  if(play){e.preventDefault();play.click()}
 }
 if(e.key==='1'||e.key==='2')move(1,+e.key-1)
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();move(e.key==='ArrowLeft'?-1:1)}
})
// A back/forward cache restore can keep the previous bookmark and date onscreen.
// Refresh the launcher alone; this must not write or re-arm audio in an old tab.
function refreshDesk(){
 if(page===0&&state.session)BiyoriHome.refresh(deskContext())
}
window.addEventListener('pageshow',e=>{if(e.persisted)refreshDesk()})
window.addEventListener('storage',e=>{if(e.key===window.BiyoriResume?.key||e.key===BiyoriHome.key||e.key===null||e.key==='biyori.advanced.v1'||e.key==='biyori.n5.notebook.v1'||e.key==='doushi-biyori-v1'||
 e.key==='sentence-hearing-v1'||e.key==='biyori.union.1'||e.key==='biyori.n5.v1'||e.key==='biyori.n5.daily.v1'||e.key.startsWith('biyori.grammar.studio.v1.')||e.key.startsWith('biyori.evidence.v1.')||e.key.startsWith('biyori.grammar.upper.v1.')||e.key.startsWith('biyori.grammar.defer.v1.'))refreshDesk()})
upgradeQuiz(state)
// Repair only demonstrably corrected legacy tickets. Keep the historical
// events and due dates untouched, and use the original correction timestamp.
if(initialProgress&&Array.isArray(state.mistakes)){
 const fixes=window.BiyoriNotebookView?.verbSpellingFixes(state.mistakes)
 if(fixes?.size&&progressStore.canWrite()){
  for(const [id,at] of fixes)resolveMistake({id,mode:4,f:-1},at)
  save()
 }
}
const reviewSentence=new URLSearchParams(location.search).get('dictation')
if(location.hash==='#verb-errors'){
 page=3;main.dataset.page='3';header();errors()
}else render()
if(location.hash!=='#verb-errors'&&reviewSentence!==null&&/^(?:0|[1-9]\d?)$/.test(reviewSentence)&&
 words[+reviewSentence]&&phraseData[+reviewSentence]){
 openStudio(+reviewSentence,words[+reviewSentence],state.rate,'write')
}else if(location.hash!=='#verb-errors'&&window.BiyoriResume?.requested('sentence')){
 const x=BiyoriResume.current('sentence')
 if(Number.isInteger(x?.id)&&x.id>=0&&x.id<100&&words[x.id])openStudio(x.id,words[x.id],state.rate,x.phase)
}
