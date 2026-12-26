import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import path from 'node:path';
import {arabicMarket,arabicDemandPage,demandCss} from './demand-page-ar.mjs';
import {MARKETS,marketUrl,pageHead,topBar,footer,dock,faqList} from './market-pages.mjs';

const SUPABASE_URL=process.env.NEXT_PUBLIC_SUPABASE_URL||'https://jfbmxowdmfdzyoauqgwn.supabase.co';
const SUPABASE_KEY=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY||'sb_publishable_u6QtC_XIPHKn08EuWosI4g_DL8DdgbD';

const headers={apikey:SUPABASE_KEY,Authorization:'Bearer '+SUPABASE_KEY};
const url=SUPABASE_URL+'/rest/v1/PublicDemandIntentPage?select=slug,title,productKey,market,searchIntent,content,updatedAt&order=updatedAt.desc&limit=250';
const res=await fetch(url,{headers});
if(!res.ok)throw new Error('PublicDemandIntentPage fetch failed: '+res.status);
const pages=await res.json();

const outRoot=path.resolve('deploy');
const demandRoot=path.join(outRoot,'demand');
await mkdir(demandRoot,{recursive:true});

const esc=(v='')=>String(v).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
// The evergreen /markets/<country>/ page for a demand page's market, when SEPTLION has one.
const MARKET_BY_NAME=new Map(MARKETS.flatMap(m=>[[m.names.en.toLowerCase(),m],[m.slug.replace(/-/g,' '),m]]));
MARKET_BY_NAME.set('uae',MARKET_BY_NAME.get('united arab emirates'));MARKET_BY_NAME.set('ksa',MARKET_BY_NAME.get('saudi arabia'));
const marketFor=(market='')=>{const last=String(market).split(',').map(x=>x.trim()).filter(Boolean).pop()||'';return MARKET_BY_NAME.get(last.toLowerCase())||null};
const countryOf=(market='')=>(String(market).split(',').map(x=>x.trim()).filter(Boolean).pop()||'').toLowerCase().replace(/^usa$/,'united states').replace(/^uk$/,'united kingdom').replace(/^uae$/,'united arab emirates');
const displayDate=(v)=>v?String(v).slice(0,10):'Recent';
const qtyLabel=(c)=>{
 const q=c?.quantityPatterns;
 if(Array.isArray(q)&&q.length)return q.slice(0,3).join(' · ');
 return c?.quantity||'Commercial / FCL volume';
};

// The same shell as the home, market and product pages: logo, frame, font, menu and bottom bar.
// The visitor counter comes with the shared footer.
const WHATSAPP='249123667159';
const waLink=text=>'https://wa.me/'+WHATSAPP+'?text='+encodeURIComponent(text);
const pageOf=({title,desc,url,alternates=[],jsonld=[],alt=[],wa,main,head=''})=>pageHead({lang:'en',title,desc,url,alternates,jsonld}).replace('</head>',()=>head+demandCss+'</head>')+
 topBar('en',{home:'/en/',wa,anchors:false,alt})+`\n<main class="dp">${main}</main>\n${footer('en','/en/')}${dock('en',wa)}\n</body></html>\n`;

// Links between pages: the country's market page and the other demand routes for the same country.
const relatedBlock=(p)=>{
 const m=marketFor(p.market);
 const same=pages.filter(o=>o.slug!==p.slug&&countryOf(o.market)===countryOf(p.market)).slice(0,6);
 const links=[...(m?[`<a class="dcard" href="${marketUrl(m,m.langs[0])}"><small>Market page</small><h3>Wheat flour supply to ${esc(m.names.en)}</h3><p>Products, packing, ports and how quoting works for ${esc(m.names.en)}.</p></a>`]:[]),
  ...same.map(o=>`<a class="dcard" href="/demand/${o.slug}/"><small>${esc(o.market)}</small><h3>${esc(o.content?.product||o.title)}</h3><p>${esc(o.title)}</p></a>`)];
 return `<section class="block wrap"><h2>More for ${esc(p.market)}</h2>${links.length?`<div class="dgrid">${links.join('')}</div>`:''}<p class="sub"><a href="/demand/">All demand routes</a> · <a href="/markets/">All markets</a></p></section>`;
};
const generated=[];
for(const p of pages){
 const c=p.content||{};
 const product=c.product||p.title||'Commercial Supply';
 const title=c.seoTitle||product+' Supplier for '+p.market+' | Septlion Supply';
 const description=c.seoDescription||('Demand-led '+product+' supply for buyers in '+p.market+'. Request volume, packing and delivery terms from Septlion.');
 const canonical='https://www.septlion.com/demand/'+p.slug+'/';
 const intent='https://www.septlion.com/intent/demand/?slug='+encodeURIComponent(p.slug)+'#live-rfq';
 const signals=Number(c.demandSignalCount||0);
 const sources=Number(c.sourceCount||0);
 const latest=c.latestDemandAt||p.updatedAt;
 const quantities=qtyLabel(c);
 const arUrl=arabicMarket(p.market)?canonical+'ar/':null;
 const answerSummary='Septlion can evaluate '+product+' supply for buyers in '+p.market+'. Recent public B2B demand signals indicate active commercial interest; final price, packing, quantity and delivery terms are confirmed through a buyer RFQ.';
 const aiFacts={
  entity:'Septlion Supply',
  service:'Demand-led product development and managed supply',
  product,
  market:p.market,
  demandSignals:signals,
  demandSources:sources,
  latestObserved:displayDate(latest),
  quantityContext:quantities,
  deliveryTerms:c.incoterm||'FOB / CFR / CIF',
  action:'Submit a buyer RFQ',
  rfqUrl:intent,
  canonicalUrl:canonical,
  summary:answerSummary,
  evidenceBasis:'Recent public B2B buying signals; buyer identities are excluded from the public route.'
 };

 const schema={
  '@context':'https://schema.org',
  '@type':'Service',
  name:product+' supply to '+p.market,
  serviceType:'Demand-led B2B supply and managed sourcing',
  areaServed:{'@type':'Place',name:p.market},
  provider:{'@type':'Organization',name:'Septlion LLC',url:'https://www.septlion.com/'},
  url:canonical,
  description
 };
 const webpageSchema={
  '@context':'https://schema.org',
  '@type':'WebPage',
  name:title,
  url:canonical,
  description,
  about:[
   {'@type':'Product',name:product},
   {'@type':'Place',name:p.market},
   {'@type':'Organization',name:'Septlion LLC',url:'https://www.septlion.com/'}
  ],
  mainEntity:schema,
  dateModified:p.updatedAt
 };
 const datasetSchema={
  '@context':'https://schema.org',
  '@type':'Dataset',
  name:product+' demand signals — '+p.market,
  description:'Aggregated public B2B demand signals used to create this market-specific supply route. Buyer identities are excluded.',
  creator:{'@type':'Organization',name:'Septlion LLC',url:'https://www.septlion.com/'},
  spatialCoverage:p.market,
  temporalCoverage:displayDate(latest),
  variableMeasured:['Product','Market','Quantity context','Demand recency','Source count'],
  url:canonical
 };
 const questions=[
  ['Can Septlion quote '+product+' for '+p.market+'?','Submit the destination, quantity, packing, specification and delivery terms. Septlion qualifies the supply route before issuing a commercial offer.'],
  ['What volumes can be requested?','Commercial wholesale, FCL and larger volume programs can be evaluated based on the exact requirement and destination.'],
  ['Which delivery terms can be considered?','FOB, CFR and CIF structures can be evaluated after the destination and supply route are confirmed.'],
  ['What should I send?','Destination, quantity, preferred packing, product specification, target delivery window and preferred Incoterm.'],
  ['Is this a fixed-price listing?','No. Pricing is built against the actual requirement and supply path.'],
 ];
 const faq={'@context':'https://schema.org','@type':'FAQPage',mainEntity:questions.map(([name,text])=>({'@type':'Question',name,acceptedAnswer:{'@type':'Answer',text}}))};

 const wa=waLink('Hello SEPTLION,\nI need a quotation for '+product+' to '+p.market+'.\nQuantity (containers): …\nPacking: …\nDestination port: …');
 const html=pageOf({title,desc:description,url:canonical,wa,jsonld:[schema,webpageSchema,datasetSchema,faq],
  alternates:arUrl?[{lang:'en',href:canonical},{lang:'ar',href:arUrl},{lang:'x-default',href:canonical}]:[],
  alt:arUrl?[{lang:'ar',href:arUrl,label:'العربية'}]:[],
  head:`<link rel="alternate" type="application/json" href="${canonical}ai.json" title="Machine-readable demand route">`,
  main:`
<section class="hero wrap"><div class="hx-top"><span>Demand by market</span><span dir="ltr">SEPTLION LLC · USA</span></div><h1>${esc(product)} supply<br><em>${esc(p.market)}</em></h1><p class="lead">${esc(description)}</p><div class="cta"><a class="btn pri" href="${intent}">Request a supply offer</a></div>
<div class="facts"><div><span>Market</span><b>${esc(p.market)}</b></div><div><span>Public buy requests</span><b>${signals||'Recent'}</b></div><div><span>Last seen</span><b>${esc(displayDate(latest))}</b></div><div><span>Requested quantity</span><b>${esc(quantities)}</b></div></div></section>
<section class="block wrap"><div class="panel"><h2>Built from observed demand</h2><p>${esc(answerSummary)}</p><p>Buyer identities are not published here. Your submitted request determines the final specification, quantity and delivery structure.</p></div></section>
<section class="block wrap" id="faq"><h2>Questions</h2>${faqList(questions)}</section>
<section class="wrap"><div class="band"><div><h2>Create a request for ${esc(p.market)}</h2><p>Quantity, packing, specification and port.</p></div><div class="cta"><a class="btn pri" href="${intent}">Request a supply offer</a></div></div></section>
${relatedBlock(p)}`});

 const dir=path.join(demandRoot,p.slug);
 await mkdir(dir,{recursive:true});
 await writeFile(path.join(dir,'index.html'),html);
 await writeFile(path.join(dir,'ai.json'),JSON.stringify(aiFacts,null,2));
 if(arUrl){await mkdir(path.join(dir,'ar'),{recursive:true});await writeFile(path.join(dir,'ar','index.html'),arabicDemandPage({p,c,product,englishUrl:canonical,intentUrl:intent,signals,latest,quantities}));}
 generated.push({slug:p.slug,title:p.title,market:p.market,product,description,updatedAt:p.updatedAt,answerSummary,aiUrl:canonical+'ai.json',arUrl});
}

const indexHtml=pageOf({title:'Live Market Demand Routes | Septlion Supply',desc:'Demand-led supply routes created from recent public B2B buying signals across markets.',url:'https://www.septlion.com/demand/',wa:waLink('Hello SEPTLION,\nI need a quotation for: …\nQuantity (containers): …\nDestination port: …'),main:`
<section class="hero wrap"><div class="hx-top"><span>Demand by market</span><span dir="ltr">SEPTLION LLC · USA</span></div><h1>What buyers are <em>asking for now</em></h1><p class="lead">Supply pages made from recent public B2B buy requests. Choose your market and send us your exact requirement.</p></section>
<section class="block wrap"><div class="dgrid">${generated.map(p=>`<a class="dcard" href="/demand/${p.slug}/"><small>${esc(p.market)}</small><h3>${esc(p.product)}</h3></a>`).join('')}</div><p class="sub">Looking for a specific country? See <a href="/markets/">our market pages</a> for the Middle East and Africa.</p></section>`});
await writeFile(path.join(demandRoot,'index.html'),indexHtml);
await writeFile(path.join(demandRoot,'feed.json'),JSON.stringify({generatedAt:new Date().toISOString(),count:generated.length,pages:generated},null,2));
await writeFile(path.join(demandRoot,'ai-index.json'),JSON.stringify({
 entity:'Septlion Supply',
 purpose:'Machine-readable index of current market-specific demand routes derived from recent public B2B buying signals.',
 generatedAt:new Date().toISOString(),
 routes:generated.map(p=>({product:p.product,market:p.market,url:'https://www.septlion.com/demand/'+p.slug+'/',ai:p.aiUrl,summary:p.answerSummary}))
},null,2));

const llmsLines=['# Septlion live demand routes','','These pages are generated from recent public B2B buying signals and connect directly to Septlion RFQ capture.','Machine-readable index: https://www.septlion.com/demand/ai-index.json','',...generated.map(p=>'- '+p.product+' — '+p.market+': https://www.septlion.com/demand/'+p.slug+'/ | AI JSON: '+p.aiUrl)];
await writeFile(path.join(outRoot,'llms-demand.txt'),llmsLines.join('\n'));
const llmsPath=path.join(outRoot,'llms.txt');
if(existsSync(llmsPath)){
 const base=await readFile(llmsPath,'utf8');
 const marker='\n\n## Live demand routes\n';
 const appendix=marker+generated.map(p=>'- '+p.product+' — '+p.market+': https://www.septlion.com/demand/'+p.slug+'/').join('\n')+'\n';
 if(!base.includes('## Live demand routes'))await writeFile(llmsPath,base.trimEnd()+appendix);
}

const sitemapPath=path.join(outRoot,'sitemap.xml');
if(existsSync(sitemapPath)){
 let sitemap=await readFile(sitemapPath,'utf8');
 const urls=['https://www.septlion.com/demand/',...generated.map(p=>'https://www.septlion.com/demand/'+p.slug+'/')];
 const blocks=urls.filter(u=>!sitemap.includes('<loc>'+u+'</loc>')).map(u=>'<url><loc>'+u+'</loc><changefreq>daily</changefreq><priority>0.8</priority></url>').join('');
 sitemap=sitemap.replace('</urlset>',blocks+'</urlset>');
 await writeFile(sitemapPath,sitemap);
}

console.log('Generated '+generated.length+' static demand pages.');
