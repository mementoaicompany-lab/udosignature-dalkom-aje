(() => {
  'use strict';
  const data = document.getElementById('menu-data');
  if (!data) return;
  const {store,menu,notice} = JSON.parse(data.textContent);
  const controls = document.querySelector('.flavors');
  const all = document.querySelector('.menu.all');
  const buttons = controls ? [...controls.querySelectorAll('button')] : [];
  const articles = [...document.querySelectorAll('[data-item]')];
  const counter = document.querySelector('[data-counter]');
  let current;
  const show = id => {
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
      if (current && current !== id) {
        const active = articles.find(a => a.dataset.item === id);
        window.islandReveal?.(active.querySelector('img'),'photo');
        window.islandReveal?.(active.querySelector('.recipe'),'panel');
      }
      current = id;
      if (counter) counter.dataset.choice=id;
      buttons.forEach(b => { b.setAttribute('aria-pressed', String(b.dataset.flavor === id)); });
    }
    return item;
  };
  const priceAfterCoupon = item => item.price*(100-menu.coupon.percent)/100;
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
    if (fromLink()) window.addEventListener('load',()=>requestAnimationFrame(openLink),{once:true});
    window.addEventListener('hashchange',openLink);
    buttons.forEach(b=>b.addEventListener('click',()=>{
      const choice=show(b.dataset.flavor);
      history.replaceState(history.state,'','#taste-'+choice.id);
    }));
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
        '기본 '+money(item.price)+' · 코코나라 종이 쿠폰 '+menu.coupon.percent+'% 적용 시 '+money(priceAfterCoupon(item)),
        menu.coupon.conditions,
        '하고수동해수욕장 앞 · '+store.address,
        '방문 전에 판매 여부와 가격을 확인해 주세요.',
        menuURL(item)
      ].join('\n');
      try {
        await navigator.clipboard.writeText(content);
        if (article.hidden) return;
        manual.hidden=true;
        status.textContent='이 메뉴의 가격과 링크를 복사했어요.';
      } catch {
        if (article.hidden) return;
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
    description:'Show one Dalkom Aje dessert in Udo and return its reference price, coupon conditions, shop hours and directions. The latte is winter only. Does not place an order or check inventory.',
    inputSchema:{type:'object',properties:{item:{type:'string',enum:menu.items.map(x=>x.id)}},required:['item'],additionalProperties:false},
    async execute(args){
      if (!args || Object.keys(args).some(k=>k!=='item')) throw new Error('Unexpected fields');
      const item=show(args.item);
      (counter || articles.find(a=>a.dataset.item===item.id)).scrollIntoView({block:'center'});
      const {name,description,price,season,temperatures}=item;
      return {name,description,price,currency:menu.currency,season,temperatures,
        withPaperCoupon:priceAfterCoupon(item),coupon:menu.coupon,checkedAt:menu.checkedAt,source:menu.source,
        store,notice,menuUrl:menuURL(item)};
    }
  });
})();
