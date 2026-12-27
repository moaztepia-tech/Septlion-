// Builds /en/ and /fr/ from the customer client's own page, so they are the same page as the
// Arabic home: same request box, products, quotation sheet and orders, left to right.
// Each edit below must match the client exactly once; the build stops if the client has changed.
import {CLIENT} from './seo-theme.mjs';
import {homeMenu} from './site-menu.mjs';
import {WORDS as ENGLISH} from './english-words.mjs';
import {WORDS as FRENCH} from './french-words.mjs';
import {englishGrammar, frenchGrammar, translator, watchPage} from './home-translate.mjs';

export const toEnglish = translator(ENGLISH, englishGrammar), toFrench = translator(FRENCH, frenchGrammar);
/** What differs between the two languages, beyond the word lists. */
const HOMES = {
  en: {words: ENGLISH, grammar: englishGrammar, to: toEnglish, og: 'en_US', otherOg: 'fr_FR', speech: 'en-US', prefill: 'I need ', subject: 'Quotation request ',
    attach: ['(I will attach a file or photo)', 'Hello, I want to attach a file or photo to my request'], arabic: 'Arabic'},
  fr: {words: FRENCH, grammar: frenchGrammar, to: toFrench, og: 'fr_FR', otherOg: 'en_US', speech: 'fr-FR', prefill: 'J’ai besoin de ', subject: 'Demande de cotation ',
    attach: ['(Je joins un fichier ou une photo)', 'Bonjour, je souhaite joindre un fichier ou une photo à ma demande'], arabic: 'Arabe'},
};
const ARABIC = /[\u0600-\u06FF]/;

/** Below the first screen, in every language: what the page says about the company, products and terms. */
export const MORE_CSS = `#home>.hx-more{flex:none;margin-top:max(190px,calc(100dvh - 640px));padding-top:24px;border-top:1px solid #b5c7e61f;font-family:Readex,var(--font);color:#c9d4ec;font-size:15px;line-height:1.7}
#home .hx-more h2{font-size:21px;color:#fff;margin:28px 0 10px;line-height:1.4}#home .hx-more h3{font-size:16px;color:#fff;margin:14px 0 2px}#home .hx-more p{margin:0 0 8px}#home .hx-more ul,#home .hx-more ol{margin:0;padding-inline-start:20px}#home .hx-more a{color:#dbe6f7}
#home .hx-more .links{display:flex;flex-wrap:wrap;gap:8px 16px;padding:0;list-style:none}
`;
const LTR_CSS = `<style>
/* /en/ and /fr/: the client's right-to-left positions, mirrored */
[style*="text-align:right"],.cta-btn,.res,.samples button,.identity strong,.cbtn .ct b.ltr{text-align:left!important}
#home .hx-send{left:auto;right:18px}#home .hx-att{right:auto;left:16px}#home .hx-ar{right:auto;left:20px}#home .hx-ar svg{transform:scaleX(-1)}
#home .hx-title{font-size:clamp(23px,6.9vw,30px)}#home .hx-ct b{font-size:19px;white-space:normal}
.garr.prev{right:auto;left:8px}.garr.next{left:auto;right:8px}.btn:hover .arrow{transform:translateX(4px)}
.tmenu-list{left:auto;right:0;border-right:0;border-left:1px solid rgba(143,176,214,.22);animation-name:tmSlideEn}@keyframes tmSlideEn{from{transform:translateX(100%)}to{transform:none}}
.tl:not(:last-child)::before{right:auto;left:11px}.levels button,.rfq .trow details.opt.lv>.levels.lvtrack{direction:ltr}
/* The words are longer: one line each on the product card */
.fields li{min-width:0}.fields .v{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.fields li.wide .v{white-space:pre-line}
.zspec bdi[dir=rtl]{direction:ltr}.tl.done{display:flex;padding:0 0 18px;text-align:start}
.latin,.count,.gcount{letter-spacing:.04em}
${MORE_CSS}</style>`;

function replaceOnce(html, from, to, times = 1) {
  const n = html.split(from).length - 1;
  if (n !== times) throw new Error(`Home page in another language: expected ${times} of ${JSON.stringify(from.slice(0, 80))}, found ${n}`);
  return html.replaceAll(from, () => to);
}

/** Static markup (not scripts or styles) translated, so it reads right before any script runs. */
export function translateMarkup(html, to) {
  return html.split(/(<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->)/).map((part, i) => i % 2 ? (part.startsWith('<!--') ? '' : part) :
    part.replace(/(aria-label|placeholder|title|alt)="([^"]*[\u0600-\u06FF][^"]*)"/g, (_, a, v) => `${a}="${to(v).replace(/"/g, '&quot;')}"`)
      .replace(/>([^<]+)</g, (_, t) => '>' + to(t) + '<')
  ).join('');
}

/**
 * @param {{title: string, desc: string, head: string, feed: string, more: string}} page
 */
export function homeIn(lang, {title, desc, head, feed, more}, client = CLIENT) {
  const L = HOMES[lang], url = `https://www.septlion.com/${lang}/`;
  const attr = v => v.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  let h = client;
  const once = (from, to, times) => { h = replaceOnce(h, from, to, times); };
  once('<html dir="rtl" lang="ar">', `<html lang="${lang}" dir="ltr">`);
  h = h.replace(/<title>[^<]*<\/title>/, () => `<title>${attr(title)}</title>`)
    .replace(/<meta name="description" content="[^"]*">/, () => `<meta name="description" content="${attr(desc)}">`)
    .replace(/<meta property="og:title" content="[^"]*">/, () => `<meta property="og:title" content="${attr(title)}">`)
    .replace(/<meta property="og:description" content="[^"]*">/, () => `<meta property="og:description" content="${attr(desc)}">`);
  once('<meta name="apple-mobile-web-app-title" content="سبتليون">', '<meta name="apple-mobile-web-app-title" content="SEPTLION">');
  once('<link rel="canonical" href="https://www.septlion.com/">', `<link rel="canonical" href="${url}">\n` + head);
  once('<meta property="og:url" content="https://www.septlion.com/">', `<meta property="og:url" content="${url}">`);
  once('<meta property="og:locale" content="ar_AR">', `<meta property="og:locale" content="${L.og}"><meta property="og:locale:alternate" content="ar_AR"><meta property="og:locale:alternate" content="${L.otherOg}">`);
  // The language switch goes back to the Arabic home, and the chat follows the page's language.
  h = homeMenu(h, lang);
  once('aria-label="بطاقات الأصناف، اسحب للأعلى للتالي" tabindex="0"></div>', 'aria-label="بطاقات الأصناف، اسحب للأعلى للتالي" tabindex="0">' + feed + '</div>');
  once('</section>\n\n<!-- اكتشف -->', '@@MORE@@</section>\n\n<!-- اكتشف -->');
  // What the client writes into fields and WhatsApp messages, and what it searches in.
  const TR = 'window.SeptlionText';
  once("'أحتاج '+S.prefill", `'${L.prefill}'+S.prefill`, 2);
  once('const destLabel=()=>dest.value?flagC(dest.value)', `const destLabel=()=>dest.value?${TR}(flagC(dest.value)`);
  once("+(port.value?' — '+port.value:''):'';", "+(port.value?' — '+port.value:'')):'';");
  once('dQ.value=o.c;dAct=-1', `dQ.value=${TR}(o.c);dAct=-1`);
  once("const hay=norm(p+' '+c+' '+k);", `const hay=norm(p+' '+c+' '+k+' '+${TR}(p+' · '+c));`);
  once("norm(c+' '+(CKW[c]||''))", `norm(c+' '+(CKW[c]||'')+' '+${TR}(c))`);
  once("norm(d[1])===q)", `norm(d[1])===q||norm(${TR}(d[1]))===q)`);
  once('rank=c=>{const n=norm(c);', `rank=c=>{const n=norm(${TR}(c));`);
  once('function dHl(t,q){', `function dHl(t,q){t=${TR}(t);`);
  once('function hl(text,ts){text=String(text??\'\');', `function hl(text,ts){text=${TR}(text);`);
  once("kw:str(r.kw),", `kw:[r.kw,...[str(r.kw).split(' من ')[0],r.name,r.type,r.sub,r.size,r.pack].map(v=>${TR}(str(v)))].map(str).join(' '),`);
  once("return u([...u(PRODUCTS.map(p=>p.sub)).slice(0,3),...u(PRODUCTS.map(p=>p.brand===NO_BRAND?'':p.brand)).slice(0,2),...u(PRODUCTS.map(p=>p.size)).slice(0,2)]).slice(0,6)", `return u([...u(PRODUCTS.map(p=>p.sub)).slice(0,3),...u(PRODUCTS.map(p=>p.brand===NO_BRAND?'':p.brand)).slice(0,2),...u(PRODUCTS.map(p=>p.size)).slice(0,2)]).slice(0,6).map(${TR})`);
  once("return L.join('\\n');", `return ${TR}(L.join('\\n'));`);
  once("encodeURIComponent('طلب عرض سعر '+x.id)", `encodeURIComponent('${L.subject}'+x.id)`);
  once("t+'\\n(سأرفق ملفًا أو صورة)':'مرحبًا، أريد إرفاق ملف أو صورة لطلبي'", `t+'\\n${L.attach[0]}':'${L.attach[1]}'`);
  once("r.lang='ar-SA'", `r.lang='${L.speech}'`);
  const script = `<script>(()=>{const tr=(${translator})(${JSON.stringify(L.words).replace(/</g, '\\u003c')},${L.grammar});window.SeptlionText=t=>tr(t);(${watchPage})(tr,document);try{sessionStorage.setItem('septlion_lang','${lang}')}catch(e){}})()</script>`;
  once('<script src="septlion-bridge.js"></script>', script + '\n<script src="/septlion-bridge.js"></script>');
  h = translateMarkup(h, L.to);
  // The last style sheet wins: added after the client's own.
  const end = h.indexOf('</head>');
  h = h.slice(0, end) + LTR_CSS + '\n' + h.slice(end);
  return replaceOnce(h, '@@MORE@@', `<div class="hx-more">${more}</div>`);
}

/** Arabic text still visible in the built page's markup, apart from the switch to Arabic (for the tests). */
export const arabicLeft = html => html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->/g, '')
  .replace(/<a class="tm-lang"[\s\S]*?<\/a>/g, '').replace(/data-[a-z-]+="[^"]*"/g, '').split(/[<>]/).filter(x => ARABIC.test(x)).map(x => x.trim().slice(0, 120));
