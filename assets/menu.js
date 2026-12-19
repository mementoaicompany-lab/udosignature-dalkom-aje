(() => {
  'use strict';
  const data = document.getElementById('menu-data');
  if (!data) return;
  const {store,menu,notice} = JSON.parse(data.textContent);
  const controls = document.querySelector('.flavors');
  const all = document.querySelector('.menu.all');
  const buttons = [...controls.querySelectorAll('button')];
  const articles = [...document.querySelectorAll('[data-item]')];
  const show = id => {
    const item = menu.items.find(item => item.id === id);
    if (!item) throw new Error('Choose peanut, hallabong, or latte.');
    if (!all) {
      articles.forEach(a => { a.hidden = a.dataset.item !== id; });
      buttons.forEach(b => { b.setAttribute('aria-pressed', String(b.dataset.flavor === id)); });
    }
    return item;
  };
  if (!all) {
    show('peanut');
    controls.hidden = false;
    buttons.forEach(b=>b.addEventListener('click',()=>show(b.dataset.flavor)));
  }
  window.islandTool?.({
    name:'show_dalkom_menu',
    description:'Show one Dalkom Aje dessert in Udo and return its reference price, coupon conditions, shop hours and directions. The latte is winter only. Does not place an order or check inventory.',
    inputSchema:{type:'object',properties:{item:{type:'string',enum:menu.items.map(x=>x.id)}},required:['item'],additionalProperties:false},
    async execute(args){
      if (!args || Object.keys(args).some(k=>k!=='item')) throw new Error('Unexpected fields');
      const item=show(args.item);
      articles.find(a=>a.dataset.item===item.id).scrollIntoView({block:'center'});
      const {name,description,price,season,temperatures}=item;
      return {name,description,price,currency:menu.currency,season,temperatures,
        withPaperCoupon:price*(100-menu.coupon.percent)/100,coupon:menu.coupon,checkedAt:menu.checkedAt,source:menu.source,
        store,notice,menuUrl:'https://dalkom-aje.udosignature.com/menu/#'+item.id};
    }
  });
})();
