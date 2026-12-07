/* Page-level, opt-in measurement. The route list is the complete event vocabulary. */
(() => {
  'use strict';
  const id = 'G-Y5SDH8M51K';
  const origin = 'https://rsdmz9r6s5-prog.github.io';
  const prefix = '/my-salary/';
  const rooms = {
    home: [''],
    finance: ['finance/', 'salary-home/', 'salary/', 'salary-compare/', 'hourly-pay/', 'tax/', 'net-pay/', 'insurance/', 'tax-checklist/', 'pay-tools/', 'retirement/', 'convert/', 'payroll/', 'benefits/', 'credits/', 'work/', 'budget/', 'pay/', 'portfolio/'],
    productivity: ['productivity/', 'routine/', 'focus/', 'd-day/'],
    journal: ['journal/', 'moment/'],
    settings: ['settings/']
  };
  const routes = new Map(Object.entries(rooms).flatMap(([room, paths]) => paths.map(path => [prefix + path, room])));
  const pagePath = location.pathname.replace(/index\.html$/, '');
  const room = routes.get(pagePath);
  const robots = document.querySelector('meta[name="robots"]')?.content || '';
  const deployed = room && location.origin === origin && !/noindex/i.test(robots);
  const privatePreview = !deployed;
  const canonical = document.querySelector('link[rel="canonical"]')?.getAttribute('href');
  const settingsPage = canonical === origin + prefix + 'settings/';
  const key = privatePreview ? 'my-universe-preview-consent-v1' : 'my-universe-analytics-consent-v1';
  const legacyKey = 'my-salary-analytics-consent-v1';
  const salaryPage = room === 'finance' && !['finance/', 'pay/', 'budget/', 'portfolio/'].includes(pagePath.slice(prefix.length));
  const pageUrl = origin + pagePath;
  const denied = {analytics_storage:'denied', ad_storage:'denied', ad_user_data:'denied', ad_personalization:'denied'};
  const granted = {...denied, analytics_storage:'granted'};
  let started = false;
  let choice = null;
  function readChoice() {
    try {
      const selected = localStorage.getItem(key);
      if (selected === 'yes' || selected === 'no') return selected;
      // Consent given for the salary service applies to its original tools only.
      if (!privatePreview && salaryPage) return localStorage.getItem(legacyKey);
    } catch { /* Storage denial leaves measurement off. */ }
    return null;
  }
  window['ga-disable-' + id] = true;
  function gtag() { window.dataLayer.push(arguments); }
  function safeReferrer() {
    try {
      const url = new URL(document.referrer);
      if (!['http:', 'https:'].includes(url.protocol)) return '';
      return url.origin === origin && routes.has(url.pathname) ? origin + url.pathname : url.origin + '/';
    } catch { return ''; }
  }
  function start() {
    if (!deployed || choice !== 'yes' || location.search || !['','#pay','#raise','#hours'].includes(location.hash)) return;
    window['ga-disable-' + id] = false;
    if (started) {
      gtag('consent','update',granted);
      return;
    }
    started = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = gtag;
    gtag('consent','default',denied);
    gtag('consent','update',granted);
    gtag('js',new Date());
    // Fixed page labels omit dynamic journal, budget, portfolio and timer text.
    const label = 'MY / ' + (pagePath.slice(prefix.length).replace(/\/$/,'') || 'home');
    gtag('config',id,{
      send_page_view:false, allow_google_signals:false, allow_ad_personalization_signals:false,
      cookie_prefix:'mysalary', cookie_domain:'none', cookie_path:prefix,
      page_location:pageUrl, page_referrer:safeReferrer(), page_title:label
    });
    gtag('event','page_view',{send_to:id,page_location:pageUrl,page_referrer:safeReferrer(),page_title:label,content_group:room});
    const tag = document.createElement('script');
    tag.async = true;
    tag.referrerPolicy = 'no-referrer';
    tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.append(tag);
  }
  function stop() {
    window['ga-disable-' + id] = true;
    if (started) gtag('consent','update',denied);
    if (privatePreview) return;
    for (const part of document.cookie.split(';')) {
      const name = part.split('=')[0].trim();
      if (name.startsWith('mysalary_')) document.cookie = name+'=; Max-Age=0; Path='+prefix+'; Secure; SameSite=Lax';
    }
  }
  const target = document.getElementById('analytics-controls');
  const status = document.createElement('p');
  status.setAttribute('role','status');
  function reflect() {
    const selected = choice === 'yes' ? '수집 동의' : choice === 'no' ? '수집 거부' : '미동의';
    status.textContent = privatePreview ? '검수 환경 · 외부 전송 꺼짐 · 선택: '+selected : '방문 통계: '+selected;
  }
  function dismissPrompt() {
    const dialog=document.getElementById('analytics-prompt');
    if (!dialog) return;
    if (dialog.open && typeof dialog.close==='function') dialog.close();
    dialog.remove();
    const heading=document.querySelector('h1');
    heading?.setAttribute('tabindex','-1');
    heading?.focus({preventScroll:true});
  }
  function choose(value) {
    dismissPrompt();
    try {
      localStorage.setItem(key,value);
      if (!privatePreview && value === 'no') localStorage.removeItem(legacyKey);
    } catch {
      choice = 'no';
      stop();
      status.textContent = '선택을 저장할 수 없어 현재 화면의 통계 수집을 껐어요.';
      return;
    }
    choice = value;
    if (choice === 'yes') start(); else stop();
    reflect();
  }
  if (target || settingsPage) {
    const panel = document.createElement('div');
    panel.id = 'analytics-settings';
    const notice = document.createElement('p');
    notice.textContent = '동의하면 방문한 도구와 공간, 유입 사이트, 기기 정보, 쿠키 식별자가 Google Analytics(Google LLC)로 전송되어 국외에서 처리될 수 있어요. 방문 통계와 서비스 개선에 사용하며 설정에서 언제든 향후 수집을 중지할 수 있어요.';
    const link = document.createElement('a');
    link.href = 'https://policies.google.com/technologies/partner-sites?hl=ko';
    link.target = '_blank'; link.rel = 'noopener noreferrer';
    link.textContent = 'Google의 데이터 처리 안내';
    const actions = document.createElement('div'); actions.className='actions';
    for (const [value,label,control] of [['yes','방문 통계 동의','analytics-accept'],['no','거부 · 동의 철회','analytics-decline']]) {
      const button = document.createElement('button');
      button.id=control; button.type='button'; button.textContent=label;
      button.onclick=()=>choose(value);
      actions.append(button);
    }
    panel.append(notice,link,status,actions);
    (target || document.querySelector('main')).append(panel);
  }
  function synchronize() {
    const next = readChoice();
    if (next !== null) dismissPrompt();
    if (next !== choice) {
      choice = next;
      if (choice === 'yes') start(); else stop();
    }
    reflect();
  }
  addEventListener('storage',event=>{
    if (event.key === key || event.key === legacyKey || event.key === null) synchronize();
  });
  addEventListener('pageshow',synchronize);
  synchronize();
  if (deployed && choice===null) {
    const modal = document.createElement('dialog');
    modal.id='analytics-prompt';
    modal.setAttribute('aria-labelledby','analytics-prompt-title');
    modal.setAttribute('aria-describedby','analytics-prompt-description');
    const brand=document.createElement('div');
    brand.className='consent-brand';brand.textContent='MY · 개인정보 보호';
    const heading=document.createElement('h2');
    heading.id='analytics-prompt-title';heading.textContent='방문 통계 수집에 동의하시겠어요?';
    const description=document.createElement('p');
    description.id='analytics-prompt-description';
    description.textContent='서비스 개선을 위해 방문 통계를 사용합니다. 동의 여부와 관계없이 모든 도구를 무료로 이용할 수 있습니다.';
    const list=document.createElement('ul');
    for(const item of ['수집: 방문 페이지, 유입 사이트, 기기·브라우저 정보 및 쿠키 식별자','급여·세금 입력값, 금융 기록, 일기와 계산 결과는 분석 이벤트에 포함하지 않음','Google Analytics(Google LLC)에서 처리하며 국외에서 처리될 수 있음','광고 및 맞춤 광고 미사용']) {
      const li=document.createElement('li');li.textContent=item;list.append(li);
    }
    const more=document.createElement('details');
    const moreTitle=document.createElement('summary');moreTitle.textContent='수집 및 철회 안내';
    const details=document.createElement('p');
    details.textContent='동의는 선택 사항이며 환경 설정에서 언제든 철회할 수 있습니다.';
    more.append(moreTitle,details);
    const choices=document.createElement('div');choices.className='consent-choices';
    const accept=document.createElement('button');accept.type='button';accept.id='analytics-prompt-accept';accept.textContent='동의하고 시작하기';
    const decline=document.createElement('button');decline.type='button';decline.id='analytics-prompt-decline';decline.textContent='동의 없이 시작하기';
    accept.onclick=()=>choose('yes');decline.onclick=()=>choose('no');
    choices.append(accept,decline);
    modal.append(brand,heading,description,list,more,choices);
    
    modal.addEventListener('cancel',event=>{event.preventDefault();choose('no');});
    document.body.append(modal);
    if(typeof modal.showModal==='function') {
      try {modal.showModal();} catch {modal.setAttribute('open','');modal.classList.add('consent-inline');}
    } else {modal.setAttribute('open','');modal.classList.add('consent-inline');}
    heading.setAttribute('tabindex','-1');heading.focus({preventScroll:true});
  }
})();
