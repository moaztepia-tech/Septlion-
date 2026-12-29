// Search and AI-search layer for the customer home page (run after the platform
// package and the customer client are in deploy/). It does not change how the
// page looks:
//  - deploy/index.html gets hreflang links, schema.org data (Organization,
//    WebSite, Product list) and the product cards as plain HTML inside #feed,
//    so crawlers that do not run JavaScript can read them. The page's own script
//    replaces that HTML with the interactive cards as soon as it runs.
//  - deploy/en/index.html and deploy/fr/index.html: the home page in English and French.
//  - deploy/sitemap.xml and deploy/llms.txt are rebuilt from what is actually
//    being published, including every demand page in deploy/demand/feed.json.
//  - deploy/markets/: one page per target country in Africa and the Middle East
//    (scripts/market-pages.mjs), in Arabic, French or English.
//  - deploy/products/ and deploy/guides/: a page per flour and the buying guides
//    (scripts/product-pages.mjs), in Arabic, English and French.
//  - deploy/about/ and deploy/privacy/: the company and privacy pages
//    (scripts/company-pages.mjs), in the same three languages.
// Prices are never published: there is no price in the product data.
import {cp, mkdir, readFile, writeFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {allMarketPages, countryName, frenchProduct, marketUrl, PAGES} from './market-pages.mjs';
import {allProductPages, PHOTO_DIR} from './product-pages.mjs';
import {allCompanyPages, notFoundPage} from './company-pages.mjs';
import {LOADS} from './product-copy.mjs';
import {homeIn, MORE_CSS} from './home-languages.mjs';
import {TRADE} from './market-briefs.mjs';
import {homeMenu, siteMenu} from './site-menu.mjs';

export const SITE = 'https://www.septlion.com';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PRODUCTS_URL = SITE + '/new-app/data/products.json';
const WHATSAPP = '+249123667159', EMAIL = 'info@septlion.com';

export const esc = (v = '') => String(v).replace(/[&<>"']/g, m => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[m]));
const ld = v => JSON.stringify(v).replace(/</g, '\\u003c');
const latin = s => String(s ?? '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/٬/g, ',');
const img = u => !u ? null : /^https?:/.test(u) ? u : SITE + '/new-app/' + String(u).replace(/^\/?(new-app\/)?/, '');
const field = (p, label) => (p.fields || []).find(f => f.l === label)?.v || '';

// Arabic catalog wording -> English. Unknown values fall back to a neutral English label.
const NAMES = {'زولانا أساسي': 'Zollana Asasi', 'زولانا خبازو': 'Zollana Khabbazo', 'زولانا كامل': 'Zollana Kamel'};
const TYPES = {'دقيق القمح متعدد الاستخدامات': 'All-purpose wheat flour', 'دقيق القمح للمخابز': 'Bakery wheat flour', 'دقيق القمح الكامل': 'Whole wheat flour'};
const USES = {'للطهي والخبز': 'Cooking and baking', 'للخبز والمخبوزات': 'Bread and bakery products', 'للخبز الكامل': 'Whole-grain bread'};
const titleCase = s => String(s || '').toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
export function englishProduct(p) {
  const size = latin(p.size).replace(/كجم/g, 'kg').replace(/لتر/g, 'L').trim();
  const pack = /شرنك|ورقي/.test(p.pack || '') ? 'Paper bags, shrink-wrapped 10 × 1 kg' : /شوال|منسوج/.test(p.pack || '') ? 'Woven PP sack' : latin(p.pack);
  const qty = latin(field(p, 'كمية الحاوية'));
  const n = qty.match(/[\d,]+/)?.[0];
  const unit = /شوال/.test(qty) ? 'sacks' : /مجموعة|ربطة/.test(qty) ? 'shrink packs' : 'units';
  return {
    id: p.id, brand: p.brand || '', image: img((p.imgs || [])[0]),
    name: NAMES[p.name] || [p.brand, titleCase(p.tag)].filter(Boolean).join(' '),
    type: TYPES[p.type] || titleCase(p.tag) || 'Product', use: USES[field(p, 'الاستخدام')] || '',
    size, pack, moq: 'One 20 ft container',
    perContainer: n ? `Up to ${n} ${unit} per 20 ft container` : 'Confirmed in the quotation',
  };
}

function organization() {
  return {
    '@type': 'Organization', '@id': SITE + '/#organization', name: 'SEPTLION', alternateName: ['Septlion', 'سبتليون', 'Septlion Supply'],
    legalName: 'SEPTLION LLC', url: SITE + '/', logo: SITE + '/brand/septlion-primary-navy.png', email: EMAIL, telephone: WHATSAPP,
    address: {'@type': 'PostalAddress', addressCountry: 'US'}, areaServed: ['Middle East', 'Africa'],
    description: 'SEPTLION is a B2B trading company: it turns a buyer requirement into a quotation and coordinates supply, manufacturing and logistics through to delivery.',
    contactPoint: [{'@type': 'ContactPoint', contactType: 'sales', telephone: WHATSAPP, email: EMAIL, availableLanguage: ['ar', 'en', 'fr']}],
    brand: {'@type': 'Brand', name: 'ZOLLANA'},
  };
}
const LD = {
  ar: {pack: 'وزن العبوة', packing: 'التعبئة', moq: 'أقل طلب', per: 'كمية الحاوية', category: 'دقيق القمح', page: 'سبتليون — توريد تجاري من الاحتياج إلى التنفيذ', range: 'منتجات زولانا'},
  en: {pack: 'Pack size', packing: 'Packing', moq: 'Minimum order', per: 'Per container', category: 'Wheat flour', page: 'SEPTLION — B2B supply from requirement to delivery', range: 'ZOLLANA flour range'},
  fr: {pack: 'Poids du sac', packing: 'Emballage', moq: 'Commande minimale', per: 'Par conteneur', category: 'Farine de blé', page: 'SEPTLION — Fourniture B2B, du besoin à la livraison', range: 'Gamme de farines ZOLLANA'},
};
/** A product's wording for the English or French home. */
const productFor = (p, lang) => lang === 'fr' ? frenchProduct(englishProduct(p)) : englishProduct(p);
export function structuredData(products, lang) {
  const ar = lang === 'ar', w = LD[lang], page = SITE + ({ar: '/', en: '/en/', fr: '/fr/'})[lang];
  const items = products.map((p, i) => {
    const e = productFor(p, lang);
    return {'@type': 'ListItem', position: i + 1, item: {
      '@type': 'Product', '@id': SITE + '/#product-' + p.id, sku: p.id,
      name: ar ? `${p.name} ${p.size || ''}`.trim() : `${e.name} ${e.size}`,
      description: (ar ? [p.type, field(p, 'الاستخدام'), p.pack] : [e.type, e.use, e.pack]).filter(Boolean).join(' · '),
      brand: {'@type': 'Brand', name: p.brand || 'ZOLLANA'}, category: w.category,
      ...(e.image ? {image: e.image} : {}),
      additionalProperty: [
        {'@type': 'PropertyValue', name: w.pack, value: ar ? p.size : e.size},
        {'@type': 'PropertyValue', name: w.packing, value: ar ? p.pack : e.pack},
        {'@type': 'PropertyValue', name: w.moq, value: ar ? 'حاوية واحدة ٢٠ قدمًا' : e.moq},
        {'@type': 'PropertyValue', name: w.per, value: ar ? field(p, 'كمية الحاوية') || 'تُحدد بعرض السعر' : e.perContainer},
      ],
    }};
  });
  return {'@context': 'https://schema.org', '@graph': [
    organization(),
    {'@type': 'WebSite', '@id': SITE + '/#website', url: SITE + '/', name: 'SEPTLION', inLanguage: ['ar', 'en', 'fr'], publisher: {'@id': SITE + '/#organization'}},
    {'@type': 'WebPage', '@id': page + '#webpage', url: page, inLanguage: lang, isPartOf: {'@id': SITE + '/#website'}, about: {'@id': SITE + '/#organization'}, name: w.page},
    {'@type': 'ItemList', '@id': page + '#products', name: w.range, numberOfItems: items.length, itemListElement: items},
  ]};
}

const HREFLANG = `<link rel="alternate" hreflang="ar" href="${SITE}/">\n<link rel="alternate" hreflang="en" href="${SITE}/en/">\n<link rel="alternate" hreflang="fr" href="${SITE}/fr/">\n<link rel="alternate" hreflang="x-default" href="${SITE}/">`;
export function staticCards(products) {
  return products.map(p => {
    const facts = [p.pack, field(p, 'أقل طلب') && 'أقل طلب: ' + field(p, 'أقل طلب'), field(p, 'كمية الحاوية') && 'الحاوية: ' + field(p, 'كمية الحاوية')].filter(Boolean).join(' · ');
    const src = img((p.imgs || [])[0]);
    return `<article class="gcard" data-id="${esc(p.id)}"><div class="gmeta"><strong>${esc(p.name)}</strong><small>${esc([p.type, p.size].filter(Boolean).join(' · '))}</small></div>` +
      (src ? `<img src="${esc(src)}" alt="${esc(`${p.name} ${p.size || ''} — ${p.brand || ''}`.trim())}" loading="lazy" width="320" height="320">` : '') +
      `<p>${esc(facts)}</p></article>`;
  }).join('');
}
export function homepageSeo(html, products) {
  let out = html;
  const feed = '<div class="feed" id="feed" aria-label="بطاقات الأصناف، اسحب للأعلى للتالي" tabindex="0"></div>';
  if (out.split(feed).length !== 2) throw new Error('Home page: product feed container not found exactly once');
  if (out.split('<link rel="canonical" href="https://www.septlion.com/">').length !== 2) throw new Error('Home page: canonical link not found exactly once');
  out = out.replace(feed, feed.replace('></div>', '>' + staticCards(products) + '</div>'));
  // The home page is the site's strongest page: its menu leads search engines (and people) to the
  // countries, guides and company pages, not only the sitemap.
  out = homeMenu(out, 'ar');
  out = out.replace('<link rel="canonical" href="https://www.septlion.com/">', '<link rel="canonical" href="https://www.septlion.com/">\n' + HREFLANG);
  out = out.replace('<meta property="og:locale" content="ar_AR">', '<meta property="og:locale" content="ar_AR"><meta property="og:locale:alternate" content="en_US"><meta property="og:locale:alternate" content="fr_FR">');
  const c = HOME_COPY.ar, attr = [[/<title>[^<]*<\/title>/, `<title>${esc(c.title)}</title>`], [/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(c.desc)}">`],
    [/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${esc(c.title)}">`], [/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${esc(c.desc)}">`],
    ['</section>\n\n<!-- اكتشف -->', `<div class="hx-more">${homeMore('ar', products)}</div></section>\n\n<!-- اكتشف -->`]];
  for (const [from, to] of attr) {
    if (out.split(from).length !== 2) throw new Error('Home page: expected exactly one ' + from);
    out = out.replace(from, () => to);
  }
  out = out.replace('</head>', () => `<style>${MORE_CSS}</style><script type="application/ld+json">${ld(structuredData(products, 'ar'))}</script><script type="application/ld+json">${ld(faqLd('ar', c.faq))}</script>\n</head>`);
  return out;
}

const HOME_COPY = {
  ar: {
    title: 'توريد دقيق القمح بالجملة إلى أفريقيا والشرق الأوسط | سبتليون',
    desc: 'دقيق قمح زولانا بالحاويات للمستوردين والمخابز وتجار الجملة في أفريقيا والشرق الأوسط. اكتب ما تحتاجه، ويصلك عرض سعر واحد واضح من سبتليون.',
    h: ['من طلبك حتى التسليم', 'أصناف دقيق زولانا', 'أسئلة شائعة', 'إلى أين نورّد'],
    lead: 'دقيق قمح زولانا للمستوردين والمخابز وتجار الجملة في أفريقيا والشرق الأوسط. اكتب ما تحتاجه، ويصلك عرض سعر واحد واضح، ثم ننسّق التصنيع والمستندات والشحن.',
    range: 'أقل طلب حاوية واحدة 20 قدماً. السعر يُكتب في العرض حسب وجهتك وكميتك وشروطك.', moq: 'أقل طلب: ', privacy: ['/privacy/', 'الخصوصية'],
    faq: [
      ['ماذا تبيع سبتليون؟', 'دقيق قمح زولانا المطحون في مصر: متعدد الاستخدامات، وللمخابز، وكامل، في أكياس 50 و25 و10 كجم وعبوات 1 كجم.'],
      ['ما أقل كمية؟', 'حاوية واحدة 20 قدماً من أي صنف.'],
      ['إلى أين يكون التسليم؟', 'إلى المشترين في أفريقيا والشرق الأوسط، بشروط FOB أو CFR أو CIF حتى الميناء الذي تختاره. وبعض البلدان نصلها بالشاحنات أيضاً، والتسليم عند الحدود.'],
      ['كيف يُحسب السعر؟', 'حسب الوجهة والكمية والتعبئة وشرط الشحن والدفع. لا ننشر أسعاراً، ويصلك السعر في العرض.'],
      ['من هي سبتليون؟', 'سبتليون (SEPTLION LLC) شركة تجارة مسجلة في الولايات المتحدة، تحوّل طلب المشتري إلى عرض سعر واحد، وتنسّق التصنيع والمستندات والشحن حتى التسليم.'],
    ],
  },
  en: {
    title: 'Wholesale Wheat Flour Supply to Africa and the Middle East | SEPTLION',
    desc: 'ZOLLANA wheat flour by the container for importers, bakeries and wholesalers in Africa and the Middle East. Send your requirement and receive one clear quotation.',
    h: ['From your requirement to delivery', 'ZOLLANA flour range', 'Questions', 'Where we supply'],
    lead: 'ZOLLANA wheat flour for importers, mills, bakeries and wholesalers across the Middle East and Africa. Tell us what you need and SEPTLION returns one clear quotation, then coordinates supply, manufacturing and logistics to your port.',
    range: 'Minimum order is one 20 ft container. Prices are given in the quotation for your destination, volume and terms.', moq: 'Minimum order: ', privacy: ['/privacy/en/', 'Privacy'],
    faq: [
      ['What does SEPTLION sell?', 'ZOLLANA wheat flour: all-purpose, bakery and whole wheat flour, in 50 kg, 25 kg and 10 kg sacks and 1 kg packs.'],
      ['What is the minimum order?', 'One 20 ft container of any product.'],
      ['Where do you deliver?', 'To buyers across the Middle East and Africa, under FOB, CFR or CIF terms to the port you name. Some countries can also be reached by truck, delivered at the border.'],
      ['How is the price set?', 'Each quotation is priced for the destination, volume, packing, Incoterm and payment terms. Prices are not published.'],
      ['Who is SEPTLION?', 'SEPTLION LLC is a US-registered B2B trading company. It turns a buyer requirement into one quotation and coordinates supply, manufacturing, documents and logistics to delivery.'],
    ],
  },
  fr: {
    title: 'SEPTLION — Farine de blé en gros pour l’Afrique et le Moyen-Orient',
    desc: 'SEPTLION est une société de négoce B2B enregistrée aux États-Unis. Envoyez votre besoin et recevez une cotation claire pour la farine de blé ZOLLANA, avec approvisionnement et transport coordonnés vers l’Afrique et le Moyen-Orient.',
    h: ['De votre besoin à la livraison', 'La gamme de farines ZOLLANA', 'Questions fréquentes', 'Pays desservis'],
    lead: 'Farine de blé ZOLLANA pour importateurs, moulins, boulangeries et grossistes en Afrique et au Moyen-Orient. Dites-nous ce qu’il vous faut : SEPTLION vous envoie une cotation claire, puis coordonne l’approvisionnement, la fabrication et le transport jusqu’à votre port.',
    range: 'La commande minimale est d’un conteneur de 20 pieds. Le prix est donné dans la cotation selon la destination, le volume et les conditions.', moq: 'Commande minimale : ', privacy: ['/privacy/fr/', 'Confidentialité'],
    faq: [
      ['Que vend SEPTLION ?', 'De la farine de blé ZOLLANA : tout usage, boulangère et complète, en sacs de 50, 25 et 10 kg et en sachets de 1 kg.'],
      ['Quelle est la commande minimale ?', 'Un conteneur de 20 pieds, quel que soit le produit.'],
      ['Où livrez-vous ?', 'Aux acheteurs d’Afrique et du Moyen-Orient, en FOB, CFR ou CIF jusqu’au port que vous indiquez. Certains pays sont aussi desservis par camion, avec livraison à la frontière.'],
      ['Comment le prix est-il fixé ?', 'Chaque cotation dépend de la destination, du volume, de l’emballage, de l’Incoterm et des conditions de paiement. Les prix ne sont pas publiés.'],
      ['Qui est SEPTLION ?', 'SEPTLION LLC est une société de négoce B2B enregistrée aux États-Unis. Elle transforme le besoin de l’acheteur en une seule cotation et coordonne l’approvisionnement, la fabrication, les documents et le transport jusqu’à la livraison.'],
    ],
  },
};
const faqLd = (lang, faq) => ({'@context': 'https://schema.org', '@type': 'FAQPage', inLanguage: lang, mainEntity: faq.map(([q, a]) => ({'@type': 'Question', name: q, acceptedAnswer: {'@type': 'Answer', text: a}}))});
/** What each home page says below its first screen. */
function homeMore(lang, products, demand = []) {
  const c = HOME_COPY[lang];
  const list = items => `<ul class="links">${items.map(([href, label]) => `<li><a href="${href}">${esc(label)}</a></li>`).join('')}</ul>`;
  const rows = lang === 'ar' ? products.map(p => `${p.name} ${p.size}: ${[p.type, p.pack].filter(Boolean).join('، ')}. ${field(p, 'كمية الحاوية') ? 'الحاوية: ' + field(p, 'كمية الحاوية') + '.' : ''}`)
    : products.map(p => productFor(p, lang)).map(e => `${e.name} ${e.size}${lang === 'fr' ? ' ' : ''}: ${e.type}, ${e.pack}. ${e.perContainer}.`);
  return `<h2>${c.h[0]}</h2><p>${c.lead}</p>
<h2>${c.h[1]}</h2><p>${c.range}</p><ul>${rows.map(r => `<li>${esc(r.trim())}</li>`).join('')}</ul>
<h2>${c.h[2]}</h2>${c.faq.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('')}
<h2>${c.h[3]}</h2>${list(PAGES.map(m => [marketUrl(m, m.langs.includes(lang) ? lang : m.langs[0]), countryName(m, lang)]).sort((a, b) => a[1].localeCompare(b[1], lang)))}
${demand.length && lang === 'en' ? `<h2>Live demand routes</h2>${list(demand.slice(0, 12).map(p => [`/demand/${esc(p.slug)}/`, p.title || p.product + ' — ' + p.market]))}` : ''}
<h2>SEPTLION LLC</h2>${list([...siteMenu(lang).filter(i => ['countries', 'guides', 'about'].includes(i.key)).map(i => [i.href, i.label]), c.privacy, [`mailto:${EMAIL}`, EMAIL]])}`;
}
/** The same page as / in English or French (home-languages.mjs), with the text search engines read below the first screen. */
export function homeInLanguage(lang, products, demand = []) {
  const c = HOME_COPY[lang];
  const jsonld = [structuredData(products, lang), faqLd(lang, c.faq)];
  const cards = products.map(p => ({...productFor(p, lang), id: p.id}));
  return homeIn(lang, {
    title: c.title, desc: c.desc,
    head: HREFLANG + jsonld.map(j => `\n<script type="application/ld+json">${ld(j)}</script>`).join(''),
    feed: cards.map(e => `<article class="gcard" data-id="${esc(e.id)}"><div class="gmeta"><strong>${esc(e.name)}</strong><small>${esc(`${e.type} · ${e.size}`)}</small></div>` +
      (e.image ? `<img src="${esc(e.image)}" alt="${esc(`${e.name} ${e.size} — ${e.brand}`)}" loading="lazy" width="320" height="320">` : '') + `<p>${esc(`${e.pack} · ${c.moq}${e.moq} · ${e.perContainer}`)}</p></article>`).join(''),
    more: homeMore(lang, products, demand),
  });
}
export const englishHome = (products, demand) => homeInLanguage('en', products, demand);

export function sitemapXml(entries) {
  const alt = e => (e.alternates || []).map(a => `<xhtml:link rel="alternate" hreflang="${a.lang}" href="${a.href}"/>`).join('');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n` +
    entries.map(e => `<url><loc>${esc(e.loc)}</loc>${e.lastmod ? `<lastmod>${e.lastmod}</lastmod>` : ''}${alt(e)}</url>`).join('\n') + '\n</urlset>\n';
}
export function siteEntries({demand = [], hasRadarEn = false, markets = [], goods = [], now = new Date().toISOString()}) {
  const home = [{lang: 'ar', href: SITE + '/'}, {lang: 'en', href: SITE + '/en/'}, {lang: 'fr', href: SITE + '/fr/'}, {lang: 'x-default', href: SITE + '/'}];
  const day = now.slice(0, 10);
  const latest = demand.map(p => String(p.updatedAt || '').slice(0, 10)).filter(Boolean).sort().pop() || day;
  return [
    {loc: SITE + '/', lastmod: day, alternates: home}, {loc: SITE + '/en/', lastmod: day, alternates: home}, {loc: SITE + '/fr/', lastmod: day, alternates: home},
    ...(demand.length ? [{loc: SITE + '/demand/', lastmod: latest}] : []),
    ...demand.flatMap(p => {
      const loc = `${SITE}/demand/${p.slug}/`, lastmod = String(p.updatedAt || '').slice(0, 10) || latest;
      if (!p.arUrl) return [{loc, lastmod}];
      const alternates = [{lang: 'en', href: loc}, {lang: 'ar', href: p.arUrl}, {lang: 'x-default', href: loc}];
      return [{loc, lastmod, alternates}, {loc: p.arUrl, lastmod, alternates}];
    }),
    ...goods.map(g => ({loc: g.url, lastmod: day, alternates: g.alternates})),
    ...markets.map(m => ({loc: m.url, lastmod: day, alternates: m.alternates})),
  ];
}
export function llmsTxt(products, demand = [], markets = [], goods = []) {
  const list = products.map(englishProduct).map(e => `- ${e.name} ${e.size} (${e.brand}): ${e.type}; ${e.pack}; minimum order ${e.moq.toLowerCase()}; ${e.perContainer.toLowerCase()}.`);
  return [
    '# SEPTLION', '',
    '> SEPTLION LLC is a US-registered B2B trading company. A buyer describes a requirement; SEPTLION returns one quotation and, after agreement, coordinates supply, manufacturing, documents and logistics to delivery. Focus: wheat flour, the Middle East and Africa.', '',
    '## Key pages',
    `- Arabic home and product catalogue: ${SITE}/`, `- English home: ${SITE}/en/`, `- French home: ${SITE}/fr/`,
    ...(demand.length ? [`- Market demand routes: ${SITE}/demand/`, `- Machine-readable demand index: ${SITE}/demand/ai-index.json`] : []),
    ...(markets.length ? [`- Market pages for Africa and the Middle East: ${SITE}/markets/`] : []), '',
    '## Products (ZOLLANA brand)', ...list,
    '- Prices are not published; each quotation is priced for the destination, volume, Incoterm and payment terms.', '',
    '## How to buy',
    '1. Send the requirement on the site, on WhatsApp or by email: product, quantity (containers), packing, destination port.',
    '2. Receive one SEPTLION quotation (specification, quantity, destination, Incoterm, payment).',
    '3. After acceptance, follow execution: production, inspection, documents, shipment, delivery.', '',
    '## Terms',
    '- Milled in: Egypt. Company: SEPTLION LLC, registered in the United States.',
    `- Payment: ${TRADE.en.items[3][1]}`, `- Documents: ${TRADE.en.items[0][1]}`, `- Inspection: ${TRADE.en.items[1][1]}`,
    '- Delivery: by sea under FOB, CFR or CIF. Where trucks are used, delivery is at the border (DAP) unless the quotation says otherwise.', '',
    ...(demand.length ? ['## Demand intelligence', '- SEPTLION collects public tenders, RFQs and B2B buy requests every six hours, clusters them by product and market, and publishes market pages without exposing buyer identities.', ''] : []),
    ...(goods.length ? ['## Product pages, buying guides and company pages', ...goods.map(g => `- ${g.label} (${g.lang}): ${g.url}`), ''] : []),
    ...(markets.length ? ['## Target markets (Africa and the Middle East)', ...markets.filter(m => m.market).map(m => `- ${m.market} (${m.lang}): ${m.url}`), ''] : []),
    ...(demand.length ? ['## Live demand routes', ...demand.map(p => `- ${p.title || p.product + " — " + p.market}: ${SITE}/demand/${p.slug}/` + (p.arUrl ? ` (Arabic: ${p.arUrl})` : '')), ''] : []),
    '## Contact', `- WhatsApp: ${WHATSAPP}`, `- Email: ${EMAIL}`, '',
  ].join('\n');
}

// The catalog file still carries old counts for some packs (450 and 880 sacks of Asasi). Every
// static page states the same container load as the product pages and the live cards.
const oneWord = s => s && s.replace(/؛ شرنك 10 × 1 كجم/, '، ربطة (10 × 1 كجم)').replace(/مجموعة/, 'ربطة');
export const withLoads = products => products.map(p => ({...p, pack: oneWord(p.pack)})).map(p => !LOADS[p.id] ? p : {...p, fields: (p.fields || []).map(f => f.l !== 'كمية الحاوية' ? f :
  {...f, v: /[\d٠-٩]/.test(f.v) ? f.v.replace(/[\d٠-٩][\d٠-٩٬,]*/, LOADS[p.id].toLocaleString('en-US')).replace(/^(نحو|حوالي|تقريباً)\s+/, 'حتى ') : `حتى ${LOADS[p.id].toLocaleString('en-US')} ${/^[1١] /.test(p.size) ? 'مجموعة' : 'شوالًا'}`})}).map(p => ({...p, fields: (p.fields || []).map(f => ({...f, v: oneWord(f.v)}))}));

export async function loadProducts(fetchImpl = globalThis.fetch) {
  try {
    const r = await fetchImpl(PRODUCTS_URL, {signal: AbortSignal.timeout(8000)});
    if (r.ok) { const d = await r.json(); if (Array.isArray(d?.products) && d.products.length) return {products: withLoads(d.products), source: 'live'}; }
  } catch { /* fall back to the snapshot */ }
  const d = JSON.parse(await readFile(path.join(ROOT, 'sites/customer-client/seo/products.snapshot.json'), 'utf8'));
  return {products: withLoads(d.products), source: 'snapshot'};
}

// The lion and wordmark lockup the customer client draws in its header, saved as a file the
// static pages can use. Taken from the client's own SVG sprite, so it always matches it.
export function logoFromClient(html) {
  const start = html.indexOf('<svg width="0" height="0" style="position:absolute"');
  if (start < 0) return null;
  const end = html.indexOf('</svg>', start);
  const defs = html.slice(start, end).match(/<defs>[\s\S]*<\/defs>/)?.[0];
  if (!defs || !defs.includes('id="lg-h"')) return null;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-58.7 -32.2 1291.5 387.0" style="color:#ffffff" role="img" aria-label="SEPTLION سبتليون">${defs}<use href="#lg-h"/></svg>\n`;
}

/** Drops whole-line notes only: a line starting with //, or a block that starts and ends its own lines. */
export const withoutNotes = text => text.replace(/^[ \t]*\/\/.*\n/gm, '').replace(/^[ \t]*\/\*(?:(?!\*\/)[\s\S])*\*\/[ \t]*\n/gm, '');

export async function applySeo(deployDir = path.join(ROOT, 'deploy'), {fetchImpl} = {}) {
  const {products, source} = await loadProducts(fetchImpl);
  if (source === 'snapshot') console.warn('::warning::Live catalog not reachable; the pages use the saved snapshot');
  const feedFile = path.join(deployDir, 'demand/feed.json');
  const demand = existsSync(feedFile) ? (JSON.parse(await readFile(feedFile, 'utf8')).pages || []) : [];
  const home = path.join(deployDir, 'index.html');
  await writeFile(home, homepageSeo(await readFile(home, 'utf8'), products));
  for (const lang of ['en', 'fr']) {
    await mkdir(path.join(deployDir, lang), {recursive: true});
    await writeFile(path.join(deployDir, lang, 'index.html'), homeInLanguage(lang, products, demand));
  }
  // The client ships as readable source; its notes are for the team and stay out of what visitors receive.
  for (const file of ['index.html', 'en/index.html', 'fr/index.html', 'septlion-bridge.js']) {
    const full = path.join(deployDir, file);
    if (existsSync(full)) await writeFile(full, withoutNotes(await readFile(full, 'utf8')));
  }
  const logo = logoFromClient(await readFile(home, 'utf8'));
  if (logo) { await mkdir(path.join(deployDir, 'brand'), {recursive: true}); await writeFile(path.join(deployDir, 'brand/septlion-lockup-white.svg'), logo); }
  else throw new Error('Home page: logo sprite not found; the static pages would show no logo');
  const markets = allMarketPages(products, demand);
  const goods = [...allProductPages(products), ...allCompanyPages()];
  for (const m of [...markets, ...goods]) {
    await mkdir(path.dirname(path.join(deployDir, m.path)), {recursive: true});
    await writeFile(path.join(deployDir, m.path), m.html);
  }
  // Hostinger answers a wrong address with this file.
  await writeFile(path.join(deployDir, '404.html'), notFoundPage());
  await cp(PHOTO_DIR, path.join(deployDir, 'products/photos'), {recursive: true});
  const hasRadarEn = existsSync(path.join(deployDir, 'demand-intelligence/en/index.html'));
  await writeFile(path.join(deployDir, 'sitemap.xml'), sitemapXml(siteEntries({demand, hasRadarEn, markets, goods})));
  await writeFile(path.join(deployDir, 'llms.txt'), llmsTxt(products, demand, markets, goods));
  console.log(`Search layer: ${products.length} products (${source}), ${demand.length} demand pages and ${markets.length} market pages and ${goods.length} product, guide and company pages in sitemap and llms.txt, homes at /en/ and /fr/.`);
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await applySeo(process.argv[2] ? path.resolve(process.argv[2]) : undefined);
