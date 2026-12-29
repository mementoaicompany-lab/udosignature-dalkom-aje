const {test}=require('node:test');
const assert=require('node:assert/strict');
const {nowKst,benefits,totals,dayAt}=require('./visit.js');
const {hours,visitPolicy:policy}=require('../../site.config.json');
const cfg={hours,policy,closures:[]};
const now=hhmmss=>nowKst(Date.parse('2026-12-29T'+hhmmss+'+09:00'));
const day='2026-12-29';
const today=(time,config=cfg)=>benefits(day,now(time),config);
const rates=quote=>quote.slots.filter(s=>s.available).map(s=>s.rate);
test('Asia/Seoul midnight and month changes',()=>{
  assert.equal(nowKst(Date.parse('2026-12-28T15:00:00Z')).day,day);
  assert.equal(dayAt('2026-12-31',1),'2027-01-01');
  assert.equal(dayAt('2028-02-28',1),'2028-02-29');
});
test('advance, morning cutoff and late cutoff',()=>{
  const q=benefits(dayAt(day,1),now('23:59:59'),cfg);
  assert.deepEqual(rates(q),[20,15,20]);
  assert.deepEqual(q.slots.map(s=>[s.start,s.end]),[[540,660],[660,900],[900,990]]);
});
test('same day two-hour window and limits',()=>{
  assert.equal(today('06:01:00').earliest,540);
  assert.deepEqual(rates(today('08:59:59')),[15,10,15]);
  assert.deepEqual(rates(today('09:00:00')),[10,15]);
  assert.deepEqual(rates(today('12:59:59')),[10,15]);
  assert.deepEqual(rates(today('13:00:00')),[15]);
  assert.deepEqual(rates(today('14:29:59')),[15]);
  assert.ok(today('14:30:00').error);
  assert.ok(today('15:00:00',{...cfg,hours:'09:00–17:00'}).error);
  assert.ok(today('23:59:59').error);
});
test('departure cancellation, shop closure and past days',()=>{
  assert.match(today('09:00:00',{...cfg,closures:[{date:day,reason:'결항'}]}).error,/결항/);
  assert.match(today('09:00:00',{...cfg,closures:[{date:day}]}).error,/휴무/);
  assert.ok(benefits(dayAt(day,-1),now('09:00:00'),cfg).error);
});
test('round once, deduct deposit once, no negative due',()=>{
  assert.equal(totals(10000,20,1000).due,7000);
  assert.equal(totals(10000,15,1000).due,7500);
  assert.equal(totals(6500,20,1000).due,4200);
  assert.equal(totals(12345,15,1000).discount,1851);
  assert.equal(totals(0,15,1000).due,null);
});
