import puppeteer from 'puppeteer-core';
import { mkdir, writeFile } from 'node:fs/promises';
import { audit } from '../audit.mjs';
import { startShop } from './shop.mjs';

const executablePath = process.env.CHROME_PATH;
if(!executablePath) throw new Error('Set CHROME_PATH to a local Chrome or Chromium executable');
const dir = 'artifacts';
await mkdir(dir,{recursive:true});
const browser = await puppeteer.launch({executablePath,headless:true,args:process.env.CHROME_NO_SANDBOX==='1'?['--no-sandbox']:[]});
try {
  for(const dropOption of [false,true]){
    const shop=await startShop({dropOption});
    const label=dropOption?'broken':'healthy';
    const page=await browser.newPage();
    try {
      await page.setViewport({width:1000,height:850});
      await page.goto(shop.url);
      await page.type('#engraving','DEMO');
      // Observe the actual outgoing checkout request, independently of the order response.
      const submitted=page.waitForRequest(r=>r.method()==='POST'&&r.url()===shop.url+'/order');
      await page.click('button');
      const {engraving}=JSON.parse((await submitted).postData());
      await page.waitForFunction(()=>document.querySelector('#status').textContent==='Order stored');
      const actual=JSON.parse(await page.$eval('#receipt',el=>el.textContent));
      const expected={currency:'EUR',totalMinor:4900,items:{'CUSTOM-01':{quantity:1,options:{engraving}}}};
      const report=audit(expected,actual);
      await writeFile(dir+'/'+label+'.json',JSON.stringify(report,null,2)+'\n');
      await page.screenshot({path:dir+'/'+label+'.png',fullPage:true});
      console.log(label,JSON.stringify(report));
      if(report.passed===dropOption)throw new Error('Unexpected outcome: '+label);
    } finally {await page.close();await shop.close();}
  }
} finally {await browser.close();}
