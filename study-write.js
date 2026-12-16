// One origin-wide write lock for N5 progress and backup imports. A storage
// event or a getItem/setItem pair is not a lock across browser processes.
(() => {
 'use strict';
 const lock='biyori.study-progress.write.v1';
 const unavailable=()=>Error('当前浏览器无法安全写入学习记录。请在支持安全存储的浏览器中打开本页。');
 let database;
 function openCoordinator(){
  if(!database){
   database=new Promise((resolve,reject)=>{
    if(!globalThis.indexedDB){reject(unavailable());return}
    const r=indexedDB.open(lock,1);
    r.onupgradeneeded=()=>r.result.createObjectStore('queue');
    r.onerror=r.onblocked=()=>reject(unavailable());
    r.onsuccess=()=>{
     const db=r.result;db.onversionchange=()=>{db.close();database=null};resolve(db)
    };
   });
   database.catch(()=>{database=null});
  }
  return database;
 }
 async function run(work){
  if(navigator.locks?.request)return navigator.locks.request(lock,{mode:'exclusive'},work);
  // Older browsers can serialize synchronous work with a same-origin
  // IndexedDB readwrite transaction. The queue store holds no learner data.
  const db=await openCoordinator();
  return new Promise((resolve,reject)=>{
   let tx;
   try{tx=db.transaction('queue','readwrite')}catch{reject(unavailable());return}
   tx.onabort=()=>reject(unavailable());
   const read=tx.objectStore('queue').get('turn');
   read.onsuccess=()=>{
    try{
     const result=work();
     if(result?.then)throw Error('学习记录写入必须同步完成。');
     resolve(result)
    }catch(e){reject(e)}
   };
  });
 }
 function transaction(build){
  return run(()=>{
   const reads=new Map(),writes=new Map();
   const read=key=>{
    if(!reads.has(key))reads.set(key,localStorage.getItem(key));
    return reads.get(key);
   };
   const set=(key,value)=>{
    const raw=JSON.stringify(value);
    if(raw===read(key))writes.delete(key);else writes.set(key,raw);
   };
   const result=build({read,set});
   if(result?.then)throw Error('学习记录写入必须同步完成。');
   if([...reads].some(([key,raw])=>localStorage.getItem(key)!==raw))
     throw Error('学习记录刚在其他页面更新，本次未保存。请再试一次。');
   const written=[];
   try{
    for(const [key,raw] of writes){
     if(localStorage.getItem(key)!==reads.get(key))throw Error();
     localStorage.setItem(key,raw);written.push([key,raw]);
     if(localStorage.getItem(key)!==raw)throw Error();
    }
   }catch{
    let restored=true;
    for(const [key,raw] of written.reverse()){
     try{
      const current=localStorage.getItem(key),old=reads.get(key);
      if(current===old)continue;
      if(current!==raw){restored=false;continue}
      if(old===null)localStorage.removeItem(key);else localStorage.setItem(key,old);
      if(localStorage.getItem(key)!==old)restored=false;
     }catch{restored=false}
    }
    throw Error(restored?'未能保存学习记录，本次未推进。请检查浏览器存储后重试。':
      '学习记录写入中断，无法确认已还原。请保留备份并刷新核对。');
   }
   return result;
  });
 }
 window.BiyoriStudyWrite=Object.freeze({run,transaction});
})();
