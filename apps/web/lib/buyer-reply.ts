// Ready-to-send replies for buyers the radar found on B2B marketplaces (go4WorldBusiness,
// TradeWheel, ...). Their contact details sit behind the marketplace, so the team replies
// on the marketplace itself with this text. Nothing is sent automatically.

const SITE = 'https://www.septlion.com';

const slug = (v: string) => v.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const COUNTRIES = 'algeria,angola,bahrain,benin,botswana,burkina-faso,burundi,cameroon,cape-verde,central-african-republic,chad,comoros,congo,cote-divoire,djibouti,dr-congo,egypt,equatorial-guinea,eritrea,eswatini,ethiopia,gabon,gambia,ghana,guinea,guinea-bissau,iraq,jordan,kenya,kuwait,lebanon,lesotho,liberia,libya,madagascar,malawi,mali,mauritania,mauritius,morocco,mozambique,namibia,niger,nigeria,oman,palestine,qatar,rwanda,sao-tome,saudi-arabia,senegal,seychelles,sierra-leone,somalia,south-africa,south-sudan,sudan,syria,tanzania,togo,tunisia,uganda,united-arab-emirates,yemen,zambia,zimbabwe'.split(',');

// The page of the buyer's country when we have one, so they land on their products, port and
// request form; otherwise the request page. tests/buyer-reply.test.mjs keeps the list true.
export function replyLink(market: string): string {
 const last = slug(market.split(',').map(x => x.trim()).filter(Boolean).pop() || '');
 const country = last === 'uae' ? 'united-arab-emirates' : last === 'ivory-coast' ? 'cote-divoire' : last;
 return COUNTRIES.includes(country) ? `${SITE}/markets/${country}/` : `${SITE}/require/`;
}

const ARAB = /(saudi|emirates|uae|oman|qatar|bahrain|kuwait|jordan|iraq|yemen|lebanon|syria|egypt|sudan|libya|tunisia|algeria|morocco|السعودية|الإمارات|عمان|قطر|البحرين|الكويت|الأردن|العراق|مصر|السودان)/i;

export function buyerReply(o: {buyerName?: string | null; product: string; market: string; quantity?: string | null; link: string}): string {
 const name = (o.buyerName || '').trim();
 const product = o.product.replace(/^wanted\s*:\s*/i, '').replace(/^bulk purchase inquiry for\s*/i, '').trim() || o.product;
 const qty = o.quantity ? ` (${o.quantity})` : '';
 const en = [
  `Hello${name ? ' ' + name : ''},`,
  '',
  `We saw your request for ${product}${qty} for ${o.market}. Septlion Supply can quote this on FOB, CFR or CIF terms.`,
  '',
  'To send you a firm offer, please share: destination port, quantity per shipment, packing (e.g. 25 kg / 50 kg bags), specification and delivery window.',
  '',
  `You can also submit the requirement directly here and we will reply with one clear offer: ${o.link}`,
  '',
  'Best regards,',
  'Septlion Supply',
  SITE,
 ].join('\n');
 if (!ARAB.test(o.market)) return en;
 const ar = [
  `مرحبًا${name ? ' ' + name : ''}،`,
  `اطلعنا على طلبك لـ ${product}${qty} إلى ${o.market}. تستطيع سبتليون تقديم عرض بشروط FOB أو CFR أو CIF.`,
  `أرسل لنا ميناء الوصول والكمية والتعبئة وموعد التسليم، أو قدّم طلبك مباشرة هنا: ${o.link}`,
  'مع التحية، فريق سبتليون',
 ].join('\n');
 return en + '\n\n---\n\n' + ar;
}
