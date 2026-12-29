// All checks use local HTML, a controlled clock and local cart state.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {JSDOM}=require('jsdom');
const read=name=>fs.readFileSync(__dirname+'/../docs/'+name,'utf8');
const items=JSON.parse(read('guide.json')).menu.souvenirs;
const money=n=>n.toLocaleString('ko-KR')+'원';
for(const page of ['shop/','menu/','']){
  const w=new JSDOM(read(page+'index.html'),{url:'https://dalkom-aje.udosignature.com/'+page,runScripts:'outside-only',pretendToBeVisual:true}).window;
  const doc=w.document, q=s=>doc.querySelector(s);
  let clock=0, frame, dispose=[];
  const timers=new Map();
  w.setTimeout=(fn,ms)=>{timers.set(++clock,{fn,ms});return clock;};
  w.clearTimeout=k=>timers.delete(k);
  const timer=()=>[...timers.values()].find(t=>t.ms===5200);
  const signals=new w.AbortController();
  w.udoPage={dispose:f=>dispose.push(f),signal:signals.signal};
  w.matchMedia=()=>({matches:false});
  w.IntersectionObserver=class{
    constructor(cb){this.cb=cb;}
    observe(el){if(el.matches('.magnet-fan'))frame=vis=>this.cb([{isIntersecting:vis,intersectionRatio:Number(vis)}]);}
    disconnect(){}
  };
  w.eval(read('assets/shop.js'));
  w.eval(read('assets/magnet-fan.js'));
  const fan=q('.magnet-fan'), current=()=>fan.dataset.current;
  const tap=sel=>{const el=q(sel);assert(el && !el.disabled && !el.closest('[hidden]'),sel);el.click();};
  assert.equal(current(),items[0].id);
  assert.equal(timer(),undefined);
  frame(true);
  assert(timer());timer().fn();
  assert.equal(current(),items[1].id);
  frame(false);assert.equal(timer(),undefined);
  frame(true);assert(timer());
  tap('.fan-back');assert.equal(current(),items[0].id);
  assert.equal(timer(),undefined);
  tap('.fan-back');assert.equal(current(),items.at(-1).id);
  tap('.fan-next');
  let total=0;
  for (const [idx,item] of items.entries()){
    assert.equal(current(),item.id);
    const sel='[data-caption="'+item.id+'"] ';
    assert.equal(q(sel+'.fan-title').textContent,item.name);
    assert.equal(q(sel+'strong').textContent,money(item.price));
    assert.equal(q('.fan-piece[aria-pressed=true]').dataset.piece,item.id);
    assert.equal(fan.querySelectorAll('[data-caption]:not([hidden])').length,1);
    assert.equal(fan.querySelectorAll('[data-slot="0"]').length,1);
    tap(sel+'.gift-add');total+=item.price;
    assert.equal(q('#bag-price').textContent,money(total));
    assert.equal(q('#cart-count').textContent,String(idx+1));
    if(page==='shop/'){
      const grid='#magnet-'+item.id+' ';
      assert.equal(q(grid+'[data-count]').textContent,'1');
      tap(grid+'[data-plus]');assert.equal(q(sel+'[data-count]').textContent,'2');
      tap(sel+'[data-minus]');assert.equal(q(grid+'[data-count]').textContent,'1');
      assert.equal(q('#bag-price').textContent,money(total));
    }
    assert(q('#shop-order').disabled);
    assert.equal(timer(),undefined);
    tap('.fan-next');
  }
  assert.equal(current(),'cookie');
  const send=(type,x,y)=>{
    const evt=new w.MouseEvent(type,{clientX:x,clientY:y,bubbles:true});
    Object.defineProperty(evt,'isPrimary',{value:true});q('.fan-arc').dispatchEvent(evt);
  };
  send('pointerdown',100,0);send('pointerup',73,125);assert.equal(current(),'cookie');
  send('pointerdown',100,0);send('pointerup',4,5);assert.equal(current(),'ice');
  const key=key=>q('[data-slot="0"]').dispatchEvent(new w.KeyboardEvent('keydown',{key,bubbles:true}));
  key('End');assert.equal(current(),'set');
  key('ArrowRight');assert.equal(current(),'cookie');
  key('ArrowLeft');assert.equal(current(),'set');
  key('Home');assert.equal(current(),'cookie');
  tap('.fan-cycle');assert(timer());
  signals.abort();dispose.forEach(fn=>fn());assert.equal(timers.size,0);
  w.close();
}
console.log('Magnet fan OK · 3 routes, 9 products, price + cart sync, order lock, swipe, keys, autoplay + route cleanup');
