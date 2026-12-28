/* Still by default. Animate only while the banner is visible. */
(() => {
  const root = document.querySelector('.udo-family');
  if (!root || !window.matchMedia) return;
  const menu = root.querySelector('.udo-route');
  const toggle = menu.querySelector('.udo-toggle');
  const links = menu.querySelector('.udo-stops');
  const compact = matchMedia('(max-width:1030px)');
  function expand(value) {
    const open = value && compact.matches;
    toggle.hidden = !compact.matches;
    toggle.setAttribute('aria-expanded', String(open));
    links.hidden = compact.matches && !open;
    root.classList.toggle('udo-expanded', open);
  }
  const expanded = () => toggle.getAttribute('aria-expanded') === 'true';
  const closeMenu = () => expand(false);
  toggle.addEventListener('click', () => expand(!expanded()));
  links.addEventListener('click', e => { if (e.target.closest('a')) closeMenu(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && expanded()) {
      closeMenu();
      toggle.focus({preventScroll:true});
    }
  });
  for (const event of ['pointerdown','focusin']) {
    document.addEventListener(event, e => {
      if (expanded() && !menu.contains(e.target)) closeMenu();
    });
  }
  compact.addEventListener?.('change', closeMenu);
  window.addEventListener('pageshow', closeMenu);
  closeMenu();
  const control = root.querySelector('.udo-motion');
  if (!control) return;
  const guest = root.querySelector('[data-wave]');
  const still = guest.src;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let running = !reduce.matches && !navigator.connection?.saveData;
  let inView = true;
  let raf = 0;
  const settle = () => {
    raf = 0;
    if (running && inView) {
      const d = Math.min(1, Math.max(0, -root.getBoundingClientRect().top / root.offsetHeight));
      root.style.setProperty('--udo-travel', (d * 30).toFixed(2) + 'px');
    }
  };
  // The island and distant headlands have separate depths. Never chase touch scroll.
  const panorama = root.querySelector('.udo-panorama');
  const drift = value => panorama.style.setProperty('--udo-look', value.toFixed(3));
  panorama.addEventListener('pointermove', e => {
    if (running && inView && e.pointerType === 'mouse') drift(e.clientX / innerWidth - .5);
  }, {passive:true});
  panorama.addEventListener('pointerleave', () => drift(0));
  function paint() {
    const active = running && inView && !document.hidden;
    const src = active ? guest.dataset.wave : still;
    if (guest.getAttribute('src') !== src) guest.src = src;
    root.classList.toggle('udo-live', active);
    control.setAttribute('aria-label', running ? control.dataset.pause : control.dataset.play);
    control.classList.toggle('udo-start', !running);
    if (!running) { root.style.removeProperty('--udo-travel'); drift(0); }
    settle();
  }
  control.addEventListener('click', () => { running = !running; paint(); });
  reduce.addEventListener?.('change', () => { running = !reduce.matches; paint(); });
  document.addEventListener('visibilitychange', paint);
  window.addEventListener('scroll', () => {
    if (!raf && running && inView) raf = requestAnimationFrame(settle);
  }, {passive:true});
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      paint();
    }).observe(root);
  }
  control.hidden = false;
  paint();
})();

/* Local soundtrack. Header animation can leave the viewport without stopping music. */
(() => {
  const button = document.querySelector('.udo-family .udo-music');
  if (!button?.hidden || typeof Audio !== 'function') return;
  const audio = new Audio();
  if (!audio.canPlayType('audio/mpeg')) return;
  const status = document.querySelector('.udo-family .udo-music-status');
  const level = .22;
  let enabled = !navigator.connection?.saveData;
  let hidden = document.hidden, waiting = false, failed = false, retry = false;
  let frame, messageTimer, attempt = 0;
  audio.preload = 'none';
  audio.loop = true;
  audio.volume = .01;
  button.hidden = false;

  function readChoice() {
    try {
      const value = window.localStorage.getItem('udo:music:v1');
      if (value !== null) enabled = value === 'on';
    } catch {}
  }
  function restore() {
    try {
      const seconds = Number(window.sessionStorage.getItem('udo:music-position:v1'));
      if (seconds > 0 && seconds < audio.duration) audio.currentTime = seconds;
    } catch {}
  }
  function indicate(on) {
    button.setAttribute('aria-pressed', String(on));
    button.title = on ? button.dataset.mute : button.dataset.play;
  }
  // Do not compete with voiced instruction videos. Silent banner films are fine.
  function foreground() {
    return Array.from(document.querySelectorAll('audio, video')).some(media =>
      !media.paused && !media.ended && !media.muted && media.volume > 0);
  }
  function fade(to, duration, done) {
    cancelAnimationFrame(frame);
    const from = audio.volume, start = performance.now();
    function step(now) {
      const t = Math.min(1, Math.max(0, (now - start) / duration));
      audio.volume = from + (to - from) * t * (3 - 2*t);
      if (t < 1) frame = requestAnimationFrame(step);
      else done?.();
    }
    frame = requestAnimationFrame(step);
  }
  function stop(gently = false) {
    attempt++;
    waiting = false;
    cancelAnimationFrame(frame);
    if (gently && !audio.paused) fade(.01, 160, () => audio.pause());
    else { audio.pause(); audio.volume = .01; }
    indicate(enabled && !retry && !failed && !hidden);
  }
  function unavailable() {
    if (failed) return;
    failed = true;
    retry = false;
    stop();
    status.textContent = button.dataset.error;
    clearTimeout(messageTimer);
    messageTimer = setTimeout(() => { status.textContent = ''; }, 4000);
  }
  async function play() {
    if (!enabled || hidden || waiting || failed || foreground()) return;
    // A quick unmute must cancel a previous fade before play() settles.
    cancelAnimationFrame(frame);
    const current = ++attempt;
    waiting = true;
    retry = false;
    try {
      if (!audio.src || audio.error) audio.src = '/assets/island-radio.mp3';
      await audio.play();
      if (attempt !== current) return;
      waiting = false;
      indicate(true);
      fade(level, 750);
    } catch (e) {
      if (attempt !== current) return;
      waiting = false;
      if (e.name === 'NotAllowedError' || e.name === 'AbortError') {
        retry = true;
        indicate(false);
      } else unavailable();
    }
  }
  // A headset or OS media control can also pause this track. Do not fight it.
  audio.addEventListener('pause', () => {
    if (!audio.paused || !enabled || hidden || failed || waiting || foreground()) return;
    enabled = false;
    indicate(false);
  });
  audio.addEventListener('loadedmetadata', restore);
  audio.addEventListener('error', unavailable);
  button.addEventListener('click', () => {
    enabled = button.getAttribute('aria-pressed') !== 'true';
    try { window.localStorage.setItem('udo:music:v1', enabled ? 'on' : 'off'); } catch {}
    failed = retry = false;
    status.textContent = '';
    indicate(enabled);
    if (!enabled) return stop(true);
    play();
  });
  function unlock(e) {
    if (!retry || button.contains(e.target)) return;
    if (e.type === 'keydown' && (e.repeat || e.ctrlKey || e.altKey || e.metaKey ||
        ['Shift','Control','Alt','Meta','Escape'].includes(e.key))) return;
    play();
  }
  for (const event of ['click','touchend','keydown']) {
    window.addEventListener(event, unlock, {capture:true,passive:true});
  }
  function mediaChange(event) {
    if (!(event.target instanceof HTMLMediaElement)) return;
    if (foreground()) stop();
    else if (!retry && audio.paused) play();
  }
  for (const event of ['play','pause','volumechange','ended','emptied']) {
    document.addEventListener(event, mediaChange, true);
  }
  // Removing a lesson video does not always dispatch pause on the document.
  window.addEventListener('udo:mount', () => {
    if (audio.paused && !retry && !foreground()) play();
  });
  function visibility(next) {
    if (hidden === next) return;
    hidden = next;
    if (hidden) {
      if (audio.readyState) {
        try { window.sessionStorage.setItem('udo:music-position:v1', String(audio.currentTime)); } catch {}
      }
      stop();
    } else {
      restore();
      readChoice();
      play();
    }
  }
  document.addEventListener('visibilitychange', () => visibility(document.hidden));
  window.addEventListener('pagehide', () => visibility(true));
  window.addEventListener('pageshow', () => visibility(document.hidden));
  window.addEventListener('storage', event => {
    if (event.key !== 'udo:music:v1') return;
    enabled = event.newValue === 'on';
    if (enabled) play();
    else stop();
  });
  readChoice();
  indicate(false);
  play();
})();
