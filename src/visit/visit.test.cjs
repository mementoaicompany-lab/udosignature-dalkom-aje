const {test}=require('node:test');
const assert=require('node:assert/strict');
const {nowKst,benefits,firstAdvance,dayAt,exampleBill}=require('./visit.js');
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
test('store price uses the first usable discount, independent of deposit',()=>{
  const advance=benefits(dayAt(day,1),now('23:59:59'),cfg);
  assert.deepEqual(exampleBill(6500,advance),{name:'얼리타임',rate:20,due:5200});
  assert.deepEqual(exampleBill(6500,today('09:00:00')),{name:'일반 시간',rate:10,due:5850});
  assert.deepEqual(exampleBill(6500,today('13:00:00')),{name:'레이트타임',rate:15,due:5525});
  assert.equal(exampleBill(500,today('08:00:00')).due,425);
  assert.equal(exampleBill(6500,today('14:30:00')),null);
  assert.equal(exampleBill(undefined,advance),null);
});
test('departure cancellation, shop closure and past days',()=>{
  assert.match(today('09:00:00',{...cfg,closures:[{date:day,reason:'결항'}]}).error,/결항/);
  assert.match(today('09:00:00',{...cfg,closures:[{date:day}]}).error,/휴무/);
  assert.ok(benefits(dayAt(day,-1),now('09:00:00'),cfg).error);
});
test('first advance date skips closures even across a year boundary',()=>{
  assert.equal(firstAdvance(day,[]),'2026-12-30');
  assert.equal(firstAdvance(day,[{date:'2026-12-31'},{date:'2026-12-30'}]),'2027-01-01');
});
test('future visit becomes same-day at Korean midnight and the clock clips the first eligible slot',()=>{
  const next=dayAt(day,1);
  const initial=benefits(next,now('23:59:59'),cfg);
  assert.equal(initial.base,policy.advance);
  const changed=benefits(next,{day:next,minute:0},cfg);
  assert.equal(changed.base,policy.sameDay);
  const afternoon=today('13:37:00');
  assert.equal(afternoon.earliest,15*60+37);
  assert.equal(afternoon.slots.find(slot=>slot.available).start,afternoon.earliest);
});
