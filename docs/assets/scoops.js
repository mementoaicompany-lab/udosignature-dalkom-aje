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
