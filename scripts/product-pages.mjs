// Pages for what buyers search for by name, next to the country pages:
//   /products/<slug>/  one per ZOLLANA flour (bread, all-purpose, whole wheat)
//   /guides/<slug>/    how a price per ton is built, and how many bags a container holds
// Arabic is the main page, English and French live at en/ and fr/. The words and figures
// are in product-copy.mjs. The pages publish no price: the price calculator only converts
// a figure the visitor types.
import {SITE, esc, englishProduct} from './customer-seo.mjs';
import {quoteForm} from './quote-form.mjs';
import {TRADE} from './market-briefs.mjs';
import {MARKETS, marketUrl, pageHead, topBar, footer, dock, faqList, stepsList, tradeBlock} from './market-pages.mjs';
import {PRODUCT_PAGES, PRODUCT_COPY, GUIDE_COPY, SPECS, LOADS, UI} from './product-copy.mjs';

const LANGS = ['ar', 'en', 'fr'], LABEL = {ar: 'العربية', en: 'English', fr: 'Français'};
const HOME = {ar: '/', en: '/en/', fr: '/en/'};
const WHATSAPP = '249123667159';
const langPath = lang => lang === 'ar' ? '' : lang + '/';
// Portuguese pages link to the English product page; an unknown product has no page.
export const productPath = (key, lang) => { const p = PRODUCT_PAGES.find(x => x.key === key); return p ? `/products/${p.slug}/${langPath(LANGS.includes(lang) ? lang : 'en')}` : ''; };
export const guidePath = (key, lang) => `/guides/${GUIDE_COPY[key].slug}/${langPath(lang)}`;
const alternatesFor = pathOf => [...LANGS.map(l => ({lang: l, href: SITE + pathOf(l)})), {lang: 'x-default', href: SITE + pathOf('en')}];

const kilos = p => Number(englishProduct(p).size.match(/\d+/)[0]);
const keyOf = p => p.id.replace(/\d+$/, '');
const unitKilos = p => kilos(p) === 1 ? 10 : kilos(p);   // 1 kg bags travel in shrinks of ten
const num = (n, lang) => lang === 'fr' ? String(n).replace(/\B(?=(\d{3})+$)/g, '\u202f') : String(n).replace(/\B(?=(\d{3})+$)/g, ',');
const dec = (s, lang) => lang === 'fr' ? s.replace(/\./g, ',').replace(/%/g, '\u00a0%') : s;
const about = (s, lang) => UI[lang].bound.about(s);
const specText = (k, v, lang) => k === 'shelf' ? UI[lang].months(v) : Array.isArray(v) ? UI[lang].bound[v[0]](specText(k, v[1], lang)) : dec(lang === 'ar' ? v.replace(/^([\d.]+)–(.+)$/, 'من $1 إلى $2') : v, lang).replace(/ s$/, ' ' + UI[lang].seconds);
const tonnes = p => LOADS[p.id] * unitKilos(p) / 1000;
const sizeIn = (p, lang) => `${kilos(p)}\u00a0${UI[lang].kg}`;
const nameOf = (p, lang) => PRODUCT_COPY[keyOf(p)][lang].name;
const unitWord = (p, lang) => kilos(p) === 1 ? UI[lang].shrink : UI[lang].sack;
// Arabic counts in whole hundreds take the plain noun: 480 شوالاً but 2,400 شوال.
const count = (p, lang) => `${num(LOADS[p.id], lang)} ${lang === 'ar' && kilos(p) > 1 ? (LOADS[p.id] % 100 ? 'شوالاً' : 'شوال') : unitWord(p, lang)}`;

// The catalog drives the pages; a product without words or a load here must not slip through.
function checked(products) {
  const list = products.filter(p => /دقيق/.test(p.sub || p.type || ''));
  for (const p of list) if (!PRODUCT_COPY[keyOf(p)] || !LOADS[p.id]) throw new Error('Product pages: no text or container load for ' + p.id);
  for (const {key} of PRODUCT_PAGES) if (!list.some(p => keyOf(p) === key)) throw new Error('Product pages: not in the catalog: ' + key);
  const rank = PRODUCT_PAGES.map(p => p.key);
  return list.sort((a, b) => rank.indexOf(keyOf(a)) - rank.indexOf(keyOf(b)) || kilos(b) - kilos(a));
}

const css = `<style>.pp h1{text-align:center;max-width:none;margin:18px 0 12px}.pp .lead{margin-inline:auto;text-align:center}.pp .hx-top{display:flex}
.pp .duo{display:grid;grid-template-columns:1fr 1fr;gap:22px;align-items:start;margin-top:28px}.pp .duo .qf{max-width:none;margin:0;width:100%}
.show{background:#f1f0ee;color:var(--ink);clip-path:var(--roof);padding:26px 20px 20px}.show img{display:block;width:100%;max-width:400px;height:auto;margin-inline:auto;aspect-ratio:1;object-fit:contain;mix-blend-mode:multiply}.show .sizes{display:flex;gap:8px;justify-content:center;margin-top:12px}
.show .sizes button{flex:1;max-width:130px;min-height:46px;border:0;background:#dfe5f0;color:var(--ink);font:600 15px/1 var(--font);clip-path:var(--cut8);cursor:pointer}.show .sizes button[aria-pressed=true]{background:#051945;color:#fff}.show .sizes button:focus-visible{outline:0;background:#3b5784;color:#fff}
.show .load{text-align:center;margin:12px 0 0;font-size:14.5px;color:var(--ink2)}.show .load b{color:var(--ink)}
.pp .facts{grid-template-columns:repeat(3,1fr);margin-top:22px}.pp .two{display:grid;grid-template-columns:1fr 1fr;gap:16px;align-items:start}.pp .two h2{font-size:26px;margin:0 0 14px}
.tb{width:100%;border-collapse:collapse;font-size:16px}.tb th,.tb td{padding:13px 8px;text-align:start;border-bottom:1px solid #2c4670;vertical-align:top}.tb tr:last-child>*{border-bottom:0}.tb thead th{color:var(--dim);font-size:13px;font-weight:600}.tb tbody th{font-weight:600}.tb td{color:#d4deef}.tb a{color:var(--sky);text-underline-offset:4px}
.tb.c td,.tb.c thead th:not(:first-child){text-align:center}.yes{color:#9fd3b8;font-weight:700}.no{color:#7f95b8}.note{color:var(--muted);font-size:14.5px;margin:14px 0 0}
.reads{display:grid;grid-template-columns:1fr 1fr;gap:14px}.reads a{display:flex;justify-content:space-between;align-items:center;gap:14px;text-decoration:none;background:#10244c;clip-path:var(--cut8);padding:20px;font-weight:600}.reads a:after{content:"";flex:none;width:9px;height:9px;border:solid var(--sky);border-width:2px 2px 0 0;transform:rotate(45deg)}[dir=rtl] .reads a:after{transform:rotate(-135deg)}.reads a:hover{background:#17305f}
.answer{font-size:clamp(21px,3.4vw,30px);line-height:1.5;font-weight:700;text-align:center;margin:0 auto 10px;max-width:800px;color:#fff}
.calc{background:var(--card);color:var(--ink);clip-path:var(--roof);padding:28px 24px 24px}.calc h2{font-size:24px;margin:0 0 4px;text-align:center}.calc .sub{color:var(--ink2);text-align:center;margin:0 auto 16px;font-size:14.5px}.calc label{display:grid;gap:5px;font-size:13.5px;font-weight:600;margin-top:12px}
.calc .in{display:block;padding:1.5px;background:var(--edge);clip-path:var(--cut8)}.calc .in:focus-within{background:#051945}.calc .in>*{display:block;width:100%;min-height:48px;padding:9px 14px;border:0;border-radius:0;outline:0;clip-path:var(--cut8);background:#fff;color:var(--ink);color-scheme:light;font:500 17px/1.4 var(--font)}
.calc output{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:16px}.calc output>p{grid-column:1/-1;margin:0;padding:18px 12px;text-align:center;background:#e3e8f2;color:var(--ink2);clip-path:var(--cut8);font-size:14.5px}.calc output div{background:#051945;color:#fff;clip-path:var(--cut8);padding:14px 10px;text-align:center}.calc output span{display:block;font-size:12.5px;color:#b5c7e6}.calc output b{display:block;font-size:22px;line-height:1.4;overflow-wrap:anywhere}.calc output small{display:block;font-size:12.5px;color:#b5c7e6}
.parts{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}.parts h3{margin:0 0 6px;font-size:17px;color:var(--sky)}.parts p{margin:0;color:var(--muted);font-size:15px}
@media(max-width:900px){.pp .duo,.pp .two,.reads{grid-template-columns:1fr}.parts{grid-template-columns:1fr 1fr}.show{max-width:640px;width:100%;margin-inline:auto}.pp .duo .qf{margin-inline:auto;max-width:640px}}
@media(max-width:700px){.show{padding-top:16px}.show img{max-width:230px}.pp .facts{grid-template-columns:1fr}.pp .facts div{display:flex;justify-content:space-between;align-items:center;padding:13px 16px}.pp .facts b{margin:0;font-size:15.5px}.parts{grid-template-columns:1fr}.tb{font-size:15px}.tb th,.tb td{padding:12px 5px}.pp .panel{padding:20px 16px}}</style>`;

const countriesIn = lang => MARKETS.map(m => [m.slug, m.names[lang] || m.names.en, m.names.en]).sort((a, b) => a[1].localeCompare(b[1], lang));
const waLink = text => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;
const WA_TEXT = {
  ar: s => `مرحباً SEPTLION،\nأحتاج عرض سعر: ${s}.\nالعبوة: …\nالكمية (عدد الحاويات): …\nميناء الوصول: …`,
  en: s => `Hello SEPTLION,\nI need a quotation: ${s}.\nPack: …\nQuantity (containers): …\nDestination port: …`,
  fr: s => `Bonjour SEPTLION,\nJe souhaite une cotation : ${s}.\nEmballage : …\nQuantité (conteneurs) : …\nPort de destination : …`,
};
const FLOUR = {ar: 'دقيق قمح زولانا', en: 'ZOLLANA wheat flour', fr: 'farine de blé ZOLLANA'};
const HOW = {ar: 'كيف يتم الطلب', en: 'How to order', fr: 'Comment commander'};

const crumbs = (lang, name, url) => ({'@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{'@type': 'ListItem', position: 1, name: 'SEPTLION', item: SITE + HOME[lang]}, {'@type': 'ListItem', position: 2, name, item: url}]});
const faqLd = (lang, faq) => ({'@context': 'https://schema.org', '@type': 'FAQPage', inLanguage: lang, mainEntity: faq.map(([q, a]) => ({'@type': 'Question', name: q, acceptedAnswer: {'@type': 'Answer', text: a}}))});
const block = (id, h, body, sub = '') => `<section class="block wrap" id="${id}" aria-labelledby="${id}H"><div class="head"><div><h2 id="${id}H">${esc(h)}</h2>${sub ? `<p class="sub">${esc(sub)}</p>` : ''}</div></div>${body}</section>`;
const reads = links => `<div class="reads">${links.map(([href, label]) => `<a href="${href}">${esc(label)}</a>`).join('')}</div>`;
// Countries whose page exists in this language; the English page also lists the rest.
const marketLinks = lang => `<ul class="chips">${MARKETS.filter(m => m.langs.includes(lang)).map(m => `<li><a href="${marketUrl(m, lang)}">${esc(m.names[lang] || m.names.en)}</a></li>`).join('')}</ul>`;

function shell({lang, title, desc, pathOf, jsonld, wa, main}) {
  const url = SITE + pathOf(lang);
  return pageHead({lang, title, desc, url, alternates: alternatesFor(pathOf), jsonld}) + css +
    topBar(lang, {home: HOME[lang], wa, request: true, anchors: false, alt: LANGS.filter(l => l !== lang).map(l => ({lang: l, href: pathOf(l), label: LABEL[l]}))}) +
    `\n<main class="pp">${main}</main>\n${footer(lang, HOME[lang])}${dock(lang, wa)}\n</body></html>\n`;
}
const packRows = (list, lang, withName) => list.map(p => `<tr><th scope="row">${esc(withName ? `${nameOf(p, lang)} · ${sizeIn(p, lang)}` : sizeIn(p, lang))}</th><td>${esc(about(count(p, lang), lang))}</td><td>${esc(about(`${dec(String(tonnes(p)), lang)}\u00a0${lang === 'ar' ? 'طناً' : UI[lang].ton}`, lang))}</td></tr>`).join('');
const packTable = (list, lang, withName) => `<table class="tb"><thead><tr>${UI[lang].cols.map(c => `<th scope="col">${esc(c)}</th>`).join('')}</tr></thead><tbody>${packRows(list, lang, withName)}</tbody></table>`;

export function productPage(key, lang, products) {
  const c = PRODUCT_COPY[key][lang], u = UI[lang], all = checked(products), packs = all.filter(p => keyOf(p) === key);
  const pathOf = l => productPath(key, l), url = SITE + pathOf(lang), wa = waLink(WA_TEXT[lang](c.name));
  const pics = packs.map(p => ({p, src: englishProduct(p).image}));
  const spec = Object.entries(SPECS[key]).map(([k, v]) => `<tr><th scope="row">${esc(u.specs[k])}</th><td>${esc(specText(k, v, lang))}</td></tr>`).join('');
  const jsonld = [
    {'@context': 'https://schema.org', '@type': 'Product', '@id': url + '#product', name: c.name, description: c.desc, url, category: 'Wheat flour', inLanguage: lang,
      brand: {'@type': 'Brand', name: 'ZOLLANA'}, image: pics.map(x => x.src).filter(Boolean), countryOfOrigin: {'@type': 'Country', name: 'Egypt'},
      additionalProperty: Object.entries(SPECS[key]).map(([k, v]) => ({'@type': 'PropertyValue', name: u.specs[k], value: specText(k, v, lang)}))},
    faqLd(lang, c.faq), crumbs(lang, c.name, url)];
  const loadText = p => `${esc(u.cols[1])}${lang === 'fr' ? '\u00a0' : ''}: <b>${esc(about(count(p, lang), lang))}</b>`;
  const main = `
<section class="hero wrap"><div class="hx-top"><span>${esc(u.top)}</span><span dir="ltr">SEPTLION LLC · USA</span></div><h1>${esc(c.h1)}</h1><p class="lead">${esc(c.lead)}</p>
<div class="duo"><div><div class="show"><img src="${esc(pics[0].src)}" alt="${esc(`${c.name} ${sizeIn(packs[0], lang)}`)}" width="640" height="640" fetchpriority="high">
<div class="sizes" role="group" aria-label="${esc(u.pick)}">${pics.map(({p, src}, i) => `<button type="button" aria-pressed="${i === 0}" data-i="${i}" data-src="${esc(src)}" data-alt="${esc(`${c.name} ${sizeIn(p, lang)}`)}">${esc(sizeIn(p, lang))}</button>`).join('')}</div>
${packs.map((p, i) => `<p class="load"${i ? ' hidden' : ''}>${loadText(p)}</p>`).join('')}</div></div>
${quoteForm(null, lang, wa, packs, false, {countries: countriesIn(lang), channel: 'product_page'})}</div>
<div class="facts">${u.facts.map(([a, b]) => `<div><span>${esc(a)}</span><b>${esc(b)}</b></div>`).join('')}</div>
<script>(function(){var b=[].slice.call(document.querySelectorAll('.sizes button')),g=document.querySelector('.show img'),l=document.querySelectorAll('.show .load'),s=document.querySelector('#request select[name=product]');
function pick(i){b.forEach(function(x,n){x.setAttribute('aria-pressed',n===i);l[n].hidden=n!==i});g.src=b[i].getAttribute('data-src');g.alt=b[i].getAttribute('data-alt')}
b.forEach(function(x,i){x.addEventListener('click',function(){pick(i);s.selectedIndex=i})});s.addEventListener('change',function(){pick(s.selectedIndex)})})();</script></section>
<section class="block wrap"><div class="two"><div class="panel" id="specs"><h2>${esc(u.specH)}</h2><table class="tb"><tbody>${spec}</tbody></table><p class="note">${esc(key === 'kamel' ? u.refNote : u.specNote)}</p></div>
<div class="panel" id="packs"><h2>${esc(u.packH)}</h2>${packTable(packs, lang)}<p class="note">${esc(u.packSub)}</p></div></div></section>
${block('compare', u.compareH, `<div class="panel"><table class="tb"><thead><tr>${u.compareCols.map(x => `<th scope="col">${esc(x)}</th>`).join('')}</tr></thead><tbody>${PRODUCT_PAGES.map(({key: k}) => `<tr><th scope="row">${k === key ? esc(PRODUCT_COPY[k][lang].name) : `<a href="${productPath(k, lang)}">${esc(PRODUCT_COPY[k][lang].name)}</a>`}</th><td>${esc(PRODUCT_COPY[k][lang].best)}</td><td>${esc(all.filter(p => keyOf(p) === k).map(kilos).sort((a, b) => b - a).join(' · ') + ' ' + u.kg)}</td></tr>`).join('')}</tbody></table></div>`)}
${block('how', HOW[lang], stepsList(lang))}
${block('docs', TRADE[lang].h, tradeBlock(lang))}
${block('faq', u.faqH, faqList(c.faq))}
${block('read', u.moreH, reads(Object.keys(GUIDE_COPY).map(k => [guidePath(k, lang), GUIDE_COPY[k][lang].short])))}
${block('markets', u.marketsH, marketLinks(lang), u.marketsSub)}`;
  return shell({lang, title: c.title, desc: c.desc, pathOf, jsonld, wa, main});
}

// One calculator per guide. Nothing is sent or stored; it only does the arithmetic.
function calculator(kind, lang, list) {
  const g = GUIDE_COPY[kind][lang], u = UI[lang];
  const data = list.map(p => [unitKilos(p), LOADS[p.id], unitWord(p, lang)]);
  const cfg = JSON.stringify({k: kind, d: data, per: g.per, e: g.empty, a: about('', lang).trim(), t: u.ton, f: g.full || '', l: lang === 'fr' ? 'fr-FR' : 'en-US'}).replace(/</g, '\\u003c');
  return `<div class="calc" id="calc"><h2>${esc(u.calc)}</h2><p class="sub">${esc(g.calcSub)}</p>
<label>${esc(u.pack)}<span class="in"><select>${list.map(p => `<option>${esc(`${nameOf(p, lang)} · ${sizeIn(p, lang)}`)}</option>`).join('')}</select></span></label>
<label>${esc(g.input)}<span class="in"><input type="text" inputmode="decimal" dir="ltr" autocomplete="off" maxlength="12"></span></label>
<output aria-label="${esc(u.result)}"><p>${esc(g.empty)}</p></output></div>
<script>(function(){var C=${cfg},b=document.getElementById('calc'),s=b.querySelector('select'),i=b.querySelector('input'),o=b.querySelector('output');
var read=function(v){v=v.replace(/[٠-٩]/g,function(d){return '٠١٢٣٤٥٦٧٨٩'.indexOf(d)}).replace(/٫/g,'.').replace(/[\\s٬]/g,'');if(/,\\d{3}(\\D|$)/.test(v))v=v.replace(/,/g,'');return parseFloat(v.replace(',','.'))};
var n=function(x,m){return x.toLocaleString(C.l,{maximumFractionDigits:m})};
var box=function(a,v,c){var d=document.createElement('div');[['span',a],['b',v],['small',c]].forEach(function(x){var e=document.createElement(x[0]);e.textContent=x[1];d.appendChild(e)});return d};
var run=function(){var v=read(i.value),d=C.d[s.selectedIndex];o.textContent='';if(!(v>0)||!isFinite(v)){var p=document.createElement('p');p.textContent=C.e;o.appendChild(p);return}
var tons=d[0]*d[1]/1000;if(C.k==='price'){o.appendChild(box(C.per[0],n(v*d[0]/1000,2),d[2]));o.appendChild(box(C.per[1],n(v*tons,0),C.a+' '+n(tons,1)+' '+C.t))}
else{var c=Math.ceil(v/tons-1e-9);o.appendChild(box(C.per[0],n(c,0),C.f+': '+C.a+' '+n(c*tons,1)+' '+C.t));o.appendChild(box(C.per[1],n(Math.ceil(v*1000/d[0]-1e-9),0),d[2]))}};
i.addEventListener('input',run);s.addEventListener('change',run)})();</script>`;
}

export function guidePage(kind, lang, products) {
  const g = GUIDE_COPY[kind][lang], u = UI[lang], all = checked(products);
  const pathOf = l => guidePath(kind, l), url = SITE + pathOf(lang), wa = waLink(WA_TEXT[lang](FLOUR[lang]));
  const other = Object.keys(GUIDE_COPY).find(k => k !== kind);
  const jsonld = [{'@context': 'https://schema.org', '@type': 'Article', headline: g.h1, description: g.desc, inLanguage: lang, url, mainEntityOfPage: url,
    author: {'@type': 'Organization', '@id': SITE + '/#organization', name: 'SEPTLION', url: SITE + '/'}, publisher: {'@type': 'Organization', '@id': SITE + '/#organization', name: 'SEPTLION'}}, faqLd(lang, g.faq), crumbs(lang, g.h1, url)];
  const has = [[1, 1, 1], [1, 1, 1], [0, 1, 1], [0, 0, 1], [0, 0, 0]];
  const mark = v => v ? '<span class="yes" role="img" aria-label="✓">✓</span>' : '<span class="no" role="img" aria-label="✗">✗</span>';
  const middle = kind === 'price' ? `${block('parts', g.partsH, `<div class="parts">${g.parts.map(([a, b]) => `<div class="panel"><h3>${esc(a)}</h3><p>${esc(b)}</p></div>`).join('')}</div>`)}
${block('terms', g.termsH, `<div class="panel"><table class="tb c"><thead><tr>${g.termsCols.map(x => `<th scope="col">${esc(x)}</th>`).join('')}</tr></thead><tbody>${g.terms.map((t, i) => `<tr><th scope="row">${esc(t)}</th>${has[i].map(v => `<td>${mark(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`, g.termsSub)}`
    : `${block('table', u.packH, `<div class="panel">${packTable(all, lang, true)}</div>`, u.packSub)}
${block('tips', g.tipsH, `<div class="panel"><ul class="checks">${g.tips.map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>`)}`;
  const main = `
<section class="hero wrap"><div class="hx-top"><span>${esc(u.guide)}</span><span dir="ltr">SEPTLION LLC · USA</span></div><h1>${esc(g.h1)}</h1>${g.answer ? `<p class="answer">${esc(g.answer)}</p>` : ''}<p class="lead">${esc(g.lead)}</p>
<div class="duo">${calculator(kind, lang, all)}
${quoteForm(null, lang, wa, all, false, {countries: countriesIn(lang), channel: 'guide_page'})}</div></section>
${middle}
${block('faq', u.faqH, faqList(g.faq))}
${block('read', u.moreH, reads([[guidePath(other, lang), GUIDE_COPY[other][lang].short], ...PRODUCT_PAGES.map(({key}) => [productPath(key, lang), PRODUCT_COPY[key][lang].h1])]))}
${block('markets', u.marketsH, marketLinks(lang), u.marketsSub)}`;
  return shell({lang, title: g.title, desc: g.desc, pathOf, jsonld, wa, main});
}

/** Every page as {path, html, url, lang, alternates, label} for writing, the sitemap and llms.txt. */
export function allProductPages(products) {
  const out = [];
  const add = (pathOf, lang, html, label) => out.push({path: pathOf(lang).slice(1) + 'index.html', html, url: SITE + pathOf(lang), lang, label, alternates: alternatesFor(pathOf)});
  for (const {key} of PRODUCT_PAGES) for (const l of LANGS) add(x => productPath(key, x), l, productPage(key, l, products), PRODUCT_COPY[key][l].h1);
  for (const key of Object.keys(GUIDE_COPY)) for (const l of LANGS) add(x => guidePath(key, x), l, guidePage(key, l, products), GUIDE_COPY[key][l].h1);
  return out;
}
