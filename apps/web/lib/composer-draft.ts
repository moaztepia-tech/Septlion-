import {normalizeSupplyPlan, SupplyPlan} from './supply-plan';
import {PLACES_FR, extractRequirement, mergeRequirementInput} from './requirement-input';
import {say, type Lang} from './composer-fr';
import type {TradeWorkspace} from './trade-transaction';

export const COMPOSER_DRAFT_KEY = 'septlion_composer_draft_v2';
export const requirementFields = ['product', 'application', 'quantity', 'packing', 'destination', 'incoterm', 'payment'] as const;
export type RequirementField = typeof requirementFields[number];
export type RequirementData = Partial<Record<RequirementField, string>>;
export type FeedContext = {
  source: 'product_feed'; createdAt?: string; catalogProductId?:string; variants?:{skuId:string;containers:number}[];
  product: {id: string; name: string; nameEn: string; packing: string};
  containerCount: number; containerSize?: '20' | '40'; septlionScale: string; incoterm: string;
  destination: {port: string; country: string; code: string}; paymentPreference: string;
  buyer: {name: string; company: string; whatsapp: string; email: string | null; whatsappStatus: string};
};
export type ComposerDraft = {
  composerVisited?: boolean;
  version: 2; id: string; ownerId?: string; data: RequirementData; feed: FeedContext | null;
  messages: Array<{role: 'user' | 'assistant'; text: string}>;
  supplyPlan?: SupplyPlan | null;
  input: string; notes: string; savedRequirementId?: string;
  reorder?: {transactionId: string; unit: string; testOnly: boolean};
  // Fields the buyer said they do not know yet («ما أدري»): kept as not decided, never asked again.
  unknown?: RequirementField[];
  // How many times each question was shown; picks the next wording so no question repeats word for word.
  asked?: Partial<Record<RequirementField, number>>;
  lastAsked?: RequirementField; lastQuestion?: string;
  containerSize?: '20' | '40' | 'unknown';
};
export function isFeedContext(value: unknown): value is FeedContext {
  if (!value || typeof value !== 'object') return false;
  const feed = value as FeedContext;
  return feed.source === 'product_feed' && Number.isInteger(feed.containerCount) && feed.containerCount > 0
    && !!feed.product && ['id','name','nameEn','packing'].every(key => typeof feed.product[key as keyof FeedContext['product']] === 'string')
    && !!feed.destination && ['port','country','code'].every(key => typeof feed.destination[key as keyof FeedContext['destination']] === 'string')
    && (feed.containerSize === undefined || feed.containerSize === '20' || feed.containerSize === '40')
    && typeof feed.incoterm === 'string' && typeof feed.paymentPreference === 'string' && !!feed.buyer && typeof feed.buyer.company === 'string';
}

export function emptyComposerDraft(id: string): ComposerDraft {
  return {version: 2, id, data: {}, feed: null, messages: [], input: '', notes: ''};
}
export function draftFromFeed(feed: FeedContext, id: string): ComposerDraft {
  return {...emptyComposerDraft(id), feed, data: {
    product: feed.product.nameEn, quantity: feed.containerCount + ' FCL',
    // A list of available packs is not a buyer's selected pack.
    ...(!feed.product.packing.includes('·') ? {packing: feed.product.packing} : {}),
    ...(feed.product.id === 'flour-bakery' ? {application: 'Bakery'} : {}),
    destination: feed.destination.port || feed.destination.country, incoterm: feed.incoterm,
    ...(feed.paymentPreference !== 'UNSPECIFIED' ? {payment: feed.paymentPreference} : {}),
  }};
}
export function draftFromReorder(workspace: TradeWorkspace, id: string): ComposerDraft {
  if (workspace.item.status !== 'COMPLETED' || !workspace.commercialLock) throw new Error('إعادة الطلب متاحة بعد اكتمال الصفقة.');
  const snapshot = workspace.commercialLock.snapshot, first = snapshot.items[0], terms = snapshot.terms;
  if (!first) throw new Error('تعذر قراءة التكوين المعتمد.');
  const unit = normalizeQuantityUnit(first.unit);
  return {...emptyComposerDraft(id), reorder: {transactionId: workspace.item.id, unit, testOnly: workspace.item.testOnly}, data: {
    product: snapshot.product || first.description, quantity: first.quantity + ' ' + unit,
    packing: String(terms.packing || ''), destination: String(terms.destination || ''), incoterm: String(terms.incoterm || ''), payment: String(terms.payment || ''),
  }};
}
function normalizeQuantityUnit(unit: string) {
  if (/^(FCL|CONTAINERS?|حاوي(?:ة|ات))$/i.test(unit.trim())) return 'FCL';
  if (/^(MT|TONS?|طن)$/i.test(unit.trim())) return 'MT';
  if (/^(KG|كجم|كيلو)$/i.test(unit.trim())) return 'KG';
  return unit.trim().toUpperCase();
}
function reorderQuantityDetails(draft: ComposerDraft, value = draft.data.quantity || '') {
  if (!draft.reorder) return null;
  const text = value.replace(/[٠-٩۰-۹]/g, n => String('٠١٢٣٤٥٦٧٨٩'.includes(n) ? '٠١٢٣٤٥٦٧٨٩'.indexOf(n) : '۰۱۲۳۴۵۶۷۸۹'.indexOf(n)));
  const match = text.trim().match(/^(\d+(?:[.,]\d+)?)\s*(.*)$/);
  if (!match || (match[2] && normalizeQuantityUnit(match[2]) !== draft.reorder.unit)) return null;
  const amount = Number(match[1].replace(',', '.'));
  if (!Number.isFinite(amount) || amount <= 0 || amount > 1000000000 || (['FCL','TEU','FEU'].includes(draft.reorder.unit) && !Number.isInteger(amount))) return null;
  return {amount, unit: draft.reorder.unit};
}
export function quantityDetails(value = ''): {amount: number; unit: string} | null {
  const text = value.replace(/[٠-٩۰-۹]/g, n => String('٠١٢٣٤٥٦٧٨٩'.includes(n) ? '٠١٢٣٤٥٦٧٨٩'.indexOf(n) : '۰۱۲۳۴۵۶۷۸۹'.indexOf(n)));
  const match = text.trim().match(/^(\d+(?:[.,]\d+)?)\s*(FCL|MT|KG|TONS?|TONNES?|CONTAINERS?|CONTENEURS?|حاوي(?:ة|ه|ات)|طن(?:ا|ًا|اً)?|[أا]طنان|كجم|كيلو)$/i);
  if (!match) return null;
  const amount = Number(match[1].replace(',', '.'));
  const unit = /FCL|حاوي|CONT/i.test(match[2]) ? 'FCL' : /KG|كجم|كيلو/i.test(match[2]) ? 'KG' : 'MT';
  if (!Number.isFinite(amount) || amount <= 0 || amount > 1000000000 || (unit === 'FCL' && !Number.isInteger(amount))) return null;
  return {amount, unit};
}
// Only the product, the quantity and the destination are needed to send a request. Packing, trade
// term and payment are optional choices on the summary card; what the buyer leaves open is sent
// as not decided, never as the buyer's choice.
export const chatFields: RequirementField[] = ['product', 'quantity', 'destination'];
export function missingRequirementFields(data: RequirementData): RequirementField[] {
  // Flour is priced by its bag weight, so the founder made it required (14 Dec 2026).
  const fields: RequirementField[] = isFlour(data.product) ? ['product', 'packing', 'quantity', 'destination'] : chatFields;
  return fields.filter(key => key === 'quantity' ? !quantityDetails(data.quantity) : !data[key]?.trim());
}
// The question the chat asks next: the first essential that is neither known nor left open, then
// the trade term once, because CIF and FOB change the price. A trade term left open means the
// team quotes both CIF and FOB.
// Flour is priced by its type and bag weight, so that is asked once, right after the product.
export const isFlour = (product: string = '') => /دقيق|طحين|خبازو|زولانا|flour|farine/i.test(product);
// A quantity the buyer leaves open does not stop the request: it is sent for one container, marked
// as not decided, and the team agrees it with the buyer.
export const quantityOpen = (draft: Pick<ComposerDraft, 'data' | 'unknown'>) => !quantityDetails(draft.data.quantity) && !!draft.unknown?.includes('quantity');
const missingFor = (draft: Pick<ComposerDraft, 'data' | 'unknown'>) => missingRequirementFields(draft.data).filter(f => f !== 'quantity' || !quantityOpen(draft));
const genericFlour = /^\s*(?:دقيق|طحين)(?: قمح| ابيض| أبيض)?\s*$|^\s*(?:wheat )?flour\s*$|^\s*farine(?: de bl[ée])?\s*$/i;
export function chatNext(draft: Pick<ComposerDraft, 'data' | 'unknown'>): RequirementField | undefined {
  const missing = missingFor(draft), core = missing.find(field => !draft.unknown?.includes(field));
  if (core || missing.length) return core;
  return !draft.data.incoterm && !draft.unknown?.includes('incoterm') ? 'incoterm' : undefined;
}
const unknownAnswer = /^(?:و?(?:الله )?(?:ما ادري|مادري|ما بدري|ما اعرف|ماعرف|ما عرف|لا ادري|لا اعرف|مش عارف|معرفش|مش متاكد|مو متاكد|غير متاكد|ما متاكد|لسه ما حددت|لسا ما حددت|ما حددت|بعدين|لاحقا|حسب العرض|على حسب العرض|نحددها لاحقا|نحددها معكم|نحددها معك|نحدده لاحقا|تحدد في العرض|يحدد في العرض|اتركها للعرض|not sure|je ne sais pas|pas sûr|pas sur|plus tard|aucune idée|i dont know|i don't know|dont know|don't know|later|tbd))(?: بعد| الحين| الان| حاليا| encore)?[\s.!،,]*$/i;
// «ما أدري», «مش متأكد», «بعدين», «حسب العرض»: a real answer that leaves the field open.
export function isUnknownAnswer(text: string) {
  return unknownAnswer.test(text.trim().toLowerCase().replace(/[’‘`]/g, "'").replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[ً-ْ]/g, ''));
}
// «خليها 200 بدل 100» or «خليها 200»: the quantity changes and keeps its unit.
export function quantityCorrection(text: string, current = ''): string {
  const q = quantityDetails(current);
  if (!q) return '';
  const t = text.replace(/[٠-٩]/g, n => String('٠١٢٣٤٥٦٧٨٩'.indexOf(n)));
  const m = t.match(/(?:خليها|خليه|اجعلها|اجعله|غيرها|غيره|عدلها|عدله|خلي الكميه|خلي الكمية|make it|change it to)\s*(?:الى|إلى|ل)?\s*(\d+(?:[.,]\d+)?)\s*(?:بدل|بدلا من|بدلاً من|instead of)?/i)
    || t.match(/^\s*(\d+(?:[.,]\d+)?)\s*(?:بدل|بدلا من|بدلاً من|instead of)\s*\d+/i);
  if (!m) return '';
  const amount = Number(m[1].replace(',', '.'));
  if (!Number.isFinite(amount) || amount <= 0 || (q.unit === 'FCL' && !Number.isInteger(amount))) return '';
  return amount + ' ' + q.unit;
}
export function missingComposerFields(draft: ComposerDraft): RequirementField[] {
  if (!draft.reorder) return missingFor(draft);
  return reorderQuantityDetails(draft) ? [] : ['quantity'];
}
export function reorderPayload(draft: ComposerDraft) {
  const quantity = reorderQuantityDetails(draft);
  if (!draft.reorder || !quantity) throw new Error('راجع الكمية باستخدام وحدة الطلب السابق: ' + (draft.reorder?.unit || ''));
  return {transactionId: draft.reorder.transactionId, quantity: quantity.amount, idempotencyKey: draft.id};
}
// CIF and FOB are sea terms: an inland Sudanese city is priced to the port of Port Sudan.
const inlandSudan = /كسلا|القضارف|عطبرة|عطبره|ود مدني|الخرطوم|الأبيض|الابيض|نيالا|kassala|gedaref|atbara|wad madani|khartoum|el obeid|nyala/i;
// A country without a coast is priced to the port its goods land at (the same routes as the home
// page's quotation sheet and the country pages); the road from there is a line of its own.
const landlocked: [RegExp, string, string][] = [
  [/^(?:أوغندا|اوغندا|كمبالا|uganda|kampala|جنوب السودان|جوبا|south sudan|juba)$/i, 'مومباسا', 'Mombasa'],
  [/^(?:رواندا|كيغالي|rwanda|kigali|بوروندي|بوجومبورا|burundi|bujumbura|زامبيا|لوساكا|zambia|lusaka)$/i, 'دار السلام', 'Dar es Salaam'],
  [/^(?:إثيوبيا|اثيوبيا|أديس أبابا|اديس ابابا|ethiopia|addis ababa)$/i, 'جيبوتي', 'Djibouti'],
  [/^(?:تشاد|نجامينا|انجمينا|chad|n'djamena|ndjamena|أفريقيا الوسطى|بانغي|central african republic|bangui)$/i, 'دوالا', 'Douala'],
  [/^(?:مالي|باماكو|mali|bamako)$/i, 'داكار', 'Dakar'],
  [/^(?:بوركينا فاسو|واغادوغو|burkina faso|ouagadougou)$/i, 'أبيدجان', 'Abidjan'],
  [/^(?:النيجر|نيامي|niger|niamey)$/i, 'كوتونو', 'Cotonou'],
  [/^(?:زيمبابوي|هراري|zimbabwe|harare)$/i, 'بيرا', 'Beira'],
  [/^(?:مالاوي|ملاوي|malawi)$/i, 'ناكالا', 'Nacala'],
  [/^(?:الرياض|riyadh)$/i, 'الدمام', 'Dammam'],
  [/^(?:نيروبي|nairobi)$/i, 'مومباسا', 'Mombasa'],
  [/^(?:بغداد|baghdad)$/i, 'أم قصر', 'Umm Qasr'],
  [/^(?:دمشق|damascus)$/i, 'اللاذقية', 'Latakia'],
  [/^(?:كينشاسا|kinshasa)$/i, 'ماتادي', 'Matadi'],
  [/^(?:أكرا|accra)$/i, 'تيما', 'Tema'],
  [/^(?:بوتسوانا|botswana|ليسوتو|lesotho|إسواتيني|eswatini)$/i, 'ديربان', 'Durban'],
];
/** The sea port an inland destination is priced to, or '' when the destination has its own. */
export function corridorPort(destination: string | undefined, lang: Lang): string {
  if (!destination) return '';
  if (inlandSudan.test(destination)) return say(lang, 'بورتسودان', 'Port Sudan');
  const port = landlocked.find(([re]) => re.test(destination.trim()));
  return port ? port[lang === 'ar' ? 1 : 2] : '';
}
export function seaPort(destination: string | undefined, lang: Lang) {
  if (!destination) return say(lang, 'وجهتك', 'your destination');
  const port = corridorPort(destination, lang);
  if (port) return (lang === 'ar' ? 'ميناء ' : '') + port;
  return displayRequirementValue('destination', destination, lang);
}
// Heavy foodstuffs ship in the standard 20-foot container, so its size is not asked or offered.
// Flour fills a 20-foot container at about 25 tons, so a quantity in tons also shows as containers.
const heavyGoods = /دقيق|طحين|خبازو|flour|farine|سكر|sugar|sucre|رز|أرز|ارز|rice|riz|قمح|wheat|ذرة|ذره|corn|maize|عدس|lentil|ملح|salt/i;
export function standardContainer(data: RequirementData): '20' | undefined {
  return heavyGoods.test(data.product || '') ? '20' : undefined;
}
export function approxContainers(data: RequirementData): number | undefined {
  const q = quantityDetails(data.quantity);
  if (!q || q.unit !== 'MT' || !/دقيق|طحين|خبازو|flour|farine/i.test(data.product || '')) return undefined;
  return Math.max(1, Math.ceil(q.amount / 25));
}
export function requirementQuestion(field: RequirementField, lang: Lang, feed: FeedContext | null = null, attempt = 0, data: RequirementData = {}): string {
  const ar: Record<RequirementField, string> = {product: 'ما المنتج الذي تحتاجه؟', application: 'ما استخدام الدقيق: للمخابز أم لاستخدام آخر؟', quantity: 'ما الكمية مع الوحدة؟ مثل 5 حاويات أو 40 طنًا.', packing: feed ? 'أي حجم تعبئة تفضله من الخيارات المتاحة: ' + feed.product.packing + '؟ ويمكنك تحديد تعبئة أخرى.' : 'ما حجم التعبئة الذي تفضله؟ وإن لم تكن متأكدًا اكتب: نحددها معك.', destination: 'إلى أي دولة أو ميناء تريد التوريد؟', incoterm: 'ما شرط الشحن الذي تفضله: CIF أو CFR أو FOB؟', payment: 'ما طريقة الدفع التي تفضلها: L/C أو T/T، أم تُناقش في العرض؟'};
  const en: Record<RequirementField, string> = {product: 'What product do you need?', application: 'How will the flour be used: bakery or another use?', quantity: 'What quantity and unit do you need? For example, 5 containers or 40 tonnes.', packing: feed ? 'Which pack size do you prefer: ' + feed.product.packing + '? You can specify another pack.' : 'What pack size do you prefer? If unsure, say: agree with Septlion.', destination: 'Which country or port should we supply to?', incoterm: 'Which trade term do you prefer: CIF, CFR or FOB?', payment: 'Which payment method do you prefer: L/C, T/T, or discuss in the offer?'};
  const fr: Record<RequirementField, string> = {product: 'De quel produit avez-vous besoin ?', application: 'À quoi servira la farine : boulangerie ou autre usage ?', quantity: 'Quelle quantité, et dans quelle unité ? Par exemple 5 conteneurs ou 40 tonnes.', packing: feed ? 'Quel emballage préférez-vous : ' + feed.product.packing + ' ? Vous pouvez en indiquer un autre.' : 'Quel emballage préférez-vous ? Si vous hésitez, écrivez : à convenir avec Septlion.', destination: 'Vers quel pays ou quel port devons-nous livrer ?', incoterm: 'Quel Incoterm préférez-vous : CIF, CFR ou FOB ?', payment: 'Quel mode de paiement préférez-vous : L/C, T/T, ou à discuter dans l’offre ?'};
  // The three essentials have three wordings: the first ask, after an unclear answer, the last try.
  const product = data.product ? displayRequirementValue('product', data.product, lang) : '';
  const port = corridorPort(data.destination, lang), place = displayRequirementValue('destination', data.destination || '', lang);
  // A buyer who already said «bakery flour» is asked for the bag weight only.
  const anyFlour = genericFlour.test(data.product || '') && !data.application;
  const wordings: Partial<Record<RequirementField, [string, string, string]>> = lang === 'ar' ? {
    product: ['أي منتج تحتاج؟', 'اكتب اسم المنتج كما تعرفه في السوق، أو صف استخدامه.', 'اختر من منتجاتنا، أو صف ما تحتاجه ونكمل مع الفريق.'],
    quantity: ['ما الكمية التقريبية؟ بالطن أو بعدد الحاويات.', (product ? 'سجّلنا ' + product + '، ويبقى' : 'يبقى') + ' تحديد الكمية: كم طنًا أو كم حاوية؟', 'اختر الأقرب، أو اكتب رقمًا تقريبيًا.'],
    destination: ['إلى أي مدينة أو ميناء يكون التوريد؟', 'اكتب اسم المدينة أو الميناء، مثل بورتسودان أو كسلا أو جدة.', 'يكفي اسم البلد، مثل السودان أو السعودية.'],
    packing: [feed ? 'كم وزن الشوال الذي تفضّله: ' + feed.product.packing + '؟' : anyFlour ? 'أي نوع دقيق، وكم وزن الشوال؟ مثلًا: دقيق خبز، 50 كجم.' : 'كم وزن الشوال الذي تفضّله؟', 'اكتب وزن الشوال، مثل 50 كجم أو 25 كجم.', 'اختر وزن الشوال من الأزرار.'],
    incoterm: [(port ? 'السعر البحري إلى ' + place + ' ينتهي في ميناء ' + port + '، والنقل البري من هناك يوضّحه العرض منفصلًا.\n\n' : '') + 'سؤال أخير: السعر شاملًا الشحن والتأمين حتى ' + seaPort(data.destination, lang) + ' (CIF)، أم عند ميناء التحميل وتتولى أنت الشحن (FOB)؟', 'اختر CIF إن كنا نحن من يشحن، أو FOB إن كان لديك شاحن، أو «سعّروا لي الاثنين».', 'اختر من الأزرار، أو «سعّروا لي الاثنين».'],
  } : lang === 'fr' ? {
    product: ['De quel produit avez-vous besoin ?', 'Écrivez le nom du produit tel que vous le connaissez, ou décrivez son usage.', 'Choisissez l’un de nos produits, ou décrivez votre besoin et continuez avec l’équipe.'],
    quantity: ['Quelle quantité, environ ? En conteneurs ou en tonnes.', (product ? 'C’est noté : ' + product + '. Il' : 'Il') + ' reste la quantité : combien de conteneurs ou de tonnes ?', 'Choisissez le plus proche, ou écrivez un chiffre approximatif.'],
    destination: ['Vers quelle ville ou quel port devons-nous livrer ?', 'Écrivez la ville ou le port, par exemple Dakar, Abidjan ou Douala.', 'Le pays suffit, par exemple le Sénégal ou le Cameroun.'],
    packing: [feed ? 'Quel poids de sac préférez-vous : ' + feed.product.packing + ' ?' : anyFlour ? 'Quel type de farine, et quel poids de sac ? Par exemple : farine boulangère, 50 kg.' : 'Quel poids de sac préférez-vous ?', 'Écrivez le poids du sac, par exemple 50 kg ou 25 kg.', 'Choisissez le poids du sac avec les boutons.'],
    incoterm: [(port ? place + ' : le prix maritime s’arrête au port, ' + port + '. L’offre indiquera le transport terrestre séparément.\n\n' : '') + 'Dernière question : un prix avec fret et assurance jusqu’à destination, ' + seaPort(data.destination, lang) + ' (CIF), ou au port de chargement, le transport étant à votre charge (FOB) ?', 'Choisissez CIF si nous expédions, FOB si vous avez un transitaire, ou « Chiffrer les deux ».', 'Choisissez un bouton, ou « Chiffrer les deux ».'],
  } : {
    product: ['Which product do you need?', 'Write the product name as you know it, or describe what it is for.', 'Pick one of our products, or describe what you need and continue with the team.'],
    quantity: ['Roughly how much do you need? In containers or tonnes.', (product ? 'Got ' + product + '. Only' : 'Only') + ' the number is left: how many containers or tonnes?', 'Pick the closest, or type a rough number.'],
    destination: ['Which city or port should we supply to?', 'Write the city or port, for example Mombasa, Dar es Salaam or Jeddah.', 'The country alone is enough, for example Sudan or Saudi Arabia.'],
    packing: [feed ? 'Which bag weight do you prefer: ' + feed.product.packing + '?' : anyFlour ? 'Which flour type, and what bag weight? For example: bread flour, 50 kg.' : 'Which bag weight do you prefer?', 'Write the bag weight, such as 50 kg or 25 kg.', 'Pick the bag weight from the buttons.'],
    incoterm: [(port ? 'For ' + place + ', the sea price ends at the port of ' + port + '. The offer will set out inland transport separately.\n\n' : '') + 'One last question: a price including freight and insurance to ' + seaPort(data.destination, lang) + ' (CIF), or at the loading port with you arranging shipping (FOB)?', 'Choose CIF if we ship, FOB if you have a forwarder, or «Quote both».', 'Pick a button, or «Quote both».'],
  };
  const options = wordings[field];
  if (options) return options[Math.min(Math.max(attempt, 0), 2)];
  return ({ar, en, fr})[lang][field];
}
// The next line of the chat: the next essential question (its next wording), or the summary.
export function askNext(draft: ComposerDraft, lang: Lang): {text: string; asked: ComposerDraft['asked']; lastAsked?: RequirementField; lastQuestion?: string} {
  const field = chatNext(draft);
  if (!field) {
    const open = missingFor(draft).map(f => displayLabel(f, lang));
    const text = lang === 'ar'
      ? open.length ? 'نكمل بما لدينا. راجع الملخص؛ نحتاج ' + open.join(' و') + ' قبل الإرسال، ويمكنك كتابتها في أي وقت.' : 'اكتمل طلبك. راجع الملخص أدناه، ثم أضف بيانات التواصل.'
      : lang === 'fr' ? open.length ? 'Nous continuons avec ce que nous avons. Vérifiez le résumé ; il nous manque avant l’envoi : ' + open.join(', ') + '.' : 'Votre demande est complète. Vérifiez le résumé ci-dessous, puis ajoutez vos coordonnées.'
      : open.length ? 'We will continue with what we have. Review the summary; we need the ' + open.join(' and ') + ' before sending.' : 'Your request is complete. Review the summary below, then add your contact details.';
    return {text, asked: draft.asked};
  }
  const n = draft.asked?.[field] || 0;
  const text = requirementQuestion(field, lang, draft.feed, n, draft.data);
  return {text, asked: {...draft.asked, [field]: n + 1}, lastAsked: field, lastQuestion: text};
}
// Only the keys that have a value, so a saved and restored draft stays the same object.
function askState(next: ReturnType<typeof askNext>): Partial<ComposerDraft> {
  return {...(next.asked ? {asked: next.asked} : {}), ...(next.lastAsked ? {lastAsked: next.lastAsked, lastQuestion: next.lastQuestion} : {})};
}
function displayLabel(field: RequirementField, lang: Lang) {
  return (lang === 'ar' ? {product: 'المنتج', application: 'الاستخدام', quantity: 'الكمية', packing: 'التعبئة', destination: 'الوجهة', incoterm: 'شرط الشحن', payment: 'طريقة الدفع'} : lang === 'fr' ? {product: 'produit', application: 'usage', quantity: 'quantité', packing: 'emballage', destination: 'destination', incoterm: 'Incoterm', payment: 'paiement'} : {product: 'product', application: 'use', quantity: 'quantity', packing: 'packing', destination: 'destination', incoterm: 'trade term', payment: 'payment'})[field];
}
// A short confirmation of what this message added, in the company's voice: «سجّلنا زولانا خبازو · 5 حاويات.»
export function echoLine(before: RequirementData, after: RequirementData, lang: Lang) {
  const parts = (['product', 'quantity', 'destination', 'packing', 'incoterm', 'payment'] as RequirementField[])
    .filter(f => after[f] && after[f] !== before[f]).map(f => displayRequirementValue(f, after[f] || '', lang));
  return parts.length ? say(lang, 'سجّلنا ', 'Noted: ') + parts.join(' · ') + '. ' : '';
}
// Greetings, thanks and small talk get a short human answer and the current question.
// They are never stored as a product or any other field.
const smallTalkWords = new RegExp('(?:'+['السلام عليكم(?: ورحمة الله(?: وبركاته)?)?','سلام عليكم','السلام','اريد ان اطلب','أريد أن أطلب','عندي طلب','أبغى أطلب','ابغى اطلب','ابي اطلب','أبي أطلب','الله يعطيك العافية','يعطيك العافية','وعليكم السلام','good evening','ممكن تساعدني','good morning','محتاج مساعدة','how are you','ممكن مساعدة','مساء النور','صباح النور','صباح الخير','مساء الخير','هلا والله','thank you','كيف الحال','كيف حالكم','عندي سؤال','كيف حالك','يا أستاذ','عامل ايه','يا استاذ','من فضلك','لو سمحت','شلونكم','يا أخي','thanks','مرحباً','يا اخي','مرحبًا','please','ممتاز','شكرًا','شكراً','salam','اهلًا','مشكور','مرحبا','أهلًا','شلونك','hello','اهلين','شكرا','إزيك','أوكي','سلام','ازيك','اهلا','اوكي','okay','كيفك','تمام','أهلا','hey','bonjour','bonsoir','salut','merci beaucoup','merci',"s'il vous plaît",'svp','هاي','هلا','طيب','ok','hi'].join('|')+')','gi');
export function smallTalk(text: string): 'salam' | 'thanks' | 'hello' | null {
  const rest = text.toLowerCase().replace(smallTalkWords, ' ').replace(/[\s\p{P}\p{S}]+/gu, '');
  if (rest) return null;
  if (/السلام|سلام|salam/i.test(text)) return 'salam';
  if (/شكر|مشكور|العافية|thank|merci/i.test(text)) return 'thanks';
  return 'hello';
}
// A free-text answer is kept as a field only when it reads like a real answer: letters, not
// keyboard mashing, not a filler word, and a quantity only with a number and unit.
const fillerAnswer = /^(?:خلاص|ايوه|أيوه|ايوا|نعم|لا|طيب|اوك|أوك|تمام|اكيد|أكيد|يب|ههه+|لول|ok|yes|no|oui|non|lol)$/i;
export function clearAnswer(field: RequirementField, text: string): boolean {
  const t = text.trim();
  if (field === 'quantity') return !!quantityDetails(t);
  if (field === 'payment' || field === 'incoterm') return true;
  if (field === 'packing' && /لا أعرف|لا اعرف|غير متأكد|مش متأكد|not sure|ne sais pas|à convenir|تُحدد|تحدد|agree with/i.test(t)) return true;
  // A flour type or bag weight names a number, a weight unit or a flour grade; anything else is unclear.
  if (field === 'packing') return /\d|[٠-٩]|كجم|كيلو|kg|شوال|كيس|خبز|مخابز|حلويات|فاخر|زيرو|بلدي|استخلاص|متعدد|bread|pastry|sac|pain|boulang|pâtiss|all.purpose/i.test(t) && !looksLikeQuestion(t);
  const letters = t.replace(/[^\p{L}]/gu, '');
  if (letters.length < 2 || fillerAnswer.test(t.replace(/[\s\p{P}]+/gu, ''))) return false;
  if (/(.)\1{2,}/u.test(letters) && new Set(letters).size <= 2) return false;
  if (/^[a-z]+$/i.test(letters) && letters.length > 3 && !/[aeiouy]/i.test(letters)) return false;
  // Keyboard runs (asdf, qwer, ضصثق, شسيب) are typing, not words.
  if (/asdf|sdfg|dfgh|qwer|wert|zxcv|hjkl|ضصثق|صثقف|شسيب|سيبل|ئءؤر/i.test(letters)) return false;
  // Arabic words without a single long vowel or ta marbuta (كسبشس) are not words.
  if (/^[\u0621-\u064A]+$/.test(letters) && letters.length > 3 && !/[اوىيةأإآؤئ]/.test(letters)) return false;
  return !looksLikeQuestion(t);
}
export function answerRequirement(draft: ComposerDraft, text: string, lang: Lang): ComposerDraft {
  const answer = text.trim();
  if (!answer) return draft;
  const parsed = extractRequirement(answer);
  if (draft.reorder) {
    const directQuantity = reorderQuantityDetails(draft, answer);
    const quantity = parsed.quantity || (directQuantity ? directQuantity.amount + ' ' + directQuantity.unit : draft.data.quantity);
    return {...draft, data: {...draft.data, quantity}, input: '', messages: [...draft.messages, {role: 'user' as const, text: answer}, {role: 'assistant' as const, text: lang === 'fr' ? 'Cette commande reprend la configuration approuvée. Vous pouvez changer la quantité en ' + draft.reorder.unit + ' avant l’envoi. Pour un autre besoin, commencez une nouvelle demande.' : lang === 'ar' ? 'إعادة الطلب تحتفظ بالتكوين المعتمد. يمكنك تعديل الكمية بوحدة ' + draft.reorder.unit + '؛ راجعها قبل إرسال الطلب. لاحتياج مختلف، ابدأ طلبًا جديدًا.' : 'Reorder preserves the approved configuration. You can change the quantity in ' + draft.reorder.unit + ' before sending. Start a new request for different requirements.'}].slice(-100)};
  }
  const ar = lang === 'ar';
  // Every reply ends with the next question (its next wording) or the summary line.
  const reply = (state: ComposerDraft, lead: string): ComposerDraft => {
    const next = askNext(state, lang);
    return {...state, ...askState(next), input: '',
      messages: [...draft.messages, {role: 'user' as const, text: answer}, {role: 'assistant' as const, text: (lead.trim() ? lead.trim() + '\n\n' + next.text : next.text).trim()}].slice(-100)};
  };
  const talk = smallTalk(answer);
  // A greeting or thanks is answered and never stored as a product or any other field.
  if (talk) return reply(draft, talk === 'salam' && ar ? 'وعليكم السلام ورحمة الله. ' : talk === 'thanks' ? say(lang, 'العفو. ', 'You are welcome. ') : say(lang, 'أهلًا بك. ', 'Hello. '));
  const data: RequirementData = mergeRequirementInput(answer, draft.data);
  const corrected = quantityCorrection(answer, draft.data.quantity);
  if (corrected) {data.quantity = corrected; parsed.quantity = corrected;}
  // A trade term or payment named inside a question («ما الفرق بين CIF و FOB؟») is not a choice.
  if (looksLikeQuestion(answer)) for (const term of ['incoterm', 'payment'] as const) {
    if (parsed[term]) {if (draft.data[term]) data[term] = draft.data[term]; else delete data[term]; delete parsed[term];}
  }
  const next = chatNext(draft);
  if (looksLikeQuestion(answer) && Object.keys(parsed).length === 0) {
    const holding = say(lang, 'سؤال في محله. الأسعار والمواعيد وشروط الدفع تصلك في عرض سبتليون المكتوب بعد مراجعة طلبك.', 'Good question. Prices, dates and payment terms come in Septlion\'s written offer after your request is reviewed.');
    // The question already on screen stays as it was, so it is not shown twice in new words.
    if (draft.lastQuestion && draft.lastAsked === next) return {...draft, input: '', messages: [...draft.messages, {role: 'user' as const, text: answer}, {role: 'assistant' as const, text: holding + '\n\n' + draft.lastQuestion}].slice(-100)};
    return reply(draft, holding + '\n\n');
  }
  const unknown = (draft.unknown || []).filter(f => !data[f]);
  // The trade term is asked once: CIF or FOB is the choice; «الاثنين», «ما أدري» or anything
  // unclear means the team quotes both, and it is not asked again.
  if (next === 'incoterm' && !parsed.incoterm && Object.keys(parsed).length === 0) {
    return reply({...draft, data, unknown: [...unknown, 'incoterm']}, say(lang, 'سجّلنا طلب سعرين: CIF وFOB. ', 'Fine, we will quote both CIF and FOB. '));
  }
  // The destination is needed to price the request: the first «ما أدري» gets help (the country is
  // enough); only the second leaves it open, and the request cannot be sent without it.
  if (next === 'destination' && !parsed.destination && isUnknownAnswer(answer) && !(draft.unknown || []).includes('destination') && (draft.asked?.destination || 0) < 3) {
    return reply({...draft, data, asked: {...draft.asked, destination: 2}}, say(lang, 'لا بأس. ', 'No problem. '));
  }
  // The bag weight is required: «ما أدري» gets the choices again, never a skip.
  if (next === 'packing' && !parsed.packing && isUnknownAnswer(answer)) {
    return reply({...draft, data, asked: {...draft.asked, packing: 2}}, say(lang, 'نحتاج وزن الشوال لتسعير الطلب.', 'We need the bag weight to price the request.'));
  }
  // The first «ما أدري» about the quantity gets help (the closest number is enough); the second
  // leaves it open, and the request goes for one container until the team agrees it.
  if (next === 'quantity' && !parsed.quantity && isUnknownAnswer(answer) && (draft.asked?.quantity || 0) < 3) {
    return reply({...draft, data, asked: {...draft.asked, quantity: 2}}, say(lang, 'لا بأس. ', 'No problem. '));
  }
  // «ما أدري»: the field is left open; that question is not asked again.
  if (next && !parsed[next] && isUnknownAnswer(answer)) {
    return reply({...draft, data, unknown: [...unknown, next]}, say(lang, 'لا بأس، نتركها الآن. ', 'No problem, we can leave it for now. '));
  }
  // An unclear answer gets the next wording of the same question; after the third try the
  // field is left for the team instead of asking again.
  if (next && !parsed[next] && Object.keys(parsed).length === 0 && !clearAnswer(next, answer)) {
    if ((draft.asked?.[next] || 0) >= 3 && next !== 'packing') return reply({...draft, data, unknown: [...unknown, next]}, say(lang, 'لا بأس، نكمل وتحددها مع الفريق. ', 'No problem, the team will settle it with you. '));
    return reply({...draft, data}, (draft.asked?.[next] || 0) === 0 ? (say(lang, 'لم يتضح لنا المقصود. ', 'That was not clear to us. ')) : '');
  }
  if (next && !parsed[next] && Object.keys(parsed).length === 0) data[next] = answer;
  // The use of a bakery flour is known from its name («خبازو»), so it is not asked.
  if (!data.application && /خبازو|مخابز|bakery|boulang/i.test((data.product || '') + ' ' + answer) && /flour|farine|دقيق|طحين|خبازو/i.test((data.product || '') + ' ' + answer)) data.application = 'Bakery';
  const salam = ar && /^\s*(?:ال)?سلام عليكم/.test(answer) ? 'وعليكم السلام. ' : '';
  return reply({...draft, data, unknown: unknown.filter(f => !data[f])}, salam + echoLine(draft.data, data, lang));
}
export function requirementPayload(draft: ComposerDraft, lang?: Lang): Record<string, unknown> {
  if (missingFor(draft).length) throw new Error(isFlour(draft.data.product) ? 'أكمل المنتج ووزن الشوال والكمية والوجهة قبل الإرسال.' : 'أكمل المنتج والكمية والوجهة قبل الإرسال.');
  const quantity = quantityDetails(draft.data.quantity) || {amount: 1, unit: 'FCL'};
  // The server still needs a trade term and a payment value. What the buyer did not choose is sent
  // as a placeholder and marked «not decided» in the facts and the notes, never as their choice.
  const incoterm = ['CIF', 'CFR', 'FOB'].includes(draft.data.incoterm || '') ? draft.data.incoterm! : '';
  const payment = ['L/C', 'T/T', 'OTHER'].includes(draft.data.payment || '') ? draft.data.payment! : '';
  const fieldStatus = {quantity: quantityOpen(draft) ? 'NOT_DECIDED' : 'BUYER', incoterm: incoterm ? 'BUYER' : 'QUOTE_CIF_AND_FOB', payment: payment === 'OTHER' ? 'TO_DISCUSS' : payment ? 'BUYER' : 'TEAM_ASSUMES',
    packing: draft.data.packing ? 'BUYER' : 'TEAM_ASSUMES', containerSize: draft.containerSize && draft.containerSize !== 'unknown' ? 'BUYER' : standardContainer(draft.data) ? 'PRODUCT_STANDARD' : 'TEAM_ASSUMES',
    application: draft.data.application ? 'BUYER_OR_PRODUCT_NAME' : 'NOT_DECIDED'};
  const assumed = [...(!draft.data.packing ? ['العبوة المعتادة'] : []), ...(!payment ? ['تحويل بنكي'] : []), ...(draft.containerSize !== '20' && draft.containerSize !== '40' && !draft.feed?.containerSize && !standardContainer(draft.data) ? ['حجم الحاوية'] : [])];
  const openNotes = [...(lang && lang !== 'ar' ? ['لغة المشتري: ' + (lang === 'fr' ? 'الفرنسية' : 'الإنجليزية') + '.'] : []),
    ...(quantityOpen(draft) ? ['الكمية: لم يحددها المشتري (حاوية واحدة في الطلب قيمة مؤقتة لأن النظام يتطلب قيمة).'] : []),
    ...(!incoterm ? ['شرط الشحن: لم يحدده المشتري؛ سعّروا CIF وFOB (قيمة CIF في الطلب مؤقتة لأن النظام يتطلب قيمة).'] : []),
    ...(draft.containerSize === '20' || draft.containerSize === '40' ? ['حجم الحاوية: ' + draft.containerSize + ' قدم.'] : standardContainer(draft.data) ? ['حجم الحاوية: 20 قدم (القياسية لهذا المنتج)' + (approxContainers(draft.data) ? '، نحو ' + approxContainers(draft.data) + ' حاوية بحساب 25 طنًا للحاوية تقريبًا' : '') + '.'] : []),
    ...(assumed.length ? ['يحدده الفريق في العرض (افتراض قابل للتعديل، ليس اختيار المشتري): ' + assumed.join('، ') + '.'] : [])];
  const notes = [draft.notes.trim(), ...openNotes].filter(Boolean).join('\n');
  const originalDestination = draft.feed?.destination;
  return {
    ...draft.data, idempotencyKey: draft.id, quantity: quantity.amount + ' ' + quantity.unit, unit: quantity.unit,
    containerCount: quantity.unit === 'FCL' ? quantity.amount : null,
    incoterm: incoterm || 'CIF', payment: payment || 'OTHER', paymentPreference: payment || 'OTHER',
    ...(originalDestination && draft.data.destination === (originalDestination.port || originalDestination.country) ? {deliveryCountry: originalDestination.country, ...(originalDestination.code ? {destinationCode: originalDestination.code} : {})} : {}),
    ...(draft.feed?.catalogProductId?{catalogProductId:draft.feed.catalogProductId,variants:draft.feed.variants?.length===1?[{...draft.feed.variants[0],containers:quantity.amount}]:draft.feed.variants}:{}),
    source: draft.feed ? 'PRODUCT_FEED' : 'AI_COMPOSER',
    sourceContext: draft.feed ? {...draft.feed, reviewedRequirement: draft.data} : {path: 'require'},
    knownFacts: {...draft.data, ...(draft.feed?.catalogProductId?{catalogProductId:draft.feed.catalogProductId,variants:draft.feed.variants?.length===1?[{...draft.feed.variants[0],containers:quantity.amount}]:draft.feed.variants}:{}), ...(draft.supplyPlan ? {supplyPlan: normalizeSupplyPlan(draft.supplyPlan, quantity)} : {}), fieldStatus, ...(lang ? {language: lang} : {}), notDecided: draft.unknown || [], ...(draft.containerSize ? {containerSize: draft.containerSize} : {}), notes, conversation: draft.messages.filter(x => x.role === 'user').map(x => x.text)},
  };
}
export function restoreComposerDraft(raw: string | null, ownerId?: string): ComposerDraft | null {
  try {
    const draft = JSON.parse(raw || 'null');
    if (draft?.version !== 2 || typeof draft.id !== 'string' || !draft.data || Array.isArray(draft.data) || (draft.ownerId && draft.ownerId !== ownerId)) return null;
    const data: RequirementData = {};
    for (const key of requirementFields) if (typeof draft.data[key] === 'string') data[key] = draft.data[key].slice(0,2000);
    return {...emptyComposerDraft(draft.id), ...(draft.composerVisited === true ? {composerVisited:true} : {}), data, ...(typeof draft.ownerId === 'string' ? {ownerId: draft.ownerId} : {}), feed: isFeedContext(draft.feed) ? draft.feed : null,
      messages: Array.isArray(draft.messages) ? draft.messages.filter((x: any) => ['user','assistant'].includes(x?.role) && typeof x.text === 'string').slice(-100).map((x: any) => ({role:x.role,text:x.text.slice(0,4000)})) : [],
      input: typeof draft.input === 'string' ? draft.input.slice(0,4000) : '', notes: typeof draft.notes === 'string' ? draft.notes.slice(0,8000) : '',
      ...(typeof draft.reorder?.transactionId === 'string' && typeof draft.reorder.unit === 'string' ? {reorder: {transactionId: draft.reorder.transactionId, unit: draft.reorder.unit, testOnly: Boolean(draft.reorder.testOnly)}} : {}),
      ...(draft.supplyPlan?.version === 1 && Array.isArray(draft.supplyPlan.batches) && draft.supplyPlan.batches.length >= 2 && draft.supplyPlan.batches.length <= 24 && draft.supplyPlan.batches.every((b: any) => b && typeof b.quantity === 'number' && typeof b.unit === 'string' && typeof b.plannedDate === 'string' && typeof b.notes === 'string') && typeof draft.supplyPlan.terms === 'string' && draft.supplyPlan.automaticPurchaseOrders === false ? {supplyPlan: draft.supplyPlan} : {}),
      ...(typeof draft.savedRequirementId === 'string' ? {savedRequirementId: draft.savedRequirementId} : {}),
      ...(Array.isArray(draft.unknown) ? {unknown: draft.unknown.filter((f: unknown): f is RequirementField => (requirementFields as readonly unknown[]).includes(f))} : {}),
      ...(draft.asked && typeof draft.asked === 'object' ? {asked: Object.fromEntries(Object.entries(draft.asked).filter(([k, v]) => (requirementFields as readonly string[]).includes(k) && Number.isInteger(v) && (v as number) >= 0 && (v as number) < 100)) as ComposerDraft['asked']} : {}),
      ...((requirementFields as readonly unknown[]).includes(draft.lastAsked) && typeof draft.lastQuestion === 'string' ? {lastAsked: draft.lastAsked, lastQuestion: draft.lastQuestion.slice(0, 400)} : {}),
      ...(['20', '40', 'unknown'].includes(draft.containerSize) ? {containerSize: draft.containerSize} : {})};
  } catch { return null; }
}

// Values stay in their canonical (English) form for the platform; Arabic readers see them in Arabic.
const productAr: Record<string,string> = {'Semolina':'سميد','Sunflower Oil':'زيت عباد الشمس','Palm Oil':'زيت نخيل','Soybean Oil':'زيت صويا','Milk Powder':'حليب بودرة','Sugar':'سكر','Rice':'أرز','Tea':'شاي','Lentils':'عدس','Fava Beans':'فول','Yeast':'خميرة','Wheat':'قمح','Corn':'ذرة','Wheat Flour':'دقيق قمح','Whole Wheat Flour':'دقيق قمح كامل','Essential Flour':'دقيق أساسي','Pasta':'مكرونة','Tomato Paste':'صلصة طماطم','Sesame':'سمسم','Hibiscus':'كركديه','Gum Arabic':'صمغ عربي','Custom Packaging':'تغليف خاص','Biscuits':'بسكويت','Edible Oil':'زيت طعام'};
const productFr: Record<string,string> = {'Semolina':'Semoule','Sunflower Oil':'Huile de tournesol','Palm Oil':'Huile de palme','Soybean Oil':'Huile de soja','Milk Powder':'Lait en poudre','Sugar':'Sucre','Rice':'Riz','Tea':'Thé','Lentils':'Lentilles','Fava Beans':'Fèves','Yeast':'Levure','Wheat':'Blé','Corn':'Maïs','Wheat Flour':'Farine de blé','Whole Wheat Flour':'Farine de blé complète','Essential Flour':'Farine tout usage','Pasta':'Pâtes','Tomato Paste':'Concentré de tomate','Sesame':'Sésame','Hibiscus':'Hibiscus','Gum Arabic':'Gomme arabique','Custom Packaging':'Emballage personnalisé','Biscuits':'Biscuits','Edible Oil':'Huile alimentaire'};
// Places are matched in lower case; a reader sees «Dar es Salaam», not «dar es salaam».
const placeName = (v: string) => /^uae$/i.test(v) ? 'UAE' : v !== v.toLowerCase() ? v : v.replace(/[\p{L}]+/gu, (w, i) => i && /^(?:es|of|de|du|la|le|d|and|et)$/.test(w) ? w : w[0].toUpperCase() + w.slice(1));
export function displayRequirementValue(field: RequirementField, value: string, lang: Lang) {
  if (!value) return value;
  if (field === 'destination') return lang === 'fr' && PLACES_FR[value.toLowerCase()] || placeName(value);
  if (lang !== 'ar' && field === 'packing') return value.replace(/^(\d+(?:[.,]\d+)?)\s*kg$/i, '$1 kg');
  if (lang === 'fr') {
    if (field === 'product') return productFr[value] || value;
    if (field === 'application') return value === 'Bakery' ? 'Boulangerie' : value;
    const q = field === 'quantity' ? quantityDetails(value) : null;
    if (q) return q.amount.toLocaleString('fr-FR') + (q.unit === 'FCL' ? q.amount === 1 ? ' conteneur' : ' conteneurs' : q.unit === 'KG' ? ' kg' : q.amount === 1 ? ' tonne' : ' tonnes');
    if (field === 'payment') return say(lang, '', value === 'OTHER' ? 'Discuss in the offer' : value);
  }
  if (lang === 'en' && field === 'quantity') {
    const q = quantityDetails(value);
    return q ? q.amount.toLocaleString('en-US') + (q.unit === 'KG' ? ' kg' : (q.unit === 'FCL' ? ' container' : ' tonne') + (q.amount === 1 ? '' : 's')) : value;
  }
  if (lang !== 'ar') return value;
  if (field === 'product') return productAr[value] || value;
  if (field === 'application') return value === 'Bakery' ? 'للمخابز' : value;
  if (field === 'quantity') {
    const q = quantityDetails(value);
    if (!q) return value;
    const n = q.amount.toLocaleString('en-US');
    return q.unit === 'FCL' ? (q.amount === 1 ? 'حاوية واحدة' : q.amount === 2 ? 'حاويتان' : n + (q.amount <= 10 ? ' حاويات' : ' حاوية')) : q.unit === 'KG' ? n + ' كجم' : n + ' طن';
  }
  if (field === 'packing') return value.replace(/^(\d+(?:[.,]\d+)?)\s*kg$/i, '$1 كجم').replace(/^(\d+(?:[.,]\d+)?)\s*L$/, '$1 لتر');
  if (field === 'payment') return value === 'L/C' ? 'L/C — اعتماد مستندي' : value === 'T/T' ? 'T/T — تحويل بنكي' : value === 'OTHER' ? 'تُناقش في العرض' : value;
  return value;
}

// Free-wording help from the interpret-requirement function only fills fields the buyer's own
// words left empty, and every value passes the same local checks as typed text.
const coreFields: RequirementField[] = ['product', 'quantity', 'destination'];
export function needsGuidance(draft: ComposerDraft) {
  return !draft.reorder && coreFields.some(field => !draft.data[field]);
}
export function applyGuidance(draft: ComposerDraft, fields: unknown, lang: Lang, submitted = '', aiReply = '', intent = 'request', changedByBuyer: readonly string[] = [], answering?: RequirementField): ComposerDraft {
  if (!fields || typeof fields !== 'object' || Array.isArray(fields) || draft.reorder || draft.savedRequirementId) return draft;
  const given = fields as Record<string, unknown>;
  const known = (field: string) => {
    const value = typeof given[field] === 'string' ? (given[field] as string).trim() : '';
    return value && !/^(غير محدد|لا أعرف|غير معروف|unknown|null|n\/a|not specified)$/i.test(value) ? value.slice(0, 120) : '';
  };
  const raw = submitted.trim();
  const data: RequirementData = {...draft.data};
  let changed = false;
  // A question, complaint or chat that the local fallback kept as a field value is taken out again.
  // A field that only holds the buyer's raw words stays only if the AI confirmed it.
  if (raw) for (const field of Object.keys(data) as RequirementField[]) if (data[field] === raw && (intent !== 'request' || !known(field))) {delete data[field]; changed = true;}
  for (const field of ['product', 'quantity', 'destination', 'packing', 'incoterm', 'payment'] as RequirementField[]) {
    const value = known(field);
    // A field that only holds the buyer's whole sentence (the local fallback) may be corrected,
    // and so may any field the buyer explicitly changed in this message.
    const corrected = intent === 'request' && changedByBuyer.includes(field);
    if (!value || (data[field] && data[field] !== raw && !corrected)) continue;
    const parsed = extractRequirement(value);
    const next = field === 'product' ? parsed.product || value
      : field === 'destination' ? parsed.destination || value
      : field === 'packing' ? parsed.packing || value
      : parsed[field];
    if (next && next !== data[field]) {data[field] = next; changed = true;}
  }
  // The field the buyer was answering, when the reader marked it as not decided («غير محدد»), is
  // left open instead of being asked again.
  let unknown = (draft.unknown || []).filter(f => !data[f]);
  const said0 = answering && typeof given[answering] === 'string' ? (given[answering] as string).trim() : '';
  if (answering && !data[answering] && said0 && !known(answering) && !unknown.includes(answering) && (answering !== 'destination' || (draft.asked?.destination || 0) >= 3)) {unknown = [...unknown, answering]; changed = true;}
  const answer = aiReply.replace(/[ \t]+/g, ' ').trim().slice(0, 600);
  if (!changed && !answer) return draft;
  // The question on screen stays word for word when it is still the right one; a new field gets its
  // own question, counted so a later re-ask uses another wording.
  const state = {...draft, data, unknown};
  const nextField = chatNext(state);
  const next = nextField && nextField === draft.lastAsked && draft.lastQuestion ? {text: draft.lastQuestion, asked: draft.asked, lastAsked: draft.lastAsked, lastQuestion: draft.lastQuestion} : askNext(state, lang);
  // The AI answers in its own words; the app always asks the next question, so the question and
  // the answer options always match. A question the AI added itself is dropped.
  const said = answer.split(/(?<=[.!؟?])\s+/).filter(x => !/[?؟]\s*$/.test(x)).join(' ').trim();
  return {...state, ...askState(next), messages: [...draft.messages.slice(0, -1), {role: 'assistant' as const, text: said ? said + '\n\n' + next.text : next.text}]};
}

// A question (ends with ? or starts with a question word) is never kept as a field value.
export function looksLikeQuestion(text: string): boolean {
  const t = text.trim().toLowerCase();
  return /[?؟]\s*$/.test(t) || /^(?:هل|كم|متى|كيف|ليش|لماذا|لماذا|ليه|وين|أين|اين|ايش|إيش|شو|ماذا|بكم|وش|ايش|كم سعر|ما هو|ما هي|من انتم|من أنتم|مين|فين|امتى|إمتى|what|how|when|why|where|who|combien|quel|quelle|quels|quelles|quand|comment|pourquoi|où|est-ce que|do you|can you|is there|are you)\b/.test(t);
}

// Ask the AI whenever the buyer's own words were not clearly understood locally.
// Every message except a plain greeting goes to the AI with the conversation, so it can follow
// corrections and context; the local answer stays as the instant fallback.
export function needsAI(before: ComposerDraft, after: ComposerDraft, text: string): boolean {
  return !smallTalk(text) && text.trim().length >= 2 && !before.reorder && !after.savedRequirementId;
}
export function aiContext(draft: ComposerDraft) {
  return {fields: {...draft.data}, history: draft.messages.slice(-16).map(m => ({role: m.role, text: m.text.slice(0, 500)}))};
}
