const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const publicOrigin = 'https://rsdmz9r6s5-prog.github.io';
const base = publicOrigin+'/my-salary/';
const local = 'http://127.0.0.1:8765/';
(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined});
  try {
    const ctx = await browser.newContext({viewport:{width:390,height:844}, serviceWorkers:'block'});
    const requests=[];
    await ctx.route('**/*', async route=>{
      const url=new URL(route.request().url());
      if (url.origin===publicOrigin && url.pathname.startsWith('/my-salary/')) {
        const res=await route.fetch({url:local+url.pathname.slice('/my-salary/'.length)});
        if ((res.headers()['content-type']||'').includes('text/html')) {
          // Simulate the release-only robots policy; CI never sends Google a request.
          return route.fulfill({response:res,body:(await res.text()).replace('content="noindex,nofollow"','content="index,follow"')});
        }
        return route.fulfill({response:res});
      }
      if (url.origin===new URL(local).origin) return route.continue();
      requests.push(url.href);
      if (url.hostname==='www.googletagmanager.com' && url.pathname==='/gtag/js') return route.fulfill({contentType:'application/javascript',body:'window.mockGoogleLoaded=true'});
      return route.abort();
    });
    const page=await ctx.newPage();
    await page.goto(base+'payroll/');
    await page.click('#analytics-prompt-decline');
    await page.fill('#grossPay','9876543');
    assert.equal(await page.evaluate(()=>window.dataLayer),undefined);
    assert.equal(requests.length,0);
    await page.evaluate(()=>{localStorage.removeItem('my-universe-analytics-consent-v1');localStorage.setItem('my-salary-analytics-consent-v1','yes')});
    await page.goto(base+'moment/');
    assert.equal(requests.length,0,'salary-only legacy consent must not extend to personal journal');
    await page.goto(base+'settings/');
    await page.click('#analytics-prompt-decline');
    await page.reload();
    assert.equal(requests.length,0);
    await page.click('#analytics-accept');
    await page.waitForFunction(()=>window.mockGoogleLoaded);
    const tab=await ctx.newPage();
    await tab.goto(base+'payroll/');
    await tab.waitForFunction(()=>window.mockGoogleLoaded);
    await tab.fill('#grossPay','9876543');
    const layer=await tab.evaluate(()=>window.dataLayer.map(args=>Array.from(args)));
    const config=layer.find(x=>x[0]==='config')[2];
    assert.equal(config.send_page_view,false);
    assert.equal(config.allow_google_signals,false);
    assert.equal(config.allow_ad_personalization_signals,false);
    assert.equal(layer[0][2].analytics_storage,'denied');
    assert.equal(layer[1][2].ad_storage,'denied');
    assert.equal(layer[1][2].analytics_storage,'granted');
    const event=layer.find(x=>x[0]==='event')[2];
    assert.equal(event.content_group,'finance');
    assert.equal(event.page_location,base+'payroll/');
    assert.ok(!JSON.stringify(layer).includes('9876543'));
    const count=requests.length;
    await tab.goto(base+'payroll/?secret=123456789');
    assert.equal(await tab.evaluate(()=>window.dataLayer),undefined);
    assert.equal(requests.length,count);
    await tab.goto(base+'payroll/');
    await tab.waitForFunction(()=>window.mockGoogleLoaded);
    await page.click('#analytics-decline');
    await tab.waitForFunction(()=>window['ga-disable-G-Y5SDH8M51K']===true);
    const stopped=requests.length;
    await page.reload();
    assert.equal(requests.length,stopped);
    await page.goto(local+'settings/');
    await page.click('#analytics-accept');
    await page.reload();
    assert.equal(await page.evaluate(()=>window.dataLayer),undefined);
    assert.equal(requests.length,stopped);
    console.log('Consent scopes, revocation across tabs, preview isolation, page-only visit and safe payloads passed using a mock tag.');
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exit(1)});
