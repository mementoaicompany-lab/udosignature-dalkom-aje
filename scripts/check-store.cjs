// Published routes and film behaviour. Keep these checks independent of the user's network.
const {JSDOM}=require('jsdom');
const fs=require('node:fs'),assert=require('node:assert/strict');
const read=name=>fs.readFileSync(__dirname+'/../docs/'+name,'utf8');

function checkPreview(w) {
  const d=w.document, q=s=>d.querySelector(s);
  const rates=()=>[...d.querySelectorAll('#vp-result .vp-slots strong')].map(el=>el.textContent);
  const at=time=>{w.Date.now=()=>Date.parse('2026-12-29T'+time+':00+09:00')};
  at('08:00');
  const dialog=q('#vp-dialog');
  if (!dialog.showModal) {
    dialog.showModal=()=>{dialog.open=true};
    dialog.close=()=>{dialog.open=false};
  }
  w.eval(read('assets/visit.js'));
  const action=q('#vp-check');
  assert(!q('.vp-ticket img,.vp-book form,#vp-dialog form'));
  assert.equal(action.textContent.trim(),'예약 내용 미리보기');
  assert(!action.hidden && !q('#vp-terms').hidden);
  assert.match(q('.vp-flow').textContent,/1,000원 결제.*휴대폰 할인권 제시.*사장님이 인증.*매장에서 결제.*다음 날 0시 전.*예약금 취소 요청/s);
  assert.match(q('.vp-intro').textContent,/전날 24:00 마감.*한국 시간.*1,000원 결제 승인/);
  assert.match(q('.vp-rates').textContent,/기본 15% 할인.*총 20% 할인/s);
  assert.match(q('.vp-rules').textContent,/사장님이 매장 인증번호 4자리를 직접 입력.*당일 예약은 불가.*다른 할인과 함께 쓸 수 없어요/s);
  assert.doesNotMatch(q('#visit-pass').textContent,/쓸 때 자동|사용 즉시|직접 취소할 수/);
  assert(!q('[data-quick="0"]'));
  assert(q('[aria-current="date"]').disabled);
  assert.match(q('#vp-result').textContent,/12월 29일.*24:00/);
  const checkTerms=parent=>{
    assert.match(q(parent+' .vp-refund').textContent,/예약금 1,000원은 100% 환불/);
    assert.match(q(parent).textContent,/쓰지 않아도.*12월 31일.*0시 전까지.*전액 취소를 요청.*결제수단에 따라/s);
    assert.doesNotMatch(q(parent).textContent,/차감|빼고|빼 드려요/);
    assert(!q(parent+' .vp-example').hidden);
    assert.equal(q(parent+' .vp-price').textContent,'6,500원');
    const texts=selector=>[...d.querySelectorAll(parent+' '+selector)].map(el=>el.textContent);
    assert.deepEqual(texts('.vp-saving'),['15% 할인','20% 할인']);
    assert.deepEqual(texts('.vp-pay'),['5,525원','5,200원']);
  };
  checkTerms('#vp-terms');
  assert.match(q('#vp-preview').textContent,/미리보기/);
  assert.deepEqual(rates(),['20%','15%','20%']);
  action.click();
  assert(dialog.open && q('.vp-disabled').disabled);
  assert.match(q('#vp-summary').textContent,/12월 30일.*사장님이 매장 인증번호 4자리/s);
  checkTerms('#vp-summary');
  q('.vp-x').click();
  assert(!dialog.open);
  q('[data-quick="2"]').click();
  assert.match(q('#vp-result').textContent,/12월 31일.*12월 30일.*24:00/);
  assert.match(q('.vp-refund-date').textContent,/1월 1일.*0시 전까지/);
  at('23:59');
  q('[data-quick="1"]').click();
  action.click();
  assert.match(q('#vp-summary').textContent,/12월 30일.*12월 29일.*24:00/);
  checkTerms('#vp-summary');
  w.Date.now=()=>Date.parse('2026-12-29T15:00:00Z');
  w.dispatchEvent(new w.Event('pageshow'));
  assert(!q('#vp-summary .vp-example') && q('.vp-disabled').hidden);
  assert.match(q('#vp-summary').textContent,/마감.*당일/);
  assert(q('[data-day="2026-12-30"]').disabled);
  assert(!q('#vp-grid [aria-pressed=true]'));
  q('.vp-x').click();
  assert(action.hidden && q('#vp-terms').hidden && !q('#vp-reset').hidden);
  q('[data-quick="1"]').click();
  assert(!action.hidden);
  assert.match(q('#vp-result').textContent,/12월 31일/);
  assert.deepEqual(rates(),['20%','15%','20%']);
}

for (const route of ['','menu/','story/','shop/','reservation/','visit/','reviews/']) {
  const w=new JSDOM(read(route+'index.html'),{runScripts:'outside-only'}).window;
  const d=w.document, q=s=>d.querySelector(s);
  assert.doesNotMatch(d.documentElement.outerHTML,/AI(?:로)?\s*연출|연출 이미지/);
  assert.doesNotMatch(q('#main').textContent,/소품\s*더\s*보기|당일권|당일 구매|10~15%|2시간 후/);
  assert.equal(d.querySelectorAll('.directions').length,1);
  assert.equal(q('#directions-address').textContent,'제주시 우도면 우도해안길 810');
  assert.equal(q('.directions a').href,'https://map.naver.com/p/entry/place/1497457696');
  assert(q('.directions [data-copy="directions-address"]'));
  assert(!q('footer a[href*="blog.naver.com"]'));
  if (route==='visit/') {
    assert.equal(q('#shore-scenes .here img').getAttribute('src'),'/assets/shore-front.webp');
    assert.equal(d.querySelectorAll('.shore-index button').length,4);
    assert.deepEqual([...d.querySelectorAll('#shore-scenes video')].map(v=>v.dataset.film),['/assets/shore-deck.mp4','/assets/shore-window.mp4']);
  }
  assert.deepEqual([...d.querySelectorAll('#site-nav a')].map(n=>n.getAttribute('href')),['/','/reservation/#visit-pass','/shop/','/visit/','/reviews/']);
  assert.equal(d.querySelectorAll('#site-nav [aria-current]').length,1);
  assert(q('.pass-spark').textContent.includes('20%'));
  assert.match(q('#site-nav a[href="/shop/"]').textContent,/매장|오프라인/);
  if (route==='menu/' || route==='reservation/') {
    assert(!q('.jump,#more,.menu-pass,.share-taste,[data-share-taste]'));
    assert(!q('.menu-note,.vp-rules a[href="#prices"]'));
    assert.doesNotMatch(q('#main').textContent,/메뉴와 가격은 방문 당일|대표 메뉴와 가격 보기/);
    assert.equal(d.querySelectorAll('#prices .price-motion[aria-controls="menu"]').length,1);
    assert.equal(d.querySelectorAll('#menu video').length,3);
    for (const id of ['peanut','hallabong','latte']) {
      const clip=q('#'+id+' figure img + video[muted][playsinline][loop][preload="none"]:not([src])');
      assert.equal(clip.dataset.film,'/assets/price-'+id+'.mp4');
      assert.equal(clip.parentElement.querySelector('figcaption'),null);
    }
    assert.match(q('#latte .season').textContent,/겨울 한정/);
  }
  for(const asset of ['script[src^="/assets/verify.js?v="][defer]','link[href^="/assets/verify.css?v="]','#visit-verification']){
    assert.equal(d.querySelectorAll(asset).length,Number(route==='reservation/'),route+' '+asset);
  }
  if (route==='reservation/') {
    assert(q('#visit-pass').compareDocumentPosition(q('#prices'))&4);
    checkPreview(w);
    assert(!d.body.textContent.includes('매장에서 얼마나 낼까요'));
    assert(!d.body.textContent.includes('이미 낸 예약금'));
  } else {
    const offer=q('.pass-strip').textContent.replace(/\s+/g,'');
    for(const detail of ['전날24:00마감', '20%', '1,000원', '100%', '환불', '아이스크림', '음료']) {
      assert(offer.includes(detail),route+' offer missing '+detail);
    }
    assert.match(offer,/미방문|방문하지않아도|안오셔도|못오셔도/);
    assert.match(q('.pass-date a[href="/reservation/#visit-pass"]').textContent,/혜택 미리보기/);
    assert.match(q('.pass-date a[href="/reservation/#visit-verification"]').textContent,/할인권 사용/);
    assert.match(offer,/예약준비중.*휴대폰.*사장님/);
  }
  if(route==='shop/')assert(!q('.shop-note,#questions,.shop-info p'));
  if(!route){
    assert(!q('#questions,.come,.visit-line,.keepsake-pair,.keepsake-compare,.aje-next,.aje-sign a[href="/story/"]'));
    assert.doesNotMatch(q('#main').textContent,/해변에서 만나요|달콤아재 이야기 더 읽기|방문일별 할인 미리보기/);
    const v=q('#film video');
    assert(q('.pass-strip').compareDocumentPosition(v)&4);
    assert(v.compareDocumentPosition(q('.sundae'))&4);
    assert(q('.sundae').compareDocumentPosition(q('#brand-story'))&4);
    let cb,dispose;
    w.matchMedia=()=>({matches:false});
    w.IntersectionObserver=class {constructor(f){cb=f}observe(){}disconnect(){}};
    w.udoPage={dispose:f=>{dispose=f}};
    let paused=true;
    Object.defineProperty(d,'hidden',{value:false});
    Object.defineProperty(v,'paused',{get:()=>paused});
    v.play=async()=>{paused=false};v.pause=()=>{paused=true};v.load=()=>{};
    w.eval(read('assets/reel.js'));
    const visible=isIntersecting=>cb([{isIntersecting}]);
    visible(true);assert(!v.paused&&v.muted&&v.loop);
    visible(false);assert(v.paused);visible(true);assert(!v.paused);
    q('.reel-toggle').click();visible(false);visible(true);assert(v.paused);
    dispose();assert(!v.hasAttribute('src'));
  }
  w.close();
}
console.log('Storefront · 7 routes, shop badge, offer, visit preview, checkout lock, autoplay and pause OK');
