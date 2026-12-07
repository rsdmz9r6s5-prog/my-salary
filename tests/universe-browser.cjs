'use strict';

const assert = require('node:assert/strict');
const { chromium, firefox, webkit } = require('playwright');
const base = new URL(process.env.REVIEW_URL || 'http://127.0.0.1:8876/my-salary/');
const widths = [320, 375, 390, 430, 768, 1024, 1440];
const rooms = ['finance', 'productivity', 'journal', 'settings'];
const modules = ['budget', 'pay', 'portfolio', 'focus', 'routine', 'd-day', 'moment'];
const calculators = ['salary-home', 'salary', 'salary-compare', 'hourly-pay', 'tax', 'net-pay',
  'insurance', 'tax-checklist', 'pay-tools', 'retirement', 'convert', 'payroll', 'benefits', 'credits', 'work'];
const paths = ['', ...rooms, ...modules, ...calculators];
const url = path => new URL(path ? path + '/' : './', base).href;
const state = {pages: 0, links: new Set(), errors: new Set()};

function monitor(page) {
  page.on('pageerror', e => state.errors.add('JavaScript: ' + e.message + ' at ' + page.url()));
  page.on('console', message => {
    if (message.type() === 'error') state.errors.add('Console: ' + message.text() + ' at ' + page.url());
  });
  page.on('response', response => {
    if (response.status() >= 400) state.errors.add('HTTP ' + response.status() + ' ' + response.url());
  });
  page.on('request', request => {
    const u = new URL(request.url());
    if (['http:', 'https:'].includes(u.protocol) &&
       (u.origin !== base.origin || request.method() !== 'GET' || u.href.includes('qa-private-'))) {
      state.errors.add('Unexpected network request: ' + u.origin + u.pathname);
    }
  });
}

async function inspect(page, path, width) {
  const response = await page.goto(url(path), {waitUntil: 'load'});
  assert.equal(response.status(), 200, path);
  const result = await page.evaluate(limit => {
    const outside = [...document.querySelectorAll('input:not([type=hidden]), select, textarea')].filter(el => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height || getComputedStyle(el).visibility === 'hidden') return false;
      const parent = el.closest('section, article, main, form') || document.body;
      const p = parent.getBoundingClientRect();
      return r.left < -1 || r.right > limit + 1 || r.left < p.left - 1 || r.right > p.right + 1;
    }).map(el => el.id || el.name || el.type);
    return {
      scrollWidth: document.documentElement.scrollWidth, outside,
      title: document.title, main: document.querySelectorAll('main').length,
      links: [...document.querySelectorAll('a[href]')].map(a => a.href)
    };
  }, width);
  assert.ok(result.title.trim(), path + ' title');
  assert.equal(result.main,1,path + ' main landmark');
  assert.ok(result.scrollWidth <= width + 1, path + ' overflow ' + result.scrollWidth + ' > ' + width);
  assert.deepEqual(result.outside,[],path + ' input overflow at ' + width);
  for (const a of result.links) if (a.startsWith(base.href)) state.links.add(a);
  state.pages++;
}

async function checkLinks(request) {
  const html = new Map();
  for (const link of state.links) {
    const target = new URL(link);
    const id = decodeURIComponent(target.hash.slice(1));
    target.hash = '';
    if (!html.has(target.href)) {
      const result = await request.get(target.href);
      assert.ok(result.ok(), 'Broken link ' + target.href);
      html.set(target.href, await result.text());
    }
    if (id) assert.ok(html.get(target.href).includes('id="' + id + '"') ||
      html.get(target.href).includes("id='" + id + "'"), 'Missing fragment ' + link);
  }
}

async function recordLifecycle(page, service, value) {
  await page.goto(url(service));
  const title = 'qa-private-' + service;
  await page.locator('#title').fill(title);
  await page.locator('#value').fill(value);
  if (service === 'pay') await page.locator('#rate').fill('10000');
  if (service === 'moment') await page.locator('#note').fill('Synthetic note');
  await page.locator('#form button[type=submit]').click();
  await page.reload();
  assert.ok((await page.locator('#list').innerText()).includes(title), service + ' save');
  await page.locator('#list').getByRole('button',{name:'수정',exact:true}).click();
  await page.locator('#title').fill(title + '-edited');
  await page.locator('#form button[type=submit]').click();
  await page.locator('#search').fill('qa-not-here');
  assert.ok(!(await page.locator('#list').innerText()).includes(title), service + ' search');
  await page.locator('#search').fill('');
  await page.locator('#list').getByRole('button',{name:'삭제',exact:true}).click();
  await page.reload();
  assert.ok(!(await page.locator('#list').innerText()).includes(title), service + ' delete');
}

async function personalSpaces(page) {
  await page.goto(url('finance'));
  await page.locator('[data-pin="budget"]').click();
  await page.goto(url(''));
  assert.match(await page.locator('#favorites').innerText(), /가계부/);
  await page.locator('#favorites a').click();
  await page.locator('[data-click-id="b3"]').click();
  await page.locator('#amount').fill('1200');
  await page.locator('#memo').fill('가상 거래');
  await page.locator('#submitBtn').click();
  await page.reload();
  await page.locator('[data-click-id="b3"]').click();
  assert.match(await page.locator('#transactions').innerText(), /가상 거래/);
  await page.goto(url('routine'));
  await page.locator('[data-tab="manage"]').click();
  await page.locator('#name').fill('가상 습관');
  await page.locator('#form .primary').click();
  await page.reload();
  assert.match(await page.locator('#habits').innerText(), /가상 습관/);
  await page.goto(url('portfolio'));
  await page.locator('#krw').fill('20000');
  await page.locator('#settings button').click();
  await page.reload();
  assert.equal(await page.locator('#krw').inputValue(), '20000');
  await page.goto(url('settings'));
  await page.locator('#theme').selectOption('dark');
  await page.reload();
  assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
  await page.locator('#scope').selectOption('budget');
  const download = page.waitForEvent('download');
  await page.locator('#backup').click();
  const file = await (await download).path();
  await page.locator('details').filter({has:page.locator('#erase')}).locator('summary').click();
  await page.locator('#erase').click();
  assert.deepEqual(await page.evaluate(()=>UniverseData.exportBackup('budget').services.budget),{});
  await page.locator('#restore-file').setInputFiles(file);
  await page.locator('#restore').click();
  assert.match(await page.evaluate(()=>UniverseData.storage('budget').getItem('myBudgetData')), /가상 거래/);
  await page.waitForFunction(() => navigator.serviceWorker.controller?.state === "activated", null, {timeout: 15000});

}

// Use an origin that actually stops serving. WebKit's protocol offline switch may
// short-circuit a navigation before a service worker gets a fetch event.
async function offlineNavigation(browser) {
  const http = require('node:http');
  const proxy = http.createServer((req, res) => {
    const upstream = http.get(new URL(req.url, base.origin), reply => {
      res.writeHead(reply.statusCode, reply.headers);
      reply.pipe(res);
    });
    upstream.on('error', () => res.destroy());
  });
  await new Promise(resolve => proxy.listen(0, '127.0.0.1', resolve));
  const isolated = new URL(base.pathname, 'http://127.0.0.1:' + proxy.address().port);
  const ctx = await browser.newContext();
  try {
    const page = await ctx.newPage();
    await page.goto(isolated.href);
    await page.waitForFunction(() => navigator.serviceWorker.controller?.state === 'activated');
    await page.goto(new URL('budget/', isolated).href);
    await page.locator('[data-click-id="b3"]').click();
    await page.locator('#amount').fill('2300');
    await page.locator('#memo').fill('오프라인 확인');
    await page.locator('#submitBtn').click();
    await page.goto(isolated.href);
    const stopped = new Promise(resolve => proxy.close(resolve));
    proxy.closeAllConnections();
    await stopped;
    await page.locator('a[href="finance/"]').click();
    await page.locator('a[href="../budget/"]').click();
    await page.locator('[data-click-id="b3"]').click();
    assert.match(await page.locator('#transactions').innerText(), /오프라인 확인/);
  } finally {
    proxy.closeAllConnections();
    if (proxy.listening) proxy.close();
    await ctx.close();
  }
}

async function run(engine) {
  const executablePath = engine === chromium ? process.env.CHROMIUM_PATH : undefined;
  const browser = await engine.launch({executablePath});
  try {
    for (const width of widths) {
      const context = await browser.newContext({viewport:{width,height:844},colorScheme:'light',
        isMobile: engine !== firefox && width < 768, hasTouch:width < 1024});
      const page = await context.newPage();
      monitor(page);
      for (const path of paths) {
        await inspect(page,path,width);
        if (!path) {
          await page.waitForFunction(() => navigator.serviceWorker.controller?.state === 'activated',
            null, {timeout: 30000});
        }
      }
      if (width === 390) {
        page.on('dialog',d=>d.accept());
        await personalSpaces(page);
        for (const [service,value] of [['pay','2'],['focus','25'],['d-day','2027-01-01'],['moment','기쁨']]) {
          await recordLifecycle(page,service,value);
        }
      }
      await context.close();
    }
    const context = await browser.newContext();
    await checkLinks(context.request);
    await offlineNavigation(browser);
    await context.close();
    assert.deepEqual([...state.errors],[]);
    console.log(engine.name(), paths.length, 'pages ×', widths.length, 'widths, record lifecycles and', state.links.size, 'links passed');
  } finally { await browser.close(); }
}

const engine = { chromium, firefox, webkit }[process.env.TEST_ENGINE || 'chromium'];
run(engine).catch(e => { console.error(e); process.exitCode=1; });
