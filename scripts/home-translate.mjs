// Puts the customer client into English or French while it runs. The client keeps its Arabic data (so a
// request reaches the team exactly as it does from /); only what the visitor sees changes.
// These functions are also written into the /en/ and /fr/ pages as text, so they use nothing
// from outside themselves.

export function englishGrammar({re, key}) {
  const NAME = {container: 'containers', truck: 'trucks', ton: 'tonnes', product: 'products', sack: 'sacks', bag: 'bags', pack: 'packs', shrink: 'shrink packs', second: 'seconds', minute: 'minutes', month: 'months'};
  const many = u => NAME[key(u)] || key(u), unit = (n, u) => n + ' ' + (n === '1' ? many(u).replace(/s$/, '') : many(u));
  const RULES = [
    // The product card's narrow cells and its minimum order line, in the trade's short form.
    [/^بروتين ([\d.]+)% فأكثر$/, m => 'Protein ≥' + m[1] + '%'],
    [/^أقل طلب: حاوية (\d+) قدماً \(حتى ([\d.]+) طن · (.+)\)$/, (m, t) => 'MOQ: ' + m[1] + ' ft container (up to ' + m[2] + ' t · ' + t(m[3]).replace('shrink packs', 'packs') + ')'],
    [re('^([\\d,.–]+) UNIT$'), m => unit(m[1], m[2])],
    [re('^([\\d,.–]+) UNIT فأكثر$'), m => unit(m[1], m[2]) + ' or more'],
    [re('^([\\d,.]+) UNIT من تاريخ الإنتاج$'), m => unit(m[1], m[2]) + ' from production'],
    [re('^([\\d,.]+) UNIT \\(([\\d,.]+) UNIT\\)$'), m => unit(m[1], m[2]) + ' (' + unit(m[3], m[4]) + ')'],
    [/^نحو (.+)$/, (m, t) => 'about ' + t(m[1])],
    [/^([\d.,]+%?) فأكثر$/, m => 'min. ' + m[1]],
    [/^حتى ([\d.,]+%?)$/, m => 'max. ' + m[1]],
    [/^حتى ([\d.]+) طن$/, m => 'up to ' + m[1] + ' tonnes'],
    [re('^حتى ([\\d.,]+) UNIT$'), m => 'up to ' + unit(m[1], m[2])],
    [re('^من ([\\d.]+) إلى ([\\d.]+%?)(?: UNIT)?$'), m => m[1] + '–' + m[2] + (m[3] ? ' ' + many(m[3]) : '')],
    [/^الشاحنة نحو ([\d.]+) طن$/, m => 'a truck holds about ' + m[1] + ' tonnes'],
    [/^الحاوية ([\d.]+) طن$/, m => m[1] + ' tonnes per container'],
    [/^التسليم في (.+)، على شاحنتك$/, (m, t) => 'At the ' + t(m[1]) + ', on your truck'],
    [/^نحمّل على شاحنتك في (.+) وننهي تخليص التصدير، والنقل وتخليص الاستيراد عليك$/, (m, t) => 'We load your truck in ' + t(m[1]) + ' and clear the export; transport and import clearance are yours'],
    [/^نسلّم على السفينة في (.+)، والشحن البحري والتأمين عليك$/, (m, t) => 'We load the ship in ' + t(m[1]) + '; sea freight and insurance are yours'],
    [re('^UNIT \\(نحو ([\\d.]+) طن للشاحنة\\)$'), m => many(m[1]) + ' (about ' + m[2] + ' tonnes each)'],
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
  return {RULES, and: ', ', or: ' or ', colon: ': '};
}

export function frenchGrammar({re, key}) {
  const NAME = {container: 'conteneurs', truck: 'camions', ton: 'tonnes', product: 'produits', sack: 'sacs', bag: 'sachets', pack: 'packs', shrink: 'packs', ft: 'pieds', second: 'secondes', minute: 'minutes', month: 'mois'};
  const dec = n => n.replace(/(\d)\.(\d)/g, '$1,$2'), num = n => dec(n.replace(/(\d),(?=\d{3})/g, '$1\u202f')).replace(/%/, '\u00a0%');
  const many = u => NAME[key(u)] || key(u), unit = (n, u) => num(n) + '\u00a0' + (n === '1' ? many(u).replace(/s$/, u === 'شهراً' ? 's' : '') : many(u));
  const RULES = [
    // The product card's narrow cells and its minimum order line, in the trade's short form.
    [/^بروتين ([\d.]+)% فأكثر$/, m => 'Prot. ≥ ' + num(m[1] + '%')],
    [/^منشأ مصر$/, () => 'Orig. Égypte'],
    [/^أقل طلب: حاوية (\d+) قدماً \(حتى ([\d.]+) طن · (.+)\)$/, (m, t) => 'Min. : conteneur ' + m[1] + '\u2032 (max. ' + num(m[2]) + ' t · ' + t(m[3]) + ')'],
    [re('^([\\d,.–]+) UNIT$'), m => unit(m[1], m[2])],
    [re('^([\\d,.–]+) UNIT فأكثر$'), m => unit(m[1], m[2]) + ' ou plus'],
    [re('^([\\d,.]+) UNIT من تاريخ الإنتاج$'), m => unit(m[1], m[2]) + ' à partir de la production'],
    [re('^([\\d,.]+) UNIT \\(([\\d,.]+) UNIT\\)$'), m => unit(m[1], m[2]) + ' (' + unit(m[3], m[4]) + ')'],
    [/^نحو (.+)$/, (m, t) => 'environ ' + t(m[1])],
    [re('^حتى ([\\d.,]+) UNIT$'), m => 'jusqu’à ' + unit(m[1], m[2])],
    [/^([\d.,]+%?) فأكثر$/, m => 'min. ' + num(m[1])],
    [/^حتى ([\d.,]+%?)$/, m => 'max. ' + num(m[1])],
    [/^حتى ([\d.]+) طن$/, m => 'jusqu’à ' + num(m[1]) + ' tonnes'],
    [re('^من ([\\d.]+) إلى ([\\d.]+%?)(?: UNIT)?$'), m => num(m[1]) + '–' + num(m[2]) + (m[3] ? ' ' + many(m[3]) : '')],
    [/^الشاحنة نحو ([\d.]+) طن$/, m => 'un camion porte environ ' + num(m[1]) + ' tonnes'],
    [/^الحاوية ([\d.]+) طن$/, m => num(m[1]) + ' tonnes par conteneur'],
    [/^التسليم في (.+)، على شاحنتك$/, (m, t) => 'Départ ' + t(m[1]) + ', sur votre camion'],
    [/^نحمّل على شاحنتك في (.+) وننهي تخليص التصدير، والنقل وتخليص الاستيراد عليك$/, (m, t) => 'Nous chargeons votre camion (' + t(m[1]) + ') et dédouanons l’export\u00a0; transport et import à votre charge'],
    [/^نسلّم على السفينة في (.+)، والشحن البحري والتأمين عليك$/, (m, t) => 'Nous chargeons le navire (' + t(m[1]) + ')\u00a0; fret maritime et assurance à votre charge'],
    [re('^UNIT \\(نحو ([\\d.]+) طن للشاحنة\\)$'), m => many(m[1]) + ' (environ ' + num(m[2]) + ' tonnes chacun)'],
    [/^أضف (.+) لتصل إلى$/, (m, t) => 'Ajoutez ' + t(m[1]) + ' pour atteindre'],
    [/^الشحن بحراً إلى (.+)، ثم بالشاحنات عبر جسر الملك حسين\.$/, (m, t) => 'Par mer (' + t(m[1]) + '), puis par camion via le pont du Roi Hussein.'],
    [/^الشحن بحراً إلى (.+)، ثم بالشاحنات عبر (.+?) إلى (.+)\.$/, (m, t) => 'Par mer (' + t(m[1]) + '), puis par camion via ' + t(m[2]) + ' (' + t(m[3]) + ').'],
    [/^الشحن بحراً إلى (.+)، ثم بالشاحنات إلى (.+)\.$/, (m, t) => 'Par mer (' + t(m[1]) + '), puis par camion (' + t(m[2]) + ').'],
    [/^براً عبر (.+)$/, (m, t) => 'Par route via ' + t(m[1])],
    [/^عبر (.+)$/, (m, t) => 'via ' + t(m[1])],
    [/^استخدام «(.+)» كوجهة$/, m => 'Utiliser « ' + m[1] + ' » comme destination'],
    [/^هل تقصد «(.+)»؟$/, (m, t) => 'Vouliez-vous dire « ' + t(m[1]) + ' » ?'],
    [/^لا توجد نتائج مطابقة لـ «(.+)»\.$/, m => 'Aucun résultat pour « ' + m[1] + ' ».'],
    [/^عرض كل النتائج (\(\d+\))$/, m => 'Voir tous les résultats ' + m[1]],
    [/^بحث: (.+) ×$/, (m, t) => 'Recherche : ' + t(m[1]) + ' ×'],
    [/^ترتيب: (.+) ×$/, (m, t) => 'Tri : ' + t(m[1]) + ' ×'],
    [/^صورة (\d+)$/, m => 'photo ' + m[1]],
    [/^صورة (\d+) من (\d+)$/, m => 'Photo ' + m[1] + ' sur ' + m[2]],
    [/^تكبير صور (.+)$/, (m, t) => 'Agrandir les photos : ' + t(m[1])],
    [/^صور (.+)$/, (m, t) => 'Photos : ' + t(m[1])],
    [/^عرض (.+) بالتفصيل$/, (m, t) => 'Voir ' + t(m[1]) + ' en détail'],
    [/^إعادة الإرسال بعد (\d+) ثانية$/, m => 'Renvoyer dans ' + m[1] + ' secondes'],
    [/^الرقم ناقص: (\d+)(?: إلى (\d+))? أرقام بعد (\+\d+)\.$/, m => 'Le numéro est trop court : ' + m[1] + (m[2] ? ' à ' + m[2] : '') + ' chiffres après ' + m[3] + '.'],
    [/^الرقم أطول من المعتاد لـ(.+)\. تأكد منه\.$/, (m, t) => 'Le numéro est plus long que d’habitude (' + t(m[1]) + '). Vérifiez-le.'],
    [/^تم استلام طلبك — رقم الطلب (.+)$/, m => 'Nous avons votre demande. Numéro : ' + m[1]],
    [/^حاوية (.+)$/, (m, t) => 'conteneur de ' + t(m[1])],
    [/^الدفع (.+)$/, (m, t) => 'Paiement ' + t(m[1])],
    [/^(أقل طلب|رقم الطلب) (.+)$/, (m, t) => t(m[1]) + ' ' + t(m[2])],
    [/^(.+) من ZOLLANA، (.+)\. أقل طلب (.+)، و(.+)\.$/, (m, t) => t(m[1]) + ' de ZOLLANA. ' + t(m[2]) + '. Commande minimale : ' + t(m[3]) + '.'],
    [/^(.+) (\d[\d.×، ]*كجم)$/, (m, t) => t(m[1]) + ' ' + t(m[2])],
    [/^([\d.]+) × ([\d.]+) كجم$/, m => m[1] + ' × ' + m[2] + ' kg'],
    [/^(البروتين|بروتين|رطوبة|رماد|جلوتين رطب|امتصاص ماء|استخراج|صلاحية|منشأ|الألياف|اللون|النعومة|ثبات العجين|رقم السقوط|شرنك) (.+)$/, (m, t) => (m[1] === 'شرنك' ? 'Pack' : t(m[1])) + ' ' + t(m[2])],
  ];
  return {RULES, and: ', ', or: ' ou ', colon: ' : '};
}

export function translator(words, grammar) {
  const AR = /[\u0600-\u06FF]/, own = k => Object.prototype.hasOwnProperty.call(words, k);
  const latin = s => s.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/٬/g, ',').replace(/٫/g, '.');
  // The client's unit words, and patterns with UNIT standing for any of them.
  const UNITS = {'حاويات': 'container', 'حاوية': 'container', 'شاحنات': 'truck', 'شاحنة': 'truck', 'طن': 'ton', 'كجم': 'kg', 'لتر': 'L', 'صنف': 'product', 'شوال': 'sack', 'شوالاً': 'sack', 'شوالًا': 'sack', 'عبوة': 'bag', 'مجموعة': 'pack', 'شرنك': 'shrink', 'قدم': 'ft', 'قدماً': 'ft', 'قدمًا': 'ft', 'ثانية': 'second', 'دقائق': 'minute', 'شهراً': 'month', 'أشهر': 'month'};
  const alt = Object.keys(UNITS).sort((a, b) => b.length - a.length).join('|');
  const NUM = {re: a => new RegExp(a.split('UNIT').join('(' + alt + ')')), key: u => UNITS[u]};
  const {RULES, and, or, colon} = grammar(NUM);
  const SPLIT = ['\n', ' · ', ' — ', ': ', '، ', ' أو '], JOIN = {'، ': and, ' أو ': or, ': ': colon};
  const cache = new Map();
  function core(s) {
    if (!AR.test(s)) return s;
    if (own(s)) return words[s];
    for (const [r, f] of RULES) { const m = r.exec(s); if (m) { const out = f(m, tr); if (!AR.test(out) || /«|"/.test(out)) return out; } }
    for (const sep of SPLIT) if (s.includes(sep)) {
      const out = s.split(sep).map(tr).join(JOIN[sep] || sep);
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
