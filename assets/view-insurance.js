function renderInsurance() {
  const out = document.getElementById('out');
  try {
    const fees = payroll.insurance(document.getElementById('pay').valueAsNumber, Number(document.getElementById('insMonth').value), 0);
    out.textContent = [['국민연금',fees.pension],['건강보험',fees.health],['장기요양',fees.care],['고용보험',fees.employment],['합계',fees.employee]].map(([name,value]) => name+' '+value.toLocaleString('ko-KR')+'원').join('\n');
  } catch { out.textContent = '보험 보수를 1원 이상의 정수로 입력하세요.'; }
}
document.addEventListener('input', renderInsurance);
renderInsurance();
