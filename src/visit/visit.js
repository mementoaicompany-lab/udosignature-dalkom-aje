// Informational KST quote only. No customer record, order, payment, voucher or storage.
(() => {
  'use strict';
  const dayMs = 86400000;
  const pad = n => String(n).padStart(2,'0');
  const iso = date => date.toISOString().slice(0,10);
  const hm = n => pad(Math.floor(n/60))+':'+pad(n%60);
  const mins = t => Number(t.slice(0,2))*60+Number(t.slice(3));
  const dayAt = (day,n) => iso(new Date(Date.parse(day)+n*dayMs));
  const days = '일월화수목금토';
  const label = day => Number(day.slice(5,7))+'월 '+Number(day.slice(8))+'일 ('+days[new Date(day).getUTCDay()]+')';
  const won = n => n.toLocaleString('ko-KR')+'원';
  function nowKst(ms) {
    const kst = new Date(ms+9*3600000);
    return {day:iso(kst),minute:kst.getUTCHours()*60+kst.getUTCMinutes()};
  }
  function benefits(day, now, config) {
    const {policy:p,hours,closures}=config;
    const [opening,closing]=hours.match(/\d\d:\d\d/g).map(mins);
    const base=p.advance;
    const closure=closures.find(c=>c.date===day);
    if (day<now.day) return {error:'이미 지난 날짜예요.'};
    if (day===now.day) return {error:'예약이 마감됐어요. 방문 당일에는 예약할 수 없어요.'};
    if (closure) return {error:closure.reason?.includes('결항')?'도항선 결항으로 쉬어요.':'매장 휴무일이에요.'};
    if (opening>=closing) return {error:'매장 휴무일이에요.'};
    const clips=[opening,mins(p.earlyEnd),mins(p.lateStart),closing];
    const slots=['얼리타임','일반 시간','레이트타임'].map((name,i)=>{
      const start=Math.max(opening,clips[i]);
      const end=Math.min(closing,clips[i+1]);
      return {name,rate:i===1?base:base+p.bonus,available:start<end,start,end};
    });
    return {base,slots,earliest:opening,closing,deadline:dayAt(day,-1)};
  }
  function firstAdvance(day,closures) {
    const closed=new Set(closures.map(c=>c.date));
    let date=dayAt(day,1);
    while(closed.has(date)) date=dayAt(date,1);
    return date;
  }
  // The separate, refundable deposit never enters the price of the order.
  function exampleBills(price,quote){
    if(!Number.isInteger(price)||price<=0)return [];
    const rates=new Set(quote.slots?.filter(s=>s.available).map(s=>s.rate));
    return [...rates].sort((a,b)=>a-b).map(rate=>({rate,due:price-Math.floor(price*rate/100)}));
  }
  if(typeof module==='object' && module.exports && typeof document==='undefined') {
    module.exports={nowKst,benefits,firstAdvance,dayAt,exampleBills};
    return;
  }
  const root=document.getElementById('visit-pass');
  if(!root||root.dataset.mounted) return;
  root.dataset.mounted='true';
  const q=s=>root.querySelector(s);
  const config=JSON.parse(q('#vp-config').textContent);
  const dialog=q('#vp-dialog');
  const grid=q('#vp-grid');
  let now=nowKst(Date.now());
  let selected=firstAdvance(now.day,config.closures);
  let month=selected.slice(0,7);
  let quote;
  const item=JSON.parse(document.getElementById('menu-data')?.textContent||'null')?.menu?.items?.find(s=>s.id==='peanut');
  const terms=q('#vp-terms');
  const example=q('.vp-example');
  q('#vp-hours').textContent=config.hours;
  function clock(){
    const time=q('#vp-now');
    time.dateTime=now.day+'T'+hm(now.minute)+'+09:00';
    time.textContent=hm(now.minute);
  }

  function calendar() {
    const start=new Date(month+'-01');
    const last=new Date(Date.UTC(start.getUTCFullYear(),start.getUTCMonth()+1,0)).getUTCDate();
    const todayMonth=now.day.slice(0,7);
    q('#vp-month').textContent=start.getUTCFullYear()+'년 '+(start.getUTCMonth()+1)+'월';
    q('[data-step="-1"]').disabled=month<=todayMonth;
    q('[data-step="1"]').disabled=month==='9999-12';
    let markup='<span></span>'.repeat(start.getUTCDay());
    for(let n=1;n<=last;n++){
      const date=month+'-'+pad(n);
      const today=date===now.day;
      const past=date<now.day;
      const closed=!past&&config.closures.some(c=>c.date===date);
      const note=closed?'휴무':today?'오늘':'';
      const disabled=past||today||closed;
      markup+='<button type="button" data-day="'+date+'" aria-label="'+label(date)+' '+note+'" aria-pressed="'+(!disabled&&date===selected)+'"'+
        (disabled?' disabled':'')+(today?' aria-current="date"':'')+'>'+n+(note?'<small>'+note+'</small>':'')+'</button>';
    }
    grid.innerHTML=markup;
    root.querySelectorAll('[data-quick]').forEach(el=>{
      const date=dayAt(now.day,+el.dataset.quick);
      el.disabled=config.closures.some(c=>c.date===date);
      el.setAttribute('aria-pressed',!el.disabled&&selected===date);
    });
  }
  function slotList() {
    return '<div class="vp-slots">'+quote.slots.map(s=>
      '<div class="'+(!s.available?'vp-off':s.rate===quote.base?'':'vp-bonus')+'"><b>'+s.name+'</b>'+
      (s.available?'<strong>'+s.rate+'%</strong><small>'+hm(s.start)+'–'+hm(s.end)+'</small>':'<strong>마감</strong><small>이용 불가</small>')+
      '</div>').join('')+'</div>';
  }
  function visitLabel() {
    return (now.day.slice(0,4)===selected.slice(0,4)?'':selected.slice(0,4)+'년 ')+label(selected);
  }
  function benefitDetails(){
    if(quote.error) return '<p class="vp-start">예약 불가</p><p>'+quote.error+' 다른 방문일을 골라 주세요.</p>';
    const first=hm(quote.earliest);
    return '<p class="vp-start">'+first+'부터 · 매장 인증 시각 기준</p>'+
      '<p class="vp-caption">예약금 승인 마감 · '+label(quote.deadline)+' 24:00 (한국 시간)</p>'+slotList();
  }
  function renderQuote() {
    quote=benefits(selected,now,config);
    const closed=!!quote.error;
    q('#vp-check').hidden=closed;
    q('#vp-reset').hidden=!closed;
    terms.hidden=closed;
    q('.vp-refund-date').textContent=closed?'':label(dayAt(selected,1))+' 0시 전까지';
    const bills=exampleBills(item?.price,quote);
    example.hidden=!bills.length;
    if(bills.length){
      q('.vp-product').textContent=item.name;
      q('.vp-example dl').innerHTML='<div><dt>정가</dt><dd class="vp-price">'+won(item.price)+'</dd></div>'+
        bills.map(b=>'<div><dt class="vp-saving">'+b.rate+'% 할인</dt><dd class="vp-pay">'+won(b.due)+'</dd></div>').join('');
    }
    q('#vp-result').innerHTML='<h2>'+visitLabel()+' 방문</h2>'+benefitDetails();
    if(dialog.open) summary();
  }
  function summary() {
    q('.vp-disabled').hidden=!!quote.error;
    q('#vp-summary').innerHTML='<h3>'+visitLabel()+'</h3>'+benefitDetails()+(quote.error?'':
      '<p>주문할 때 본인 휴대폰의 할인권을 보여 주세요. 사장님이 매장 인증번호 4자리를 입력하면 할인율이 표시돼요.</p>'+
      '<p>방문 당일 한 번, 아이스크림·음료에만 적용해요. 다른 할인과 함께 쓸 수 없어요.</p>');
    if(!quote.error){
      const copy=terms.cloneNode(true);
      copy.removeAttribute('id');
      q('#vp-summary').append(copy);
    }
  }
  function selectDay(day, focus) {
    selected=day;
    month=day.slice(0,7);
    calendar();
    renderQuote();
    if(focus) grid.querySelector('[data-day="'+day+'"]')?.focus({preventScroll:true});
  }
  function tick() {
    const current=nowKst(Date.now());
    const changed=current.day!==now.day;
    if(!changed && now.minute===current.minute)return;
    now=current;
    clock();
    if(changed){
      if(month<now.day.slice(0,7))month=now.day.slice(0,7);
      calendar();
    }
    if(changed)renderQuote();
  }
  const controller=new AbortController();
  const options={signal:controller.signal};
  root.addEventListener('click',event=>{
    if(event.target.closest('#visit-verification'))return;
    const button=event.target.closest('button');
    tick();
    if(!button||button.disabled||!button.isConnected)return;
    const {day,step,quick}=button.dataset;
    if(day&&day>now.day)selectDay(day,true);
    if(quick!=null)selectDay(dayAt(now.day,+quick),false);
    if(step) {
      const next=new Date(month+'-01');
      next.setUTCMonth(next.getUTCMonth()+Number(step));
      month=iso(next).slice(0,7);
      calendar();
    }
    if(button.id==='vp-check'&&!quote.error){summary();dialog.showModal();}
    if(button.classList.contains('vp-x'))dialog.close();
    if(button.classList.contains('vp-edit')||button.id==='vp-reset'){
      dialog.close();
      month=(selected<=now.day?firstAdvance(now.day,config.closures):selected).slice(0,7);
      calendar();
      const target=grid.querySelector('[aria-pressed=true]:enabled')||grid.querySelector('button:enabled')||q('[data-quick="1"]');
      target.focus({preventScroll:true});
      q('.vp-calendar').scrollIntoView({block:'center'});
    }
  },options);
  clock();
  calendar();
  renderQuote();
  // Each illustration plays on entering the viewport. All prices stay visible.
  const observer='IntersectionObserver' in window ? new IntersectionObserver(entries=>{
    for(const entry of entries)entry.target.classList.toggle('vp-playing',entry.intersectionRatio>=.5);
  },{threshold:.5}) : null;
  for(const section of [q('.vp-flow'),terms]){
    if(observer)observer.observe(section);
    else section.classList.add('vp-playing');
  }
  let timer;
  function updateClock(){
    if(!document.hidden)tick();
    timer=window.setTimeout(updateClock,60000-Date.now()%60000);
  }
  updateClock();
  document.addEventListener('visibilitychange',tick,options);
  window.addEventListener('pageshow',tick,options);
  window.udoPage?.dispose(()=>{controller.abort();observer?.disconnect();clearTimeout(timer);if(dialog.open)dialog.close();});
})();
