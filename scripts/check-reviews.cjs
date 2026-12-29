'use strict';
// In-memory guest review workflow; no network, real reviews or browser storage.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {JSDOM} = require('jsdom');
const read = name => fs.readFileSync(path.resolve(__dirname,'../docs',name),'utf8');
const wait = () => new Promise(resolve => setImmediate(resolve));
const api = 'https://feedback.udosignature.com/dalkom/reviews';
const empty = {total:0,average:null,nextCursor:null,items:[]};

async function test() {
  const {window:w} = new JSDOM(read('reviews/index.html'),{
    url:'https://dalkom-aje.udosignature.com/reviews/', runScripts:'outside-only'
  });
  try {
    const doc = w.document;
    const q = selector => { const el = doc.querySelector(selector); assert.ok(el,selector); return el; };
    const click = selector => q(selector).click();
    assert.equal(q('h2#reviews-title').textContent,'달콤아재 이용 후기');
    assert.equal(doc.querySelectorAll('h1').length,1);
    assert.equal(q('h1').id,'blog-title');
    assert.equal(doc.querySelector('#booking'),null);
    const moreLinks = Array.from(doc.querySelectorAll('.visitor-other a'));
    assert.deepEqual(moreLinks.map(a=>a.href),[
      'https://m.place.naver.com/restaurant/1497457696/review/visitor'
    ]);
    assert.ok(moreLinks.every(a=>a.target==='_blank' && a.rel.includes('noopener')));
    const form = q('#dalkom-review-form');
    const fields = form.elements;
    assert.deepEqual([...fields.menu.options].map(o=>o.value),['','peanut','hallabong','latte','other']);
    assert(q('a[href="/privacy/#guest-reviews"]'));
    assert(read('privacy/index.html').includes('id="guest-reviews"'));
    const dialog = q('#visitor-dialog');
    w.HTMLDialogElement.prototype.showModal = function(){ this.open=true; };
    w.HTMLDialogElement.prototype.close = function(){ this.open=false; this.dispatchEvent(new w.Event('close')); };
    const requests = [];
    const responses = [new Error(),{status:200,data:empty}];
    w.fetch = async (url,options) => {
      requests.push({url,options});
      const response = responses.shift();
      if(response instanceof Error) throw response;
      return {status:response.status, json: async() => response.data};
    };
    let dispose;
    w.udoPage = {dispose:fn => {dispose=fn;}};
    w.eval(read('assets/reviews.js'));
    await wait();
    assert.equal(requests[0].url,api);
    assert.equal(requests[0].options.credentials,'omit');
    assert.match(q('#visitor-message').textContent,/못했어요/);
    click('#visitor-more');
    await wait();
    assert.match(q('#visitor-message').textContent,/아직 공개된/);
    assert.equal(q('#visitor-summary').hidden,true);
    click('#visitor-write');
    assert.equal(dialog.open,true);
    click('#visitor-send');
    assert.equal(requests.length,2);
    click('#visitor-close');
    assert.equal(dialog.open,false);
    assert.equal(doc.activeElement,q('#visitor-write'));
    click('#visitor-write');
    fields.nickname.value = '도보 여행자';
    fields.body.value = '테스트 후기 문구입니다.';
    fields.body.dispatchEvent(new w.Event('input',{bubbles:true}));
    assert.match(q('#visitor-length').textContent,/^13 /);
    fields.menu.value = 'peanut';
    click('input[name=rating][value="4"]');
    click('#visitor-send');
    assert.equal(requests.length,2,'consent required');
    fields.consent.checked = true;
    responses.push({status:429,data:{message:'잠시 뒤에 다시 시도해 주세요.'}});
    click('#visitor-send');
    click('#visitor-send');
    await wait();
    assert.equal(requests.length,3,'no duplicate sends');
    assert.match(q('#visitor-error').textContent,/잠시/);
    assert.equal(form.hidden,false);
    assert.equal(fields.nickname.value,'도보 여행자');
    assert.equal(q('#visitor-send').disabled,false);
    responses.push({status:201,data:{status:'pending'}});
    click('#visitor-send');
    await wait();
    const {url,options} = requests.at(-1);
    assert.equal(url,api);
    assert.equal(options.method,'POST');
    assert.deepEqual(JSON.parse(options.body),{
      nickname:'도보 여행자',body:'테스트 후기 문구입니다.',rating:4,menu:'peanut',website:''
    });
    assert.equal(q('#visitor-done').hidden,false);
    assert.equal(form.hidden,true);
    assert.equal(fields.nickname.value,'');
    assert.equal(q('#visitor-items').textContent,'');
    click('#visitor-ack');
    click('#visitor-write');
    assert.equal(form.hidden,false);
    assert.equal(q('#visitor-done').hidden,true);
    click('#visitor-close');

    // The server is stubbed, including markup-like strings, to check text rendering.
    const sample = {id:'1',menu:'peanut',nickname:'<b>예시</b>',rating:5,body:'<img src=x>',createdAt:'2026-09-30T18:00:00Z'};
    responses.push({status:200,data:{items:[sample],total:2,average:4.5,nextCursor:'cursor?1'}});
    click('#visitor-more');
    await wait();
    assert.match(q('#visitor-items').textContent,/2026년 10월 1일/);
    assert.match(q('#visitor-items article').textContent,/우도땅콩 아이스크림/);
    assert.equal(q('#visitor-items article p').textContent,sample.body);
    assert.equal(q('#visitor-items article b').textContent,sample.nickname);
    assert.equal(doc.querySelector('#visitor-items img'),null);
    assert.match(q('#visitor-average').textContent,/4.5/);
    assert.equal(q('#visitor-more').hidden,false);
    responses.push({status:200,data:{items:[{...sample,id:'2'}],total:2,average:4.5,nextCursor:null}});
    click('#visitor-more');
    await wait();
    assert.equal(requests.at(-1).url,api+'?cursor=cursor%3F1');
    assert.equal(doc.querySelectorAll('#visitor-items article').length,2);
    assert.equal(q('#visitor-more').hidden,true);
    assert.equal(w.localStorage.length,0);
    assert.equal(w.sessionStorage.length,0);
    click('#visitor-write');
    dispose();
    assert.equal(dialog.open,false);
    assert.equal(responses.length,0);
    console.log('Review board OK · empty, retry, required consent, validation, throttling, pending, safe text, pagination, cleanup');
  } finally { w.close(); }
}
test().catch(error=>{ console.error(error);process.exitCode=1; });
