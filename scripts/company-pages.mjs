// Who SEPTLION is and what happens to a visitor's details:
//   /about/    the company, how it works, how payment is protected, how to reach it
//   /privacy/  what the site collects, why, who handles it, and how to have it deleted
// Arabic is the main page, English and French live at en/ and fr/.
// The about page states only what the rest of the site already states. The privacy page
// describes what the code does (supabase/functions/track-visit, submit-demand-rfq,
// interpret-requirement, notify-team): change it when they change.
import {SITE, esc} from './customer-seo.mjs';
import {pageHead, topBar, footer, dock, stepsList, MARKETS} from './market-pages.mjs';
import {productPath} from './product-pages.mjs';
import {french} from './product-copy.mjs';

const LANGS = ['ar', 'en', 'fr'], LABEL = {ar: 'العربية', en: 'English', fr: 'Français'};
const HOME = {ar: '/', en: '/en/', fr: '/fr/'};
const WHATSAPP = '249123667159', EMAIL = 'info@septlion.com';
const WA_TEXT = {ar: 'مرحباً SEPTLION، عندي سؤال عن الشركة.', en: 'Hello SEPTLION, I have a question about the company.', fr: "Bonjour SEPTLION, j'ai une question sur l'entreprise."};
const pathOf = key => lang => `/${key}/${lang === 'ar' ? '' : lang + '/'}`;

export const COMPANY_COPY = {
  about: {
    ar: {short: 'من نحن', title: 'من نحن | SEPTLION LLC', h1: 'من نحن',
      desc: 'سبتليون شركة تجارة مسجلة في الولايات المتحدة، تورّد دقيق زولانا بالحاويات للمستوردين والمخابز في أفريقيا والشرق الأوسط.',
      lead: 'سبتليون (SEPTLION LLC) شركة تجارة مسجلة في الولايات المتحدة. نورّد دقيق القمح بالحاويات للمستوردين والمخابز وتجار الجملة في أفريقيا والشرق الأوسط.',
      facts: [['الشركة', 'SEPTLION LLC'], ['بلد التسجيل', 'الولايات المتحدة'], ['علامتنا', 'زولانا ZOLLANA'], ['بلد الطحن', 'مصر']],
      doH: 'ماذا نفعل', does: n => ['تخبرنا بما تحتاجه: الصنف والكمية وميناء الوصول.', 'نرسل لك عرضاً واحداً مكتوباً فيه المواصفات والسعر وشروط الشحن والدفع.', `بعد الاتفاق ننسّق التصنيع والمستندات والشحن حتى نقطة التسليم المتفق عليها. نستقبل الطلبات من ${n} دولة.`],
      safeH: 'كيف نحمي اتفاقك', safe: ['لا نطلب أي دفعة قبل فاتورة مبدئية (Proforma) موقّعة.', 'المواصفات وبلد الطحن والتوفر مكتوبة في عرض السعر قبل أن تدفع.', 'مع الشحنة شهادة منشأ وشهادة صحية، وشهادة التحليل عند الطلب.', 'الدفع باعتماد مستندي بكامل القيمة، أو تحويل بنكي: مقدّم عند التعاقد والباقي قبل الشحن، حسب العقد.', 'لا نغيّر بياناتنا البنكية عبر واتساب أو البريد. اتصل بنا للتأكد قبل أي تحويل.'],
      howH: 'كيف يتم الطلب', prodH: 'أصنافنا', contactH: 'تواصل معنا', wa: 'واتساب', mail: 'البريد الإلكتروني'},
    en: {short: 'About us', title: 'About us | SEPTLION LLC', h1: 'About SEPTLION',
      desc: 'SEPTLION is a US-registered trading company supplying ZOLLANA wheat flour by the container to importers and bakeries in Africa and the Middle East.',
      lead: 'SEPTLION LLC is a trading company registered in the United States. We supply wheat flour by the container to importers, bakeries and wholesalers in Africa and the Middle East.',
      facts: [['Company', 'SEPTLION LLC'], ['Registered in', 'United States'], ['Our brand', 'ZOLLANA'], ['Milled in', 'Egypt']],
      doH: 'What we do', does: n => ['You tell us what you need: product, quantity and destination port.', 'We send one written offer with the specification, price, shipping terms and payment terms.', `Once agreed, we coordinate production, documents and shipping to the agreed delivery point. We take requests from ${n} countries.`],
      safeH: 'How your deal is protected', safe: ['We never ask for payment before a signed proforma invoice.', 'The specification, country of milling and availability are written in the quotation before you pay.', 'The shipment comes with a certificate of origin and a health certificate, and a certificate of analysis on request.', 'Payment is by letter of credit for the full value, or by bank transfer: an advance at contract and the balance before shipment, as the contract states.', 'We never change our bank details by WhatsApp or email. Call us to confirm before any transfer.'],
      howH: 'How to order', prodH: 'Our products', contactH: 'Contact us', wa: 'WhatsApp', mail: 'Email'},
    fr: {short: 'Qui sommes-nous', title: 'Qui sommes-nous | SEPTLION LLC', h1: 'Qui sommes-nous',
      desc: "SEPTLION est une société de négoce enregistrée aux États-Unis qui fournit la farine de blé ZOLLANA par conteneur en Afrique et au Moyen-Orient.",
      lead: "SEPTLION LLC est une société de négoce enregistrée aux États-Unis. Nous fournissons de la farine de blé par conteneur aux importateurs, boulangeries et grossistes en Afrique et au Moyen-Orient.",
      facts: [['Société', 'SEPTLION LLC'], ['Enregistrée aux', 'États-Unis'], ['Notre marque', 'ZOLLANA'], ['Mouture', 'Égypte']],
      doH: 'Ce que nous faisons', does: n => ['Vous indiquez votre besoin : produit, quantité et port de destination.', 'Nous envoyons une offre écrite unique avec les spécifications, le prix, les conditions de transport et de paiement.', `Après accord, nous coordonnons la production, les documents et le transport jusqu'au point de livraison convenu. Nous recevons les demandes de ${n} pays.`],
      safeH: 'Comment votre accord est protégé', safe: ["Nous ne demandons aucun paiement avant une facture proforma signée.", 'Les spécifications, le pays de mouture et la disponibilité sont écrits dans la cotation avant tout paiement.', "L'expédition est accompagnée d'un certificat d'origine et d'un certificat sanitaire ; certificat d'analyse sur demande.", "Le paiement se fait par lettre de crédit pour la valeur totale, ou par virement : acompte à la signature et solde avant l'expédition, selon le contrat.", "Nous ne changeons jamais nos coordonnées bancaires par WhatsApp ou e-mail. Appelez-nous pour confirmer avant tout virement."],
      howH: 'Comment commander', prodH: 'Nos produits', contactH: 'Nous contacter', wa: 'WhatsApp', mail: 'E-mail'},
  },
  privacy: {
    ar: {short: 'الخصوصية', title: 'سياسة الخصوصية | SEPTLION', h1: 'الخصوصية', desc: 'ما البيانات التي يجمعها موقع سبتليون، ولماذا، ومن يطّلع عليها، وكيف تطلب حذفها.',
      lead: 'نجمع ما نحتاجه للرد على طلبك وتحسين الموقع فقط. هذا ما نجمعه بالتفصيل.', updated: 'آخر تحديث: 29 ديسمبر 2026',
      parts: [
        ['عندما ترسل طلباً', ['اسمك واسم شركتك ورقم واتساب، وبريدك إن كتبته.', 'تفاصيل الطلب: الصنف والكمية والوجهة وشروط الشحن والدفع، وما تكتبه في المحادثة.', 'نستخدمها لإعداد عرض السعر والتواصل معك وتنفيذ الطلب.', 'لمنع إساءة الاستخدام، تحفظ بعض نماذج الطلب معه صيغة مرمّزة من عنوان الإنترنت (IP) ونوع المتصفح.', 'تُحفظ بيانات التواصل وطلباتك وجلسة الدخول في متصفحك حتى لا تعيد كتابتها.']],
        ['عندما تتصفح الموقع', ['الصفحات التي تفتحها، والأزرار التي تضغطها، والمدة، والصفحة أو الموقع الذي جئت منه.', 'البلد والمدينة بشكل تقريبي، ولغة الجهاز ونوعه ومتصفحه.', 'رقم عشوائي يُحفظ في متصفحك لنعرف أنك زرتنا من قبل. لا نستخدم ملفات تعريف الارتباط (Cookies) لهذا الغرض.', 'لا يحفظ سجل الزيارات عنوان الإنترنت (IP) ولا ما تكتبه في الخانات. إذا أرسلت طلباً، نربطه بزياراتك السابقة من المتصفح نفسه. ولا نسجل الزيارة إذا كان خيار «عدم التتبع» مفعّلاً في متصفحك.']],
        ['من يعالج بياناتك', ['فريق سبتليون.', 'شركات تقنية: الاستضافة (Hostinger) وقاعدة البيانات وتسجيل الدخول (Supabase) والبريد (Resend) وتنبيهات الرسائل إلى فريقنا والخطوط (Google).', 'يذهب نص المحادثة إلى خدمة ذكاء اصطناعي (من Google أو Anthropic) لتفهم طلبك، بعد حذف عناوين البريد وأرقام الهاتف. الأسماء التي تكتبها لا تُحذف.', 'قد تعالج هذه الشركات البيانات خارج بلدك.', 'المطحن أو شركة الشحن أو البنك، بالقدر الذي يحتاجه تنفيذ طلبك.', 'إذا راسلتنا على واتساب، تنطبق أيضاً سياسة واتساب.', 'لا نبيع بياناتك.']],
        ['المدة وحقوقك', ['نحتفظ ببيانات الطلب ما دمنا نحتاجها للرد عليك أو تنفيذ الطلب أو حفظ السجلات التي يطلبها القانون.', 'يمكنك أن تطلب نسخة من بياناتك أو تصحيحها أو حذفها برسالة إلى البريد أدناه.']]],
      contactH: 'للأسئلة أو طلب الحذف'},
    en: {short: 'Privacy', title: 'Privacy policy | SEPTLION', h1: 'Privacy', desc: 'What the SEPTLION website collects, why, who handles it, and how to have your details deleted.',
      lead: 'We collect only what we need to answer your request and improve the site. This is what that means in detail.', updated: 'Last updated: 29 December 2026',
      parts: [
        ['When you send a request', ['Your name, company and WhatsApp number, and your email if you give it.', 'The request itself: product, quantity, destination, shipping and payment terms, and what you write in the chat.', 'We use these to prepare your quotation, contact you and carry out the order.', 'To prevent abuse, some request forms store a coded form of your IP address and your browser type with the request.', 'Your contact details, saved requests and sign-in are kept in your browser so you do not have to retype them.']],
        ['When you browse the site', ['The pages you open, the buttons you press, the time spent, and the page or site you came from.', 'Your approximate country and city, and your device type, language and browser.', 'A random number kept in your browser, so we know you have visited before. We do not use cookies for this.', 'The visit log does not keep your IP address or what you type into fields. If you send a request, we link it to your earlier visits from the same browser. We do not count visits when your browser sends “Do Not Track”.']],
        ['Who handles your details', ['The SEPTLION team.', 'Technology companies: hosting (Hostinger), database and sign-in (Supabase), email (Resend), message alerts to our team, and fonts (Google).', 'The chat text goes to an AI service (from Google or Anthropic) that works out your request. We remove email addresses and phone numbers first, but not names you write.', 'These companies may process data outside your country.', 'The mill, the shipping company or the bank, as far as your order requires.', 'If you message us on WhatsApp, WhatsApp\'s own policy also applies.', 'We do not sell your details.']],
        ['How long, and your rights', ['We keep request details while we need them to answer you, carry out the order or keep records the law requires.', 'You can ask for a copy, a correction or deletion of your details by writing to the email below.']]],
      contactH: 'Questions or deletion requests'},
    fr: {short: 'Confidentialité', title: 'Politique de confidentialité | SEPTLION', h1: 'Confidentialité', desc: 'Ce que le site SEPTLION collecte, pourquoi, qui y accède et comment demander la suppression de vos données.',
      lead: "Nous collectons uniquement ce qui est nécessaire pour répondre à votre demande et améliorer le site. Voici le détail.", updated: 'Dernière mise à jour : 29 décembre 2026',
      parts: [
        ['Quand vous envoyez une demande', ['Votre nom, votre société et votre numéro WhatsApp, et votre e-mail si vous le donnez.', 'La demande : produit, quantité, destination, conditions de transport et de paiement, et ce que vous écrivez dans la conversation.', 'Nous les utilisons pour préparer la cotation, vous contacter et exécuter la commande.', 'Pour éviter les abus, certains formulaires enregistrent avec la demande une forme codée de votre adresse IP et le type de navigateur.', 'Vos coordonnées, vos demandes et votre session sont gardées dans votre navigateur pour vous éviter de les ressaisir.']],
        ['Quand vous parcourez le site', ['Les pages ouvertes, les boutons utilisés, la durée et la page ou le site de provenance.', "Votre pays et votre ville approximatifs, le type d'appareil, la langue et le navigateur.", "Un numéro aléatoire gardé dans votre navigateur, pour savoir que vous êtes déjà venu. Nous n'utilisons pas de cookies pour cela.", "Le journal des visites ne conserve ni votre adresse IP ni ce que vous saisissez dans les champs. Si vous envoyez une demande, nous la relions à vos visites précédentes depuis le même navigateur. Nous ne comptons pas la visite si votre navigateur envoie « Do Not Track »."]],
        ['Qui traite vos données', ["L'équipe SEPTLION.", "Des prestataires techniques : hébergement (Hostinger), base de données et connexion (Supabase), e-mail (Resend), alertes par message à notre équipe et polices (Google).", "Le texte de la conversation est envoyé à un service d'intelligence artificielle (de Google ou Anthropic) pour comprendre votre demande. Nous retirons d'abord les adresses e-mail et les numéros de téléphone, mais pas les noms que vous écrivez.", "Ces sociétés peuvent traiter des données hors de votre pays.", 'Le moulin, le transporteur ou la banque, dans la mesure nécessaire à votre commande.', "Si vous nous écrivez sur WhatsApp, la politique de WhatsApp s'applique aussi.", 'Nous ne vendons pas vos données.']],
        ['Durée et droits', ["Nous gardons les données de la demande tant qu'elles servent à vous répondre, à exécuter la commande ou à tenir les registres exigés par la loi.", "Vous pouvez demander une copie, une correction ou la suppression de vos données en écrivant à l'adresse ci-dessous."]]],
      contactH: 'Questions ou demande de suppression'},
  },
};
for (const c of Object.values(COMPANY_COPY)) c.fr = french(c.fr);
export const companyPath = (key, lang) => pathOf(key)(LANGS.includes(lang) ? lang : 'en');
/** «من نحن» and «الخصوصية» for every static footer. */
export const companyLinks = lang => Object.keys(COMPANY_COPY).map(k => [companyPath(k, lang), COMPANY_COPY[k][LANGS.includes(lang) ? lang : 'en'].short]);

const css = `<style>.co h1{margin:18px 0 12px;max-width:none}.co .facts{margin-top:28px}.co section.block{padding-top:40px}.co h2{font-size:24px;margin:0 0 14px}.co .two{display:grid;grid-template-columns:1fr 1fr;gap:16px}
.co .chips a{min-height:44px;display:inline-flex;align-items:center}.co .cta{margin-top:0}.co .btn bdi{direction:ltr}
.co .txt{padding:0;margin:0;list-style:none;display:grid;gap:10px}.co .txt li{padding-inline-start:18px;position:relative;color:#d4deef}.co .txt li:before{content:"";position:absolute;inset-inline-start:0;top:.75em;width:7px;height:7px;background:var(--sky);clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%)}
.co .when{color:var(--dim);font-size:14px;margin:10px 0 0}@media(max-width:900px){.co .two{grid-template-columns:1fr}}@media(max-width:700px){.co .cta .btn{width:100%}}</style>`;
const list = (items, cls) => `<ul class="${cls}">${items.map(x => `<li><span>${esc(x)}</span></li>`).join('')}</ul>`;
const panel = (h, body) => `<div class="panel"><h2>${esc(h)}</h2>${body}</div>`;

export function companyPage(key, lang) {
  const c = COMPANY_COPY[key][lang], a = COMPANY_COPY.about[lang], at = pathOf(key), url = SITE + at(lang);
  const wa = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(WA_TEXT[lang])}`;
  const contact = `<section class="block wrap" id="contact"><h2>${esc(c.contactH)}</h2><div class="cta">${key === 'about' ? `<a class="btn pri" href="${esc(wa)}">${esc(a.wa)} <bdi>+${WHATSAPP}</bdi></a>` : ''}<a class="btn${key === 'about' ? '' : ' pri'}" href="mailto:${EMAIL}">${EMAIL}</a></div></section>`;
  const body = key === 'about' ? `<div class="facts">${c.facts.map(([k, v]) => `<div><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('')}</div></section>
<section class="block wrap"><div class="two">${panel(c.doH, list(c.does(MARKETS.length), 'txt'))}${panel(c.safeH, list(c.safe, 'checks'))}</div></section>
<section class="block wrap" id="how"><h2>${esc(c.howH)}</h2>${stepsList(lang)}</section>
<section class="block wrap"><h2>${esc(c.prodH)}</h2><ul class="chips">${PRODUCTS[lang].map(([k, name]) => `<li><a href="${productPath(k, lang)}">${esc(name)}</a></li>`).join('')}</ul></section>`
    : `<p class="when">${esc(c.updated)}</p></section>
<section class="block wrap"><div class="two">${c.parts.map(([h, items]) => panel(h, list(items, 'txt'))).join('')}</div></section>`;
  const jsonld = [{'@context': 'https://schema.org', '@type': key === 'about' ? 'AboutPage' : 'WebPage', name: c.title, description: c.desc, url, inLanguage: lang, about: {'@type': 'Organization', '@id': SITE + '/#organization', name: 'SEPTLION', legalName: 'SEPTLION LLC', url: SITE + '/'}}];
  return pageHead({lang, title: c.title, desc: c.desc, url, alternates: alternates(key), jsonld}) + css +
    topBar(lang, {home: HOME[lang], wa, alt: LANGS.filter(l => l !== lang).map(l => ({lang: l, href: at(l), label: LABEL[l]}))}) +
    `\n<main class="co">\n<section class="hero wrap"><h1>${esc(c.h1)}</h1><p class="lead">${esc(c.lead)}</p>${body}\n${contact}</main>\n${footer(lang)}${dock(lang, wa)}\n</body></html>\n`;
}
const PRODUCTS = {
  ar: [['asasi', 'زولانا أساسي'], ['khabbazo', 'زولانا خبازو'], ['kamel', 'زولانا كامل']],
  en: [['asasi', 'Zollana Asasi'], ['khabbazo', 'Zollana Khabbazo'], ['kamel', 'Zollana Kamel']],
  fr: [['asasi', 'Zollana Asasi'], ['khabbazo', 'Zollana Khabbazo'], ['kamel', 'Zollana Kamel']],
};
const alternates = key => [...LANGS.map(l => ({lang: l, href: SITE + pathOf(key)(l)})), {lang: 'x-default', href: SITE + pathOf(key)('en')}];

/** Every page as {path, html, url, lang, alternates, label}, like allProductPages. */
export const allCompanyPages = () => Object.keys(COMPANY_COPY).flatMap(k => LANGS.map(l => ({path: pathOf(k)(l).slice(1) + 'index.html', html: companyPage(k, l), url: SITE + pathOf(k)(l), lang: l, label: COMPANY_COPY[k][l].h1, alternates: alternates(k)})));

/** The page shown for an address that does not exist (404.html). Kept out of search results. */
export function notFoundPage() {
  const wa = 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent('مرحباً SEPTLION،');
  return pageHead({lang: 'ar', title: 'الصفحة غير موجودة | SEPTLION', desc: 'هذه الصفحة غير موجودة.', url: SITE + '/404.html'})
      .replace(/<link rel="canonical"[^>]*>/, '').replace(/<meta name="robots"[^>]*>/, '<meta name="robots" content="noindex,follow">') +
    topBar('ar', {home: '/', wa, alt: [{lang: 'en', href: '/en/', label: 'English'}, {lang: 'fr', href: '/fr/', label: 'Français'}]}) + `
<main><section class="hero wrap"><h1>الصفحة غير موجودة</h1><p class="lead">الرابط قديم أو فيه خطأ. يمكنك العودة إلى الرئيسية أو إرسال طلبك مباشرة.</p>
<p class="lead" lang="en" dir="ltr" style="margin-top:14px;font-size:15px">This page does not exist. The link may be old or mistyped.</p>
<p class="lead" lang="fr" dir="ltr" style="margin-top:6px;font-size:15px">Cette page n’existe pas. Le lien est peut-être ancien ou mal saisi.</p>
<div class="cta"><a class="btn pri" href="/">الرئيسية</a><a class="btn" href="/require/">طلب جديد</a><a class="btn" href="/en/" lang="en">English home</a><a class="btn" href="/fr/" lang="fr">Accueil en français</a></div></section></main>
${footer('ar')}${dock('ar', wa)}
</body></html>
`;
}
