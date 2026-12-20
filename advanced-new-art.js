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
function load(img,w,r){
  if(!img?.isConnected)return;
  const [name,size]=source.packs[r[3]],start=r[4],length=r[5];
  const fallback=()=>{
    if(!img.isConnected)return;
    const fig=img.closest('figure[data-pack-art]');
    if(fig)fig.outerHTML=prior.art(w)||'';
  };
  const decode=bytes=>{
    if(!img.isConnected)return;
    if(bytes.length!==length||String.fromCharCode(...bytes.slice(0,4))!=='RIFF'||
       String.fromCharCode(...bytes.slice(8,12))!=='WEBP')throw new Error('Invalid illustration slice');
    const reader=new FileReader();
    reader.onerror=fallback;
    reader.onload=()=>{if(img.isConnected){img.onerror=fallback;img.src=reader.result;}};
    reader.readAsDataURL(new Blob([bytes],{type:'image/webp'}));
  };
  fetch(new URL('vocab-art-20261220/'+name,document.baseURI),{headers:{Range:'bytes='+start+'-'+(start+length-1)}})
    .then(async res=>{
      if(!img.isConnected)return;
      if(res.status===206){
        const range=res.headers.get('Content-Range');
        if(range!=='bytes '+start+'-'+(start+length-1)+'/'+size)throw new Error('Invalid illustration range');
        return decode(new Uint8Array(await res.arrayBuffer()));
      }
      if(res.status===200){
        const buffer=await res.arrayBuffer();
        if(buffer.byteLength!==size)throw new Error('Invalid illustration pack');
        return decode(new Uint8Array(buffer,start,length));
      }
      throw new Error('Illustration unavailable');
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
window.AdvancedMedia=Object.freeze({...prior,art});
})();
