(() => {
  'use strict';
  const data = document.getElementById('menu-data');
  if (!data) return;
  const {store,menu,notice} = JSON.parse(data.textContent);
  const stage = document.querySelector('.sundae');
  const articles = [...document.querySelectorAll('[data-item]')];
  const menuURL = item => 'https://dalkom-aje.udosignature.com/reservation/#'+item.id;
  window.islandTool?.({
    name:'show_dalkom_menu',
    description:'Show one Dalkom Aje dessert in Udo and return its reference price, shop hours and directions. The latte is winter only. Does not place an order or check inventory.',
    inputSchema:{type:'object',properties:{item:{type:'string',enum:menu.items.map(x=>x.id)}},required:['item'],additionalProperties:false},
    async execute(args){
      if (!args || Object.keys(args).some(k=>k!=='item')) throw new Error('Unexpected fields');
      const item=menu.items.find(x=>x.id===args.item);
      if (!item) throw new Error('Choose peanut, hallabong, or latte.');
      stage?.querySelector('[data-scoop="'+item.id+'"]')?.click();
      (articles.find(a=>a.dataset.item===item.id) || stage).scrollIntoView({block:'center'});
      const {name,description,price,season,temperatures}=item;
      return {name,description,price,currency:menu.currency,season,temperatures,
        checkedAt:menu.checkedAt,source:menu.source,
        store,notice,menuUrl:menuURL(item)};
    }
  });
})();

// The existing photo stays underneath each clip, including when playback is unavailable.
(() => {
  const button = document.querySelector('.price-motion');
  const clips = [...document.querySelectorAll('#menu video[data-film]')];
  if (!button || !clips.length) return;
  const label = button.querySelector('span');
  const motion = document.querySelector('.udo-motion');
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const network = navigator.connection;
  const events = {signal:window.udoPage?.signal};
  const visible = new Set();
  let intent = 'auto', away = false;
  const automatic = () => !motion?.classList.contains('udo-start') && !reduced?.matches &&
    !network?.saveData && !/2g$/.test(network?.effectiveType);
  const enabled = () => intent === 'play' || (intent === 'auto' && automatic());

  function sync() {
    if (events.signal?.aborted) return;
    const on = enabled();
    button.hidden = clips.every(clip => clip.error);
    button.classList.toggle('running', on);
    label.textContent = on ? '영상 멈춤' : '영상 재생';
    const active = on && !away && !document.hidden && !document.querySelector('dialog[open]');
    for (const clip of clips) {
      if (!active || !visible.has(clip) || clip.error) {
        if (!clip.paused) clip.pause();
      } else if (clip.paused) {
        if (!clip.hasAttribute('src')) clip.src = clip.dataset.film;
        clip.play().catch(error => {
          if (error.name !== 'NotAllowedError' || !enabled()) return;
          intent = 'pause';
          sync();
        });
      }
    }
  }
  button.addEventListener('click', () => {
    intent = enabled() ? 'pause' : 'play';
    sync();
  }, events);
  const observer = window.IntersectionObserver && new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) visible.add(entry.target);
      else visible.delete(entry.target);
    }
    sync();
  });
  for (const clip of clips) {
    clip.muted = true;
    clip.addEventListener('playing', () => clip.classList.add('is-visible'), events);
    clip.addEventListener('error', () => {
      clip.classList.remove('is-visible');
      sync();
    }, events);
    if (observer) observer.observe(clip);
    else visible.add(clip);
  }
  const preferences = () => {
    if (intent === 'play' && !automatic()) intent = 'auto';
    sync();
  };
  const globalMotion = new MutationObserver(preferences);
  if (motion) globalMotion.observe(motion, {attributeFilter:['class']});
  reduced?.addEventListener?.('change', preferences, events);
  network?.addEventListener?.('change', preferences, events);
  const dialogs = new MutationObserver(sync);
  dialogs.observe(document.body, {subtree:true, attributeFilter:['open']});
  document.addEventListener('visibilitychange', sync, events);
  window.addEventListener('pagehide', () => { away = true; sync(); }, events);
  window.addEventListener('pageshow', () => { away = false; sync(); }, events);
  window.udoPage?.dispose(() => {
    observer?.disconnect();
    globalMotion.disconnect();
    dialogs.disconnect();
    for (const clip of clips) {
      if (!clip.hasAttribute('src')) continue;
      clip.pause();
      clip.removeAttribute('src');
      clip.load();
    }
  });
  sync();
})();
