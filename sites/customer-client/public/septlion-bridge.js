/* SEPTLION bridge: the customer interface stays as it is, and every request it
   saves is also sent to the SEPTLION team. A buyer sends it with a name, company
   and WhatsApp number only (email optional), straight to the public intake
   (submit-demand-rfq); a buyer already signed in with a confirmed email keeps
   the platform path (trade-api).
   The pure helpers are exported for node tests; the UI part runs only in a browser. */
(function (root, factory) {
  'use strict';
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.SeptlionBridge = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (root) {
  'use strict';
  const SUPABASE_URL = 'https://jfbmxowdmfdzyoauqgwn.supabase.co';
  // Publishable (public) key, the same one the platform build ships to browsers.
  const SUPABASE_KEY = 'sb_publishable_u6QtC_XIPHKn08EuWosI4g_DL8DdgbD';
  const SESSION_KEY = 'septlion_session';
  const INCOTERMS = ['CIF', 'CFR', 'FOB'];
  // Land terms the quote sheet offers. A truck carries about 40 t to Sudan and Libya (founder, Dec 2026);
  // elsewhere the legal load differs, so the request counts trucks and the team confirms the tons.
  const LAND_TERMS = ['DAP', 'FCA'], TRUCK_TONS = 40, TRUCK_LOAD_KNOWN = ['السودان', 'ليبيا'];
  const landTerm = x => LAND_TERMS.includes(x.incoterm) ? x.incoterm : 'DAP';
  const landNote = (x, n) => 'الشحن: بري · ' + n + ' شاحنة' + (TRUCK_LOAD_KNOWN.includes(clean(x.dest)) ? ' (نحو ' + n * TRUCK_TONS + ' طن)' : ' (حمولة الشاحنة يحددها الفريق)') + ' · ' + landTerm(x) + landPlace(x);
  // DAP is one code for two offers, so the team reads which one: the crossing or the buyer's city, and its name.
  const landPlace = x => landTerm(x) !== 'DAP' ? '' : x.delivery === 'city' ? ' حتى مدينة المشتري' + (clean(x.place, 60) ? ': ' + clean(x.place, 60) : '') : x.delivery === 'border' ? ' حتى المعبر' + (clean(x.place, 60) ? ': ' + clean(x.place, 60) : '') : '';
  const SEA_NOTE = 'الشحن: بحري';

  // How buyers pay, as the founder approved it (26 Dec 2026); the catalog's older wording is shown as this.
  const PAYMENT_TEXT = 'اعتماد مستندي بكامل القيمة، أو تحويل بنكي: مقدّم عند التعاقد والباقي قبل الشحن، حسب العقد';

  const digits = v => String(v == null ? '' : v).replace(/[٠-٩۰-۹]/g, c => {
    const a = '٠١٢٣٤٥٦٧٨٩'.indexOf(c); return String(a < 0 ? '۰۱۲۳۴۵۶۷۸۹'.indexOf(c) : a);
  }).replace(/٫/g, '.').replace(/٬/g, ',');
  const clean = (v, max) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, max || 500);

  /** "LC — اعتماد مستندي" -> "L/C", "TT — تحويل بنكي" -> "T/T", anything else -> "OTHER". */
  function paymentCode(v) {
    const s = String(v || '').toUpperCase().replace(/[^A-Z]/g, '');
    if (s.startsWith('LC')) return 'L/C';
    if (s.startsWith('TT')) return 'T/T';
    return 'OTHER';
  }

  /** Reads "3 حاويات", "100 طن", "500 كجم", "2 FCL" into {amount, unit}; null when unclear. */
  function parseQuantity(text) {
    const t = digits(text).toLowerCase();
    const m = t.match(/(\d+(?:[.,]\d+)?)/);
    if (!m) return null;
    const amount = Number(m[1].replace(',', '.'));
    if (!Number.isFinite(amount) || amount <= 0 || amount > 1e9) return null;
    let unit = null;
    if (/حاوي|كونتين|fcl|container/.test(t)) unit = 'FCL';
    else if (/طن|ton|\bmt\b/.test(t)) unit = 'MT';
    else if (/كجم|كيلو|kg/.test(t)) unit = 'KG';
    if (!unit) return null;
    if (unit === 'FCL' && !Number.isInteger(amount)) return null;
    return { amount, unit };
  }

  /** Card id -> {productId, skuId}, filled from the team panel catalog by fromPlatform(). */
  const platformRefs = {};

  /** Catalog ids such as "asasi50" map to platform SKU "sku-asasi-50" of product "prod-zollana-asasi". */
  function catalogRef(productId) {
    if (platformRefs[productId]) return Object.assign({}, platformRefs[productId]);
    const m = String(productId || '').match(/^([a-z]+)(\d+)$/);
    return m ? { productId: 'prod-zollana-' + m[1], skuId: 'sku-' + m[1] + '-' + m[2] } : null;
  }

  // The language the buyer reads, so the team answers in it.
  const LANG_AR = { ar: 'العربية', en: 'الإنجليزية', fr: 'الفرنسية' };
  const langNote = extra => LANG_AR[extra.lang] ? 'لغة المشتري: ' + LANG_AR[extra.lang] : '';

  /** What the request still needs from the customer before it can be sent. */
  function missing(x) {
    if (x.kind === 'sku') return [];
    const need = [];
    if (!clean(x.destination)) need.push('destination');
    if (!parseQuantity(x.quantity)) need.push('quantity');
    need.push('incoterm', 'payment');
    return need;
  }

  /**
   * Builds the trade-api requirements.create input from a saved request (x),
   * the confirmed contact and any extra answers. Throws an Arabic message when
   * something required is absent.
   */
  function buildInput(x, contact, extra, catalog) {
    extra = extra || {};
    const buyer = {
      name: clean(contact.name, 120), company: clean(contact.company, 200),
      email: clean(contact.email, 254).toLowerCase(),
      whatsapp: digits(contact.whatsapp).replace(/[\s()-]/g, '').replace(/^\+/, '').replace(/^00/, ''),
    };
    if (!buyer.name) throw new Error('اكتب اسمك.');
    if (!buyer.company) throw new Error('اكتب اسم الشركة، أو اسمك إن لم تكن شركة.');
    // Email is needed only when the buyer proves ownership by email; a buyer who confirmed the
    // WhatsApp number by a code (contact.viaPhone) may leave it empty.
    if ((buyer.email || !contact.viaPhone) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(buyer.email)) throw new Error('اكتب بريدًا إلكترونيًا صحيحًا.');
    if (!/^[1-9]\d{7,14}$/.test(buyer.whatsapp)) throw new Error('اكتب رقم واتساب صحيحًا مع رمز الدولة.');
    const key = 'web-' + String(x.id || '').replace(/[^A-Za-z0-9-]/g, '') + '-' + (buyer.email ? buyer.email.replace(/[^a-z0-9]/g, '') : 'wa' + buyer.whatsapp).slice(0, 24);
    const base = { buyer, idempotencyKey: key.slice(0, 100), sourceContext: Object.assign({ channel: 'septlion.com', localId: x.id, buyer, language: LANG_AR[extra.lang] ? extra.lang : undefined }, contact.intakeReference ? { intakeReference: clean(contact.intakeReference, 40) } : {}) };
    if (x.kind === 'sku') {
      const n = Number(x.qty);
      if (!Number.isSafeInteger(n) || n < 1) throw new Error('حدد عدد الحاويات.');
      const destination = [clean(x.dest, 200), clean(x.port, 90)].filter(Boolean).join(' · ');
      if (!destination) throw new Error('حدد وجهة التسليم.');
      const land = x.mode === 'land';
      const input = Object.assign(base, {
        product: clean(x.title, 500), destination, quantity: n,
        // Country and port in their own fields: the port prices CIF/CFR, the country sets documents.
        deliveryCountry: clean(x.dest, 120) || null, deliveryPort: clean(x.port, 90) || null, unit: 'FCL', containerCount: n,
        incoterm: INCOTERMS.includes(x.incoterm) ? x.incoterm : 'CIF', paymentPreference: paymentCode(x.payment),
        packing: clean(x.description, 300) || null,
        knownFacts: { note: [SEA_NOTE, clean(x.note, 1000)].filter(Boolean).join(' · '), localProductId: x.productId || undefined },
      }, land ? {
        // By land: the platform counts tons, so the number of trucks is written in the note and kept
        // in the facts. The buyer's own term (DAP border / FCA mill) is the one that is saved.
        quantity: n * TRUCK_TONS, unit: 'MT', containerCount: null, incoterm: landTerm(x),
        knownFacts: { note: [landNote(x, n), clean(x.note, 1000)].filter(Boolean).join(' · '), localProductId: x.productId || undefined,
          shipping: { mode: 'land', trucks: n, term: landTerm(x), delivery: clean(x.delivery, 20) || undefined, place: clean(x.place, 60) || undefined, tonsConfirmed: TRUCK_LOAD_KNOWN.includes(clean(x.dest)) } },
      } : {});
      const ref = catalogRef(x.productId);
      const sku = ref && catalog && catalog.find(p => p.id === ref.productId && (p.skus || []).some(s => s.id === ref.skuId));
      if (sku) { input.catalogProductId = ref.productId; input.variants = [{ skuId: ref.skuId, containers: n }]; }
      return input;
    }
    const q = parseQuantity(x.quantity) || (extra.amount ? { amount: Number(digits(extra.amount)), unit: extra.unit } : null);
    if (!q || !Number.isFinite(q.amount) || q.amount <= 0 || !['FCL', 'MT', 'KG'].includes(q.unit)) throw new Error('حدد الكمية ووحدتها.');
    if (q.unit === 'FCL' && !Number.isInteger(q.amount)) throw new Error('عدد الحاويات يكون رقمًا صحيحًا.');
    const destination = clean(x.destination, 300) || clean(extra.destination, 300);
    if (!destination) throw new Error('حدد بلد أو مدينة التسليم.');
    if (!INCOTERMS.includes(extra.incoterm)) throw new Error('اختر شرط التسليم.');
    const product = clean(x.description, 500) || clean(x.title, 500);
    if (!product) throw new Error('صف المنتج الذي تحتاجه.');
    return Object.assign(base, {
      product, destination, quantity: q.amount, unit: q.unit, containerCount: q.unit === 'FCL' ? q.amount : null,
      incoterm: extra.incoterm, paymentPreference: paymentCode(extra.payment),
      knownFacts: { terms: clean(x.terms, 1000) || undefined, quantityText: clean(x.quantity, 200) || undefined },
    });
  }

  /**
   * Builds the public intake payload (submit-demand-rfq) from a saved request,
   * the contact and the extra answers. No email code: the WhatsApp number is
   * required, the email optional. Throws an Arabic message when something is absent.
   */
  function buildIntake(x, contact, extra) {
    extra = extra || {};
    const name = clean(contact.name, 120), company = clean(contact.company, 160);
    const email = clean(contact.email, 200).toLowerCase();
    const wa = digits(contact.whatsapp).replace(/[\s()-]/g, '').replace(/^\+/, '').replace(/^00/, '');
    if (!name) throw new Error('اكتب اسمك.');
    if (!company) throw new Error('اكتب اسم الشركة، أو اسمك إن لم تكن شركة.');
    if (!/^[1-9]\d{7,14}$/.test(wa)) throw new Error('اكتب رقم واتساب صحيحًا مع رمز الدولة.');
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) throw new Error('البريد غير صحيح. صحّحه أو اتركه فارغًا.');
    const base = { contactName: name, companyName: company, phone: '+' + wa, email: email || undefined, channel: 'customer_site' };
    const pay = { LC: 'اعتماد مستندي', TT: 'تحويل بنكي' }[String(extra.payment || x.payment || '').toUpperCase().slice(0, 2)] || '';
    if (x.kind === 'sku') {
      const n = Number(x.qty);
      if (!Number.isSafeInteger(n) || n < 1) throw new Error('حدد عدد الحاويات.');
      const country = clean(x.dest, 120);
      if (!country) throw new Error('حدد وجهة التسليم.');
      return Object.assign(base, {
        product: clean(x.title, 300), country, destinationPort: clean(x.port, 160) || undefined,
        quantity: x.mode === 'land' ? n + (n === 1 ? ' truck' : ' trucks') : n + ' FCL', packing: clean(x.description, 120) || undefined,
        incoterm: x.mode === 'land' ? landTerm(x) : INCOTERMS.includes(x.incoterm) ? x.incoterm : 'CIF',
        notes: [x.mode === 'land' ? landNote(x, n) : SEA_NOTE, pay && 'الدفع: ' + pay, clean(x.note, 1000), langNote(extra)].filter(Boolean).join(' · ') || undefined,
      });
    }
    const q = parseQuantity(x.quantity) || (extra.amount ? { amount: Number(digits(extra.amount)), unit: extra.unit } : null);
    if (!q || !Number.isFinite(q.amount) || q.amount <= 0 || !['FCL', 'MT', 'KG'].includes(q.unit)) throw new Error('حدد الكمية ووحدتها.');
    const country = clean(x.destination, 120) || clean(extra.destination, 120);
    if (!country) throw new Error('حدد بلد أو مدينة التسليم.');
    const product = clean(x.description, 300) || clean(x.title, 300);
    if (!product) throw new Error('صف المنتج الذي تحتاجه.');
    return Object.assign(base, {
      product, country, quantity: clean(x.quantity, 120) || (q.amount + ' ' + q.unit),
      incoterm: INCOTERMS.includes(extra.incoterm) ? extra.incoterm : undefined,
      notes: [pay && 'الدفع: ' + pay, clean(x.terms, 1000), langNote(extra)].filter(Boolean).join(' · ') || undefined,
    });
  }

  /* ------------------------------------------------------------ phone numbers */
  // [iso, dial code, Arabic name, national length min, max]: every country the quote sheet delivers
  // to, under the same name, then a few where buyers live. Sudan first: most buyers start there.
  // «بلد آخر» holds any other number whole, with its code.
  const COUNTRIES = [
    ['SD', '249', 'السودان', 9, 9], ['SA', '966', 'السعودية', 9, 9], ['EG', '20', 'مصر', 10, 10],
    ['AE', '971', 'الإمارات', 8, 9], ['QA', '974', 'قطر', 8, 8], ['KW', '965', 'الكويت', 8, 8],
    ['OM', '968', 'عُمان', 8, 8], ['BH', '973', 'البحرين', 8, 8], ['JO', '962', 'الأردن', 8, 9],
    ['IQ', '964', 'العراق', 10, 10], ['YE', '967', 'اليمن', 7, 9], ['SY', '963', 'سوريا', 8, 9],
    ['LB', '961', 'لبنان', 7, 8], ['PS', '970', 'فلسطين', 8, 9], ['TR', '90', 'تركيا', 10, 10],
    ['LY', '218', 'ليبيا', 9, 9], ['TN', '216', 'تونس', 8, 8], ['DZ', '213', 'الجزائر', 8, 9],
    ['MA', '212', 'المغرب', 9, 9], ['MR', '222', 'موريتانيا', 8, 8],
    ['TD', '235', 'تشاد', 8, 8], ['SS', '211', 'جنوب السودان', 9, 9], ['ET', '251', 'إثيوبيا', 9, 9],
    ['ER', '291', 'إريتريا', 7, 7], ['DJ', '253', 'جيبوتي', 8, 8], ['SO', '252', 'الصومال', 7, 9],
    ['KE', '254', 'كينيا', 9, 9], ['TZ', '255', 'تنزانيا', 9, 9], ['UG', '256', 'أوغندا', 9, 9],
    ['RW', '250', 'رواندا', 9, 9], ['BI', '257', 'بوروندي', 8, 8], ['KM', '269', 'جزر القمر', 7, 7],
    ['SC', '248', 'سيشل', 7, 7], ['MG', '261', 'مدغشقر', 9, 9], ['MU', '230', 'موريشيوس', 7, 8],
    ['NG', '234', 'نيجيريا', 10, 10], ['GH', '233', 'غانا', 9, 9], ['CI', '225', 'ساحل العاج', 10, 10],
    ['SN', '221', 'السنغال', 9, 9], ['GN', '224', 'غينيا', 8, 9], ['GW', '245', 'غينيا بيساو', 7, 9],
    ['GM', '220', 'غامبيا', 7, 7], ['SL', '232', 'سيراليون', 8, 8], ['LR', '231', 'ليبيريا', 7, 9],
    ['TG', '228', 'توغو', 8, 8], ['BJ', '229', 'بنين', 8, 10], ['ML', '223', 'مالي', 8, 8],
    ['BF', '226', 'بوركينا فاسو', 8, 8], ['NE', '227', 'النيجر', 8, 8], ['CV', '238', 'الرأس الأخضر', 7, 7],
    ['CM', '237', 'الكاميرون', 8, 9], ['CF', '236', 'أفريقيا الوسطى', 8, 8], ['GA', '241', 'الغابون', 7, 9],
    ['GQ', '240', 'غينيا الاستوائية', 9, 9], ['CG', '242', 'الكونغو', 9, 9], ['CD', '243', 'الكونغو الديمقراطية', 9, 9],
    ['ST', '239', 'ساو تومي وبرينسيب', 7, 7], ['AO', '244', 'أنغولا', 9, 9], ['ZA', '27', 'جنوب أفريقيا', 9, 9],
    ['NA', '264', 'ناميبيا', 8, 9], ['MZ', '258', 'موزمبيق', 9, 9], ['ZM', '260', 'زامبيا', 9, 9],
    ['ZW', '263', 'زيمبابوي', 9, 9], ['MW', '265', 'ملاوي', 7, 9], ['BW', '267', 'بوتسوانا', 7, 8],
    ['LS', '266', 'ليسوتو', 8, 8], ['SZ', '268', 'إسواتيني', 8, 8],
    ['GB', '44', 'بريطانيا', 10, 10], ['US', '1', 'أمريكا وكندا', 10, 10], ['MY', '60', 'ماليزيا', 9, 10],
    ['FR', '33', 'فرنسا', 9, 9], ['IN', '91', 'الهند', 10, 10], ['CN', '86', 'الصين', 11, 11],
    ['ZZ', '', 'بلد آخر', 8, 15],
  ];
  // National numbers that start with 0 also after the country code.
  const KEEPS_ZERO = ['CI', 'BJ', 'CG'];
  const local = (iso, d) => KEEPS_ZERO.includes(iso) ? d : d.replace(/^0+/, '');
  const countryOf = iso => COUNTRIES.find(c => c[0] === iso) || COUNTRIES[0];
  // Dial codes in the list never start with one another, so the first match is the country.
  const countryByCode = d => COUNTRIES.find(c => c[1] && d.startsWith(c[1]));
  /** The dial country of a delivery country («أوغندا»), or '' when it is not in the list. */
  const isoOf = name => (COUNTRIES.find(c => c[2] === clean(name)) || [''])[0];
  const flagOf = iso => iso === 'ZZ' ? '🌐' : String.fromCodePoint.apply(null, iso.split('').map(ch => 0x1F1E6 + ch.charCodeAt(0) - 65));
  const onlyDigits = v => digits(v).replace(/\D/g, '');

  /** "+966 50 123 4567" -> {iso:'SA', national:'501234567'}; a number without a code stays in the
   * default country, and one with a code outside the list stays whole under «بلد آخر». */
  function splitPhone(value, defaultIso) {
    const raw = digits(value).trim();
    let d = onlyDigits(raw);
    if (/^(\+|00)/.test(raw)) {
      if (raw.startsWith('00')) d = d.slice(2);
      const c = countryByCode(d);
      if (c) return { iso: c[0], national: local(c[0], d.slice(c[1].length)) };
      if (d) return { iso: 'ZZ', national: d };
    }
    const def = countryOf(defaultIso);
    // "249912345678" typed without "+": take the code off when what remains fits that country.
    const c = COUNTRIES.filter(k => k[1] && d.startsWith(k[1]) && d.length - k[1].length >= k[3] && d.length - k[1].length <= k[4])
      .sort((a, b) => (b[0] === def[0]) - (a[0] === def[0]))[0];
    if (c && d.length > def[4] && d[0] !== '0') return { iso: c[0], national: d.slice(c[1].length) };
    return { iso: def[0], national: local(def[0], d) };
  }
  /** Groups the national digits the way people read them: 912 345 678, 5012 3456, 100 123 4567. */
  function formatNational(national) {
    const d = onlyDigits(national);
    const g = d.length === 8 ? [4, 4] : d.length === 10 ? [3, 3, 4] : d.length === 7 ? [3, 4] : [3, 3, 3, 3, 3];
    const out = []; let i = 0;
    for (const n of g) { if (i >= d.length) break; out.push(d.slice(i, i + n)); i += n; }
    if (i < d.length) out.push(d.slice(i));
    return out.join(' ');
  }
  /** Empty string when the number is fine, otherwise a short Arabic hint. */
  function checkPhone(iso, national) {
    const c = countryOf(iso), n = local(c[0], onlyDigits(national));
    if (!n) return 'اكتب رقم واتساب.';
    if (iso === 'ZZ' && (n.length < c[3] || n.length > c[4])) return 'اكتب الرقم كاملًا مع رمز الدولة.';
    if (n.length < c[3]) return 'الرقم ناقص: ' + (c[3] === c[4] ? c[3] : c[3] + ' إلى ' + c[4]) + ' أرقام بعد +' + c[1] + '.';
    if (n.length > c[4]) return 'الرقم أطول من المعتاد لـ' + c[2] + '. تأكد منه.';
    return '';
  }
  /** "+249 912 345 678" from a country and the digits the customer typed. */
  function joinPhone(iso, national) {
    const c = countryOf(iso), n = local(c[0], onlyDigits(national));
    return !n ? '' : c[1] ? '+' + c[1] + ' ' + formatNational(n) : '+' + n;
  }

  /**
   * Turns the team panel catalog (trade-api catalog.public) into the home page catalog:
   * one card per SKU, with its photos, packing and container facts. The team panel is
   * the one place where products are added or changed; the home page only shows them.
   */
  function fromPlatform(items) {
    const sectors = [], products = [];
    (Array.isArray(items) ? items : []).forEach(prod => {
      if (!prod || !clean(prod.name) || !Array.isArray(prod.skus)) return;
      const sector = clean(prod.sector && prod.sector.name, 80) || 'عام';
      prod.skus.forEach(sku => {
        if (!sku || !sku.id) return;
        const spec = sku.specifications && typeof sku.specifications === 'object' ? sku.specifications : {};
        const sub = clean(spec.sub, 80) || sector;
        let sec = sectors.find(x => x.name === sector);
        if (!sec) { sec = { name: sector, subs: [] }; sectors.push(sec); }
        if (!sec.subs.includes(sub)) sec.subs.push(sub);
        const m = String(sku.id).match(/^sku-([a-z]+)-(\d+)$/);
        const id = m ? m[1] + m[2] : String(sku.id);
        platformRefs[id] = { productId: String(prod.id), skuId: String(sku.id) };
        const name = clean(prod.name, 160);
        const size = clean(spec.size, 60) || clean(String(sku.name || '').replace(name, ''), 60);
        const imgs = (Array.isArray(sku.media) ? sku.media : [])
          .filter(x => x && x.type === 'IMAGE' && /^https:\/\//.test(String(x.url || '')))
          .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0)).map(x => String(x.url));
        // "شوال منسوج 50 كجم" shows as packing "شوال منسوج" and size "50 كجم", so nothing repeats.
        const packing = clean(spec.packing, 120);
        const pack = size && packing.endsWith(' ' + size) ? packing.slice(0, -size.length - 1) : packing;
        // Before enlarging: what a panel of a Sudanese importer, a Gulf buyer, an Egyptian mill's
        // export manager and a B2B designer agreed a container buyer filters on: the grade
        // (protein, the one quality figure that differs between grades), origin, halal with the
        // food-safety certificate, the sack, the trade terms, advance payment (a deal-breaker
        // that must not surprise anyone later), and the minimum load in its own line.
        // Figures every grade shares (extraction, moisture) wait for the enlarged view.
        // Food-safety system certificates belong to the mill. They stay hidden until the team holds valid copies.
        const certs = clean(spec.certificates, 160).split(/\s*[·،,]\s*/).filter(c => c && !/FSSC|ISO|HACCP/i.test(c)).join(' · ');
        const firstCert = certs.split(/\s*[·،,]\s*/)[0];
        // f(icon, card label, card value, group, label and value in the enlarged list)
        const f = (ic, l, v, g, zl, zv) => ({ ic, l, v, g, zl, zv: zv == null ? v : zv });
        const val = (k, n) => clean(spec[k], n || 60);
        const card = [], more = [];
        // Packing and size apart, for the enlarged view only: the card already shows them as one unit.
        const zoomOnly = [];
        const zoomItem = x => Object.assign(x, { card: false });
        if (pack) zoomOnly.push(zoomItem(f('pack', 'التعبئة', pack, 's', 'التعبئة')));
        if (size) zoomOnly.push(zoomItem(f('size', 'الحجم', size, 's', 'الحجم')));
        // The grade: the one quality figure that tells this product's grades apart. The team
        // writes it per product ("بروتين 12%", "ICUMSA 45", "كسر 5%"); flour falls back to protein.
        if (val('grade', 24)) card.push(f('type', 'الدرجة', val('grade', 24), 'q', 'الدرجة'));
        else if (val('protein')) card.push(f('wheat', '', 'بروتين ' + val('protein'), 'q', 'البروتين', val('protein')));
        if (val('origin')) card.push(f('origin', 'المنشأ', 'منشأ ' + val('origin'), 'c', 'المنشأ', val('origin')));
        if (firstCert) card.push(Object.assign(f('brand', '', firstCert, 'c', 'الشهادات'), { zoom: certs === firstCert }));
        const unit = [pack.split(' ')[0], size].filter(Boolean).join(' ');
        if (unit) card.push(Object.assign(f('size', 'التعبئة', unit, 's', 'التعبئة'), { zoom: false }));
        // Tons per container, for the quote sheet's automatic tonnage: set by the team as
        // "tonsPerContainer", or worked out from the bags per container and the bag weight.
        const num = t => Number((String(t || '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).match(/\d+(?:\.\d+)?/) || [])[0]) || 0;
        const kgM = size.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).match(/(\d+(?:\.\d+)?)\s*(كجم|كغ|كيلو|kg)/i);
        // "2,200 شرنك (22,000 عبوة)": thousands commas removed, and the largest count is the single packs.
        const units = t => Math.max(0, ...(String(t || '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/(\d)[,٬](?=\d{3}\b)/g, '$1').match(/\d+(?:\.\d+)?/g) || []).map(Number));
        const tpc = num(spec.tonsPerContainer) || (units(spec.perContainer) && kgM ? Math.round(units(spec.perContainer) * Number(kgM[1])) / 1000 : 0);
        // The minimum load and its tonnage, then what it holds on a second line: "حاوية 20 قدماً · 22.5 طن" / "450 شوالاً".
        const perBox = val('perContainer', 120).replace(/^نحو\s+/, '');
        // It gets its own full line under the six facts, so it is never cut short.
        const UNIT_AR = { MT: 'طن', KG: 'كجم', FCL: 'حاوية' };
        const moq = Number(sku.minimumOrderQty) > 0 && UNIT_AR[sku.unit] ? sku.minimumOrderQty + ' ' + UNIT_AR[sku.unit] : '';
        const wide = !val('container') && moq ? [Object.assign(f('box', 'أقل طلب', 'أقل طلب: ' + moq, 's', 'أقل طلب', moq), { wide: true })] : val('container') ? [Object.assign(f('box', 'أقل طلب', 'أقل طلب: ' + ['حاوية ' + val('container'), tpc ? 'حتى ' + +tpc.toFixed(1) + ' طن' : ''].filter(Boolean).join(' · ') + (perBox ? '\n' + perBox : ''), 's', 'أقل طلب', 'حاوية ' + val('container')), { wide: true })] : [];
        // The card shows only the trade terms ("FOB أو CIF"); the enlarged view shows them in full.
        const terms = [...new Set(val('delivery', 80).toUpperCase().match(/\b(EXW|FCA|FOB|CFR|CIF|CPT|CIP|DAP|DPU|DDP)\b/g) || [])];
        // The same three sea terms as the quotation sheet and the country pages.
        if (terms.includes('FOB') && terms.includes('CIF') && !terms.includes('CFR')) terms.push('CFR');
        // Sea and land terms together read "بحر أو بر" on the card.
        const seaLand = terms.includes('DAP') && terms.some(x => x !== 'DAP');
        if (val('delivery', 80)) card.push(f('ship', 'التسليم', seaLand ? 'بحر أو بر' : terms.length > 2 ? terms.join(' · ') : terms.length ? terms.join(' أو ') : val('delivery', 80), 's', 'التسليم', val('delivery', 80)));
        // Full payment before shipping (advance transfer or a letter of credit, as Egypt requires)
        // shows as "LC أو تحويل"; other short terms show as they are, longer ones when enlarged.
        const payFull = /قبل الشحن/.test(val('payment', 120)) ? PAYMENT_TEXT : val('payment', 120), payShort = payFull === PAYMENT_TEXT ? 'LC أو تحويل' : payFull;
        if (payShort && payShort.length <= 11) card.push(f('cash', 'الدفع', payFull === PAYMENT_TEXT ? payShort : 'الدفع ' + payShort, 's', 'الدفع', payFull));
        if (val('type', 120)) more.push(f('type', 'النوع', val('type', 120), 'q', 'النوع'));
        if (val('gluten')) more.push(f('dot', '', 'جلوتين رطب ' + val('gluten'), 'q', 'الجلوتين الرطب', val('gluten')));
        if (val('ash')) more.push(f('dot', '', 'رماد ' + val('ash'), 'q', 'الرماد', val('ash')));
        if (val('absorption')) more.push(f('dot', '', 'امتصاص ماء ' + val('absorption'), 'q', 'امتصاص الماء', val('absorption')));
        if (val('extraction')) more.push(f('type', '', 'استخراج ' + val('extraction'), 'q', 'نسبة الاستخراج', val('extraction')));
        if (val('moisture')) more.push(f('color', '', 'رطوبة ' + val('moisture'), 'q', 'الرطوبة', val('moisture')));
        if (val('shelfLife')) more.push(f('shelf', '', 'صلاحية ' + val('shelfLife'), 'q', 'الصلاحية', val('shelfLife')));
        // Shown in the card's minimum-load line already, so listed apart only when enlarged.
        const perItem = val('perContainer', 120) ? f('moq', 'في الحاوية', val('perContainer', 120), 's', 'في الحاوية') : null;
        if (perItem) (wide.length ? wide : more).push(wide.length ? zoomItem(perItem) : perItem);
        if (val('payment', 120) && !(payShort && payShort.length <= 11)) more.push(f('dot', 'الدفع', payFull, 's', 'الدفع'));
        if (certs && certs !== firstCert) more.push(f('grade', 'الشهادات', certs, 'c', 'الشهادات'));
        if (val('documents', 200)) more.push(f('dot', 'المستندات', val('documents', 200), 'c', 'المستندات'));
        if (val('brand')) more.push(f('brand', 'العلامة', val('brand'), 'c', 'العلامة'));
        // Any other product's own specs, written with Arabic names ("الاستقطاب": "99.8%"), show
        // in the enlarged quality list, so a new product needs no code change.
        Object.keys(spec).filter(k => /[\u0600-\u06FF]/.test(k) && typeof spec[k] !== 'object')
          .forEach(k => { const v = clean(spec[k], 80), l = clean(k, 40); if (v && l) more.push(f('dot', '', l + ' ' + v, 'q', l, v)); });
        // Not confirmed by the mill yet: say what the quotation will settle, instead of padding the
        // card with long document names or with figures nobody has confirmed.
        if (val('availability', 24)) for (const l of ['المواصفة', 'التوفر']) if (card.length < 6) card.push(Object.assign(f('grade', l, l + ' في العرض', 'q', l, 'في العرض'), { zoom: true }));
        // The card shows at most six; pad it from the details so it never looks empty.
        while (card.length < 6 && more.length) card.push(more.shift());
        const fields = card.concat(wide, more, zoomOnly);
        // Where the goods leave from: the quote sheet names it in the delivery terms, and offers trucks only from Egypt.
        const from = clean(spec.exportCountry, 40) || clean(spec.origin, 40) || 'مصر', loadAt = clean(spec.loadingPlace, 40) || 'المصنع';
        products.push({
          id, group: String(prod.id), sku: clean(sku.skuCode, 60) || undefined, sector, sub, name,
          type: clean(spec.type, 120), brand: clean(spec.brand, 60), pack, size,
          art: spec.art === 'bottle' ? 'bottle' : 'sack', short: clean(spec.short, 40), tag: clean(spec.tag, 40),
          kw: [clean(prod.description, 600), clean(sku.name, 160)].filter(Boolean).join(' '), imgs, fields, tpc, from, loadAt,
          // "حسب الطلب": the mill has not confirmed this one yet, so the card says so on the photo.
          avail: clean(spec.availability, 24), shrinkFirst: spec.firstPhoto === 'شرنك',
        });
      });
    });
    return { version: 'platform', sectors, products };
  }

  const api = { parseQuantity, paymentCode, catalogRef, missing, buildInput, buildIntake, splitPhone, formatNational, checkPhone, joinPhone, isoOf, COUNTRIES, fromPlatform };
  if (typeof document === 'undefined') return api;

  /* ------------------------------------------------------------------ browser */
  const $ = s => document.querySelector(s);
  // The page exposes its sheet, toast and storage helpers as window.SeptlionPage.
  const page = () => root.SeptlionPage || {};
  // Reply promise shown to the buyer (expert council; founder's choice), and the official
  // WhatsApp Business number (empty until the founder gives it: the button stays hidden).
  const REPLY_TIME = 'خلال 4 ساعات عمل', QUOTE_TIME = 'خلال يوم عمل', WORK_HOURS = 'السبت–الخميس', OFFICIAL_WA = '249123667159';
  // WhatsApp code after sending stays off until Septlion's WhatsApp Business number can confirm buyers (no paid codes).
  const PHONE_CODE = false;
  // Google 'continue as …' fills the optional email in one tap. Empty until Septlion's Google Cloud Client ID is set; then it turns on by itself.
  const GOOGLE_CLIENT_ID = '';
  const escH = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const headers = token => Object.assign({ 'Content-Type': 'application/json', apikey: SUPABASE_KEY }, token ? { Authorization: 'Bearer ' + token } : {});
  const body = async r => { try { return await r.json(); } catch (e) { return null; } };
  // Show the server's own message only when it is written for customers (Arabic).
  const errText = (b, fallback) => b && typeof b.error === 'string' && /[\u0600-\u06FF]/.test(b.error) ? b.error : fallback;
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem(k) || 'null') || d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } },
  };

  function saveSession(s) {
    const expires_at = s.expires_at || (s.expires_in ? Math.floor(Date.now() / 1000) + s.expires_in : undefined);
    const prev = store.get(SESSION_KEY, null);
    store.set(SESSION_KEY, Object.assign({}, s, { expires_at, session_key: (prev && prev.session_key) || (root.crypto && crypto.randomUUID ? crypto.randomUUID() : String(Date.now())) }));
    try { localStorage.setItem('septlion_access', s.access_token); localStorage.setItem('septlion_refresh', s.refresh_token); } catch (e) { /* ignore */ }
  }
  async function currentSession() {
    const s = store.get(SESSION_KEY, null);
    if (!s || !s.refresh_token) return null;
    if (s.access_token && s.expires_at && s.expires_at > Date.now() / 1000 + 60) return s;
    const r = await fetch(SUPABASE_URL + '/auth/v1/token?grant_type=refresh_token', { method: 'POST', headers: headers(), body: JSON.stringify({ refresh_token: s.refresh_token }) });
    const b = await body(r);
    if (!r.ok || !b || !b.access_token) return null;
    saveSession(b); return store.get(SESSION_KEY, null);
  }
  async function confirmedEmailOf(session) {
    if (!session) return null;
    const r = await fetch(SUPABASE_URL + '/auth/v1/user', { headers: headers(session.access_token) });
    const u = await body(r);
    return r.ok && u && u.email && u.email_confirmed_at ? String(u.email).toLowerCase() : null;
  }
  async function sendCode(email) {
    const r = await fetch(SUPABASE_URL + '/auth/v1/otp', { method: 'POST', headers: headers(), body: JSON.stringify({ email, create_user: true }) });
    if (!r.ok) throw new Error(r.status === 429 ? 'طلبت رموزًا كثيرة. انتظر دقيقة ثم أعد المحاولة.' : 'تعذر إرسال الرمز إلى بريدك. تأكد من العنوان وحاول مجددًا.');
  }
  async function verifyCode(email, code) {
    const r = await fetch(SUPABASE_URL + '/auth/v1/verify', { method: 'POST', headers: headers(), body: JSON.stringify({ email, token: code, type: 'email' }) });
    const b = await body(r);
    if (!r.ok || !b || !b.access_token) throw new Error('الرمز غير صحيح أو انتهت صلاحيته.');
    saveSession(b); return b;
  }
  // WhatsApp code sign-in (Supabase Auth phone OTP, channel whatsapp): the same flow the platform
  // uses. The server trusts only the number Auth confirmed (trade-api phone-input.ts).
  const e164 = w => '+' + digits(w).replace(/[\s()+-]/g, '').replace(/^00/, '');
  async function sendPhoneCode(phone) {
    const r = await fetch(SUPABASE_URL + '/auth/v1/otp', { method: 'POST', headers: headers(), body: JSON.stringify({ phone, channel: 'whatsapp', create_user: true }) });
    if (!r.ok) throw new Error(r.status === 429 ? 'طلبت رموزًا كثيرة. انتظر دقيقة ثم أعد المحاولة.' : 'تعذر إرسال الرمز على واتساب الآن. طلبك وصلنا، وسنتابع معك على واتساب.');
  }
  async function verifyPhoneCode(phone, code) {
    const r = await fetch(SUPABASE_URL + '/auth/v1/verify', { method: 'POST', headers: headers(), body: JSON.stringify({ phone, token: code, type: 'sms' }) });
    const b = await body(r), u = b && b.user;
    if (!r.ok || !b || !b.access_token) throw new Error('الرمز غير صحيح أو انتهت صلاحيته.');
    if (!u || !u.phone_confirmed_at || digits(u.phone).replace(/^\+/, '') !== phone.slice(1)) throw new Error('لم نتمكن من تأكيد الرقم. أعد المحاولة.');
    saveSession(b); return store.get(SESSION_KEY, null);
  }
  async function confirmedPhoneOf(session) {
    if (!session) return null;
    const r = await fetch(SUPABASE_URL + '/auth/v1/user', { headers: headers(session.access_token) });
    const u = await body(r);
    return r.ok && u && u.phone && u.phone_confirmed_at ? '+' + String(u.phone).replace(/^\+/, '') : null;
  }
  async function fetchCatalog() {
    try {
      const r = await fetch(SUPABASE_URL + '/functions/v1/trade-api', { method: 'POST', headers: headers(), body: JSON.stringify({ action: 'catalog.public' }) });
      const b = await body(r); return r.ok && b && Array.isArray(b.items) ? b.items : [];
    } catch (e) { return []; }
  }
  async function sendIntake(payload) {
    const r = await fetch(SUPABASE_URL + '/functions/v1/submit-demand-rfq', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    const b = await body(r);
    if (!r.ok) throw new Error(r.status === 429 ? 'طلبات كثيرة في وقت قصير. انتظر قليلًا ثم أعد المحاولة.' : 'تعذر إرسال الطلب الآن. طلبك محفوظ؛ يمكنك إرساله عبر واتساب.');
    return b || {};
  }
  async function createRequirement(session, input) {
    const r = await fetch(SUPABASE_URL + '/functions/v1/trade-api', { method: 'POST', headers: headers(session.access_token), body: JSON.stringify({ action: 'requirements.create', input }) });
    const b = await body(r);
    if (!r.ok) throw new Error(errText(b, r.status === 429 ? 'طلبات كثيرة في وقت قصير. انتظر قليلًا ثم أعد المحاولة.' : 'تعذر إرسال الطلب الآن. طلبك محفوظ؛ يمكنك إرساله عبر واتساب.'));
    return b;
  }


  let styled = false;
  function ensureStyle() {
    if (styled) return; styled = true;
    const style = document.createElement('style');
    style.textContent = '#sbVerify .sheet-body{padding-bottom:18px}#sbVerify .sb-row{display:grid;grid-template-columns:1fr 1fr;gap:10px}#sbVerify .sb-seg{display:flex;gap:8px;flex-wrap:wrap}#sbVerify .sb-seg label{flex:1;min-width:72px;display:flex;align-items:center;justify-content:center;gap:6px;min-height:44px;border:1px solid #3b5780;border-radius:11px;background:#0b2037;font-size:13px;cursor:pointer}#sbVerify .sb-seg input{accent-color:#b9cde3}#sbVerify .sb-seg label:has(input:checked){border-color:#b9cde3;background:#162d4d}#sbVerify .sb-code{letter-spacing:.4em;text-align:center;font-size:22px;direction:ltr}#sbVerify .sb-alt{display:block;margin:12px auto 0;background:none;border:0;color:var(--sky,#9db3d6);font-size:13px;text-decoration:underline;cursor:pointer}#sbVerify .err{margin-top:10px;font-size:12px}#sbVerify .sb-ok{font-size:13px;color:#cfe3c9;margin-top:10px}' + '.sb-phone{display:flex;gap:8px;direction:ltr}.sb-cc{position:relative;flex:0 0 auto;min-width:104px;display:flex;align-items:center;justify-content:center;gap:6px;min-height:50px;padding:0 12px;background:#0b2037;border:1px solid #3b5780;border-radius:11px;font-size:16px;font-variant-numeric:tabular-nums}.sb-cc:focus-within{border-color:#c1d6ff;box-shadow:0 0 0 3px #8fa6d62e}.sb-cc .sb-flag{font-size:20px;line-height:1}.sb-cc .sb-chev{opacity:.7;font-size:11px}.sb-cc select{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;font-size:16px}.sb-phone .sb-num{flex:1;min-width:0;letter-spacing:.04em;font-variant-numeric:tabular-nums}.sb-phone .sb-num[aria-invalid=true]{border-color:#e58b8b}.sb-phone-ok{position:absolute;inset-inline-end:12px;top:50%;transform:translateY(-50%);color:#9fd49a;font-size:16px;pointer-events:none;opacity:0;transition:opacity .2s}.sb-numwrap{position:relative;flex:1;min-width:0;display:flex}.sb-numwrap.ok .sb-phone-ok{opacity:1}.sb-phone-hint{margin:6px 0 4px;font-size:12px;color:#9db3d6}.sb-phone-hint.bad{color:#f0a3a3}' + '.sb-mail-chips{display:flex;gap:6px;flex-wrap:wrap;direction:ltr;margin:6px 0 2px}.sb-mail-chips button{min-height:34px;padding:0 12px;border-radius:99px;border:1px solid #3b5780;background:#0b2037;color:#dbe6f7;font-size:13px;cursor:pointer}.sb-mail-fix{margin:6px 0 2px;font-size:12px;color:#f3dfa6}.sb-google{margin:8px 0 2px;min-height:0}.sb-mail-fix button{background:none;border:0;color:#f3dfa6;text-decoration:underline;font:inherit;cursor:pointer;padding:0}';
    document.head.appendChild(style);
  }

  /**
   * Turns a plain "phone with country code" input into a country picker plus
   * the local number. The original input stays (hidden) and always holds the
   * full number, so the code that reads it does not change.
   */
  // Email: optional, typed in as few taps as possible. Domain chips complete it; common typos get a one-tap fix.
  const MAIL_DOMAINS = ['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com'];
  const MAIL_TYPOS = { 'gmial.com': 'gmail.com', 'gmai.com': 'gmail.com', 'gamil.com': 'gmail.com', 'gmail.co': 'gmail.com', 'gmail.con': 'gmail.com', 'gmal.com': 'gmail.com', 'gnail.com': 'gmail.com', 'yaho.com': 'yahoo.com', 'yahoo.co': 'yahoo.com', 'yahoo.con': 'yahoo.com', 'hotmial.com': 'hotmail.com', 'hotmai.com': 'hotmail.com', 'hotmail.co': 'hotmail.com', 'hotmail.con': 'hotmail.com', 'outlok.com': 'outlook.com', 'outlook.co': 'outlook.com' };
  function mailClean(v) { return String(v || '').replace(/\s+/g, '').replace(/[＠]/g, '@').toLowerCase(); }
  function mailTypoFix(v) { const m = /^([^@]+)@(.+)$/.exec(v); return m && MAIL_TYPOS[m[2]] ? m[1] + '@' + MAIL_TYPOS[m[2]] : ''; }
  function enhanceEmail(input) {
    if (!input || input.dataset.sbMail) return; input.dataset.sbMail = '1';
    input.setAttribute('autocapitalize', 'off'); input.setAttribute('autocorrect', 'off'); input.setAttribute('spellcheck', 'false');
    const chips = document.createElement('div'); chips.className = 'sb-mail-chips'; chips.hidden = true;
    const fix = document.createElement('p'); fix.className = 'sb-mail-fix'; fix.hidden = true; fix.setAttribute('aria-live', 'polite');
    input.insertAdjacentElement('afterend', fix); input.insertAdjacentElement('afterend', chips);
    function sync() {
      const v = mailClean(input.value), at = v.indexOf('@');
      const user = at < 0 ? v : v.slice(0, at), dom = at < 0 ? '' : v.slice(at + 1);
      const list = user && !/\./.test(dom) ? MAIL_DOMAINS.filter(d => d.startsWith(dom) && d !== dom) : [];
      chips.innerHTML = list.map(d => '<button type="button" data-track="email-domain" data-mail="' + escH(user + '@' + d) + '">@' + escH(d) + '</button>').join('');
      chips.hidden = !list.length;
      const f = mailTypoFix(v);
      fix.innerHTML = f ? 'هل تقصد <button type="button" data-track="email-fix" data-mail="' + escH(f) + '" dir="ltr">' + escH(f) + '</button>؟' : '';
      fix.hidden = !f;
    }
    function pick(e) { const b = e.target.closest('[data-mail]'); if (!b) return; input.value = b.dataset.mail; sync(); input.focus(); }
    // Keep focus in the field while a chip is pressed, so blur does not redraw the chips before the click lands.
    [chips, fix].forEach(el => { el.addEventListener('pointerdown', e => e.preventDefault()); el.addEventListener('mousedown', e => e.preventDefault()); el.addEventListener('click', pick); });
    input.addEventListener('input', sync);
    input.addEventListener('blur', () => { input.value = mailClean(input.value); sync(); });
    sync();
    googleEmail(input, sync);
  }
  // Google Identity Services: the prompt and a small button offer the buyer's Google email. Only the email is used, to fill the field.
  let gisLoad = null;
  function loadGis() {
    if (gisLoad) return gisLoad;
    gisLoad = new Promise((ok, no) => { const t = document.createElement('script'); t.src = 'https://accounts.google.com/gsi/client'; t.async = true; t.onload = () => ok(root.google); t.onerror = no; document.head.appendChild(t); });
    return gisLoad;
  }
  function jwtEmail(cred) {
    try { const b = cred.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'); const j = JSON.parse(decodeURIComponent(escape(atob(b + '==='.slice((b.length + 3) % 4))))); return j.email_verified === false ? '' : mailClean(j.email); } catch (e) { return ''; }
  }
  function googleEmail(input, sync) {
    if (!GOOGLE_CLIENT_ID || input.value) return;
    const slot = document.createElement('div'); slot.className = 'sb-google'; input.insertAdjacentElement('afterend', slot);
    loadGis().then(g => {
      if (!g || !g.accounts || !document.body.contains(input)) return;
      g.accounts.id.initialize({ client_id: GOOGLE_CLIENT_ID, auto_select: false, cancel_on_tap_outside: true, use_fedcm_for_prompt: true, context: 'use',
        callback: r => { const m = jwtEmail(r && r.credential); if (m && document.body.contains(input)) { input.value = m; sync(); slot.hidden = true; } } });
      g.accounts.id.renderButton(slot, { type: 'standard', theme: 'outline', size: 'medium', text: 'continue_with', shape: 'pill', locale: 'ar' });
      if (!input.value) g.accounts.id.prompt();
    }).catch(() => { slot.remove(); });
  }
  function enhancePhone(input, destIso) {
    if (!input || input.dataset.sbPhone) return;
    input.dataset.sbPhone = '1'; ensureStyle();
    // The buyer's own choice first, then the country the goods go to.
    const home = () => store.get('septlion.bridge.contact', {}).countryIso || destIso || 'SD';
    const first = splitPhone(input.value || '', home());
    const id = input.id + 'Num';
    const box = document.createElement('div'); box.className = 'sb-phone';
    box.innerHTML = '<label class="sb-cc" title="رمز الدولة"><span class="sb-flag" aria-hidden="true"></span><span class="sb-code-txt"></span><span class="sb-chev" aria-hidden="true">▾</span>' +
      '<select aria-label="الدولة">' + COUNTRIES.map(c => '<option value="' + c[0] + '"' + (c[0] === first.iso ? ' selected' : '') + '>' + flagOf(c[0]) + ' ' + escH(c[2]) + (c[1] ? '  +' + c[1] : '') + '</option>').join('') + '</select></label>' +
      '<span class="sb-numwrap"><input class="input sb-num" id="' + id + '" type="tel" inputmode="numeric" autocomplete="tel-national" dir="ltr" maxlength="22"><span class="sb-phone-ok" aria-hidden="true">✓</span></span>';
    const hint = document.createElement('p'); hint.className = 'sb-phone-hint'; hint.setAttribute('aria-live', 'polite');
    input.insertAdjacentElement('afterend', box); box.insertAdjacentElement('afterend', hint);
    input.type = 'hidden';
    const sel = box.querySelector('select'), num = box.querySelector('.sb-num'), wrap = box.querySelector('.sb-numwrap');
    const label = input.id && document.querySelector('label[for="' + input.id + '"]');
    if (label) { label.htmlFor = id; label.innerHTML = 'رقم واتساب'; }
    if (input.getAttribute('aria-describedby')) num.setAttribute('aria-describedby', input.getAttribute('aria-describedby'));
    input.focus = () => num.focus(); // the page focuses the field on a mistake
    let touched = false;
    function sync(fromTyping) {
      const c = countryOf(sel.value);
      box.querySelector('.sb-flag').textContent = flagOf(c[0]);
      box.querySelector('.sb-code-txt').textContent = '+' + c[1];
      num.placeholder = c[1] ? formatNational((KEEPS_ZERO.includes(c[0]) ? '0712345678' : '912345678123').slice(0, c[3])) : '';
      if (fromTyping) {
        // A pasted "+966 …" or "00966 …" picks the country by itself.
        const typed = digits(num.value);
        const d = onlyDigits(typed), plus = /^\s*(\+|00)/.test(typed);
        // … and so does one written with its code but without "+": no local number is that long.
        const whole = plus ? null : splitPhone(typed, c[0]);
        if (plus || whole.iso !== c[0]) {
          const code = typed.trim().startsWith('00') ? d.slice(2) : d, hit = countryByCode(code);
          if (!hit && code.length < 4) { input.value = ''; wrap.classList.remove('ok'); return; } // still typing the code
          sel.value = hit ? hit[0] : 'ZZ'; num.value = hit ? formatNational(local(hit[0], code.slice(hit[1].length))) : code;
          return sync(false);
        }
        // A first 0 waits for the next digit: "00" starts a country code.
        const f = c[0] === 'ZZ' || d === '0' ? d : formatNational(whole.national);
        if (num.value !== f) {
          // Keep the caret after the same digit it followed before regrouping.
          const before = onlyDigits(num.value.slice(0, num.selectionStart == null ? num.value.length : num.selectionStart)).length - (d.length - onlyDigits(f).length);
          num.value = f;
          let pos = 0, seen = 0; while (pos < f.length && seen < Math.max(0, before)) { if (/\d/.test(f[pos])) seen++; pos++; }
          try { num.setSelectionRange(pos, pos); } catch (e) { /* not focusable yet */ }
        }
      }
      const problem = checkPhone(c[0], num.value);
      input.value = problem ? (onlyDigits(num.value) ? '+' + c[1] + ' ' + num.value + '?' : '') : joinPhone(c[0], num.value);
      wrap.classList.toggle('ok', !problem);
      const show = touched && problem && onlyDigits(num.value);
      num.setAttribute('aria-invalid', show ? 'true' : 'false');
      hint.className = 'sb-phone-hint' + (show ? ' bad' : '');
      hint.innerHTML = escH(show ? problem : (problem ? (KEEPS_ZERO.includes(c[0]) ? 'اكتب رقمك كاملًا مع الصفر الأول.' : c[1] ? 'اختر الدولة ثم اكتب رقمك بدون الصفر الأول.' : 'اكتب الرقم كاملًا مع رمز الدولة.') : 'سنتواصل معك عبر واتساب على ')) + (show || problem ? '' : '<bdi dir="ltr">' + escH(joinPhone(c[0], num.value)) + '</bdi>');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }
    sel.value = first.iso; num.value = formatNational(first.national); sync(false);
    num.addEventListener('input', () => sync(true));
    num.addEventListener('blur', () => { touched = true; sync(false); });
    sel.addEventListener('change', () => { store.set('septlion.bridge.contact', Object.assign(store.get('septlion.bridge.contact', {}), { countryIso: sel.value })); sync(false); num.focus(); });
    const form = input.form;
    if (form) form.addEventListener('reset', () => setTimeout(() => { sel.value = home(); num.value = ''; touched = false; sync(false); }, 0));
  }

  /* ---------------------------------------------------------------- the sheet */
  let sheet = null, current = null, step = 'contact';
  function ensureSheet() {
    if (sheet) return sheet;
    ensureStyle();
    sheet = document.createElement('div');
    sheet.className = 'sheet'; sheet.id = 'sbVerify';
    sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-modal', 'true'); sheet.setAttribute('aria-labelledby', 'sbTitle'); sheet.setAttribute('aria-hidden', 'true'); sheet.inert = true;
    sheet.innerHTML = '<div class="sheet-head"><strong id="sbTitle">أرسل طلبك إلى سبتليون</strong><button class="x" data-act="close-sheet" aria-label="إغلاق">×</button></div><div class="sheet-body"><form id="sbForm" novalidate></form></div>';
    document.body.appendChild(sheet);
    sheet.querySelector('#sbForm').addEventListener('submit', onSubmit);
    sheet.addEventListener('click', e => { const fw = e.target.closest('[data-fw]'); if (fw) followAct(fw.dataset.fw); });
    sheet.addEventListener('click', e => { if (e.target.closest('[data-sb="wa"]') && current && page().sendWA) { track('/e/request-whatsapp'); page().sendWA(current); } if (e.target.closest('[data-sb="back"]')) { step = 'contact'; render(); } });
    return sheet;
  }
  const field = (id, label, attrs, value) => '<div class="field"><label for="' + id + '">' + label + '</label><input class="input" id="' + id + '" ' + attrs + ' value="' + escH(value || '') + '"></div>';
  const seg = (name, label, options, value) => '<div class="field"><span class="label">' + label + '</span><div class="sb-seg">' + options.map(o => '<label><input type="radio" name="' + name + '" value="' + escH(o[0]) + '"' + (o[0] === value ? ' checked' : '') + '>' + escH(o[1]) + '</label>').join('') + '</div></div>';
  function render(message) {
    const x = current, f = sheet.querySelector('#sbForm'), need = missing(x), saved = store.get('septlion.bridge.contact', {});
    const tt = sheet.querySelector('#sbTitle'); if (tt) tt.textContent = 'أرسل طلبك إلى سبتليون';
    let h = '';
    if (step === 'contact') {
      h += '<p class="hint">يصل طلبك مباشرة إلى فريق سبتليون. نرد عليك عبر واتساب ' + REPLY_TIME + '، ونرسل عرض السعر الرسمي على بريدك أيضاً إن كتبته.</p>';
      h += field('sbName', 'الاسم', 'autocomplete="name" required', saved.name);
      h += field('sbWa', 'رقم واتساب', 'type="tel" inputmode="tel" dir="ltr" autocomplete="tel" required', x.phone || saved.whatsapp);
      h += field('sbCompany', 'الشركة <small>أو اسمك إن لم تكن شركة</small>', 'autocomplete="organization" required', x.company || saved.company);
      h += field('sbEmail', 'البريد الإلكتروني <small>اختياري</small>', 'type="email" inputmode="email" dir="ltr" autocomplete="email" enterkeyhint="send" placeholder="name@gmail.com"', saved.email);
      if (need.includes('destination')) h += field('sbDest', 'بلد أو مدينة التسليم', 'autocomplete="off" required', '');
      if (need.includes('quantity')) h += '<div class="sb-row">' + field('sbAmount', 'الكمية', 'inputmode="decimal" dir="ltr" required', '') + '<div class="field"><label for="sbUnit">الوحدة</label><select class="input" id="sbUnit"><option value="FCL">حاوية</option><option value="MT">طن</option><option value="KG">كجم</option></select></div></div>';
      if (need.includes('incoterm')) h += seg('sbInco', 'التسليم', [['CIF', 'CIF · إلى ميناء الوصول'], ['CFR', 'CFR'], ['FOB', 'FOB · من ميناء الشحن']], saved.incoterm || 'CIF');
      if (need.includes('payment')) h += seg('sbPay', 'الدفع', [['LC', 'اعتماد مستندي'], ['TT', 'تحويل بنكي'], ['OTHER', 'نتفق لاحقًا']], saved.payment || 'OTHER');
      h += '<p class="err" id="sbErr" role="alert">' + escH(message || '') + '</p>';
      h += '<button class="btn btn-primary" type="submit" style="margin-top:14px">أرسل الطلب <span class="arrow">←</span></button>';
      h += '<p class="hint" style="margin-top:10px;text-align:center"><a href="/privacy/" target="_blank" rel="noopener">كيف نستخدم بياناتك؟</a></p>';
    } else {
      h += '<p class="hint">أرسلنا رمزًا إلى <b dir="ltr">' + escH(api._pending.contact.email) + '</b>. اكتبه هنا. قد يصل إلى مجلد الرسائل غير المرغوبة.</p>';
      h += field('sbCode', 'رمز التحقق', 'class="input sb-code" inputmode="numeric" autocomplete="one-time-code" maxlength="10" required', '');
      h += '<p class="err" id="sbErr" role="alert">' + escH(message || '') + '</p>';
      h += '<button class="btn btn-primary" type="submit" style="margin-top:14px">تأكيد وإرسال الطلب <span class="arrow">←</span></button>';
      h += '<button class="sb-alt" type="button" data-sb="back">تعديل البريد أو إعادة إرسال الرمز</button>';
    }
    h += '<button class="sb-alt" type="button" data-sb="wa"' + (message ? '' : ' hidden') + '>أو أرسل الطلب عبر واتساب</button>'; // only after a failure
    f.innerHTML = h;
    enhancePhone(f.querySelector('#sbWa'), isoOf(x.dest));
    enhanceEmail(f.querySelector('#sbEmail'));
  }
  const val = id => { const el = sheet.querySelector('#' + id); return el ? el.value : ''; };
  const radio = name => { const el = sheet.querySelector('input[name="' + name + '"]:checked'); return el ? el.value : ''; };
  // A failed connection comes from the browser as English technical text ("Failed to fetch").
  const errorText = err => err && err.message && /[\u0600-\u06FF]/.test(err.message) ? err.message : 'تعذر الاتصال. بياناتك محفوظة، حاول مرة أخرى.';
  function busy(on) { const b = sheet.querySelector('button[type=submit]'); if (b) { b.disabled = on; b.style.opacity = on ? .6 : 1; } }
  function showErr(m) { const e = sheet.querySelector('#sbErr'); if (e) e.textContent = m; const w = sheet.querySelector('[data-sb="wa"]'); if (w && m) w.hidden = false; }

  async function onSubmit(e) {
    e.preventDefault();
    if (follow) return followAct(follow.state === 'code' ? 'verify' : 'send');
    showErr(''); busy(true);
    try {
      if (step === 'contact') {
        const contact = { name: val('sbName'), company: val('sbCompany'), whatsapp: val('sbWa'), email: mailClean(val('sbEmail')) };
        const extra = { destination: val('sbDest'), amount: val('sbAmount'), unit: val('sbUnit'), incoterm: radio('sbInco'), payment: radio('sbPay'), lang: String(document.documentElement.lang || 'ar').slice(0, 2) };
        const intake = buildIntake(current, contact, extra); // validates before anything is sent
        store.set('septlion.bridge.contact', { countryIso: (store.get('septlion.bridge.contact', {}) || {}).countryIso, name: contact.name, company: contact.company, whatsapp: contact.whatsapp, email: contact.email.trim().toLowerCase(), incoterm: extra.incoterm, payment: extra.payment });
        api._pending = { contact, extra };
        // Already signed in with this confirmed email: keep the platform path, so the
        // request also shows in the buyer's account. Everyone else sends it directly.
        const email = contact.email.trim().toLowerCase();
        const session = email ? await currentSession().catch(() => null) : null;
        if (session && await confirmedEmailOf(session).catch(() => null) === email) return await finish(session);
        const ps = await currentSession().catch(() => null);
        if (ps && await confirmedPhoneOf(ps).catch(() => null) === e164(contact.whatsapp)) { api._pending.contact = Object.assign({}, contact, { viaPhone: true }); return await finish(ps); }
        const res = await sendIntake(intake);
        done(res && res.reference ? String(res.reference) : '');
      } else {
        const code = digits(val('sbCode')).replace(/\D/g, '');
        if (!/^\d{6,10}$/.test(code)) throw new Error('اكتب الرمز كما وصلك.');
        const s = await verifyCode(api._pending.contact.email.trim().toLowerCase(), code);
        await finish(s);
      }
    } catch (err) { track('/e/request-error'); showErr(errorText(err)); }
    finally { busy(false); }
  }

  async function finish(session) {
    const catalog = await fetchCatalog();
    const input = buildInput(current, api._pending.contact, api._pending.extra, catalog);
    const res = await createRequirement(session, input);
    done(res && res.rfq && res.rfq.reference ? String(res.rfq.reference) : '', res && res.item && res.item.id);
  }

  // After a request sent without an account (founder's choice, expert council): a code goes to
  // the buyer's WhatsApp at once and its field opens on the same screen. The code opens (or
  // creates) the buyer's account; the request is then saved there with the intake reference,
  // so it shows with its stages in «طلباتي». The step survives a reload (the buyer leaves for
  // WhatsApp to read the code), and if the code does not come the team still replies on WhatsApp.
  const FOLLOW_KEY = 'septlion.follow', FOLLOW_TTL = 30 * 60 * 1000;
  let follow = null;
  const followSave = () => { try { if (follow && follow.state !== 'ok') localStorage.setItem(FOLLOW_KEY, JSON.stringify(Object.assign({}, follow, { busy: false, at: follow.at || Date.now() }))); else localStorage.removeItem(FOLLOW_KEY); } catch (e) { /* private mode */ } };
  const FALLBACK = 'لا مشكلة، طلبك وصلنا وسيتواصل فريقنا معك على واتساب ' + REPLY_TIME + '.';
  function followRender(msg) {
    const el = sheet && sheet.querySelector('#dFollow'); if (!el || !follow) return;
    const n = '<bdi dir="ltr"><b>' + escH(follow.display || follow.phone) + '</b></bdi>';
    const wait = Math.max(0, Math.ceil(((follow.sentAt || 0) + 60000 - Date.now()) / 1000));
    const resend = '<button type="button" class="sb-alt" data-fw="send"' + (wait ? ' disabled' : '') + '>' + (wait ? 'إعادة الإرسال بعد ' + wait + ' ثانية' : 'لم يصلك؟ أعد إرسال الرمز') + '</button>';
    el.innerHTML = follow.state === 'ok'
      ? '<p class="fok">✓ طلبك الآن في حسابك. تتابع مراحله من «طلباتي» في المنصة.</p><a class="btn btn-ghost" href="' + (follow.rfqId ? '/request?id=' + encodeURIComponent(follow.rfqId) : '/my-septlion') + '">افتح طلبك في المنصة</a>'
      : follow.state === 'failed'
        ? '<p>' + escH(FALLBACK) + '</p><button type="button" class="sb-alt" data-fw="send">حاول إرسال رمز المتابعة مرة أخرى</button>'
        : follow.state === 'sending'
          ? '<p><b>تابع طلبك في المنصة</b><br>نرسل الآن رمزاً على واتساب إلى ' + n + '…</p>'
          : '<p><b>تابع طلبك في المنصة</b><br>أرسلنا رمزاً على واتساب إلى ' + n + '. اكتبه هنا لترى مراحل طلبك في «طلباتي» دون كلمة مرور:</p><input class="input sb-code" id="fwCode" inputmode="numeric" autocomplete="one-time-code" maxlength="10" aria-label="رمز واتساب"><button type="button" class="btn btn-primary" data-fw="verify">تأكيد ومتابعة الطلب</button>' + resend;
    if (msg) el.insertAdjacentHTML('beforeend', '<p class="err" role="alert">' + escH(msg) + '</p>');
    if (follow.state === 'code' && wait) { clearTimeout(follow.tick); const tick = () => { const b = el.querySelector('[data-fw="send"]'); if (b && follow && follow.state === 'code') { const w = Math.max(0, Math.ceil((follow.sentAt + 60000 - Date.now()) / 1000)); b.disabled = !!w; b.textContent = w ? 'إعادة الإرسال بعد ' + w + ' ثانية' : 'لم يصلك؟ أعد إرسال الرمز'; if (w) follow.tick = setTimeout(tick, 1000); } }; follow.tick = setTimeout(tick, 1000); }
  }
  async function followAct(act) {
    if (!follow || follow.busy) return;
    follow.busy = true; const b = sheet.querySelector('[data-fw="' + act + '"]'); if (b) b.disabled = true;
    try {
      if (act === 'send') {
        follow.state = 'sending'; followRender();
        try { await sendPhoneCode(follow.phone); }
        catch (err) { follow.sendFails = (follow.sendFails || 0) + 1; follow.state = 'failed'; track('/e/follow-code-failed'); followSave(); return followRender(); }
        follow.state = 'code'; follow.sentAt = Date.now(); track('/e/follow-code'); followSave(); return followRender();
      }
      const code = digits((sheet.querySelector('#fwCode') || {}).value || '').replace(/\D/g, '');
      if (!/^\d{6,10}$/.test(code)) throw new Error('اكتب الرمز كما وصلك.');
      let s;
      try { s = await verifyPhoneCode(follow.phone, code); }
      catch (err) { follow.wrong = (follow.wrong || 0) + 1; followSave(); throw new Error(follow.wrong >= 2 ? err.message + ' ' + FALLBACK : err.message); }
      const contact = Object.assign({}, follow.contact, { viaPhone: true, intakeReference: follow.ref });
      if (!clean(contact.company)) contact.company = contact.name;
      const input = buildInput(follow.x, contact, follow.extra, await fetchCatalog());
      const res = await createRequirement(s, input);
      follow.rfqId = res && res.item && res.item.id; follow.state = 'ok'; track('/e/follow-linked'); followSave(); followRender();
    } catch (err) { followRender(errorText(err)); }
    finally { if (follow) follow.busy = false; }
  }

  function done(ref, rfqId, restored) {
    if (!restored) { track('/e/request-sent', { x: ref }); markSent(current.id, ref); }
    // Confirmation screen (expert council): reference, summary, when and from where we reply,
    // the bank-details warning, next steps.
    const box = sheet && sheet.querySelector('#sbForm'), c = (api._pending && api._pending.contact) || {}, mail = String(c.email || '').trim(), wa = String(c.whatsapp || '').trim();
    if (box) {
      const t = sheet.querySelector('#sbTitle'); if (t) t.textContent = 'تم استلام طلبك';
      const x = current, unit = x.mode === 'land' ? 'شاحنة' : 'حاوية';
      const sum = x.kind === 'sku' ? [x.title, x.qty ? x.qty + ' ' + unit : '', [x.dest, x.port].filter(Boolean).join(' — '), x.incoterm, x.place].filter(Boolean).join(' · ') : (x.title || '');
      box.innerHTML = '<div class="sb-done"><div class="mk">✓</div>' +
        (ref ? '<p class="dref">رقم الطلب <b class="latin" id="dRef">' + escH(ref) + '</b> <button type="button" class="dcopy" data-copy="' + escH(ref) + '">نسخ</button></p>' : '') +
        (sum ? '<p class="dsum">' + escH(sum) + '</p>' : '') +
        '<p>نرد عليك عبر واتساب' + (wa ? ' على <b dir="ltr">' + escH(wa) + '</b>' : '') + ' ' + REPLY_TIME + ' (' + WORK_HOURS + ')، ونرسل عرض السعر الرسمي ' + QUOTE_TIME + (mail ? ' على واتساب وبريدك' : '') + '.</p>' +
        '<ol class="dsteps"><li>يراجع فريقنا الكمية والوجهة والشروط.</li><li>نرسل لك عرض السعر الرسمي مع مدة صلاحيته.</li><li>بعد موافقتك نصدر الفاتورة المبدئية ونحدد مواعيد الشحن.</li></ol>' +
        (rfqId ? '<div class="dfollow"><p class="fok">✓ طلبك محفوظ في حسابك، وتتابع مراحله من «طلباتي».</p><a class="btn btn-ghost" href="/request?id=' + encodeURIComponent(rfqId) + '">افتح طلبك في المنصة</a></div>' : PHONE_CODE && /^\+[1-9]\d{7,14}$/.test(e164(wa)) ? '<div class="dfollow" id="dFollow"></div>' : '') +
        '<p class="dwarn"><b>للأمان:</b> لن نغيّر بياناتنا البنكية أبداً عبر واتساب أو البريد. بيانات الدفع تصلك فقط في الفاتورة المبدئية الرسمية، واتصل بنا للتأكد قبل أي تحويل.</p>' +
        (OFFICIAL_WA ? '<a class="btn btn-primary" target="_blank" rel="noopener" href="https://wa.me/' + OFFICIAL_WA + '?text=' + encodeURIComponent('مرحباً، رقم طلبي ' + (ref || '')) + '" style="text-decoration:none">راسلنا على واتساب <bdi dir="ltr">+249 12 366 7159</bdi></a><button type="button" class="btn btn-ghost" data-go="orders">طلباتي</button>' : '<button type="button" class="btn btn-primary" data-go="orders" style="margin-top:12px">طلباتي</button>') +
        '<button type="button" class="btn btn-ghost" data-go="home">تصفح أصنافاً أخرى</button></div>';
      const cp = box.querySelector('.dcopy');
      if (cp) cp.addEventListener('click', () => { try { navigator.clipboard.writeText(cp.dataset.copy); cp.textContent = 'تم النسخ'; } catch (e) { /* no clipboard */ } });
      box.scrollTop = 0;
      follow = restored || (!rfqId && box.querySelector('#dFollow') ? { state: 'sending', phone: e164(wa), display: wa, ref, x: current, contact: c, extra: (api._pending && api._pending.extra) || {}, at: Date.now() } : null);
      if (follow && restored) { follow.busy = false; followRender(); }
      else if (follow) followAct('send'); // the code goes at once: no extra tap
    } else if (page().toast) page().toast('تم استلام طلبك' + (ref ? ' — رقم الطلب ' + ref : ''), { label: 'طلباتي', go: 'orders' });
    step = 'contact'; current = null;
  }

  // Mark the page's saved request as sent, so «طلباتي» no longer offers to send it.
  function markSent(id, ref) {
    const k = page().REQ_KEY; if (!k) return;
    store.set(k, store.get(k, []).map(r => r && r.id === id ? Object.assign({}, r, { sent: true, ref, sentVia: 'platform' }) : r));
    if (page().renderOrders) try { page().renderOrders(); } catch (e) { /* view not mounted */ }
  }

  // The buyer left for WhatsApp to read the code and the browser reloaded the page: bring the
  // confirmation back with the code field still waiting (for 30 minutes).
  function restoreFollow() {
    let f = null; try { f = JSON.parse(localStorage.getItem(FOLLOW_KEY) || 'null'); } catch (e) { return; }
    if (!f || !f.x || !f.phone || !(Date.now() - (f.at || 0) < FOLLOW_TTL)) { try { localStorage.removeItem(FOLLOW_KEY); } catch (e) { /* ignore */ } return; }
    if (f.state === 'sending') f.state = 'code';
    current = f.x; api._pending = { contact: f.contact || {}, extra: f.extra || {} }; ensureSheet();
    done(f.ref || '', null, f);
    if (page().open) page().open(sheet, null); else { sheet.inert = false; sheet.setAttribute('aria-hidden', 'false'); sheet.classList.add('open'); }
  }
  const hookPage = () => { enhancePhone(document.getElementById('fPhone')); setTimeout(() => { try { restoreFollow(); } catch (e) { /* never break the page */ } }, 600); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hookPage); else hookPage();
  // Visitor counter for the team. No cookies and the server never keeps the IP
  // address. One random id is kept in localStorage (sl_vid) so a returning visitor
  // is recognised. Steps of a request are counted as paths under /e/ so the team
  // sees where buyers stop; clicked button and link text (never what is typed),
  // seconds on the page and scroll depth are sent too.
  function visitorId() {
    try {
      let v = localStorage.getItem('sl_vid');
      if (!v || !/^[a-z0-9]{16,40}$/.test(v)) { const a = new Uint8Array(12); crypto.getRandomValues(a); v = Array.from(a, b => b.toString(36).padStart(2, '0')).join('').slice(0, 20); localStorage.setItem('sl_vid', v); }
      return v;
    } catch (e) { return ''; }
  }
  function track(path, extra) {
    try {
      if (navigator.doNotTrack === '1' || !/(^|\.)septlion\.com$/.test(location.hostname)) return;
      let tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { /* old browser */ }
      const q = new URLSearchParams(location.search);
      const first = path === location.pathname;
      const body = JSON.stringify(Object.assign({ p: path, u: visitorId(), tz, l: navigator.language || '', r: first ? document.referrer || '' : '', s: first ? q.get('utm_source') || q.get('ref') || '' : '' }, extra || {}));
      const url = SUPABASE_URL + '/functions/v1/track-visit';
      if (!(navigator.sendBeacon && navigator.sendBeacon(url, new Blob([body], { type: 'text/plain' }))))
        fetch(url, { method: 'POST', body, keepalive: true, headers: { 'Content-Type': 'text/plain' } }).catch(() => {});
    } catch (e) { /* counting must never break the page */ }
  }
  track(location.pathname);
  (function watchPage() {
    try {
      const start = Date.now(); let deep = 0, left = false, clicks = 0;
      const onScroll = () => { const h = document.documentElement.scrollHeight - innerHeight; deep = Math.max(deep, h > 0 ? Math.round(scrollY / h * 100) : 100); };
      addEventListener('scroll', onScroll, { passive: true });
      const leave = () => { if (left) return; left = true; onScroll(); track('/e/leave', { d: Math.round((Date.now() - start) / 1000), sc: deep }); };
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') leave(); });
      addEventListener('pagehide', leave);
      document.addEventListener('click', e => {
        try {
          if (clicks >= 40) return;
          const el = e.target && e.target.closest && e.target.closest('a,button,[role=button],[data-track]');
          if (!el || el.closest('input,textarea,[contenteditable]')) return;
          const t = (el.getAttribute('data-track') || el.getAttribute('aria-label') || el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60);
          if (t && !/@.+\./.test(t)) { clicks++; track('/e/click', { t }); }
        } catch (err) { /* never break the page */ }
      }, true);
    } catch (e) { /* never break the page */ }
  })();

  /** The home page catalog from the team panel; null when it cannot be read in 4 seconds. */
  api.platformCatalog = async function () {
    const c = typeof AbortController === 'function' ? new AbortController() : null;
    const t = c && setTimeout(() => c.abort(), 4000);
    try {
      const r = await fetch(SUPABASE_URL + '/functions/v1/trade-api', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: SUPABASE_KEY }, body: JSON.stringify({ action: 'catalog.public' }), cache: 'no-cache', signal: c ? c.signal : undefined });
      const b = await body(r);
      const d = r.ok && b && Array.isArray(b.items) ? fromPlatform(b.items) : null;
      return d && d.products.length ? d : null;
    } catch (e) { return null; } finally { if (t) clearTimeout(t); }
  };

  api.submit = function (x) {
    current = x; step = 'contact'; follow = null; ensureSheet(); render(); track('/e/request-open');
    if (page().open) page().open(sheet, document.activeElement);
    else { sheet.inert = false; sheet.setAttribute('aria-hidden', 'false'); sheet.classList.add('open'); }
  };
  return api;
});
