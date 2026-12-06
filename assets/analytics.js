/* Optional, advertising-free page measurement. No calculator input or result listeners. */
(() => {
  'use strict';
  const id = 'G-Y5SDH8M51K';
  const origin = 'https://rsdmz9r6s5-prog.github.io';
  const prefix = '/my-salary/';
  const key = 'my-salary-analytics-consent-v1';
  const paths = ['', 'salary/', 'salary-compare/', 'hourly-pay/', 'tax/', 'net-pay/', 'insurance/', 'tax-checklist/', 'pay-tools/', 'retirement/', 'convert/', 'payroll/', 'benefits/', 'credits/', 'work/'].map(p => prefix+p);
  // Do not collect from development, local/offline previews or arbitrary URLs.
  if (location.origin !== origin || !paths.includes(location.pathname.replace(/index\.html$/, ''))) return;
  const pagePath = location.pathname.replace(/index\.html$/, '');
  const pageUrl = origin + pagePath;
  const denied = {analytics_storage:'denied', ad_storage:'denied', ad_user_data:'denied', ad_personalization:'denied'};
  const granted = {...denied, analytics_storage:'granted'};
  let choice = null, started = false;
  try { choice = localStorage.getItem(key); } catch {}
  window['ga-disable-' + id] = true;
  function gtag(){ window.dataLayer.push(arguments); }
  function safeReferrer() {
    try {
      const u = new URL(document.referrer);
      if (!['https:', 'http:'].includes(u.protocol)) return '';
      return u.origin === origin && paths.includes(u.pathname) ? origin+u.pathname : u.origin+'/';
    } catch { return ''; }
  }
  function start() {
    // No tag on query-bearing pages, or arbitrary hash values.
    if (location.search || !['', '#pay', '#raise', '#hours'].includes(location.hash)) return;
    window['ga-disable-' + id] = false;
    if (started) { gtag('consent','update',granted); return; }
    started = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = gtag;
    gtag('consent','default',denied);
    gtag('consent','update',granted);
    gtag('js',new Date());
    gtag('config',id,{
      send_page_view:false,
      allow_google_signals:false,
      allow_ad_personalization_signals:false,
      cookie_prefix:'mysalary',
      cookie_domain:'none',
      cookie_path:prefix,
      page_location:pageUrl,
      page_referrer:safeReferrer(),
      page_title:document.title
    });
    gtag('event','page_view',{send_to:id,page_location:pageUrl,page_referrer:safeReferrer(),page_title:document.title});
    const script=document.createElement('script');
    script.async=true;
    script.referrerPolicy='no-referrer';
    script.src='https://www.googletagmanager.com/gtag/js?id='+id;
    document.head.append(script);
  }
  function stop() {
    window['ga-disable-' + id] = true;
    if (started) gtag('consent','update',denied);
    // Only this service's prefixed cookies; leave the user's other apps alone.
    for (const part of document.cookie.split(';')) {
      const name=part.split('=')[0].trim();
      if (name.startsWith('mysalary_')) document.cookie=name+'=; Max-Age=0; Path='+prefix+'; Secure; SameSite=Lax';
    }
  }
  const panel=document.createElement('details');
  panel.id='analytics-settings';
  panel.open=choice!=='yes'&&choice!=='no';
  const summary=document.createElement('summary');
  summary.textContent='방문 통계 및 개인정보 설정';
  const notice=document.createElement('p');
  notice.textContent='방문 통계는 선택 사항입니다. 동의하면 Google Analytics(Google LLC)에 방문 페이지, 유입 사이트, 브라우저·기기 정보, 쿠키 식별자 및 이용 통계가 전송되어 국외에서 처리될 수 있습니다. 목적은 서비스 이용 현황 파악과 개선입니다. 급여·세금·자산 입력값, 계산 결과, 기록 내용은 분석 이벤트에 포함하지 않습니다. 광고·맞춤 광고는 사용하지 않습니다. 거부해도 계산 기능은 동일하며 아래 버튼에서 언제든 선택을 변경할 수 있습니다. 동의 철회는 향후 수집을 중단하며 기존 집계는 즉시 삭제하지 않습니다.';
  const link=document.createElement('a');
  link.href='https://policies.google.com/technologies/partner-sites?hl=ko';
  link.target='_blank';link.rel='noopener noreferrer';
  link.textContent='Google의 데이터 처리 안내';
  const status=document.createElement('p');status.setAttribute('role','status');
  const actions=document.createElement('div');actions.className='actions';
  const yes=document.createElement('button');yes.id='analytics-accept';yes.type='button';yes.textContent='통계 수집 동의';
  const no=document.createElement('button');no.id='analytics-decline';no.type='button';no.textContent='동의하지 않음 / 철회';
  let prompt = null;
  function reflect(){status.textContent=choice==='yes'?'현재 선택: 통계 수집 동의':choice==='no'?'현재 선택: 수집 거부':'현재 선택: 미동의 (수집하지 않음)';}
  function choose(value) {
    choice=value;
    try {localStorage.setItem(key,value);} catch {}
    if(value==='yes')start();else stop();
    reflect();
    panel.open = false;
    if (prompt) {
      if (prompt.open && typeof prompt.close === 'function') prompt.close();
      prompt.remove();
      prompt = null;
      document.querySelector('h1')?.setAttribute('tabindex','-1');
      document.querySelector('h1')?.focus({preventScroll:true});
    }
  }
  yes.onclick=()=>choose('yes');no.onclick=()=>choose('no');
  actions.append(yes,no);panel.append(summary,notice,link,status,actions);
  (document.querySelector('main')||document.body).append(panel);
  reflect();
  if(choice==='yes')start();
  else if(choice!=='no') {
    const modal = document.createElement('dialog');
    modal.id='analytics-prompt';
    modal.setAttribute('aria-labelledby','analytics-prompt-title');
    modal.setAttribute('aria-describedby','analytics-prompt-description');
    const brand=document.createElement('div');
    brand.className='consent-brand';brand.textContent='MY SALARY · 개인정보 보호';
    const heading=document.createElement('h2');
    heading.id='analytics-prompt-title';heading.textContent='방문 통계 수집에 동의하시겠어요?';
    const description=document.createElement('p');
    description.id='analytics-prompt-description';
    description.textContent='서비스 개선을 위해 방문 통계를 사용합니다. 동의 여부와 관계없이 모든 계산기를 무료로 이용할 수 있습니다.';
    const list=document.createElement('ul');
    for(const item of ['수집: 방문 페이지, 유입 사이트, 기기·브라우저 정보 및 쿠키 식별자','급여·세금 입력값과 계산 결과는 분석 이벤트에 포함하지 않음','Google Analytics(Google LLC)에서 처리하며 국외에서 처리될 수 있음','광고 및 맞춤 광고 미사용']) {
      const li=document.createElement('li');li.textContent=item;list.append(li);
    }
    const more=document.createElement('details');
    const moreTitle=document.createElement('summary');moreTitle.textContent='수집 및 철회 안내';
    more.append(moreTitle,notice.cloneNode(true),link.cloneNode(true));
    const choices=document.createElement('div');choices.className='consent-choices';
    const accept=document.createElement('button');accept.type='button';accept.id='analytics-prompt-accept';accept.textContent='동의하고 시작하기';
    const decline=document.createElement('button');decline.type='button';decline.id='analytics-prompt-decline';decline.textContent='동의 없이 시작하기';
    accept.onclick=()=>choose('yes');decline.onclick=()=>choose('no');
    choices.append(accept,decline);
    modal.append(brand,heading,description,list,more,choices);
    prompt=modal;
    modal.addEventListener('cancel',event=>{event.preventDefault();choose('no');});
    document.body.append(modal);
    if(typeof modal.showModal==='function') {
      try {modal.showModal();} catch {modal.setAttribute('open','');modal.classList.add('consent-inline');}
    } else {modal.setAttribute('open','');modal.classList.add('consent-inline');}
    heading.setAttribute('tabindex','-1');heading.focus({preventScroll:true});
  }
})();
