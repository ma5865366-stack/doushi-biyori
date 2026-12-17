// Discard only this deployment's four former optional model files. GitHub Pages
// can share one origin between repositories, so do not delete a whole cache.
(()=>{
  'use strict';
  const src=document.currentScript?.src;
  if(!src)return;
  const url=new URL(src);
  if(url.origin!==location.origin||!url.pathname.endsWith('/reader/cache-retire.js'))return;
  const name='n5-piper-css10-1';
  const files=['css_part00.bin','css_part01.bin','phon.bin','runtime.bin'];
  async function retire(){
    try{
      const store=window.caches;
      if(!store||!await store.has(name))return;
      const cache=await store.open(name);
      await Promise.allSettled(files.map(file=>cache.delete(new URL(file,url),{ignoreVary:true})));
    }catch{} // Cache Storage may be disabled, or already cleared in another tab.
  }
  void retire();
  window.addEventListener('pageshow',e=>{if(e.persisted)void retire()});
})();
