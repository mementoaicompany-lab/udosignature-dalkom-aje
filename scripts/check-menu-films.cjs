// Exercise the shared price-list control without downloading/decoding media in CI.
const {JSDOM}=require('jsdom');
const fs=require('node:fs'),assert=require('node:assert/strict');
const read=name=>fs.readFileSync(__dirname+'/../docs/'+name,'utf8');

async function test(route) {
  const w=new JSDOM(read(route+'index.html'),{runScripts:'outside-only',pretendToBeVisual:true}).window;
  const d=w.document, button=d.querySelector('.price-motion');
  const films=[...d.querySelectorAll('#menu video')];
  const reduced=new w.EventTarget(), network=new w.EventTarget();
  w.matchMedia=()=>reduced;
  w.navigator.connection=network;
  const controller=new w.AbortController();
  let dispose, observe, hidden=false, blocked=false;
  w.udoPage={signal:controller.signal,dispose:f=>{dispose=f}};
  w.IntersectionObserver=class {constructor(f){observe=f}observe(){}disconnect(){}};
  Object.defineProperty(d,'hidden',{get:()=>hidden});
  for (const film of films) {
    let paused=true;
    Object.defineProperty(film,'paused',{get:()=>paused});
    film.play=async()=>{
      if (blocked) throw new w.DOMException('User gesture needed','NotAllowedError');
      paused=false;
      film.dispatchEvent(new w.Event('playing'));
    };
    film.pause=()=>{paused=true};
    film.load=()=>{};
  }
  w.eval(read('assets/menu.js'));
  const count=n=>assert.equal(films.filter(f=>!f.paused).length,n);
  const unloaded=()=>assert(films.every(f=>!f.hasAttribute('src')));
  const visible=(isIntersecting,targets=films)=>observe(targets.map(target=>({target,isIntersecting})));
  const change=(o,k,v)=>{o[k]=v;o.dispatchEvent(new w.Event('change'))};
  unloaded();
  change(network,'saveData',true);
  visible(true);unloaded();
  change(reduced,'matches',true);
  change(network,'saveData',false);unloaded();
  visible(false);
  change(reduced,'matches',false);unloaded();
  visible(true,[films[0]]);count(1);
  assert(!films[1].hasAttribute('src')&&!films[2].hasAttribute('src'));
  visible(true);count(3);
  assert(films.every(f=>f.muted&&f.loop&&f.classList.contains('is-visible')));
  const dialog=d.body.appendChild(d.createElement('dialog'));
  dialog.open=true;await Promise.resolve();count(0);
  dialog.open=false;await Promise.resolve();count(3);
  w.dispatchEvent(new w.Event('pagehide'));count(0);
  w.dispatchEvent(new w.Event('pageshow'));count(3);
  hidden=true;d.dispatchEvent(new w.Event('visibilitychange'));count(0);
  hidden=false;d.dispatchEvent(new w.Event('visibilitychange'));count(3);
  button.click();count(0);visible(false);visible(true);count(0);
  blocked=true;button.click();await Promise.resolve();count(0);
  assert.match(button.textContent,/재생/);
  blocked=false;button.click();count(3);
  d.querySelector('.udo-motion').classList.add('udo-start');await Promise.resolve();count(0);
  d.querySelector('.udo-motion').classList.remove('udo-start');await Promise.resolve();count(3);
  Object.defineProperty(films[0],'error',{value:new Error('missing')});
  films[0].dispatchEvent(new w.Event('error'));count(2);
  assert(!films[0].classList.contains('is-visible'));
  controller.abort();dispose();unloaded();count(0);
  w.close();
}
Promise.all(['menu/','reservation/'].map(test)).then(()=>console.log('Price-list clips OK on both routes'));
