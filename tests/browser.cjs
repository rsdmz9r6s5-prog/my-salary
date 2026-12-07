const { chromium, webkit, firefox } = require('playwright');
const assert = require('node:assert/strict');
const origin = 'http://127.0.0.1:8765';
const paths = ['salary-home/', 'salary/', 'salary-compare/', 'hourly-pay/', 'tax/', 'net-pay/', 'insurance/', 'tax-checklist/', 'pay-tools/', 'retirement/', 'benefits/', 'convert/', 'work/', 'credits/', 'payroll/'];

async function testWidth(browser, width) {
  const page = await browser.newPage({ viewport: { width, height: 844 }, isMobile: browser.browserType().name() !== "firefox" && width < 768, hasTouch: width < 1024 });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', r => {
    if (new URL(r.url()).origin !== origin || r.method() !== 'GET' || new URL(r.url()).search) errors.push(r.url());
  });
  const goto = path => page.goto(origin + '/' + path);
  const fill = (id, value) => page.locator('#' + id).fill(value);
  const output = async (id, pattern) => assert.match(await page.locator('#' + id).innerText(), pattern);
  for (const path of paths) {
    assert.equal((await goto(path)).status(), 200, path);
    const fits = await page.evaluate(expectedWidth => {
      if (document.documentElement.scrollWidth > expectedWidth + 1 || Math.abs(innerWidth - expectedWidth) > 1) return false;
      return [...document.querySelectorAll('input,select')].every(el => {
        const r = el.getBoundingClientRect();
        const container = (el.closest('section') || el.closest('main')).getBoundingClientRect();
        const label = el.closest('label')?.getBoundingClientRect() || container;
        return r.left >= container.left - 1 && r.right <= container.right + 1 && r.left >= label.left - 1 && r.right <= label.right + 1;
      });
    }, width);
    assert.ok(fits, path + ' at ' + width);
  }
  await goto('salary-home/');
  await output('payResult', /2,508,000원/);
  await output('hoursResult', /8시간 0분/);
  await fill('start', '22:00');
  await fill('end', '06:00');
  await output('hoursResult', /7시간 0분/);
  await fill('rest', '0.5');
  await output('hoursResult', /확인/);
  await goto('insurance/');
  await output('out', /142,500원/);
  await output('out', /107,850원/);
  await output('out', /14,170원/);
  await output('out', /27,000원/);
  await fill('pay','5000000');
  await page.selectOption('#insMonth','10');
  await output('out',/장기요양 23,620원/);
  await page.selectOption('#insMonth','11');
  await output('out',/장기요양 23,610원/);
  await goto('pay-tools/');
  await fill('holiday', '540');
  await fill('night', '120');
  await output('premium-result', /72,000원/);
  await goto('retirement/');
  await page.selectOption('#eligible', 'yes');
  await output('out', /6,000,000원/);
  await goto('tax/');
  await fill('base', '50000000');
  await output('income-result', /6,240,000원/);
  await fill('gross', '30000000');
  await fill('paid', '120000');
  await fill('due', '110000');
  await page.click('#save');
  await page.reload();
  await output('result', /10,000원/);
  await fill('year', '2025');
  await page.locator('#year').blur();
  assert.equal(await page.inputValue('#paid'), '');
  await fill('year', '2026');
  await page.locator('#year').blur();
  assert.equal(await page.inputValue('#paid'), '120000');
  await page.click('#clear');
  await page.reload();
  assert.equal(await page.inputValue('#paid'), '');
  const damaged = await page.evaluate(() => {
    const {salary} = JSON.parse(localStorage.getItem('my-universe.1/manifest'));
    const key = 'my-universe.1/salary/' + salary.active;
    const value = localStorage.getItem(key);
    localStorage.setItem(key,'{broken');
    return {key,value};
  });
  await page.reload();
  await output('status',/읽을 수 없습니다/);
  assert.equal(await page.evaluate(key=>localStorage.getItem(key), damaged.key), '{broken');
  // Restore only the synthetic test fixture, after verifying that the app did not overwrite it.
  await page.evaluate(({key,value})=>localStorage.setItem(key,value), damaged);
  await goto('tax-checklist/');
  const box = page.locator('input[type=checkbox]').first();
  await box.check();
  await page.reload();
  assert.equal(await box.isChecked(), true);
  await page.click('#reset');
  await page.reload();
  assert.equal(await box.isChecked(), false);
  await goto('payroll/');
  await outputFor('[data-tool=payroll] output', /74,350원/);
  await fill('insuranceBase','5000000');
  await page.selectOption('#insMonth','10');
  await outputFor('[data-tool=payroll] output',/장기요양\s+23,620원/);
  await page.selectOption('#insMonth','11');
  await outputFor('[data-tool=payroll] output',/장기요양\s+23,610원/);
  await fill('exempt','3300000');
  await outputFor('[data-tool=payroll] output', /확인/);
  await page.locator('[data-tool=payroll] .actions button').last().click();
  await outputFor('[data-tool=payroll] output', /74,350원/);
  await page.selectOption('#salaryPeriod','12');
  await fill('grossPay','38400000');
  await outputFor('[data-tool=payroll] output',/74,350원/);
  await page.locator('[data-tool=payroll] .actions button').first().click();
  await page.waitForFunction(() => /복사|선택/.test(document.querySelector('[data-tool=payroll] .actions [role=status]').textContent));
  await goto('convert/');
  await outputFor('[data-tool=minimum] output', /기준 충족/);
  await page.selectOption('#yearMin','2027');
  await outputFor('[data-tool=minimum] output', /79,420원/);
  await goto('work/');
  await fill('workDate','2024-02-29');
  await fill('anchor','2024-03-01');
  await page.click('#addShift');
  await output('totals',/주간 8시간 0분\n월간 0시간/);
  await page.locator('#entries button').click();
  await output('totals',/주간 0시간/);
  await goto('benefits/');
  await fill('hired','2014-10-02');
  await fill('left','2017-09-16');
  await fill('earnings','8155000');
  await outputFor('[data-tool=average] output', /1080일.*92일/);
  await outputFor('[data-tool=average] output', /88,641/);
  await page.check('#benefitOk');
  await outputFor('[data-tool=benefit] output', /66,048원/);
  await goto('credits/');
  await fill('pensionSaving','9000000');
  await fill('irp','4000000');
  await outputFor('[data-tool=credits] output', /1,350,000원/);
  await page.locator('a[href="../tax/"]').click();
  assert.equal(new URL(page.url()).pathname,'/tax/');
  async function outputFor(selector,pattern) { assert.match(await page.locator(selector).innerText(),pattern); }
  assert.deepEqual(errors, []);
  await page.close();
}

(async () => {
  for (const engine of [chromium, webkit, firefox]) {
    if (process.env.TEST_ENGINE && process.env.TEST_ENGINE !== engine.name()) continue;
    const executablePath = engine === chromium ? process.env.CHROMIUM_PATH : undefined;
    const browser = await engine.launch({ executablePath });
    try {
      for (const width of [320, 375, 390, 430, 768, 1024, 1440]) await testWidth(browser, width);
      const offline = await browser.newPage();
      const requests = [];
      offline.on('request',r => { if (/^https?:/.test(r.url())) requests.push(r.url()); });
      await offline.goto('file:///tmp/my-salary-review.html');
      const frame = offline.frameLocator('iframe');
      await offline.evaluate(() => { location.hash = 'salary-home/'; });
      await frame.locator('a[data-page="payroll/"]').click();
      await frame.locator('#grossPay').fill('3200000');
      assert.match(await frame.locator('[data-tool=payroll] output').innerText(),/74,350원/);
      await frame.locator('#insuranceBase').fill('5000000');
      for (const [month,amount] of [['10','23,620원'],['11','23,610원']]) {
        await frame.locator('#insMonth').selectOption(month);
        assert.ok((await frame.locator('[data-tool=payroll] output').innerText()).includes(amount));
      }
      assert.deepEqual(requests,[]);
      await offline.close();
      console.log(engine.name(), 'passed all seven widths');
    } finally { await browser.close(); }
  }
})().catch(error => { console.error(error); process.exit(1); });
