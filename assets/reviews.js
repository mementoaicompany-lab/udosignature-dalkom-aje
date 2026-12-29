/* Guest stories never use the reservation basket or contact details. */
(() => {
  'use strict';
  const board = document.getElementById('reviews');
  if (!board) return;
  const el = key => board.querySelector('#visitor-' + key);
  const dialog = el('dialog');
  const form = board.querySelector('#dalkom-review-form');
  const fields = form.elements;
  const endpoint = 'https://feedback.udosignature.com/dalkom/reviews';
  const menus = Object.fromEntries([...fields.menu.options].map(option => [option.value,option.textContent]));
  const dates = new Intl.DateTimeFormat('ko-KR', { timeZone:'Asia/Seoul', year:'numeric', month:'long', day:'numeric' });
  const tasks = new Set();
  let disposed = false;
  let cursor = null;
  let sending = false;
  const text = (tag, value, style) => {
    const node = document.createElement(tag);
    node.textContent = value;
    if (style) node.className = style;
    return node;
  };
  window.udoPage?.dispose(() => {
    disposed = true;
    tasks.forEach(task => task.abort());
    if (dialog.open) dialog.close();
  });

  async function request(url, options = {}) {
    const task = new AbortController();
    tasks.add(task);
    const timeout = setTimeout(() => task.abort(), 12000);
    try {
      const response = await fetch(url, {
        ...options, signal:task.signal, credentials:'omit', referrerPolicy:'no-referrer', redirect:'error'
      });
      const data = await response.json();
      return {status:response.status, data};
    } finally {
      clearTimeout(timeout);
      tasks.delete(task);
    }
  }

  function card(item) {
    const entry = document.createElement('article');
    entry.tabIndex = -1;
    const header = document.createElement('div');
    const date = new Date(item.createdAt);
    const time = text('time', dates.format(date));
    time.dateTime = date.toISOString();
    const stars = text('span','★'.repeat(item.rating), 'visitor-score');
    stars.setAttribute('role','img');
    stars.setAttribute('aria-label',item.rating + '점');
    header.append(stars, text('b', item.nickname), text('span', menus[item.menu] || '기타'), time);
    entry.append(header, text('p', item.body));
    return entry;
  }

  const more = el('more'), items = el('items'), message = el('message');
  async function list(event) {
    message.textContent = '후기를 불러오고 있어요.';
    more.disabled = true;
    try {
      const url = cursor ? endpoint + '?cursor=' + encodeURIComponent(cursor) : endpoint;
      const {status,data} = await request(url);
      if (disposed) return;
      if (status !== 200) throw Error();
      const cards = data.items.map(card);
      if (!cursor) items.replaceChildren();
      items.append(...cards);
      el('summary').hidden = !data.total;
      el('average').textContent = data.total ? data.average.toFixed(1) + ' / 5' : '';
      el('count').textContent = '후기 ' + data.total.toLocaleString('ko-KR') + '개';
      message.textContent = data.total ? '' : '아직 공개된 후기가 없어요. 첫 후기를 기다리고 있어요.';
      cursor = data.nextCursor;
      more.hidden = !cursor;
      more.textContent = '후기 더 보기';
      if (event && cards.length) cards[0].focus();
    } catch {
      if (disposed) return;
      more.hidden = false;
      message.textContent = '후기를 불러오지 못했어요.';
      more.textContent = '다시 불러오기';
    } finally {
      more.disabled = false;
    }
  }
  more.addEventListener('click',list);
  list();

  if (typeof dialog.showModal !== 'function') return;
  const write = el('write'), send = el('send'), done = el('done'), error = el('error');
  write.hidden = false;
  write.addEventListener('click',() => {
    done.hidden = true;
    form.hidden = el('help').hidden = false;
    dialog.showModal();
    dialog.scrollTop = 0;
  });
  const close = () => { if (!sending) dialog.close(); };
  el('close').onclick = el('ack').onclick = close;
  dialog.addEventListener('cancel',event => { if (sending) event.preventDefault(); });
  dialog.addEventListener('close',() => { if (!disposed) write.focus({preventScroll:true}); });
  const count = () => { el('length').textContent = fields.body.value.length.toLocaleString('ko-KR') + ' / 1,000자'; };
  form.addEventListener('input',() => {
    error.textContent = '';
    count();
  });
  form.addEventListener('submit',async event => {
    event.preventDefault();
    if (sending || !form.reportValidity()) return;
    const input = {
      rating:Number(fields.rating.value), menu:fields.menu.value,
      nickname:fields.nickname.value.trim(), body:fields.body.value.trim(),
      website:fields.website.value
    };
    if (!input.nickname || input.body.length < 10) {
      error.textContent = !input.nickname ? '별명을 입력해 주세요.' : '앞뒤 공백을 빼고 10자 이상 적어 주세요.';
      (!input.nickname ? fields.nickname : fields.body).focus();
      return;
    }
    sending = true;
    const label = send.firstChild.nodeValue;
    error.textContent = '';
    send.firstChild.nodeValue = '보내는 중… ';
    el('close').disabled = true;
    for (const field of fields) field.disabled = true;
    try {
      const {status,data} = await request(endpoint, {
        method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(input)
      });
      if (disposed) return;
      if (status !== 201 || data.status !== 'pending') {
        error.textContent = data.message || '후기를 보내지 못했어요. 잠시 뒤에 다시 시도해 주세요.';
        return;
      }
      form.reset();
      count();
      form.hidden = el('help').hidden = true;
      done.hidden = false;
      dialog.scrollTop = 0;
      done.querySelector('h4').focus();
    } catch {
      if (!disposed) error.textContent = '접수 여부를 확인하지 못했어요. 연결을 확인한 뒤 다시 시도해 주세요.';
    } finally {
      sending = false;
      el('close').disabled = false;
      for (const field of fields) field.disabled = false;
      send.firstChild.nodeValue = label;
      if (!disposed && error.textContent) send.focus();
    }
  });
})();
