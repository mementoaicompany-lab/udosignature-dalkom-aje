/* A local shopping bag, isolated to this shop. No network, personal data or checkout. */
(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const bag = byId('basket');
  if (!bag) return;
  const catalog = JSON.parse(byId('gift-catalog').textContent);
  const storageKey = 'dalkom:souvenirs:v1';
  const lines = byId('bag-lines');
  const reset = byId('bag-reset'), undo = byId('bag-undo');
  const jump = byId('bag-jump'), badge = byId('cart-count');
  const drawer = bag.closest('dialog'), basketLink = document.querySelector('.bag-link');
  const toast = document.querySelector('.gift-toast');
  const shelf = document.querySelector('.shelf-bag');
  const hint = byId('bag-storage');
  const standardHint = hint.textContent;
  const money = n => n.toLocaleString('ko-KR') + '원';
  const maximum = 99;
  const views = new Map();
  let previous, timer, localOnly = false, quantities = {};

  // Never trust IDs, prices or labels from storage. Recover from bad data or
  // unavailable storage without losing the current in-page shopping bag.
  function read() {
    if (localOnly) return;
    let raw;
    try {
      raw = window.localStorage.getItem(storageKey);
    } catch {
      localOnly = true;
      return;
    }
    let saved;
    try { saved = JSON.parse(raw); } catch { saved = null; }
    quantities = {};
    for (const {id} of catalog) {
      const n = saved?.[id];
      if (Number.isInteger(n) && n > 0 && n <= maximum) quantities[id] = n;
    }
  }

  function save() {
    if (localOnly) return;
    try {
      if (Object.keys(quantities).length) window.localStorage.setItem(storageKey, JSON.stringify(quantities));
      else window.localStorage.removeItem(storageKey);
    } catch { localOnly = true; }
  }

  function message(text) {
    clearTimeout(timer);
    toast.textContent = text;
    toast.classList.add('visible');
    timer = setTimeout(() => toast.classList.remove('visible'), 2200);
  }

  function change(item, delta, source) {
    read(); // Also see a newer write from another tab.
    const n = Math.max(0, Math.min(maximum, (quantities[item.id] || 0) + delta));
    if (n) quantities[item.id] = n;
    else delete quantities[item.id];
    previous = null;
    save();
    draw();
    const {line} = views.get(item.id);
    const picker = source.closest(".gift-picker");
    const inBag = line.contains(source);
    if (inBag && !n) {
      const next = lines.querySelector('li:not([hidden]) [data-minus]');
      (next || byId('more-gifts')).focus({preventScroll:true});
    } else if (!inBag) {
      if (!n) picker.querySelector('.gift-add').focus({preventScroll:true});
      else if (source.classList.contains('gift-add') || source.disabled) {
        picker.querySelector(n === maximum ? '[data-minus]' : '[data-plus]').focus({preventScroll:true});
      }
    } else if (source.disabled) line.querySelector('[data-minus]').focus({preventScroll:true});
    const text = n ? item.name + ' ' + n + '개' : item.name + ' 삭제';
    if (!drawer?.open) message(text);
  }

  function bind(root, item) {
    const name = (root.matches('li') ? '장바구니 ' : '') + item.name;
    const minus = root.querySelector('[data-minus]'), plus = root.querySelector('[data-plus]');
    const remove = root.querySelector('[data-remove]');
    const add = root.querySelector('.gift-add');
    plus.setAttribute('aria-label', name + ' 하나 담기');
    minus.setAttribute('aria-label', name + ' 하나 빼기');
    root.querySelector('.stepper').setAttribute('aria-label', name + ' 수량');
    minus.onclick = () => change(item, -1, minus);
    plus.onclick = () => change(item, 1, plus);
    if (add) add.onclick = () => change(item, 1, add);
    if (remove) {
      remove.setAttribute('aria-label', name + ' 삭제');
      remove.onclick = () => change(item, -maximum, remove);
    }
  }

  for (const item of catalog) {
    const {id, name} = item;
    const pickers = [...document.querySelectorAll('[data-pick="' + id + '"],[data-fan-pick="' + id + '"]')];
    const line = byId('gift-line').content.firstElementChild.cloneNode(true);
    const link = line.querySelector('a');
    link.href = '/shop/#magnet-' + id;
    link.querySelector('span').textContent = name;
    lines.appendChild(line);
    views.set(id, {line, pickers});
    bind(line, item);
    for (const picker of pickers) {
      bind(picker, item);
      picker.hidden = false;
    }
  }

  function draw() {
    let total = 0, count = 0;
    for (const {id, price} of catalog) {
      const qty = quantities[id] || 0;
      const {line, pickers} = views.get(id);
      line.hidden = !qty;
      if (qty) {
        const image = line.querySelector('img');
        if (!image.hasAttribute('src')) image.src = '/assets/magnets/' + id + '.jpg';
        line.querySelector('b').textContent = money(qty * price);
      }
      for (const picker of pickers) {
        picker.querySelector('.gift-add').hidden = !!qty;
        picker.querySelector('.stepper').hidden = !qty;
      }
      for (const row of [line, ...pickers]) {
        row.querySelector('[data-count]').textContent = qty;
        row.querySelector('[data-plus]').disabled = qty === maximum;
      }
      count += qty;
      total += price * qty;
    }
    badge.textContent = count;
    badge.hidden = false;
    basketLink.setAttribute('aria-label', '장바구니 ' + count + '개');
    byId('bag-count').textContent = '총 ' + count + '개';
    byId('bag-price').textContent = money(total);
    byId('empty-bag').hidden = !!count;
    reset.hidden = !count;
    undo.hidden = !previous;
    hint.textContent = localOnly ? '이 브라우저에서는 페이지를 나가면 담은 소품이 사라질 수 있어요. 주문과 결제는 진행되지 않아요.' : standardHint;
    if (shelf) {
      shelf.hidden = !count;
      shelf.querySelector('span').textContent = count + '개';
    }
    if (jump) {
      jump.querySelector('strong').textContent = count + '개 · ' + money(total);
      jump.hidden = !count;
    }
  }

  reset.onclick = () => {
    read();
    previous = quantities;
    quantities = {};
    save(); draw();
    undo.focus({preventScroll:true});
  };
  undo.onclick = () => {
    quantities = previous;
    previous = null;
    save(); draw();
    reset.focus({preventScroll:true});
  };
  function sync() {
    previous = null;
    read(); draw();
  }
  const events = {signal: window.udoPage?.signal};
  window.addEventListener('storage', event => {
    if (!localOnly && (event.key === storageKey || !event.key)) sync();
  }, events);
  window.addEventListener('pageshow', sync, events);
  window.udoPage?.dispose(() => {
    clearTimeout(timer);
    if (drawer?.open) drawer.close();
  });
  sync();

  if (drawer && drawer.showModal) {
    const close = byId('bag-close');
    close.hidden = false;
    close.onclick = () => drawer.close();
    for (const link of [basketLink, shelf].filter(Boolean)) {
      link.setAttribute('aria-haspopup', 'dialog');
      link.addEventListener('click', event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button) return;
        event.preventDefault();
        drawer.showModal();
        drawer.scrollTop = 0;
        close.focus({preventScroll:true});
      });
    }
    drawer.addEventListener('click', event => {
      if (event.target !== drawer) return;
      const r = drawer.getBoundingClientRect();
      if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) drawer.close();
    });
  }
  const zones = bag.querySelector('.ship-zones');
  zones.hidden = false;
  for (const button of zones.querySelectorAll('button')) {
    button.onclick = () => {
      for (const other of zones.querySelectorAll('button')) other.setAttribute('aria-pressed', String(other === button));
      byId('shipping-note').textContent = button.dataset.zone === 'main'
        ? '배송비와 발송일은 판매 시작 전에 안내할게요.'
        : '제주·도서산간은 배송 가능 지역과 추가 운임이 아직 정해지지 않았어요.';
    };
  }
  if (jump && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => jump.classList.toggle('at-basket', entry.isIntersecting));
    observer.observe(bag);
    window.udoPage?.dispose(() => observer.disconnect());
  }
})();
