// All nine pieces stay in one ring. Only the selected caption owns active controls.
(() => {
  'use strict';
  const root=document.querySelector('.magnet-fan');
  if (!root) return;
  const q=s=>root.querySelector(s);
  const arc=q('.fan-arc'), nav=q('.fan-nav'), cycle=q('.fan-cycle'), labels=q('.fan-labels');
  const pieces=[...root.querySelectorAll('[data-piece]')];
  const captions=pieces.map(piece=>q('[data-caption="'+piece.dataset.piece+'"]'));
  const deco=[...q('.fan-decor').children];
  const half=Math.floor(pieces.length/2);
  const events={signal:window.udoPage?.signal};
  const reduce=window.matchMedia?.('(prefers-reduced-motion:reduce)');
  const motion=document.querySelector('.udo-motion');
  let index=0, inView=!window.IntersectionObserver, intent='auto', hover=false;
  let timer, down=null, avoidClick=false, entered=false, disposed=false;
  const quiet=()=>!!(reduce?.matches || motion?.classList.contains('udo-start') || navigator.connection?.saveData);
  const auto=()=>intent==='play' || (intent==='auto' && !quiet());
  const running=()=>auto() && inView && !document.hidden && !hover &&
    !document.querySelector('dialog[open]') && !disposed;
  function schedule(){
    clearTimeout(timer);
    cycle.setAttribute('aria-pressed',String(auto()));
    cycle.setAttribute('aria-label',auto()?'마그넷 자동 넘김 멈추기':'마그넷 자동 넘김 시작');
    labels.setAttribute('aria-live',auto()?'off':'polite');
    if (running()) timer=setTimeout(()=>select(index+1,false),5200);
  }
  function stop() {
    if (intent==='pause') return;
    intent='pause';
    schedule();
  }
  // Particle paths start at the selected magnet. No first-visit overlay or loading gate.
  function animate(element,frames,duration,delay=0) {
    if (quiet() || !element.animate || !inView || document.hidden) return;
    element.getAnimations().filter(a=>a.id==='fan').forEach(a=>a.cancel());
    element.animate(frames,{id:'fan',duration,delay,easing:'cubic-bezier(.18,.74,.23,1)',fill:'backwards'});
  }
  function spread(first=false) {
    if(quiet()) return;
    deco.forEach((node,i)=>{
      const dx=(arc.clientWidth/2-node.offsetLeft-node.clientWidth/2)*.89;
      const dy=(arc.clientHeight/2-node.offsetTop-node.clientHeight/2)*.89;
      animate(node,[
        {opacity:0,translate:dx+'px '+dy+'px',scale:'.12',rotate:(i%2?-155:176)+'deg'},
        {opacity:1,scale:'1.1',offset:.72},
        {opacity:getComputedStyle(node).opacity,translate:'0px 0px',rotate:'0deg',scale:'1'}
      ],first?1000:770,42*(i%4));
    });
    if(first) pieces.forEach(node=>{
      const slot=Number(node.dataset.slot);
      if (Math.abs(slot)===half) return;
      animate(node,[
        {transform:'translate(-50%,-50%) scale(.39) rotate('+(-slot*14)+'deg)',opacity:0},
        {transform:getComputedStyle(node).transform,opacity:getComputedStyle(node).opacity}
      ],800,55*Math.abs(slot));
    });
  }
  function select(next,user=true) {
    if(user)stop();
    const n=pieces.length;
    const old=index;
    index=(next+n)%n;
    const shift=(index-old+n+half)%n-half;
    const moveFocus=pieces.includes(document.activeElement) || labels.contains(document.activeElement);
    root.dataset.current=pieces[index].dataset.piece;
    pieces.forEach((piece,i)=>{
      const selected=i===index;
      piece.dataset.slot=(i-index+n+half)%n-half;
      piece.setAttribute('aria-pressed',String(selected));
      piece.tabIndex=selected?0:-1;
      captions[i].hidden=!selected;
    });
    q('.fan-nav b').textContent=String(index+1).padStart(2,'0');
    if (moveFocus) pieces[index].focus({preventScroll:true});
    if (shift) {
      spread();
      animate(captions[index].querySelector('.fan-title'),[
        {opacity:0,transform:'translateY(42%) rotate('+Math.sign(shift)*4+'deg)',clipPath:'inset(0 0 85% 0)'},
        {opacity:1,transform:'translateY(0) rotate(0deg)',clipPath:'inset(0)'}
      ],480);
      animate(captions[index].querySelector('p'),[{opacity:.25,transform:'translateY(5px)'},{opacity:1,transform:'none'}],340);
    }
    schedule();
  }
  cycle.addEventListener('click',()=>{
    intent=auto()?'pause':'play';
    if(intent==='play')hover=false;
    schedule();
  });
  nav.hidden=false;
  q('.fan-back').onclick=()=>select(index-1);
  q('.fan-next').onclick=()=>select(index+1);
  pieces.forEach((piece,i)=>{
    piece.disabled=false;
    piece.addEventListener('click',event=>{
      if(avoidClick && event.detail) return;
      select(i);
    });
  });
  root.addEventListener('keydown',event=>{
    if (event.altKey || event.ctrlKey || event.metaKey || !event.target.closest('.fan-pieces,.fan-nav')) return;
    const next={ArrowLeft:index-1,ArrowRight:index+1,Home:0,End:pieces.length-1}[event.key];
    if (typeof next==='number') {event.preventDefault();select(next);}
  });
  root.addEventListener('focusin',event=>{if (!cycle.contains(event.target))stop();});
  root.addEventListener('pointerdown',event=>{
    if(!cycle.contains(event.target))stop();
  });
  root.addEventListener('click',event=>{
    if (event.target.closest('.fan-buy'))stop();
  });
  // Don't let a simultaneous cart change pick a different design under the pointer.
  root.addEventListener('pointerover',event=>{
    if(event.pointerType==='mouse' && event.target.closest('.fan-buy,.fan-title,.fan-piece')) {
      hover=true;schedule();
    }
  });
  root.addEventListener('pointerout',event=>{
    if(hover && !event.relatedTarget?.closest?.('.fan-buy,.fan-title,.fan-piece')){
      hover=false;schedule();
    }
  });
  arc.addEventListener('pointerdown',event=>{
    if(!event.isPrimary || event.button!==0)return;
    avoidClick=false;
    down={x:event.clientX,y:event.clientY,id:event.pointerId};
  });
  arc.addEventListener('pointermove',event=>{
    if(down && down.id===event.pointerId && Math.abs(event.clientX-down.x)>12)
      arc.setPointerCapture?.(event.pointerId);
  });
  arc.addEventListener('pointerup',event=>{
    if(!down || event.pointerId!==down.id)return;
    const dx=event.clientX-down.x, dy=event.clientY-down.y;
    down=null;
    if(Math.abs(dx)>Math.max(28,Math.abs(dy)*1.25)){
      avoidClick=true;select(index+(dx>0?-1:1));
    }
  });
  arc.addEventListener('pointercancel',()=>{down=null;});
  arc.addEventListener('pointerleave',e=>{if(!arc.hasPointerCapture?.(e.pointerId))down=null;});
  function preference(){
    root.classList.toggle('fan-still',quiet());
    if (quiet()) {
      if(intent==='play')intent='pause';
      root.getAnimations?.({subtree:true}).filter(a=>a.id==='fan').forEach(a=>a.cancel());
    }
    schedule();
  }
  const settings=new MutationObserver(changes=>{
    if(changes.some(c=>c.target===motion)) preference();
    else schedule();
  });
  if (motion) settings.observe(motion,{attributeFilter:['class']});
  document.querySelectorAll('dialog').forEach(d=>settings.observe(d,{attributeFilter:['open']}));
  document.addEventListener('visibilitychange',schedule,events);
  reduce?.addEventListener?.('change',preference,events);
  function visible(yes){
    inView=yes;
    if(inView && !entered){entered=true;spread(true);}
    schedule();
  }
  preference();
  const observer=window.IntersectionObserver?new IntersectionObserver(([e])=>visible(e.isIntersecting && e.intersectionRatio>=.18),{threshold:[0,.18]}):null;
  if(observer)observer.observe(root);else visible(true);
  window.udoPage?.dispose(()=>{
    disposed=true;clearTimeout(timer);
    observer?.disconnect();
    settings.disconnect();
    root.getAnimations?.({subtree:true}).filter(a=>a.id==='fan').forEach(a=>a.cancel());
  });
})();
