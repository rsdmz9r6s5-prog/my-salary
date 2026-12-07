(() => {

"use strict";
const moduleStorage = UniverseData.storage("budget");
let readFailed = false;

const CATEGORIES=["식비","교통","쇼핑","생활","문화","급여","주거","의료","교육","저축","기타"];
const KEYS={
 data:"myBudgetData",
 budgets:"myBudgetBudgets",
 goals:"myBudgetGoals",
 categoryBudgets:"myBudgetCategoryBudgets10",
 savings:"myBudgetSavings10",
 assets:"myBudgetAssets10",
 repeats:"myBudgetRepeats10"
};
const EXTRA={categories:"myBudgetCategories14",theme:"myBudgetTheme14",snapshot:"myBudgetSnapshot14"};
const $=id=>document.getElementById(id);
const DAY_NAMES=["일요일","월요일","화요일","수요일","목요일","금요일","토요일"];

function read(key,fallback){
 try{
  const raw=moduleStorage.getItem(key);
  return raw===null?fallback:JSON.parse(raw);
 }catch(e){readFailed=true;document.getElementById("status").textContent="저장된 데이터를 읽을 수 없습니다. 통합 설정에서 백업을 확인하세요.";return fallback}
}
function validObject(v){return v&&typeof v==="object"&&!Array.isArray(v)}
function validAmount(v,min=0){
 return (typeof v==="number"||(typeof v==="string"&&v.trim()!==""))&&Number.isSafeInteger(Number(v))&&Number(v)>=min;
}
function money(n){
 return Math.round(Number(n)||0).toLocaleString("ko-KR")+"원";
}
function localDate(d=new Date()){
 return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
}
function safeId(){
 return Date.now()+"-"+Math.random().toString(36).slice(2,9);
}

let customCategories=read(EXTRA.categories,[]);if(!Array.isArray(customCategories))customCategories=[];customCategories=customCategories.filter(x=>typeof x==="string"&&x.length<=20);
let data=read(KEYS.data,[]);
let budgets=read(KEYS.budgets,{});
let goals=read(KEYS.goals,{});
let categoryBudgets=read(KEYS.categoryBudgets,{});
let savings=read(KEYS.savings,[]);
let assets=read(KEYS.assets,[]);
let repeats=read(KEYS.repeats,[]);

if(!Array.isArray(data))data=[];
if(!validObject(budgets))budgets={};
if(!validObject(goals))goals={};
if(!validObject(categoryBudgets))categoryBudgets={};
if(!Array.isArray(savings))savings=[];
if(!Array.isArray(assets))assets=[];
if(!Array.isArray(repeats))repeats=[];

let selectedMonth=localDate().slice(0,7);
let editingId=null;
let editingRepeatId=null;

function saveAll(){
 if(readFailed){alert("기존 데이터를 보호하기 위해 저장을 중단했습니다. 통합 설정에서 백업을 복원하세요.");return false;}
 const previous={};
 const keys=[...Object.values(KEYS),EXTRA.categories];
 try{
  for(const key of keys)previous[key]=moduleStorage.getItem(key);
 }catch(e){alert("저장소에 접근할 수 없습니다.");return false;}
 try{
  moduleStorage.setItem(KEYS.data,JSON.stringify(data));
  moduleStorage.setItem(KEYS.budgets,JSON.stringify(budgets));
  moduleStorage.setItem(KEYS.goals,JSON.stringify(goals));
  moduleStorage.setItem(KEYS.categoryBudgets,JSON.stringify(categoryBudgets));
  moduleStorage.setItem(KEYS.savings,JSON.stringify(savings));
  moduleStorage.setItem(KEYS.assets,JSON.stringify(assets));
  moduleStorage.setItem(KEYS.repeats,JSON.stringify(repeats));
  moduleStorage.setItem(EXTRA.categories,JSON.stringify(customCategories));
  try{moduleStorage.setItem(EXTRA.snapshot,JSON.stringify({createdAt:new Date().toISOString(),previous}));}catch(_){}
  return true;
 }catch(e){
  for(const key of keys){try{if(previous[key]===null)moduleStorage.removeItem(key);else moduleStorage.setItem(key,previous[key]);}catch(_){}}
  alert("데이터를 저장하지 못했습니다. 기기의 저장 공간을 확인하고 중요한 데이터는 백업해 주세요.");
  return false;
 }
}
function monthKey(offset=0){
 const [y,m]=selectedMonth.split("-").map(Number);
 const d=new Date(y,m-1+offset,1);
 return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0");
}
function monthExpense(key){
 return data.filter(x=>x.type==="expense"&&String(x.date||"").startsWith(key))
  .reduce((s,x)=>s+Number(x.amount||0),0);
}
function changeMonth(n){
 const [y,m]=selectedMonth.split("-").map(Number);
 const d=new Date(y,m-1+n,1);
 selectedMonth=d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0");
 render();
}
function showTab(id,button){
 document.querySelectorAll(".u-tool .section").forEach(x=>x.classList.remove("active"));
 document.querySelectorAll(".u-tool .tab").forEach(x=>x.classList.remove("active"));
 $(id).classList.add("active");
 button.classList.add("active");
 document.querySelectorAll(".u-tool .tab").forEach(t=>t.setAttribute("aria-current",t===button?"page":"false"));
 document.body.dataset.tab=id; window.scrollTo(0,0);
}
function allCategories(){return [...new Set([...CATEGORIES,...customCategories,...data.map(x=>x.category),...repeats.map(x=>x.category),...Object.values(categoryBudgets).flatMap(x=>Object.keys(x||{}))].filter(x=>typeof x==="string"&&x))];}
function addCategory(){const name=$("customCategory").value.trim();if(!name||name.length>20||["all","__proto__","constructor","prototype"].includes(name)||allCategories().includes(name))return alert("중복되지 않는 카테고리 이름을 입력하세요.");customCategories.push(name);if(saveAll()){$("customCategory").value="";fillCategories();render();}else customCategories.pop();}


function forecast(key,expense,budget,today=localDate()){const [y,m]=key.split("-").map(Number),days=new Date(y,m,0).getDate(),current=today.slice(0,7);if(key>current)return null;const elapsed=key===current?Number(today.slice(8)):days;return {daily:expense/elapsed,projected:expense/elapsed*days,remaining:days-elapsed,dailyBudget:budget>0&&days>elapsed?(budget-expense)/(days-elapsed):null};}
function restoreSnapshot(){const snap=read(EXTRA.snapshot,null);if(!snap||!validObject(snap.previous))return alert("복구할 저장 상태가 없습니다.");if(!confirm("직전 저장 상태로 되돌릴까요? 먼저 파일 백업을 권장합니다."))return;const keys=[...Object.values(KEYS),EXTRA.categories],current={};if(!keys.every(k=>Object.prototype.hasOwnProperty.call(snap.previous,k)&&(snap.previous[k]===null||typeof snap.previous[k]==="string")))return alert("복구 기록이 손상되었습니다.");try{for(const k of keys)current[k]=moduleStorage.getItem(k);for(const k of keys){const v=snap.previous[k];if(v===null||v===undefined)moduleStorage.removeItem(k);else moduleStorage.setItem(k,v);}moduleStorage.removeItem(EXTRA.snapshot);location.reload();}catch(e){for(const k of keys){try{if(current[k]===null)moduleStorage.removeItem(k);else if(current[k]!==undefined)moduleStorage.setItem(k,current[k]);}catch(_){}}alert("복구 실패. 파일 백업을 이용하세요.");}}
function fillCategories(){
 ["category","repeatCategory","categoryBudgetName","filterCategory"].forEach(id=>{
  const el=$(id);if(!el)return;
  const previous=el.value;el.textContent="";if(id==="filterCategory")el.add(new Option("전체 카테고리","all"));allCategories().forEach(x=>el.add(new Option(x,x)));if([...el.options].some(x=>x.value===previous))el.value=previous;
 });
}
function saveBudget(){
 const raw=$("budgetInput").value;
 if(!validAmount(raw,0))return alert("0 이상의 예산을 입력해 주세요.");
 budgets[selectedMonth]=Number(raw);
 if(saveAll())render();
}
function saveGoal(){
 const raw=$("goalInput").value;
 if(!validAmount(raw,1))return alert("0보다 큰 목표 금액을 입력해 주세요.");
 goals[selectedMonth]=Number(raw);
 if(saveAll())render();
}

function chooseTradeType(type){$("type").value=type;syncTradeUI();}
function syncTradeUI(){const type=$("type").value;for(const [id,v] of [["tradeExpense","expense"],["tradeIncome","income"]]){$(id).setAttribute("aria-pressed",String(type===v));}const box=$("quickCategories"),select=$("category");box.replaceChildren();const counts=new Map();for(const x of data)if(x.type===type)counts.set(x.category,(counts.get(x.category)||0)+1);const opts=Array.from(select.options).filter(o=>o.value);opts.sort((a,b)=>(counts.get(b.value)||0)-(counts.get(a.value)||0));for(const o of opts.slice(0,4)){const b=document.createElement("button");b.type="button";b.textContent=o.textContent;b.setAttribute("aria-pressed",String(select.value===o.value));b.onclick=()=>{select.value=o.value;syncTradeUI();};box.append(b);}}
function resetForm(){
 editingId=null;
 $("type").value="expense";
 $("date").value=localDate();
 $("amount").value="";
 $("memo").value="";
 $("submitBtn").textContent="거래 추가하기";
 $("formTitle").textContent="새 거래 등록";
 $("cancelEdit").classList.add("hidden");syncTradeUI();
}
function addTransaction(){
 const type=$("type").value;
 const date=$("date").value;
 const raw=$("amount").value;
 const amount=Number(raw);
 const category=$("category").value;
 const memo=$("memo").value.trim();
 if(!validDate(date)||!validAmount(raw,1)||!Number.isInteger(amount)){
  return alert("날짜와 1원 이상의 정수 금액을 정확히 입력해 주세요.");
 }
 if(editingId!==null){
  const i=data.findIndex(x=>String(x.id)===String(editingId));
  if(i<0)return alert("수정할 거래를 찾을 수 없습니다.");
  data[i]={...data[i],type,date,amount,category,memo};
 }else{
  data.push({id:safeId(),type,date,amount,category,memo});
 }
 if(saveAll()){resetForm();render();}
}
function editTransaction(id){
 const x=data.find(t=>String(t.id)===String(id));if(!x)return;
 editingId=id;
 $("type").value=x.type;
 $("date").value=x.date;
 $("amount").value=x.amount;
 $("category").value=x.category;
 $("memo").value=x.memo||"";
 $("submitBtn").textContent="수정 저장하기";
 $("formTitle").textContent="거래 수정";
 $("cancelEdit").classList.remove("hidden");syncTradeUI();
 showTab("manage",document.querySelectorAll(".u-tool .tab")[1]);
 $("transactionForm").scrollIntoView({behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});
}
function deleteTransaction(id){
 if(!confirm("이 거래를 삭제할까요?"))return;
 const old=data;
 data=data.filter(x=>String(x.id)!==String(id));
 if(!saveAll())data=old;
 render();
}
function groupTransactions(list){const groups=new Map();for(const x of list){if(!groups.has(x.date))groups.set(x.date,{date:x.date,items:[],income:0,expense:0});const g=groups.get(x.date);g.items.push(x);g[x.type]+=Number(x.amount);}return [...groups.values()].sort((a,b)=>b.date.localeCompare(a.date));}
function renderTransactions(){
 const q=$("searchInput").value.trim().toLowerCase(),type=$("filterType").value,cat=$("filterCategory").value;
 const list=data.filter(x=>String(x.date||"").startsWith(selectedMonth)).filter(x=>type==="all"||x.type===type).filter(x=>cat==="all"||x.category===cat).filter(x=>(String(x.memo||"")+" "+String(x.category||"")).toLowerCase().includes(q));
 const box=$("transactions");box.replaceChildren();const groups=groupTransactions(list);
 const inc=groups.reduce((s,g)=>s+g.income,0),exp=groups.reduce((s,g)=>s+g.expense,0);
 $("filterTotal").textContent=money(inc-exp);$("txCount").textContent=list.length+"건";$("txIncome").textContent="+"+money(inc);$("txExpense").textContent="-"+money(exp);
 if(!list.length){box.innerHTML='<div class="empty">조건에 맞는 거래가 없습니다.</div>';return;}
 for(const g of groups){
 const section=document.createElement("div");section.className="tx-group";
 const head=document.createElement("div");head.className="tx-day";
 const date=document.createElement("strong");date.textContent=new Date(g.date+"T12:00:00").toLocaleDateString("ko-KR",{month:"long",day:"numeric",weekday:"short"});
 const sum=document.createElement("span");sum.textContent=[g.income?"수입 "+money(g.income):"",g.expense?"지출 "+money(g.expense):""].filter(Boolean).join(" · ");head.append(date,sum);section.append(head);
 for(const x of g.items){
 const row=document.createElement("details");row.className="tx-entry";
 const summary=document.createElement("summary");summary.className="tx-summary";
 const left=document.createElement("div");left.className="tx-description";
 const title=document.createElement("div");title.className="tx-title";title.textContent=x.memo||x.category;
 const detail=document.createElement("div");detail.className="small";detail.textContent=(x.type==="income"?"수입":"지출")+(x.memo?" · "+x.category:"");left.append(title,detail);
 const value=document.createElement("div");value.className="tx-value "+(x.type==="income"?"income":"expense");value.textContent=(x.type==="income"?"+":"-")+money(x.amount);
 const arrow=document.createElement("span");arrow.className="tx-chevron";arrow.textContent="⌄";arrow.setAttribute("aria-hidden","true");summary.append(left,value,arrow);
 const actions=document.createElement("div");actions.className="tx-actions";
 const edit=document.createElement("button");edit.className="mini edit";edit.textContent="수정";edit.onclick=()=>editTransaction(x.id);
 const del=document.createElement("button");del.className="mini del";del.textContent="삭제";del.onclick=()=>deleteTransaction(x.id);
 actions.append(edit,del);row.append(summary,actions);section.append(row);
 }box.append(section);}
}
function saveCategoryBudget(){
 const cat=$("categoryBudgetName").value;
 const raw=$("categoryBudgetInput").value;
 if(!validAmount(raw,1)||!Number.isInteger(Number(raw)))return alert("1원 이상의 예산 금액을 입력해 주세요.");
 if(["__proto__","constructor","prototype"].includes(cat))return alert("사용할 수 없는 카테고리입니다.");if(!categoryBudgets[selectedMonth])categoryBudgets[selectedMonth]={};
 categoryBudgets[selectedMonth][cat]=Number(raw);
 if(saveAll())render();
}
function allocationSummary(budget,limits,list){const allocated=Object.values(limits).reduce((s,v)=>s+Number(v),0);return {allocated,remaining:budget>0?budget-allocated:null,unplanned:list.filter(x=>x.type==="expense"&&!Object.prototype.hasOwnProperty.call(limits,x.category)).reduce((s,x)=>s+Number(x.amount),0)};}
function renderAllocation(list,budget,goal){const p=allocationSummary(budget,categoryBudgets[selectedMonth]||{},list);$("planTotal").textContent=budget?money(budget):"미설정";$("planAllocated").textContent=money(p.allocated);$("planRemainingLabel").textContent=p.remaining!==null&&p.remaining<0?"초과 배분":"미배분 예산";$("planRemaining").textContent=p.remaining===null?"—":money(Math.abs(p.remaining));$("allocationBar").style.width=budget?Math.min(100,p.allocated/budget*100)+"%":"0%";$("allocationBar").style.background=p.remaining<0?"#df536c":"";$("allocationNote").textContent=!budget?"전체 예산을 먼저 설정하면 배분 비율을 확인할 수 있습니다.":p.remaining<0?"전체 예산보다 "+money(-p.remaining)+" 더 배분했습니다.":p.remaining===0?"전체 예산을 배분했습니다.":"아직 "+money(p.remaining)+"을 배분할 수 있습니다.";$("unallocatedSpend").textContent="예산 미설정 카테고리 지출: "+money(p.unplanned);if(budget&&goal>budget)$("goalStatus").textContent+=" 소비 목표가 전체 예산보다 높습니다.";}
function renderCategoryBudgets(){
 const box=$("categoryBudgets");box.innerHTML="";
 const obj=categoryBudgets[selectedMonth]||{};
 Object.entries(obj).forEach(([cat,limit])=>{
  const spent=data.filter(x=>x.type==="expense"&&String(x.date).startsWith(selectedMonth)&&x.category===cat)
   .reduce((s,x)=>s+Number(x.amount),0);
  const row=document.createElement("div");row.style.marginTop="14px";
  const line=document.createElement("div");line.className="row";
  const name=document.createElement("span");name.textContent=cat;
  const val=document.createElement("strong");val.textContent=money(spent)+" / "+money(limit);
  line.append(name,val);
  const bar=document.createElement("div");bar.className="progress";
  const fill=document.createElement("div");fill.style.width=Math.min(100,limit>0?spent/limit*100:0)+"%";
  if(spent>limit)fill.style.background="#df536c";else if(spent>=limit*.8)fill.style.background="#b77b35";
  const status=document.createElement("p");status.className="note";status.textContent=spent>limit?"초과 "+money(spent-limit):spent===limit?"예산 소진":(spent>=limit*.8?"주의 · ":"")+"남은 예산 "+money(limit-spent);bar.append(fill);row.append(line,bar,status);
  const remove=document.createElement("button");remove.className="mini del";remove.textContent="예산 삭제";
  remove.onclick=()=>{
   if(!confirm(cat+" 예산을 삭제할까요?"))return;
   delete categoryBudgets[selectedMonth][cat];
   if(saveAll())render();
  };
  row.append(remove);box.append(row);
 });
 if(!Object.keys(obj).length)box.innerHTML='<div class="empty">카테고리별 예산을 설정해 보세요.</div>';
}

function savingEstimate(g,today=localDate()){const remaining=Number(g.target)-Number(g.current||0);if(remaining<=0)return "목표 달성";const history=Array.isArray(g.contributions)?g.contributions.filter(x=>x&&validDate(x.date)&&x.date<=today&&validAmount(x.amount,1)):[];if(history.length<2)return "저축 기록이 더 필요합니다";const dates=history.map(x=>x.date).sort();const days=(Date.parse(today)-Date.parse(dates[0]))/86400000;if(days<7)return "최소 7일의 저축 기록이 필요합니다";const rate=history.reduce((a,x)=>a+Number(x.amount),0)/(days+1);const eta=Math.ceil(remaining/rate);if(!Number.isFinite(eta)||eta>36500)return "예측 범위 초과";return new Date(Date.parse(today)+eta*86400000).toISOString().slice(0,10);}
function addSavingGoal(){
 const name=$("savingName").value.trim();
 const rawTarget=$("savingTarget").value;
 const rawCurrent=$("savingCurrent").value;
 const target=Number(rawTarget),current=rawCurrent===""?0:Number(rawCurrent);
 if(!name||!validAmount(rawTarget,1)||!Number.isInteger(target)||!validAmount(rawCurrent===""?"0":rawCurrent,0)||!Number.isInteger(current)){
  return alert("목표 이름과 금액을 확인해 주세요.");
 }
 const deadline=$("savingDeadline").value;if(deadline&&!validDate(deadline))return alert("목표 날짜를 확인하세요.");savings.push({id:safeId(),name,target,current,deadline,contributions:[]});
 if(saveAll()){
  $("savingName").value="";$("savingTarget").value="";$("savingCurrent").value="";$("savingDeadline").value="";
  render();
 }
}
function addSavingContribution(id,value){
 const amount=Number(value);
 const goal=savings.find(x=>String(x.id)===String(id));
 if(!goal)return alert("저축 목표를 찾을 수 없습니다.");
 if(!validAmount(value,1)||!Number.isInteger(amount))return alert("추가할 저축 금액을 입력해 주세요.");
 const old=goal.current,oldHistory=goal.contributions;
 if(!Number.isSafeInteger(Number(old||0)+amount))return alert("저축 금액이 너무 큽니다.");
 goal.current=Number(old||0)+amount;goal.contributions=[...(Array.isArray(oldHistory)?oldHistory:[]),{date:localDate(),amount}];
 if(saveAll())render();else{goal.current=old;goal.contributions=oldHistory;}
}
function editSavingGoal(id){
 const goal=savings.find(x=>String(x.id)===String(id));if(!goal)return;
 const name=prompt("목표 이름",goal.name);if(name===null)return;
 const target=prompt("목표 금액",goal.target);if(target===null)return;
 const clean=name.trim(),amount=Number(target);
 if(!clean||!validAmount(target,1)||!Number.isInteger(amount))return alert("목표 이름과 금액을 확인해 주세요.");
 const deadline=prompt("목표 날짜 (YYYY-MM-DD, 미설정은 빈칸)",goal.deadline||"");if(deadline===null)return;if(deadline&&!validDate(deadline))return alert("날짜를 확인하세요.");const old={name:goal.name,target:goal.target,deadline:goal.deadline};goal.deadline=deadline;
 goal.name=clean;goal.target=amount;
 if(saveAll())render();else Object.assign(goal,old);
}
function renderSavings(){
 const box=$("savingGoals");box.innerHTML="";
 if(!savings.length){box.innerHTML='<div class="empty">아직 저축 목표가 없습니다.</div>';return}
 savings.forEach(s=>{
  const wrap=document.createElement("div");wrap.className="item-box";
  const line=document.createElement("div");line.className="row";
  const name=document.createElement("strong");name.textContent=s.name;
  const amount=document.createElement("span");amount.className="small";amount.textContent=money(Number(s.current||0))+" / "+money(s.target);
  line.append(name,amount);
  const bar=document.createElement("div");bar.className="progress";
  const fill=document.createElement("div");fill.style.width=Math.min(100,Number(s.target)>0?Number(s.current||0)/Number(s.target)*100:0)+"%";bar.append(fill);
  const addRow=document.createElement("div");addRow.className="inline-form";
  const input=document.createElement("input");input.type="number";input.min="1";input.step="1";input.placeholder="추가할 저축 금액";
  const add=document.createElement("button");add.className="mini edit";add.textContent="금액 추가";
  add.onclick=()=>addSavingContribution(s.id,input.value);
  addRow.append(input,add);
  const edit=document.createElement("button");edit.className="mini edit";edit.textContent="목표 수정";edit.onclick=()=>editSavingGoal(s.id);
  const del=document.createElement("button");del.className="mini del";del.textContent="삭제";
  del.onclick=()=>{
   if(!confirm("저축 목표를 삭제할까요?"))return;
   const old=savings;savings=savings.filter(x=>String(x.id)!==String(s.id));
   if(saveAll())render();else savings=old;
  };
  const progress=document.createElement("p");progress.className="note";progress.textContent=(Number(s.current||0)/Number(s.target)*100).toFixed(1)+"% 달성"+(s.deadline?" · 목표일 "+s.deadline:"");const estimate=document.createElement("p");estimate.className="note";estimate.textContent="예상 달성일: "+savingEstimate(s)+" (최근 기록 기준 단순 추정)";const remaining=document.createElement("strong");remaining.className="saving-remaining";remaining.textContent=Number(s.current||0)>=Number(s.target)?"목표 달성":"앞으로 "+money(Number(s.target)-Number(s.current||0));const controls=document.createElement("details");const summary=document.createElement("summary");summary.textContent="저축 금액 추가 · 목표 관리";controls.append(summary,addRow,edit,del);wrap.append(line,remaining,bar,progress,estimate,controls);box.append(wrap);
 });
}

function addAsset(){
 const type=$("assetType").value,name=$("assetName").value.trim();
 const raw=$("assetAmount").value,amount=Number(raw);
 if(!name||!validAmount(raw,0)||!Number.isInteger(amount))return alert("항목 이름과 0 이상의 정수 금액을 입력해 주세요.");
 assets.push({id:safeId(),type,name,amount});
 if(saveAll()){$("assetName").value="";$("assetAmount").value="";render();}
}
function editAsset(id){
 const item=assets.find(x=>String(x.id)===String(id));if(!item)return;
 const name=prompt("항목 이름",item.name);if(name===null)return;
 const raw=prompt("금액",item.amount);if(raw===null)return;
 if(!name.trim()||!validAmount(raw,0))return alert("이름과 정수 금액을 확인해 주세요.");
 const old={...item};item.name=name.trim();item.amount=Number(raw);
 if(saveAll())render();else Object.assign(item,old);
}
function renderAssets(){
 const box=$("assetList");box.innerHTML="";
 const a=assets.filter(x=>x.type==="asset").reduce((s,x)=>s+Number(x.amount),0);
 const d=assets.filter(x=>x.type==="debt").reduce((s,x)=>s+Number(x.amount),0);
 $("totalAssets").textContent=money(a);$("totalDebts").textContent=money(d);$("netWorth").textContent=money(a-d);
 const total=a+d;$("wealthAssets").style.width=total?a/total*100+"%":"0%";$("wealthDebts").style.width=total?d/total*100+"%":"0%";$("wealthNote").textContent=!total?"자산과 부채를 등록하면 구성 비율이 표시됩니다.":a===0?"등록된 자산 없이 부채만 있습니다.":"부채는 등록 자산의 "+(d/a*100).toFixed(1)+"%입니다.";
 for(const kind of ["asset","debt"]){const items=assets.filter(x=>x.type===kind);if(!items.length)continue;const heading=document.createElement("div");heading.className="wealth-group";heading.textContent=(kind==="asset"?"자산":"부채")+" · "+money(kind==="asset"?a:d);box.append(heading);items.forEach(x=>{
  const row=document.createElement("div");row.className="transaction";
  const left=document.createElement("div");left.textContent=(x.type==="asset"?"자산 · ":"부채 · ")+x.name;
  const right=document.createElement("div");right.className="tx-right";
  const value=document.createElement("strong");value.textContent=money(x.amount);
  const del=document.createElement("button");del.className="mini del";del.textContent="삭제";
  del.onclick=()=>{
   if(!confirm("이 항목을 삭제할까요?"))return;
   const old=assets;assets=assets.filter(a=>String(a.id)!==String(x.id));
   if(saveAll())render();else assets=old;
  };
  const edit=document.createElement("button");edit.className="mini edit";edit.textContent="수정";edit.onclick=()=>editAsset(x.id);
  const actions=document.createElement("div");actions.className="tx-actions";actions.append(edit,del);
  right.append(value,actions);row.append(left,right);box.append(row);
 });
 }
 if(!assets.length)box.innerHTML='<div class="empty">자산과 부채를 등록해 보세요.</div>';
}

function toggleRepeatSchedule(){
 const weekly=$("repeatFrequency").value==="weekly";
 $("repeatMonthlySchedule").classList.toggle("hidden",weekly);
 $("repeatWeeklySchedule").classList.toggle("hidden",!weekly);
}
function resetRepeatForm(){
 editingRepeatId=null;
 $("repeatType").value="expense";
 $("repeatAmount").value="";
 $("repeatCategory").selectedIndex=0;
 $("repeatMemo").value="";
 $("repeatFrequency").value="monthly";
 $("repeatDay").value="1";
 $("repeatWeekday").value="1";
 $("repeatFormTitle").textContent="새 고정 항목 등록";
 $("repeatSubmit").textContent="고정 항목 저장";
 $("repeatCancel").classList.add("hidden");
 toggleRepeatSchedule();
}
function addRepeat(){
 const raw=$("repeatAmount").value,amount=Number(raw);
 const memo=$("repeatMemo").value.trim();
 const frequency=$("repeatFrequency").value;
 if(!validAmount(raw,1)||!Number.isInteger(amount))return alert("1원 이상의 정수 금액을 입력해 주세요.");
 const item={
  id:editingRepeatId??safeId(),
  type:$("repeatType").value,
  amount,
  category:$("repeatCategory").value,
  memo,
  frequency
 };
 if(frequency==="monthly"){
  const day=Number($("repeatDay").value);
  if(!Number.isInteger(day)||day<1||day>31)return alert("매월 거래일은 1일부터 31일 사이로 입력해 주세요.");
  item.dayOfMonth=day;
 }else{
  item.dayOfWeek=Number($("repeatWeekday").value);
 }
 let old=null;
 if(editingRepeatId!==null){
  const i=repeats.findIndex(x=>String(x.id)===String(editingRepeatId));
  if(i<0)return alert("수정할 고정 항목을 찾을 수 없습니다.");
  old=repeats[i];repeats[i]=item;
 }else repeats.push(item);
 if(saveAll()){resetRepeatForm();render();}
 else if(old){const i=repeats.findIndex(x=>String(x.id)===String(item.id));if(i>=0)repeats[i]=old;}
 else repeats=repeats.filter(x=>String(x.id)!==String(item.id));
}
function editRepeat(id){
 const r=repeats.find(x=>String(x.id)===String(id));if(!r)return;
 editingRepeatId=id;
 $("repeatType").value=r.type==="income"?"income":"expense";
 $("repeatAmount").value=r.amount;
 $("repeatCategory").value=r.category;
 $("repeatMemo").value=r.memo||"";
 $("repeatFrequency").value=r.frequency==="weekly"?"weekly":"monthly";
 $("repeatDay").value=r.dayOfMonth||1;
 $("repeatWeekday").value=String(r.dayOfWeek??1);
 $("repeatFormTitle").textContent="고정 항목 수정";
 $("repeatSubmit").textContent="수정 내용 저장";
 $("repeatCancel").classList.remove("hidden");
 toggleRepeatSchedule();
 $("repeatFormTitle").scrollIntoView({behavior:"smooth",block:"center"});
}
function datesForRepeat(r){
 const [year,month]=selectedMonth.split("-").map(Number);
 const dates=[];
 if(r.frequency==="monthly"){
  const requested=Math.min(31,Math.max(1,Number(r.dayOfMonth||1)));
  const day=Math.min(requested,new Date(year,month,0).getDate());
  dates.push(selectedMonth+"-"+String(day).padStart(2,"0"));
 }else{
  const weekday=Number(r.dayOfWeek??1);
  const lastDay=new Date(year,month,0).getDate();
  for(let day=1;day<=lastDay;day++){
   if(new Date(year,month-1,day).getDay()===weekday){
    dates.push(selectedMonth+"-"+String(day).padStart(2,"0"));
   }
  }
 }
 return dates;
}
function registerRepeat(r){
 const dates=datesForRepeat(r);
 const newDates=dates.filter(date=>!data.some(x=>
  (String(x.repeatId)===String(r.id)&&x.repeatDate===date)||
  (x.repeatId==null&&x.date===date&&x.type===r.type&&Number(x.amount)===Number(r.amount)&&
  x.category===r.category&&(x.memo||"")===(r.memo||""))
 ));
 if(!newDates.length)return alert("등록할 새로운 거래가 없습니다. 이미 모두 등록되었을 수 있어요.");
 if(!confirm(newDates.length+"건의 고정 거래를 등록할까요?"))return;
 const old=data.slice();
 newDates.forEach(date=>data.push({
  id:safeId(),type:r.type,date,amount:r.amount,category:r.category,memo:r.memo||"",repeatId:r.id,repeatDate:date
 }));
 if(saveAll()){render();alert(newDates.length+"건의 고정 거래를 등록했습니다.");}
 else data=old;
}
function renderRepeats(){
 const box=$("repeatList");box.innerHTML="";
 if(!repeats.length){box.innerHTML='<div class="empty">저장된 고정 항목이 없습니다.</div>';return}
 repeats.forEach(r=>{
  const row=document.createElement("div");row.className="transaction";
  const left=document.createElement("div");
  const schedule=r.frequency==="monthly"?"매월 "+(r.dayOfMonth||1)+"일":"매주 "+DAY_NAMES[Number(r.dayOfWeek??1)];
  const title=document.createElement("div");title.className="tx-title";
  title.textContent=(r.memo||r.category)+" · "+schedule;
  const detail=document.createElement("div");detail.className="small";
  detail.textContent=(r.type==="income"?"고정 수입":"고정 지출")+" · "+r.category;
  left.append(title,detail);
  const right=document.createElement("div");right.className="tx-right";
  const val=document.createElement("div");val.className="tx-value";val.textContent=money(r.amount);
  const actions=document.createElement("div");actions.className="tx-actions";
  const add=document.createElement("button");add.className="mini edit";add.textContent="이번 달 등록";add.onclick=()=>registerRepeat(r);
  const edit=document.createElement("button");edit.className="mini edit";edit.textContent="수정";edit.onclick=()=>editRepeat(r.id);
  const del=document.createElement("button");del.className="mini del";del.textContent="삭제";
  del.onclick=()=>{
   if(!confirm("이 고정 항목을 삭제할까요?"))return;
   const old=repeats;repeats=repeats.filter(x=>String(x.id)!==String(r.id));
   if(saveAll())render();else repeats=old;
  };
  actions.append(add,edit,del);right.append(val,actions);row.append(left,right);box.append(row);
 });
}

function renderAnalytics(list,expense){
 const previous=monthExpense(monthKey(-1));
 $("monthChange").textContent=previous>0?((expense-previous)/previous*100).toFixed(1)+"%":(expense>0?"신규 지출":"0%");
 const totals=Object.create(null);
 list.filter(x=>x.type==="expense").forEach(x=>totals[x.category]=(totals[x.category]||0)+Number(x.amount));
 const sorted=Object.entries(totals).sort((a,b)=>b[1]-a[1]);$("spendInsight").textContent=sorted.length&&expense>0?sorted[0][0]+" 지출이 전체의 "+(sorted[0][1]/expense*100).toFixed(1)+"%입니다.":"지출을 등록하면 소비 패턴을 확인할 수 있습니다.";
 $("topCategory").textContent=sorted.length?sorted[0][0]:"-";
 const biggest=list.filter(x=>x.type==="expense").sort((a,b)=>b.amount-a.amount)[0];
 $("largestExpense").textContent=biggest?money(biggest.amount):"-";
 const months=Array.from({length:6},(_,i)=>monthKey(i-5));
 const values=months.map(monthExpense);
 $("averageExpense").textContent=money(values.reduce((a,b)=>a+b,0)/6);
 const box=$("categories");box.innerHTML="";
 if(!sorted.length)box.innerHTML='<div class="empty">지출 내역이 없습니다.</div>';
 sorted.forEach(([name,value])=>{
  const row=document.createElement("div");row.className="category-row";
  const label=document.createElement("div");label.className="category-name";label.textContent=name;
  const track=document.createElement("div");track.className="track";
  const fill=document.createElement("div");fill.style.width=(expense>0?value/expense*100:0)+"%";track.append(fill);
  const val=document.createElement("div");val.className="category-value";val.textContent=money(value);
  row.append(label,track,val);box.append(row);
 });
 const trend=$("monthlyTrend");trend.innerHTML="";
 const max=Math.max(1,...values);
 months.forEach((m,i)=>{
  const row=document.createElement("div");row.className="category-row";
  const label=document.createElement("div");label.className="category-name";label.textContent=m.slice(2).replace("-","/");
  const track=document.createElement("div");track.className="track";
  const fill=document.createElement("div");fill.style.width=values[i]/max*100+"%";track.append(fill);
  const val=document.createElement("div");val.className="category-value";val.textContent=money(values[i]);
  row.append(label,track,val);trend.append(row);
 });
}
function budgetPace(key,expense,budget,today){const [y,m]=key.split("-").map(Number),days=new Date(y,m,0).getDate(),current=today.slice(0,7),elapsed=key<current?days:key>current?0:Number(today.slice(8)),remaining=days-elapsed;return {elapsed,days,remaining,time:elapsed/days*100,used:budget>0?expense/budget*100:null,left:budget>0?budget-expense:null,daily:budget>0&&key===current&&remaining>0?Math.max(0,(budget-expense)/remaining):null};}
function renderPace(exp,budget){const today=localDate(),p=budgetPace(selectedMonth,exp,budget,today),current=selectedMonth===today.slice(0,7);$("paceSpent").textContent=p.used===null?"미설정":p.used.toFixed(1)+"%";$("paceTime").textContent=p.elapsed+" / "+p.days+"일";$("timeBar").style.width=p.time+"%";$("budgetLeft").textContent=p.left===null?"예산 미설정":money(p.left);$("budgetRate").textContent=p.used===null?"미설정":p.used.toFixed(1)+"% 사용";$("paceDaily").textContent=p.daily===null?"—":money(Math.floor(p.daily));$("paceDays").textContent=current?p.remaining+"일 남음": "현재 월에서만 제공";$("paceMessage").textContent=p.used===null?"예산 메뉴에서 월 예산을 설정해 주세요.":p.used>100?"예산을 "+money(-p.left)+" 초과했습니다.":!current?"선택한 월의 예산 사용 현황입니다.":p.used>p.time?"월 경과율보다 예산 사용률이 높습니다.": "월 경과율 이내로 예산을 사용하고 있습니다.";}
function render(){
 const list=data.filter(x=>String(x.date||"").startsWith(selectedMonth));
 const inc=list.filter(x=>x.type==="income").reduce((s,x)=>s+Number(x.amount),0);
 const exp=list.filter(x=>x.type==="expense").reduce((s,x)=>s+Number(x.amount),0);
 const budget=Number(budgets[selectedMonth])||0;
 const goal=Number(goals[selectedMonth])||0;
 $("monthLabel").textContent=selectedMonth.replace("-","년 ")+"월";
 $("balance").textContent=money(inc-exp);
 $("income").textContent=money(inc);
 $("expense").textContent=money(exp);
 $("budgetInput").value=budget||"";
 const rate=budget?exp/budget*100:0;
 $("budgetRate").textContent=rate.toFixed(1)+"% 사용";
 $("budgetLeft").textContent=money(budget-exp);
 $("budgetBar").style.width=Math.min(100,rate)+"%";
 $("budgetBar").style.background=rate>100?"#df536c":"";
 $("goalSpent").textContent=money(exp);
 $("goalInput").value=goal||"";
 $("goalLeft").textContent=goal?money(goal-exp):"미설정";
 $("goalBar").style.width=goal?Math.min(100,exp/goal*100)+"%":"0%";
 $("goalStatus").className="goal-status";
 if(!goal)$("goalStatus").textContent="소비 목표를 설정해 보세요.";
 else if(exp===goal){$("goalStatus").textContent="소비 목표 금액에 도달했습니다.";}
 else if(exp>goal){$("goalStatus").classList.add("danger");$("goalStatus").textContent="목표를 "+money(exp-goal)+" 초과했습니다.";}
 else if(exp/goal>=.8){$("goalStatus").classList.add("warn");$("goalStatus").textContent="주의: 소비 목표의 80% 이상을 사용했습니다.";}
 else $("goalStatus").textContent="좋아요! 목표까지 "+money(goal-exp)+" 남았습니다.";
 const today=localDate();const forecastExpense=selectedMonth===today.slice(0,7)?list.filter(x=>x.type==="expense"&&x.date<=today).reduce((a,x)=>a+Number(x.amount),0):exp;const f=forecast(selectedMonth,forecastExpense,budget);$("dailySpend").textContent=f?money(f.daily):"-";$("projectedSpend").textContent=f?money(f.projected):"-";$("dailyBudget").textContent=f&&f.dailyBudget!==null?money(f.dailyBudget-(exp-forecastExpense)/Math.max(1,f.remaining)):"-";$("expenseDelta").textContent=money(exp-monthExpense(monthKey(-1)));$("forecastNote").textContent="현재까지의 지출 속도를 기준으로 한 단순 추정입니다. 미래 달은 표시하지 않습니다.";$("customCategoryList").textContent=customCategories.join(" · ")||"추가된 카테고리 없음";const snap=read(EXTRA.snapshot,null);$("snapshotStatus").textContent=snap?"직전 저장 상태 복구 가능 (기기 내부)":"아직 자동 복구 기록 없음";
 syncTradeUI();
 renderPace(exp,budget);
 renderAllocation(list,budget,goal);
 renderCategoryBudgets();
 renderAnalytics(list,exp);
 renderTransactions();
 renderSavings();
 renderAssets();
 renderRepeats();
}

function backupData(){
 const backup={
  app:"MY BUDGET",
  version:14,
  createdAt:new Date().toISOString(),
  transactions:data,budgets,goals,categoryBudgets,savings,assets,repeats,customCategories
 };
 const blob=new Blob([JSON.stringify(backup,null,2)],{type:"application/json"});
 const url=URL.createObjectURL(blob);
 const a=document.createElement("a");
 a.href=url;a.download="my-budget-backup-"+localDate()+".json";
 document.body.appendChild(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),2000);
}
function validDate(v){
 if(typeof v!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;
 const d=new Date(v+"T00:00:00Z");return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===v;
}
function validateBackup(b){
 if(!validObject(b)||(b.app&&b.app!=="MY BUDGET"))return false;
 if(!Array.isArray(b.transactions)||!validObject(b.budgets))return false;
 const validTransactions=b.transactions.every(x=>
  validObject(x)&&(x.type==="income"||x.type==="expense")&&
  validDate(x.date)&&
  validAmount(x.amount,1)&&
  typeof x.category==="string"
 );
 if(!validTransactions)return false;if(Array.isArray(b.savings)&&b.savings.some(x=>x&&((x.deadline&&!validDate(x.deadline))||(x.contributions!==undefined&&(!Array.isArray(x.contributions)||!x.contributions.every(c=>c&&validDate(c.date)&&validAmount(c.amount,1)))))))return false;if(b.customCategories!==undefined&&(!Array.isArray(b.customCategories)||!b.customCategories.every(x=>typeof x==="string"&&x.length>0&&x.length<=20&&!["all","__proto__","constructor","prototype"].includes(x))))return false;
 const validMap=o=>validObject(o)&&Object.entries(o).every(([k,v])=>/^\d{4}-(0[1-9]|1[0-2])$/.test(k)&&validAmount(v,0));
 if(!validMap(b.budgets)||(b.goals!==undefined&&!validMap(b.goals)))return false;
 if(b.goals!==undefined&&!validObject(b.goals))return false;
 if(b.categoryBudgets!==undefined&&(!validObject(b.categoryBudgets)||!Object.entries(b.categoryBudgets).every(([k,v])=>/^\d{4}-(0[1-9]|1[0-2])$/.test(k)&&validObject(v)&&Object.values(v).every(n=>validAmount(n,1)))))return false;
 for(const k of ["savings","assets","repeats"]){
  if(b[k]!==undefined&&!Array.isArray(b[k]))return false;
 }
 if((b.savings||[]).some(x=>!validObject(x)||!x.name||!validAmount(x.target,1)||!validAmount(x.current??0,0)))return false;
 if((b.assets||[]).some(x=>!validObject(x)||!x.name||!["asset","debt"].includes(x.type)||!validAmount(x.amount,0)))return false;
 if((b.repeats||[]).some(x=>!validObject(x)||!["income","expense"].includes(x.type)||!validAmount(x.amount,1)||!["monthly","weekly"].includes(x.frequency)||(x.frequency==="monthly"&&(!Number.isInteger(x.dayOfMonth)||x.dayOfMonth<1||x.dayOfMonth>31))||(x.frequency==="weekly"&&(!Number.isInteger(x.dayOfWeek)||x.dayOfWeek<0||x.dayOfWeek>6))))return false;
 return true;
}
function restoreData(event){
 const file=event.target.files&&event.target.files[0];if(!file)return;
 if(file.size>10*1024*1024){alert("백업 파일은 10MB 이하만 복원할 수 있습니다.");event.target.value="";return;}
 const reader=new FileReader();
 reader.onload=()=>{
  try{
   const b=JSON.parse(reader.result);
   if(!validateBackup(b))throw Error("invalid");
   if(!confirm("백업 데이터를 복원할까요?\n현재 데이터가 백업 내용으로 교체됩니다."))return;
   const old={data,budgets,goals,categoryBudgets,savings,assets,repeats,customCategories};
   data=b.transactions;
   budgets=b.budgets;
   goals=b.goals||{};
   categoryBudgets=b.categoryBudgets||{};
   savings=b.savings||[];
   assets=b.assets||[];
   repeats=b.repeats||[];customCategories=b.customCategories||[];
   if(saveAll()){fillCategories();resetForm();resetRepeatForm();render();alert("복원이 완료되었습니다.");}
   else{
    data=old.data;budgets=old.budgets;goals=old.goals;
    categoryBudgets=old.categoryBudgets;savings=old.savings;
    assets=old.assets;repeats=old.repeats;customCategories=old.customCategories;
   }
  }catch(e){alert("백업 파일이 올바르지 않습니다. 기존 데이터는 유지했습니다.");}
  finally{event.target.value="";}
 };
 reader.onerror=()=>{alert("파일을 읽을 수 없습니다.");event.target.value="";};
 reader.readAsText(file);
}
function csvCell(value){
 let s=String(value??"");
 if(/^[\s]*[=+\-@]/.test(s))s="'"+s;
 return '"'+s.replace(/"/g,'""')+'"';
}
function exportCSV(){
 const rows=[["날짜","유형","카테고리","내용","금액"],
  ...data.map(x=>[x.date,x.type==="income"?"수입":"지출",x.category,x.memo||"",x.amount])];
 const csv="\uFEFF"+rows.map(r=>r.map(csvCell).join(",")).join("\r\n");
 const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));
 const a=document.createElement("a");a.href=url;a.download="my-budget-transactions.csv";
 document.body.appendChild(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),2000);
}
function clearAllData(){
 if(!confirm("정말 모든 데이터를 삭제할까요?"))return;
 if(!confirm("삭제한 데이터는 복구할 수 없습니다. 먼저 백업했나요?"))return;
 const old={data,budgets,goals,categoryBudgets,savings,assets,repeats};
 data=[];budgets={};goals={};categoryBudgets={};savings=[];assets=[];repeats=[];const oldCategories=customCategories;customCategories=[];
 if(saveAll()){try{moduleStorage.removeItem(EXTRA.snapshot);}catch(_){}fillCategories();resetForm();resetRepeatForm();render();alert("모든 데이터가 초기화되었습니다.");}
 else{
  data=old.data;budgets=old.budgets;goals=old.goals;
  categoryBudgets=old.categoryBudgets;savings=old.savings;
  assets=old.assets;repeats=old.repeats;customCategories=oldCategories;
 }
}


fillCategories();
$("date").value=localDate();
toggleRepeatSchedule();
render();

document.querySelector('[data-click-id="b0"]').addEventListener('click', function(event) { changeMonth(-1); });
document.querySelector('[data-click-id="b1"]').addEventListener('click', function(event) { changeMonth(1); });
document.querySelector('[data-click-id="b2"]').addEventListener('click', function(event) { showTab('home',this); });
document.querySelector('[data-click-id="b3"]').addEventListener('click', function(event) { showTab('manage',this); });
document.querySelector('[data-click-id="b4"]').addEventListener('click', function(event) { showTab('plan',this); });
document.querySelector('[data-click-id="b5"]').addEventListener('click', function(event) { showTab('assets',this); });
document.querySelector('[data-click-id="b6"]').addEventListener('click', function(event) { showTab('settings',this); });
document.querySelector('[data-click-id="b7"]').addEventListener('click', function(event) { chooseTradeType('expense'); });
document.querySelector('[data-click-id="b8"]').addEventListener('click', function(event) { chooseTradeType('income'); });
document.querySelector('[data-change-id="b9"]').addEventListener('change', function(event) { syncTradeUI(); });
document.querySelector('[data-click-id="b10"]').addEventListener('click', function(event) { addTransaction(); });
document.querySelector('[data-click-id="b11"]').addEventListener('click', function(event) { resetForm(); });
document.querySelector('[data-input-id="b12"]').addEventListener('input', function(event) { renderTransactions(); });
document.querySelector('[data-change-id="b13"]').addEventListener('change', function(event) { renderTransactions(); });
document.querySelector('[data-change-id="b14"]').addEventListener('change', function(event) { renderTransactions(); });
document.querySelector('[data-change-id="b15"]').addEventListener('change', function(event) { toggleRepeatSchedule(); });
document.querySelector('[data-click-id="b16"]').addEventListener('click', function(event) { addRepeat(); });
document.querySelector('[data-click-id="b17"]').addEventListener('click', function(event) { resetRepeatForm(); });
document.querySelector('[data-click-id="b18"]').addEventListener('click', function(event) { saveBudget(); });
document.querySelector('[data-click-id="b19"]').addEventListener('click', function(event) { saveCategoryBudget(); });
document.querySelector('[data-click-id="b20"]').addEventListener('click', function(event) { saveGoal(); });
document.querySelector('[data-click-id="b21"]').addEventListener('click', function(event) { addAsset(); });
document.querySelector('[data-click-id="b22"]').addEventListener('click', function(event) { addSavingGoal(); });
document.querySelector('[data-click-id="b23"]').addEventListener('click', function(event) { addCategory(); });
document.querySelector('[data-click-id="b24"]').addEventListener('click', function(event) { backupData(); });
document.querySelector('[data-click-id="b25"]').addEventListener('click', function(event) { exportCSV(); });
document.querySelector('[data-click-id="b26"]').addEventListener('click', function(event) { restoreSnapshot(); });
document.querySelector('[data-change-id="b27"]').addEventListener('change', function(event) { restoreData(event); });
document.querySelector('[data-click-id="b28"]').addEventListener('click', function(event) { document.getElementById('backupFile').click(); });
document.querySelector('[data-click-id="b29"]').addEventListener('click', function(event) { clearAllData(); });
})();
