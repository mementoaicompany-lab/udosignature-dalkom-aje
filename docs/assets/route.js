// Category navigation for the static storefronts. The banner, its media and
// visitor counter live for the whole document. Each category owns its effects.
(() => {
  'use strict';
  if (!window.fetch || !window.AbortController || !history.pushState || window.udoPage) return;
  const routes = {
    coco: /^\/(?:(?:udo-electric-car|udo-scooter|udo-ferry|customer-guide|location|faq|refund|privacy)\/)?$/,
    cafe: /^\/(?:(?:reservation|menu|story|shop|visit|reviews|privacy)\/)?$/,
    ferry: /^\/(?:(?:en|ja|ms|zh-hk|zh-tw)\/)?(?:(?:about|fares|timetable|weather|vehicle|seongsan-port|jongdal-port)\/)?$/
  };
  const entry = document.currentScript.getAttribute('src');
  const invoke = fn => { try { fn(); } catch (error) { console.error(error); } };
  function page(initial) {
    const controller = new AbortController();
    const cleanups = [];
    let ready = initial ? null : [];
    window.udoPage = {
      signal: controller.signal,
      dispose(fn) { cleanups.push(fn); },
      ready(fn) {
        if (ready) ready.push(fn);
        else if (document.readyState === 'complete') queueMicrotask(fn);
        else window.addEventListener('load', fn, {once:true, signal:controller.signal});
      }
    };
    return {
      close() { controller.abort(); cleanups.splice(0).reverse().forEach(invoke); },
      mounted() {
        const tasks = ready;
        ready = null;
        tasks.forEach(invoke);
        window.dispatchEvent(new Event('udo:mount'));
      }
    };
  }
  let scope = page(true);
  const keep = /^\/(?:assets\/(?:route|visitor-count|island-family|account)|ferry-status)\.js(?:\?|$)/;
  // Only run local category entry points. Never evaluate text from a response.
  const allowed = /^\/(?:assets\/(?:site|island|blog|basket|rental|drive|navigation|reveal|ferry|brand|menu|shop|scoops|reel|shore|magnet-fan|visit|verify|reviews)|i18n|main|motion|journey|map\/start)\.js(?:\?v=[a-f0-9]+)?$/;
  function scripts(next) {
    const items = [];
    // Inline UI modules on the first load execute before deferred scripts.
    for (const script of [...next.querySelectorAll('script[data-ui]'),...next.querySelectorAll('script[src]')]) {
      const sources = script.dataset.sources || script.getAttribute('src') || '';
      for (const src of sources.split(' ')) {
        if (allowed.test(src)) items.push({src, island:script.dataset.island});
      }
    }
    next.body.querySelectorAll('script:not([type="application/json"]):not([type="application/ld+json"])').forEach(tag => tag.remove());
    return items;
  }
  function run({src, island}) {
    return new Promise((resolve, reject) => {
      const tag = document.createElement('script');
      tag.async = false;
      const limit = setTimeout(() => reject(Error('Category script timed out')),12000);
      tag.onload = () => { clearTimeout(limit); resolve(); };
      tag.onerror = () => { clearTimeout(limit); reject(Error('Category script unavailable')); };
      if (island) tag.dataset.island = island;
      tag.src = src;
      document.head.append(tag);
    });
  }

  function updateBanner(current, next) {
    const nodes = '.udo-route,.udo-home,.udo-home b,.udo-home span,.udo-toggle,.udo-stop,.udo-stop span,.udo-stop small,.udo-words span,.udo-title,.udo-land img,.udo-music,.udo-motion';
    const fresh = next.querySelectorAll(nodes);
    current.querySelectorAll(nodes).forEach((node, i) => {
      const item = fresh[i];
      if (!item || item.tagName !== node.tagName) return;
      for (const attr of ['aria-current','aria-label','href','alt','data-play','data-mute','data-error','data-pause']) {
        if (item.hasAttribute(attr)) node.setAttribute(attr,item.getAttribute(attr));
        else node.removeAttribute(attr);
      }
      if (node.firstChild?.nodeType === 3 && item.firstChild?.nodeType === 3)
        node.firstChild.data = item.firstChild.data;
    });
    const music = current.querySelector('.udo-music');
    music.title = music.getAttribute('aria-pressed') === 'true' ? music.dataset.mute : music.dataset.play;
    const motion = current.querySelector('.udo-motion');
    if (motion.classList.contains('udo-start')) motion.setAttribute('aria-label',motion.dataset.play);
  }

  const metadata = 'title,meta[name]:not([name="viewport"]),meta[property],link[rel="canonical"],link[rel="alternate"],script[type="application/json"],script[type="application/ld+json"]';
  function replaceHead(next, styles) {
    const head = document.head;
    head.querySelectorAll(metadata).forEach(node => node.remove());
    next.head.querySelectorAll(metadata).forEach(node => head.append(document.importNode(node,true)));
    head.querySelectorAll('script[src]').forEach(node => {
      if (!keep.test(node.getAttribute('src'))) node.remove();
    });
    // Insert only missing sheets in source order. Shared sheets stay attached.
    head.querySelectorAll('link[rel="stylesheet"]').forEach(node => {
      if (!styles.includes(node)) node.remove();
    });
    let previous = null;
    for (const node of styles) {
      if (previous) {
        if (previous.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_PRECEDING) previous.after(node);
      } else if (!node.isConnected) head.prepend(node);
      if (node.media === 'print') node.removeAttribute('media');
      previous = node;
    }
  }
  async function prepare(next, signal) {
    const current = [...document.head.querySelectorAll('link[rel="stylesheet"]')];
    const styles = [...next.head.querySelectorAll('link[rel="stylesheet"]')];
    return Promise.all(styles.map(item => {
      const old = current.find(el => el.getAttribute('href') === item.getAttribute('href'));
      if (old) return old;
      const link = document.importNode(item,true);
      // Load new sheets without restyling the page the visitor is still reading.
      link.media = 'print';
      return new Promise((resolve,reject) => {
        const cancel = () => { link.remove(); reject(signal.reason); };
        signal.addEventListener('abort',cancel,{once:true});
        link.onload = () => resolve(link);
        link.onerror = () => { link.remove(); reject(Error('Style unavailable')); };
        document.head.append(link);
      });
    }));
  }

  document.addEventListener('DOMContentLoaded', () => {
    const banner = document.querySelector('.udo-family');
    const brand = Object.keys(routes).find(key => banner?.classList.contains('udo-' + key));
    if (!brand || !routes[brand].test(location.pathname)) return;
    const visitor = document.querySelector('[data-visitor-site]');
    const path = url => url.pathname + url.search;
    let displayed = path(location), pending, mounting = false, queued;
    const positions = new Map();
    function jump(url, back) {
      let target;
      try { target = document.getElementById(decodeURIComponent(url.hash.slice(1))); } catch {}
      if (back && positions.has(url.href)) window.scrollTo({top:positions.get(url.href),behavior:'instant'});
      else if (target) target.scrollIntoView({behavior:'instant'});
      else window.scrollTo({top:0,behavior:'instant'});
      const focus = target || document.querySelector('main');
      if (focus && !focus.hasAttribute('tabindex')) focus.tabIndex = -1;
      focus?.focus({preventScroll:true});
    }
    async function visit(url, back = false) {
      if (mounting) { queued = {url,back}; return; }
      pending?.abort();
      pending = null;
      if (displayed === path(url) && displayed === path(location)) {
        if (back) return;
        const oldURL = location.href;
        if (url.href !== oldURL) {
          history.pushState(null,'',url);
          window.dispatchEvent(new HashChangeEvent('hashchange',{oldURL,newURL:url.href}));
        }
        jump(url,false);
        return;
      }
      const request = new AbortController();
      const {signal} = request;
      pending = request;
      const timeout = setTimeout(() => request.abort(),12000);
      try {
        const response = await fetch(path(url), {signal,mode:'same-origin',redirect:'error'});
        if (!response.ok || !response.headers.get('content-type')?.includes('text/html')) throw Error('Unavailable category');
        const next = new DOMParser().parseFromString(await response.text(),'text/html');
        const fresh = next.querySelector('.udo-family.udo-' + brand);
        if (!fresh || !next.querySelector('main') || ![...next.scripts].some(s => s.getAttribute('src') === entry)) throw Error('New site version');
        const js = scripts(next);
        if (signal.aborted) throw signal.reason;
        const styles = await prepare(next,signal);
        if (signal.aborted) throw signal.reason;
        clearTimeout(timeout);
        mounting = true;
        if (!back) {
          if (positions.size >= 80) positions.delete(positions.keys().next().value);
          positions.set(location.href,window.scrollY);
          history.pushState(null,'',url);
        }
        displayed = path(url);
        scope.close();
        scope = page(false);
        document.body.querySelectorAll('audio,video').forEach(el => { if (!el.paused) el.pause(); });
        replaceHead(next,styles);
        const root = document.documentElement;
        root.lang = next.documentElement.lang;
        delete root.dataset.dock;
        delete root.dataset.udoMotion;
        updateBanner(banner,fresh);
        const body = document.importNode(next.body,true);
        body.querySelector('.udo-family').replaceWith(banner);
        if (visitor) body.querySelector('[data-visitor-site]')?.replaceWith(visitor);
        document.body.replaceWith(body);
        await Promise.all(js.map(run));
        jump(url,back);
        scope.mounted();
      } catch (error) {
        if (pending !== request) return;
        if (back || location.href === url.href) location.reload();
        else location.assign(url.href);
      } finally {
        clearTimeout(timeout);
        if (pending === request) {
          pending = null;
          mounting = false;
          const last = queued;
          queued = null;
          if (last) visit(last.url,last.back);
        }
      }
    }
    window.addEventListener('click', e => {
      if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.shiftKey || e.metaKey || e.altKey) return;
      const link = e.target.closest?.('a[href]');
      if (!link || (link.target && link.target !== '_self') || link.hasAttribute('download')) return;
      if (!(link instanceof HTMLAnchorElement)) return;
      const url = new URL(link.href,location.href);
      if (url.origin !== location.origin || !routes[brand].test(url.pathname)) return;
      if (path(url) === displayed && displayed === path(location) && url.hash && !mounting) {
        pending?.abort();
        pending = null;
        return;
      }
      e.preventDefault();
      visit(url);
    });
    window.addEventListener('popstate', () => visit(new URL(location.href),true));
    window.addEventListener('pagehide', () => {
      if (!mounting) { pending?.abort(); pending = null; }
    });
  },{once:true});
})();
