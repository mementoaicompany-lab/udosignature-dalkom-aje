/* Local preview only. No order submission, storage, or personal details. */
(() => {
  const basket = document.getElementById('basket');
  if (!basket) return;
  const lines = document.getElementById('bag-lines');
  const reset = document.getElementById('bag-reset');
  const jump = document.getElementById('bag-jump');
  const empty = document.getElementById('empty-bag');
  const money = n => n.toLocaleString('ko-KR') + '원';
  const products = Array.from(document.querySelectorAll('[data-magnet]'), card => {
    const minus = card.querySelector('[data-minus]');
    const plus = card.querySelector('[data-plus]');
    const qty = card.querySelector('[data-count]');
    const line = document.createElement('li');
    const link = document.createElement('a');
    link.href = '#' + card.id;
    const value = document.createElement('b');
    line.append(link, value);
    line.hidden = true;
    lines.appendChild(line);
    const product = {
      name:card.querySelector('h2').textContent, price:Number(card.dataset.price),
      count:0, line, link, value, minus, plus, qty
    };
    minus.addEventListener('click', () => {
      if (product.count > 0) product.count--;
      update();
      if (!product.count) plus.focus({preventScroll:true});
    });
    plus.addEventListener('click', () => {
      product.count++;
      update();
    });
    card.querySelector('.stepper').hidden = false;
    return product;
  });
  function update() {
    let count = 0, sum = 0;
    for (const product of products) {
      const {name, price, line, link, value, minus, qty, count:n} = product;
      qty.textContent = n;
      minus.disabled = !n;
      line.hidden = !n;
      link.textContent = name + ' × ' + n;
      value.textContent = money(n * price);
      count += n;
      sum += n * price;
    }
    document.getElementById('bag-count').textContent = '총 ' + count + '개';
    document.getElementById('bag-price').textContent = money(sum);
    jump.querySelector('strong').textContent = count + '개 · ' + money(sum);
    jump.hidden = reset.hidden = !count;
    empty.hidden = !!count;
  }
  reset.addEventListener('click', () => {
    for (const product of products) product.count = 0;
    update();
    basket.focus();
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      jump.classList.toggle('at-basket', entry.isIntersecting);
    }).observe(basket);
  }
  update();
})();
