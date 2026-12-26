import {useEffect, useLayoutEffect, useState} from 'react';
import {catalogEnglish, catalogFrench} from './catalog-en';
import type {Lang} from './composer-fr';
import {DIAL, countryName} from './dial-codes';
import {PAGE_WORDS} from './page-words';

// The page opens in the visitor's language: ?lang=, the choice made earlier in this tab, the Septlion
// page they came from, then the device language. A device set to English in an Arab country
// (en-SD, en-SA…) stays Arabic, because most of those buyers read Arabic.
const ARAB_REGION = /-(SD|EG|SA|AE|QA|KW|BH|OM|YE|JO|LB|SY|IQ|LY|TN|DZ|MA|MR|SO|DJ|KM|PS)$/i;
const isLang = (v: string | null | undefined): v is Lang => v === 'ar' || v === 'en' || v === 'fr';
export function initialPageLang(search: string, referrer: string, languages: readonly string[], saved: string | null): Lang {
  const q = new URLSearchParams(search).get('lang'); if (isLang(q)) return q;
  if (isLang(saved)) return saved;
  try {
    const r = new URL(referrer);
    if (/(^|\.)septlion\.com$/i.test(r.hostname)) {
      // /en/, /about/fr/, /markets/kenya/ar/: the language is the last or the first part of the address.
      const parts = r.pathname.split('/').filter(Boolean), page = [parts[parts.length - 1], parts[0]].find(isLang);
      if (page) return page;
      if (parts[0] === 'markets' && parts[2] === 'pt') return 'en';
    }
  } catch {}
  const first = languages[0] || 'ar';
  return /^fr(\b|-)/i.test(first) ? 'fr' : /^ar(\b|-)/i.test(first) || ARAB_REGION.test(first) ? 'ar' : 'en';
}
export function pageLang(): Lang {
  let saved: string | null = null;
  try {saved = sessionStorage.getItem('septlion_lang');} catch {}
  return initialPageLang(location.search, document.referrer, navigator.languages?.length ? navigator.languages : [navigator.language || ''], saved);
}
export function choosePageLang(lang: Lang) {
  try {sessionStorage.setItem('septlion_lang', lang);} catch {}
}
/** The locale for dates on the buyer pages, once they run in the browser. */
export const pageLocale = () => ({ar: 'ar', en: 'en-GB', fr: 'fr-FR'})[typeof window === 'undefined' ? 'ar' : pageLang()];

const ARABIC = /[\u0600-\u06FF]/;
const PORTS: Record<string, [string, string]> = {
  'بورتسودان': ['Port Sudan', 'Port-Soudan'], 'جدة': ['Jeddah', 'Djeddah'], 'الدمام': ['Dammam', 'Dammam'], 'الخرطوم': ['Khartoum', 'Khartoum'], 'كسلا': ['Kassala', 'Kassala'], 'عدن': ['Aden', 'Aden'],
  'الحديدة': ['Hodeidah', 'Hodeïda'], 'مومباسا': ['Mombasa', 'Mombasa'], 'دار السلام': ['Dar es Salaam', 'Dar es Salaam'], 'داكار': ['Dakar', 'Dakar'], 'أبيدجان': ['Abidjan', 'Abidjan'], 'لاغوس': ['Lagos', 'Lagos'], 'العقبة': ['Aqaba', 'Aqaba'],
};
const UNITS: Record<string, [string, string, string, string]> = {
  'حاوية': ['container', 'containers', 'conteneur', 'conteneurs'], 'طن': ['ton', 'tons', 'tonne', 'tonnes'], 'كجم': ['kg', 'kg', 'kg', 'kg'], 'لتر': ['L', 'L', 'L', 'L'], 'شوال': ['sack', 'sacks', 'sac', 'sacs'],
};
UNITS['حاويات'] = UNITS['حاوية'];
/** Turns a text of the buyer pages into English or French. A visitor's own words stay as typed. */
export function pageTranslator(lang: 'en' | 'fr'): (text: string) => string {
  const fr = lang === 'fr', words = new Map(PAGE_WORDS.map(([ar, en, french]) => [ar, fr ? french : en]));
  for (const [ar, [en, french]] of Object.entries(PORTS)) words.set(ar, fr ? french : en);
  for (const [, region, ar] of DIAL) if (!words.has(ar)) words.set(ar, countryName(region, ar, lang));
  const unit = (n: string, u: string) => UNITS[u][(fr ? 2 : 0) + (Number(n) === 1 ? 0 : 1)];
  const rules: [RegExp, (m: RegExpExecArray) => string][] = [
    [/^([\d.,]+) (حاويات|حاوية|طن|كجم|لتر|شوال)$/, m => m[1] + ' ' + unit(m[1], m[2])],
    [/^(حاويات|حاوية|طن|كجم|لتر|شوال)$/, m => unit('2', m[1])],
    [/^(نسخة|النسخة|بنود النسخة|الدفعة|البند) ([\d.]+)$/, m => core(m[1]) + ' ' + m[2]],
    [/^حُفظ تحديث الدفعة (\d+)\.$/, m => fr ? 'Livraison ' + m[1] + ' mise à jour.' : 'Delivery ' + m[1] + ' updated.'],
    [/^إعادة الإرسال بعد (\d+) ثانية$/, m => fr ? 'Renvoyer dans ' + m[1] + ' secondes' : 'Send again in ' + m[1] + ' seconds'],
    [/^راجعت نسخة (\d+) وأريد بدء محاكاة غير تجارية\.$/, m => fr ? 'J’ai lu la version ' + m[1] + ' et je veux commencer une simulation non commerciale.' : 'I have read version ' + m[1] + ' and want to start a non-commercial test.'],
    [/^راجعت بنود وشروط وصلاحية نسخة (\d+)، وأوافق على تثبيتها\.$/, m => fr ? 'J’ai lu les articles, les conditions et la validité de la version ' + m[1] + ', et je l’accepte.' : 'I have read the items, terms and validity of version ' + m[1] + ', and I accept it.'],
    [/^بدء المحاكاة للنسخة (\d+)$/, m => fr ? 'Commencer le test, version ' + m[1] : 'Start the test, version ' + m[1]],
    [/^قبول النسخة (\d+) وتثبيت الطلب$/, m => fr ? 'Accepter la version ' + m[1] + ' et commander' : 'Accept version ' + m[1] + ' and order'],
    [/^تسجيل: (.+)$/, m => (fr ? 'Enregistrer : ' : 'Record: ') + core(m[1])],
  ];
  const catalog = fr ? catalogFrench : catalogEnglish;
  function core(s: string): string {
    if (!ARABIC.test(s)) return s;
    const known = words.get(s); if (known !== undefined) return known;
    for (const [pattern, make] of rules) {const m = pattern.exec(s); if (m) return make(m);}
    for (const separator of [' · ', ' — ']) if (s.includes(separator)) return s.split(separator).map(core).join(separator);
    // A sign or a number beside a phrase: «متابعة الطلب ←», «متابعة الدفعات ·», «: SPT-1».
    const m = /^([^\u0600-\u06FF«]*)([\s\S]*?)([^\u0600-\u06FF».…؟:]*)$/.exec(s);
    if (m && (m[1] || m[3])) {const inner = core(m[2]); if (inner !== m[2]) return m[1] + inner + m[3];}
    return catalog(s);
  }
  return text => {
    if (!ARABIC.test(text)) return text;
    const [, before, body, after] = /^(\s*)([\s\S]*?)(\s*)$/.exec(text)!;
    return before + core(body.replace(/\s+/g, ' ').replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))) + after;
  };
}

const FLIP: Record<string, string> = {'←': '→', '→': '←', '‹': '›', '›': '‹'}, ATTRIBUTES = ['aria-label', 'placeholder', 'title', 'alt'];
/** Shows everything inside root in the visitor's language, now and whenever the page changes. */
function translateInside(root: HTMLElement, translate: (text: string) => string): () => void {
  const done = new WeakMap<Node, string>();
  const show = (text: string) => translate(text).replace(/[←→‹›]/g, a => FLIP[a]);
  const text = (node: Text) => {
    if (done.get(node) === node.data || node.parentElement?.closest('textarea,script,style')) return;
    const out = show(node.data); done.set(node, out); if (out !== node.data) node.data = out;
  };
  const attributes = (el: Element) => {for (const name of ATTRIBUTES) {const v = el.getAttribute(name); if (v && ARABIC.test(v)) {const out = translate(v); if (out !== v) el.setAttribute(name, out);}}};
  const walk = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) return text(node as Text);
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    attributes(node as Element); (node as Element).querySelectorAll('[aria-label],[placeholder],[title],[alt]').forEach(attributes);
    const all = document.createTreeWalker(node, NodeFilter.SHOW_TEXT); while (all.nextNode()) text(all.currentNode as Text);
  };
  const observer = new MutationObserver(list => {for (const m of list) if (m.type === 'childList') m.addedNodes.forEach(walk); else if (m.type === 'attributes') attributes(m.target as Element); else text(m.target as Text);});
  observer.observe(root, {childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRIBUTES});
  walk(root);
  return () => observer.disconnect();
}
const useBeforePaint = typeof window === 'undefined' ? useEffect : useLayoutEffect;
/** The visitor's language for a buyer page. The page itself is written in Arabic and translated in place. */
export function usePageLang(root: {current: HTMLElement | null}): Lang {
  const [lang, setLang] = useState<Lang>('ar');
  useBeforePaint(() => {setLang(pageLang());}, []);
  useBeforePaint(() => {
    document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    if (lang !== 'ar' && root.current) return translateInside(root.current, pageTranslator(lang));
  }, [lang, root]);
  return lang;
}
