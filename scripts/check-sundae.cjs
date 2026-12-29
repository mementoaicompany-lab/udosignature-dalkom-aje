const {JSDOM} = require('jsdom');
const fs=require('node:fs'),assert=require('node:assert/strict');
const read=name=>fs.readFileSync(__dirname+'/../docs/'+name,'utf8');
for (const item of JSON.parse(read('guide.json')).menu.items) {
  const w=new JSDOM(read('menu/index.html'),{runScripts:'outside-only',url:'https://dalkom-aje.udosignature.com/menu/#'+item.id}).window;
  const d=w.document,q=s=>d.querySelector(s);
  let played=false;
  w.matchMedia=()=>({matches:true});
  w.HTMLMediaElement.prototype.pause=()=>{};
  w.HTMLMediaElement.prototype.play=async()=>{played=true};
  w.HTMLDialogElement.prototype.showModal=function(){this.open=true};
  w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'))};
  w.eval(read('assets/scoops.js'));
  const selected=()=>q('.sundae-shot.is-current').dataset.shot;
  assert.equal(selected(),item.id);
  assert.equal(q('.sundae-selected strong').textContent,item.name);
  assert.equal(q('.sundae-selected b').textContent,item.price.toLocaleString('ko-KR')+'원');
  assert.equal(q('.sundae-switch [aria-pressed=true]').dataset.scoop,item.id);
  assert.equal(q('.sundae-reel video'),null);
  q('.sundae-play').click();
  const film=q('.sundae-reel video');
  assert(played && film.muted && film.src.endsWith('/assets/scoop-'+item.id+'.mp4'));
  assert(fs.existsSync(__dirname+'/../docs/assets/scoop-'+item.id+'.mp4'));
  q('.sundae-reel button').click();
  assert.equal(q('.sundae-reel video'),null);
  q('.sundae-arrows button:last-child').click();
  assert.notEqual(selected(),item.id);
  q('.sundae').dispatchEvent(new w.KeyboardEvent('keydown',{key:'ArrowLeft'}));
  assert.equal(selected(),item.id);
  const scene=q('.sundae-scene');
  scene.setPointerCapture=()=>{}; // jsdom does not own a hardware pointer.
  const send=(type,x,y)=>{const e=new w.MouseEvent(type,{clientX:x,clientY:y}); Object.defineProperty(e,'isPrimary',{value:true});scene.dispatchEvent(e)};
  send('pointerdown',100,100); send('pointerup',95,182);
  assert.equal(selected(),item.id);
  send('pointerdown',100,100); send('pointerup',20,101);
  assert.notEqual(selected(),item.id);
  w.close();
}
console.log('Menu stage OK: 3 direct links, prices, muted video lifecycle, arrows, keyboard and swipe.');
