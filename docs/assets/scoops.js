/* A short, silent ingredient shot per flavour. Keep the stills useful offline,
   without JavaScript, on constrained connections and under reduced motion. */
(() => {
  const board = document.querySelector('[data-counter], .roast-film');
  const button = board?.querySelector('.flavor-film');
  const pair = document.querySelector('.keepsake-pair');
  if (pair) {
    const toggle = pair.querySelector('button');
    toggle.hidden = false;
    toggle.addEventListener('click', () => {
      pair.classList.add('flipped');
      const magnet = pair.classList.toggle('show-magnet');
      const next = magnet ? '쿠키' : '마그넷';
      toggle.querySelector('span').textContent = next + ' 보기';
      toggle.setAttribute('aria-label', next + ' 보기');
    });
  }
  if (!button || !window.matchMedia) return;
  const events = {signal: window.udoPage?.signal};
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const clips = [...board.querySelectorAll('video[data-film]')];
  const visited = new WeakSet();
  let current, onscreen = false, resume = false, stopped = false;
  const label = button.querySelector('span');
  const lowData = () => navigator.connection?.saveData || /^(2g|slow-2g)$/.test(navigator.connection?.effectiveType);
  function refresh() {
    if (!current) return;
    const busy = !current.paused && !current.ended;
    label.textContent = busy ? '일시정지' : current.ended ? '다시 보기' : resume && current.currentTime ? '이어 보기' : '영상 보기';
    button.classList.toggle('is-playing', busy);
    button.hidden = !!current.error;
  }
  function start() {
    const clip = current;
    if (!clip || clip.error || document.hidden) return;
    visited.add(clip);
    if (!clip.hasAttribute('src')) clip.src = clip.dataset.film;
    clip.muted = true;
    const promise = clip.play();
    promise?.catch(() => {
      if (clip === current && clip.paused) {
        resume = false;
        refresh();
      }
    });
    refresh();
  }
  function settle() {
    if (!current) return;
    if (document.hidden || !onscreen) {
      if (!current.paused) {
        resume = true;
        current.pause();
      }
    } else if (!stopped && !motion.matches && !lowData() && (resume || !visited.has(current))) {
      resume = false;
      start();
    }
    refresh();
  }
  const observer = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.target !== current) continue;
      onscreen = entry.isIntersecting && entry.intersectionRatio >= 0.25;
    }
    settle();
  }, {threshold: [0, 0.25]}) : null;
  function activate() {
    const next = board.matches('.roast-film') ? clips[0] : clips.find(clip => clip.closest('[data-item]').dataset.item === board.dataset.choice);
    if (!next || next === current) return;
    observer?.disconnect();
    if (current) {
      current.pause();
      current.classList.remove('is-visible');
    }
    current = next;
    resume = onscreen = false;
    observer?.observe(current);
    refresh();
  }
  for (const clip of clips) {
    clip.addEventListener('playing', () => {
      if (clip !== current || document.hidden) { clip.pause(); return; }
      clip.classList.add('is-visible');
      refresh();
    });
    clip.addEventListener('pause', refresh);
    for (const event of ['error', 'ended']) {
      clip.addEventListener(event, () => {
        clip.classList.remove('is-visible');
        if (clip === current) { resume = false; refresh(); }
      });
    }
  }
  function stop() {
    stopped = true;
    resume = false;
    current?.pause();
    refresh();
  }
  button.addEventListener('click', () => {
    if (!current || !current.paused) return stop();
    if (current.readyState > 0 && !current.classList.contains('is-visible')) current.currentTime = 0;
    stopped = false;
    start();
  });
  board.addEventListener('flavorchange', activate);
  motion.addEventListener?.('change', () => motion.matches ? stop() : settle(), events);
  document.addEventListener('visibilitychange', settle, events);
  window.addEventListener('pagehide', () => { onscreen = false; settle(); }, events);
  window.addEventListener('pageshow', event => {
    if (event.persisted && current) {
      observer?.disconnect();
      observer?.observe(current);
    }
  }, events);
  document.querySelector('.udo-motion')?.addEventListener('click', event => {
    if (event.currentTarget.classList.contains('udo-start')) stop();
  }, events);
  window.udoPage?.dispose(() => {
    observer?.disconnect();
    current = null;
    for (const clip of clips) {
      if (!clip.hasAttribute('src')) continue;
      clip.pause();
      clip.removeAttribute('src');
      clip.load();
    }
  });
  activate();
})();

// A ledge that can be leafed through, swiped or tabbed through without duplicating its links.
(() => {
  const row = document.getElementById('souvenir-row');
  if (!row) return;
  const flip = document.querySelector('.shelf-flip');
  const [prev,next] = flip.querySelectorAll('button');
  function align() {
    const room = row.scrollWidth - row.clientWidth;
    prev.disabled = row.scrollLeft < 1;
    next.disabled = row.scrollLeft >= room - 1;
    flip.hidden = room <= 1;
  }
  function turn(direction) {
    const width = row.children[1].offsetLeft - row.children[0].offsetLeft;
    const count = Math.max(1, Math.floor((row.clientWidth - 2 * parseFloat(getComputedStyle(row).paddingLeft)) / width));
    row.scrollBy({
      left:direction * width * count,
      behavior:window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'
    });
  }
  prev.addEventListener('click',()=>turn(-1));
  next.addEventListener('click',()=>turn(1));
  row.addEventListener('scroll',align,{passive:true});
  window.addEventListener('resize',align,{signal:window.udoPage?.signal});
  align();
})();

// The full menu stays readable and linkable independently of the animated display.
(() => {
  const stage = document.querySelector('.sundae');
  if (!stage) return;
  const scene = stage.querySelector('.sundae-scene');
  const keys = stage.querySelector('.sundae-switch');
  const choices = [...keys.querySelectorAll('button')];
  const arrows = stage.querySelector('.sundae-arrows');
  const play = stage.querySelector('.sundae-play');
  const reel = stage.querySelector('dialog');
  const film = reel.querySelector('.sundae-film');
  const reduce = window.matchMedia?.('(prefers-reduced-motion:reduce)');
  const animate = () => !reduce?.matches && !document.querySelector('.udo-motion.udo-start');
  const events = {signal:window.udoPage?.signal};
  let current = -1, down;
  const pick = (idx, dir) => {
    const i = (idx + choices.length) % choices.length;
    if (i === current) return;
    const {scoop,label,price} = choices[i].dataset;
    const shot = scene.querySelector('[data-shot="'+scoop+'"]');
    choices.forEach((b,k)=>b.setAttribute('aria-pressed',String(i===k)));
    scene.querySelector('.is-current')?.classList.remove('is-current');
    shot.classList.add('is-current');
    stage.dataset.taste = scoop;
    stage.querySelector('.sundae-selected strong').textContent = label;
    stage.querySelector('.sundae-selected b').textContent = price;
    play.setAttribute('aria-label',label+' 영상 보기');
    if (current!==-1 && animate() && shot.animate) {
      const sign = dir || Math.sign(i-current);
      const fly = (el,x,y,r,t) => {
        el.getAnimations().filter(a=>!a.animationName).forEach(a=>a.cancel());
        el.animate([{opacity:0,translate:x*sign+'px '+y+'px',rotate:r*sign+'deg'},
                    {opacity:1,translate:'0 0',rotate:'0deg'}],
          {duration:t,easing:'cubic-bezier(.18,.77,.15,1)'});
      };
      fly(shot.querySelector('.sundae-cup'),140,40,26,610);
      fly(shot.querySelector('.sundae-type'),-84,-8,3,550);
      shot.querySelectorAll('.drift').forEach((el,k)=>fly(el,(k>1?-1:1)*135,(k%2?-1:1)*95,110,660+80*k));
    }
    current = i;
  };
  const sync = () => {
    const idx = choices.findIndex(b=>'#'+b.dataset.scoop===location.hash);
    if (idx>=0 || current<0) pick(Math.max(0,idx));
  };
  sync();
  stage.classList.add('enhanced');
  if (window.IntersectionObserver) {
    const idle = new IntersectionObserver(([entry])=>stage.classList.toggle('idle',!entry.isIntersecting));
    idle.observe(stage);
    window.udoPage?.dispose(()=>idle.disconnect());
  }
  keys.hidden=arrows.hidden=false;
  window.addEventListener('hashchange',sync,events);
  choices.forEach((b,i)=>b.addEventListener('click',()=>pick(i)));
  arrows.querySelectorAll('button').forEach((b,i)=>b.addEventListener('click',()=>pick(current+(i?1:-1),i?1:-1)));
  stage.addEventListener('keydown',e=>{
    if (reel.open || !['ArrowLeft','ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    const direction = e.key==='ArrowLeft'?-1:1;
    pick(current+direction,direction);
    if (keys.contains(e.target)) choices[current].focus({preventScroll:true});
  });
  scene.addEventListener('pointerdown',e=>{
    if (!e.isPrimary || e.target.closest('button')) return;
    down = {x:e.clientX,y:e.clientY};
    scene.setPointerCapture?.(e.pointerId);
  });
  scene.addEventListener('pointerup',e=>{
    if (!down) return;
    const dx=e.clientX-down.x,dy=e.clientY-down.y;
    down=null;
    if (Math.abs(dx)>40 && Math.abs(dx)>Math.abs(dy)*1.4) pick(current-Math.sign(dx),-Math.sign(dx));
  });
  scene.addEventListener('pointercancel',()=>{down=null;});
  const offset=(x,y)=>{
    stage.style.setProperty('--slide',x+'px');
    stage.style.setProperty('--lift',y+'px');
  };
  scene.addEventListener('pointermove',e=>{
    if (e.pointerType!=='mouse' || !animate()) return;
    const box=scene.getBoundingClientRect();
    offset(((e.clientX-box.left)/box.width-.5)*20,((e.clientY-box.top)/box.height-.5)*13);
  });
  scene.addEventListener('pointerleave',()=>offset(0,0));
  if (!reel.showModal) return;
  play.hidden=false;
  play.addEventListener('click',()=>{
    const video=document.createElement('video');
    const key=stage.dataset.taste;
    video.controls=video.muted=video.playsInline=true;
    video.poster='/assets/scoop-'+key+'.webp';
    video.src='/assets/scoop-'+key+'.mp4';
    film.replaceChildren(video);
    reel.querySelector('h2').textContent=choices[current].dataset.label;
    reel.showModal();
    video.play().catch(()=>{});
  });
  const clear=()=>{
    film.querySelector('video')?.pause();
    film.replaceChildren();
  };
  reel.addEventListener('close',clear);
  reel.addEventListener('click',e=>{if(e.target===reel || e.target.closest('button')) reel.close();});
  window.udoPage?.dispose(clear);
})();
