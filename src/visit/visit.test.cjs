const {test}=require('node:test');
const assert=require('node:assert/strict');
const {nowKst,benefits,firstAdvance,dayAt,exampleBills}=require('./visit.js');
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
test('same-day reservations are closed from midnight regardless of opening hours',()=>{
  for(const t of ['00:00:00','06:01:00','08:59:59','09:00:00','12:59:59','13:00:00','15:00:00','23:59:59']){
    const q=today(t,{...cfg,hours:'09:00–17:00'});
    assert.match(q.error,/당일/);
    assert.equal(q.slots,undefined);
  }
});
test('store prices show each available rate once, independent of deposit',()=>{
  const advance=benefits(dayAt(day,1),now('23:59:59'),cfg);
  assert.deepEqual(exampleBills(6500,advance),[{rate:15,due:5525},{rate:20,due:5200}]);
  const midday=benefits(dayAt(day,1),now('12:00:00'),{...cfg,hours:'11:00–14:00'});
  assert.deepEqual(exampleBills(6500,midday),[{rate:15,due:5525}]);
  assert.deepEqual(exampleBills(500,midday),[{rate:15,due:425}]);
  assert.deepEqual(exampleBills(6500,today('14:30:00')),[]);
  assert.deepEqual(exampleBills(undefined,advance),[]);
});
test('departure cancellation, shop closure and past days',()=>{
  assert.match(benefits(dayAt(day,1),now('09:00:00'),{...cfg,closures:[{date:dayAt(day,1),reason:'결항'}]}).error,/결항/);
  assert.match(benefits(dayAt(day,1),now('09:00:00'),{...cfg,closures:[{date:dayAt(day,1)}]}).error,/휴무/);
  assert.ok(benefits(dayAt(day,-1),now('09:00:00'),cfg).error);
});
test('first advance date skips closures even across a year boundary',()=>{
  assert.equal(firstAdvance(day,[]),'2026-12-30');
  assert.equal(firstAdvance(day,[{date:'2026-12-31'},{date:'2026-12-30'}]),'2027-01-01');
});
test('the visit date closes at Korean midnight across New Year',()=>{
  const next='2027-01-01';
  const before=nowKst(Date.parse('2026-12-31T14:59:59.999Z'));
  const after=nowKst(Date.parse('2026-12-31T15:00:00.000Z'));
  const q=benefits(next,before,cfg);
  assert.equal(q.base,policy.advance);
  assert.equal(q.deadline,'2026-12-31');
  assert.match(benefits(next,after,cfg).error,/마감/);
  assert.deepEqual(rates(benefits(dayAt(next,1),after,cfg)),[20,15,20]);
});
