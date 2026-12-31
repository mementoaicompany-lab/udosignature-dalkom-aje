// Only use the signed-in flag. Cart data and the current URL stay on the store.
(() => {
  'use strict';
  const first = document.querySelector('a.account-link');
  if (!first) return;
  const back = new URL(first.href).searchParams.get('returnTo');
  if (!back || new URL(back).origin !== location.origin) return;

  // Guest preference lasts only for this visit.
  const guest = new URLSearchParams(location.search).get('guest') === '1';
  let signedIn = false;
  let pending;
  function render() {
    for (const note of document.querySelectorAll('[data-guest-note]')) note.hidden = !guest;
    document.documentElement.toggleAttribute('data-member', signedIn);
    document.documentElement.toggleAttribute('data-guest', guest);
    window.dispatchEvent(new Event('udo:account'));
    for (const label of document.querySelectorAll('a.account-link > span')) {
      label.textContent = signedIn ? '내 계정' : label.closest('.header-links, .stop-nav') ? '로그인' : '로그인 · 회원가입';
    }
  }
  async function refresh() {
    pending?.abort();
    const request = pending = new AbortController();
    try {
      const response = await fetch('https://account.udosignature.com/api/session', {
        credentials: 'include', cache: 'no-store', referrerPolicy: 'no-referrer',
        redirect: 'error', signal: request.signal
      });
      const active = response.ok && (await response.json()).authenticated === true;
      if (request.signal.aborted) return;
      signedIn = active;
    } catch {
      if (request.signal.aborted) return;
      signedIn = false; // The account link still works if the status check fails.
    }
    render();
  }
  window.addEventListener('udo:mount', render);
  window.addEventListener('pageshow', event => { if (event.persisted) refresh(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  render();
  refresh();

  // Reopen the existing dialog. The inline shop basket uses its native anchor.
  if (location.hash === '#basket') {
    const open = document.querySelector('[data-account-cart][aria-haspopup="dialog"]:not([hidden])');
    if (open) {
      history.replaceState(history.state, '', location.pathname + location.search);
      open.click();
    }
  }
})();
