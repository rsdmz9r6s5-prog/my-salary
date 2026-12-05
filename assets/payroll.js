// Functions accept amounts in won, times in minutes and ISO calendar dates.
const payroll = (() => {
  const policy = typeof module === 'undefined' ? rules : require('../config/rules.js');
  function integer(value, min = 0, max = 1000000000000) {
    if (!Number.isSafeInteger(value) || value < min || value > max) throw new RangeError('입력 범위를 확인하세요.');
    return value;
  }
  function ten(value) { return Math.floor(value / 10) * 10; }
  function insurance(base, month, group) {
    integer(base, 1); integer(month, 1, 12); integer(group, 0, 3);
    const [lo, hi] = policy.pensionBounds[Number(month >= 7)];
    const pensionBase = Math.max(lo, Math.min(hi, Math.floor(base / 1000) * 1000));
    const pension = ten(pensionBase * 475 / 10000);
    const health = ten(Math.min(9183480, Math.max(20160, base * 719 / 10000)) / 2);
    // Art. 9 rounds the ratio before multiplication, starting with the November premium.
    const care = month >= 11
      ? ten(health * 1314 / 10000)
      : ten(health * 9448 / 71900);
    const employment = ten(base * 9 / 1000);
    const employee = pension + health + care + employment;
    const training = ten(base * policy.employerTraining[group] / 10000);
    return {pensionBase, pension, health, care, employment, employee, training, employer: employee + training};
  }
  function wageTax(table, gross, exempt, family, children, percent) {
    integer(gross); integer(exempt, 0, gross); integer(family, 1, 11); integer(children, 0, family - 1);
    if (![80, 100, 120].includes(percent)) throw new RangeError('징수 비율을 확인하세요.');
    const base = gross - exempt;
    if (base >= 10000000) throw new RangeError('월 과세급여 1,000만원 미만만 지원합니다.');
    const row = table.find(row => base >= row[0]*1000 && base < row[1]*1000);
    const adjustment = children < 2 ? children * 20830 : 45830 + (children - 2) * 33330;
    const national = ten(Math.max(0, (row ? row[family + 1] : 0) - adjustment) * percent / 100);
    const income = national < 1000 ? 0 : national;
    return {income, local: ten(income / 10), base};
  }
  function units(amount, unit, daily, weekly, monthly) {
    integer(amount);
    for (const [value,max] of [[daily,24],[weekly,168],[monthly,744]]) {
      if (!Number.isFinite(value) || value <= 0 || value > max) throw new RangeError('유급시간을 확인하세요.');
    }
    const factors = [1,daily,weekly,monthly,monthly*12];
    integer(unit,0,4);
    return factors.map(hours => integer(Math.round(amount / factors[unit] * hours)));
  }
  function shift(start, end, rest) {
    integer(start,0,1439); integer(end,0,1439);
    const elapsed = (end - start + 1440) % 1440;
    return elapsed - integer(rest,0,elapsed);
  }
  function day(iso) {
    if (!/^\d{4}-\d\d-\d\d$/.test(iso)) throw new RangeError('날짜를 확인하세요.');
    const t = Date.parse(iso + 'T00:00:00Z');
    if (!Number.isFinite(t) || new Date(t).toISOString().slice(0,10) !== iso) throw new RangeError('날짜를 확인하세요.');
    return t / 86400000;
  }
  function benefits(daily, hours, group, period) {
    integer(daily,1); integer(hours,1,8); integer(group,0,1); integer(period,0,4);
    const rate = Math.max(policy.minimum[2026] * hours * .8, Math.min(policy.benefitCap, Math.floor(daily * .6)));
    const days = policy.benefitDays[group][period];
    return {rate, days, total: days * rate};
  }
  function credits(gross, pension, irp, medical, education, rent, credit, debit, cash, donation, children = 0) {
    for (const val of arguments) integer(val);
    integer(children,0,2);
    const cardLimit = gross <= 70000000 ? 3000000 + 500000 * children : 2500000 + 250000 * children;
    const threshold = gross / 4;
    const cardBase = Math.max(0, credit - threshold) * .15
      + Math.max(0, debit + cash - Math.max(0, threshold - credit)) * .30;
    return {
      card: Math.floor(Math.min(cardBase, cardLimit)),
      pension: Math.floor(Math.min(9000000, Math.min(pension,6000000) + irp) * (gross <= 55000000 ? 15 : 12) / 100),
      medical: Math.floor(Math.min(7000000,Math.max(0,medical - gross*3/100))*15/100),
      education: Math.floor(education*15/100),
      rent: Math.floor(Math.min(rent,10000000)*(gross <= 55000000 ? 17 : gross <= 80000000 ? 15 : 0)/100),
      donation: Math.floor((Math.min(donation,10000000)*15 + Math.max(0,donation-10000000)*30)/100)
    };
  }
  return {integer, ten, insurance, wageTax, units, shift, day, benefits, credits};
})();
if (typeof module !== 'undefined') module.exports = payroll;
