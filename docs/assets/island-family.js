/* Still by default. Animate only while the banner is visible. */
(() => {
  const root = document.querySelector('.udo-family');
  if (!root || !window.matchMedia) return;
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
  function paint() {
    const active = running && inView && !document.hidden;
    const src = active ? guest.dataset.wave : still;
    if (guest.getAttribute('src') !== src) guest.src = src;
    root.classList.toggle('udo-live', active);
    control.setAttribute('aria-label', running ? control.dataset.pause : control.dataset.play);
    control.classList.toggle('udo-start', !running);
    if (!running) root.style.removeProperty('--udo-travel');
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
