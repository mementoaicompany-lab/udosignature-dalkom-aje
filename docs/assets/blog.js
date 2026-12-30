(() => {
  const feed = document.querySelector('.blog-feed');
  if (!feed) return;
  const list = feed.querySelector('ul');
  const first = list.firstElementChild.cloneNode(true);
  const pages = feed.querySelector('.blog-pages');
  const prev = pages.querySelector('.blog-prev');
  const next = pages.querySelector('.blog-next');
  const number = pages.querySelector('.blog-page');
  const field = feed.querySelector('input');
  const status = feed.querySelector('.blog-status');
  const total = Number(feed.dataset.total);
  const size = list.childElementCount;
  let pending, page = 1;
  let request = 0;
  const normalize = text => text.normalize('NFC').toLowerCase().replace(/\s+/g, '');
  function label(count) {
    const last = Math.ceil(count / size);
    pages.hidden = last <= 1;
    prev.disabled = page <= 1;
    next.disabled = page >= last;
    number.textContent = last ? page + ' / ' + last : '';
  }
  // Only same-site metadata is fetched. A reader opens the original on Naver.
  function load() {
    if (!pending) pending = fetch(feed.dataset.archive, {mode:'same-origin'})
      .then(response => {
        if (!response.ok) throw Error();
        return response.json();
      })
      .then(rows => {
        if (!Array.isArray(rows) || rows.length !== total ||
            !rows.every(row => Array.isArray(row) && row.length === 4 &&
              row.every(cell => typeof cell === 'string') &&
              /^[\w][\w.-]{0,60}\/\d{8,14}$/.test(row[0]) &&
              /^\d{4}-\d{2}-\d{2}$/.test(row[3]))) throw Error();
        return rows;
      }).catch(() => {
        pending = null;
        status.textContent = '목록을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.';
      });
    return pending;
  }
  async function show(target) {
    const id = ++request;
    list.setAttribute('aria-busy', 'true');
    const archive = await load();
    if (id !== request) return;
    list.removeAttribute('aria-busy');
    if (!archive) return;
    const query = normalize(field.value);
    const matches = query ? archive.filter(([,title,author]) => normalize(title+' '+author).includes(query)) : archive;
    page = Math.max(1, Math.min(target, Math.ceil(matches.length / size)));
    const start = (page - 1) * size;
    const fragment = document.createDocumentFragment();
    for (const [slug, title, author, day] of matches.slice(start, start + size)) {
      const row = first.cloneNode(true);
      const link = row.querySelector('a');
      link.href = 'https://blog.naver.com/' + slug;
      link.querySelector('b').textContent = title;
      link.querySelector('span').textContent = author;
      const date = link.querySelector('time');
      date.dateTime = day;
      date.textContent = day.replaceAll('-', '.');
      fragment.append(row);
    }
    list.replaceChildren(fragment);
    label(matches.length);
    status.textContent = query ? (matches.length ? '검색 결과 '+matches.length+'편' : '검색 결과가 없어요. 다른 단어로 찾아보세요.') : '';
  }
  field.closest('label').hidden = false;
  label(total);
  field.addEventListener('input', () => show(1));
  prev.addEventListener('click', () => show(page - 1));
  next.addEventListener('click', () => show(page + 1));
})();
