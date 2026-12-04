function whole(value) {
  if (!Number.isSafeInteger(value) || value < 0) throw new RangeError('금액 또는 일수를 확인하세요.');
  return value;
}

function rounded(value) {
  return whole(Math.round(value));
}

function overtime(hours, hourly, multiplier) {
  if (!Number.isFinite(hours) || hours < 0 || !Number.isFinite(multiplier) || multiplier < 1) throw new RangeError('invalid');
  return rounded(hours * whole(hourly) * multiplier);
}

function settlement(paid, due) {
  return whole(paid) - whole(due);
}

function withholding(gross, rate) {
  if (!Number.isFinite(rate) || rate < 0 || rate > 100) throw new RangeError('invalid');
  return rounded(whole(gross) * (rate / 100));
}

// One day's minutes. Night work can overlap either holiday or non-holiday work.
function premium(hourly, extended, holiday, night) {
  [hourly, extended, holiday, night].forEach(whole);
  if (extended + holiday > 1440 || night > 480 || (extended && holiday)) throw new RangeError('근로시간을 확인하세요.');
  const halfRateMinutes = extended + Math.min(480, holiday) + 2 * Math.max(0, holiday - 480) + night;
  return rounded(whole(hourly * halfRateMinutes) / 120);
}

function retirement(daily, days) {
  return rounded(whole(whole(daily) * 30 * whole(days)) / 365);
}

// Income Tax Act, article 55. Accumulate integer hundredths of a won.
function incomeTax(base) {
  whole(base);
  const bands = [[14000000,6],[50000000,15],[88000000,24],[150000000,35],
    [300000000,38],[500000000,40],[1000000000,42],[Infinity,45]];
  let lower = 0;
  let amount = 0n;
  for (const [upper, percent] of bands) {
    amount += BigInt(Math.min(base, upper) - lower) * BigInt(percent);
    if (base <= upper) break;
    lower = upper;
  }
  return Number(amount / 100n);
}

if (typeof module !== 'undefined') module.exports = {overtime, settlement, withholding, premium, retirement, incomeTax};
