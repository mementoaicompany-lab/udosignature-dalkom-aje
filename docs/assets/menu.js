(() => {
  'use strict';
  const data = document.getElementById('menu-data');
  if (!data) return;
  const events = {signal: window.udoPage?.signal};
  const {store,menu,notice} = JSON.parse(data.textContent);
  const stage = document.querySelector('.sundae');
  const articles = [...document.querySelectorAll('[data-item]')];
  const menuURL = item => 'https://dalkom-aje.udosignature.com/reservation/#'+item.id;
  const money = price => price.toLocaleString('ko-KR')+'원';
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
