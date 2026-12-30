// Play the full owner-hosted film in place. Offscreen pauses and browser
// restrictions must never override a visitor's explicit pause or sound choice.
(() => {
  const root = document.querySelector('.aje-reel');
  if (!root) return;
  const el = name => root.querySelector('.reel-' + name);
  const video = root.querySelector('video');
  const fallback = el('fallback');
  const controls = el('controls');
  const toggle = el('toggle'), sound = el('sound'), full = el('full');
  const seek = el('seek'), time = el('time');
  const events = {signal:window.udoPage?.signal};
  const motion = document.querySelector('.udo-motion');
  const reduced = window.matchMedia?.('(prefers-reduced-motion:reduce)');
  const phone = matchMedia('(max-width:620px) and (orientation:portrait)').matches;
  const widePoster = video.poster;
  if (phone) {
    root.classList.add('portrait');
    video.poster = video.dataset.portraitPoster;
  }
  let mobileSource=phone;
  const automatic = () => !navigator.connection?.saveData && !/2g$/.test(navigator.connection?.effectiveType) &&
    !reduced?.matches &&
    !motion?.classList.contains('udo-start');
  let disposed = false, blocked = false, visible = false, intent = 'auto', hoverTimer;
  const active = () => !disposed && !document.hidden && visible && !document.querySelector('dialog[open]');
  const load = () => {
    if (!video.getAttribute('src')) video.src = mobileSource ? video.dataset.portrait : fallback.href;
  };
  const show = () => {
    clearTimeout(hoverTimer);
    root.classList.add('show-controls');
    if (!video.paused) hoverTimer = setTimeout(()=>root.classList.remove('show-controls'),2400);
  };
  function indicate() {
    const on = !video.paused;
    root.classList.toggle('running', on);
    toggle.setAttribute('aria-label', on ? '광고영상 일시정지' : '광고영상 재생');
    const silent = video.muted || !video.volume;
    root.classList.toggle('audible', !silent);
    sound.setAttribute('aria-label', silent ? '광고영상 소리 켜기' : '광고영상 소리 끄기');
  }
  function play() {
    load();
    video.play().catch(error => {
      if (disposed || error.name === 'AbortError') return;
      blocked = true;
      indicate();
      show();
    });
  }
  function sync() {
    if (!active() || intent === 'pause' || blocked || (intent === 'auto' && !automatic())) {
      if (!video.paused && !video.webkitDisplayingFullscreen) video.pause();
    } else if (video.paused) play();
  }
  function change() {
    if (video.paused) {
      intent='play';
      blocked=false;
      play();
    } else {
      intent='pause';
      video.pause();
    }
    show();
  }
  const stamp = seconds => Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0');
  function tick() {
    const d = video.duration;
    if (!Number.isFinite(d) || !d) return;
    const t = video.currentTime;
    seek.max=String(Math.ceil(d));
    seek.value=String(Math.floor(t));
    seek.setAttribute('aria-valuetext',stamp(t)+' / '+stamp(d));
    seek.style.setProperty('--played',t/d*100+'%');
    time.textContent=stamp(t)+' / '+stamp(d);
  }
  video.muted=true;
  video.controls=false;
  video.addEventListener('timeupdate',tick);
  video.addEventListener('loadedmetadata',tick);
  video.addEventListener('play',indicate);
  video.addEventListener('playing',show);
  video.addEventListener('pause',indicate);
  video.addEventListener('volumechange',indicate);
  video.addEventListener('error',()=>{
    if(disposed) return;
    if (mobileSource) {
      mobileSource=false;
      blocked=false;
      root.classList.remove('portrait');
      video.removeAttribute('src');
      video.poster = widePoster;
      sync();
      return;
    }
    controls.hidden=true;
    fallback.hidden=false;
  });
  seek.addEventListener('input',()=>{
    load();
    video.currentTime=Number(seek.value);
    show();
  });
  toggle.addEventListener('click',change);
  video.addEventListener('click',change);
  sound.addEventListener('click',()=>{
    video.muted=!video.muted;
    if (!video.volume) video.volume=1;
    if (!video.muted && video.paused) change();
  });
  document.addEventListener('fullscreenchange',()=>{
    full.setAttribute('aria-label',document.fullscreenElement===root?'광고영상 전체 화면 닫기':'광고영상 전체 화면');
    show();
  },events);
  full.hidden=!(root.requestFullscreen && document.fullscreenEnabled || video.webkitEnterFullscreen);
  full.addEventListener('click',async()=>{
    try {
      if (document.fullscreenElement===root) await document.exitFullscreen();
      else if (document.fullscreenEnabled) await root.requestFullscreen();
      else video.webkitEnterFullscreen();
    } catch {video.controls=true;controls.hidden=true;}
  });
  root.addEventListener('pointermove',show,{passive:true});
  root.addEventListener('focusin',show);
  document.addEventListener('visibilitychange',sync,events);
  fallback.hidden=true;
  controls.hidden=false;
  indicate();
  const observer = window.IntersectionObserver ? new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    sync();
  }) : null;
  if (observer) observer.observe(root);
  else {visible=true;sync();}
  const settings = new MutationObserver(changes=>{
    if(changes.some(change=>change.target===motion) && intent!=='pause') intent='auto';
    sync();
  });
  if (motion) settings.observe(motion,{attributeFilter:['class']});
  for(const dialog of document.querySelectorAll('dialog')) settings.observe(dialog,{attributeFilter:['open']});
  window.udoPage?.dispose(()=>{
    disposed=true;
    settings.disconnect();
    observer?.disconnect();
    clearTimeout(hoverTimer);
    video.pause();
    video.removeAttribute('src');
    video.load();
  });
})();
