(() => {
  'use strict';
  const mount = document.getElementById('visit-verification');
  if (!mount || mount.childElementCount) return;
  const endpoint = 'https://ops.udosignature.com/desk/visit-pass';
  const life = new AbortController();
  const options = {signal:life.signal};
  const make = (tag, cls, content) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (content != null) el.textContent = content;
    return el;
  };
  const btn = (text, cls, fn) => {
    const el = make('button',cls,text);
    el.type = 'button';
    if (fn) el.addEventListener('click',fn);
    return el;
  };
  const when = value => new Date(Date.parse(value)+9*3600000).toISOString().slice(0,19).replace('T',' ');
  const title = make('h2');
  title.id = 'dv-heading';
  title.tabIndex = -1;
  const content = make('div','dv-content');
  const error = make('p','dv-error');
  error.setAttribute('role','alert');
  const modal = make('dialog','dv-modal');
  modal.setAttribute('aria-labelledby', title.id);
  const top = make('div','dv-top');
  const close = btn('×','dv-close',()=>modal.close());
  close.setAttribute('aria-label','닫기');
  top.append(make('b',null,'달콤아재  /  방문 할인권'),close);
  modal.append(top,title,content,error);
  const note = make('div');
  note.append(make('strong',null,'매장에 도착하셨나요?'),make('span',null,'예약한 할인권을 열어 사장님께 보여 주세요.'));
  const opener = btn('내 할인권 열기','dv-open',open);
  opener.append(make('span',null,' →'));
  opener.setAttribute('aria-haspopup','dialog');
  mount.append(note,opener,modal);

  let req, identity, pin='', keypad, expiry, idle;
  function reset(){
    req?.abort();
    clearTimeout(expiry);
    clearTimeout(idle);
    req = identity = keypad = null;
    pin = '';
    error.textContent = '';
    content.replaceChildren();
  }
  function stage(label) {
    clearTimeout(expiry);
    clearTimeout(idle);
    pin = '';
    keypad = null;
    title.textContent = label;
    content.replaceChildren();
    error.textContent = '';
    modal.scrollTop = 0;
    if (modal.open) title.focus({preventScroll:true});
  }
  function open(){
    if (modal.open || !mount.isConnected) return;
    reset();
    lookup();
    modal.showModal();
    title.focus({preventScroll:true});
  }
  function field(form,label,hint,phone) {
    const line = make('label','dv-label',label);
    const el = make('input');
    el.type = phone ? 'tel' : 'text';
    el.autocomplete = 'off';
    el.spellcheck = false;
    el.autocapitalize = phone ? 'none' : 'characters';
    el.required = true;
    el.maxLength = phone ? 15 : 22;
    el.placeholder = hint;
    line.append(el);
    form.append(line);
    return el;
  }
  function lookup(){
    identity = null;
    stage('내 할인권 찾기');
    const form = make('form');
    form.autocomplete = 'off';
    const ref = field(form,'달콤아재 예약번호','AJ-연월일 8자리-영문·숫자 6자리');
    const phone = field(form,'예약할 때 입력한 휴대폰 번호','010-0000-0000',true);
    const hint = make('p','dv-meta','두 정보로 예약과 사용 여부를 확인해요. 매장 인증번호는 사장님이 직접 입력해요. ');
    const privacy = make('a',null,'개인정보 안내');
    privacy.href = '/privacy/#visit-discount';
    privacy.target = '_blank';
    privacy.rel = 'noopener noreferrer';
    privacy.setAttribute('aria-label','할인권 개인정보 안내 (새 창)');
    hint.append(privacy);
    form.append(hint);
    const submit = btn('할인권 확인하기','dv-action');
    submit.type='submit';
    form.append(submit);
    form.addEventListener('submit',event=>{
      event.preventDefault();
      if (req) return;
      const number = ref.value.trim().toUpperCase().replace(/[-\s]/g,'');
      const mobile = phone.value.replace(/[-\s]/g,'');
      if (!/^AJ\d{8}[A-Z0-9]{6}$/.test(number)) {
        error.textContent = 'AJ로 시작하는 예약번호 전체를 입력해 주세요.';
        ref.focus();
        return;
      }
      if (!/^010\d{8}$/.test(mobile)) {
        error.textContent = '예약한 휴대폰 번호 11자리를 확인해 주세요.';
        phone.focus();
        return;
      }
      identity = {ref:number.slice(0,2)+'-'+number.slice(2,10)+'-'+number.slice(10),phone:mobile};
      send('lookup',submit);
    });
    content.append(form);
  }
  function usePass(v) {
    stage('사장님께 이 화면을 보여 주세요');
    content.append(make('p','dv-ref',v.day+'  ·  '+v.ref),
      make('p','dv-guide','사장님이 매장 인증번호 4자리를 입력해 주세요. 인증한 시각에 할인율이 정해지고 한 번만 사용할 수 있어요.'));
    const dots = make('div','dv-dots');
    const keys = make('div','dv-keys');
    const confirm = btn('인증하고 사용하기','dv-action',()=>{ if(pin.length===4) send('redeem',confirm); });
    const status = make('div','dv-read');
    status.setAttribute('role','status');
    for (let i=0;i<4;i++) dots.append(make('i'));
    function draw() {
      [...dots.children].forEach((el,i)=>el.classList.toggle('full',i<pin.length));
      confirm.disabled = pin.length!==4 || !!req;
      status.textContent = '네 자리 중 '+pin.length+'자리 입력';
      clearTimeout(idle);
      if (pin) idle = setTimeout(()=>{pin=''; draw();},30000);
    }
    function press(key){
      if(req) return;
      if (key==='지우기') pin=pin.slice(0,-1);
      else if (key==='초기화') pin='';
      else if (pin.length<4) pin+=key;
      error.textContent='';
      draw();
    }
    for (const key of ['1','2','3','4','5','6','7','8','9','초기화','0','지우기'])
      keys.append(btn(key,key.length>1?'dv-small':'',()=>press(key)));
    keypad={press,draw,confirm};
    content.append(dots,status,keys,confirm);
    draw();
    expiry = setTimeout(()=>{ if (modal.open && !req) { lookup(); error.textContent='보호를 위해 할인권을 닫았어요. 다시 조회해 주세요.'; } },180000);
  }
  function result(v, fresh) {
    const used = v.state==='used';
    const msg = {
      waiting:'아직 사용 시간이 아니에요', used:'이미 사용한 할인권이에요',
      unused:'사용 시간이 지났어요', cancelled:'취소된 예약이에요', unavailable:'할인을 적용할 수 없어요'
    };
    stage(fresh ? '매장 인증 완료' : msg[v.state] || '할인을 적용할 수 없어요');
    const receipt = make('div',fresh?'dv-receipt dv-ok':'dv-receipt');
    receipt.append(make('p','dv-ref',v.day+'  ·  '+v.ref));
    if (fresh) {
      receipt.append(make('strong',null,v.rate+'% 할인'),make('b',null,'달콤아재 사전예약'),
        make('p',null,'인증 시각  '+when(v.usedAt).slice(11)+'  (한국 시간)'),
        make('p','dv-pos','포스에서 아이스크림·음료에만 적용해 주세요. 다른 할인과 중복되지 않아요.'));
    } else if (used) {
      receipt.append(make('b',null,'중복 사용 불가'),make('p',null,when(v.usedAt)+'에 사용했어요.'));
    } else {
      receipt.append(make('b',null,v.state==='waiting'?'방문일 '+v.open+'부터 '+v.close+' 전까지':'혜택 적용 불가'),
        make('p',null,v.reason || (v.state==='waiting'?'매장에 도착하면 다시 열어 주세요.':'방문일과 예약 상태를 확인해 주세요.')));
    }
    content.append(receipt);
    const refund = v.refundState==='refunded' ? '예약금 1,000원 결제 취소가 확인됐어요.' :
      v.overdue ? '예약금 취소가 지연되고 있어요. 달콤아재에 문의해 주세요.' :
      '예약금 1,000원은 방문 여부와 관계없이 방문일 마감 후 다음 날 0시 전에 전액 취소를 요청해요.';
    content.append(make('p','dv-meta',refund),btn('확인','dv-action',()=>modal.close()));
    identity = null;
    if(fresh) expiry = setTimeout(()=>{ if (modal.open) result(v,false); },60000);
  }
  async function send(action,button){
    if(req || !identity) return;
    const task = new AbortController();
    req = task;
    const timer = setTimeout(()=>task.abort(),12000);
    const original = button.textContent;
    button.textContent='확인 중…';
    button.disabled = true;
    error.textContent='';
    const redeem = action==='redeem';
    try {
      const body = JSON.stringify({action,...identity,...(redeem?{pin}:{})});
      pin='';
      keypad?.draw();
      const res = await fetch(endpoint, { method: 'POST', headers:{'Content-Type':'application/json'},
        credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',redirect:'error',body,signal:task.signal });
      const data = await res.json();
      if (req!==task) return;
      if (!res.ok && res.status<500) {
        if (redeem && res.status===409) lookup();
        error.textContent=data.error || '예약 정보를 확인해 주세요.';
        return;
      }
      const v = data.visit;
      if (!res.ok || !data.ok || !v || v.ref!==identity.ref) throw Error();
      if (redeem && data.redeemed===true && v.state==='used' && [15,20].includes(v.rate) && v.usedAt) result(v,true);
      else if(!redeem && v.state==='ready') usePass(v);
      else result(v,false);
    } catch {
      if(req!==task) return;
      if(redeem) {
        stage('사용 결과를 확인해 주세요');
        const retry = btn('사용 여부 다시 조회','dv-action',()=>send('lookup',retry));
        content.append(make('p','dv-guide','연결이 끊겼어요. 다시 조회해서 사용 시각과 매장 기록을 확인해 주세요.'),retry);
      } else error.textContent='연결이 지연되고 있어요. 잠시 후 다시 조회해 주세요.';
    } finally {
      clearTimeout(timer);
      if (task===req) {
        req=null;
        button.textContent=original;
        button.disabled=false;
        keypad?.draw();
      }
    }
  }
  modal.addEventListener('keydown',e=>{
    if(!keypad || e.ctrlKey || e.altKey || e.metaKey) return;
    if (/^\d$/.test(e.key) || e.key==='Backspace') {
      e.preventDefault();
      if(!e.repeat) keypad.press(e.key==='Backspace'?'지우기':e.key);
    }
  },options);
  modal.addEventListener('close',reset,options);
  window.addEventListener('pagehide',()=>{modal.close();reset();},options);
  document.addEventListener('visibilitychange',()=>{
    if (document.hidden && keypad) {pin='';keypad.draw();}
  },options);
  function linked(){ if (location.hash==='#visit-verification') open(); }
  window.addEventListener('hashchange',linked,options);
  document.addEventListener('click',e=>{
    if (e.defaultPrevented || e.button!==0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a=e.target.closest?.('a[href]');
    if (a && a.origin===location.origin && a.pathname===location.pathname && a.hash==='#visit-verification'){
      e.preventDefault();
      open();
    }
  },options);
  if (window.udoPage) window.udoPage.ready(linked); else linked();
  window.udoPage?.dispose(()=>{life.abort();modal.close();reset();});
})();
