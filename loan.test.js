const test = require('node:test');
const assert = require('node:assert/strict');
const {fixed, calculate, years, csv} = require('./loan');
const base = {principal:150000000,rate:1200,months:60};

test('currency and rate parse into integers without floating point loss', () => {
  assert.equal(fixed('15,1'),1510);
  assert.equal(fixed('0.09'),9);
  for (const input of ['1.001','1e6','-1','']) assert.throws(() => fixed(input));
});
test('zero interest final installment compensates for rounding', () => {
  const p = calculate({principal:100000,rate:0,months:3});
  assert.deepEqual(p.schedule.map(r=>r.paid),[33333,33333,33334]);
  assert.equal(p.interest,0);
});
test('annuity, fee and one-off final payment in a one month loan', () => {
  const p = calculate({...base,months:1,lump:10000});
  assert.equal(p.interest,1500000);
  assert.equal(p.prepaid,0);
  assert.equal(p.schedule[0].balance,0);
});
test('huge prepayment is capped and later lump sum never charged', () => {
  const p = calculate({...base,extra:200000000,lump:1000000,at:2});
  assert.equal(p.schedule.length,1);
  assert.equal(p.total,151500000);
  assert.equal(p.schedule[0].debt,base.principal);
});
test('early payment lowers interest while preserving base payment', () => {
  const normal = calculate(base);
  const fast = calculate({...base,extra:500000,at:12,lump:10000000});
  assert.ok(normal.interest > fast.interest);
  assert.equal(fast.payment,normal.payment);
  assert.equal(fast.schedule[11].added,10500000);
});
test('annual summaries preserve all monthly amounts, including partial year', () => {
  const plan = calculate({...base,months:14});
  const annual = years(plan.schedule);
  assert.equal(annual.length,2);
  assert.equal(annual[0].balance,plan.schedule[11].balance);
  assert.equal(annual[0].paid + annual[1].paid,plan.total);
  assert.equal(annual[1].balance,0);
  assert.match(csv(plan.schedule),/;0,00\r\n$/);
});
test('cent conservation under edge terms', () => {
  for (const principal of [100000,200001,10000000000]) {
    for (const rate of [0,1,675,5000]) {
      const p = calculate({principal,rate,months:480});
      assert.equal(p.schedule.reduce((n,r)=>n+r.debt,0),principal);
      assert.equal(p.schedule.reduce((n,r)=>n+r.paid,0),p.total);
      assert.ok(p.schedule.every(r => r.balance >= 0 && r.debt >= 0));
    }
  }
});
test('invalid amount, term or one-off month', () => {
  for (const patch of [{rate:5001},{months:1.5},{months:0},{principal:1},{lump:1,at:61},{extra:-1}]) {
    assert.throws(() => calculate({...base,...patch}));
  }
});
