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
export function countryName(region: string, arabic: string, lang: string): string {
  if (lang === 'ar') return arabic;
  try {return new Intl.DisplayNames([lang], {type: 'region'}).of(region) || arabic;} catch {return region;}
}
