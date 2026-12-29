// The catalog is kept in Arabic. When the chat is in English or French, its product names, packs and
// specifications are shown through this list. Display only: the request keeps the catalog's own
// words, so the team and the product matching see the same values in every language.
const PHRASES: [RegExp, string][] = [
  [/دقيق (?=زولانا)/g, ''], [/زولانا أساسي/g, 'Zollana Asasi'], [/زولانا خبازو/g, 'Zollana Khabbazo'], [/زولانا كامل/g, 'Zollana Kamel'],
  [/دقيق القمح متعدد الاستخدامات/g, 'All-purpose wheat flour'], [/دقيق القمح للمخابز/g, 'Wheat flour for bakeries'], [/دقيق القمح الكامل/g, 'Whole wheat flour'],
  [/شوال منسوج\s+([\d.]+)\s*كجم/g, '$1 kg woven sack'], [/كيس ورقي\s+([\d.]+)\s*كجم/g, '$1 kg paper bag'],
  [/شرنك\s+(\d+)\s*×\s*([\d.]+)\s*كجم/g, 'shrink pack $1 × $2 kg'],
  [/(\d)\s*شرنك/g, '$1 shrink packs'], [/(\d)\s*عبوة/g, '$1 bags'], [/(\d)\s*شوال(?:اً|ًا)?/g, '$1 sacks'],
  [/([\d.]+%?)\s*فأكثر/g, 'min. $1'], [/حتى\s+([\d.]+%?)/g, 'max. $1'], [/من\s+([\d.]+)\s+إلى\s+([\d.]+%?)/g, '$1–$2'], [/نحو\s+(?=\d)/g, 'about '],
  [/(\d)\s*قدم(?:اً|ًا)?/g, '$1 ft'], [/(\d)\s*كجم/g, '$1 kg'], [/حلال/g, 'Halal'], [/مصر/g, 'Egypt'],
];
const FRENCH: [RegExp, string][] = [
  [/دقيق (?=زولانا)/g, ''], [/زولانا أساسي/g, 'Zollana Asasi'], [/زولانا خبازو/g, 'Zollana Khabbazo'], [/زولانا كامل/g, 'Zollana Kamel'],
  [/دقيق القمح متعدد الاستخدامات/g, 'Farine de blé tout usage'], [/دقيق القمح للمخابز/g, 'Farine de blé boulangère'], [/دقيق القمح الكامل/g, 'Farine de blé complète'],
  [/شوال منسوج\s+([\d.]+)\s*كجم/g, 'sac tissé de $1 kg'], [/كيس ورقي\s+([\d.]+)\s*كجم/g, 'sac papier de $1 kg'],
  [/شرنك\s+(\d+)\s*×\s*([\d.]+)\s*كجم/g, 'pack de $1 × $2 kg'],
  [/(\d)\s*شرنك/g, '$1 packs'], [/(\d)\s*عبوة/g, '$1 sachets'], [/(\d)\s*شوال(?:اً|ًا)?/g, '$1 sacs'],
  [/([\d.]+%?)\s*فأكثر/g, 'min. $1'], [/حتى\s+([\d.]+%?)/g, 'max. $1'], [/من\s+([\d.]+)\s+إلى\s+([\d.]+%?)/g, '$1–$2'], [/نحو\s+(?=\d)/g, 'environ '],
  [/(\d)\s*قدم(?:اً|ًا)?/g, '$1 pieds'], [/(\d)\s*كجم/g, '$1 kg'], [/حلال/g, 'Halal'], [/مصر/g, 'Égypte'],
];
const ARABIC = /[\u0600-\u06FF]/;
const latinDigits = (t: string) => t.replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/٬/g, ',').replace(/٫/g, '.');
export const hasArabic = (t = '') => ARABIC.test(t);
const translate = (text: string, phrases: [RegExp, string][]) =>
  ARABIC.test(text) ? phrases.reduce((t, [from, to]) => t.replace(from, to), latinDigits(text)) : text;
export const catalogEnglish = (text = ''): string => translate(text, PHRASES);
export const catalogFrench = (text = ''): string => translate(text, FRENCH);
