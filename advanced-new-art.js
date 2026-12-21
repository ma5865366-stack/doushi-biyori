/* Original 512×512 illustrations, stored in static range packs with exact card keys. */
(()=>{
'use strict';
const source=window.BiyoriAdvancedArt20261220, prior=window.AdvancedMedia;
if(!source?.rows||!source.packs||!prior)return;
const extra=window.BiyoriFinalArt224;
if(extra?.rows?.advanced){
 const offset=source.packs.length;
 source.packs.push(...extra.packs);
 for(const [id,row] of Object.entries(extra.rows.advanced)){
  if(!Object.hasOwn(source.rows,id))source.rows[id]=[...row.slice(0,3),offset+row[3],row[4],row[5]];
 }
}
const match=w=>{
  const r=Number.isInteger(w?.id)?source.rows[w.id]:null;
  return r&&(r[0]===w.w||r[0]===w.sourceForm)&&r[1]===w.k&&r[2]===w.ex?r:null;
};
// Range packs are not browser-cached by individual illustration. Keep a
// handful of exact slices in memory so a card can reuse a warmed image.
const slices=new Map();
let prefetches=0;
function artData(r,speculative=false){
 const key=r.slice(3).join(':');
 if(slices.has(key)){
  const existing=slices.get(key);slices.delete(key);slices.set(key,existing);
  // A server without range support may reject speculative work. A visible
  // card is then allowed to use the original full-file fallback.
  return !speculative&&existing.speculative?existing.catch(()=>artData(r)):existing;
 }
 const [name,size]=source.packs[r[3]],start=r[4],length=r[5];
 const item=fetch(new URL('vocab-art-20261220/'+name,document.baseURI),{
  headers:{Range:'bytes='+start+'-'+(start+length-1)},...(speculative?{priority:'low'}:{})
 }).then(async res=>{
  let bytes;
  if(res.status===206){
   const range=res.headers.get('Content-Range');
   if(range!=='bytes '+start+'-'+(start+length-1)+'/'+size){await res.body?.cancel();throw new Error('Invalid illustration range');}
   bytes=new Uint8Array(await res.arrayBuffer());
  }else if(res.status===200&&!speculative){
   const buffer=await res.arrayBuffer();
   if(buffer.byteLength!==size)throw new Error('Invalid illustration pack');
   bytes=new Uint8Array(buffer,start,length);
  }else{
   await res.body?.cancel();throw new Error('Illustration range unavailable');
  }
  if(bytes.length!==length||String.fromCharCode(...bytes.slice(0,4))!=='RIFF'||
     String.fromCharCode(...bytes.slice(8,12))!=='WEBP')throw new Error('Invalid illustration slice');
  return await new Promise((resolve,reject)=>{
   const reader=new FileReader();
   reader.onerror=reject;reader.onload=()=>resolve(reader.result);
   reader.readAsDataURL(new Blob([bytes],{type:'image/webp'}));
  });
 }).catch(error=>{
  if(slices.get(key)===item)slices.delete(key);
  throw error;
 });
 item.speculative=speculative;
 slices.set(key,item);
 while(slices.size>5)slices.delete(slices.keys().next().value);
 return item;
}
let warmTimer=0;
function warmArt(...words){
 clearTimeout(warmTimer);
 const connection=navigator.connection;
 if(document.hidden||connection?.saveData||/(^|-)2g$/.test(connection?.effectiveType||''))return;
 warmTimer=setTimeout(()=>{
  if(document.hidden)return;
  const flat=[];
  for(const w of words.filter(Boolean).slice(0,2)){
   const r=match(w);
   if(!r){
    const src=/\bsrc="(vocab-action\/[^"]+\.webp)"/.exec(prior.art(w)||'')?.[1];
    if(src)flat.push(src);
   }else if(prefetches<2&&!slices.has(r.slice(3).join(':'))){
    prefetches++;
    artData(r,true).then(src=>window.BiyoriCardFlip?.prime(src)).catch(()=>{}).finally(()=>prefetches--);
   }
  }
  if(flat.length)window.BiyoriCardFlip?.warm(...flat);
 },42);
}
function load(img,w,r){
 if(!img?.isConnected)return;
 const fallback=()=>{
  if(!img.isConnected)return;
  const fig=img.closest('figure[data-pack-art]');
  if(fig)fig.outerHTML=prior.art(w)||'';
 };
 artData(r).then(src=>{
  if(img.isConnected){img.onerror=fallback;img.src=src;}
 }).catch(fallback);
}
let sequence=0;
function art(w){
  const r=match(w);
  if(!r)return prior.art(w);
  const token='advanced-new-art-'+(++sequence);
  requestAnimationFrame(()=>load(document.getElementById(token),w,r));
  return '<figure class="advArt advSceneFigure" data-pack-art="'+w.id+'" style="display:block;aspect-ratio:auto;margin:0;background:none;border-radius:0">'+
    '<img id="'+token+'" alt="" decoding="async" width="512" height="512" style="display:block;width:100%;height:auto;aspect-ratio:1;object-fit:contain;border-radius:14px">'+
    '</figure>';
}
window.AdvancedMedia=Object.freeze({...prior,art,warmArt});
})();
