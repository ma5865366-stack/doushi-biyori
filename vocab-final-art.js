/* Load only the selected illustration from a static range pack. */
window.BiyoriFinalArt=(()=>{
 'use strict';
 const data=window.BiyoriFinalArt224;
 let seq=0;
 const full=new Map();
 const cache=(name,bytes)=>{if(full.size>=3)full.delete(full.keys().next().value);full.set(name,bytes)};
 async function photo([pack,offset,length]){
  const [name,size]=data.packs[pack];
  const end=offset+length-1;
  let bytes=full.get(name)?.subarray(offset,end+1);
  if(!bytes){
   const res=await fetch(new URL('vocab-art-20261220/'+name,document.baseURI),{headers:{Range:'bytes='+offset+'-'+end}});
   if(res.status===206&&res.headers.get('Content-Range')==='bytes '+offset+'-'+end+'/'+size){
    bytes=new Uint8Array(await res.arrayBuffer());
   }else if(res.status===200){
    const all=new Uint8Array(await res.arrayBuffer());
    if(all.length!==size)throw new Error('Illustration pack size mismatch');
    cache(name,all);bytes=all.subarray(offset,end+1);
   }else throw new Error('Illustration unavailable');
  }
  if(bytes.length!==length||String.fromCharCode(...bytes.subarray(0,4))!=='RIFF'||String.fromCharCode(...bytes.subarray(8,12))!=='WEBP')throw new Error('Invalid illustration data');
  return new Promise((resolve,reject)=>{
   const reader=new FileReader();
   reader.onload=()=>resolve(reader.result);
   reader.onerror=reject;
   reader.readAsDataURL(new Blob([bytes],{type:'image/webp'}));
  });
 }
 function attributes(group,id,fallback){
  const row=Number.isInteger(id)?data?.rows?.[group]?.[id]:null;
  if(!row)return null;
  const token='art224-'+(++seq);
  requestAnimationFrame(async()=>{
   const img=document.getElementById(token);
   if(!img?.isConnected)return;
   const useFallback=()=>{if(img.isConnected){img.onerror=null;img.src=fallback()}};
   try{const url=await photo(row);if(img.isConnected){img.onerror=useFallback;img.src=url}}
   catch{useFallback()}
  });
  return 'id="'+token+'" width="512" height="512" data-new-illustration="'+group+':'+id+'"';
 }
 return Object.freeze({attributes});
})();
