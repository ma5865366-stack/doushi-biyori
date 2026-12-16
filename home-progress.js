// The home page keeps an in-memory study session. An old tab may read it,
 // but it must never write that snapshot over a newer save from another tab.
const HomeProgress=(()=>{
 function open(key){
  const unread=Symbol('unread');
  let expected=unread, initial=null, damaged=false, message='', reason='';
  const stale='学习进度已在另一个页面更新。本页没有覆盖它。请刷新本页再继续。';
  const failed='这次进度未保存到浏览器。请先在「学习设置」导出进度，再检查浏览器存储空间，暂时不要关闭页面。';
  const invalid='无法读取原来的学习进度。为保留原记录，本页暂时不写入；请检查浏览器存储后再刷新。';
  try{
   expected=localStorage.getItem(key);
   if(expected!==null){
    const value=JSON.parse(expected);
    if(value?.version!==1||typeof value!=='object'||Array.isArray(value))damaged=true;
    else initial=value;
   }
  }catch{damaged=true}
  function show(host,id){
   if(!host)return;
   let notice=document.getElementById(id);
   if(!message){notice?.remove();return}
   if(!notice){
    notice=document.createElement('section');
    notice.id=id;notice.setAttribute('role','alert');
    Object.assign(notice.style,{boxSizing:'border-box',background:'#fff3d2',color:'#382604',border:'1px solid #bc8631',borderRadius:'12px',padding:'12px 16px',font:'inherit',fontSize:'14px',lineHeight:'1.5',overflowWrap:'anywhere'});
    if(host===document.body){
     Object.assign(notice.style,{position:'fixed',zIndex:'9999',left:'50%',bottom:'max(12px,env(safe-area-inset-bottom))',transform:'translateX(-50%)',width:'min(540px, calc(100% - 24px))',boxShadow:'0 3px 14px #0003'});
     host.append(notice);
    }else{notice.style.margin='10px 0 0';host.append(notice)}
   }
   if(notice.dataset.message===message)return;
   notice.dataset.message=message;
   notice.textContent=message;
   if(reason==='stale'){
    const button=document.createElement('button');
    button.type='button';button.className='btn';button.textContent='刷新本页';
    button.style.marginInlineStart='10px';
    button.onclick=()=>location.reload();notice.append(' ',button);
   }
  }
  function paint(){
   show(document.body,'home-storage-alert');
   const dialog=document.querySelector('dialog[open]');
   if(dialog)show(dialog,'home-storage-dialog-alert');
   else document.getElementById('home-storage-dialog-alert')?.remove();
  }
  function notice(code,text){reason=code;message=text;paint()}
  function canWrite(){
   if(damaged||expected===unread){notice('read',invalid);return false}
   try{
    if(localStorage.getItem(key)!==expected){notice('stale',stale);return false}
    return true;
   }catch{notice('write',failed);return false}
  }
  async function write(state){
   try{
    // Capture this interaction before the lock request. The next save may
    // already be queued in this tab; the order of lock requests is preserved.
    const encoded=JSON.stringify(state);
    return await BiyoriStudyWrite.run(()=>{
     if(!canWrite())return false;
     if(encoded!==expected){
      localStorage.setItem(key,encoded);
      if(localStorage.getItem(key)!==encoded){notice('write',failed);return false}
     }
     expected=encoded;
     if(message)notice('','');
     return true;
    });
   }catch{notice('write',failed);return false}
  }
  window.addEventListener('storage',e=>{if((e.key===key||e.key===null)&&!damaged)canWrite()});
  window.addEventListener('focus',()=>{if(!damaged)canWrite()});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!damaged)canWrite()});
  const dialog=document.querySelector('dialog');
  if(dialog)new MutationObserver(()=>{if(message)paint()}).observe(dialog,{attributes:true,attributeFilter:['open'],childList:true});
  if(damaged)notice('read',invalid);
  return {read:()=>initial,canWrite,write};
 }
 return {open};
})();
