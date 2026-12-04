const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const origin = 'http://127.0.0.1:8765';
const paths = ['', 'salary/', 'salary-compare/', 'hourly-pay/', 'tax/', 'net-pay/', 'insurance/', 'tax-checklist/', 'pay-tools/', 'retirement/'];

async function testWidth(browser, width) {
  const page = await browser.newPage({ viewport: { width, height: 844 }, isMobile: true, hasTouch: true });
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
    const fits = await page.evaluate(() => {
      if (document.documentElement.scrollWidth > innerWidth + 1) return false;
      return [...document.querySelectorAll('input,select')].every(el => {
        const r = el.getBoundingClientRect();
        const container = (el.closest('section') || el.closest('main')).getBoundingClientRect();
        return r.left >= container.left && r.right <= container.right + 1;
      });
    });
    assert.ok(fits, path + ' at ' + width);
  }
  await goto('');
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
  await goto('tax-checklist/');
  const box = page.locator('input[type=checkbox]').first();
  await box.check();
  await page.reload();
  assert.equal(await box.isChecked(), true);
  await page.click('#reset');
  await page.reload();
  assert.equal(await box.isChecked(), false);
  assert.deepEqual(errors, []);
  await page.close();
}

(async () => {
  for (const engine of [chromium, webkit]) {
    if (process.env.TEST_ENGINE && process.env.TEST_ENGINE !== engine.name()) continue;
    const executablePath = engine === chromium ? process.env.CHROMIUM_PATH : undefined;
    const browser = await engine.launch({ executablePath });
    try {
      for (const width of [320, 390, 768]) await testWidth(browser, width);
      console.log(engine.name(), 'passed at 320, 390 and 768 CSS pixels');
    } finally { await browser.close(); }
  }
})().catch(error => { console.error(error); process.exit(1); });
