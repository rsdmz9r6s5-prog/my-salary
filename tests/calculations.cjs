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
