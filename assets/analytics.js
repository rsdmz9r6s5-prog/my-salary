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
  function choose(value) {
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
})();
