// Read-only: opens www.septlion.com on a phone-size screen and saves screenshots. Never sends a request.
import {chromium} from 'playwright';
import {mkdirSync} from 'node:fs';
mkdirSync('live-shots',{recursive:true});
const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,locale:'ar'});
const page=await ctx.newPage();let i=0;
const shot=async(name,full=false)=>{i++;await page.waitForTimeout(1500);const f='live-shots/'+String(i).padStart(2,'0')+'-'+name+'.jpg';await page.screenshot({path:f,fullPage:full,type:'jpeg',quality:75});console.log('saved',f)};
try{await page.goto('https://www.septlion.com/#discover',{waitUntil:'networkidle',timeout:30000})}catch(e){}
await shot('discover');
const btn=page.locator('[data-act=request]').first();
try{await btn.click({timeout:8000})}catch(e){console.log('no request button',e.message);try{await page.getByText('اطلب هذا الصنف').first().click({timeout:5000})}catch(e2){console.log('no text button')}}
await shot('sheet-top');
// Scroll inside the open sheet step by step without filling or sending anything.
for(let s=1;s<=5;s++){await page.evaluate(()=>{const el=[...document.querySelectorAll('*')].filter(e=>e.scrollHeight>e.clientHeight+20&&getComputedStyle(e).overflowY!='visible'&&e.clientHeight>200).pop();if(el)el.scrollBy(0,500);else window.scrollBy(0,500)});await shot('sheet-scroll'+s)}
const next=page.locator('[data-act=submit-rfq]').first();
if(await next.count()){try{await next.click({timeout:4000});await shot('sheet-contact');}catch(e){console.log('no contact step')}}
await b.close();
