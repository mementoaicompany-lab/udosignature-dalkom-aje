(() => {
  const feed = document.querySelector('.blog-feed');
  if (!feed) return;
  const list = feed.querySelector('ul');
  const first = list.firstElementChild.cloneNode(true);
  const more = feed.querySelector('.blog-more');
  const field = feed.querySelector('input');
  const status = feed.querySelector('.blog-status');
  const total = Number(feed.dataset.total);
  const initial = list.childElementCount;
  let archive, pending, matches;
  const normalize = text => text.normalize('NFC').toLowerCase().replace(/\s+/g, '');
  const label = size => {
    more.hidden = list.childElementCount >= size;
    more.querySelector('span').textContent = list.childElementCount + ' / ' + size;
  };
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
        archive = rows;
        matches = rows;
        status.textContent = '';
        return rows;
      }).catch(() => {
        pending = null;
        status.textContent = '목록을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.';
      });
    return pending;
  }
  function append(count, focus) {
    const start = list.childElementCount;
    const next = document.createDocumentFragment();
    for (const [slug, title, author, day] of matches.slice(start, start+count)) {
      const row = first.cloneNode(true);
      const link = row.querySelector('a');
      link.href = 'https://blog.naver.com/' + slug;
      link.querySelector('b').textContent = title;
      link.querySelector('span').textContent = author;
      const date = link.querySelector('time');
      date.dateTime = day;
      date.textContent = day.replaceAll('-', '.');
      next.append(row);
    }
    list.append(next);
    label(matches.length);
    if (focus) list.children[start]?.firstElementChild.focus({preventScroll:true});
  }
  field.closest('label').hidden = false;
  label(total);
  field.addEventListener('input', async () => {
    if (!archive && !(await load())) return;
    const query = normalize(field.value);
    matches = query ? archive.filter(([,title,author]) => normalize(title+' '+author).includes(query)) : archive;
    list.replaceChildren();
    append(initial, false);
    status.textContent = query ? (matches.length ? '검색 결과 '+matches.length+'편' : '검색 결과가 없어요. 다른 단어로 찾아보세요.') : '';
  });
  more.addEventListener('click', async () => {
    more.disabled = true;
    if (archive || await load()) append(20, true);
    more.disabled = false;
  });
})();
