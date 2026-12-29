import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import * as seo from '../scripts/customer-seo.mjs';
import {fixSearchTags} from '../scripts/hostinger-production.mjs';

const products=JSON.parse(await readFile(new URL('../sites/customer-client/seo/products.snapshot.json',import.meta.url),'utf8')).products;
const home=await readFile(new URL('../sites/customer-client/public/index.html',import.meta.url),'utf8');
const demand=[{slug:'wheat-flour-oman',title:'Wheat Flour Supply to Oman',market:'Oman',product:'wheat_flour',updatedAt:'2026-11-24T00:27:00Z'}];

test('the home page carries readable product cards, hreflang and structured data',()=>{
 const out=seo.homepageSeo(home,products);
 assert.equal(out.match(/<article class="gcard" data-id="\w/g).length,products.length);
 for(const l of ['ar','en','x-default'])assert.ok(out.includes(`hreflang="${l}"`),l);
 const ld=JSON.parse(out.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);
 const types=ld['@graph'].map(n=>n['@type']);
 assert.ok(types.includes('Organization')&&types.includes('ItemList'));
 assert.ok(!JSON.stringify(ld).includes('"price"'),'no prices are published');
 assert.ok(out.includes('id="feed"'),'the app still renders into the same feed');
});

test('the home page update refuses to guess when an anchor is missing',()=>{
 assert.throws(()=>seo.homepageSeo(home.replace('id="feed"','id="x"'),products));
});

test('English home links back to Arabic and lists demand routes by title',()=>{
 const en=seo.englishHome(products,demand);
 assert.ok(en.includes('<html lang="en"'));
 assert.ok(en.includes('<link rel="canonical" href="https://www.septlion.com/en/"'));
 assert.ok(en.includes('Wheat Flour Supply to Oman'));
 assert.ok(!en.includes('wheat_flour —'));
});

test('sitemap and llms.txt list every public demand page and no team screens',()=>{
 const xml=seo.sitemapXml(seo.siteEntries({demand,hasRadarEn:true,now:'2026-11-24T00:00:00Z'}));
 assert.ok(xml.includes('https://www.septlion.com/demand/wheat-flour-oman/'));
 assert.ok(xml.includes('https://www.septlion.com/en/'));
 assert.ok(!/\/(ops|rfq|maritime-rfq|workbench)\//.test(xml));
 assert.ok(!xml.includes('demand-intelligence')&&!seo.llmsTxt(products,demand).includes('demand-intelligence'));
 const txt=seo.llmsTxt(products,demand);
 assert.ok(txt.includes('Milled in: Egypt')&&txt.includes('Letter of credit for the full value'),'AI assistants read the real terms');
 assert.ok(txt.includes('https://www.septlion.com/demand/wheat-flour-oman/'));
});

test('only public pages are indexed, each with its own canonical link',()=>{
 const page='<head><meta name="robots" content="index, follow"/><link rel="canonical" href="https://www.septlion.com"/></head>';
 assert.ok(fixSearchTags(page,'/').includes('href="https://www.septlion.com/"'));
 assert.ok(fixSearchTags(page,'/intent/wheat-flour').includes('content="noindex, follow"'),'it now leads to the bread flour page');
 const radar=fixSearchTags(page,'/demand-intelligence');
 assert.ok(radar.includes('content="noindex, follow"')&&!radar.includes('canonical'));
 const ops=fixSearchTags(page,'/ops');
 assert.ok(ops.includes('content="noindex, follow"')&&!ops.includes('canonical'));
});

test('Arab markets get an Arabic demand page linked to the English one',async()=>{
 const {arabicMarket,arabicProduct,arabicDemandPage}=await import('../scripts/demand-page-ar.mjs');
 assert.equal(arabicMarket('Doha, Qatar, Qatar'),'الدوحة، قطر');
 assert.equal(arabicMarket('Muscat, Muscat, Oman'),'مسقط، عُمان');
 assert.equal(arabicMarket('United Arab Emirates — Jebel Ali'),'جبل علي، الإمارات');
 assert.equal(arabicMarket('Sudan'),'السودان');
 assert.equal(arabicMarket('South Sudan'),null);
 assert.equal(arabicMarket('Canada'),null);
 assert.equal(arabicMarket('Omania Ltd, Germany'),null);
 assert.equal(arabicProduct('All Purpose Flour'),'دقيق القمح متعدد الاستخدامات');
 const html=arabicDemandPage({p:{market:'Oman'},product:'Wheat Flour',englishUrl:'https://www.septlion.com/demand/wheat-flour-oman/',intentUrl:'https://www.septlion.com/intent/demand/?slug=wheat-flour-oman#live-rfq',signals:1,latest:'2026-10-26',quantities:'1 Twenty-Foot Container',shellCss:'',esc:seo.esc,json:JSON.stringify});
 assert.ok(html.includes('<html lang="ar" dir="rtl">'));
 assert.ok(html.includes('<link rel="canonical" href="https://www.septlion.com/demand/wheat-flour-oman/ar/">'));
 assert.ok(html.includes('hreflang="en" href="https://www.septlion.com/demand/wheat-flour-oman/"'));
 assert.ok(html.includes('طلب شراء عام واحد')&&html.includes('حاوية 20 قدم واحدة'));
 const xml=seo.sitemapXml(seo.siteEntries({demand:[{slug:'wheat-flour-oman',arUrl:'https://www.septlion.com/demand/wheat-flour-oman/ar/',updatedAt:'2026-11-24'}]}));
 assert.ok(xml.includes('<loc>https://www.septlion.com/demand/wheat-flour-oman/ar/</loc>'));
});

test('every target market gets a page in its buyers’ language, with honest wording',async()=>{
 const {allMarketPages,PAGES}=await import('../scripts/market-pages.mjs');
 const pages=allMarketPages(products);
 assert.ok(!pages.some(p=>/egypt/.test(p.url)),'the flour is milled in Egypt, so no page sells it as an import there');
 assert.equal(pages.length,3+PAGES.reduce((n,m)=>n+m.langs.length,0));
 const by=u=>pages.find(p=>p.url==='https://www.septlion.com/markets/'+u);
 assert.ok(by('sudan/').html.includes('<html lang="ar" dir="rtl">')&&by('sudan/').html.includes('بورتسودان'));
 assert.ok(by('senegal/').html.includes('<html lang="fr"')&&by('senegal/').html.includes('au Sénégal'));
 assert.ok(by('nigeria/').html.includes('<html lang="en"'));
 assert.ok(by('morocco/fr/').html.includes('hreflang="ar" href="https://www.septlion.com/markets/morocco/"'));
 for(const p of pages){
  assert.ok(p.html.includes(`<link rel="canonical" href="${p.url}">`),p.url);
  assert.ok(!/price|\$\s?\d|USD\s?\d/i.test(p.html.replace(/<a href="\/guides\/.*?<\/a>/g,'').replace(/Prices are given|prix est|price is|price depends|the price/gi,'')),'no prices: '+p.url);
  assert.ok(!/we have (shipped|delivered)|already supply|clients in/i.test(p.html),'no invented track record: '+p.url);
 }
 const xml=seo.sitemapXml(seo.siteEntries({markets:pages}));
 assert.ok(xml.includes('<loc>https://www.septlion.com/markets/sudan/</loc>'));
});

test('each market page states how cargo gets there: sea, road, or sea then road',async()=>{
 const {allMarketPages,MARKETS,SHIPPING}=await import('../scripts/market-pages.mjs');
 for(const slug of Object.keys(SHIPPING)) assert.ok(MARKETS.some(m=>m.slug===slug),slug);
 const pages=allMarketPages(products);
 const by=u=>pages.find(p=>p.url==='https://www.septlion.com/markets/'+u).html;
 assert.ok(by('sudan/').includes('بحراً إلى بورتسودان') && by('sudan/').includes('أشكيت وأوسيف'));
 assert.ok(by('saudi-arabia/').includes('سفاجا–ضبا'));
 assert.ok(by('qatar/').includes('سلوى'));
 assert.ok(by('mali/').includes('puis par camion jusqu'));
 assert.ok(by('ethiopia/').includes('Djibouti–Addis Ababa'));
 assert.ok(!by('morocco/').includes('براً'));
});

test('every market page has the short request form, with WhatsApp still one tap away',async()=>{
 const {allMarketPages,MARKETS}=await import('../scripts/market-pages.mjs');
 const {DIAL}=await import('../scripts/quote-form.mjs');
 for(const m of MARKETS)assert.ok(DIAL[m.slug],'calling code: '+m.slug);
 for(const p of allMarketPages(products).slice(3)){
  assert.equal(p.html.split('id="request"').length,2,p.url);
  assert.ok(p.html.includes('href="#request"')&&p.html.includes('https://wa.me/249123667159'),p.url);
  assert.ok(p.html.includes('functions/v1/submit-demand-rfq'),p.url);
 }
});

test('the market pages wear the home page look: its logo, frame, font and bottom bar',async()=>{
 const {allMarketPages}=await import('../scripts/market-pages.mjs');
 for(const p of allMarketPages(products)){
  assert.ok(p.html.includes('<g id="lg-h">')&&p.html.includes('class="frame"')&&p.html.includes('font-family:Readex'),p.url);
  assert.ok(!p.html.includes('septlion-lockup-white'),'logo is inline: '+p.url);
  assert.equal(p.html.includes('href="/#orders"'),p.lang==='ar','client screens are Arabic: '+p.url);
 }
});

test('the market form offers the same choices as the client quotation sheet',async()=>{
 const {allMarketPages}=await import('../scripts/market-pages.mjs');
 const client=await readFile(new URL('../sites/customer-client/public/index.html',import.meta.url),'utf8');
 const land=/const LAND=\{(.*?)\},TRUCK_T/.exec(client)[1].match(/'[^':]+':/g).map(x=>x.slice(1,-2));
 for(const p of allMarketPages(products).slice(3)){
  const form=p.html.slice(p.html.indexOf('id="request"'),p.html.indexOf('</form>'));
  assert.equal(form.split('<option ').length-1,products.length,'one choice per catalog product: '+p.url);
  assert.ok(form.includes('name="quantity" type="text" inputmode="numeric"')&&form.includes('name="port"'),p.url);
  assert.ok(!/S-[1-7]\b/.test(p.html),'order levels stay with the team: '+p.url);
 }
 const ar=allMarketPages(products).filter(p=>p.lang==='ar'&&p.html.includes('value="land"')).map(p=>/إلى ([^<]+)<\/h1>/.exec(p.html)[1]);
 assert.deepEqual([...ar].sort(),[...land].sort(),'trucks are offered for the same countries as in the client');
});

test('product pages and guides: three languages each, linked, honest and with a working form',async()=>{
 const {allProductPages}=await import('../scripts/product-pages.mjs');
 const {LOADS}=await import('../scripts/product-copy.mjs');
 const {allMarketPages}=await import('../scripts/market-pages.mjs');
 const pages=allProductPages(products),urls=new Set(pages.map(p=>p.url));
 assert.equal(pages.length,18);
 assert.equal(new Set(pages.map(p=>p.html.match(/<title>(.*?)<\/title>/)[1])).size,18,'each page has its own title');
 for(const p of products)assert.ok(p.id in LOADS,'container load: '+p.id);
 for(const p of pages){
  assert.ok(p.html.includes(`<link rel="canonical" href="${p.url}">`),p.url);
  for(const l of ['ar','en','fr','x-default'])assert.ok(p.html.includes(`hreflang="${l}"`),p.url+' '+l);
  if(/\/guides\/((en|fr)\/)?$/.test(p.url))continue; // the guides index has no form
  assert.equal(p.html.split('id="request"').length,2,p.url);
  assert.ok(p.html.includes('name="country"')&&p.html.includes('functions/v1/submit-demand-rfq'),p.url);
  assert.ok(!/\$\s?\d|USD|"price":|"offers"/.test(p.html),'no prices: '+p.url);
  assert.ok(!/undefined|\[object|NaN/.test(p.html.replace(/isNaN/g,'')),p.url);
  for(const m of p.html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs))JSON.parse(m[1]);
  for(const m of p.html.matchAll(/href="(\/(?:products|guides)\/[^"]*)"/g))assert.ok(urls.has('https://www.septlion.com'+m[1]),'dead link '+m[1]);
 }
 const ar=allMarketPages(products).find(p=>p.url.endsWith('/markets/sudan/'));
 assert.ok(ar.html.includes('href="/products/bread-flour/?country=sudan"'),'market pages lead to the product pages');
 const xml=seo.sitemapXml(seo.siteEntries({goods:pages}));
 for(const u of urls)assert.ok(xml.includes(`<loc>${u}</loc>`),u);
});

test('the request form keeps a buyer reachable: every phone is stored with one right calling code',async()=>{
 const {swapCode,fullPhone}=await import('../scripts/quote-form.mjs');
 const pick=(typed,was,code)=>fullPhone(swapCode(typed,was,code),code,false);
 assert.equal(pick('+249912345678','','249'),'249912345678');
 assert.equal(pick('0097455123456','','974'),'97455123456');
 assert.equal(pick('+249 912345678','254','256'),'249912345678');
 assert.equal(pick('+971501234567','','249'),'971501234567');
 assert.equal(pick('0912345678','','249'),'249912345678');
 assert.equal(pick('+254 712345678','254','256'),'256712345678');
 assert.equal(fullPhone(swapCode('+20 1012345678','20',''),'',false),'201012345678');
 assert.equal(fullPhone('+249 ٠٩١٢٣٤٥٦٧٨','249',false),'249912345678');
 assert.equal(fullPhone('0912345678','249',false),'249912345678');
 assert.equal(fullPhone('+225 0712345678','225',true),'2250712345678');
 assert.equal(fullPhone('+249 ','249',false),'');
 assert.equal(fullPhone('0912345678','',false),'');
});

test('the guide calculators read amounts the way buyers write them',async()=>{
 const {readAmount}=await import('../scripts/product-pages.mjs');
 for(const [v,n] of [['400',400],['1,000',1000],['1.000',1000],['1 000',1000],['1.250,50',1250.5],['1,250.50',1250.5],['12,5',12.5],['412.5',412.5],['0.125',0.125],['$400',400],['٤٠٠',400],['۴۰۰',400],['1,234,567',1234567]])assert.equal(readAmount(v),n,v);
 assert.ok(Number.isNaN(readAmount('')));
});

test('a catalog edit never stops the release or leaves a dead product link',async()=>{
 const {allProductPages}=await import('../scripts/product-pages.mjs');
 const odd={...products[0],id:'khabbazo10',size:'10 كجم'};
 assert.equal(allProductPages([...products,odd]).length,18);
 const less=allProductPages(products.filter(p=>!p.id.startsWith('kamel')));
 assert.equal(less.length,15);
 assert.ok(!less.some(p=>p.html.includes('/products/whole-wheat-flour/')));
});

test('every static page states one container load per pack',()=>{
 const fixed=seo.withLoads(products),of=id=>seo.englishProduct(fixed.find(p=>p.id===id)).perContainer;
 assert.match(of('asasi50'),/Up to 480 sacks/);
 assert.match(of('asasi25'),/Up to 960 sacks/);
 assert.match(of('asasi1'),/2,200 shrink packs/);
});

test('forms and country lists speak the buyer\'s language',async()=>{
 const {fullPhone}=await import('../scripts/quote-form.mjs');
 assert.equal(fullPhone('+249 91234567','249',false),'','one digit short');
 assert.equal(fullPhone('2012345678','20',false),'');
 assert.equal(fullPhone('+249 912345678','249',false),'249912345678');
 const {MARKETS,countryName}=await import('../scripts/market-pages.mjs');
 for(const m of MARKETS)assert.match(countryName(m,'ar'),/[ء-ي]/,m.slug);
 assert.equal(countryName(MARKETS.find(m=>m.slug==='egypt'),'fr'),'Égypte');
});

test('the about and privacy pages exist in three languages and every page links to them',async()=>{
 const {allCompanyPages}=await import('../scripts/company-pages.mjs');
 const {allMarketPages}=await import('../scripts/market-pages.mjs');
 const {allProductPages}=await import('../scripts/product-pages.mjs');
 const pages=allCompanyPages();
 assert.deepEqual(pages.map(p=>p.path),['about/index.html','about/en/index.html','about/fr/index.html','privacy/index.html','privacy/en/index.html','privacy/fr/index.html']);
 for(const p of pages){assert.ok(!/undefined|\[object/.test(p.html.split('<script>(function')[0]),p.url);assert.ok(p.html.includes('mailto:info@septlion.com'),p.url);}
 for(const p of pages.filter(p=>p.path.startsWith('about')))for(const s of ['bread-flour','all-purpose-flour','whole-wheat-flour'])assert.ok(p.html.includes(`href="/products/${s}/`),p.url+s);
 for(const p of [...pages,...allMarketPages(products),...allProductPages(products)])assert.ok(p.html.includes('href="/about/')&&p.html.includes('href="/privacy/'),p.url);
 assert.ok(seo.homepageSeo(home,products).includes('href="/about/"'));
});

test('each country page states one set of terms from top to bottom, and where the flour is milled',async()=>{
 const {allMarketPages,SHIPPING,LAND}=await import('../scripts/market-pages.mjs');
 for(const p of allMarketPages(products).slice(3)){
  const slug=p.url.split('/')[4],mode=SHIPPING[slug]?.mode,text=p.html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g,'');
  assert.match(text,/بلد الطحن|Milled in|Pays de mouture|País de moagem/,p.url);
  if(mode)assert.ok(!/\bFOB\b/.test(text),'served by truck too, so DAP and not FOB: '+p.url);else assert.ok(!/\bDAP\b/.test(text),p.url);
  if(slug in LAND)assert.match(text.slice(text.indexOf('class="faq"')),/شاحنة كاملة|full truck|camion complet/,'same minimum in the questions: '+p.url);
  assert.ok(!/then overland or|puis transport terrestre ou/.test(p.html),p.url);
  const desc=p.html.match(/name="description" content="([^"]*)"/)[1];assert.ok(desc.length<=190,desc.length+' '+p.url);
 }
});

test('the Arabic home says what it sells, in its title and below the first screen',()=>{
 const out=seo.homepageSeo(home,products);
 assert.match(out.match(/<title>(.*?)<\/title>/)[1],/دقيق القمح.*سبتليون/);
 assert.ok(out.includes('class="hx-more"')&&out.includes('href="https://www.septlion.com/markets/sudan/"')&&out.includes('href="/privacy/"'));
});

test('retired demand addresses go straight to the right country',async()=>{
 const {demandRedirects,demandHtaccess}=await import('../scripts/retire-demand-pages.mjs');
 const go=path=>demandRedirects().find(([re])=>new RegExp(re).test(path))?.[1];
 assert.equal(go('wheat-flour-democratic-republic-of-the-congo/'),'https://www.septlion.com/markets/dr-congo/');
 assert.equal(go('wheat-flour-south-sudan/'),'https://www.septlion.com/markets/south-sudan/');
 const file=demandHtaccess();assert.ok(file.indexOf('papua-new-guinea')<file.indexOf('?guinea'));
});
test('visitors never receive the notes written for the team',async()=>{
 const {withoutNotes}=await import('../scripts/customer-seo.mjs');
 assert.equal(withoutNotes("// why (founder)\nconst u='https://a.b';  // kept\n/* council:\n two lines */\n.a{b:c}/* kept */\n"),"const u='https://a.b';  // kept\n.a{b:c}/* kept */\n");
});
