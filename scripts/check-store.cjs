// Published routes and film behaviour. Keep these checks independent of the user's network.
const {JSDOM}=require('jsdom');
const fs=require('node:fs'),assert=require('node:assert/strict');
const read=name=>fs.readFileSync(__dirname+'/../docs/'+name,'utf8');
for (const route of ['','menu/','story/','shop/','reservation/','visit/']) {
  const w=new JSDOM(read(route+'index.html'),{runScripts:'outside-only'}).window;
  const d=w.document, q=s=>d.querySelector(s);
  assert.deepEqual([...d.querySelectorAll('#site-nav a')].map(n=>n.getAttribute('href')),['/','/reservation/#visit-pass','/shop/','/visit/']);
  assert.equal(d.querySelectorAll('#site-nav [aria-current]').length,1);
  assert(q('.pass-spark').textContent.includes('20%'));
  if (route==='reservation/') {
    assert(q('#visit-pass').compareDocumentPosition(q('#prices'))&4);
    assert(q('.vp-disabled').disabled);
    assert(!d.body.textContent.includes('매장에서 얼마나 낼까요'));
    assert(!d.body.textContent.includes('이미 낸 예약금'));
  } else {
    assert.match(q('.pass-strip').textContent,/1,000원 전액 환불/);
    assert.match(q('.pass-strip').textContent,/아이스크림·음료 한정/);
  }
  if(route==='shop/')assert(!q('.shop-note,#questions,.shop-info p'));
  if(!route){
    const v=q('#film video');
    assert(v.compareDocumentPosition(q('.sundae'))&4);
    assert(q('.sundae').compareDocumentPosition(q('#brand-story'))&4);
    let cb,dispose;
    w.matchMedia=()=>({matches:false});
    w.IntersectionObserver=class {constructor(f){cb=f}observe(){}disconnect(){}};
    w.udoPage={dispose:f=>{dispose=f}};
    let paused=true;
    Object.defineProperty(d,'hidden',{value:false});
    Object.defineProperty(v,'paused',{get:()=>paused});
    v.play=async()=>{paused=false};v.pause=()=>{paused=true};v.load=()=>{};
    w.eval(read('assets/reel.js'));
    const visible=isIntersecting=>cb([{isIntersecting}]);
    visible(true);assert(!v.paused&&v.muted&&v.loop);
    visible(false);assert(v.paused);visible(true);assert(!v.paused);
    q('.reel-toggle').click();visible(false);visible(true);assert(v.paused);
    dispose();assert(!v.hasAttribute('src'));
  }
  w.close();
}
console.log('Storefront · 6 routes, offer, menu links, checkout lock, autoplay and pause OK');
