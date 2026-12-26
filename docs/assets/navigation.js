/* One navigation for all widths. Plain links are available without JS. */
(() => {
  'use strict';
  const opener = document.querySelector('.menu-toggle');
  if (!opener || !window.matchMedia) return;
  const nav = document.getElementById(opener.getAttribute('aria-controls'));
  const bar = opener.closest('.mast-bar');
  const header = bar.closest('.mast');
  const small = matchMedia('(max-width: '+(opener.dataset.breakpoint||'940')+'px)');
  function setOpen(open) {
    if (!small.matches) open = false;
    opener.setAttribute('aria-expanded', String(open));
    opener.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    nav.hidden = small.matches && !open;
    header.classList.toggle('is-open',open);
  }
  const resize = () => {opener.hidden = !small.matches; setOpen(false);};
  resize();
  if (small.addEventListener) small.addEventListener('change', resize);
  else small.addListener?.(resize);
  opener.addEventListener('click', () => setOpen(opener.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('click', event => {
    if (!small.matches || !event.target.closest('a')) return;
    setOpen(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && small.matches && !nav.hidden) {
      setOpen(false);
      opener.focus();
    }
  });
  for (const type of ['pointerdown','focusin']) {
    document.addEventListener(type,event => {
      if (small.matches && !nav.hidden && !bar.contains(event.target)) setOpen(false);
    });
  }
  window.addEventListener('pageshow', resize);
})();
