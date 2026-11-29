// Read-only: opens public pages of www.septlion.com on a phone-size screen and saves screenshots.
import {chromium} from 'playwright';
import {mkdirSync} from 'node:fs';
const paths=['/','/discover','/require','/review','/rfq','/maritime-rfq','/company','/account','/my-septlion','/requests','/request','/offer','/execution','/receive','/documents','/notifications','/reorder','/commit','/command-center','/operations','/ops','/dashboard','/demand-command','/demand-intelligence','/analytics','/markets/'];
mkdirSync('live-shots',{recursive:true});
const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,locale:'ar'});
let i=0;for(const p of paths){const page=await ctx.newPage();i++;
 try{await page.goto('https://www.septlion.com'+p,{waitUntil:'networkidle',timeout:30000})}catch(e){console.log('slow',p)}
 await page.waitForTimeout(2000);const name=String(i).padStart(2,'0')+'-'+(p.replace(/[^a-z-]/g,'')||'home')+'.jpg';
 await page.screenshot({path:'live-shots/'+name,fullPage:true,type:'jpeg',quality:70});console.log('saved',name,page.url());await page.close()}
await b.close();
