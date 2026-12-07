const e=id=>document.getElementById(id),fields=['gross','paid','due'],year=()=>Number(e('year').value),key=()=> 'my-salary-tax-'+year(),validYear=()=>Number.isInteger(year())&&year()>=2000&&year()<=2100,valid=id=>e(id).value!==''&&Number.isSafeInteger(Number(e(id).value))&&Number(e(id).value)>=0,fmt=n=>n.toLocaleString('ko-KR')+'원';function calc(){if(!valid('paid')||!valid('due')){e('result').textContent='두 세액을 입력하세요.';return}const d=settlement(Number(e('paid').value),Number(e('due').value));e('result').textContent=d>=0?'예상 환급 차액: '+fmt(d):'예상 추가 납부 차액: '+fmt(-d)}function load(){e('status').textContent='';fields.forEach(id=>e(id).value='');try{if(validYear()){const data=JSON.parse(UniverseData.storage('salary').getItem(key())||'{}');fields.forEach(id=>{if(Number.isSafeInteger(data[id])&&data[id]>=0)e(id).value=data[id]})}}catch{e('status').textContent='저장 데이터를 읽을 수 없습니다.'}calc()}e('year').addEventListener('change',load);fields.forEach(id=>e(id).addEventListener('input',calc));e('save').onclick=()=>{if(!validYear()||!fields.every(valid)){e('status').textContent='연도와 모든 금액을 확인하세요.';return}try{UniverseData.storage('salary').setItem(key(),JSON.stringify(Object.fromEntries(fields.map(id=>[id,Number(e(id).value)]))));e('status').textContent='저장 완료'}catch{e('status').textContent='저장할 수 없습니다.'}};e('clear').onclick=()=>{if(!validYear())return;try{UniverseData.storage('salary').removeItem(key());load();e('status').textContent='삭제 완료'}catch{e('status').textContent='삭제할 수 없습니다.'}};load()

const base = e('base');
function renderIncome() {
  try {
    e('income-result').textContent = '산출세액 (원 미만 버림) ' + fmt(incomeTax(base.valueAsNumber));
  } catch {
    e('income-result').textContent = '과세표준을 0원 이상의 정수로 입력하세요.';
  }
}
base.addEventListener('input', renderIncome);
renderIncome();
