// Exercise the built phone flow with synthetic identities and a local transport.
'use strict';
const {JSDOM}=require('jsdom');
const fs=require('node:fs'), assert=require('node:assert/strict');
const read=name=>fs.readFileSync(__dirname+'/../docs/'+name,'utf8');
const done=()=>new Promise(resolve=>setImmediate(resolve));
const ref='AJ-20270102-ABC123', phone='01000000000';
const ready={ref,day:'2027-01-02',state:'ready'};
const used={...ready,state:'used',rate:15,usedAt:'2027-01-02T02:00:00.000Z'};
async function verify() {
  const {window:w}=new JSDOM(read('reservation/index.html'),{
    runScripts:'outside-only', url:'https://dalkom-aje.udosignature.com/reservation/#visit-verification'
  });
  try {
    const q=s=>w.document.querySelector('#visit-verification '+s);
    const dialog=w.HTMLDialogElement.prototype;
    dialog.showModal=function(){this.open=true;};
    dialog.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'));};
    const requests=[];
    let reply;
    w.fetch=async(url,opts)=>{
      requests.push({url,...opts,body:JSON.parse(opts.body)});
      if (!reply) throw new Error('Simulated network failure');
      return {ok:reply.ok,status:reply.ok?200:reply.status,json:async()=>reply};
    };
    w.eval(read('assets/visit.js'));
    w.eval(read('assets/verify.js'));
    assert(q('dialog').open);
    assert.equal(q('form a').getAttribute('href'),'/privacy/#visit-discount');
    assert.match(read('privacy/index.html'),/id="visit-discount"/);
    assert.equal(requests.length,0);
    const lookup=async visit=>{
      if(!q('dialog').open)q('.dv-open').click();
      q('input[type="text"]').value=ref;
      q('input[type="tel"]').value='010-0000-0000';
      reply={ok:true,visit};
      q('form button').click();
      await done();
      assert.deepEqual(requests.at(-1).body,{action:'lookup',ref,phone});
    };
    const digits=()=>{
      const keys=q('.dv-keys').querySelectorAll('button');
      assert(q('.dv-action').disabled);
      for (const i of [2,1,0,3]) keys[i].click();
      assert.equal(q('.dv-dots').querySelectorAll('.full').length,4);
      assert.doesNotMatch(q('dialog').textContent,/3214/);
      assert(!q('.dv-action').disabled);
    };
    const close=()=>{
      q('.dv-close').click();
      assert(!q('dialog').open);
      assert.equal(q('.dv-content').textContent,'');
      assert(!q('input')&&!q('.dv-dots'));
    };
    for(const state of ['waiting','unused','cancelled','unavailable','used']){
      await lookup(state==='used'?used:{...ready,state,open:'09:00',close:'16:30',reason:'당일 예약은 할인 불가'});
      assert(!q('.dv-keys')&&!q('.dv-ok'));
      if(state==='used') assert.match(q('.dv-receipt').textContent,/중복 사용 불가/);
      if(state==='unavailable') assert.match(q('.dv-receipt').textContent,/당일 예약은 할인 불가/);
      close();
    }
    for (const rate of [15,20]) {
      await lookup(ready);
      digits();
      reply={ok:false,status:403,error:'매장 번호를 다시 확인해 주세요.'};
      q('.dv-action').click();
      await done();
      assert.match(q('.dv-error').textContent,/다시 확인/);
      assert.equal(q('.dv-dots').querySelectorAll('.full').length,0);
      assert(!q('.dv-ok'));
      digits();
      const start=requests.length;
      reply={ok:true,redeemed:true,visit:{...used,rate,usedAt:rate===15?used.usedAt:'2027-01-02T06:00:00Z'}};
      q('.dv-action').click();
      q('.dv-action').click();
      await done();
      assert.equal(requests.length,start+1);
      assert.deepEqual(requests.at(-1).body,{action:'redeem',ref,phone,pin:'3214'});
      assert.equal(q('.dv-ok strong').textContent,rate+'% 할인');
      assert(q('.dv-ok').textContent.includes(rate===15?'11:00:00':'15:00:00'));
      assert.match(q('.dv-pos').textContent,/아이스크림·음료/);
      assert(!q('.dv-keys'));
      close();
    }
    await lookup(ready);
    digits();
    reply=null;
    q('.dv-action').click();
    await done();
    assert(!q('.dv-ok')&&!q('.dv-keys'));
    assert.match(q('.dv-content').textContent,/다시 조회/);
    reply={ok:true,visit:used};
    q('.dv-action').click();
    await done();
    assert.equal(requests.at(-1).body.action,'lookup');
    assert(!q('.dv-ok')&&!q('.dv-keys'));
    assert.match(q('.dv-receipt').textContent,/중복 사용 불가/);
    close();
    for(const req of requests){
      assert.equal(req.url,'https://ops.udosignature.com/desk/visit-pass');
      assert.equal(req.method,'POST');
      assert.equal(req.credentials,'omit');
      assert.equal(req.cache,'no-store');
      assert.equal(req.referrerPolicy,'no-referrer');
      assert.equal(req.redirect,'error');
    }
    assert.equal(w.localStorage.length+w.sessionStorage.length,0);
    console.log('Visit verification · dedicated endpoint, 15%/20%, wrong code, duplicate, ineligible and uncertain result OK');
  } finally {w.close();}
}
verify().catch(e=>{console.error(e);process.exitCode=1;});
