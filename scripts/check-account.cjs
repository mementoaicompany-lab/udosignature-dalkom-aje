// Simulate a member returning to a shopping page. No network or credentials.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {JSDOM} = require('jsdom');
const next = () => new Promise(done => setImmediate(done));

async function check(folder) {
  const read = file => fs.readFileSync(path.join(__dirname, '..', folder, file), 'utf8');
  const html = read('index.html');
  const url = html.match(/<link rel="canonical" href="([^"]+)"/)[1];
  const {window:w} = new JSDOM(html, {runScripts:'outside-only', url:url+'?private=value#basket'});
  try {
    const q = selector => w.document.querySelector(selector);
    w.HTMLDialogElement.prototype.showModal = function(){ this.open=true; };
    w.HTMLDialogElement.prototype.close = function(){ this.open=false; };
    const cart = q('[data-account-cart]');
    let opened = 0;
    const load = name => w.eval(read('../assets/'+name+'.js'));
    load('shop');
    cart.addEventListener('click', e => { e.preventDefault(); opened++; });
    const requests = [];
    w.fetch = async (target, init) => {
      requests.push([target, init.credentials, init.cache, init.referrerPolicy, init.method || 'GET']);
      return {ok:true, json:async () => ({authenticated:true,user:{displayName:'PRIVATE'}})};
    };
    const links = [...w.document.querySelectorAll('a.account-link')];
    assert(links.length >= 3);
    const orders = q('a.orders-link');
    assert.equal(orders.previousElementSibling, links[0]);
    assert.equal(orders.nextElementSibling, cart);
    assert.equal(orders.href, 'https://account.udosignature.com/orders/?returnTo='+encodeURIComponent(url));
    assert.equal(orders.getAttribute('referrerpolicy'), 'no-referrer');
    assert.equal(orders.textContent, '주문내역');
    assert.equal(links[0].textContent,'로그인');
    for (const link of links) {
      const target = new URL(link.href);
      assert.equal(target.origin, 'https://account.udosignature.com');
      assert.equal(target.searchParams.get('returnTo').split('#')[0], url);
      assert.equal(link.getAttribute('referrerpolicy'), 'no-referrer');
    }
    const script = q('script[src^="/assets/account.js?"]');
    assert(script);
    load('account');
    await next();
    assert.equal(opened, Number(folder !== 'docs/shop'));
    if (folder !== 'docs/shop') assert(q('.gift-drawer').open);
    assert(q('#shop-order').disabled);
    assert.deepEqual(requests,[['https://account.udosignature.com/api/session','include','no-store','no-referrer','GET']]);
    assert(links.every(a=>a.textContent==='내 계정'));
    assert.equal(w.localStorage.length+w.sessionStorage.length,0);
    links[0].querySelector('span').textContent='로그인';
    w.dispatchEvent(new w.Event('udo:mount'));
    assert.equal(links[0].textContent,'내 계정');
    assert.equal(orders.textContent, '주문내역');
    w.fetch = async () => { throw Error('offline'); };
    w.dispatchEvent(new w.PageTransitionEvent('pageshow',{persisted:true}));
    await next();
    assert.equal(links[0].textContent,'로그인');
    assert.equal(links[1].textContent,'로그인 · 회원가입');
    assert.equal(opened, Number(folder !== 'docs/shop'));
  } finally { w.close(); }
}
Promise.all(['docs/reservation','docs/shop'].map(check))
  .then(() => console.log('Member links, cart return, session visibility, privacy and offline fallback OK'))
  .catch(error => { console.error(error); process.exitCode=1; });
