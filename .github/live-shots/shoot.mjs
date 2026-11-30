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
// Pick a destination from the list, then open the contact step. The final send button is never pressed.
const dest=page.locator('#destQ').first();
try{await dest.click({timeout:5000});await shot('destination-list',true)}catch(e){console.log('no destQ')}
try{await dest.fill('السودان');await page.waitForTimeout(600);await dest.press('Enter');await shot('destination-chosen')}catch(e){console.log('fill fail',e.message)}
try{await page.locator('[data-act=submit-rfq]').first().click({timeout:5000});await shot('contact-step');await shot('contact-step-full',true)}catch(e){console.log('no contact step',e.message)}
await b.close();
