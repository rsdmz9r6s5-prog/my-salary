const prefix = "my-universe-v1:" + self.registration.scope + ":";
const cacheName = prefix + "f6446d31c9b94e90";
const urls = ["./assets/actions.js", "./assets/analytics.js", "./assets/calculations.js", "./assets/common.css", "./assets/my-192.png", "./assets/my-512.png", "./assets/my-icon.svg", "./assets/payroll.js", "./assets/settings.js", "./assets/space.css", "./assets/space.js", "./assets/tools-ui.js", "./assets/universe-data.js", "./assets/view-home.js", "./assets/view-hourly-pay.js", "./assets/view-insurance.js", "./assets/view-net-pay.js", "./assets/view-pay-tools.js", "./assets/view-retirement.js", "./assets/view-salary-compare.js", "./assets/view-salary.js", "./assets/view-tax-checklist.js", "./assets/view-tax.js", "./benefits/", "./budget/app.js", "./budget/budget.css", "./budget/", "./config/monetization.json", "./config/rules.js", "./config/wage-table-2026.js", "./convert/", "./credits/", "./d-day/", "./finance/", "./focus/", "./hourly-pay/", "./", "./insurance/", "./journal/", "./manifest.webmanifest", "./moment/", "./net-pay/", "./pay/", "./pay/module.css", "./pay/record-store.js", "./pay/records.js", "./pay-tools/", "./payroll/", "./portfolio/app.js", "./portfolio/", "./portfolio/quotes.json", "./productivity/", "./retirement/", "./routine/app.js", "./routine/core.js", "./routine/", "./salary/", "./salary-compare/", "./salary-home/", "./settings/", "./tax/", "./tax-checklist/", "./work/"];

const allowed = new Set(urls.map(url => new URL(url,self.registration.scope).href));
self.addEventListener('install', event => event.waitUntil(caches.open(cacheName).then(cache => cache.addAll([...allowed]))));
self.addEventListener('activate', event => event.waitUntil((async()=>{
 for (const key of await caches.keys()) if(key.startsWith(prefix) && key!==cacheName) await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const u=new URL(event.request.url);
 if(event.request.method!=='GET' || u.search || u.origin!==location.origin)return;
 u.pathname=u.pathname.replace(/index\.html$/,'');
 // Browser chrome may request home-screen icons with a privileged principal.
 // Leave those requests to the browser's HTTP cache.
 if (u.pathname.endsWith('/assets/my-192.png') || u.pathname.endsWith('/assets/my-512.png')) return;
 if(!allowed.has(u.href))return;
 event.respondWith(caches.open(cacheName).then(async cache=>(await cache.match(u.href)) || fetch(event.request)));
});
