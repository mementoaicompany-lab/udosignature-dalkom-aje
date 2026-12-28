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
