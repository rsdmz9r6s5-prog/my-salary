const field = id => document.getElementById(id);
function render() {
  const status = field('eligible').value;
  const out = field('out');
  if (status !== 'yes') {
    out.textContent = status === 'no' ? '입력한 조건상 법정 퇴직금 지급 대상에서 제외됩니다.' : '먼저 지급 요건을 확인하세요.';
    return;
  }
  try {
    const days = field('d').valueAsNumber;
    if (days < 365) throw new RangeError();
    const amount = retirement(field('w').valueAsNumber, days);
    out.textContent = '세전 퇴직금 추정액 ' + amount.toLocaleString('ko-KR') + '원';
  } catch {
    out.textContent = '기준임금과 지급 요건을 충족한 근속일수를 확인하세요.';
  }
}
document.addEventListener('input', render);
render();
