// Puts the customer client into English while it runs. The client keeps its Arabic data (so a
// request reaches the team exactly as it does from /); only what the visitor sees changes.
// `translator` and `watchPage` are also written into the /en/ page as text, so they use nothing
// from outside themselves.

export function translator(words) {
  const AR = /[\u0600-\u06FF]/, own = k => Object.prototype.hasOwnProperty.call(words, k);
  const latin = s => s.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/٬/g, ',').replace(/٫/g, '.');
  const UNIT = {'حاويات': 'containers', 'حاوية': 'containers', 'شاحنات': 'trucks', 'شاحنة': 'trucks', 'طن': 'tons', 'كجم': 'kg', 'لتر': 'L', 'صنف': 'products', 'شوال': 'sacks', 'شوالاً': 'sacks', 'شوالًا': 'sacks', 'عبوة': 'bags', 'مجموعة': 'packs', 'شرنك': 'shrink packs', 'قدم': 'ft', 'قدماً': 'ft', 'قدمًا': 'ft', 'ثانية': 'seconds', 'دقائق': 'minutes', 'شهراً': 'months', 'أشهر': 'months'};
  const unit = (n, u) => n + ' ' + (n === '1' ? UNIT[u].replace(/s$/, '') : UNIT[u]);
  const units = Object.keys(UNIT).sort((a, b) => b.length - a.length).join('|');
  const re = (a, flags) => new RegExp(a.split('UNIT').join('(' + units + ')'), flags);
  const RULES = [
    [re('^([\\d,.–]+) UNIT$'), m => unit(m[1], m[2])],
    [re('^([\\d,.–]+) UNIT فأكثر$'), m => unit(m[1], m[2]) + ' or more'],
    [re('^([\\d,.]+) UNIT من تاريخ الإنتاج$'), m => unit(m[1], m[2]) + ' from production'],
    [re('^([\\d,.]+) UNIT \\(([\\d,.]+) UNIT\\)$'), m => unit(m[1], m[2]) + ' (' + unit(m[3], m[4]) + ')'],
    [/^نحو (.+)$/, (m, t) => 'about ' + t(m[1])],
    [/^([\d.,]+%?) فأكثر$/, m => 'min. ' + m[1]],
    [/^حتى ([\d.,]+%?)$/, m => 'max. ' + m[1]],
    [re('^من ([\\d.]+) إلى ([\\d.]+%?)(?: UNIT)?$'), m => m[1] + '–' + m[2] + (m[3] ? ' ' + UNIT[m[3]] : '')],
    [/^الشاحنة ≈ ([\d.]+) طن$/, m => 'a truck holds about ' + m[1] + ' tons'],
    [re('^UNIT \\(≈ ([\\d.]+) طن للشاحنة\\)$'), m => UNIT[m[1]] + ' (about ' + m[2] + ' tons each)'],
    [/^أضف (.+) لتصل إلى$/, (m, t) => 'Add ' + t(m[1]) + ' to reach'],
    [/^الشحن بحراً إلى (.+)، ثم بالشاحنات عبر جسر الملك حسين\.$/, (m, t) => 'By sea to ' + t(m[1]) + ', then by truck over the King Hussein Bridge.'],
    [/^الشحن بحراً إلى (.+)، ثم بالشاحنات عبر (.+?) إلى (.+)\.$/, (m, t) => 'By sea to ' + t(m[1]) + ', then by truck through ' + t(m[2]) + ' to ' + t(m[3]) + '.'],
    [/^الشحن بحراً إلى (.+)، ثم بالشاحنات إلى (.+)\.$/, (m, t) => 'By sea to ' + t(m[1]) + ', then by truck to ' + t(m[2]) + '.'],
    [/^براً عبر (.+)$/, (m, t) => 'By road via ' + t(m[1])],
    [/^عبر (.+)$/, (m, t) => 'via ' + t(m[1])],
    [/^استخدام «(.+)» كوجهة$/, m => 'Use "' + m[1] + '" as the destination'],
    [/^هل تقصد «(.+)»؟$/, (m, t) => 'Did you mean "' + t(m[1]) + '"?'],
    [/^لا توجد نتائج مطابقة لـ «(.+)»\.$/, m => 'No results for "' + m[1] + '".'],
    [/^عرض كل النتائج (\(\d+\))$/, m => 'Show all results ' + m[1]],
    [/^بحث: (.+) ×$/, (m, t) => 'Search: ' + t(m[1]) + ' ×'],
    [/^ترتيب: (.+) ×$/, (m, t) => 'Sort: ' + t(m[1]) + ' ×'],
    [/^صورة (\d+)$/, m => 'picture ' + m[1]],
    [/^صورة (\d+) من (\d+)$/, m => 'Picture ' + m[1] + ' of ' + m[2]],
    [/^تكبير صور (.+)$/, (m, t) => 'Enlarge pictures of ' + t(m[1])],
    [/^صور (.+)$/, (m, t) => 'Pictures of ' + t(m[1])],
    [/^عرض (.+) بالتفصيل$/, (m, t) => 'See ' + t(m[1]) + ' in detail'],
    [/^إعادة الإرسال بعد (\d+) ثانية$/, m => 'Send again in ' + m[1] + ' seconds'],
    [/^الرقم ناقص: (\d+)(?: إلى (\d+))? أرقام بعد (\+\d+)\.$/, m => 'The number is too short: ' + m[1] + (m[2] ? ' to ' + m[2] : '') + ' digits after ' + m[3] + '.'],
    [/^الرقم أطول من المعتاد لـ(.+)\. تأكد منه\.$/, (m, t) => 'The number is longer than usual for ' + t(m[1]) + '. Please check it.'],
    [/^تم استلام طلبك — رقم الطلب (.+)$/, m => 'We have your request. Number: ' + m[1]],
    [/^حاوية (.+)$/, (m, t) => t(m[1]) + ' container'],
    [/^الدفع (.+)$/, (m, t) => 'Payment ' + t(m[1])],
    [/^(أقل طلب|رقم الطلب) (.+)$/, (m, t) => t(m[1]) + ' ' + t(m[2])],
    [/^(.+) من ZOLLANA، (.+)\. أقل طلب (.+)، و(.+)\.$/, (m, t) => t(m[1]) + ' from ZOLLANA. ' + t(m[2]) + '. Minimum order ' + t(m[3]) + '.'],
    [/^(.+) (\d[\d.×، ]*كجم)$/, (m, t) => t(m[1]) + ' ' + t(m[2])],
    [/^([\d.]+) × ([\d.]+) كجم$/, m => m[1] + ' × ' + m[2] + ' kg'],
    [/^(البروتين|بروتين|رطوبة|رماد|جلوتين رطب|امتصاص ماء|استخراج|صلاحية|منشأ|الألياف|اللون|النعومة|ثبات العجين|رقم السقوط|شرنك) (.+)$/, (m, t) => (m[1] === 'شرنك' ? 'Shrink pack' : t(m[1])) + ' ' + t(m[2])],
  ];
  const SPLIT = ['\n', ' · ', ' — ', ': ', '، ', ' أو '];
  const cache = new Map();
  function core(s) {
    if (!AR.test(s)) return s;
    if (own(s)) return words[s];
    for (const [r, f] of RULES) { const m = r.exec(s); if (m) { const out = f(m, tr); if (!AR.test(out) || /«|"/.test(out)) return out; } }
    for (const sep of SPLIT) if (s.includes(sep)) {
      const out = s.split(sep).map(tr).join(sep === '، ' ? ', ' : sep === ' أو ' ? ' or ' : sep);
      if (!AR.test(out)) return out;
      if (sep === '\n' || sep === ': ') return out; // a visitor's own words after a label stay as typed
    }
    // A flag, arrow or number stuck to a phrase: translate what is inside.
    const m = /^([^\u0600-\u06FF«]*)([\s\S]*?)([^\u0600-\u06FF»]*)$/.exec(s);
    if (m && (m[1] || m[3])) { const out = tr(m[2]); if (!AR.test(out)) return m[1] + out + m[3]; }
    return s;
  }
  function tr(text) {
    const s = String(text == null ? '' : text);
    if (!AR.test(s)) return s;
    if (cache.has(s)) return cache.get(s);
    const [, a, body, z] = /^(\s*)([\s\S]*?)(\s*)$/.exec(s), out = a + core(latin(body)) + z;
    if (cache.size > 3000) cache.clear();
    cache.set(s, out);
    return out;
  }
  return tr;
}

/** Translates everything already on the page and everything the client adds later, before it is painted. */
export function watchPage(tr, doc) {
  const ATTRS = ['aria-label', 'placeholder', 'title', 'alt'], FLIP = {'←': '→', '→': '←', '‹': '›', '›': '‹'}, SKIP = /^(SCRIPT|STYLE|TEXTAREA)$/;
  const done = new WeakMap();
  const text = n => {
    if (done.get(n) === n.data || (n.parentNode && SKIP.test(n.parentNode.nodeName))) return;
    const t = n.data.trim(), out = FLIP[t] ? n.data.replace(t, FLIP[t]) : tr(n.data);
    done.set(n, out);
    if (out !== n.data) n.data = out;
  };
  const attrs = el => { for (const a of ATTRS) { const v = el.getAttribute(a); if (v) { const out = tr(v); if (out !== v) el.setAttribute(a, out); } } };
  const walk = root => {
    if (root.nodeType === 3) return text(root);
    if (root.nodeType !== 1) return;
    attrs(root); root.querySelectorAll('[aria-label],[placeholder],[title],[alt]').forEach(attrs);
    const w = doc.createTreeWalker(root, 4); while (w.nextNode()) text(w.currentNode);
  };
  new doc.defaultView.MutationObserver(list => list.forEach(m => m.type === 'childList' ? m.addedNodes.forEach(walk) : m.type === 'attributes' ? attrs(m.target) : text(m.target)))
    .observe(doc.documentElement, {childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS});
  walk(doc.body);
}
