const e=id=>document.getElementById(id),n=id=>e(id).value.trim()===''?NaN:Number(e(id).value),f=x=>x.toLocaleString('ko-KR')+'원';function render(){try{e('o').textContent='기본급 포함 금액: '+f(overtime(n('h'),n('w'),n('m')))}catch{e('o').textContent='입력값 확인'}try{const t=withholding(n('g'),n('r'));e('t').textContent='공제액: '+f(t)+' / 지급액 차감 후: '+f(n('g')-t)}catch{e('t').textContent='입력값 확인'}}document.addEventListener('input',render);render()

function renderPremium() {
  try {
    const amount = premium(n('ordinary'), n('extended'), n('holiday'), n('night'));
    e('premium-result').textContent = '기본급 외 가산분 ' + f(amount);
  } catch {
    e('premium-result').textContent = '시급과 근로시간을 확인하세요. 평일 연장과 휴일근로는 서로 다른 날로 나누어 입력하세요.';
  }
}
document.addEventListener('input', renderPremium);
renderPremium();
