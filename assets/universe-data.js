/* MY's storage facade. Only the keys inventoried from the eight apps can enter a backup. */
(function (root) {
  'use strict';
  const services = Object.freeze(['salary','budget','pay','portfolio','routine','focus','dday','moment','home']);
  const prefix = 'my-universe.1/';
  const manifestKey = prefix + 'manifest';
  const primary = {pay:'my-pay-app.v1',focus:'my-focus-app.v1',dday:'my-d-day-app.v1',moment:'my-moment-app.v1'};
  const budgetKeys = ['myBudgetData','myBudgetBudgets','myBudgetGoals','myBudgetCategoryBudgets10','myBudgetSavings10','myBudgetAssets10','myBudgetRepeats10','myBudgetCategories14','myBudgetTheme14','myBudgetSnapshot14'];
  const unsafe = new Set(['__proto__','prototype','constructor']);
  const object = x => x !== null && typeof x === 'object' && !Array.isArray(x);
  const text = (x,max=10000) => typeof x === 'string' && x.length <= max;
  const date = x => text(x,10) && /^\d{4}-\d\d-\d\d$/.test(x) && Number.isFinite(Date.parse(x)) && new Date(x).toISOString().slice(0,10) === x;
  const month = x => /^\d{4}-(0[1-9]|1[0-2])$/.test(x);
  const numeric = x => typeof x === 'number' || typeof x === 'string' && x.trim() !== '';
  const cash = (x,min=0) => numeric(x) && Number.isSafeInteger(Number(x)) && Number(x)>=min;
  const finite = x => typeof x === 'number' && Number.isFinite(x);
  const uniqueIds = rows => new Set(rows.map(x=>String(x.id))).size === rows.length;
  function fail(message='백업 형식 또는 저장값을 확인하세요.') { throw new Error(message); }
  function serviceName(s) {
    if (s === 'd-day') return 'dday';
    if (!services.includes(s)) fail('알 수 없는 서비스입니다.');
    return s;
  }
  function allows(service,k) {
    if (service==='budget') return budgetKeys.includes(k);
    if (service==='salary') return /^(my-salary-tax-|salary-checklist-)(20\d\d|2100)$/.test(k);
    if (service==='routine') return /^(myRoutine\.v1|previewRoutine2\.v1)(\.previous)?$/.test(k);
    if (service==='portfolio') return k==='myportfolio-lite-v1';
    if (service==='home') return ['theme','favorites','recent'].includes(k);
    return k===primary[service] || k===primary[service]+'.previous' ||
      service==='focus' && [primary.focus+'.timer',primary.focus+'.timer.minutes'].includes(k);
  }
  function parse(raw) {
    if (typeof raw !== 'string' || raw.length>10*1024*1024) fail();
    return JSON.parse(raw,(key,value)=>{
      if (unsafe.has(key) || typeof value==='number'&&!Number.isFinite(value)) fail();
      return value;
    });
  }
  function validRule(r) {
    return object(r) && date(r.start) && finite(r.target) && r.target>=.01 && r.target<=100000 &&
      text(r.unit,15) && Array.isArray(r.days) && r.days.length>0 && r.days.every(d=>Number.isInteger(d)&&d>=0&&d<=6);
  }
  function validRoutine(s) {
    if (!object(s)||s.version!==1||typeof s.dark!=='boolean'||!Array.isArray(s.habits)||!object(s.logs)) return false;
    const ids = new Set();
    for (const h of s.habits) {
      if (!validRule(h)||!text(h.id)||!/^[a-zA-Z0-9-]+$/.test(h.id)||ids.has(h.id)||!text(h.name,60)||!h.name.trim()) return false;
      if (h.end && !(date(h.end)&&h.end>=h.start)) return false;
      if (h.rules && !(Array.isArray(h.rules)&&h.rules.length&&h.rules.every((r,i)=>validRule(r)&&(i?r.start>h.rules[i-1].start:r.start===h.start)))) return false;
      ids.add(h.id);
    }
    return Object.entries(s.logs).every(([d,rows])=>date(d)&&object(rows)&&Object.entries(rows).every(([id,n])=>ids.has(id)&&finite(n)&&n>=0&&n<=100000));
  }
  function validBudget(k,v) {
    switch (k) {
      case 'myBudgetTheme14': return typeof v==='boolean';
      case 'myBudgetCategories14': return Array.isArray(v)&&v.every(c=>text(c,20)&&c.trim()&&!unsafe.has(c)&&c!=='all');
      case 'myBudgetBudgets': case 'myBudgetGoals':
        return object(v)&&Object.entries(v).every(([m,n])=>month(m)&&cash(n));
      case 'myBudgetCategoryBudgets10':
        return object(v)&&Object.entries(v).every(([m,b])=>month(m)&&object(b)&&Object.values(b).every(n=>cash(n,1)));
      case 'myBudgetSnapshot14':
        return object(v)&&object(v.previous)&&Object.keys(v.previous).every(key=>budgetKeys.slice(0,8).includes(key))&&
          budgetKeys.slice(0,8).every(key=>Object.hasOwn(v.previous,key)&&(v.previous[key]===null||validate('budget',key,v.previous[key])));
      default:
        if (!Array.isArray(v)||!v.every(x=>object(x)&&(text(x.id,200)||Number.isSafeInteger(x.id)))||!uniqueIds(v)) return false;
        if (k==='myBudgetData') return v.every(x=>date(x.date)&&cash(x.amount,1)&&['income','expense'].includes(x.type)&&text(x.category)&&(!Object.hasOwn(x,'memo')||text(x.memo)));
        if (k==='myBudgetSavings10') return v.every(x=>text(x.name)&&cash(x.target,1)&&cash(x.current??0)&&(!x.deadline||date(x.deadline))&&(!x.contributions||Array.isArray(x.contributions)&&x.contributions.every(c=>object(c)&&date(c.date)&&cash(c.amount,1))));
        if (k==='myBudgetAssets10') return v.every(x=>text(x.name)&&['asset','debt'].includes(x.type)&&cash(x.amount));
        return v.every(x=>['income','expense'].includes(x.type)&&cash(x.amount,1)&&(x.frequency==='monthly'&&Number.isInteger(x.dayOfMonth)&&x.dayOfMonth>=1&&x.dayOfMonth<=31||x.frequency==='weekly'&&Number.isInteger(x.dayOfWeek)&&x.dayOfWeek>=0&&x.dayOfWeek<=6));
    }
  }
  function validValue(s,k,v) {
    if (s==='budget') return validBudget(k,v);
    if (s==='routine') return validRoutine(v);
    if (s==='salary') return k.startsWith('salary-checklist-')
      ? Array.isArray(v)&&v.length<=8&&v.every(x=>typeof x==='boolean')
      : object(v)&&['gross','paid','due'].every(key=>Number.isSafeInteger(v[key])&&v[key]>=0);
    if (s==='portfolio') return object(v)&&['krw','usd','fx'].every(key=>finite(v[key])&&v[key]>=0)&&v.fx>0&&
      Array.isArray(v.items)&&v.items.every(x=>object(x)&&text(x.id,200)&&text(x.symbol,80)&&text(x.sector,80)&&date(x.date)&&text(x.thesis,500)&&['USD','KRW'].includes(x.market)&&['price','qty','cost'].every(p=>finite(x[p])&&x[p]>0))&&uniqueIds(v.items);
    if (s==='home') return Array.isArray(v)&&new Set(v).size===v.length&&v.every(x=>text(x,160)&&/^[\w/-]+$/.test(x));
    if (k.endsWith('.timer')) return Number.isSafeInteger(v)&&v>=0;
    if (k.endsWith('.timer.minutes')) return Number.isInteger(v)&&v>0&&v<=180;
    return object(v)&&v.version===1&&typeof v.dark==='boolean'&&Array.isArray(v.items)&&v.items.every(x=>{
      if (!object(x)||!text(x.id,200)||!text(x.title,200)||!x.title.trim()||!text(x.value)) return false;
      if (s==='moment') return text(x.value,200)&&text(x.note,10000);
      if (s==='dday') return date(x.value);
      return Number(x.value)>0&&Number(x.value)<=1440&&(s!=='pay'||finite(x.rate)&&x.rate>=0&&x.rate<=10000000);
    })&&uniqueIds(v.items);
  }
  function validate(service,key,raw) {
    service=serviceName(service);
    if (!allows(service,key)) fail('이 서비스에 속하지 않는 저장 키입니다.');
    if (service==='home'&&key==='theme') {
      if (!['system','light','dark'].includes(raw)) fail();
    } else if (!validValue(service,key,parse(raw))) fail();
    return true;
  }
  function validRecord(service,record) {
    if (!object(record)) fail();
    for (const [k,raw] of Object.entries(record)) validate(service,k,raw);
    return record;
  }
  function create(storage) {
    const seen = new Map();
    const selectors = scope => scope==='all' ? [...services] : [serviceName(scope)];
    const diskKey = (service,id) => prefix+service+'/'+id;
    const newId = () => globalThis.crypto.randomUUID();
    function manifest() {
      const raw=storage.getItem(manifestKey);
      if (raw===null) return {};
      const m=parse(raw);
      if (!object(m)||Object.keys(m).some(s=>!services.includes(s))) fail('저장 목록이 손상되었습니다. 파일 백업으로 확인하세요.');
      for (const entry of Object.values(m)) {
        if (!object(entry)||typeof entry.active!=='string'||!/^[\w-]+$/.test(entry.active)||
            (entry.previous!==undefined && (typeof entry.previous!=='string'||!/^[\w-]+$/.test(entry.previous)))) fail();
      }
      return m;
    }
    function legacy(service) {
      const record={};
      if (service==='home') return record;
      for (let i=0;i<storage.length;i++) {
        const key=storage.key(i);
        if (key && allows(service,key)) {
          const raw=storage.getItem(key);
          if (raw!==null) { validate(service,key,raw); record[key]=raw; }
        }
      }
      return record;
    }
    function read(service,id) {
      const raw=storage.getItem(diskKey(service,id));
      if (raw===null) fail('저장 기록을 찾을 수 없습니다. 직전 복원이나 백업 파일을 확인하세요.');
      return validRecord(service,parse(raw));
    }
    // Stage records first, then switch one manifest key. Quota failures cannot partially restore.
    function publish(records,keepPrevious) {
      const old=manifest(), next={...old}, staged=[], obsolete=[];
      try {
        for (const [s,record] of Object.entries(records)) {
          validRecord(s,record);
          const id=newId(), entry=old[s];
          let previous=entry?.active;
          if (!entry && keepPrevious) {
            // A corrupt source app can still be repaired from an explicit backup.
            // Its legacy slots never change, including unreadable ones.
            let prior;
            try { prior=legacy(s); } catch (error) {
              if (error.name==='SecurityError'||error.name==='QuotaExceededError') throw error;
              prior={};
            }
            if (Object.keys(prior).length) {
              previous=newId();
              const path=diskKey(s,previous);
              storage.setItem(path,JSON.stringify(prior)); staged.push(path);
            }
          }
          const path=diskKey(s,id);
          storage.setItem(path,JSON.stringify(record)); staged.push(path);
          next[s]=keepPrevious&&previous ? {active:id,previous} : {active:id};
          if (entry?.previous) obsolete.push(diskKey(s,entry.previous));
          if (!keepPrevious&&entry) obsolete.push(diskKey(s,entry.active));
        }
        if (JSON.stringify(old)!==JSON.stringify(manifest())) fail('다른 화면에서 데이터가 변경됐습니다. 새로고침 후 다시 시도하세요.');
        storage.setItem(manifestKey,JSON.stringify(next));
      } catch (error) {
        staged.forEach(k=>storage.removeItem(k));
        throw error;
      }
      obsolete.forEach(k=>storage.removeItem(k));
      Object.keys(records).forEach(s=>seen.delete(s));
    }
    function active(service) {
      let entry=manifest()[service];
      if (!entry) {
        publish({[service]:legacy(service)},false);
        entry=manifest()[service];
      }
      return entry.active;
    }
    function scoped(service) {
      const s=serviceName(service);
      function change(key,value) {
        if (!allows(s,key)) fail();
        if (value!==null) validate(s,key,value);
        const id=active(s);
        const current=read(s,id);
        if (seen.has(s)&&seen.get(s)!==id) fail('복원 또는 초기화가 반영되었습니다. 새로고침 후 다시 입력하세요.');
        if (value===null) delete current[key]; else current[key]=value;
        storage.setItem(diskKey(s,id),JSON.stringify(current));
        seen.set(s,id);
      }
      return {
        getItem(key) {
          if (!allows(s,key)) fail();
          const id=active(s);
          if (!seen.has(s)) seen.set(s,id);
          return read(s,id)[key]??null;
        },
        setItem(key,value){change(key,String(value));},
        removeItem(key){change(key,null);}
      };
    }
    function exportBackup(scope='all') {
      const records={};
      const m=manifest();
      // Export remains available when storage is too full to migrate a copy.
      for (const s of selectors(scope)) records[s]=m[s]?read(s,m[s].active):legacy(s);
      return {app:'MY UNIVERSE',version:1,createdAt:new Date().toISOString(),services:records};
    }
    function restoreBackup(data,scope='all') {
      if (typeof data==='string') data=parse(data);
      if (!object(data)||data.app!=='MY UNIVERSE'||data.version!==1||!object(data.services)) fail();
      const input=Object.keys(data.services);
      if (!input.length||input.some(s=>!services.includes(s))) fail();
      const selected=scope==='all'?input:selectors(scope);
      const records={};
      for(const s of selected) records[s]=validRecord(s,data.services[s]);
      publish(records,true);
    }
    function recover(scope='all') {
      const m=manifest(), selected=selectors(scope);
      const records={};
      for(const s of selected) if(m[s]?.previous) records[s]=read(s,m[s].previous);
      if(!Object.keys(records).length) fail('복원할 직전 상태가 없습니다.');
      publish(records,true);
    }
    function reset(scope='all') {
      publish(Object.fromEntries(selectors(scope).map(s=>[s,{}])),false);
    }
    return {services,validate,storage:scoped,exportBackup,restoreBackup,recover,reset};
  }
  // Merely loading a page should not access storage. Private-mode access may throw.
  let api;
  const instance=()=>api||(api=create(root.localStorage));
  const exposed={create,validate,services};
  for(const name of ['storage','exportBackup','restoreBackup','recover','reset']) exposed[name]=(...args)=>instance()[name](...args);
  if(typeof module!=='undefined'&&module.exports) module.exports=exposed;
  root.UniverseData=exposed;
})(globalThis);
