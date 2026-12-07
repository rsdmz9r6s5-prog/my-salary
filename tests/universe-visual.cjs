'use strict';

const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');
const AxeBuilder = require('@axe-core/playwright').default;
const base = new URL(process.env.REVIEW_URL || 'http://127.0.0.1:8876/my-salary/');
const output = process.env.REVIEW_IMAGE_DIR || path.resolve(__dirname, '../docs/universe-images');
const screens = [
  ['home-mobile', '', 390, 'light'], ['home-desktop','',1440,'light'], ['home-dark','',375,'dark'],
  ['finance','finance/',390,'light'], ['productivity','productivity/',390,'light'],
  ['journal','journal/',390,'dark'], ['settings','settings/',320,'light'],
  ['payroll','payroll/',390,'light'], ['budget','budget/',390,'light'], ['moment','moment/',390,'dark']
];

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  fs.mkdirSync(output,{recursive:true});
  const report = [];
  try {
    for(const [name,route,width,scheme] of screens) {
      const ctx = await browser.newContext({viewport:{width,height: width===1440 ? 900 : 844},
        isMobile:width<768,hasTouch:width<768,colorScheme:scheme,reducedMotion:'reduce'});
      const page = await ctx.newPage();
      await page.goto(new URL(route,base).href,{waitUntil:'networkidle'});
      await page.screenshot({path:path.join(output,name+'.jpg'),type:'jpeg',quality:78});
      const findings = await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze();
      report.push({name,width,scheme,url:route,violations:findings.violations.map(v=>({
        id:v.id,impact:v.impact, count:v.nodes.length, examples:v.nodes.slice(0,3).map(n=>[n.target,n.failureSummary])
      }))});
      await ctx.close();
    }
  } finally { await browser.close(); }
  if(process.env.REVIEW_AUDIT_JSON) fs.writeFileSync(process.env.REVIEW_AUDIT_JSON,JSON.stringify(report,null,2));
  console.log(JSON.stringify(report));
})().catch(e=>{console.error(e);process.exitCode=1});
