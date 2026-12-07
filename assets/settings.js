(() => {
  'use strict';
  const el=id=>document.getElementById(id);
  const data=window.UniverseData;
  const theme=el('theme'), scope=el('scope'), file=el('restore-file');
  const controls=['backup','erase','recover','restore'];
  const labels=Object.fromEntries(Array.from(scope.options, opt=>[opt.value,opt.textContent]));
  let pending=null, reading=0, busy=false;
  function report(message) { el('data-status').textContent=message; }
  function explain(error) {
    if (error.name==='QuotaExceededError') return '저장 공간이 부족합니다. 현재 기록을 백업한 뒤 기기 공간을 확보하세요.';
    if (error.name==='SecurityError') return '이 브라우저에서 기기 저장소를 사용할 수 없습니다. 일반 브라우저로 다시 열어주세요.';
    return '파일 형식이나 저장 기록을 확인하세요. 필요하면 기존 앱에서 다시 백업하세요.';
  }
  function applyTheme(value) {
    const dark=value==='dark'||value==='system'&&matchMedia('(prefers-color-scheme: dark)').matches;
    document.documentElement.dataset.theme=dark?'dark':'light';
    window.dispatchEvent(new CustomEvent('my-theme-change',{detail:{preference:value,resolved:dark?'dark':'light'}}));
  }
  function loadTheme() {
    try {
      theme.value=data.storage('home').getItem('theme')||'system';
      applyTheme(theme.value);
    } catch(error) { el('theme-status').textContent=explain(error); }
  }
  theme.addEventListener('change',()=>{
    try {
      data.storage('home').setItem('theme',theme.value);
      applyTheme(theme.value);
      el('theme-status').textContent='테마를 저장했어요.';
    } catch(error) { loadTheme(); el('theme-status').textContent=explain(error); }
  });
  function refresh() {
    scope.disabled=busy;
    file.disabled=busy;
    for(const id of controls) el(id).disabled=busy||(id==='restore'&&!pending);
  }
  function clearFile() {
    reading++;
    pending=null;
    file.value='';
    el('restore-summary').textContent='';
    refresh();
  }
  function mutate(action,success) {
    if(busy) return;
    busy=true; refresh();
    try { action(); clearFile(); loadTheme(); report(success); }
    catch(error){ report(error.message.includes('직전 상태')?error.message:explain(error)); }
    finally { busy=false; refresh(); }
  }
  scope.addEventListener('change',()=>{ clearFile(); report(''); });
  el('backup').addEventListener('click',()=>{
    if(busy) return;
    busy=true;
    refresh();
    try {
      const backup=data.exportBackup(scope.value);
      const url=URL.createObjectURL(new Blob([JSON.stringify(backup,null,2)],{type:'application/json'}));
      const link=document.createElement('a');
      link.href=url;
      link.download='MY-'+scope.value+'-'+backup.createdAt.slice(0,10)+'.json';
      document.body.append(link); link.click(); link.remove();
      setTimeout(()=>URL.revokeObjectURL(url),60000);
      report('백업 파일을 준비했어요. 기기의 다운로드 또는 파일 저장 위치를 확인하세요.');
    } catch(error){ report(explain(error)); }
    finally { busy=false; refresh(); }
  });
  file.addEventListener('change',async()=>{
    const current=++reading;
    const selected=file.files?.[0];
    pending=null; refresh();
    if(!selected) { clearFile(); return; }
    el('restore-summary').textContent='파일을 확인하는 중입니다.';
    try {
      if(selected.size>10*1024*1024) throw new Error('size');
      const parsed=JSON.parse(await selected.text());
      if(current!==reading) return;
      if(parsed?.app!=='MY UNIVERSE'||parsed.version!==1||!parsed.services||Array.isArray(parsed.services)) throw new Error('format');
      const names=Object.keys(parsed.services);
      if(!names.length||names.some(s=>!data.services.includes(s))) throw new Error('scope');
      const included=scope.value==='all'?names:[scope.value];
      for(const s of included) {
        const record=parsed.services[s];
        if(!record||typeof record!=='object'||Array.isArray(record)) throw new Error('scope');
        for(const [key,raw] of Object.entries(record)) data.validate(s,key,raw);
      }
      pending={parsed,scope:scope.value};
      el('restore-summary').textContent='복원 대상 · '+included.map(s=>labels[s]).join(', ');
      report('복원하면 해당 공간의 현재 기록을 바꿉니다.');
    } catch(error) {
      if(current!==reading) return;
      clearFile();
      report(error.message==='size'?'10MB 이하의 백업 파일을 선택하세요.':'선택한 범위의 올바른 MY 통합 백업이 아닙니다. 기존 앱 백업은 해당 도구의 가져오기를 사용하세요.');
    } finally { refresh(); }
  });
  el('restore').addEventListener('click',()=>{
    if(!pending||busy) return;
    if(!confirm(el('restore-summary').textContent+'\n이 공간의 현재 기록을 파일 내용으로 교체할까요?')) return;
    mutate(()=>data.restoreBackup(pending.parsed,pending.scope),'파일의 기록을 복원했어요.');
  });
  el('recover').addEventListener('click',()=>{
    if(!confirm(labels[scope.value]+'의 기록을 마지막 복원 전 상태로 되돌릴까요?')) return;
    mutate(()=>data.recover(scope.value),'마지막 복원 전 기록을 다시 불러왔어요.');
  });
  el('erase').addEventListener('click',()=>{
    if(!confirm(labels[scope.value]+'의 통합 기록과 복구 사본을 삭제할까요? 파일 백업이 있어야 복원할 수 있습니다.')) return;
    mutate(()=>data.reset(scope.value),'선택한 범위의 통합 기록과 복구 사본을 삭제했어요.');
  });
  loadTheme();
  refresh();
})();
