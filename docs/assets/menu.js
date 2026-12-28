(() => {
  'use strict';
  const data = document.getElementById('menu-data');
  if (!data) return;
  const events = {signal: window.udoPage?.signal};
  const {store,menu,notice} = JSON.parse(data.textContent);
  const controls = document.querySelector('.flavors');
  const all = document.querySelector('.menu.all');
  const buttons = controls ? [...controls.querySelectorAll('button')] : [];
  const articles = [...document.querySelectorAll('[data-item]')];
  const counter = document.querySelector('[data-counter]');
  const steps = counter?.querySelector('.taste-steps');
  let current;
  const activeIndex = () => buttons.findIndex(b=>b.dataset.flavor===current);
  const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const moving = () => !motion?.matches && !document.querySelector('.udo-motion.udo-start');
  const placeMarker = () => {
    const tab = buttons[activeIndex()];
    if (!tab || controls.hidden) return;
    controls.style.setProperty('--pick-width', tab.offsetWidth+'px');
    controls.style.setProperty('--pick-x', tab.offsetLeft+'px');
  };
  // Only the image and lettering move. Navigation and the play button stay put.
  function reveal(active, sign) {
    if (!moving() || !active.animate) return;
    const ease = 'cubic-bezier(.19,.76,.19,1)';
    const photo = active.querySelector('figure');
    const origin = sign>0?'88% 58%':'12% 58%';
    photo.animate([
      {clipPath:'circle(15% at '+origin+')',opacity:.68},
      {clipPath:'circle(120% at '+origin+')',opacity:1}
    ],{easing:ease,duration:530});
    active.querySelectorAll('h2 span,.words,.price').forEach((element,index) => {
      element.animate([
        {transform:'translateY(14px)',opacity:.06},
        {transform:'translateY(0)',opacity:1}
      ], {duration:375,delay:32*index,easing:ease,fill:'backwards'});
    });
  }
  const show = (id, direction) => {
    const item = menu.items.find(item => item.id === id);
    if (!item) throw new Error('Choose peanut, hallabong, or latte.');
    if (!all) {
      articles.forEach(a => {
        a.hidden = a.dataset.item !== id;
        if (a.hidden) {
          a.querySelector('[role="status"]').textContent='';
          a.querySelector('textarea').hidden=true;
        }
      });
      const previous = activeIndex();
      current = id;
      const index = activeIndex();
      if (previous >= 0 && previous !== index) reveal(articles[index],direction || index-previous);
      if (steps) steps.querySelector('.taste-count').textContent =
        String(index+1).padStart(2,'0')+' / '+String(articles.length).padStart(2,'0');
      if (counter && counter.dataset.choice!==id) {
        counter.dataset.choice=id;
        counter.dispatchEvent(new Event('flavorchange'));
      }
      buttons.forEach(b => { b.setAttribute('aria-pressed', String(b.dataset.flavor === id)); });
      placeMarker();
    }
    return item;
  };
  const menuURL = item => 'https://dalkom-aje.udosignature.com/menu/#'+item.id;
  const money = price => price.toLocaleString('ko-KR')+'원';
  if (!all) {
    // Keep home links from a shared selection usable on reload and in-app browsers.
    const fromLink = () => menu.items.find(item=>['#taste-'+item.id,'#'+item.id].includes(location.hash));
    const openLink = () => {
      const item=fromLink();
      if (!item) return;
      show(item.id);
      (counter || controls).scrollIntoView({block:'start'});
    };
    show(fromLink()?.id || 'peanut');
    controls.hidden = false;
    if (fromLink()) {
      if (window.udoPage) window.udoPage.ready(openLink);
      else window.addEventListener('load',()=>requestAnimationFrame(openLink),{once:true});
    }
    window.addEventListener('hashchange',openLink,events);
    const select = (index,direction) => {
      const next=(index+buttons.length)%buttons.length;
      const choice=show(buttons[next].dataset.flavor,direction);
      history.replaceState(history.state,'','#taste-'+choice.id);
      return buttons[next];
    };
    buttons.forEach((b,i)=>b.addEventListener('click',()=>select(i)));
    if (steps) {
      steps.hidden=false;
      steps.querySelectorAll('button').forEach((button,i)=>{
        const sign=i===0?-1:1;
        button.addEventListener('click',()=>select(activeIndex()+sign,sign));
      });
    }
    controls.addEventListener('keydown',event=>{
      if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
      const index=buttons.indexOf(event.target);
      if (index<0) return;
      event.preventDefault();
      const direction=event.key==='ArrowLeft'?-1:1;
      const next=event.key==='Home'?0:event.key==='End'?buttons.length-1:index+direction;
      select(next,next-index).focus({preventScroll:true});
    });
    let drag;
    counter.addEventListener('pointerdown',event=>{
      const frame=event.target.closest('figure');
      if (!frame || !event.isPrimary || event.button!==0) {drag=null;return;}
      drag={x:event.clientX,y:event.clientY,pointer:event.pointerId,item:current};
      frame.setPointerCapture?.(event.pointerId);
    });
    counter.addEventListener('pointercancel',()=>{drag=null});
    counter.addEventListener('pointerup',event=>{
      if (!drag || drag.pointer!==event.pointerId) return;
      const dx=event.clientX-drag.x, dy=event.clientY-drag.y, item=drag.item;
      drag=null;
      if (current!==item || Math.abs(dx)<Math.max(38,1.5*Math.abs(dy))) return;
      const sign=dx<0?1:-1;
      select(activeIndex()+sign,sign);
    });
    placeMarker();
    if (window.ResizeObserver) {
      const observer=new ResizeObserver(placeMarker);
      [controls,...buttons].forEach(el=>observer.observe(el));
      window.udoPage?.dispose(()=>observer.disconnect());
    } else {
      window.addEventListener('resize',placeMarker,events);
      document.fonts?.ready.then(()=>{if (!events.signal?.aborted) placeMarker()});
    }
  }
  for (const article of articles) {
    const item=menu.items.find(x=>x.id===article.dataset.item);
    const box=article.querySelector('.share-taste');
    if (!item || !box) continue;
    const button=box.querySelector('button'), status=box.querySelector('[role="status"]'), manual=box.querySelector('textarea');
    box.hidden=false;
    button.addEventListener('click',async()=>{
      const content=[
        '달콤아재 · '+item.name+(item.season ? ' ('+item.season+' · HOT / ICED)' : ''),
        (item.season ? '한 잔 ' : '한 컵 ')+money(item.price),
        '하고수동해수욕장 앞 · '+store.address,
        '방문 전에 판매 여부와 가격을 확인해 주세요.',
        menuURL(item)
      ].join('\n');
      try {
        await navigator.clipboard.writeText(content);
        if (article.hidden || events.signal?.aborted) return;
        manual.hidden=true;
        status.textContent='이 메뉴의 가격과 링크를 복사했어요.';
      } catch {
        if (article.hidden || events.signal?.aborted) return;
        manual.value=content;
        manual.hidden=false;
        status.textContent='아래 내용을 선택해 복사해 주세요.';
        manual.focus();
        manual.select();
      }
    });
  }
  window.islandTool?.({
    name:'show_dalkom_menu',
    description:'Show one Dalkom Aje dessert in Udo and return its reference price, shop hours and directions. The latte is winter only. Does not place an order or check inventory.',
    inputSchema:{type:'object',properties:{item:{type:'string',enum:menu.items.map(x=>x.id)}},required:['item'],additionalProperties:false},
    async execute(args){
      if (!args || Object.keys(args).some(k=>k!=='item')) throw new Error('Unexpected fields');
      const item=show(args.item);
      (counter || articles.find(a=>a.dataset.item===item.id)).scrollIntoView({block:'center'});
      const {name,description,price,season,temperatures}=item;
      return {name,description,price,currency:menu.currency,season,temperatures,
        checkedAt:menu.checkedAt,source:menu.source,
        store,notice,menuUrl:menuURL(item)};
    }
  });
})();
