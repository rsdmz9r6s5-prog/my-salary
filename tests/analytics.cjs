const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const publicOrigin='https://rsdmz9r6s5-prog.github.io';
const base=publicOrigin+'/my-salary/';
(async()=>{
  const browser=await chromium.launch();
  try {
    const page=await browser.newPage({viewport:{width:390,height:844}});
    const requests=[];
    await page.route('**/*', async route=>{
      const url=new URL(route.request().url());
      if(url.origin===publicOrigin&&url.pathname.startsWith('/my-salary/')){
        const res=await route.fetch({url:'http://127.0.0.1:8765/'+url.pathname.slice('/my-salary/'.length)});
        return route.fulfill({response:res});
      }
      requests.push(url.href);
      if(url.hostname==='www.googletagmanager.com')return route.fulfill({contentType:'application/javascript',body:'window.mockGoogleLoaded = true;'});
      return route.abort();
    });
    await page.goto(base+'payroll/');
    assert.equal(requests.length,0);
    assert.equal(await page.evaluate(()=>window.dataLayer),undefined);
    await page.click('#analytics-decline');
    await page.reload();
    assert.equal(requests.length,0);
    await page.locator('#analytics-settings summary').click();
    await page.fill('#grossPay','9876543');
    await page.click('#analytics-accept');
    await page.waitForFunction(()=>window.mockGoogleLoaded);
    assert.equal(requests.filter(x=>x.includes('googletagmanager.com')).length,1);
    const layer=await page.evaluate(()=>window.dataLayer.map(x=>Array.from(x)));
    const cfg=layer.find(x=>x[0]==='config')[2];
    assert.equal(cfg.send_page_view,false);
    assert.equal(cfg.allow_google_signals,false);
    assert.equal(cfg.allow_ad_personalization_signals,false);
    assert.equal(layer.find(x=>x[0]==='event')[2].page_location,base+'payroll/');
    assert.ok(!JSON.stringify(layer).includes('9876543'));
    assert.equal(layer[0][2].analytics_storage,'denied');
    assert.equal(layer[1][2].ad_storage,'denied');
    assert.equal(layer[1][2].analytics_storage,'granted');
    await page.fill('#grossPay','7654321');
    assert.ok(!JSON.stringify(await page.evaluate(()=>window.dataLayer)).includes('7654321'));
    await page.click('#analytics-decline');
    assert.equal(await page.evaluate(()=>window['ga-disable-G-Y5SDH8M51K']),true);
    const count=requests.length;
    await page.reload();
    assert.equal(requests.length,count);
    await page.locator('#analytics-settings summary').click();
    await page.click('#analytics-accept');
    await page.waitForFunction(()=>window.mockGoogleLoaded);
    const again=requests.length;
    await page.goto(base+'payroll/?secret=123456789');
    assert.equal(requests.length,again);
    assert.equal(await page.evaluate(()=>window.dataLayer),undefined);
    console.log('Consent, revocation, no pre-consent tag, explicit page view and data minimization checks passed (mock tag)');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exit(1)});
