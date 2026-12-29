// Keep the address stationary while the visitor looks around the shop.
(() => {
  const root = document.querySelector('.shore');
  if (!root) return;
  const view = root.querySelector('.shore-view');
  const scenes = [...view.querySelectorAll('figure')];
  const tabs = [...root.querySelectorAll('.shore-index button')];
  const control = root.querySelector('.shore-play');
  const globalMotion = document.querySelector('.udo-motion');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const network = navigator.connection;
  const automatic = () => !reduced.matches && !network?.saveData && !/2g$/.test(network?.effectiveType) && !globalMotion?.classList.contains('udo-start');
  const events = {signal:window.udoPage?.signal};
  const videos = [...view.querySelectorAll('video')];
  let active = 0, timer, start, userChoice = null;
  let inView = !window.IntersectionObserver, away = false;
  const running = () => userChoice ?? automatic();

  function sync() {
    clearTimeout(timer);
    if (events.signal?.aborted) return;
    const enabled = running();
    const visible = inView && !away && !document.hidden && !document.querySelector('dialog[open]');
    const film = scenes[active].querySelector('video');
    root.classList.toggle('still', !enabled);
    root.classList.toggle('asleep', !visible);
    control.classList.toggle('on',enabled);
    control.setAttribute('aria-label', enabled ? '매장 둘러보기 일시정지' : '매장 둘러보기 재생');
    for (const v of videos) {
      if (visible && enabled && v === film && !v.error) {
        if (!v.hasAttribute('src')) v.src = v.dataset.film;
        if (v.paused && !v.ended) v.play().catch(()=>{ /* the matching photo remains visible */ });
      } else if (!v.paused) v.pause();
    }
    if (enabled && visible) timer = setTimeout(() => select(active+1), [6700,4700,5400,4600][active]);
  }

  function select(index, manual = false) {
    active = (index+scenes.length)%scenes.length;
    // Selecting a landmark holds it until the visitor resumes the tour.
    if (manual) userChoice = false;
    scenes.forEach((scene,i) => {
      const selected = i === active;
      scene.classList.toggle('here',selected);
      scene.setAttribute('aria-hidden',String(!selected));
      tabs[i].setAttribute('aria-pressed',String(selected));
      const v = scene.querySelector('video');
      if (v && !selected && v.hasAttribute('src')) {
        v.pause();
        if (v.readyState) v.currentTime = 0;
      }
    });
    sync();
  }
  for (const v of videos) {
    v.muted = true;
    v.addEventListener('playing', () => v.classList.add('playing'), events);
    v.addEventListener('error', () => v.classList.remove('playing'), events);
  }
  control.hidden = root.querySelector('.shore-index').hidden = false;
  control.addEventListener('click', () => { userChoice = !running(); sync(); }, events);
  tabs.forEach((tab,i) => {
    tab.addEventListener('click', () => select(i,true), events);
    tab.addEventListener('keydown', e => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      select(i+(e.key==='ArrowRight'?1:-1),true);
      tabs[active].focus();
    }, events);
  });
  view.addEventListener('pointerdown',e=>{if(e.isPrimary) start=[e.clientX,e.clientY];},events);
  view.addEventListener('pointercancel',()=>{start=null;},events);
  view.addEventListener('pointerup',e=>{
    if (!e.isPrimary || !start) return;
    const dx=e.clientX-start[0],dy=e.clientY-start[1];
    start=null;
    if (Math.abs(dx)>Math.max(45,Math.abs(dy)*1.5)) select(active+(dx<0?1:-1),true);
  },events);
  const observer = window.IntersectionObserver && new IntersectionObserver(([entry])=>{
    inView = entry.isIntersecting;
    sync();
  });
  observer?.observe(view);
  const preference = () => { userChoice = null; sync(); };
  const motionChange = new MutationObserver(preference);
  if (globalMotion) motionChange.observe(globalMotion,{attributeFilter:['class']});
  const modal = new MutationObserver(sync);
  modal.observe(document.body,{subtree:true,attributeFilter:['open']});
  reduced.addEventListener?.('change',preference,events);
  network?.addEventListener?.('change',preference,events);
  document.addEventListener('visibilitychange',sync,events);
  window.addEventListener('pagehide',()=>{away=true;sync();},events);
  window.addEventListener('pageshow',()=>{away=false;sync();},events);
  window.udoPage?.dispose(()=>{
    clearTimeout(timer);
    observer?.disconnect();
    modal.disconnect();
    motionChange.disconnect();
    for(const v of videos) if(v.hasAttribute('src')) {
      v.pause();
      v.removeAttribute('src');
      v.load();
    }
  });
  sync();
})();

// Native disclosure keeps keyboard and no-script access to the same answers.
(() => {
  const panel = document.querySelector('.shore-faq');
  if (!panel) return;
  const scene = panel.querySelector('.shore-window');
  const questions = panel.querySelectorAll('details');
  const events = {signal: window.udoPage?.signal};
  for (const question of questions) {
    question.addEventListener('toggle', () => {
      if (!question.open) return;
      // Older browsers do not group disclosures with the name attribute.
      for (const item of questions) if (item !== question && item.open) item.open = false;
      // Closing an answer above this one can put it under the sticky mast.
      const top = document.querySelector('.mast').getBoundingClientRect().bottom;
      if (question.getBoundingClientRect().top < top) question.scrollIntoView({block:'start'});
      // Recompute the resting scene before starting the next short breeze.
      scene.classList.remove('breeze');
      if (scene.getBoundingClientRect().bottom <= top) return;
      scene.classList.add('breeze');
    }, events);
  }
})();
