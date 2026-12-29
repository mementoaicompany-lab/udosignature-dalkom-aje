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
