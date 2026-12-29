// French names of the places the chat knows. The request keeps the usual (English) name, so the
// team, the port rules and the offer read one spelling whatever language the buyer wrote in.
export const PLACES_FR: Record<string, string> = {
  'south sudan': 'Soudan du Sud', 'port sudan': 'Port-Soudan', 'ivory coast': 'Côte d’Ivoire', "cote d'ivoire": 'Côte d’Ivoire', 'guinea-bissau': 'Guinée-Bissau', 'congo': 'Congo', 'benin': 'Bénin', 'niger': 'Niger', 'senegal': 'Sénégal', 'cameroon': 'Cameroun', 'guinea': 'Guinée', 'gambia': 'Gambie', 'liberia': 'Libéria', 'ethiopia': 'Éthiopie', 'eritrea': 'Érythrée', 'uganda': 'Ouganda', 'zambia': 'Zambie', 'madagascar': 'Madagascar', 'morocco': 'Maroc', 'algeria': 'Algérie', 'tunisia': 'Tunisie', 'yemen': 'Yémen', 'iraq': 'Irak', 'jordan': 'Jordanie', 'lebanon': 'Liban', 'syria': 'Syrie', 'kuwait': 'Koweït', 'bahrain': 'Bahreïn', 'uae': 'Émirats arabes unis', 'tanzania': 'Tanzanie', 'saudi': 'Arabie saoudite', 'egypt': 'Égypte', 'somalia': 'Somalie', 'chad': 'Tchad', 'mauritania': 'Mauritanie', 'equatorial guinea': 'Guinée équatoriale', 'dr congo': 'RD Congo', 'cape verde': 'Cap-Vert', 'libya': 'Libye', 'sudan': 'Soudan', 'lome': 'Lomé', 'jeddah': 'Djeddah', 'comoros': 'Comores', 'nigeria': 'Nigéria',
};

// Priority markets first (Africa and the Middle East), then ports. Longer names come first so
// "جنوب السودان" wins over "السودان". Matching is on whole words, so "إجمالي" is not Mali.
const destinations = ['جنوب السودان','south sudan','كسلا','kassala','القضارف','gedaref','عطبرة','atbara','ود مدني','wad madani','الخرطوم','khartoum','الأبيض','el obeid','نيالا','nyala','جوبا','juba','الحديدة','hodeidah','المكلا','mukalla','بورتسودان','port sudan','دار السلام','dar es salaam','ساحل العاج','كوت ديفوار',"cote d'ivoire",'ivory coast','بوركينا فاسو','burkina faso','غينيا الاستوائية','equatorial guinea','الكونغو الديمقراطية','dr congo','غينيا بيساو','guinea-bissau','سيراليون','sierra leone','الكونغو','congo','كوتونو','cotonou','لومي','lome','لاغوس','lagos','داكار','dakar','أبيدجان','ابيدجان','abidjan','مومباسا','mombasa','جيبوتي','djibouti','عدن','aden','جدة','jeddah','بنين','benin','مالي','mali','نيجيريا','nigeria','النيجر','niger','السنغال','senegal','الكاميرون','cameroon','توغو','togo','غينيا','guinea','غامبيا','gambia','ليبيريا','liberia','إثيوبيا','اثيوبيا','ethiopia','إريتريا','اريتريا','eritrea','أوغندا','اوغندا','uganda','رواندا','rwanda','بوروندي','burundi','موزمبيق','mozambique','أنغولا','انغولا','angola','زامبيا','zambia','زيمبابوي','zimbabwe','مالاوي','malawi','مدغشقر','madagascar','المغرب','morocco','الجزائر','algeria','تونس','tunisia','اليمن','yemen','العراق','iraq','الأردن','الاردن','jordan','لبنان','lebanon','سوريا','syria','الكويت','kuwait','البحرين','bahrain','عمان','oman','الإمارات','الامارات','uae','تنزانيا','tanzania','غانا','ghana','كينيا','kenya','السعودية','saudi','مصر','egypt','الصومال','somalia','تشاد','chad','موريتانيا','mauritania','ليبيا','libya','قطر','qatar','السودان','sudan','comoros','gabon','libreville','douala','nouakchott','bamako','ouagadougou','niamey','conakry','cape verde','palestine','pointe-noire','matadi','kinshasa','casablanca',
  // Ports and cities buyers name in the chat, after the countries, so an exact country name wins.
  'دوالا','دبي','dubai','جبل علي','jebel ali','أبوظبي','abu dhabi','الشارقة','sharjah','الرياض','riyadh','الدمام','dammam','ينبع','yanbu','الدوحة','doha','المنامة','manama','مسقط','muscat','صحار','sohar','صلالة','salalah','الشويخ','shuwaikh','بيروت','beirut','العقبة','aqaba','أم قصر','umm qasr','البصرة','basra','بغداد','baghdad','دمشق','damascus','اللاذقية','latakia','صنعاء','sanaa','فلسطين','غزة','gaza','تركيا','turkey','طرابلس','tripoli','بنغازي','benghazi','مصراتة','misrata','الدار البيضاء','طنجة','tangier','نواكشوط','نواذيبو','nouadhibou','سواكن','suakin','كمبالا','kampala','نيروبي','nairobi','كيغالي','kigali','بوجومبورا','bujumbura','أديس أبابا','اديس ابابا','addis ababa','مقديشو','mogadishu','بربرة','berbera','أسمرة','asmara','مصوع','massawa','جزر القمر','موريشيوس','mauritius','نجامينا','انجمينا',"n'djamena",'ndjamena','باماكو','واغادوغو','نيامي','كوناكري','أكرا','accra','تيما','tema','فريتاون','freetown','مونروفيا','monrovia','بانجول','banjul','بيساو','bissau','الغابون','ليبرفيل','كينشاسا','ماتادي','بانغي','bangui','أفريقيا الوسطى','central african republic','لواندا','luanda','مابوتو','maputo','beira','nacala','لوساكا','lusaka','هراري','harare','ملاوي','جنوب أفريقيا','جنوب افريقيا','south africa','ديربان','durban','ناميبيا','namibia','بوتسوانا','botswana','ليسوتو','lesotho','إسواتيني','eswatini','الرأس الأخضر','seychelles'];
// French names of the same places, and the spelling the request keeps for each.
const frenchPlaces: [string, string][] = [...Object.entries(PLACES_FR).map(([en, fr]) => [fr, en] as [string, string]), ['Arabie saoudite', 'saudi'], ['Émirats', 'uae'], ['Yaoundé', 'cameroon'], ['Guinée équatoriale', 'equatorial guinea'], ['RD Congo', 'dr congo'], ['République démocratique du Congo', 'dr congo'], ['Cap-Vert', 'cape verde'], ['Cote d Ivoire', "cote d'ivoire"]];
const escapeRe = (v: string) => v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Where a place is named and how: «إلى جدة», «لجدة» and «للسودان» say it is the destination;
// «من مصر» says where the goods or the buyer come from, and «بدل جدة» what is being replaced.
type Mention = {to: boolean; from: boolean; instead: boolean};
function mentionOf(text: string, name: string): Mention | null {
  const word = name.startsWith('ال') ? '(?:و?(?:[لب]?ال|(لل)))' + escapeRe(name.slice(2)) : '(?:و?(ل)|[بو])?' + escapeRe(name);
  const m = new RegExp('(?:^|([^\\p{L}]))' + word + '(?=$|[^\\p{L}])', 'iu').exec(text);
  if (!m) return null;
  const before = text.slice(0, m.index + (m[1]?.length || 0));
  return {
    to: !!m[2] || /(?:الي|to|vers|pour|jusqu'a|a destination de)\s+(?:ميناء\s+|مدينه\s+|(?:the )?port (?:of )?|le port de )?$/.test(before),
    from: /(?:^|[^\p{L}])(?:من|from|depuis|en provenance d[eu']|au depart d[eu'])\s*(?:ميناء\s+)?$/u.test(before),
    instead: /(?:^|[^\p{L}])(?:بدل|بدلا من|بدل من|بدلا عن|مش|مو|instead of|not|au lieu d[eu']|pas)\s*$/u.test(before),
  };
}
// Matching runs on a normalised copy: Arabic letter variants, diacritics and tatweel are unified,
// digits become Latin, and number words become digits. Output values keep their canonical form.
export function normalizeForMatch(raw: string) {
  return raw
    .replace(/[٠-٩]/g, n => String('٠١٢٣٤٥٦٧٨٩'.indexOf(n))).replace(/[۰-۹]/g, n => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(n)))
    .replace(/[ً-ٰٟـ]/g, '')
    .replace(/[À-ÖØ-öø-ÿ]/g, c => c.normalize('NFD')[0]).replace(/’/g, "'")
    .replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
    .replace(/[٬،]/g, '،').toLowerCase();
}
const wordNumbers: [RegExp, string][] = [[/(^|\s)(?:واحده|واحد)(?=\s)/g,'$11'],[/(^|\s)(?:اثنين|اثنان|اتنين)(?=\s)/g,'$12'],[/(^|\s)(?:ثلاثه|ثلاث|تلاته|تلات)(?=\s)/g,'$13'],[/(^|\s)(?:اربعه|اربع)(?=\s)/g,'$14'],[/(^|\s)(?:خمسه|خمس)(?=\s)/g,'$15'],[/(^|\s)(?:سته|ست)(?=\s)/g,'$16'],[/(^|\s)(?:سبعه|سبع)(?=\s)/g,'$17'],[/(^|\s)(?:ثمانيه|ثماني|ثمان|تمانيه)(?=\s)/g,'$18'],[/(^|\s)(?:تسعه|تسع)(?=\s)/g,'$19'],[/(^|\s)(?:عشره|عشر)(?=\s)/g,'$110'],[/(^|\s)عشرين(?=\s)/g,'$120'],[/(^|\s)ثلاثين(?=\s)/g,'$130'],[/(^|\s)خمسين(?=\s)/g,'$150'],[/(^|\s)(?:مائه|مئه|ميه|مية)(?=\s)/g,'$1100']];
const products: [RegExp, string][] = [
  [/دقيق (?:قمح )?كامل|طحين (?:اسمر|كامل)|whole ?wheat flour|wholemeal|farine (?:de ble )?complete/, 'Whole Wheat Flour'],
  [/دقيق اساسي|essential flour|farine tout usage/, 'Essential Flour'],
  [/سميد|سميذ|semolina|semoule/, 'Semolina'],
  [/دقيق|طحين|فرينه|فارينه|فارينا|farine|flour/, 'Wheat Flour'],
  [/مكرونه|معكرونه|باستا|اسباجتي|سباغيتي|pasta|spaghetti|macaroni|pates alimentaires/, 'Pasta'],
  [/صلصه|معجون طماطم|طماطم|بندوره|tomato paste|concentre de tomate/, 'Tomato Paste'],
  [/زيت (?:عباد|دوار) الشمس|sunflower oil|huile de tournesol/, 'Sunflower Oil'],
  [/زيت (?:ال)?نخيل|اولين|palm o(?:il|lein)|huile de palme/, 'Palm Oil'],
  [/زيت (?:ال)?صويا|soy(?:bean)? oil|huile de soja/, 'Soybean Oil'],
  [/(?:حليب|لبن) (?:بودره|مجفف)|milk powder|lait en poudre/, 'Milk Powder'],
  [/سكر|sugar|sucre|icumsa/, 'Sugar'],
  [/(?:^|[^\p{L}])(?:ال)?(?:ارز|رز)(?:$|[^\p{L}])|(?:^|[^\p{L}])(?:rice|riz)(?:$|[^\p{L}])/u, 'Rice'],
  [/(?:^|[^\p{L}])(?:ال)?شاي(?:$|[^\p{L}])|(?:^|[^\p{L}])tea(?:$|[^\p{L}])/u, 'Tea'],
  [/عدس|lentil|lentille/, 'Lentils'],
  [/(?:^|[^\p{L}])(?:ال)?فول(?:$|[^\p{L}])|fava|broad beans/u, 'Fava Beans'],
  [/خميره|yeast|levure/, 'Yeast'],
  [/سمسم|sesame/, 'Sesame'],
  [/كركدي|hibiscus/, 'Hibiscus'],
  [/صمغ عربي|gum arabic/, 'Gum Arabic'],
  [/بسكويت|biscuit/, 'Biscuits'],
  [/(?:^|[^\p{L}])(?:ال)?قمح(?:$|[^\p{L}])|(?:^|[^\p{L}])(?:wheat|ble)(?:$|[^\p{L}])/u, 'Wheat'],
  [/(?:^|[^\p{L}])(?:ال)?ذره(?:$|[^\p{L}])|maize|(?:de|du) mais|(?:^|[^\p{L}])corn(?:$|[^\p{L}])/u, 'Corn'],
  [/زيت|cooking oil|edible oil|huile|(?:^|[^\p{L}])oil(?:$|[^\p{L}])/u, 'Edible Oil'],
];
const normDestinations = [...frenchPlaces.map(([fr, value]) => [value, normalizeForMatch(fr)] as const), ...destinations.map(d => [d, normalizeForMatch(d)] as const)]
  .sort((a, b) => destinations.indexOf(a[0]) - destinations.indexOf(b[0]));
// One-letter typos in longer names still match ("نيجيرا", "tanzaniya").
function nearWord(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 1 || b.length < 5) return false;
  let i = 0, j = 0, edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {i++; j++; continue;}
    if (++edits > 1) return false;
    if (a.length > b.length) i++; else if (b.length > a.length) j++; else {i++; j++;}
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
}
const toNumber = (value: string) => /^\d{1,3}(?:,\d{3})+$/.test(value) ? value.replace(/,/g, '') : value.replace(',', '.');

export function extractRequirement(raw: string): Record<string,string> {
  let text = ' ' + normalizeForMatch(raw) + ' ';
  for (const [pattern, digit] of wordNumbers) text = text.replace(pattern, digit);
  text = text.replace(/(\d+(?:[.,]\d+)?)\s*(?:الف|آلاف|الاف|k)\s*(?=طن|اطنان|mt|ton)/g, (_, n) => String(Number(toNumber(n)) * 1000) + ' ');
  // Number words without digits before a unit: «ألف طن», «ألفين طن», «خمسمائة طن».
  for (const [word, n] of [['الفين','2000'],['الف','1000'],['(?:ميتين|ميتان)','200'],['(?:ثلاثمايه|ثلاثميه|تلتميه)','300'],['(?:اربعمايه|اربعميه)','400'],['(?:خمسمايه|خمسميه)','500']] as const)
    text = text.replace(new RegExp('(^|\\s)' + word + '(?=\\s*(?:طن|اطنان|mt|ton|حاويه|حاويات|كيلو|كجم))', 'g'), '$1' + n);
  const out: Record<string,string> = {};
  const product = products.find(([pattern]) => pattern.test(text));
  if (product) out.product = product[1];
  else if (/(?:^|[^\p{L}])(?:اكياس|كيس|تغليف|عبوات فارغه)(?:$|[^\p{L}])|packaging|pouch|empty bags|emballage personnalise/u.test(text)) out.product = 'Custom Packaging';
  // Longer names are read first and taken out, so «جنوب السودان» is not also read as «السودان».
  let rest = text;
  const named = [...normDestinations.entries()].sort((a, b) => b[1][1].length - a[1][1].length).flatMap(([order, [value, n]]) => {
    const m = mentionOf(rest, n);
    if (m) rest = rest.replace(n.replace(/^ال/, ''), '·');
    return m ? [{order, value, ...m}] : [];
  }).sort((a, b) => a.order - b.order).filter(m => !m.instead);
  // «من مصر» alone is the origin of our flour, never where it goes; another country after «من» is
  // most often the buyer's own («أنا من السودان»), so it is used when nothing better is named.
  let destination: string | undefined = (named.find(m => m.to) || named.find(m => !m.from) || named.find(m => !/^(?:مصر|egypt)$/.test(m.value)))?.value;
  if (!destination && rest === text) {
    const words = text.split(/[^\p{L}']+/u).filter(w => w.length >= 5).map(w => w.replace(/^[لبو]/, ''));
    destination = normDestinations.find(([, n]) => !n.includes(' ') && words.some(w => nearWord(w, n) || nearWord(w.replace(/^ال/, ''), n.replace(/^ال/, ''))))?.[0];
  }
  if (destination) out.destination = destination;
  const containers = text.match(/([+-]?\d+(?:[.,]\d+)?)\s*(?:x\s*)?(?:حاويات|حاويه|كونتينرات|كونتينر|fcl|conteneurs?|containers?|cntrs?)(?:$|[^\p{L}])/u);
  if (containers) out.quantity = toNumber(containers[1]) + ' FCL';
  else if (/حاويتين|حاويتان|كونتينرين/.test(text)) out.quantity = '2 FCL';
  else if (/(?:^|[^\p{L}])(?:حاويه|كونتينر)(?: واحده| واحد| وحده)?(?:$|[^\p{L}\d])/u.test(text) && !/\d+\s*(?:طن|اطنان|طنا|mt|tons?|tonnes?)/.test(text) && (/(?:احتاج|اريد|نريد|نحتاج|طلب|need|want)/.test(text) || /^\s*(?:حاويه|كونتينر)(?: واحده| واحد| وحده)?\s*$/.test(text))) out.quantity = '1 FCL';
  else if (/(?:^|\s)un (?:seul )?conteneur(?:$|[^\p{L}])/u.test(text) && !/\d+\s*(?:mt|tonnes?)/.test(text)) out.quantity = '1 FCL';
  const tons = text.match(/([+-]?\d+(?:[.,]\d+)?)\s*(?:طن|اطنان|طنا|mt|m\/t|tons?|tonnes?)(?:$|[^\p{L}])/u);
  if (tons) out.quantity = toNumber(tons[1]) + ' MT';
  const packing = text.match(/(\d+(?:[.,]\d+)?)\s*(?:كجم|كغ|كيلوجرام|كيلو|kgs?|kilos?)(?:$|[^\p{L}])/u);
  if (packing) out.packing = packing[1] + 'kg';
  else {
    const litres = text.match(/(\d+(?:[.,]\d+)?)\s*(?:لتر|ltrs?|liters?|litres?|l)(?:$|[^\p{L}])/u);
    if (litres) out.packing = litres[1].replace(',', '.') + ' L';
  }
  if (/مخابز|خبازو|خبز|افران|bakery|bread|boulang|(?:^|[^\p{L}])pain(?:$|[^\p{L}])/u.test(text)) out.application = 'Bakery';
  const incoterm = text.match(/(?:^|[^a-z])(cif|cfr|c&f|cnf|fob)(?:$|[^a-z])/) || text.match(/(?:^|[^\p{L}])(سيف|فوب)(?:$|[^\p{L}])/u);
  if (incoterm) out.incoterm = ({'c&f':'CFR','cnf':'CFR','سيف':'CIF','فوب':'FOB'} as Record<string,string>)[incoterm[1]] || incoterm[1].toUpperCase();
  if (/(?:^|[^a-z])l\/?c(?:$|[^a-z])|اعتماد|letter of credit|lettre de credit/.test(text)) out.payment = 'L/C';
  else if (/(?:^|[^a-z])t\/?t(?:$|[^a-z])|تحويل بنكي|حواله|wire transfer|bank transfer|virement/.test(text) || /^\s*(?:ب)?(?:ال)?تحويل\s*$/.test(text)) out.payment = 'T/T';
  else if (/(?:^|[^a-z])(?:d\/p|cad)(?:$|[^a-z])|مستندات مقابل|مقابل المستندات|cash against documents|remise documentaire/.test(text)) out.payment = 'OTHER';
  return out;
}

export function mergeRequirementInput(text: string, context: Record<string,string> = {}) {
  // Explicit buyer text overrides the starter defaults; no quantity is discarded.
  const parsed=extractRequirement(text);
  if(parsed.product==='Wheat Flour'&&/flour/i.test(context.product||'')&&context.product!=='Wheat Flour'&&!parsed.application)delete parsed.product;
  return {...context,...parsed};
}
