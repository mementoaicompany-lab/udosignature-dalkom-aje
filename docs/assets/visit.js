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
    const today=day===now.day;
    const base=today?p.sameDay:p.advance;
    const earliest=today ? Math.max(opening,now.minute+60*p.waitHours) : opening;
    const closure=closures.find(c=>c.date===day);
    if (day<now.day) return {error:'이미 지난 날짜예요.'};
    if (closure) return {error:closure.reason?.includes('결항')?'도항선 결항으로 쉬어요.':'매장 휴무일이에요.'};
    if (earliest>=closing) return {error:today?'오늘은 결제 후 '+p.waitHours+'시간이 지나면 영업이 끝나요. 영업 중에는 정상가로 주문할 수 있어요.':'매장 휴무일이에요.'};
    const clips=[opening,mins(p.earlyEnd),mins(p.lateStart),closing];
    const slots=['얼리타임','일반 시간','레이트타임'].map((name,i)=>{
      const start=Math.max(opening,clips[i],earliest);
      const end=Math.min(closing,clips[i+1]);
      return {name,rate:i===1?base:base+p.bonus,available:start<end,start,end};
    });
    return {today,base,slots,earliest,closing};
  }
  function firstAdvance(day,closures) {
    const closed=new Set(closures.map(c=>c.date));
    let date=dayAt(day,1);
    while(closed.has(date)) date=dayAt(date,1);
    return date;
  }
  // Use the first usable time for the illustration. The original deposit is
  // cancelled separately and never enters the price of the order.
  function exampleBill(price, quote) {
    const slot=quote.slots?.find(s=>s.available);
    if(!slot || !Number.isInteger(price) || price<=0)return null;
    const {name,rate}=slot;
    return {name,rate,due:price-Math.floor(price*rate/100)};
  }
  if(typeof module==='object' && module.exports && typeof document==='undefined') {
    module.exports={nowKst,benefits,firstAdvance,dayAt,exampleBill};
    return;
  }
  const root=document.getElementById('visit-pass');
  if(!root||root.dataset.mounted) return;
  root.dataset.mounted='true';
  const q=s=>root.querySelector(s);
  const config=JSON.parse(q('#vp-config').textContent);
  const {policy:p}=config;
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
  q('#vp-advance').textContent=p.advance+'~'+(p.advance+p.bonus)+'% 할인';
  const todayRate=p.sameDay+'~'+(p.sameDay+p.bonus)+'% 할인';
  q('.vp-rates').hidden=false;
  q('#vp-policy').textContent='얼리타임은 '+p.earlyEnd+' 전, 레이트타임은 '+p.lateStart+'부터예요. 당일권은 결제 승인 '+p.waitHours+'시간 후부터 이용할 수 있어요.';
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
      markup+='<button type="button" data-day="'+date+'" aria-label="'+label(date)+' '+note+'" aria-pressed="'+(date===selected)+'"'+
        (past||closed?' disabled':'')+(today?' aria-current="date"':'')+'>'+n+(note?'<small>'+note+'</small>':'')+'</button>';
    }
    grid.innerHTML=markup;
    root.querySelectorAll('[data-quick]').forEach(el=>el.setAttribute('aria-pressed',selected===dayAt(now.day,+el.dataset.quick)));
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
    if(quote.error) return '<p class="vp-start">할인권 이용 불가</p><p>'+quote.error+' 다른 방문일을 골라 주세요.</p>';
    const first=hm(quote.earliest);
    const timing=quote.today
      ? '당일권은 결제 승인 '+p.waitHours+'시간 뒤부터 쓸 수 있어요.'
      : '시간은 미리 정하지 않아도 돼요.';
    return '<p class="vp-start">'+first+'부터 사용 가능'+(quote.today?' 예상':'')+'</p>'+
      '<p class="vp-caption">'+timing+'</p>'+slotList();
  }
  function renderQuote() {
    quote=benefits(selected,now,config);
    const closed=!!quote.error;
    q('#vp-today').textContent=closed && selected===now.day ? '오늘 이용 불가' : todayRate;
    q('#vp-check').hidden=closed;
    q('#vp-reset').hidden=!closed;
    terms.hidden=closed;
    const bill=exampleBill(item?.price,quote);
    example.hidden=!bill;
    if(bill){
      q('.vp-product').textContent=item.name;
      q('.vp-price').textContent=won(item.price);
      q('.vp-period').textContent=bill.name;
      q('.vp-saving').textContent=bill.rate+'% 할인';
      q('.vp-pay').textContent=won(bill.due);
    }
    q('#vp-result').innerHTML='<h2>'+visitLabel()+' 방문</h2>'+benefitDetails();
    if(dialog.open) summary();
  }
  function summary() {
    q('.vp-disabled').hidden=!!quote.error;
    q('#vp-summary').innerHTML='<h3>'+visitLabel()+'</h3>'+benefitDetails()+(quote.error?'':
      '<p>주문할 때 할인권을 보여 주세요. 사용 시각에 따라 아이스크림과 음료를 할인해 드려요.</p>'+
      '<p>다른 할인과 함께 쓸 수 없어요.</p>');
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
    if(changed||selected===now.day)renderQuote();
  }
  const controller=new AbortController();
  const options={signal:controller.signal};
  root.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if(!button||button.disabled)return;
    tick();
    const {day,step,quick}=button.dataset;
    if(day&&day>=now.day)selectDay(day,true);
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
      month=(selected<now.day?now.day:selected).slice(0,7);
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
  const timer=window.setInterval(()=>{if(!document.hidden)tick();},10000);
  document.addEventListener('visibilitychange',tick,options);
  window.addEventListener('pageshow',tick,options);
  window.udoPage?.dispose(()=>{controller.abort();observer?.disconnect();clearInterval(timer);if(dialog.open)dialog.close();});
})();
