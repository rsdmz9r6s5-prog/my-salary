(()=> {
const route=document.body.dataset.route, base=route?'../':'./';
if(!route && ['#hours','#pay','#raise'].includes(location.hash)){location.replace(base+'salary-home/'+location.hash);return}
const names={budget:'가계부',pay:'급여 기록',portfolio:'투자 자산','salary-home':'급여 계산실',payroll:'실수령액 추정',insurance:'사회보험료',tax:'연간 세금 관리',credits:'연말정산 공제',benefits:'퇴직과 구직급여',routine:'습관과 루틴',focus:'집중 타이머','d-day':'목표 일정',moment:'나의 일지'};
const storage=()=>UniverseData.storage('home');
function get(key){try{return JSON.parse(storage().getItem(key)||'[]').filter(x=>Object.hasOwn(names,x))}catch{return []}}
function save(key,list){try{storage().setItem(key,JSON.stringify(list));return true}catch{document.getElementById('my-feedback').textContent='기기 저장 공간을 확인하세요.';return false}}
function theme(){let v='system';try{v=storage().getItem('theme')||v}catch{}document.documentElement.dataset.theme=v==='system'?(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):v}
theme();matchMedia('(prefers-color-scheme: dark)').addEventListener('change',theme);document.addEventListener('change',()=>setTimeout(theme));window.addEventListener('storage',theme);
function render(){for(const k of ['favorites','recent']){const el=document.getElementById(k);if(!el)continue;el.replaceChildren();const list=get(k);if(!list.length)el.textContent=k==='favorites'?'공간에서 별표를 누르면 여기에 모여요.':'사용한 도구가 여기에 표시돼요.';for(const slug of list){const a=document.createElement('a');a.className='shortcut';a.href=base+slug+'/';a.textContent=names[slug];el.append(a)}}for(const b of document.querySelectorAll('[data-pin]')){const yes=get('favorites').includes(b.dataset.pin);b.textContent=yes?'★':'☆';b.setAttribute('aria-pressed',yes)}}
if(Object.hasOwn(names,route))save('recent',[route,...get('recent').filter(x=>x!==route)].slice(0,5));
document.addEventListener('click',e=>{const b=e.target.closest('[data-pin]');if(!b)return;const slug=b.dataset.pin,list=get('favorites');save('favorites',list.includes(slug)?list.filter(x=>x!==slug):[...list,slug]);render()});window.addEventListener('pageshow',render);render();
const date=document.getElementById('today');if(!route && date)date.textContent=new Intl.DateTimeFormat('ko-KR',{month:'long',day:'numeric',weekday:'long'}).format(new Date());
if('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && !document.documentElement.hasAttribute('data-review-route'))navigator.serviceWorker.register(base+'sw.js').catch(()=>{});
})();
