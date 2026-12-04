import puppeteer from 'puppeteer-core';
import { mkdir, writeFile } from 'node:fs/promises';
import { audit } from '../audit.mjs';
import { startShop } from './shop.mjs';

const executablePath = process.env.CHROME_PATH;
if(!executablePath) throw new Error('Set CHROME_PATH to a local Chrome or Chromium executable');
const dir = 'artifacts';
await mkdir(dir,{recursive:true});
const browser = await puppeteer.launch({executablePath,headless:true,args:process.env.CHROME_NO_SANDBOX==='1'?['--no-sandbox']:[]});
const snapshot = engraving => ({currency:'EUR',totalMinor:4900,items:{'CUSTOM-01':{quantity:1,options:{engraving}}}});
try {
  const cases=[
    {label:'healthy',options:{},expected:[true,true]},
    {label:'broken',options:{dropOption:true},expected:[true,false]},
    {label:'request-broken',options:{dropRequestOption:true},expected:[false,true]}
  ];
  for(const {label,options,expected} of cases){
    const shop=await startShop(options);
    const page=await browser.newPage();
    try {
      await page.setViewport({width:1000,height:850});
      await page.goto(shop.url);
      await page.type('#engraving','DEMO');
      const configured=snapshot(await page.$eval('#engraving',el=>el.value));
      const submitted=page.waitForRequest(r=>r.method()==='POST'&&r.url()===shop.url+'/order');
      await page.click('button');
      const request=snapshot(JSON.parse((await submitted).postData()).engraving);
      await page.waitForFunction(()=>document.querySelector('#status').textContent==='Order stored');
      const stored=JSON.parse(await page.$eval('#receipt',el=>el.textContent));
      const report={input_to_request:audit(configured,request),request_to_order:audit(request,stored)};
      report.passed=report.input_to_request.passed&&report.request_to_order.passed;
      await writeFile(dir+'/'+label+'.json',JSON.stringify(report,null,2)+'\n');
      await page.screenshot({path:dir+'/'+label+'.png',fullPage:true});
      console.log(label,JSON.stringify(report));
      if(report.input_to_request.passed!==expected[0]||report.request_to_order.passed!==expected[1])
        throw new Error('Unexpected outcome: '+label);
    } finally {await page.close();await shop.close();}
  }
} finally {await browser.close();}
