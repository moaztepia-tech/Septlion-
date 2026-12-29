// Words for the product pages (/products/…) and buying guides (/guides/…), in Arabic,
// English and French. Search terms were checked against Google's own suggestions on
// 2026-12-26. No price is stated anywhere: quotations are priced per request.

// Khabbazo and Asasi carry the mill's own published figures (elmasagroup.com.eg/products, read
// 26 Dec 2026: Arabian Bread and All Purpose); 72% extraction is printed on the mill's sacks.
// Kamel's are industry reference values, not one mill's analysis, so its page says so.
export const SPECS = {
  khabbazo: {protein: ['min', '12.5%'], gluten: '25–27%', ash: '0.60–0.65%', moisture: ['max', '14%'], absorption: ['min', '55%'], falling: '250–350 s', extraction: '72%', shelf: 12},
  asasi: {protein: ['min', '11.5%'], gluten: '24–26%', ash: '0.60–0.65%', moisture: ['max', '14%'], absorption: ['min', '55%'], falling: '250–300 s', extraction: '72%', shelf: 12},
  kamel: {protein: ['min', '12%'], gluten: ['min', '30%'], ash: '1.2–2%', moisture: ['max', '14%'], falling: ['min', '250 s'], extraction: ['about', '100%'],
    fibre: {ar: 'نحو 10 غ لكل 100 غ', en: 'about 10 g per 100 g', fr: 'env. 10 g pour 100 g'},
    fineness: {ar: '98% تمر من منخل 212 ميكرون', en: '98% through a 212 µm sieve', fr: '98 % passent au tamis de 212 µm'},
    colour: {ar: 'بني فاتح بنخالة ظاهرة', en: 'Light brown with visible bran', fr: 'Brun clair, son visible'},
    uses: {ar: 'الخبز الأسمر والتوست الأسمر والمخبوزات الصحية', en: 'Brown bread, brown toast and wholegrain baking', fr: 'Pain complet, pain de mie complet et viennoiserie complète'},
    storage: {ar: 'مكان جاف وبارد بعيد عن الشمس والروائح، على طبليات', en: 'Cool, dry place away from sun and odours, on pallets', fr: 'Au frais et au sec, à l’abri du soleil et des odeurs, sur palettes'},
    shelf: 6},
// A value written per language ({ar, en, fr}) shows as written.
};
// A pair is a bound: ['max', '14%'] reads "14% كحد أقصى", "max. 14%".
// Most units in one 20 ft container, floor-loaded, from the same SKUs. A 1 kg pack
// ships as a shrink of 10. Use 0 for a pack with no known count: the page then says it comes with the quotation.
export const LOADS = {khabbazo50: 480, khabbazo25: 960, asasi50: 480, asasi25: 960, asasi1: 2200, kamel50: 480, kamel10: 2400, kamel1: 2200};

export const PRODUCT_PAGES = [
  {key: 'khabbazo', slug: 'bread-flour'},
  {key: 'asasi', slug: 'all-purpose-flour'},
  {key: 'kamel', slug: 'whole-wheat-flour'},
];

export const UI = {
  ar: {
    upTo: 'حتى ',
    useQty: 'اطلب عرض سعر لهذه الكمية', useProduct: 'اطلب عرض سعر لهذا الصنف', allMarkets: 'كل الأسواق', ask: 'اطلب عرض سعر',
    bound: {max: v => `${v} كحد أقصى`, min: v => `${v} فأكثر`, about: v => `نحو ${v}`}, seconds: 'ثانية',
    specs: {protein: 'البروتين', gluten: 'الجلوتين الرطب', ash: 'الرماد', moisture: 'الرطوبة', absorption: 'امتصاص الماء', falling: 'رقم السقوط', extraction: 'نسبة الاستخراج', fibre: 'الألياف', fineness: 'النعومة', colour: 'اللون', uses: 'الاستخدامات', storage: 'التخزين', shelf: 'الصلاحية'},
    months: n => n === 12 ? '12 شهراً من تاريخ الإنتاج' : `${n} أشهر من تاريخ الإنتاج`,
    specH: 'المواصفات', specNote: 'قيم إرشادية، والملزم هو ما يُكتب في العقد. تُحسب الصلاحية مع التخزين في مكان بارد وجاف. ونذكر أساس التحليل والحدود النهائية في عرض السعر. إذا احتجت أرقاماً أخرى أو تدعيماً، راسلنا على واتساب.',
    refNote: 'هذه قيم مرجعية لدقيق القمح الكامل. ونؤكد لك المواصفات وبلد الطحن والتوفر كتابةً في عرض السعر.',
    packH: 'العبوات وحمولة الحاوية', packSub: 'أقصى حمولة لحاوية 20 قدماً مع الرص على الأرض بدون طبليات. المعتاد من 22 إلى 24 طناً، ويقل مع الطبليات أو حد الوزن في بلدك. العدد النهائي يُثبَّت في عرض السعر.', atQuote: 'يُحدَّد في عرض السعر', cols: ['العبوة', 'العدد في الحاوية', 'الوزن الصافي'],
    sack: 'كيس', shrink: 'ربطة (10 × 1 كجم)', ton: 'طن', kg: 'كجم', compareH: 'أي دقيق يناسبك؟', compareCols: ['الصنف', 'الأنسب له', 'العبوات'],
    docsH: 'المستندات وشروط التعامل', faqH: 'أسئلة شائعة', moreH: 'اقرأ قبل أن تطلب', marketsH: 'التوريد حسب البلد', marketsSub: 'اختر بلدك لترى ميناء الوصول وطريق الشحن.',
    pick: 'اختر العبوة', facts: [['أقل طلب', 'حاوية 20 قدماً'], ['شروط الشحن', 'FOB · CFR · CIF'], ['بلد الطحن', 'مصر']], top: 'توريد بالجملة للتصدير', guide: 'دليل المستورد',
    calc: 'احسبها بنفسك', pack: 'الصنف والعبوة', result: 'النتيجة',
  },
  en: {
    upTo: 'up to ',
    useQty: 'Request a quotation for this quantity', useProduct: 'Request a quotation for this flour', allMarkets: 'All markets, including the Gulf', ask: 'Request a quotation',
    bound: {max: v => `max. ${v}`, min: v => `min. ${v}`, about: v => `about ${v}`}, seconds: 'seconds',
    specs: {protein: 'Protein', gluten: 'Wet gluten', ash: 'Ash', moisture: 'Moisture', absorption: 'Water absorption', falling: 'Falling number', extraction: 'Extraction rate', fibre: 'Fibre', fineness: 'Fineness', colour: 'Colour', uses: 'Uses', storage: 'Storage', shelf: 'Shelf life'},
    months: n => `${n} months from production`,
    specH: 'Specification', specNote: 'Indicative values; the signed contract is what binds. Shelf life assumes cool, dry storage. The test basis and final limits are stated in the quotation. For other figures or fortification, write to us on WhatsApp.',
    refNote: 'These are reference values for whole wheat flour. The specification, country of milling and availability are confirmed in writing in the quotation.',
    packH: 'Packs and container load', packSub: 'Maximum for a 20 ft container, floor-loaded without pallets. Typical loads are 22–24 t; pallets or your road weight limit reduce them. The final count is fixed in the quotation.', atQuote: 'confirmed in the quotation', cols: ['Pack', 'Per container', 'Net weight'],
    sack: 'sacks', shrink: 'shrink packs of 10 × 1 kg', ton: 't', kg: 'kg', compareH: 'Which flour do you need?', compareCols: ['Flour', 'Best for', 'Packs'],
    docsH: 'Documents and terms', faqH: 'Frequently asked questions', moreH: 'Read before you order', marketsH: 'Supply by country', marketsSub: 'Choose your country to see the port and the shipping route.',
    pick: 'Choose the pack', facts: [['Minimum order', 'One 20 ft container'], ['Incoterms', 'FOB · CFR · CIF'], ['Milled in', 'Egypt']], top: 'Wholesale supply for export', guide: 'Importer’s guide',
    calc: 'Work it out', pack: 'Product and pack', result: 'Result',
  },
  fr: {
    upTo: 'jusqu’à ',
    useQty: 'Demander une cotation pour cette quantité', useProduct: 'Demander une cotation pour cette farine', allMarkets: 'Tous les marchés', ask: 'Demander une cotation',
    bound: {max: v => `max. ${v}`, min: v => `min. ${v}`, about: v => `env. ${v}`}, seconds: 'secondes',
    specs: {protein: 'Protéines', gluten: 'Gluten humide', ash: 'Cendres', moisture: 'Humidité', absorption: "Absorption d'eau", falling: 'Indice de chute', extraction: "Taux d'extraction", fibre: 'Fibres', fineness: 'Finesse', colour: 'Couleur', uses: 'Utilisations', storage: 'Stockage', shelf: 'Conservation'},
    months: n => `${n} mois après production`,
    specH: 'Spécifications', specNote: 'Valeurs indicatives ; seul le contrat signé engage. Conservation au frais et au sec. La base d’analyse et les limites finales sont précisées dans la cotation. Pour d’autres valeurs ou un enrichissement, écrivez-nous sur WhatsApp.',
    refNote: 'Valeurs de référence pour une farine complète. Les spécifications, le pays de mouture et la disponibilité sont confirmés par écrit dans la cotation.',
    packH: 'Emballages et chargement', packSub: 'Maximum pour un conteneur de 20 pieds, chargé au sol sans palettes. Un chargement courant fait 22 à 24 t ; les palettes ou la limite de poids routière le réduisent. Le nombre final est fixé dans la cotation.', atQuote: 'précisé dans la cotation', cols: ['Emballage', 'Par conteneur', 'Poids net'],
    sack: 'sacs', shrink: 'packs de 10 × 1 kg', ton: 't', kg: 'kg', compareH: 'Quelle farine vous faut-il ?', compareCols: ['Farine', 'Idéale pour', 'Emballages'],
    docsH: 'Documents et conditions', faqH: 'Questions fréquentes', moreH: 'À lire avant de commander', marketsH: 'Approvisionnement par pays', marketsSub: 'Choisissez votre pays pour voir le port et l’acheminement.',
    pick: "Choisir l'emballage", facts: [['Commande minimale', '1 conteneur de 20 pieds'], ['Incoterms', 'FOB · CFR · CIF'], ['Pays de mouture', 'Égypte']], top: "Vente en gros à l'export", guide: "Guide de l'importateur",
    calc: 'Faites le calcul', pack: 'Produit et emballage', result: 'Résultat',
  },
};

export const PRODUCT_COPY = {
  khabbazo: {
    ar: {name: 'زولانا خبازو', best: 'الخبز والمخبوزات في المخابز والأفران', title: 'دقيق مخابز مصري بالجملة 50 و25 كيلو | زولانا خبازو', h1: 'دقيق مخابز مصري بالجملة: زولانا خبازو',
      desc: 'دقيق مخابز مطحون في مصر، في أكياس 50 و25 كجم، بروتين 12.5% فأكثر وجلوتين رطب 25–27%. أقل طلب حاوية 20 قدماً. اطلب عرض سعر إلى مينائك.',
      lead: 'دقيق قمح (طحين) للمخابز، مطحون في مصر ومعبأ في أكياس منسوجة (شوال) 50 أو 25 كجم. للمستوردين وتجار الجملة وسلاسل المخابز.',
      faq: [['ما الفرق بين دقيق المخابز والدقيق متعدد الاستخدامات؟', 'خبازو أعلى بروتيناً (12.5% فأكثر) وجلوتيناً (25–27%)، وهو للمخابز. وأساسي بروتينه 11.5% فأكثر، وهو للطهي والخبز ويتوفر أيضاً في عبوة 1 كجم. اكتب لنا نوع الخبز الذي تنتجه، ونثبّت المواصفات المناسبة في عرض السعر.'], ['كم كيس خبازو في حاوية 20 قدماً؟', 'حتى 480 كيساً من 50 كجم، أو 960 كيساً من 25 كجم، أي حتى 24 طناً صافياً.'], ['هل أستطيع خلط 50 و25 كجم في حاوية واحدة؟', 'اكتب ذلك في طلبك، ونؤكد لك الإمكانية والعدد في عرض السعر.'], ['هل يمكن تدعيم الدقيق بالحديد وحمض الفوليك؟', 'اذكر متطلبات التدعيم في بلدك مع الطلب، ونوضح المتاح في عرض السعر قبل أي التزام.']]},
    en: {name: 'Zollana Khabbazo', best: 'Bread and bakery products', title: 'Egyptian Bread Flour Wholesale, 50kg & 25kg | Zollana Khabbazo', h1: 'Wholesale Egyptian bread flour: Zollana Khabbazo',
      desc: 'Bakery wheat flour milled in Egypt, in 50 kg and 25 kg sacks, min. 12.5% protein and 25–27% wet gluten. Minimum order one 20 ft container. Request a quotation to your port.',
      lead: 'Wheat flour for bakeries, milled in Egypt and packed in woven 50 kg or 25 kg sacks. For importers, wholesalers and bakery chains that buy by the container.',
      faq: [['What is the difference between bread flour and all-purpose flour?', 'Khabbazo has more protein (min. 12.5%) and wet gluten (25–27%) and is made for bakeries. Asasi has min. 11.5% protein, suits both cooking and baking, and also comes in 1 kg packs. Tell us what bread you make and we fix the right specification in the quotation.'], ['How many bags of Khabbazo fit in a 20 ft container?', 'Up to 480 sacks of 50 kg or 960 sacks of 25 kg, up to 24 tonnes net.'], ['Can I mix 50 kg and 25 kg sacks in one container?', 'Write it in your request. We confirm whether it is possible, and the count, in the quotation.'], ['Can the flour be fortified with iron and folic acid?', 'Tell us the fortification rules in your country. The quotation states what is available before you commit.']]},
    fr: {name: 'Zollana Khabbazo', best: 'Pain et produits de boulangerie', title: "Farine boulangère d'Égypte en gros, 50 et 25 kg | Zollana Khabbazo", h1: "Farine boulangère d'Égypte en gros : Zollana Khabbazo",
      desc: 'Farine boulangère moulue en Égypte, en sacs de 50 et 25 kg, min. 12,5 % de protéines, gluten humide 25–27 %. Minimum : un conteneur de 20 pieds. Demandez une cotation.',
      lead: 'Une farine de blé pour boulangeries, moulue en Égypte, en sacs tissés de 50 ou 25 kg. Pour les importateurs, grossistes et chaînes de boulangeries qui achètent au conteneur.',
      faq: [['Quelle différence avec une farine tout usage ?', 'Khabbazo contient plus de protéines (min. 12,5 %) et de gluten humide (25–27 %) ; elle est destinée aux boulangeries. Asasi, à 11,5 % de protéines minimum, convient à la cuisine, à la pâtisserie et au pain, aussi en sachets de 1 kg. Indiquez le pain que vous produisez : nous fixons les spécifications adaptées dans la cotation.'], ['Combien de sacs dans un conteneur de 20 pieds ?', 'Jusqu’à 480 sacs de 50 kg ou 960 sacs de 25 kg, soit jusqu’à 24 tonnes nettes.'], ['Peut-on mélanger sacs de 50 et 25 kg ?', 'Précisez-le dans votre demande. Nous confirmons la faisabilité et le nombre de sacs dans la cotation.'], ['La farine peut-elle être enrichie en fer et acide folique ?', "Indiquez les règles d'enrichissement de votre pays. La cotation précise ce qui est disponible avant tout engagement."]]},
  },
  asasi: {
    ar: {name: 'زولانا أساسي', best: 'الطهي والخبز، والبيع في المتاجر', title: 'دقيق مصري متعدد الاستخدامات بالجملة | زولانا أساسي', h1: 'دقيق متعدد الاستخدامات بالجملة: زولانا أساسي',
      desc: 'دقيق قمح متعدد الاستخدامات في أكياس 50 و25 كجم وعبوات 1 كجم للمتاجر. بروتين 11.5% فأكثر واستخراج 72%. أقل طلب حاوية 20 قدماً.',
      lead: 'دقيق قمح (طحين) مطحون في مصر، للمطعم والمخبز والبيت. أكياس منسوجة (شوال) 50 و25 كجم للجملة، وعبوات ورقية 1 كجم للمتاجر.',
      faq: [['هل يصلح أساسي للخبز؟', 'نعم، هو للطهي والخبز. وإذا كان إنتاجك كله خبزاً ومخبوزات فانظر أيضاً إلى زولانا خبازو.'], ['كيف تُعبأ عبوات 1 كجم؟', 'أكياس ورقية، كل 10 أكياس في ربطة مغلّفة واحدة. وتحمل الحاوية حتى 2,200 ربطة، أي 22,000 عبوة.'], ['كم كيس أساسي في حاوية 20 قدماً؟', 'حتى 480 كيساً من 50 كجم، أو 960 كيساً من 25 كجم، ويُؤكَّد العدد في عرض السعر.'], ['ما مدة الصلاحية؟', '12 شهراً من تاريخ الإنتاج عند التخزين في مكان بارد وجاف. الحرارة العالية تقصّر المدة.']]},
    en: {name: 'Zollana Asasi', best: 'Cooking, baking and retail shelves', title: 'Egyptian All-Purpose Flour Wholesale, 50kg to 1kg | Zollana Asasi', h1: 'Wholesale all-purpose flour: Zollana Asasi',
      desc: 'All-purpose wheat flour in 50 kg and 25 kg sacks and 1 kg retail packs. Min. 11.5% protein, 72% extraction. Minimum order one 20 ft container.',
      lead: 'One flour for restaurants, bakeries and homes, milled in Egypt. Woven 50 kg and 25 kg sacks for wholesalers, and 1 kg paper packs ready for shop shelves.',
      faq: [['Can Asasi be used for bread?', 'Yes, it is for cooking and baking. If you only make bread and bakery products, look at Zollana Khabbazo as well.'], ['How are the 1 kg packs shipped?', 'In paper bags, ten to a shrink pack. A container carries up to 2,200 shrink packs, or 22,000 packs.'], ['How many sacks fit in a 20 ft container?', 'Up to 480 sacks of 50 kg or 960 sacks of 25 kg, confirmed in the quotation.'], ['What is the shelf life?', '12 months from production when stored cool and dry. High heat shortens it.']]},
    fr: {name: 'Zollana Asasi', best: 'Cuisine, pain, pâtisserie et vente en magasin', title: "Farine tout usage d'Égypte en gros, 50, 25 et 1 kg | Zollana Asasi", h1: 'Farine de blé tout usage en gros : Zollana Asasi',
      desc: 'Farine de blé tout usage en sacs de 50 et 25 kg et sachets de 1 kg. Min. 11,5 % de protéines, extraction 72 %. Minimum : un conteneur de 20 pieds.',
      lead: 'Une seule farine pour le restaurant, la boulangerie et la maison, moulue en Égypte. Sacs tissés de 50 et 25 kg pour les grossistes, sachets papier de 1 kg prêts pour les rayons.',
      faq: [['Asasi convient-elle au pain ?', 'Oui, elle sert à la cuisine et à la boulangerie. Pour une production exclusivement boulangère, voyez aussi Zollana Khabbazo.'], ['Comment sont expédiés les sachets de 1 kg ?', 'En sachets papier, par packs filmés de dix. Un conteneur contient jusqu’à 2 200 packs, soit 22 000 sachets.'], ['Combien de sacs dans un conteneur de 20 pieds ?', 'Jusqu’à 480 sacs de 50 kg ou 960 sacs de 25 kg, nombre confirmé dans la cotation.'], ['Quelle est la durée de conservation ?', '12 mois après production, au frais et au sec. Une forte chaleur réduit cette durée.']]},
  },
  kamel: {
    ar: {name: 'زولانا كامل', best: 'الخبز الكامل والمخبوزات الغنية بالنخالة', title: 'دقيق قمح كامل مصري بالجملة | زولانا كامل', h1: 'دقيق قمح كامل بالجملة: زولانا كامل',
      desc: 'دقيق القمح الكامل بالجملة في أكياس 50 و10 كجم وعبوات 1 كجم للمتاجر. أقل طلب حاوية 20 قدماً. اطلب عرض سعر إلى مينائك.',
      lead: 'دقيق (طحين) من حبة القمح كاملة بنخالتها وجنينها، للخبز الكامل. أكياس 50 و10 كجم للمخابز، وعبوات 1 كجم للمتاجر.',
      faq: [['لماذا صلاحية الدقيق الكامل أقصر؟', 'لأنه يحتفظ بجنين القمح وزيته. المدة تبدأ من تاريخ الإنتاج، فاحسب منها وقت الشحن والتخليص.'], ['ما العبوات المتاحة؟', 'كيس 50 كجم، وكيس 10 كجم، وعبوة ورقية 1 كجم في ربطة من 10.'], ['ما أقل كمية؟', 'حاوية واحدة 20 قدماً.'], ['كم عبوة في الحاوية؟', 'حتى 480 كيساً من 50 كجم، أو 2,400 كيس من 10 كجم، أو 2,200 ربطة (10 × 1 كجم). ويُؤكَّد العدد في عرض السعر.']]},
    en: {name: 'Zollana Kamel', best: 'Whole-grain bread', title: 'Egyptian Whole Wheat Flour Wholesale, 50kg to 1kg | Zollana Kamel', h1: 'Wholesale whole wheat flour: Zollana Kamel',
      desc: 'Whole wheat flour in bulk: 50 kg and 10 kg sacks and 1 kg retail packs. Minimum order one 20 ft container. Request a quotation to your port.',
      lead: 'Flour from the whole wheat grain, bran and germ included, for whole-grain bread. 50 kg and 10 kg sacks for bakeries, 1 kg packs for shops.',
      faq: [['Why is the shelf life shorter?', 'Whole wheat flour keeps the germ and its oil. Shelf life runs from production, so allow for sailing and clearance time when you plan your stock.'], ['Which packs are available?', '50 kg sacks, 10 kg sacks and 1 kg paper bags in shrink packs of ten.'], ['What is the minimum order?', 'One 20 ft container.'], ['How many packs fit in a container?', 'Up to 480 sacks of 50 kg, 2,400 sacks of 10 kg or 2,200 shrink packs of 10 × 1 kg, confirmed in the quotation.']]},
    fr: {name: 'Zollana Kamel', best: 'Pain complet', title: "Farine complète d'Égypte en gros, 50, 10 et 1 kg | Zollana Kamel", h1: 'Farine complète en gros : Zollana Kamel',
      desc: 'Farine complète de blé en gros : sacs de 50 et 10 kg, sachets de 1 kg pour les magasins. Minimum : un conteneur de 20 pieds. Demandez une cotation.',
      lead: 'Une farine issue du grain entier, avec le son et le germe, pour le pain complet. Sacs de 50 et 10 kg pour les boulangeries, sachets de 1 kg pour les magasins.',
      faq: [['Pourquoi se conserve-t-elle moins longtemps ?', 'La farine complète garde le germe et son huile. La durée court dès la production : comptez le transport et le dédouanement.'], ['Quels emballages ?', 'Sacs de 50 kg, sacs de 10 kg et sachets papier de 1 kg en packs filmés de dix.'], ['Quelle est la commande minimale ?', 'Un conteneur de 20 pieds.'], ['Combien par conteneur ?', 'Jusqu’à 480 sacs de 50 kg, 2 400 sacs de 10 kg ou 2 200 packs de 10 × 1 kg, nombre confirmé dans la cotation.']]},
  },
};

export const GUIDE_COPY = {
  price: {
    slug: 'flour-price-per-ton',
    ar: {short: 'كيف يُحسب سعر طن الدقيق', title: 'سعر طن الدقيق للاستيراد: كيف يُحسب عرض السعر؟ | SEPTLION', h1: 'سعر طن الدقيق للاستيراد: كيف يُحسب؟',
      desc: 'ما الذي يرفع سعر طن الدقيق المستورد أو يخفضه، والفرق بين FOB وCFR وCIF، وحاسبة تحوّل سعر الطن إلى سعر الكيس والحاوية.',
      lead: 'سعر الطن المستورد ليس رقماً واحداً. يتغيّر مع الصنف والعبوة والكمية والميناء وشرط الشحن. هنا تعرف ما يدخل فيه، وتقارن بين العروض بطريقة صحيحة.',
      calcSub: 'اكتب سعر الطن من أي عرض عندك، بأي عملة.', input: 'سعر الطن في العرض', per: ['سعر الوحدة', 'قيمة الحاوية'], empty: 'اكتب سعر الطن لترى النتيجة.',
      partsH: 'ما الذي يحدد السعر؟', parts: [['الصنف والمواصفات', 'نسبة البروتين والاستخراج والتدعيم تغيّر تكلفة الطحن.'], ['العبوة', 'تعبئة الطن في عبوات 1 كجم تكلّف أكثر من تعبئته في أكياس 50 كجم.'], ['الكمية', 'عدد الحاويات وتكرار الطلب يؤثران في السعر والشحن.'], ['الميناء', 'أجرة الشحن تختلف من ميناء إلى آخر ومن أسبوع إلى آخر.'], ['سوق القمح', 'سعر القمح يتحرك، لذلك لكل عرض مدة صلاحية.'], ['الدفع', 'طريقة الدفع وموعده جزء من الاتفاق.']],
      termsH: 'قارن العروض على الشرط نفسه', termsSub: 'عرض FOB الأرخص قد يصبح أغلى بعد إضافة الشحن. اطلب الشرط نفسه من كل مورد. وتأمين CIF يغطي الحد الأدنى ما لم يُتفق على غيره. وفي الشروط الثلاثة تنتقل المخاطر إليك عند تحميل البضاعة على السفينة في ميناء التصدير.', termsCols: ['يشمل السعر', 'FOB', 'CFR', 'CIF'],
      terms: ['الدقيق والتعبئة', 'التحميل في ميناء التصدير', 'الشحن البحري إلى مينائك', 'التأمين على الشحنة', 'الجمارك والرسوم في بلدك'],
      faq: [['كم سعر طن الدقيق اليوم؟', 'لا ننشر رقماً عاماً، لأنه لن يكون دقيقاً لمينائك وكميتك. أرسل الطلب ويصلك سعر محدد لوجهتك.'], ['كيف أحوّل سعر الطن إلى سعر الكيس؟', 'اقسم على 20 لكيس 50 كجم، وعلى 40 لكيس 25 كجم، وعلى 100 لكيس 10 كجم.'], ['هل يشمل عرض CIF الجمارك؟', 'لا. الجمارك والضرائب والتخليص في بلد الوصول على المشتري في FOB وCFR وCIF.'], ['ما أقل كمية لطلب عرض سعر؟', 'حاوية واحدة 20 قدماً.']]},
    en: {short: 'How the price per ton is built', title: 'Wheat Flour Price per Ton: How an Import Quote Is Built | SEPTLION', h1: 'Wheat flour price per ton: how an import quote is built',
      desc: 'What moves the price per ton of imported wheat flour, how FOB, CFR and CIF differ, and a calculator from price per ton to price per bag and per container.',
      lead: 'There is no single price per ton for imported flour. It changes with the product, pack, quantity, port and Incoterm. Here is what goes into it, and how to compare offers fairly.',
      calcSub: 'Enter the price per ton from any offer you hold, in any currency.', input: 'Price per ton in the offer', per: ['Price per unit', 'Container value'], empty: 'Enter a price per ton to see the result.',
      partsH: 'What sets the price', parts: [['Product and specification', 'Protein, extraction rate and fortification change the milling cost.'], ['Pack', '1 kg bags need more packing than a 50 kg sack for the same weight.'], ['Quantity', 'The number of containers and how often you order affect price and freight.'], ['Port', 'Freight differs from port to port and from week to week.'], ['Wheat market', 'Wheat prices move, so every offer has a validity date.'], ['Payment', 'The payment method and timing are part of the agreement.']],
      termsH: 'Compare offers on the same Incoterm', termsSub: 'A cheaper FOB offer can end up dearer once freight is added. Ask every supplier for the same term. CIF insurance is minimum cover unless agreed otherwise. Under all three, risk passes to you once the goods are on board at the export port.', termsCols: ['Included in the price', 'FOB', 'CFR', 'CIF'],
      terms: ['Flour and packing', 'Loading at the export port', 'Sea freight to your port', 'Cargo insurance', 'Customs and duties in your country'],
      faq: [['What is the price of wheat flour per ton today?', 'We do not publish a general figure, because it would not be right for your port and volume. Send your request and receive a price for your destination.'], ['How do I turn a price per ton into a price per bag?', 'For a metric ton (1,000 kg), divide by 20 for a 50 kg sack, by 40 for a 25 kg sack and by 100 for a 10 kg sack.'], ['Does a CIF price include customs duty?', 'No. Under FOB, CFR and CIF the buyer pays duty, taxes and clearance in the destination country.'], ['What is the smallest quantity you quote?', 'One 20 ft container.']]},
    fr: {short: 'Comment se calcule le prix à la tonne', title: 'Prix de la farine de blé à la tonne : comprendre une cotation | SEPTLION', h1: 'Prix de la farine à la tonne : comment se calcule une cotation',
      desc: "Ce qui fait varier le prix de la tonne de farine importée, la différence entre FOB, CFR et CIF, et un calculateur du prix par sac et par conteneur.",
      lead: "Il n'existe pas un prix unique à la tonne. Il varie selon le produit, l'emballage, la quantité, le port et l'Incoterm. Voici ce qu'il comprend et comment comparer les offres.",
      calcSub: "Saisissez le prix à la tonne d'une offre reçue, dans n'importe quelle devise.", input: "Prix à la tonne dans l'offre", per: ["Prix par unité", 'Valeur du conteneur'], empty: 'Saisissez un prix à la tonne pour voir le résultat.',
      partsH: 'Ce qui détermine le prix', parts: [['Produit et spécifications', "Protéines, taux d'extraction et enrichissement modifient le coût de mouture."], ['Emballage', "À poids égal, les sachets de 1 kg demandent plus d'emballage qu'un sac de 50 kg."], ['Quantité', 'Le nombre de conteneurs et la fréquence influencent le prix et le fret.'], ['Port', "Le fret change d'un port à l'autre et d'une semaine à l'autre."], ['Marché du blé', 'Le prix du blé évolue : chaque offre a une date de validité.'], ['Paiement', "Le mode et le délai de paiement font partie de l'accord."]],
      termsH: 'Comparez avec le même Incoterm', termsSub: 'Une offre FOB moins chère peut coûter plus une fois le fret ajouté. Demandez le même Incoterm à chaque fournisseur. L’assurance CIF est minimale sauf accord contraire. Dans les trois cas, le risque vous est transféré dès la mise à bord au port d’export.', termsCols: ['Compris dans le prix', 'FOB', 'CFR', 'CIF'],
      terms: ['Farine et emballage', "Chargement au port d'export", "Fret maritime jusqu'à votre port", 'Assurance de la marchandise', 'Douane et taxes dans votre pays'],
      faq: [["Quel est le prix de la tonne de farine aujourd'hui ?", "Nous ne publions pas de chiffre général : il ne serait pas juste pour votre port et votre volume. Envoyez votre demande pour recevoir un prix adapté."], ['Comment passer du prix à la tonne au prix du sac ?', 'Divisez par 20 pour un sac de 50 kg, par 40 pour 25 kg et par 100 pour 10 kg.'], ['Le prix CIF comprend-il la douane ?', "Non. En FOB, CFR et CIF, l'acheteur paie les droits, taxes et le dédouanement dans son pays."], ['Quelle est la quantité minimale pour une cotation ?', 'Un conteneur de 20 pieds.']]},
  },
  container: {
    slug: 'flour-bags-in-20ft-container',
    ar: {short: 'كم كيس دقيق في الحاوية', title: 'كم كيس دقيق في حاوية 20 قدم؟ الأعداد بالوزن والعبوة | SEPTLION', h1: 'كم كيس دقيق في حاوية 20 قدماً؟',
      desc: 'حاوية 20 قدماً تحمل حتى 480 كيساً من الدقيق زنة 50 كجم أو 960 كيساً زنة 25 كجم. جدول لكل العبوات وحاسبة لعدد الحاويات التي تحتاجها.',
      answer: 'حتى 480 كيساً من 50 كجم، أو 960 كيساً من 25 كجم.', lead: 'أي 24 طناً صافياً كحد أقصى، مع الرص على الأرض بدون طبليات. والتفاصيل في الجدول.',
      calcSub: 'اكتب الكمية التي تحتاجها بالطن.', input: 'الكمية بالطن', per: ['أقل عدد حاويات', 'العدد الكلي'], empty: 'اكتب الكمية بالطن لترى النتيجة.', full: 'كاملة',
      tipsH: 'قبل أن تثبّت الكمية', tips: ['اسأل عن حد الوزن على الطرق في بلدك. بعض الدول تحدد وزن الشاحنة، فيقل عدد الأكياس في الحاوية.', 'الوزن في الجدول هو وزن الدقيق الصافي، ولا يشمل وزن الأكياس أو الحاوية.', 'اطلب كتابة العدد والوزن الصافي والإجمالي في عرض السعر وقائمة التعبئة.', 'احسب الكمية حسب سرعة بيعك ومدة الصلاحية: 12 شهراً للدقيق الأبيض و6 أشهر للكامل.'],
      faq: [['كم طن دقيق في حاوية 20 قدماً؟', 'من 22 إلى 24 طناً صافياً في أكياس 50 و25 كجم مرصوصة على الأرض. وتقل مع الطبليات.'], ['كم كيس 25 كيلو في حاوية 20 قدماً؟', 'حتى 960 كيساً.'], ['كم عبوة 1 كيلو في الحاوية؟', 'حتى 22,000 عبوة، مجمّعة في 2,200 ربطة من 10 عبوات.'], ['كم كيس دقيق في الطن؟', '20 كيساً من 50 كجم، أو 40 كيساً من 25 كجم.'], ['هل تحمل حاوية 40 قدماً ضعف الكمية؟', 'لا. مساحتها نحو الضعف، لكن الدقيق يصل إلى حد الوزن أولاً.'], ['هل العدد نهائي؟', 'لا، هو الحد الأقصى. العدد النهائي يُكتب في عرض السعر حسب العبوة وحد الوزن في بلدك.']]},
    en: {short: 'How many bags fit in a container', title: 'How Many 50kg Flour Bags Fit in a 20ft Container? | SEPTLION', h1: 'How many bags of flour fit in a 20 ft container?',
      desc: 'A 20 ft container carries up to 480 flour bags of 50 kg or 960 bags of 25 kg. See every pack size, and work out how many containers you need.',
      answer: 'Up to 480 bags of 50 kg, or 960 bags of 25 kg.', lead: 'That is 24 tonnes net at most, loaded on the floor without pallets. The table gives the details.',
      calcSub: 'Enter the quantity you need in tonnes.', input: 'Quantity in tonnes', per: ['Minimum containers', 'Total count'], empty: 'Enter a quantity in tonnes to see the result.', full: 'full',
      tipsH: 'Before you fix the quantity', tips: ['Ask about the road weight limit in your country. Where trucks are limited, fewer bags go in each container.', 'Weights in the table are net flour, without the bags or the container itself.', 'Have the count, net weight and gross weight written in the quotation and packing list.', 'Match the quantity to how fast you sell and to shelf life: 12 months for white flour, 6 months for whole wheat.'],
      faq: [['How many tonnes of flour fit in a 20 ft container?', 'Typically 22 to 24 tonnes net in 50 kg and 25 kg sacks loaded on the floor. Pallets reduce it.'], ['How many 25 kg bags fit in a 20 ft container?', 'Up to 960 bags.'], ['How many 1 kg packs fit in a container?', 'Up to 22,000 packs, in 2,200 shrink packs of ten.'], ['How many bags of flour are in a metric ton?', '20 bags of 50 kg, or 40 bags of 25 kg.'], ['Does a 40 ft container carry twice as much flour?', 'No. It has about twice the space, but flour reaches the weight limit first.'], ['Is the count final?', 'No, it is a maximum. The final count is written in the quotation, based on the pack and the weight limit in your country.']]},
    fr: {short: 'Combien de sacs dans un conteneur', title: 'Combien de sacs de farine dans un conteneur 20 pieds ? | SEPTLION', h1: 'Combien de sacs de farine dans un conteneur de 20 pieds ?',
      desc: 'Un conteneur de 20 pieds contient jusqu’à 480 sacs de farine de 50 kg ou 960 sacs de 25 kg. Tableau par emballage et calculateur de conteneurs.',
      answer: 'Jusqu’à 480 sacs de 50 kg, ou 960 sacs de 25 kg.', lead: "Soit 24 tonnes nettes au maximum, chargées au sol sans palettes. Le tableau donne le détail.",
      calcSub: 'Saisissez la quantité voulue en tonnes.', input: 'Quantité en tonnes', per: ['Conteneurs, au minimum', 'Nombre total'], empty: 'Saisissez une quantité en tonnes pour voir le résultat.', full: 'complet',
      tipsH: 'Avant de fixer la quantité', tips: ['Vérifiez la limite de poids routier dans votre pays. Si elle est basse, chaque conteneur contient moins de sacs.', 'Les poids du tableau sont nets, sans les sacs ni le conteneur.', 'Faites inscrire le nombre, le poids net et le poids brut dans la cotation et la liste de colisage.', 'Adaptez la quantité à vos ventes et à la conservation : 12 mois pour la farine blanche, 6 mois pour la complète.'],
      faq: [['Combien de tonnes de farine dans un conteneur de 20 pieds ?', 'En général 22 à 24 tonnes nettes en sacs de 50 et 25 kg chargés au sol. Les palettes réduisent ce poids.'], ['Combien de sacs de 25 kg ?', 'Jusqu’à 960 sacs.'], ['Combien de sachets de 1 kg ?', 'Jusqu’à 22 000 sachets, en 2 200 packs de dix.'], ['Combien de sacs dans une tonne de farine ?', '20 sacs de 50 kg, ou 40 sacs de 25 kg.'], ['Un conteneur de 40 pieds contient-il deux fois plus de farine ?', 'Non. Il offre environ deux fois plus de volume, mais la farine atteint d’abord la limite de poids.'], ['Ce nombre est-il définitif ?', "Non, c'est un maximum. Le nombre final figure dans la cotation, selon l'emballage et la limite de poids de votre pays."]]},
  },
};

const NB = '\u00a0';
/** French spacing (« Prix : 5 % ») through a whole set of texts, including the ones written as functions. */
export const french = v => typeof v === 'string' ? v.replace(/ ([?!:;%»])/g, NB + '$1').replace(/« /g, '«' + NB) : typeof v === 'function' ? (...a) => french(v(...a)) : Array.isArray(v) ? v.map(french) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, french(x)])) : v;
UI.fr = french(UI.fr);
for (const c of [...Object.values(PRODUCT_COPY), ...Object.values(GUIDE_COPY)]) c.fr = french(c.fr);
