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
  const safe = s => String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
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
  function totals(gross,rate,deposit) {
    const discount=Math.floor(gross*rate/100);
    const total=gross-discount;
    return {discount,total,due:total<deposit ? null : total-deposit};
  }
  if(typeof module==='object' && module.exports && typeof document==='undefined') {
    module.exports={nowKst,benefits,totals,dayAt};
    return;
  }
  const root=document.getElementById('visit-pass');
  if(!root||root.dataset.mounted) return;
  root.dataset.mounted='true';
  const q=s=>root.querySelector(s);
  const config=JSON.parse(q('#vp-config').textContent);
  const {policy:p}=config;
  const categories={peanut:'icecream',hallabong:'icecream',latte:'drink'};
  const items=config.items.filter(item=>p.eligible.includes(categories[item.id]));
  const counts=items.map((_,i)=>i===0?1:0);
  const dialog=q('#vp-dialog');
  const grid=q('#vp-grid');
  let now=nowKst(Date.now());
  let selected=dayAt(now.day,1);
  let month=selected.slice(0,7);
  let quote;
  const advanceText='전날까지 결제하면 기본 '+p.advance+'%, 얼리·레이트에는 총 '+(p.advance+p.bonus)+'%예요.';
  const sameText='당일에는 결제 승인 '+p.waitHours+'시간 뒤부터 기본 '+p.sameDay+'%, 얼리·레이트에는 총 '+(p.sameDay+p.bonus)+'%예요.';
  q('#vp-hours').textContent=config.hours+' · 한국 시간';
  q('#vp-policy').textContent='얼리타임은 '+p.earlyEnd+' 전, 레이트타임은 '+p.lateStart+'부터예요. 현장 일반 주문은 정상가예요.';
  q('#vp-terms').innerHTML='예약금 <b>'+won(p.deposit)+'</b>은 할인 후 한 번만 빼요.<br>미사용 시 전액 환불 예정이에요.';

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
      (s.available?'<strong>'+s.rate+'%</strong><small>'+hm(s.start)+'–'+hm(s.end)+'</small>':'<strong>이용 불가</strong><small>해당 시간 없음</small>')+
      '</div>').join('')+'</div>';
  }
  function visitLabel() {
    return (now.day.slice(0,4)===selected.slice(0,4)?'':selected.slice(0,4)+'년 ')+label(selected);
  }
  function renderQuote() {
    quote=benefits(selected,now,config);
    const closed=!!quote.error;
    const heading='<h2>'+visitLabel()+' 방문</h2>';
    q('#vp-check').hidden=closed;
    q('#vp-reset').hidden=!closed;
    q('#vp-terms').hidden=closed;
    q('.vp-quote').hidden=closed;
    q('#vp-result').innerHTML=heading+(closed?
      '<p class="vp-start">할인권 이용 불가</p><p>'+quote.error+' 다른 방문일을 골라 주세요.</p>':
      '<p class="vp-start">'+hm(quote.earliest)+'부터 사용 가능'+(quote.today?' 예상':'')+'</p>'+
      '<p>'+(quote.today?sameText:advanceText)+'</p>'+slotList()+
      '<p class="vp-caption">'+(quote.today?'지금 결제한다고 가정한 시각이에요. 실제 사용은 승인 '+p.waitHours+'시간 뒤부터예요.':'매장에서 사용을 확정할 때의 할인율 하나만 적용돼요.')+'</p>');
    if(!closed) bill();
    if(dialog.open) summary();
  }
  function menu() {
    q('#vp-list').innerHTML=items.map((item,i)=>{
      const text=safe(item.name);
      return '<div class="vp-item"><img src="/assets/'+safe(item.photo)+'" alt="" width="1024" height="1280" loading="lazy">'+
        '<div><b>'+text+'</b><small>'+won(item.price)+(item.season?' · '+safe(item.season):'')+'</small></div>'+
        '<div class="vp-count"><button type="button" data-item="'+i+'" data-delta="-1" aria-label="'+text+' 수량 줄이기">−</button>'+
        '<b></b><button type="button" data-item="'+i+'" data-delta="1" aria-label="'+text+' 수량 늘리기">+</button></div></div>';
    }).join('');
  }
  function bill() {
    let gross=0;
    root.querySelectorAll('.vp-count').forEach((row,i)=>{
      row.querySelector('b').textContent=counts[i];
      row.firstElementChild.disabled=!counts[i];
      row.lastElementChild.disabled=counts[i]>=99;
      gross+=counts[i]*items[i].price;
    });
    const rates=[...new Set(quote.slots.filter(s=>s.available).map(s=>s.rate))].sort((a,b)=>a-b);
    const estimates=rates.map(rate=>totals(gross,rate,p.deposit));
    const row=(label,values)=>'<div><span>'+label+'</span>'+values.map(v=>'<b>'+v+'</b>').join('')+'</div>';
    const title='<h3>'+visitLabel()+' 예상 금액</h3>';
    q('.vp-bill').innerHTML=title+(estimates.some(entry=>entry.due===null)?
      '<p>할인 대상 메뉴를 골라 주세요.</p>':
      row('할인율',rates.map(rate=>rate+'%'))+
      row('메뉴 정가',rates.map(()=>won(gross)))+
      row('할인 금액',estimates.map(e=>'−'+won(e.discount)))+
      row('할인 후 합계',estimates.map(e=>won(e.total)))+
      row('이미 낸 예약금',rates.map(()=>'−'+won(p.deposit)))+
      row('매장에서 낼 돈',estimates.map(e=>won(e.due))));
  }
  function summary() {
    q('.vp-disabled').hidden=!!quote.error;
    q('#vp-summary').innerHTML='<h3>'+visitLabel()+'</h3>'+(quote.error?'<p>'+quote.error+'</p>':
      '<b>'+hm(quote.earliest)+'부터 사용 가능'+(quote.today?' 예상':'')+'</b>'+slotList()+
      '<p>'+(quote.today?sameText:advanceText)+' 직원이 사용을 확정하는 시각을 기준으로 해요.</p>'+
      '<p>아이스크림·음료만 할인돼요. 다른 할인과 중복되지 않아요.</p>'+
      '<p>예약금 <b>'+won(p.deposit)+'</b>은 매장에서 할인 후 한 번 차감해요. 사용 전에는 직접 취소할 수 있고, 미사용 시 전액 환불 예정이에요.</p>');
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
    const {day,step,quick,item,delta}=button.dataset;
    if(day&&day>=now.day)selectDay(day,true);
    if(quick!=null)selectDay(dayAt(now.day,+quick),false);
    if(step) {
      const next=new Date(month+'-01');
      next.setUTCMonth(next.getUTCMonth()+Number(step));
      month=iso(next).slice(0,7);
      calendar();
    }
    if(item!=null){
      counts[item]=Math.max(0,Math.min(99,counts[item]+Number(delta)));
      if(!quote.error)bill();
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
  menu();
  calendar();
  renderQuote();
  const timer=window.setInterval(()=>{if(!document.hidden)tick();},10000);
  document.addEventListener('visibilitychange',tick,options);
  window.addEventListener('pageshow',tick,options);
  window.udoPage?.dispose(()=>{controller.abort();clearInterval(timer);if(dialog.open)dialog.close();});
})();
