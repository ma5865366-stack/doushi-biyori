// Recompute local-calendar views at the boundary, including tabs suspended by the browser.
window.BiyoriDayChange=fn=>{
 let last=new Date().toDateString(),timer;
 function check(){
  clearTimeout(timer);
  if(document.hidden)return;
  const now=new Date(),day=now.toDateString(),next=new Date(now);
  next.setHours(24,0,0,0);
  timer=setTimeout(check,Math.max(1,next-now+1));
  if(day!==last){last=day;fn()}
 }
 document.addEventListener('visibilitychange',check);
 window.addEventListener('pageshow',check);
 window.addEventListener('focus',check);
 window.addEventListener('pagehide',()=>clearTimeout(timer));
 check();
};
