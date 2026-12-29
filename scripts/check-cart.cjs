// Optional integration check against the generated HTML, with jsdom available on NODE_PATH.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {JSDOM} = require('jsdom');
const read = rel => fs.readFileSync(path.resolve(__dirname, '..', rel), 'utf8');
const catalog = JSON.parse(read('shop-catalog.json'));
const key = 'dalkom:souvenirs:v1';
const base = 'https://dalkom-aje.udosignature.com/';
const money = n => n.toLocaleString('ko-KR') + '원';

function fixture(route, stored, blocked = false) {
  const w = new JSDOM(read('docs/' + route + (route === '404.html' ? '' : 'index.html')), {
    url: base + route, runScripts:'outside-only', pretendToBeVisual:true
  }).window;
  const d = w.document;
  if (!w.HTMLDialogElement.prototype.showModal) {
    w.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
    w.HTMLDialogElement.prototype.close = function () { this.open = false; };
  }
  const q = selector => d.querySelector(selector);
  const click = selector => {
    const button = q(selector);
    assert(button, selector);
    assert(!button.closest('[hidden]'), selector);
    assert(!button.disabled, selector);
    button.click();
  };
  const sum = (count, price) => {
    assert.equal(q('#bag-count').textContent, '총 ' + count + '개');
    assert.equal(q('#cart-count').textContent, String(count));
    assert.equal(q('#bag-price').textContent, money(price));
    assert.equal(q('#empty-bag').hidden, count > 0);
    assert.equal(q('#shop-order').disabled, true);
  };
  if (stored) w.localStorage.setItem(key, stored);
  if (blocked) Object.defineProperty(w,'localStorage',{get(){throw new Error('not available')}});
  assert.equal(q('#site-nav a').textContent, '홈');
  assert.equal(q('#site-nav a').href, base);
  assert.equal(q('.bag-link').href, base+'shop/#basket');
  assert.equal(q('.ship-heading span').textContent, '배송비 미정');
  assert.equal(q('#basket input, #basket textarea, #basket form'), null);
  w.eval(read('docs/assets/shop.js'));
  w.eval(read('docs/assets/magnet-fan.js'));
  return {w, q, click, sum};
}
function pick(id) { return '[data-pick="' + id + '"] '; }
const home = fixture('');
home.sum(0,0);
home.click(pick('cookie')+'.gift-add');
home.click(pick('cookie')+'[data-plus]');
home.click('.fan-back');
assert.equal(home.q('.magnet-fan').dataset.current,'set');
home.click(pick('set')+'.gift-add');
home.sum(3,41000);
const saved = home.w.localStorage.getItem(key);
assert.deepEqual(JSON.parse(saved), {cookie:2,set:1});
for (const link of ['.bag-link', '.shelf-bag']) {
  home.click(link); assert(home.q('.gift-drawer').open);
  home.click('#bag-close'); assert(!home.q('.gift-drawer').open);
}
home.w.close();
for (const route of ['menu/', 'story/', 'visit/', 'reviews/', 'privacy/', '404.html']) {
  const f = fixture(route,saved);f.sum(3,41000);f.w.close();
}
const f = fixture('shop/',saved);
f.sum(3,41000);
f.click('#bag-lines li:first-of-type [data-minus]');
f.sum(2,33000);
f.click('#bag-lines li:first-of-type [data-remove]');
f.sum(1,25000);
f.click('#bag-reset');
f.sum(0,0);
assert.equal(f.w.localStorage.getItem(key),null);
f.click('#bag-undo'); f.sum(1,25000);
f.click(pick('set')+'[data-minus]');f.sum(0,0);
for (const {id} of catalog) f.click(pick(id)+'.gift-add');
f.sum(catalog.length, catalog.reduce((sum,item)=>sum+item.price,0));
const previous = f.w.localStorage.getItem(key);
f.click('[data-zone="island"]');
assert.match(f.q('#shipping-note').textContent,/제주/);
assert.equal(f.w.localStorage.getItem(key),previous);
f.click('[data-zone="main"]');
assert.doesNotMatch(f.q('#shipping-note').textContent,/제주/);
f.w.localStorage.setItem(key, JSON.stringify({unknown:1,ice:'4',cookie:-1,photo:100,set:1,boat:2.4,price:0}));
f.w.dispatchEvent(new f.w.StorageEvent('storage',{key}));
f.sum(1,25000);
f.w.localStorage.setItem(key,'bad');
f.w.dispatchEvent(new f.w.Event('pageshow'));
f.sum(0,0);
f.w.close();
const denied = fixture('shop/',null,true);
denied.click(pick('resin')+'.gift-add');denied.sum(1,15000);
denied.click(pick('resin')+'[data-plus]');denied.sum(2,30000);
denied.click('#bag-reset');denied.sum(0,0);
assert.match(denied.q('#bag-storage').textContent,/사라질/);
denied.w.close();
console.log('Cart PASS: 8 pages, 9 SKUs, subtotal, receipt controls, drawer, removal/undo, storage denial, invalid lines, shipping preview and order lock');
