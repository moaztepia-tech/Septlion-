// The catalog is kept in Arabic. When the chat is in English, its product names, packs and
// specifications are shown through this list. Display only: the request keeps the catalog's own
// words, so the team and the product matching see the same values in both languages.
const PHRASES: [RegExp, string][] = [
  [/زولانا أساسي/g, 'Zollana Asasi'], [/زولانا خبازو/g, 'Zollana Khabbazo'], [/زولانا كامل/g, 'Zollana Kamel'],
  [/دقيق القمح متعدد الاستخدامات/g, 'All-purpose wheat flour'], [/دقيق القمح للمخابز/g, 'Wheat flour for bakeries'], [/دقيق القمح الكامل/g, 'Whole wheat flour'],
  [/شوال منسوج\s+([\d.]+)\s*كجم/g, '$1 kg woven sack'], [/كيس ورقي\s+([\d.]+)\s*كجم/g, '$1 kg paper bag'],
  [/شرنك\s+(\d+)\s*×\s*([\d.]+)\s*كجم/g, 'shrink pack $1 × $2 kg'],
  [/(\d)\s*شرنك/g, '$1 shrink packs'], [/(\d)\s*عبوة/g, '$1 bags'], [/(\d)\s*شوال(?:اً|ًا)?/g, '$1 sacks'],
  [/([\d.]+%?)\s*فأكثر/g, 'min. $1'], [/حتى\s+([\d.]+%?)/g, 'max. $1'], [/من\s+([\d.]+)\s+إلى\s+([\d.]+%?)/g, '$1–$2'], [/نحو\s+(?=\d)/g, 'about '],
  [/(\d)\s*قدم(?:اً|ًا)?/g, '$1 ft'], [/(\d)\s*كجم/g, '$1 kg'], [/حلال/g, 'Halal'], [/مصر/g, 'Egypt'],
];
const ARABIC = /[\u0600-\u06FF]/;
const latinDigits = (t: string) => t.replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/٬/g, ',').replace(/٫/g, '.');
export const hasArabic = (t = '') => ARABIC.test(t);
export function catalogEnglish(text = ''): string {
  return ARABIC.test(text) ? PHRASES.reduce((t, [from, to]) => t.replace(from, to), latinDigits(text)) : text;
}
