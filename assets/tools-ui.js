(() => {
  const field = id => document.getElementById(id);
  const n = id => {
    const input = field(id);
    if (!input.value || !input.validity.valid) throw new RangeError(input.closest('label').textContent.trim() + ' 값을 확인하세요.');
    return Number(input.value);
  };
  const won = amount => Math.round(amount).toLocaleString('ko-KR') + '원';
  const lines = pairs => pairs.map(([name, value]) => name + '  ' + won(value)).join('\n');
  const calculators = {
    units() {
      const amounts = payroll.units(n('amount'), n('unit'), n('daily'), n('weekly'), n('monthlyHours'));
      return lines(['시급','일급','주급','월급','연봉'].map((name,i) => [name, amounts[i]]));
    },
    minimum() {
      const wage = rules.minimum[n('yearMin')];
      const target = Math.ceil(wage * n('paidHours'));
      const diff = n('included') - target;
      return (diff >= 0 ? '입력 기준 충족' : '입력 기준 미달') + '\n' + lines([['최저 시급',wage],['필요 월 금액',target],[diff >= 0 ? '기준 초과액' : '부족액',Math.abs(diff)]]);
    },
    payroll() {
      const annualOrMonthly = n('grossPay');
      const gross = Math.floor(annualOrMonthly / n('salaryPeriod'));
      const tax = payroll.wageTax(wageTable,gross,n('exempt'),n('family'),n('children'),n('percent'));
      const fees = payroll.insurance(n('insuranceBase'),n('insMonth'),n('group'));
      const net = gross - fees.employee - tax.income - tax.local;
      if (net < 0) throw new RangeError('급여와 보험 기준 보수를 확인하세요.');
      return lines([['예상 월 실수령액',net],['연간 단순 환산 (월 1원 미만 차이 제외)',net*12],['월 과세급여',tax.base],
        ['근로소득세',tax.income],['지방소득세',tax.local],['국민연금',fees.pension],['건강보험',fees.health],
        ['장기요양',fees.care],['고용보험',fees.employment],['사업주 보험료 소계 (산재 제외)',fees.employer],
        ['그중 고용안정·직능개발',fees.training]]);
    },
    freelance() {
      const gross = n('business');
      const income = payroll.ten(gross*3/100);
      const local = payroll.ten(income/10);
      return lines([['차감 후 지급액',gross-income-local],['사업소득세',income],['지방소득세',local]]);
    },
    benefit() {
      if (!field('benefitOk').checked) return '일반 수급 요건을 먼저 확인하세요.';
      const {rate,days,total} = payroll.benefits(n('basis'),n('contractHours'),n('ageBand'),n('term'));
      return '예상 소정급여일수 '+days+'일\n'+lines([['예상 일액',rate],['전체 일수 수급 가정',total]]);
    },
    average() {
      const end = payroll.day(field('left').value);
      const start = payroll.day(field('hired').value);
      if (start >= end) throw new RangeError('퇴직일은 입사일 이후로 입력하세요.');
      const date = new Date(end * 86400000);
      const target = new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth()-2,0));
      target.setUTCDate(Math.min(date.getUTCDate(),target.getUTCDate()));
      const first = Math.max(start,target.getTime()/86400000);
      const days = end - start;
      const period = field('verifiedDays').value ? n('verifiedDays') : end - first;
      if (period > days) throw new RangeError('산정 총일수가 근속기간보다 깁니다.');
      const average = n('earnings') / period;
      const result = '계속근로 '+days+'일 · 평균임금 산정기간 '+period+'일\n1일 평균임금 '
        + average.toLocaleString('ko-KR',{maximumFractionDigits:2})+'원';
      if (!field('retireOk').checked || days < 365) return result+'\n퇴직금 추정은 지급 요건 충족 확인 후 제공됩니다.';
      const estimate = Math.round(Math.max(average,n('ordinaryDay'))*30*days/365);
      if (!Number.isSafeInteger(estimate)) throw new RangeError('금액과 근속기간을 확인하세요.');
      return result+'\n세전 퇴직금 추정 '+won(estimate);
    },
    weeklyPay() {
      const rest = field('attendance').checked && n('scheduled') >= 15 ? n('scheduled')/5*n('hourly') : 0;
      const base = n('worked')*n('hourly');
      return lines([['예상 주급',base+rest+n('extra')],['실근로 기본급',base],['주휴수당',rest]]);
    },
    credits() {
      const values = ['annual','pensionSaving','irp','medical','education','rent','credit','debit','cash','donation','creditChildren'].map(n);
      const x = payroll.credits(...values);
      return lines([['카드 등 소득공제액',x.card],['연금계좌 세액공제',x.pension],['의료비 세액공제',x.medical],
        ['교육비 세액공제',x.education],['월세 세액공제',x.rent],['기부금 세액공제',x.donation]]);
    }
  };
  for (const section of document.querySelectorAll('[data-tool]')) {
    function render() {
      const out = section.querySelector('output');
      try { out.textContent = calculators[section.dataset.tool](); }
      catch (error) { if (!(error instanceof RangeError)) throw error; out.textContent = error.message; }
    }
    section.addEventListener('input',render);
    render();
  }
  if (!field('ledger')) return;
  const today = new Date();
  const dateString = new Date(today.getTime()-today.getTimezoneOffset()*60000).toISOString().slice(0,10);
  field('workDate').value = field('anchor').value = dateString;
  const shifts = [];
  function show() {
    const anchor = field('anchor').value;
    if (!anchor) { field('totals').textContent='합산 기준일을 입력하세요.'; return; }
    const day = payroll.day(anchor);
    const monday = day - ((day+3)%7+7)%7;
    let week = 0, month = 0;
    field('entries').replaceChildren();
    shifts.forEach(({date,minutes,start,end},i) => {
      const d = payroll.day(date);
      if (d >= monday && d < monday+7) week += minutes;
      if (date.slice(0,7) === anchor.slice(0,7)) month += minutes;
      const li = document.createElement('li');
      li.textContent = date+' '+start+'~'+end+' · '+minutes+'분 ';
      const del = document.createElement('button');
      del.type = 'button'; del.textContent = '삭제';
      del.onclick = () => { shifts.splice(i,1); show(); };
      li.append(del); field('entries').append(li);
    });
    const time = m => Math.floor(m/60)+'시간 '+m%60+'분';
    field('totals').textContent='주간 '+time(week)+'\n월간 '+time(month);
  }
  field('addShift').onclick = () => {
    try {
      const date = field('workDate').value;
      payroll.day(date);
      const start = field('clockIn'), end = field('clockOut');
      const minutes = payroll.shift(start.valueAsNumber/60000,end.valueAsNumber/60000,n('breakTime'));
      shifts.push({date,minutes,start:start.value,end:end.value});
      show();
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      field('totals').textContent='날짜·출퇴근 시각과 휴게시간을 확인하세요.';
    }
  };
  field('anchor').addEventListener('input',show);
  show();
})();
