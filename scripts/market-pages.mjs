// Evergreen market pages for the countries SEPTLION targets in Africa and the Middle East.
// One page per country at /markets/<slug>/ in the language buyers there search in (Arabic,
// French or English); the Maghreb also gets a French page at /markets/<slug>/fr/.
// The pages state only what is true for every market: the ZOLLANA range, the minimum order,
// how quoting works and what to send. They make no claim of past shipments or live demand.

import {countriesPath, siteMenu} from './site-menu.mjs';
import {visitScript} from './visit-beacon-snippet.mjs';
import {SITE, esc, englishProduct} from './customer-seo.mjs';
import {themeCss, ICON_WA, ICONS, LOGO, LOGO_DEFS, FRAME, productVisual} from './seo-theme.mjs';
import {quoteForm} from './quote-form.mjs';
import {productPath, footLinks} from './product-pages.mjs';
import {companyLinks} from './company-pages.mjs';
import {BRIEFS, BRIEF_TITLE, TRADE, tradeFor} from './market-briefs.mjs';
import {french} from './product-copy.mjs';

const WHATSAPP = '249123667159', EMAIL = 'info@septlion.com';
const ld = v => JSON.stringify(v).replace(/</g, '\\u003c');

// slug, languages (first is the main page), region, names {ar,fr,en}, ports {ar,fr,en}
export const MARKETS = [
  // Middle East
  ['saudi-arabia', ['ar', 'en'], 'me', {ar: 'السعودية', en: 'Saudi Arabia'}, {ar: 'جدة أو الدمام', en: 'Jeddah or Dammam'}],
  ['united-arab-emirates', ['ar', 'en'], 'me', {ar: 'الإمارات', en: 'United Arab Emirates'}, {ar: 'جبل علي', en: 'Jebel Ali'}],
  ['oman', ['ar', 'en'], 'me', {ar: 'عُمان', en: 'Oman'}, {ar: 'صحار أو مسقط', en: 'Sohar or Muscat'}],
  ['qatar', ['ar', 'en'], 'me', {ar: 'قطر', en: 'Qatar'}, {ar: 'ميناء حمد', en: 'Hamad Port'}],
  ['kuwait', ['ar', 'en'], 'me', {ar: 'الكويت', en: 'Kuwait'}, {ar: 'الشويخ', en: 'Shuwaikh'}],
  ['bahrain', ['ar', 'en'], 'me', {ar: 'البحرين', en: 'Bahrain'}, {ar: 'ميناء خليفة بن سلمان', en: 'Khalifa Bin Salman Port'}],
  ['jordan', ['ar', 'en'], 'me', {ar: 'الأردن', en: 'Jordan'}, {ar: 'العقبة', en: 'Aqaba'}],
  ['iraq', ['ar'], 'me', {ar: 'العراق', en: 'Iraq'}, {ar: 'أم قصر', en: 'Umm Qasr'}],
  ['yemen', ['ar'], 'me', {ar: 'اليمن', en: 'Yemen'}, {ar: 'عدن أو الحديدة', en: 'Aden or Hodeidah'}],
  // North Africa
  ['sudan', ['ar'], 'na', {ar: 'السودان', en: 'Sudan'}, {ar: 'بورتسودان', en: 'Port Sudan'}],
  ['egypt', ['ar'], 'na', {ar: 'مصر', en: 'Egypt'}, {ar: 'الإسكندرية أو دمياط', en: 'Alexandria or Damietta'}],
  ['libya', ['ar'], 'na', {ar: 'ليبيا', en: 'Libya'}, {ar: 'طرابلس أو بنغازي أو مصراتة', en: 'Tripoli, Benghazi or Misrata'}],
  ['algeria', ['ar', 'fr'], 'na', {ar: 'الجزائر', fr: 'Algérie', en: 'Algeria'}, {ar: 'الجزائر العاصمة أو وهران', fr: 'Alger ou Oran', en: 'Algiers or Oran'}],
  ['morocco', ['ar', 'fr'], 'na', {ar: 'المغرب', fr: 'Maroc', en: 'Morocco'}, {ar: 'الدار البيضاء أو طنجة المتوسط', fr: 'Casablanca ou Tanger Med', en: 'Casablanca or Tanger Med'}],
  ['tunisia', ['ar', 'fr'], 'na', {ar: 'تونس', fr: 'Tunisie', en: 'Tunisia'}, {ar: 'رادس', fr: 'Radès', en: 'Rades'}],
  ['mauritania', ['ar', 'fr'], 'na', {ar: 'موريتانيا', fr: 'Mauritanie', en: 'Mauritania'}, {ar: 'نواكشوط', fr: 'Nouakchott', en: 'Nouakchott'}],
  // West and Central Africa (French)
  ['senegal', ['fr'], 'wa', {fr: 'Sénégal', en: 'Senegal'}, {fr: 'Dakar', en: 'Dakar'}],
  ['cote-divoire', ['fr'], 'wa', {fr: "Côte d'Ivoire", en: "Côte d'Ivoire"}, {fr: 'Abidjan ou San-Pédro', en: 'Abidjan or San-Pédro'}],
  ['cameroon', ['fr'], 'wa', {fr: 'Cameroun', en: 'Cameroon'}, {fr: 'Douala ou Kribi', en: 'Douala or Kribi'}],
  ['guinea', ['fr'], 'wa', {fr: 'Guinée', en: 'Guinea'}, {fr: 'Conakry', en: 'Conakry'}],
  ['benin', ['fr'], 'wa', {fr: 'Bénin', en: 'Benin'}, {fr: 'Cotonou', en: 'Cotonou'}],
  ['togo', ['fr'], 'wa', {fr: 'Togo', en: 'Togo'}, {fr: 'Lomé', en: 'Lomé'}],
  ['mali', ['fr'], 'wa', {fr: 'Mali', en: 'Mali'}, {fr: 'Dakar ou Abidjan, puis transport terrestre', en: 'Dakar or Abidjan, then overland'}],
  ['burkina-faso', ['fr'], 'wa', {fr: 'Burkina Faso', en: 'Burkina Faso'}, {fr: 'Abidjan ou Lomé, puis transport terrestre', en: 'Abidjan or Lomé, then overland'}],
  ['dr-congo', ['fr'], 'wa', {fr: 'RD Congo', en: 'DR Congo'}, {fr: 'Matadi', en: 'Matadi'}],
  ['djibouti', ['fr'], 'ea', {fr: 'Djibouti', en: 'Djibouti'}, {fr: 'Doraleh', en: 'Djibouti (Doraleh)'}],
  // West and East Africa (English)
  ['nigeria', ['en'], 'wa', {en: 'Nigeria'}, {en: 'Lagos Apapa or Tin Can Island'}],
  ['ghana', ['en'], 'wa', {en: 'Ghana'}, {en: 'Tema'}],
  ['liberia', ['en'], 'wa', {en: 'Liberia'}, {en: 'Monrovia'}],
  ['sierra-leone', ['en'], 'wa', {en: 'Sierra Leone'}, {en: 'Freetown'}],
  ['kenya', ['en'], 'ea', {en: 'Kenya'}, {en: 'Mombasa'}],
  ['tanzania', ['en'], 'ea', {en: 'Tanzania'}, {en: 'Dar es Salaam'}],
  ['uganda', ['en'], 'ea', {en: 'Uganda'}, {en: 'Mombasa, then overland'}],
  ['ethiopia', ['en'], 'ea', {en: 'Ethiopia'}, {en: 'Djibouti, then overland'}],
  ['somalia', ['en'], 'ea', {en: 'Somalia'}, {en: 'Mogadishu or Berbera'}],
  ['south-sudan', ['en'], 'ea', {en: 'South Sudan'}, {en: 'Mombasa, then overland'}],
  ['eritrea', ['en'], 'ea', {en: 'Eritrea'}, {en: 'Massawa'}],
  ['rwanda', ['en', 'fr'], 'ea', {en: 'Rwanda', fr: 'Rwanda'}, {en: 'Mombasa or Dar es Salaam, then overland', fr: 'Mombasa ou Dar es Salaam, puis transport terrestre'}],
  ['burundi', ['fr'], 'ea', {fr: 'Burundi', en: 'Burundi'}, {fr: 'Dar es Salaam, puis transport terrestre', en: 'Dar es Salaam, then overland'}],
  // Middle East (completed)
  ['lebanon', ['ar'], 'me', {ar: 'لبنان', en: 'Lebanon'}, {ar: 'بيروت', en: 'Beirut'}],
  ['syria', ['ar'], 'me', {ar: 'سوريا', en: 'Syria'}, {ar: 'اللاذقية أو طرطوس', en: 'Latakia or Tartus'}],
  ['palestine', ['ar'], 'me', {ar: 'فلسطين', en: 'Palestine'}, {ar: 'العقبة ثم براً', en: 'Aqaba, then overland'}],
  // West and Central Africa (completed)
  ['chad', ['fr', 'ar'], 'wa', {fr: 'Tchad', ar: 'تشاد', en: 'Chad'}, {fr: 'Douala, puis transport terrestre', ar: 'دوالا ثم براً', en: 'Douala, then overland'}],
  ['niger', ['fr'], 'wa', {fr: 'Niger', en: 'Niger'}, {fr: 'Cotonou ou Lomé, puis transport terrestre', en: 'Cotonou or Lomé, then overland'}],
  ['central-african-republic', ['fr'], 'wa', {fr: 'Centrafrique', en: 'Central African Republic'}, {fr: 'Douala, puis transport terrestre', en: 'Douala, then overland'}],
  ['gabon', ['fr'], 'wa', {fr: 'Gabon', en: 'Gabon'}, {fr: 'Libreville (Owendo)', en: 'Libreville (Owendo)'}],
  ['congo', ['fr'], 'wa', {fr: 'Congo', en: 'Republic of the Congo'}, {fr: 'Pointe-Noire', en: 'Pointe-Noire'}],
  ['equatorial-guinea', ['fr'], 'wa', {fr: 'Guinée équatoriale', en: 'Equatorial Guinea'}, {fr: 'Malabo ou Bata', en: 'Malabo or Bata'}],
  ['gambia', ['en'], 'wa', {en: 'The Gambia'}, {en: 'Banjul'}],
  ['guinea-bissau', ['pt'], 'wa', {pt: 'Guiné-Bissau', en: 'Guinea-Bissau'}, {pt: 'Bissau', en: 'Bissau'}],
  ['cape-verde', ['pt'], 'wa', {pt: 'Cabo Verde', en: 'Cape Verde'}, {pt: 'Praia ou Mindelo', en: 'Praia or Mindelo'}],
  ['sao-tome', ['pt'], 'wa', {pt: 'São Tomé e Príncipe', en: 'São Tomé and Príncipe'}, {pt: 'São Tomé', en: 'São Tomé'}],
  // Southern Africa and the Indian Ocean
  ['angola', ['pt'], 'sa', {pt: 'Angola', en: 'Angola'}, {pt: 'Luanda ou Lobito', en: 'Luanda or Lobito'}],
  ['mozambique', ['pt'], 'sa', {pt: 'Moçambique', en: 'Mozambique'}, {pt: 'Maputo, Beira ou Nacala', en: 'Maputo, Beira or Nacala'}],
  ['south-africa', ['en'], 'sa', {en: 'South Africa'}, {en: 'Durban or Cape Town'}],
  ['namibia', ['en'], 'sa', {en: 'Namibia'}, {en: 'Walvis Bay'}],
  ['botswana', ['en'], 'sa', {en: 'Botswana'}, {en: 'Durban or Walvis Bay, then overland'}],
  ['zambia', ['en'], 'sa', {en: 'Zambia'}, {en: 'Dar es Salaam or Durban, then overland'}],
  ['zimbabwe', ['en'], 'sa', {en: 'Zimbabwe'}, {en: 'Beira or Durban, then overland'}],
  ['malawi', ['en'], 'sa', {en: 'Malawi'}, {en: 'Nacala or Beira, then overland'}],
  ['lesotho', ['en'], 'sa', {en: 'Lesotho'}, {en: 'Durban, then overland'}],
  ['eswatini', ['en'], 'sa', {en: 'Eswatini'}, {en: 'Durban or Maputo, then overland'}],
  ['madagascar', ['fr'], 'sa', {fr: 'Madagascar', en: 'Madagascar'}, {fr: 'Toamasina', en: 'Toamasina'}],
  ['mauritius', ['en'], 'sa', {en: 'Mauritius'}, {en: 'Port Louis'}],
  ['seychelles', ['en'], 'sa', {en: 'Seychelles'}, {en: 'Port Victoria'}],
  ['comoros', ['fr', 'ar'], 'sa', {fr: 'Comores', ar: 'جزر القمر', en: 'Comoros'}, {fr: 'Moroni', ar: 'موروني', en: 'Moroni'}],
].map(([slug, langs, region, names, ports]) => ({slug, langs, region, names, ports}));
// The flour is milled in Egypt, so a page about importing it into Egypt contradicts itself: the
// country stays in the request forms, and its old address leads to the list (.htaccess).
export const PAGES = MARKETS.filter(m => m.slug !== 'egypt');
// A country's name in any language, for lists that show every country: its own entry first,
// then the standard name, found by its English one.
const inEnglish = new Intl.DisplayNames(['en'], {type: 'region', fallback: 'none'}), LETTERS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
const CODES = new Map(LETTERS.flatMap(a => LETTERS.map(b => a + b)).map(c => [inEnglish.of(c), c]));
const ALIAS = {'DR Congo': 'CD', 'Congo': 'CG', 'Republic of the Congo': 'CG', 'Ivory Coast': 'CI', "Côte d'Ivoire": 'CI', 'Palestine': 'PS', 'São Tomé and Príncipe': 'ST', 'Cape Verde': 'CV', 'Swaziland': 'SZ', 'The Gambia': 'GM'};
export const countryName = (m, lang) => { const c = ALIAS[m.names.en] || CODES.get(m.names.en); return m.names[lang] || (c && new Intl.DisplayNames([lang], {type: 'region'}).of(c)) || m.names.en; };

const REGIONS = {
  me: {ar: 'الشرق الأوسط', fr: 'Moyen-Orient', en: 'Middle East'},
  na: {ar: 'شمال أفريقيا', fr: 'Afrique du Nord', en: 'North Africa'},
  wa: {ar: 'غرب ووسط أفريقيا', fr: "Afrique de l'Ouest et centrale", en: 'West and Central Africa', pt: 'África Ocidental e Central'},
  ea: {ar: 'شرق أفريقيا', fr: "Afrique de l'Est", en: 'East Africa', pt: 'África Oriental'},
  sa: {ar: 'الجنوب الأفريقي والمحيط الهندي', fr: 'Afrique australe et océan Indien', en: 'Southern Africa and the Indian Ocean', pt: 'África Austral e Oceano Índico'},
};

export const marketUrl = (m, lang) => `${SITE}/markets/${m.slug}/${lang === m.langs[0] ? '' : lang + '/'}`;

// French product wording, built from the English mapping so the facts stay identical.
export function frenchProduct(e) {
  const type = {'All-purpose wheat flour': 'Farine de blé tout usage', 'Bakery wheat flour': 'Farine de blé boulangère', 'Whole wheat flour': 'Farine de blé complète'}[e.type] || e.type;
  const use = {'Cooking and baking': 'Cuisine, pain et pâtisserie', 'Bread and bakery products': 'Pain et produits de boulangerie', 'Whole-grain bread': 'Pain complet'}[e.use] || e.use;
  const pack = e.pack.startsWith('Paper') ? 'Sachets papier, packs filmés de 10 × 1 kg' : e.pack === 'Woven PP sack' ? 'Sac en polypropylène tissé' : e.pack;
  const n = e.perContainer.match(/Up to ([\d,]+) (sacks|shrink packs|units)/);
  const unit = n && {sacks: 'sacs', 'shrink packs': 'packs filmés', units: 'unités'}[n[2]];
  return {...e, type, use, pack, moq: 'Un conteneur de 20 pieds',
    perContainer: n ? `Jusqu’à ${n[1].replace(/,/g, ' ')} ${unit} par conteneur de 20 pieds` : 'Confirmé dans la cotation'};
}
const field = (p, label) => (p.fields || []).find(f => f.l === label)?.v || '';
function arabicProduct(p) {
  const e = englishProduct(p);
  return {image: e.image, brand: 'زولانا', name: p.name, size: p.size, type: p.type, use: field(p, 'الاستخدام'),
    pack: p.pack, moq: field(p, 'أقل طلب') || 'حاوية واحدة 20 قدماً', perContainer: field(p, 'كمية الحاوية') || 'تُحدَّد في عرض السعر'};
}
function portugueseProduct(e) {
  const type = {'All-purpose wheat flour': 'Farinha de trigo para todos os usos', 'Bakery wheat flour': 'Farinha de trigo para panificação', 'Whole wheat flour': 'Farinha de trigo integral'}[e.type] || e.type;
  const use = {'Cooking and baking': 'Culinária e pastelaria', 'Bread and bakery products': 'Pão e panificação', 'Whole-grain bread': 'Pão integral'}[e.use] || e.use;
  const pack = e.pack.startsWith('Paper') ? 'Sacos de papel, fardos de 10 × 1 kg' : e.pack === 'Woven PP sack' ? 'Saco de polipropileno tecido' : e.pack;
  const n = e.perContainer.match(/Up to ([\d,]+) (sacks|shrink packs|units)/);
  const unit = n && {sacks: 'sacos', 'shrink packs': 'fardos', units: 'unidades'}[n[2]];
  return {...e, type, use, pack, moq: 'Um contentor de 20 pés',
    perContainer: n ? `Até ${n[1].replace(/,/g, '.')} ${unit} por contentor de 20 pés` : 'Confirmado na cotação'};
}
const productIn = (p, lang) => lang === 'ar' ? arabicProduct(p) : lang === 'fr' ? frenchProduct(englishProduct(p)) : lang === 'pt' ? portugueseProduct(englishProduct(p)) : englishProduct(p);

const T = {
  ar: {
    dir: 'rtl', locale: 'ar_AR', home: '/', homeLabel: 'الرئيسية', all: 'كل الأسواق',
    title: m => `توريد دقيق القمح إلى ${m} بالجملة | زولانا من SEPTLION`,
    desc: (m, to) => `دقيق قمح زولانا بالجملة للمستوردين والمخابز وتجار الجملة في ${m}. أقل طلب حاوية 20 قدماً، ${to}. اطلب عرض سعر.`,
    to: (port, road) => road ? `والشحن عبر ${port} ثم بالشاحنات` : `والشحن إلى ${port} أو الميناء الذي تختاره`,
    kicker: r => `${r} · توريد بالجملة`,
    h1: m => `توريد دقيق القمح إلى ${m}`,
    lead: (m, port) => `دقيق قمح زولانا للمستوردين والمخابز وتجار الجملة في ${m}. أرسل الصنف والكمية والتعبئة وميناء الوصول (مثل ${port})، ويصلك عرض سعر واحد واضح يشمل المواصفات وشروط الشحن والدفع.`,
    wa: 'اطلب عرض سعر على واتساب', waText: m => `مرحباً، أريد عرض سعر لدقيق قمح زولانا إلى ${m}.`, mail: 'راسلنا بالبريد',
    prodH: 'أصناف زولانا', prodSub: 'السعر يُحدَّد في عرض السعر حسب الوجهة والكمية والشروط.',
    labels: ['التعبئة', 'أقل طلب', 'كمية الحاوية', 'الاستخدام'],
    howH: 'كيف يتم الطلب', steps: [['أرسل احتياجك', 'الصنف، والكمية بالحاويات، والتعبئة، وميناء الوصول.'], ['استلم عرضاً واحداً', 'المواصفات والكمية والميناء وشرط الشحن (FOB أو CFR أو CIF) وشروط الدفع في عرض واحد.'], ['تابع طلبك', 'بعد الاتفاق تنسّق SEPTLION التوريد والتصنيع والمستندات والشحن حتى نقطة التسليم المتفق عليها.']],
    sendH: 'ماذا ترسل لنا؟', send: ['الصنف ووزن العبوة (50 أو 25 أو 10 أو 1 كجم)', 'الكمية بعدد الحاويات وتكرار الطلب', 'ميناء الوصول أو مدينة التسليم', 'شرط الشحن المفضل: FOB أو CFR أو CIF', 'أي مواصفات أو شهادات مطلوبة في بلدك'],
    faqH: 'أسئلة شائعة',
    faq: (m, to, min) => [[`هل تورّدون دقيق القمح إلى ${m}؟`, `نعم، نجهّز عرض سعر لأي مشترٍ تجاري في ${m}، ${to}.`], ['ما أقل كمية؟', min + '.'], ['ما التعبئة المتاحة؟', 'أكياس 50 و25 كجم، وأكياس 10 كجم، وعبوات 1 كجم في ربطة من 10.'], ['هل السعر ثابت؟', 'لا. السعر يُبنى على الكمية والتعبئة والوجهة وشرط الشحن، ويصلك في عرض السعر.'], ['من هي SEPTLION؟', 'شركة تجارة بالجملة مسجلة في الولايات المتحدة، تحوّل طلب المشتري إلى عرض سعر واحد وتنسّق التوريد والشحن حتى التسليم.']],
    others: 'أسواق أخرى', footer: 'SEPTLION LLC · مسجلة في الولايات المتحدة',
    idxTitle: 'توريد دقيق القمح إلى أفريقيا والشرق الأوسط | SEPTLION', idxH1: 'أسواقنا في أفريقيا والشرق الأوسط', idxLead: 'اختر بلدك لترى أصناف زولانا وطريقة طلب عرض السعر والتسليم إلى أقرب ميناء.',
  },
  fr: {
    dir: 'ltr', locale: 'fr_FR', home: '/fr/', homeLabel: 'Accueil', all: 'Tous les marchés',
    title: m => `Farine de blé en gros ${m} | ZOLLANA par SEPTLION`,
    desc: (m, to) => `Farine de blé ZOLLANA en gros ${m} pour importateurs et boulangeries. Dès un conteneur de 20 pieds, ${to}.`,
    to: (port, road) => road ? `acheminement par ${port}, puis par camion` : `expédition vers ${port} ou le port de votre choix`,
    kicker: r => `${r} · Fourniture B2B`,
    h1: m => `Farine de blé en gros ${m}`,
    lead: (m, port) => `Farine de blé ZOLLANA pour importateurs, boulangeries et grossistes ${m}. Indiquez le produit, la quantité, l'emballage et le port de destination (par exemple ${port}) : vous recevez une seule cotation claire avec spécifications, Incoterm et conditions de paiement.`,
    wa: 'Demander une cotation sur WhatsApp', waText: m => `Bonjour, je souhaite une cotation pour la farine de blé ZOLLANA ${m}.`, mail: 'Écrire par e-mail',
    prodH: 'La gamme ZOLLANA', prodSub: 'Le prix est donné dans la cotation selon la destination, le volume et les conditions.',
    labels: ['Emballage', 'Commande minimale', 'Par conteneur', 'Usage'],
    howH: 'Comment commander', steps: [['Envoyez votre besoin', 'Produit, nombre de conteneurs, emballage et port de destination.'], ['Recevez une cotation unique', 'Spécifications, quantité, port, Incoterm (FOB, CFR ou CIF) et paiement dans une seule offre.'], ["Suivez votre commande", "Après accord, SEPTLION coordonne l'approvisionnement, la fabrication, les documents et le transport jusqu'au point de livraison convenu."]],
    sendH: 'Que nous envoyer ?', send: ["Le produit et le poids du sac (50, 25, 10 ou 1 kg)", 'La quantité en conteneurs et la fréquence', 'Le port ou la ville de livraison', "L'Incoterm souhaité : FOB, CFR ou CIF", 'Les normes ou certificats exigés dans votre pays'],
    faqH: 'Questions fréquentes',
    faq: (m, to, min) => [[`Livrez-vous de la farine de blé ${m} ?`, `Oui. Nous établissons une cotation pour tout acheteur professionnel ${m}, ${to}.`], ['Quelle est la commande minimale ?', min + '.'], ['Quels emballages ?', 'Sacs de 50 et 25 kg, sacs de 10 kg et sachets de 1 kg en packs filmés.'], ['Le prix est-il fixe ?', "Non. Le prix dépend du volume, de l'emballage, de la destination et de l'Incoterm ; il figure dans la cotation."], ['Qui est SEPTLION ?', "Une société de négoce B2B enregistrée aux États-Unis : elle transforme le besoin de l'acheteur en une cotation unique et coordonne l'approvisionnement et le transport jusqu'à la livraison."]],
    others: 'Autres marchés', footer: 'SEPTLION LLC · Société enregistrée aux États-Unis',
    idxTitle: 'Farine de blé en gros pour l’Afrique et le Moyen-Orient | SEPTLION', idxH1: "Nos marchés en Afrique et au Moyen-Orient", idxLead: 'Choisissez votre pays pour voir la gamme ZOLLANA, la demande de cotation et la livraison au port le plus proche.',
  },
  en: {
    dir: 'ltr', locale: 'en_US', home: '/en/', homeLabel: 'Home', all: 'All markets',
    title: m => `Wholesale Wheat Flour Supply to ${m} | ZOLLANA by SEPTLION`,
    desc: (m, to) => `ZOLLANA wheat flour in bulk for importers and bakeries in ${m}. From one 20 ft container, ${to}. Request a quotation.`,
    to: (port, road) => road ? `shipped through ${port}, then by truck` : `shipped to ${port} or your chosen port`,
    kicker: r => `${r} · B2B supply`,
    h1: m => `Wheat flour supply to ${m}`,
    lead: (m, port) => `ZOLLANA wheat flour for importers, bakeries and wholesalers in ${m}. Send the product, quantity, packing and destination port (for example ${port}) and receive one clear quotation with specification, Incoterm and payment terms.`,
    wa: 'Request a quotation on WhatsApp', waText: m => `Hello, I would like a quotation for ZOLLANA wheat flour to ${m}.`, mail: 'Email us',
    prodH: 'ZOLLANA flour range', prodSub: 'Prices are given in the quotation for your destination, volume and terms.',
    labels: ['Packing', 'Minimum order', 'Per container', 'Use'],
    howH: 'How to order', steps: [['Send your requirement', 'Product, number of containers, packing and destination port.'], ['Receive one quotation', 'Specification, quantity, port, Incoterm (FOB, CFR or CIF) and payment terms in a single offer.'], ['Follow your order', 'After agreement, SEPTLION coordinates supply, manufacturing, documents and logistics to the agreed delivery point.']],
    sendH: 'What to send us', send: ['Product and bag size (50, 25, 10 or 1 kg)', 'Quantity in containers and how often', 'Destination port or delivery city', 'Preferred Incoterm: FOB, CFR or CIF', 'Any standards or certificates required in your country'],
    faqH: 'Frequently asked questions',
    faq: (m, to, min) => [[`Do you supply wheat flour to ${m}?`, `Yes. We prepare a quotation for any commercial buyer in ${m}, ${to}.`], ['What is the minimum order?', min + '.'], ['Which packing is available?', '50 kg and 25 kg sacks, 10 kg bags and 1 kg packs, shrink-wrapped.'], ['Is the price fixed?', 'No. The price depends on volume, packing, destination and Incoterm, and is given in the quotation.'], ['Who is SEPTLION?', 'A US-registered B2B trading company that turns a buyer requirement into one quotation and coordinates supply and shipping through to delivery.']],
    others: 'Other markets', footer: 'SEPTLION LLC · Registered in the United States',
    idxTitle: 'Wheat Flour Supply by Country: Africa and the Middle East | SEPTLION', idxH1: 'Our markets in Africa and the Middle East', idxLead: 'Choose your country to see the ZOLLANA range, how to request a quotation and delivery to your nearest port.',
  },
  pt: {
    dir: 'ltr', locale: 'pt_PT', home: '/en/', homeLabel: 'Início', all: 'Todos os mercados',
    title: m => `Farinha de trigo por grosso ${m} | ZOLLANA da SEPTLION`,
    desc: (m, to) => `Farinha de trigo ZOLLANA por grosso para importadores e padarias ${m}. Mínimo: um contentor de 20 pés, ${to}.`,
    to: port => `enviada para ${port} ou para o porto da sua escolha`,
    kicker: r => `${r} · Fornecimento B2B`,
    h1: m => `Farinha de trigo por grosso ${m}`,
    lead: (m, port) => `Farinha de trigo ZOLLANA para importadores, padarias e grossistas ${m}. Indique o produto, a quantidade, a embalagem e o porto de destino (por exemplo ${port}) e receba uma única cotação clara, com especificação, Incoterm e condições de pagamento.`,
    wa: 'Pedir cotação no WhatsApp', waText: m => `Olá, gostaria de uma cotação de farinha de trigo ZOLLANA ${m}.`, mail: 'Enviar e-mail',
    prodH: 'A gama ZOLLANA', prodSub: 'O preço é indicado na cotação conforme o destino, o volume e as condições.',
    labels: ['Embalagem', 'Encomenda mínima', 'Por contentor', 'Utilização'],
    howH: 'Como encomendar', steps: [['Envie a sua necessidade', 'Produto, número de contentores, embalagem e porto de destino.'], ['Receba uma cotação única', 'Especificação, quantidade, porto, Incoterm (FOB, CFR ou CIF) e pagamento numa só oferta.'], ['Acompanhe a execução', 'Após o acordo, a SEPTLION coordena o fornecimento, a produção, os documentos e o transporte até ao ponto de entrega acordado.']],
    sendH: 'O que nos enviar', send: ['Produto e peso do saco (50, 25, 10 ou 1 kg)', 'Quantidade em contentores e frequência', 'Porto ou cidade de entrega', 'Incoterm pretendido: FOB, CFR ou CIF', 'Normas ou certificados exigidos no seu país'],
    faqH: 'Perguntas frequentes',
    faq: (m, to, min) => [[`Fornecem farinha de trigo ${m}?`, `Sim. Preparamos uma cotação para qualquer comprador profissional ${m}, ${to}.`], ['Qual é a encomenda mínima?', min + '.'], ['Que embalagens existem?', 'Sacos de 50 e 25 kg, sacos de 10 kg e pacotes de 1 kg em fardos.'], ['O preço é fixo?', 'Não. Depende do volume, da embalagem, do destino e do Incoterm, e é indicado na cotação.'], ['Quem é a SEPTLION?', 'Uma empresa de comércio B2B registada nos Estados Unidos, que transforma o pedido do comprador numa cotação única e coordena o fornecimento e o transporte até à entrega.']],
    others: 'Outros mercados', footer: 'SEPTLION LLC · Registada nos Estados Unidos',
    idxTitle: 'Farinha de trigo por grosso para África e Médio Oriente | SEPTLION', idxH1: 'Os nossos mercados em África e no Médio Oriente', idxLead: 'Escolha o seu país para ver a gama ZOLLANA, como pedir uma cotação e a entrega no porto mais próximo.',
  },
};

T.fr = french(T.fr);
// Interface words that are not part of the market copy.
const U = {
  ar: {menu: 'القائمة', products: 'المنتجات', how: 'طريقة الطلب', markets: 'الأسواق', quote: 'اطلب عرض سعر', facts: ['أقل طلب', 'شروط الشحن', 'ميناء الوصول', 'بلد الطحن'],
    factVals: ['حاوية 20 قدماً', 'FOB · CFR · CIF', null, 'مصر'], msgLabel: 'رسالة جاهزة يمكنك إرسالها كما هي:',
    msg: m => `مرحباً SEPTLION،\nأحتاج عرض سعر لدقيق قمح زولانا إلى ${m}.\nالصنف والوزن: …\nالكمية (عدد الحاويات): …\nميناء الوصول: …\nشرط الشحن: CFR / CIF / FOB`,
    bandH: 'جاهز لطلب عرض السعر؟', bandP: 'أرسل احتياجك على واتساب، ويصلك عرض واحد واضح.', email: 'البريد الإلكتروني', allH: 'كل الأسواق'},
  fr: {menu: 'Menu', products: 'Produits', how: 'Commander', markets: 'Marchés', quote: 'Demander une cotation', facts: ['Commande minimale', 'Incoterms', 'Port de destination', 'Pays de mouture'],
    factVals: ['1 conteneur de 20 pieds', 'FOB · CFR · CIF', null, 'Égypte'], msgLabel: 'Message prêt à envoyer :',
    msg: m => `Bonjour SEPTLION,\nJe souhaite une cotation pour la farine de blé ZOLLANA ${m}.\nProduit et poids : …\nQuantité (conteneurs) : …\nPort de destination : …\nIncoterm : CFR / CIF / FOB`,
    bandH: 'Prêt à demander une cotation ?', bandP: 'Envoyez votre besoin sur WhatsApp et recevez une offre claire.', email: 'E-mail', allH: 'Tous les marchés'},
  en: {menu: 'Menu', products: 'Products', how: 'How to order', markets: 'Markets', quote: 'Request a quotation', facts: ['Minimum order', 'Incoterms', 'Destination port', 'Milled in'],
    factVals: ['One 20 ft container', 'FOB · CFR · CIF', null, 'Egypt'], msgLabel: 'A ready message you can send as it is:',
    msg: m => `Hello SEPTLION,\nI need a quotation for ZOLLANA wheat flour to ${m}.\nProduct and bag size: …\nQuantity (containers): …\nDestination port: …\nIncoterm: CFR / CIF / FOB`,
    bandH: 'Ready for a quotation?', bandP: 'Send your requirement on WhatsApp and receive one clear offer.', email: 'Email', allH: 'All markets'},
  pt: {menu: 'Menu', products: 'Produtos', how: 'Encomendar', markets: 'Mercados', quote: 'Pedir cotação', facts: ['Encomenda mínima', 'Incoterms', 'Porto de destino', 'País de moagem'],
    factVals: ['1 contentor de 20 pés', 'FOB · CFR · CIF', null, 'Egito'], msgLabel: 'Mensagem pronta a enviar:',
    msg: m => `Olá SEPTLION,\nPreciso de uma cotação de farinha de trigo ZOLLANA ${m}.\nProduto e peso: …\nQuantidade (contentores): …\nPorto de destino: …\nIncoterm: CFR / CIF / FOB`,
    bandH: 'Pronto para pedir uma cotação?', bandP: 'Envie a sua necessidade no WhatsApp e receba uma oferta clara.', email: 'E-mail', allH: 'Todos os mercados'},
};

U.fr = french(U.fr);

// How each market is reached. Markets not listed here are served by sea to the
// port in MARKETS. Two kinds of entry:
//   both    — by sea to the port, or by road (trucks, Ro-Ro truck ferries and
//             land border crossings). `route` says how the road option runs.
//   transit — no sea access of its own (or the buyer sits inland): by sea to a
//             corridor port, then by truck. `route` is the whole corridor.
// Routes that depend on security or politics say so, so the page never promises
// a crossing that may be closed on the day.
export const SHIPPING = {
  sudan: {mode: 'both', route: {ar: 'من مصر عبر معابر أرقين وأشكيت وأوسيف', en: 'from Egypt via the Argeen, Ashkeit and Oseif crossings'}},
  libya: {mode: 'both', route: {ar: 'من مصر عبر منفذ السلوم وامساعد', en: 'from Egypt via the Salloum–Musaid crossing'}},
  tunisia: {mode: 'both', route: {ar: 'من مصر عبر ليبيا ومعبر رأس جدير، حسب الوضع على الطريق', fr: "depuis l'Égypte via la Libye et le poste de Ras Jedir, selon la situation sur la route", en: 'from Egypt through Libya and the Ras Ajdir crossing, subject to road conditions'}},
  jordan: {mode: 'both', route: {ar: 'من مصر عبر عبّارة الشاحنات نويبع–العقبة، أو من السعودية عبر منفذ المدورة', en: 'from Egypt by truck on the Nuweiba–Aqaba ferry, or from Saudi Arabia via the Mudawwara crossing'}},
  'saudi-arabia': {mode: 'both', route: {ar: 'من مصر عبر عبّارة الشاحنات سفاجا–ضبا، أو عبر الأردن ومنفذ الحديثة', en: 'from Egypt by truck on the Safaga–Duba ferry, or through Jordan and the Al-Haditha crossing'}},
  kuwait: {mode: 'both', route: {ar: 'عبر السعودية ومنفذ النويصيب', en: 'through Saudi Arabia and the Al-Nuwaiseeb crossing'}},
  qatar: {mode: 'both', route: {ar: 'عبر السعودية ومنفذ سلوى–أبو سمرة', en: 'through Saudi Arabia and the Salwa–Abu Samra crossing'}},
  bahrain: {mode: 'both', route: {ar: 'عبر السعودية وجسر الملك فهد', en: 'through Saudi Arabia and the King Fahd Causeway'}},
  'united-arab-emirates': {mode: 'both', route: {ar: 'عبر السعودية ومنفذ البطحاء–الغويفات', en: 'through Saudi Arabia and the Al-Batha–Ghuwaifat crossing'}},
  oman: {mode: 'both', route: {ar: 'عبر السعودية وطريق الربع الخالي، أو عبر الإمارات', en: 'through Saudi Arabia on the Empty Quarter road, or through the UAE'}},
  iraq: {mode: 'both', route: {ar: 'عبر الأردن ومنفذ الكرامة–طريبيل، أو عبر السعودية ومنفذ عرعر', en: 'through Jordan and the Karama–Trebil crossing, or through Saudi Arabia via Arar'}},
  syria: {mode: 'both', route: {ar: 'عبر الأردن ومنفذ جابر–نصيب، حسب الوضع والقيود السارية', en: 'through Jordan and the Jaber–Nassib crossing, subject to conditions and sanctions checks'}},
  lebanon: {mode: 'both', route: {ar: 'عبر الأردن وسوريا، حسب الوضع على الطريق', en: 'through Jordan and Syria, subject to road conditions'}},
  palestine: {mode: 'transit', route: {ar: 'بحراً إلى العقبة ثم بالشاحنات عبر جسر الملك حسين، حسب التصاريح والوضع', en: 'By sea to Aqaba, then by truck across the King Hussein Bridge, subject to permits and conditions'}},
  yemen: {mode: 'both', route: {ar: 'عبر السعودية ومنفذ الوديعة، حسب الوضع الأمني', en: 'through Saudi Arabia and the Al-Wadiah crossing, subject to security conditions'}},
  // Landlocked: sea to a corridor port, then trucks.
  ethiopia: {mode: 'transit', route: {en: 'By sea to Djibouti, then by truck on the Djibouti–Addis Ababa corridor'}, alt: {en: 'A road option from Sudan via Gallabat–Metema is possible when the border is open.'}},
  'south-sudan': {mode: 'transit', route: {en: 'By sea to Mombasa, then by truck through Uganda to Juba'}, alt: {en: 'A road option from Sudan via Renk is possible when conditions allow.'}},
  uganda: {mode: 'transit', route: {en: 'By sea to Mombasa, then by truck on the Northern Corridor to Kampala'}},
  rwanda: {mode: 'transit', route: {en: 'By sea to Mombasa or Dar es Salaam, then by truck to Kigali', fr: "Par mer jusqu'à Mombasa ou Dar es Salaam, puis par camion jusqu'à Kigali"}},
  burundi: {mode: 'transit', route: {fr: "Par mer jusqu'à Dar es Salaam, puis par camion sur le corridor central jusqu'à Bujumbura", en: 'By sea to Dar es Salaam, then by truck on the Central Corridor to Bujumbura'}},
  chad: {mode: 'transit', route: {fr: "Par mer jusqu'à Douala, puis par camion jusqu'à N'Djamena", ar: 'بحراً إلى دوالا ثم بالشاحنات حتى أنجامينا', en: "By sea to Douala, then by truck to N'Djamena"}, alt: {fr: 'Une option par route depuis la Libye existe selon la situation sécuritaire.', ar: 'ويمكن أيضاً الشحن براً من ليبيا حسب الوضع الأمني.', en: 'A road option from Libya exists, subject to security.'}},
  'central-african-republic': {mode: 'transit', route: {fr: "Par mer jusqu'à Douala, puis par camion sur le corridor Douala–Bangui", en: 'By sea to Douala, then by truck on the Douala–Bangui corridor'}},
  mali: {mode: 'transit', route: {fr: "Par mer jusqu'à Dakar ou Abidjan, puis par camion jusqu'à Bamako", en: 'By sea to Dakar or Abidjan, then by truck to Bamako'}},
  'burkina-faso': {mode: 'transit', route: {fr: "Par mer jusqu'à Abidjan, Lomé ou Tema, puis par camion jusqu'à Ouagadougou", en: 'By sea to Abidjan, Lomé or Tema, then by truck to Ouagadougou'}},
  niger: {mode: 'transit', route: {fr: "Par mer jusqu'à Cotonou ou Lomé, puis par camion jusqu'à Niamey", en: 'By sea to Cotonou or Lomé, then by truck to Niamey'}},
  zambia: {mode: 'transit', route: {en: 'By sea to Dar es Salaam, Durban or Walvis Bay, then by truck to Lusaka and the Copperbelt'}},
  zimbabwe: {mode: 'transit', route: {en: 'By sea to Beira or Durban, then by truck to Harare'}},
  malawi: {mode: 'transit', route: {en: 'By sea to Nacala or Beira, then by truck to Blantyre and Lilongwe'}},
  botswana: {mode: 'transit', route: {en: 'By sea to Durban or Walvis Bay, then by truck to Gaborone'}},
  lesotho: {mode: 'transit', route: {en: 'By sea to Durban, then by truck to Maseru'}},
  eswatini: {mode: 'transit', route: {en: 'By sea to Maputo or Durban, then by truck to Manzini and Mbabane'}},
};
// Kept for older imports: the road-served markets.
export const LAND = Object.fromEntries(Object.entries(SHIPPING).filter(([, v]) => v.mode === 'both'));
const LAND_UI = {
  pt: {route: 'Rota', terms: {both: 'CFR · CIF · DAP', transit: 'CFR · CIF · DAP'}, moq: 'Um contentor ou camião completo', note: (r, port) => `Por mar até ${port}, ou por estrada ${r}. De camião, a entrega é na fronteira (DAP), ou noutro ponto se constar da cotação.`, transit: r => `${r}. O ponto de entrega, na fronteira ou depois dela, consta da cotação.`},
  ar: {route: 'طريق الشحن', terms: {both: 'CFR · CIF · DAP', transit: 'CFR · CIF · DAP'}, moq: 'حاوية أو شاحنة كاملة', note: (r, port) => `الشحن بحراً إلى ${port}، أو براً ${r}. بالشاحنات نسلّم عند الحدود (DAP)، أو في نقطة أخرى إذا كُتبت في عرض السعر.`, transit: r => `${r}. نقطة التسليم، عند الحدود أو بعدها، تُكتب في عرض السعر.`},
  fr: {route: 'Acheminement', terms: {both: 'CFR · CIF · DAP', transit: 'CFR · CIF · DAP'}, moq: 'Un conteneur ou un camion complet', note: (r, port) => `Par mer jusqu'à ${port}, ou par route ${r}. En camion, la livraison se fait à la frontière (DAP), ou à un autre point s'il est écrit dans la cotation.`, transit: r => `${r}. Le point de livraison, à la frontière ou au-delà, est écrit dans la cotation.`},
  en: {route: 'Route', terms: {both: 'CFR · CIF · DAP', transit: 'CFR · CIF · DAP'}, moq: 'One container or full truck', note: (r, port) => `By sea to ${port}, or by road ${r}. By truck we deliver at the border (DAP), or at another point if the quotation says so.`, transit: r => `${r}. The delivery point, at the border or beyond it, is written in the quotation.`},
};
// The smallest order, as a sentence.
const MIN = {
  ar: {sea: 'حاوية واحدة 20 قدماً من أي صنف', both: 'حاوية واحدة 20 قدماً من أي صنف، أو شاحنة كاملة براً'},
  fr: {sea: 'Un conteneur de 20 pieds, quel que soit le produit', both: 'Un conteneur de 20 pieds, quel que soit le produit, ou un camion complet par route'},
  en: {sea: 'One 20 ft container of any product', both: 'One 20 ft container of any product, or one full truck by road'},
  pt: {sea: 'Um contentor de 20 pés de qualquer produto', both: 'Um contentor de 20 pés de qualquer produto, ou um camião completo por estrada'},
};
/** The shipping terms named in a text, as this country is served: FOB is a sea term, DAP is for trucks. */
const TERM_LISTS = [['FOB أو CFR أو CIF', 'CFR أو CIF أو DAP'], ['FOB, CFR ou CIF', 'CFR, CIF ou DAP'], ['FOB, CFR or CIF', 'CFR, CIF or DAP'], ['CFR / CIF / FOB', 'CFR / CIF / DAP']];
const withTerms = (text, mode) => mode ? TERM_LISTS.reduce((s, [sea, road]) => s.replaceAll(sea, road), text) : text;
const nameIn = (m, lang) => m.names[lang] || m.names.en;
// French needs the country with its preposition: "au Sénégal", "en Côte d'Ivoire".
const FR_IN = {algeria: 'en Algérie', morocco: 'au Maroc', tunisia: 'en Tunisie', mauritania: 'en Mauritanie', senegal: 'au Sénégal', 'cote-divoire': "en Côte d'Ivoire", cameroon: 'au Cameroun', guinea: 'en Guinée', benin: 'au Bénin', togo: 'au Togo', mali: 'au Mali', 'burkina-faso': 'au Burkina Faso', 'dr-congo': 'en RD Congo', djibouti: 'à Djibouti'};
Object.assign(FR_IN, {rwanda: 'au Rwanda', burundi: 'au Burundi', chad: 'au Tchad', niger: 'au Niger', 'central-african-republic': 'en Centrafrique', gabon: 'au Gabon', congo: 'au Congo', 'equatorial-guinea': 'en Guinée équatoriale', madagascar: 'à Madagascar', comoros: 'aux Comores'});
const PT_IN = {angola: 'em Angola', mozambique: 'em Moçambique', 'guinea-bissau': 'na Guiné-Bissau', 'cape-verde': 'em Cabo Verde', 'sao-tome': 'em São Tomé e Príncipe'};
const phraseIn = (m, lang) => lang === 'fr' ? FR_IN[m.slug] || 'pour ' + nameIn(m, 'fr') : lang === 'pt' ? PT_IN[m.slug] || 'para ' + nameIn(m, 'pt') : lang === 'en' && m.slug === 'united-arab-emirates' ? 'the ' + nameIn(m, lang) : nameIn(m, lang);
const portIn = (m, lang) => m.ports[lang] || m.ports.en;
const waLink = text => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;

export function pageHead({lang, title, desc, url, alternates = [], jsonld = []}) {
  const t = T[lang];
  return `<!doctype html>
<html lang="${lang}" dir="${t.dir}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
${alternates.map(a => `<link rel="alternate" hreflang="${a.lang}" href="${a.href}">`).join('')}
<meta name="robots" content="index,follow,max-image-preview:large"><meta name="theme-color" content="#051945">
<meta property="og:type" content="website"><meta property="og:site_name" content="SEPTLION"><meta property="og:url" content="${url}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:image" content="${SITE}/new-app/icons/og-image.png"><meta property="og:locale" content="${t.locale}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/new-app/favicon.ico">
<style>${themeCss}</style>
${jsonld.map(j => `<script type="application/ld+json">${ld(j)}</script>`).join('\n')}
</head><body>${LOGO_DEFS}${FRAME}`;
}

// `request`: the page has its own quotation form (#request), so the main button goes there.
// Phones get the home page's three-line menu; wider screens get the links in a row.
export function topBar(lang, {home, alt = [], wa, request = false}) {
  const u = U[lang];
  const links = siteMenu(lang).map(i => `<a href="${i.href}">${esc(i.label)}</a>`).join('') + alt.map(a => `<a class="lang" href="${a.href}" hreflang="${a.lang}" lang="${a.lang}">${a.label}</a>`).join('');
  return `<header class="top"><div class="wrap"><a class="logo" href="${home}" aria-label="SEPTLION">${LOGO}</a>
<nav class="bar" aria-label="SEPTLION">${links}</nav>
${request ? `<a class="btn pri" href="#request">${u.quote}</a>` : `<a class="btn pri" href="${esc(wa)}">${ICON_WA}${u.quote}</a>`}
<details class="menu"><summary aria-label="${u.menu}"><i></i><i></i><i></i></summary><nav aria-label="${u.menu}">${links}</nav></details></div></header>`;
}

// Same visitor counter as the customer site (scripts/visit-beacon-snippet.mjs).
export const VISIT_SCRIPT = visitScript('https://jfbmxowdmfdzyoauqgwn.supabase.co');

/** The menu again, then privacy and email. */
export function footer(lang) {
  const links = [...siteMenu(lang).map(i => [i.href, i.label]), ...companyLinks(lang).filter(([href]) => href.startsWith('/privacy/')), [`mailto:${EMAIL}`, EMAIL]];
  return `<footer class="foot"><div class="wrap">${LOGO}<nav>${links.map(([href, label]) => `<a href="${href}">${esc(label)}</a>`).join('')}</nav><span>${esc(T[lang].footer)}</span></div></footer>${VISIT_SCRIPT}`;
}

// The home page's bottom bar and its floating contact buttons. Portuguese pages use the English home.
export function dock(lang, wa) {
  const u = U[lang], home = T[lang].home, menu = siteMenu(lang), label = key => menu.find(i => i.key === key).label;
  const items = [[home, ICONS.home, label('home')], [home + '#discover', ICONS.discover, {ar: 'اكتشف', en: 'Discover', fr: 'Découvrir'}[lang] || label('products')], [home + '#orders', ICONS.orders, label('orders')]];
  return `<div class="fab"><a class="mail" href="mailto:${EMAIL}" aria-label="${u.email}">${ICONS.mail}</a><a class="wa" href="${esc(wa)}" aria-label="WhatsApp">${ICON_WA}</a></div><script>(function(){var b=document.querySelector('.fab'),l=scrollY;addEventListener('scroll',function(){var y=scrollY;if(Math.abs(y-l)<8)return;b.classList.toggle('down',y>l&&y>40);l=y},{passive:true})})()</script>
<nav class="dock" aria-label="${u.menu}"><div class="dock-in">${items.map(([href, icon, text]) => `<a href="${href}">${icon}${esc(text)}</a>`).join('')}</div></nav>`;
}

export function productGrid(products, lang, from = '') {
  const t = T[lang];
  return `<div class="products">${products.map(p => ({...productIn(p, lang), href: productPath(p.id.replace(/\d+$/, ''), lang) + (from ? `?country=${from}` : '')})).map(e => `<article class="pcard">${productVisual({image: e.image && esc(e.image), alt: esc(`${e.name} ${e.size} — ${e.brand}`), name: esc(e.name), size: esc(e.size)})}
<div class="pbody"><span class="ptype">${esc(e.brand)} · ${esc(e.type)}</span><h3 class="pname">${e.href ? `<a href="${e.href}">${esc(e.name)}</a>` : esc(e.name)}</h3><dl class="pfacts"><div><dt>${t.labels[0]}</dt><dd>${esc(e.pack)}</dd></div><div><dt>${t.labels[1]}</dt><dd>${esc(e.moq)}</dd></div><div><dt>${t.labels[2]}</dt><dd>${esc(e.perContainer)}</dd></div>${e.use ? `<div><dt>${t.labels[3]}</dt><dd>${esc(e.use)}</dd></div>` : ''}</dl></div></article>`).join('')}</div>`;
}

export const stepsList = (lang, mode) => `<ol class="steps">${T[lang].steps.map(([a, b]) => `<li><b>${esc(a)}</b><p>${esc(withTerms(b, mode))}</p></li>`).join('')}</ol>`;
export const tradeBlock = (lang, slug) => `<div class="tgrid">${tradeFor(lang, slug).map(([k, v]) => `<div class="panel"><h3>${esc(k)}</h3><p>${esc(v)}</p></div>`).join('')}</div>`;
export const faqList = items => `<div class="faq">${items.map(([q, a], i) => `<details${i === 0 ? ' open' : ''}><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div>`;

// These pages exist in English only; the Portuguese label says so.
const PT_LINKS = {'How the price per ton is built': 'Como se calcula o preço por tonelada (em inglês)', 'How many bags fit in a container': 'Quantos sacos cabem num contentor (em inglês)', 'About us': 'Quem somos (em inglês)', Privacy: 'Privacidade (em inglês)'};
export function marketPage(m, lang, products, demand = []) {
  const t = T[lang], u = U[lang], name = nameIn(m, lang), say = phraseIn(m, lang), port = portIn(m, lang), url = marketUrl(m, lang);
  const alternates = m.langs.length > 1 ? [...m.langs.map(l => ({lang: l, href: marketUrl(m, l)})), {lang: 'x-default', href: marketUrl(m, m.langs[0])}] : [];
  const ship = SHIPPING[m.slug], mode = ship?.mode, seaport = port.replace(/(, then overland|, puis transport terrestre| ثم براً)$/, ''), to = t.to(seaport, mode === 'transit');
  const title = t.title(say), desc = t.desc(say, to), faq = t.faq(say, to, MIN[lang][mode === 'both' ? 'both' : 'sea']);
  const msg = withTerms(u.msg(say), mode), wa = waLink(msg);
  const alt = m.langs.filter(l => l !== lang).map(l => ({lang: l, href: marketUrl(m, l), label: {ar: 'العربية', fr: 'Français', en: 'English', pt: 'Português'}[l]}));
  const same = PAGES.filter(x => x !== m && x.langs.includes(lang)).map(x => `<li><a href="${marketUrl(x, lang)}">${esc(nameIn(x, lang))}</a></li>`).join('');
  const lu = LAND_UI[lang], route = ship && (ship.route[lang] || ship.route.en);
  const factVals = u.factVals.map(v => v ?? port);
  const factNames = [...u.facts];
  if (ship) {
    factVals[1] = lu.terms[ship.mode];
    if (ship.mode === 'both') factVals[0] = lu.moq;
  }
  const landNote = ship ? `<p class="lead" style="margin-top:12px">${esc(ship.mode === 'both' ? lu.note(route, port) : lu.transit(route) + (ship.alt ? ' ' + (ship.alt[lang] || ship.alt.en) : ''))}</p>` : '';
  const jsonld = [
    {'@context': 'https://schema.org', '@type': 'Service', name: t.h1(say), inLanguage: lang, serviceType: 'B2B wheat flour supply', url,
      areaServed: {'@type': 'Country', name: m.names.en}, provider: {'@type': 'Organization', '@id': SITE + '/#organization', name: 'SEPTLION', url: SITE + '/'},
      brand: {'@type': 'Brand', name: 'ZOLLANA'}, description: desc},
    {'@context': 'https://schema.org', '@type': 'FAQPage', inLanguage: lang, mainEntity: faq.map(([q, a]) => ({'@type': 'Question', name: q, acceptedAnswer: {'@type': 'Answer', text: a}}))},
    {'@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{'@type': 'ListItem', position: 1, name: 'SEPTLION', item: SITE + '/'}, {'@type': 'ListItem', position: 2, name: t.all, item: SITE + countriesPath(lang)}, {'@type': 'ListItem', position: 3, name, item: url}]},
  ];
  return pageHead({lang, title, desc, url, alternates, jsonld}) + topBar(lang, {home: t.home, alt, wa, request: true}) + `
<main>
<section class="hero market wrap"><div class="hx-top"><span>${esc(REGIONS[m.region][lang])}</span><span dir="ltr">SEPTLION LLC · USA</span></div><h1>${esc(t.h1(say))}</h1>
${quoteForm(m, lang, wa, products, ship?.mode === 'both', {port: seaport})}
<p class="lead">${esc(t.lead(say, seaport))}</p>${landNote}
<div class="facts">${factNames.map((f, i) => `<div><span>${esc(f)}</span><b>${esc(factVals[i])}</b></div>`).join('')}</div></section>
${(BRIEFS[m.slug]?.[lang] || []).length ? `<section class="block wrap" aria-labelledby="bH"><div class="brief"><div><span class="eyebrow">${esc(REGIONS[m.region][lang])}</span><h2 id="bH">${esc(BRIEF_TITLE[lang](lang === 'fr' ? phraseIn(m, 'fr').replace(/^(au|en|à|pour) /, (x) => ({'au ': 'au ', 'en ': 'en ', 'à ': 'à ', 'pour ': 'vers '})[x]) : name))}</h2></div><ol class="points">${BRIEFS[m.slug][lang].map(b => `<li>${esc(b)}</li>`).join('')}</ol></div></section>` : ''}
<section class="block wrap" id="products" aria-labelledby="pH"><div class="head"><div><h2 id="pH">${esc(t.prodH)}</h2><p class="sub">${esc(t.prodSub)}</p></div></div>${productGrid(products, lang, m.slug)}</section>
<section class="block wrap" id="how" aria-labelledby="hH"><div class="head"><div><h2 id="hH">${esc(t.howH)}</h2></div></div>${stepsList(lang, mode)}</section>
<section class="block wrap" aria-labelledby="tH"><div class="head"><div><h2 id="tH">${esc(TRADE[lang].h)}</h2></div></div>${tradeBlock(lang, m.slug)}</section>
<section class="block wrap" aria-labelledby="sH"><div class="split"><div class="panel"><h2 id="sH" style="font-size:26px;margin:0 0 18px">${esc(t.sendH)}</h2><ul class="checks">${t.send.map(s => `<li>${esc(withTerms(s, mode))}</li>`).join('')}</ul></div>
<div class="panel"><p class="sub" style="margin:0 0 12px">${esc(u.msgLabel)}</p><p class="msg">${esc(msg)}</p><a class="btn pri" style="width:100%" href="${esc(wa)}">${ICON_WA}${esc(t.wa)}</a></div></div></section>
<section class="block wrap" aria-labelledby="fH"><div class="head"><h2 id="fH">${esc(t.faqH)}</h2></div>${faqList(faq)}<ul class="chips" style="margin-top:18px">${[...footLinks(lang), ...companyLinks(lang)].map(([h, l]) => `<li><a href="${h}">${esc(lang === 'pt' && PT_LINKS[l] || l)}</a></li>`).join('')}</ul></section>
<section class="wrap"><div class="band"><div><h2>${esc(u.bandH)}</h2><p>${esc(u.bandP)}</p></div><div class="cta"><a class="btn pri" href="${esc(wa)}">${ICON_WA}${esc(t.wa)}</a><a class="btn" href="mailto:${EMAIL}">${esc(u.email)}</a></div></div></section>
${demandRoutes(m, lang, demand)}
${same ? `<section class="block wrap" aria-labelledby="oH"><div class="head"><h2 id="oH" style="font-size:24px">${esc(t.others)}</h2></div><ul class="chips">${same}</ul></section>` : ''}
</main>
${footer(lang)}${dock(lang, wa)}
</body></html>
`;
}

const INDEX_LANGS = ['en', 'ar', 'fr'], LANGUAGE = {ar: 'العربية', en: 'English', fr: 'Français'};
/** «الدول»: every country, named in the page's language, linked to its page in that language when there is one. */
export function marketsIndex(lang = 'en') {
  const t = T[lang], url = SITE + countriesPath(lang), wa = waLink(U[lang].msg({ar: 'بلدي', en: 'my country', fr: '(mon pays)'}[lang]));
  const linkOf = m => marketUrl(m, m.langs.includes(lang) ? lang : m.langs[0]);
  const groups = Object.entries(REGIONS).map(([r, label]) => {
    const items = PAGES.filter(m => m.region === r).map(m => [linkOf(m), countryName(m, lang)]).sort((a, b) => a[1].localeCompare(b[1], lang)).map(([href, name]) => `<li><a href="${href}">${esc(name)}</a></li>`).join('');
    return `<div class="panel"><h2 style="font-size:19px;margin:0 0 12px">${esc(label[lang])}</h2><ul class="chips">${items}</ul></div>`;
  }).join('');
  const jsonld = [{'@context': 'https://schema.org', '@type': 'CollectionPage', name: t.idxTitle, url, inLanguage: lang,
    hasPart: PAGES.map(m => ({'@type': 'WebPage', name: countryName(m, lang), url: linkOf(m)}))}];
  return pageHead({lang, title: t.idxTitle, desc: t.idxLead, url, alternates: indexAlternates(), jsonld}) + topBar(lang, {home: t.home, wa, alt: INDEX_LANGS.filter(l => l !== lang).map(l => ({lang: l, href: countriesPath(l), label: LANGUAGE[l]}))}) + `
<main><section class="hero wrap"><div class="hx-top"><span>${esc(REGIONS.me[lang])} · ${esc({ar: 'أفريقيا', en: 'Africa', fr: 'Afrique'}[lang])}</span><span dir="ltr">SEPTLION LLC · USA</span></div><h1>${esc(t.idxH1)}</h1><p class="lead">${esc(t.idxLead)}</p></section>
<section class="block wrap"><div class="regions">${groups}</div></section></main>
${footer(lang)}${dock(lang, wa)}</body></html>
`;
}
const indexAlternates = () => [...INDEX_LANGS.map(l => ({lang: l, href: SITE + countriesPath(l)})), {lang: 'x-default', href: SITE + countriesPath('en')}];

/** Every market page as {path, html, url, lang, alternates} for writing and for the sitemap. */
// Live demand routes (/demand/<slug>/) for this country, so the market page links to them.
const ROUTES_H = {ar: 'طلبات حالية من هذا السوق', fr: 'Demandes récentes sur ce marché', en: 'Recent demand from this market', pt: 'Procura recente neste mercado'};
function demandRoutes(m, lang, demand) {
  const country = s => (String(s || '').split(',').map(x => x.trim()).filter(Boolean).pop() || '').toLowerCase();
  const names = new Set([m.names.en.toLowerCase(), m.slug.replace(/-/g, ' '), ...(m.slug === 'united-arab-emirates' ? ['uae'] : [])]);
  const rows = demand.filter(p => names.has(country(p.market)));
  if (!rows.length) return '';
  const li = rows.map(p => `<li><a href="/demand/${esc(p.slug)}/${lang === 'ar' && p.arUrl ? 'ar/' : ''}">${esc(p.title || p.product || p.slug)}</a></li>`).join('');
  return `<section class="block wrap" aria-labelledby="rH"><div class="head"><h2 id="rH" style="font-size:24px">${esc(ROUTES_H[lang] || ROUTES_H.en)}</h2></div><ul class="chips">${li}</ul></section>`;
}
export function allMarketPages(products, demand = []) {
  const pages = INDEX_LANGS.map(l => ({path: countriesPath(l).slice(1) + 'index.html', html: marketsIndex(l), url: SITE + countriesPath(l), lang: l, alternates: indexAlternates()}));
  for (const m of PAGES) for (const lang of m.langs) {
    const url = marketUrl(m, lang);
    pages.push({path: 'markets/' + m.slug + '/' + (lang === m.langs[0] ? '' : lang + '/') + 'index.html', html: marketPage(m, lang, products, demand), url, lang, market: m.names.en,
      alternates: m.langs.length > 1 ? [...m.langs.map(l => ({lang: l, href: marketUrl(m, l)})), {lang: 'x-default', href: marketUrl(m, m.langs[0])}] : []});
  }
  return pages;
}
