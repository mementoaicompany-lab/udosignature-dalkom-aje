/* Events are local to this website. No remote click collector. The separate visitor-count.js owns brand visit totals. */
(()=>{'use strict';const site=document.body.dataset.site;document.addEventListener('click',e=>{const a=e.target.closest('a');if(!a)return;const u=new URL(a.href,location.href);const type=u.hostname==='smartstore.naver.com'?'booking_click':u.protocol==='tel:'?'call_click':u.hostname==='map.naver.com'?'map_click':u.origin!==location.origin?'brand_click':'content_click';window.dispatchEvent(new CustomEvent('udosignature:event',{detail:{site,event:type,path:location.pathname,destination:u.origin+u.pathname}}));});})();
(() => {
  const notices=[...document.querySelectorAll('[data-closed]')];
  if(!notices.length) return;
  function showClosures() {
    const kst=new Date(Date.now()+32400000).toISOString().slice(0,10);
    notices.forEach(line=>line.hidden=line.dataset.closed<kst);
  }
  showClosures();
  window.addEventListener('pageshow',showClosures);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)showClosures()});
  setInterval(()=>{if(!document.hidden)showClosures()},60000);
})();
