// Dial codes for the markets we serve: [code, region, Arabic name, other words that name the
// country, its ports or its time zone].
export const DIAL: readonly [string, string, string, string][] = [
  ['+249', 'SD', 'السودان', 'بورتسودان,سواكن,الخرطوم,كسلا,sudan,khartoum'],
  ['+966', 'SA', 'السعودية', 'جدة,الدمام,الرياض,saudi,riyadh,jeddah'],
  ['+20', 'EG', 'مصر', 'الإسكندرية,بورسعيد,egypt,cairo'],
  ['+971', 'AE', 'الإمارات', 'دبي,جبل علي,uae,dubai'],
  ['+974', 'QA', 'قطر', 'الدوحة,qatar'],
  ['+965', 'KW', 'الكويت', 'kuwait'],
  ['+973', 'BH', 'البحرين', 'bahrain'],
  ['+968', 'OM', 'عُمان', 'عمان,صلالة,oman,muscat'],
  ['+967', 'YE', 'اليمن', 'عدن,الحديدة,المكلا,yemen,aden'],
  ['+962', 'JO', 'الأردن', 'الاردن,العقبة,jordan,amman'],
  ['+964', 'IQ', 'العراق', 'iraq,baghdad'],
  ['+961', 'LB', 'لبنان', 'lebanon,beirut'],
  ['+963', 'SY', 'سوريا', 'syria,damascus'],
  ['+218', 'LY', 'ليبيا', 'طرابلس,بنغازي,libya,tripoli'],
  ['+216', 'TN', 'تونس', 'tunis'],
  ['+213', 'DZ', 'الجزائر', 'algeria,algiers'],
  ['+212', 'MA', 'المغرب', 'الدار البيضاء,طنجة,morocco,casablanca'],
  ['+222', 'MR', 'موريتانيا', 'mauritania,nouakchott'],
  ['+211', 'SS', 'جنوب السودان', 'جوبا,south sudan,juba'],
  ['+235', 'TD', 'تشاد', 'chad,ndjamena'],
  ['+251', 'ET', 'إثيوبيا', 'اثيوبيا,ethiopia,addis'],
  ['+291', 'ER', 'إريتريا', 'اريتريا,eritrea,asmara'],
  ['+253', 'DJ', 'جيبوتي', 'djibouti'],
  ['+252', 'SO', 'الصومال', 'مقديشو,somalia,mogadishu'],
  ['+254', 'KE', 'كينيا', 'مومباسا,kenya,mombasa,nairobi'],
  ['+255', 'TZ', 'تنزانيا', 'دار السلام,tanzania,dar es salaam,dar_es_salaam'],
  ['+256', 'UG', 'أوغندا', 'اوغندا,uganda,kampala'],
  ['+250', 'RW', 'رواندا', 'rwanda,kigali'],
  ['+257', 'BI', 'بوروندي', 'burundi,bujumbura'],
  ['+221', 'SN', 'السنغال', 'داكار,senegal,dakar'],
  ['+225', 'CI', 'ساحل العاج', 'كوت ديفوار,أبيدجان,ابيدجان,ivory coast,cote d\'ivoire,abidjan'],
  ['+237', 'CM', 'الكاميرون', 'دوالا,cameroon,douala'],
  ['+229', 'BJ', 'بنين', 'كوتونو,benin,cotonou,porto-novo'],
  ['+228', 'TG', 'توغو', 'لومي,togo,lome'],
  ['+233', 'GH', 'غانا', 'ghana,accra'],
  ['+234', 'NG', 'نيجيريا', 'لاغوس,nigeria,lagos'],
  ['+227', 'NE', 'النيجر', 'niger,niamey'],
  ['+223', 'ML', 'مالي', 'mali,bamako'],
  ['+226', 'BF', 'بوركينا فاسو', 'burkina faso,ouagadougou'],
  ['+224', 'GN', 'غينيا', 'guinea,conakry'],
  ['+245', 'GW', 'غينيا بيساو', 'guinea-bissau,bissau'],
  ['+220', 'GM', 'غامبيا', 'gambia,banjul'],
  ['+232', 'SL', 'سيراليون', 'sierra leone,freetown'],
  ['+231', 'LR', 'ليبيريا', 'liberia,monrovia'],
  ['+241', 'GA', 'الغابون', 'gabon,libreville'],
  ['+242', 'CG', 'الكونغو', 'congo,pointe-noire,brazzaville'],
  ['+243', 'CD', 'الكونغو الديمقراطية', 'dr congo,matadi,kinshasa,lubumbashi'],
  ['+244', 'AO', 'أنغولا', 'انغولا,angola,luanda'],
  ['+258', 'MZ', 'موزمبيق', 'mozambique,maputo'],
  ['+260', 'ZM', 'زامبيا', 'zambia,lusaka'],
  ['+263', 'ZW', 'زيمبابوي', 'zimbabwe,harare'],
  ['+265', 'MW', 'مالاوي', 'malawi,blantyre'],
  ['+261', 'MG', 'مدغشقر', 'madagascar,antananarivo'],
  ['+269', 'KM', 'جزر القمر', 'comoros,comoro'],
  ['+230', 'MU', 'موريشيوس', 'mauritius,port louis'],
  ['+248', 'SC', 'سيشل', 'seychelles,port victoria'],
  ['+238', 'CV', 'الرأس الأخضر', 'cape verde,cabo verde,praia'],
  ['+239', 'ST', 'ساو تومي وبرينسيب', 'sao tome,são tomé'],
  ['+240', 'GQ', 'غينيا الاستوائية', 'equatorial guinea,malabo,bata'],
  ['+236', 'CF', 'أفريقيا الوسطى', 'central african,centrafri,bangui'],
  ['+27', 'ZA', 'جنوب أفريقيا', 'جنوب افريقيا,south africa,durban,johannesburg'],
  ['+264', 'NA', 'ناميبيا', 'namibia,walvis bay,windhoek'],
  ['+267', 'BW', 'بوتسوانا', 'botswana,gaborone'],
  ['+266', 'LS', 'ليسوتو', 'lesotho,maseru'],
  ['+268', 'SZ', 'إسواتيني', 'اسواتيني,eswatini,mbabane'],
  ['+970', 'PS', 'فلسطين', 'palestine,ramallah,gaza'],
  ['+90', 'TR', 'تركيا', 'turkey,türkiye,istanbul'],
  ['+1', 'US', 'أمريكا', 'usa,america/new_york,america/chicago,america/denver,america/los_angeles'],
];
/** The dial code of a destination or a time zone, or '' when the place is not in the list. */
export function dialFor(place: string): string {
  const text = place.toLowerCase();
  // The longest name wins: «South Sudan» is not Sudan, and Nigeria is not Niger.
  let best = '', length = 0;
  for (const [code, , name, words] of DIAL) for (const word of [name, ...words.split(',')]) if (word.length > length && text.includes(word)) {best = code; length = word.length;}
  return best;
}
/** National numbers that start with 0 also after the country code. */
export const keepsZero = (code: string) => ['+225', '+229', '+242'].includes(code);
/** National numbers shorter than this are not complete; seven digits when the country is not here. */
const LEAST: Record<string, number> = {'+20': 9, '+27': 9, '+90': 10, '+211': 9, '+212': 9, '+225': 10, '+234': 10, '+249': 9, '+251': 9, '+254': 9, '+255': 9, '+256': 9, '+964': 9, '+966': 9, '+1': 10};
const LONGEST_FIRST = [...DIAL].sort((a, b) => b[0].length - a[0].length);
/** «+254712…» → ['+254', '712…']. A number from a country outside the list comes back whole with
 * an empty code, so it is kept exactly as the buyer wrote it. */
export function splitDial(full: string): [string, string] {
  const code = LONGEST_FIRST.find(([c]) => full.startsWith(c))?.[0] || '';
  return [code, full.slice(code.length)];
}
/** The full number for what the buyer typed next to the chosen code. A number typed or pasted with
 * its own country code («+254…», «00254…», «254712345678») keeps that code: the chosen one is
 * never put in front of it. An empty code means «another country». */
export function joinDial(code: string, typed: string): string {
  let local = typed.replace(/(?!^)\+/g, '').replace(/[^\d+]/g, '').replace(/^00/, '+');
  if (local.startsWith('+')) [code, local] = splitDial(local);
  else if (local.length >= 11) {
    // No national number here is this long, so the buyer wrote the code without a «+».
    const [own, rest] = splitDial('+' + local);
    if (own && rest.length >= (LEAST[own] || 8)) [code, local] = [own, rest];
  }
  if (!code) return '+' + local.replace(/^\+/, '');
  // The 0 stays until the next digit shows whether it starts a local number or «00».
  return code + (keepsZero(code) ? local : local.replace(/^0(?=\d)/, ''));
}
/** True when a number has its country code but fewer digits than numbers there have. */
export function dialTooShort(full: string): boolean {
  const [code, local] = splitDial(full);
  return !!code && local.length < (LEAST[code] || 7);
}
export function countryName(region: string, arabic: string, lang: string): string {
  if (lang === 'ar') return arabic;
  try {return new Intl.DisplayNames([lang], {type: 'region'}).of(region) || arabic;} catch {return region;}
}
