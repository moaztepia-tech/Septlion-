// Arabic versions of the demand pages for Arab markets (Middle East and North/East Africa).
// Buyers there search in Arabic, so each Arab-market route also gets /demand/<slug>/ar/,
// linked to the English page with hreflang. Facts come from the same row as the English page.
import {esc} from './customer-seo.mjs';
import {pageHead, topBar, footer, dock, faqList} from './market-pages.mjs';

/** Added to the shared theme for the demand pages, English and Arabic. */
export const demandCss = `<style>.hx-top{display:flex;justify-content:space-between;gap:12px;font-size:13px;color:var(--edge)}.dp h1{max-width:none;margin:18px 0 12px}.dp .panel h2{font-size:24px;margin:0 0 10px}.dp .panel p{margin:0 0 10px;color:#d4deef}.dp .panel p:last-child{margin:0}.dp section.block>h2{font-size:26px;margin:0 0 16px}
.dgrid{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}.dcard{display:block;background:#f2f2f4;color:#0b1b3a;clip-path:var(--roof);padding:24px 20px 20px;text-decoration:none}.dcard small{color:#5d6b85;font-size:13.5px}.dcard h3{margin:4px 0 0;font-size:18px;line-height:1.45}.dcard p{margin:6px 0 0;color:#5d6b85;font-size:14.5px}.dcard:hover{background:#fff}.dp .sub a{color:var(--sky)}
@media(max-width:900px){.dgrid{grid-template-columns:1fr 1fr}}@media(max-width:700px){.dgrid{grid-template-columns:1fr}.dp .hero .cta .btn{width:100%}}</style>`;

const MARKETS = [
  ['saudi arabia', 'السعودية'], ['united arab emirates', 'الإمارات'], ['uae', 'الإمارات'], ['oman', 'عُمان'],
  ['qatar', 'قطر'], ['bahrain', 'البحرين'], ['kuwait', 'الكويت'], ['jordan', 'الأردن'], ['iraq', 'العراق'],
  ['yemen', 'اليمن'], ['lebanon', 'لبنان'], ['syria', 'سوريا'], ['palestine', 'فلسطين'], ['egypt', 'مصر'],
  ['sudan', 'السودان'], ['libya', 'ليبيا'], ['tunisia', 'تونس'], ['algeria', 'الجزائر'], ['morocco', 'المغرب'],
  ['mauritania', 'موريتانيا'], ['somalia', 'الصومال'], ['djibouti', 'جيبوتي'], ['comoros', 'جزر القمر'],
];

const CITIES = [['doha', 'الدوحة'], ['muscat', 'مسقط'], ['jebel ali', 'جبل علي'], ['dubai', 'دبي'], ['abu dhabi', 'أبوظبي'], ['riyadh', 'الرياض'], ['jeddah', 'جدة'], ['dammam', 'الدمام'], ['manama', 'المنامة'], ['amman', 'عمّان'], ['cairo', 'القاهرة'], ['alexandria', 'الإسكندرية'], ['khartoum', 'الخرطوم'], ['port sudan', 'بورتسودان'], ['tripoli', 'طرابلس'], ['benghazi', 'بنغازي']];

const PRODUCTS = [
  ['all purpose flour', 'دقيق القمح متعدد الاستخدامات'], ['all-purpose flour', 'دقيق القمح متعدد الاستخدامات'],
  ['whole wheat flour', 'دقيق القمح الكامل'], ['refined wheat flour', 'دقيق القمح الأبيض المكرر'],
  ['bakery flour', 'دقيق المخابز'], ['bread flour', 'دقيق الخبز'], ['wheat flour', 'دقيق القمح'], ['flour', 'الدقيق'],
];

const word = (text, key) => new RegExp('(^|[^a-z])' + key.replace(/[-\s]/g, '[-\\s]') + '([^a-z]|$)').test(text);

/** Arabic country name for a market string such as "Doha, Qatar, Qatar", or null when it is not an Arab market. */
export function arabicMarket(market = '') {
  const m = String(market).toLowerCase();
  if (word(m, 'south sudan')) return null; // English-speaking market
  const country = MARKETS.find(([en]) => word(m, en));
  if (!country) return null;
  const city = CITIES.find(([en]) => word(m, en));
  return city && city[1] !== country[1] ? city[1] + '، ' + country[1] : country[1];
}

export function arabicProduct(product = '') {
  const p = String(product).toLowerCase();
  return (PRODUCTS.find(([en]) => p.includes(en)) || [null, product])[1];
}

const quantityAr = q => String(q || '')
  .replace(/(\d+)\s*Twenty-Foot Containers?/gi, (_, n) => n === '1' ? 'حاوية 20 قدم واحدة' : n + ' حاويات 20 قدم')
  .replace(/(\d+)\s*Forty-Foot Containers?/gi, (_, n) => n === '1' ? 'حاوية 40 قدم واحدة' : n + ' حاويات 40 قدم')
  .replace(/([\d,.]+)\s*(?:Metric )?Tons?\b/gi, '$1 طن')
  .replace(/FCL commercial supply/i, 'توريد تجاري بالحاويات الكاملة')
  .replace(/Commercial \/ FCL volume/i, 'كميات تجارية بالحاويات الكاملة');

export function arabicDemandPage({p, c = {}, product, englishUrl, intentUrl, signals, latest, quantities}) {
  const market = arabicMarket(p.market);
  const prod = arabicProduct(product);
  const url = englishUrl + 'ar/';
  const qty = quantityAr(quantities);
  const title = `توريد ${prod} إلى ${market} | SEPTLION`;
  const description = `مورد ${prod} للمستوردين وتجار الجملة في ${market}. حدّد الكمية والتعبئة وميناء الوصول وشروط التسليم، وأرسل طلب عرض سعر إلى SEPTLION.`;
  const summary = `تستطيع SEPTLION دراسة توريد ${prod} للمشترين في ${market}. تُظهر طلبات الشراء العامة الأخيرة اهتماماً تجارياً فعلياً بهذا السوق، ويتم تأكيد السعر النهائي والتعبئة والكمية وشروط التسليم من خلال طلب عرض السعر.`;
  const service = {
    '@context': 'https://schema.org', '@type': 'Service', name: `توريد ${prod} إلى ${market}`, inLanguage: 'ar',
    serviceType: 'توريد تجاري بين الشركات وإدارة الإمداد', areaServed: {'@type': 'Place', name: p.market},
    provider: {'@type': 'Organization', name: 'SEPTLION LLC', url: 'https://www.septlion.com/'}, url, description,
  };
  const questions = [
    [`هل تورّد SEPTLION ${prod} إلى ${market}؟`, 'نعم. أرسل ميناء الوصول والكمية والتعبئة والمواصفات وشروط التسليم، وتتحقق SEPTLION من مسار التوريد قبل إصدار عرض تجاري.'],
    ['ما الكميات التي يمكن طلبها؟', 'كميات الجملة، وتبدأ من حاوية 20 قدم كاملة، ويمكن دراسة البرامج الأكبر حسب الطلب والوجهة.'],
    ['ما شروط التسليم المتاحة؟', 'يمكن دراسة FOB وCFR وCIF بعد تأكيد الوجهة ومسار التوريد.'],
    ['ماذا أرسل؟', 'ميناء الوصول، والكمية، والتعبئة المفضلة، ومواصفات المنتج، وموعد التسليم، وشرط الشحن (FOB أو CFR أو CIF).'],
    ['هل السعر ثابت؟', 'لا. السعر يُبنى على الطلب الفعلي: الكمية والتعبئة والوجهة وشروط التسليم.'],
  ];
  const faq = {'@context': 'https://schema.org', '@type': 'FAQPage', inLanguage: 'ar', mainEntity: questions.map(([name, text]) => ({'@type': 'Question', name, acceptedAnswer: {'@type': 'Answer', text}}))};
  const signalLine = signals ? (signals === 1 ? 'طلب شراء عام واحد' : `${signals} طلبات شراء عامة`) : 'طلبات شراء عامة حديثة';
  const ask = esc(intentUrl.replace('#live-rfq', '&lang=ar#live-rfq'));
  const wa = 'https://wa.me/249123667159?text=' + encodeURIComponent(`مرحباً SEPTLION،\nأحتاج عرض سعر: ${prod} إلى ${market}.\nالكمية (عدد الحاويات): …\nالتعبئة: …\nميناء الوصول: …`);
  return pageHead({lang: 'ar', title, desc: description, url, jsonld: [service, faq], alternates: [{lang: 'ar', href: url}, {lang: 'en', href: englishUrl}, {lang: 'x-default', href: englishUrl}]}).replace('</head>', demandCss + '</head>') +
    topBar('ar', {home: '/', wa, anchors: false, alt: [{lang: 'en', href: englishUrl, label: 'English'}]}) + `
<main class="dp">
<section class="hero wrap"><div class="hx-top"><span>الطلب في الأسواق</span><span dir="ltr">SEPTLION LLC · USA</span></div><h1>توريد ${esc(prod)}<br><em>${esc(market)}</em></h1><p class="lead">${esc(description)}</p><div class="cta"><a class="btn pri" href="${ask}">اطلب عرض سعر</a></div>
<div class="facts"><div><span>السوق</span><b>${esc(market)}</b></div><div><span>الطلب في السوق</span><b>${esc(signalLine)}</b></div><div><span>آخر طلب رُصد</span><b>${esc(String(latest || '').slice(0, 10) || 'حديث')}</b></div><div><span>الكمية المطلوبة</span><b>${esc(qty)}</b></div></div></section>
<section class="block wrap"><div class="panel"><h2>صفحة مبنية على طلب فعلي</h2><p>${esc(summary)}</p></div></section>
<section class="block wrap" id="faq"><h2>أسئلة شائعة</h2>${faqList(questions)}</section>
<section class="wrap"><div class="band"><div><h2>أرسل طلبك إلى ${esc(market)}</h2><p>الكمية والتعبئة والمواصفات وميناء الوصول.</p></div><div class="cta"><a class="btn pri" href="${ask}">اطلب عرض سعر</a></div></div></section>
</main>
${footer('ar', '/')}${dock('ar', wa)}
</body></html>
`;
}
