const assert=require('node:assert/strict');const {overtime,settlement,withholding}=require('../assets/calculations.js');assert.equal(overtime(10,12000,1.5),180000);assert.equal(overtime(0,12000,1.5),0);assert.throws(()=>overtime(-1,12000,1.5));assert.equal(settlement(1800000,1380000),420000);assert.equal(settlement(100,200),-100);assert.throws(()=>settlement(-1,0));assert.equal(withholding(1000000,3.3),33000);assert.throws(()=>withholding(100,101));console.log('8 numeric checks passed');
const { premium, retirement, incomeTax } = require('../assets/calculations.js');
for (const [base, expected] of [[0,0],[14000000,840000],[20000000,1740000],[50000000,6240000],
  [88000000,15360000],[150000000,37060000],[300000000,94060000],[500000000,174060000],
  [1000000000,384060000],[1000000100,384060045]]) assert.equal(incomeTax(base),expected);
assert.throws(() => incomeTax(-1));
assert.equal(premium(12000,0,540,120),72000);
assert.equal(premium(12000,60,0,60),12000);
assert.throws(() => premium(12000,60,480,0));
assert.throws(() => premium(12000,0,0,481));
assert.equal(retirement(100000,730),6000000);
assert.throws(() => overtime(1e300,100000,1.5));
console.log('Tax bands, premiums, retirement and overflow checks passed');

const payroll = require('../assets/payroll.js');
const table = require('../config/wage-table-2026.js');
assert.equal(table.length,646);
for (const [i,row] of table.entries()) {
  assert.equal(row.length,13);
  if (i) assert.equal(table[i-1][1],row[0]);
  for (const family of [1,5,11]) {
    for (const amount of [row[0]*1000,row[1]*1000-1]) {
      assert.equal(payroll.wageTax(table,amount,0,family,0,100).income,row[family+1]);
    }
  }
}
assert.equal(payroll.wageTax(table,3000000,0,3,1,100).income,11110);
assert.equal(payroll.wageTax(table,3000000,0,3,2,100).income,0);
assert.throws(()=>payroll.wageTax(table,10000000,0,1,0,100));
assert.throws(()=>payroll.wageTax(table,10000,10001,1,0,100));
assert.equal(payroll.insurance(1,6,0).pensionBase,400000);
assert.equal(payroll.insurance(1,7,0).pensionBase,410000);
assert.equal(payroll.insurance(9000000,6,0).pensionBase,6370000);
assert.equal(payroll.insurance(9000000,7,0).pensionBase,6590000);
assert.equal(payroll.insurance(1,12,0).health,10080);
assert.equal(payroll.insurance(200000000,12,0).health,4591740);
assert.equal(payroll.insurance(3000000,12,0).care,14170);
assert.equal(payroll.shift(1320,360,60),420);
assert.throws(()=>payroll.shift(1320,360,481));
assert.throws(()=>payroll.shift(0,10,1.5));
assert.equal(payroll.day('2024-03-01')-payroll.day('2024-02-28'),2);
assert.throws(()=>payroll.day('2026-02-29'));
assert.equal(payroll.units(10320,0,8,48,209)[3],2156880);
assert.equal(payroll.units(2156880,3,8,48,209)[0],10320);
assert.equal(payroll.benefits(1000,8,0,0).rate,66048);
assert.deepEqual(payroll.benefits(200000,8,1,4),{rate:68100,days:270,total:18387000});
assert.throws(()=>payroll.benefits(200000,0,1,4));
assert.equal(payroll.credits(40000000,6000000,3000000,0,0,0,10000000,10000000,0,0).card,3000000);
assert.equal(payroll.credits(55000000,9000000,9000000,0,0,0,0,0,0,0).pension,1350000);
assert.equal(payroll.credits(55000001,9000000,9000000,0,0,0,0,0,0,0).pension,1080000);
assert.equal(payroll.credits(40000000,0,0,0,0,0,90000000,0,0,0,2).card,4000000);
console.log('646 withholding bands, insurance bounds, shifts, units, benefits and credit limits passed');

for (let month = 1; month <= 12; month++) {
  const fees = payroll.insurance(5000000, month, 0);
  assert.equal(fees.health, 179750);
  assert.equal(fees.care, month < 11 ? 23620 : 23610);
}
const octoberFees = payroll.insurance(5000000, 10, 0);
const novemberFees = payroll.insurance(5000000, 11, 0);
assert.equal(octoberFees.employee - novemberFees.employee, 10);
assert.equal(octoberFees.employer - novemberFees.employer, 10);
