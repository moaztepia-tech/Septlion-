// The short quotation form on each /markets/<country>/ page. Buyers who came from search
// could only write on WhatsApp or by email, so a request was lost when they did not finish
// there. This form sends it to submit-demand-rfq, where it is saved and the team is alerted.
// The choices are the ones the client's own quotation sheet offers: the catalog products with
// their pack and an exact number of containers (or trucks where a truck can reach the country).
import {esc, englishProduct} from './customer-seo.mjs';
import {CLIENT, ICON_WA} from './seo-theme.mjs';
import {COMPANY_COPY, companyPath} from './company-pages.mjs';

const ENDPOINT = 'https://jfbmxowdmfdzyoauqgwn.supabase.co/functions/v1/submit-demand-rfq';

// Country calling codes, so the buyer only types the local part of the number.
export const DIAL = {
  'saudi-arabia': 966, 'united-arab-emirates': 971, oman: 968, qatar: 974, kuwait: 965, bahrain: 973, jordan: 962, iraq: 964, yemen: 967,
  sudan: 249, egypt: 20, libya: 218, algeria: 213, morocco: 212, tunisia: 216, mauritania: 222, senegal: 221, 'cote-divoire': 225,
  cameroon: 237, guinea: 224, benin: 229, togo: 228, mali: 223, 'burkina-faso': 226, 'dr-congo': 243, djibouti: 253, nigeria: 234,
  ghana: 233, liberia: 231, 'sierra-leone': 232, kenya: 254, tanzania: 255, uganda: 256, ethiopia: 251, somalia: 252, 'south-sudan': 211,
  eritrea: 291, rwanda: 250, burundi: 257, lebanon: 961, syria: 963, palestine: 970, chad: 235, niger: 227, 'central-african-republic': 236,
  gabon: 241, congo: 242, 'equatorial-guinea': 240, gambia: 220, 'guinea-bissau': 245, 'cape-verde': 238, 'sao-tome': 239, angola: 244,
  mozambique: 258, 'south-africa': 27, namibia: 264, botswana: 267, zambia: 260, zimbabwe: 263, malawi: 265, lesotho: 266, eswatini: 268,
  madagascar: 261, mauritius: 230, seychelles: 248, comoros: 269,
};
const truck = /TRUCK_T=([\d.]+)/.exec(CLIENT)?.[1];
if (!truck) throw new Error('Home page: truck load not found');
// About 40 t for Sudan and Libya (founder, Dec 2026). Road limits differ elsewhere, so those forms count trucks only.
const TRUCK_T = Number(truck), TRUCK_KNOWN = ['sudan', 'libya'];
// Numbers in these countries keep their leading zero after the calling code.
const KEEPS_ZERO = new Set([225, 229, 242]);

const F = {
  ar: {back: 'لم تُرسل رسالة واتساب؟ اترك رقمك ونراسلك نحن.', backGo: 'اترك رقمي', close: 'إغلاق', port: 'ميناء أو مدينة الوصول', opt: 'اختياري', mine: 'طلباتي', late: 'لم نتأكد من وصول الطلب. راسلنا على واتساب قبل أن تعيد الإرسال.', which: 'ما هو البلد؟', free: 'الطلب مجاني ولا يلزمك بالشراء.', to: 'سنراسلك على',
    hi: 'مرحباً SEPTLION،\nأحتاج عرض سعر:', qty0: 'الكمية', country: 'بلد الوصول', other: 'بلد آخر', pick: 'اختر بلد الوصول.', any: 'اختر البلد', h: 'اطلب عرض سعر', sub: 'نرد على واتساب خلال 4 ساعات عمل، من السبت إلى الخميس.', prod: 'الصنف والعبوة', qty: 'كم تحتاج؟', ship: 'طريقة الشحن', sea: 'بحراً · حاويات', land: 'براً · شاحنات', box: ['حاوية', 'حاوية', 'حاويات'], lorry: ['شاحنة', 'شاحنة', 'شاحنات'], load: `الشاحنة ≈ ${TRUCK_T} طن`, less: 'تقليل', add: 'زيادة', name: 'اسمك أو اسم الشركة', phone: 'رقم واتساب',
    send: 'أرسل الطلب', busy: 'جارٍ الإرسال…', bad: 'اكتب رقم واتساب كاملاً مع رمز الدولة.', fail: 'لم يصل الطلب. حاول مرة أخرى أو راسلنا على واتساب.',
    wa: 'أو راسلنا على واتساب', ok: 'وصلنا طلبك', okP: 'نرد على واتساب خلال 4 ساعات عمل، من السبت إلى الخميس.', ref: 'رقم الطلب'},
  fr: {back: "Message WhatsApp pas envoyé\u00a0? Laissez votre numéro, nous vous écrirons.", backGo: 'Laisser mon numéro', close: 'Fermer', port: 'Port ou ville de destination', opt: 'facultatif', mine: 'Mes demandes', late: "Nous n'avons pas pu confirmer la réception. Écrivez-nous sur WhatsApp avant de renvoyer.", which: 'Quel pays\u00a0?', free: "La demande est gratuite et sans engagement d'achat.", to: 'Nous vous écrirons au',
    hi: 'Bonjour SEPTLION,\nJe souhaite une cotation :', qty0: 'Quantité', country: 'Pays de destination', other: 'Autre pays', pick: 'Choisissez le pays de destination.', any: 'Choisir un pays', h: 'Demander une cotation', sub: 'Nous répondons sur WhatsApp sous 4 heures ouvrées, du samedi au jeudi.', prod: 'Produit et emballage', qty: 'Quelle quantité ?', ship: 'Transport', sea: 'Mer · conteneurs', land: 'Route · camions', box: ['conteneur', 'conteneurs'], lorry: ['camion', 'camions'], load: `Un camion ≈ ${String(TRUCK_T).replace('.', ',')} t`, less: 'Moins', add: 'Plus', name: 'Votre nom ou société', phone: 'Numéro WhatsApp',
    send: 'Envoyer la demande', busy: 'Envoi…', bad: "Écrivez le numéro WhatsApp complet avec l'indicatif du pays.", fail: "La demande n'est pas partie. Réessayez ou écrivez-nous sur WhatsApp.",
    wa: 'Ou écrivez-nous sur WhatsApp', ok: 'Demande bien reçue', okP: "Nous répondons sur WhatsApp sous 4 heures ouvrées, du samedi au jeudi.", ref: 'Référence'},
  en: {back: 'WhatsApp message not sent? Leave your number and we will write to you.', backGo: 'Leave my number', close: 'Close', port: 'Destination port or city', opt: 'optional', mine: 'My requests', late: 'We could not confirm that the request arrived. Write to us on WhatsApp before sending again.', which: 'Which country?', free: 'The request is free and does not commit you to buy.', to: 'We will write to you on',
    hi: 'Hello SEPTLION,\nI need a quotation:', qty0: 'Quantity', country: 'Destination country', other: 'Another country', pick: 'Choose the destination country.', any: 'Choose a country', h: 'Request a quotation', sub: 'We reply on WhatsApp within 4 working hours, Saturday to Thursday.', prod: 'Product and pack', qty: 'How much do you need?', ship: 'Shipping', sea: 'Sea · containers', land: 'Road · trucks', box: ['container', 'containers'], lorry: ['truck', 'trucks'], load: `One truck ≈ ${TRUCK_T} t`, less: 'Less', add: 'More', name: 'Your name or company', phone: 'WhatsApp number',
    send: 'Send request', busy: 'Sending…', bad: 'Write the full WhatsApp number with the country code.', fail: 'The request was not sent. Try again or write to us on WhatsApp.',
    wa: 'Or write to us on WhatsApp', ok: 'Request received', okP: 'We reply on WhatsApp within 4 working hours, Saturday to Thursday.', ref: 'Reference'},
  pt: {back: 'Mensagem de WhatsApp não enviada? Deixe o seu número e nós escrevemos-lhe.', backGo: 'Deixar o meu número', close: 'Fechar', port: 'Porto ou cidade de destino', opt: 'opcional', mine: 'Os meus pedidos (em inglês)', late: 'Não conseguimos confirmar a receção. Escreva-nos no WhatsApp antes de reenviar.', which: 'Que país?', free: 'O pedido é gratuito e não o obriga a comprar.', to: 'Vamos escrever-lhe para',
    hi: 'Olá SEPTLION,\nPreciso de uma cotação:', qty0: 'Quantidade', country: 'País de destino', other: 'Outro país', pick: 'Escolha o país de destino.', any: 'Escolha um país', h: 'Pedir cotação', sub: 'Respondemos no WhatsApp em 4 horas úteis, de sábado a quinta-feira.', prod: 'Produto e saco', qty: 'Que quantidade?', ship: 'Transporte', sea: 'Mar · contentores', land: 'Estrada · camiões', box: ['contentor', 'contentores'], lorry: ['camião', 'camiões'], load: `Um camião ≈ ${String(TRUCK_T).replace('.', ',')} t`, less: 'Menos', add: 'Mais', name: 'O seu nome ou empresa', phone: 'Número de WhatsApp',
    send: 'Enviar pedido', busy: 'A enviar…', bad: 'Escreva o número de WhatsApp completo com o indicativo do país.', fail: 'O pedido não foi enviado. Tente novamente ou escreva-nos no WhatsApp.',
    wa: 'Ou escreva-nos no WhatsApp', ok: 'Pedido recebido', okP: 'Respondemos no WhatsApp em 4 horas úteis, de sábado a quinta-feira.', ref: 'Referência'},
};

const css = `<style>@media(max-width:899px){body .wab{bottom:calc(84px + env(safe-area-inset-bottom,0px))}}.wab{position:fixed;inset-inline:12px;bottom:12px;z-index:60;max-width:560px;margin-inline:auto;display:flex;align-items:center;gap:10px;padding:12px 14px;background:#fff;color:#051945;border:2px solid #8fa6d6;border-radius:12px;box-shadow:0 8px 28px rgba(0,0,0,.35);font-size:15px;line-height:1.4}.wab p{margin:0;flex:1}.wab a{flex:none;background:#051945;color:#fff;padding:8px 12px;border-radius:8px;font-weight:700;text-decoration:none}.wab button{flex:none;background:none;border:0;color:#051945;font-size:22px;line-height:1;cursor:pointer;padding:0 4px}
.hx-top{display:flex;justify-content:space-between;gap:12px;font-size:13px;color:var(--edge)}.market h1{text-align:center;max-width:none;margin:22px 0 20px;color:#fff}.market .lead{margin-top:28px}.market .facts{margin-top:28px}
.qf{scroll-margin-top:88px;max-width:640px;margin-inline:auto;padding:1.5px;background:var(--edge);clip-path:var(--roof)}.qf>div{background:var(--card);clip-path:var(--roof);padding:26px 24px 24px;color:var(--ink)}.qf:focus-within{background:#8fa6d6}
.qf .qh{margin:0 0 2px;font-size:22px;text-align:center;color:var(--ink)}.qf .sub{margin:0 0 14px;color:var(--ink2);font-size:14px;text-align:center}.qf form{display:grid;grid-template-columns:1fr 1fr;gap:12px}.qf label{display:grid;gap:5px;font-size:13.5px;font-weight:600;color:var(--ink)}
.qf .in{display:block;padding:1.5px;background:var(--edge);clip-path:var(--cut8)}.qf .in:focus-within{background:#051945}.qf .in>*{display:block;width:100%;min-height:47px;padding:9px 14px;border:0;border-radius:0;outline:0;clip-path:var(--cut8);background:#fff;color:var(--ink);color-scheme:light;font:500 16px/1.4 var(--font)}
.qf .wide{grid-column:1/-1}.qf fieldset{border:0;margin:0;padding:0;min-width:0}.qf legend,.qf .lb{padding:0;margin:0 0 5px;font-size:13.5px;font-weight:600}.qf .seg{display:grid;grid-template-columns:1fr 1fr;gap:8px}.qf .seg label{position:relative;display:block}.qf .seg input{position:absolute;opacity:0;inset:0;width:100%;height:100%;margin:0;cursor:pointer}
.qf .seg span{display:grid;place-items:center;min-height:44px;background:#dfe5f0;clip-path:var(--cut8);font-size:14px}.qf .seg input:checked+span{background:#051945;color:#fff}.qf .seg input:focus-visible+span{background:#3b5784;color:#fff}
.qf .step>div{display:grid;grid-template-columns:48px minmax(0,1fr) 48px;align-items:center;min-height:50px;padding:3px}.qf .step button{height:44px;border:0;background:#051945;color:#fff;font:600 24px/1 var(--font);clip-path:var(--cut8);cursor:pointer}.qf .step .mid{padding:0;display:flex;justify-content:center;align-items:center;gap:8px;font-size:15px}.qf .mid input{width:60px;padding:0;border:0;outline:0;background:none;color:var(--ink);text-align:center;font:700 22px/1.4 var(--font);-moz-appearance:textfield;appearance:textfield}.qf .mid input::-webkit-inner-spin-button{appearance:none}
.qf label small{font-weight:400;color:var(--ink2)}.qf .load{margin:2px 0 0;font-size:13px;color:var(--ink2)}
.qf .hp{position:absolute;inset-inline-start:-9999px}.qf .btn,.qf .err{grid-column:1/-1}.qf .btn{cursor:pointer;font-family:inherit}.qf .btn.pri{background:#051945;color:#fff}.qf .btn.wa{background:#dfe5f0;color:var(--ink);margin-top:10px;width:100%}.qf .btn:disabled{opacity:.6}.qf .err{margin:0;color:#a3212b;font-size:14px}
.qf [hidden]{display:none!important}.qf .free{grid-column:1/-1;margin:0;text-align:center;font-size:13px;color:var(--ink2)}.qf .in>select,.calc .in>select{appearance:none;-webkit-appearance:none;padding-inline-end:40px;background:#fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 8'%3E%3Cpath d='M1 1l5 5 5-5' fill='none' stroke='%23051945' stroke-width='2'/%3E%3C/svg%3E") no-repeat right 16px center/12px 8px}[dir=rtl] .qf .in>select,[dir=rtl] .calc .in>select{background-position:left 16px center}.qf .done{text-align:center;outline:0}.qf .done b{font-size:22px}.qf .done p{margin:8px 0 0}@media(max-width:480px){.qf>div{padding:24px 16px 18px}.qf form{gap:10px}.qf .full{grid-column:1/-1}}@media(max-width:350px){.qf .step .mid{gap:3px;font-size:12px}.qf .mid input{width:42px;font-size:19px}.hx-top{font-size:10.5px;white-space:nowrap}.hx-top span:first-child{overflow:hidden;text-overflow:ellipsis}}</style>`;

// Phone rules, written as plain functions so the tests run the same code the page gets.
export function cleanPhone(v) {
  return v.replace(/[٠-٩]/g, c => c.charCodeAt(0) - 1632).replace(/[۰-۹]/g, c => c.charCodeAt(0) - 1776).replace(/[^\d+]/g, '').replace(/^00/, '+').replace(/(?!^)\+/g, '');
}
// The field after the buyer picks another country: `was` is the code the form put there itself.
// A full international number is the buyer's own and stays, even if it is from elsewhere.
export function swapCode(v, was, code) {
  const n = cleanPhone(v).replace(/^\+/, '');
  if (!n || n === was) return '+' + code + (code ? ' ' : '');
  if (!code) return '+' + n;
  if (n.indexOf(code) === 0 && n.length >= code.length + 7) return '+' + n;
  if (was && n.indexOf(was) === 0) return '+' + code + ' ' + n.slice(was.length);
  if (n.length > 10 && n[0] !== '0') return '+' + n;
  return '+' + code + ' ' + n;
}
// What is sent: digits with the calling code, or '' when the number cannot be complete.
// A number under its country's own code must be as long as numbers there are.
export function fullPhone(v, code, keepsZero) {
  const least = {20: 9, 211: 9, 212: 9, 234: 10, 249: 9, 251: 9, 254: 9, 255: 9, 256: 9, 964: 9, 966: 9};
  let n = cleanPhone(v).replace(/^\+/, '');
  if (code && n[0] === '0') n = code + n;
  else if (code && n.length <= 10 && n.indexOf(code) !== 0) n = code + n;
  if (code && !keepsZero && n.indexOf(code + '0') === 0) n = code + n.slice(code.length + 1);
  if (code && n.indexOf(code) === 0 && n.length - code.length < (least[code] || 0)) return '';
  return /^[1-9]\d{9,14}$/.test(n) ? n : '';
}

// `products` are the catalog entries with their name in the page language; `land` says a truck
// from the mill can reach this country, as in the client's sheet.
// Without a market (`m` null: product pages and guides) the buyer picks the country from
// `countries` ([slug, name in the page language, English name]), which also sets the calling code.
export function quoteForm(m, lang, wa, products, land, {countries = [], channel = 'market_page', port = ''} = {}) {
  const f = F[lang], dial = m ? DIAL[m.slug] : '';
  const pick = m ? '' : `<label class="wide">${esc(f.country)}<span class="in"><select name="country" required><option value="">${esc(f.any)}</option>${countries.map(([slug, name, en]) => `<option value="${esc(en)}" data-slug="${slug}" data-dial="${DIAL[slug]}"${KEEPS_ZERO.has(DIAL[slug]) ? ' data-zero="1"' : ''}>${esc(name)}</option>`).join('')}<option value="Other">${esc(f.other)}</option></select></span></label><label class="wide" hidden>${esc(f.which)}<span class="in"><input name="other" maxlength="60" autocomplete="country-name"></span></label>`;
  const options = products.map(p => {
    const e = englishProduct(p);
    return `<option value="${esc(e.name + ' ' + e.size)}" data-pack="${esc(e.size)}">${esc((lang === 'ar' ? p.name : e.name) + ' · ' + (lang === 'ar' ? p.size : e.size))}</option>`;
  }).join('');
  const cfg = JSON.stringify({u: ENDPOINT, c: m ? m.names.en : '', ch: channel, l: lang, d: String(dial), z: KEEPS_ZERO.has(dial), hi: f.hi, lb: [f.prod, f.qty0, f.country], w: {sea: f.box, land: f.lorry}, n: m ? m.names[lang] || m.names.en : '', bk: [f.back, f.backGo, f.close], t: {busy: f.busy, send: f.send, bad: f.bad, fail: f.fail, late: f.late, pick: f.pick}}).replace(/</g, '\\u003c');
  const ship = land ? `<fieldset class="wide"><legend>${esc(f.ship)}</legend><div class="seg"><label><input type="radio" name="mode" value="sea" checked><span>${esc(f.sea)}</span></label><label><input type="radio" name="mode" value="land"><span>${esc(f.land)}</span></label></div></fieldset>` : '';
  return `${css}<div class="qf" id="request"><div><div class="ask"><h2 class="qh">${esc(f.h)}</h2><p class="sub">${esc(f.sub)}</p>
<form novalidate aria-label="${esc(f.h)}"><label class="wide">${esc(f.prod)}<span class="in"><select name="product">${options}</select></span></label>${ship}
<div class="wide step" role="group" aria-label="${esc(f.qty)}"><p class="lb">${esc(f.qty)}</p><div class="in"><button type="button" data-d="-1" aria-label="${esc(f.less)}">−</button><span class="mid"><input name="quantity" type="text" inputmode="numeric" maxlength="4" value="1" aria-label="${esc(f.qty)}"><span class="unit">${esc(f.box[0])}</span></span><button type="button" data-d="1" aria-label="${esc(f.add)}">+</button></div>${land && m && TRUCK_KNOWN.includes(m.slug) ? `<p class="load" hidden>${esc(f.load)}</p>` : ''}</div>${pick}<label class="wide"><span>${esc(f.port)} <small>${esc(f.opt)}</small></span><span class="in"><input name="port" maxlength="120" autocomplete="off" placeholder="${esc(port)}"></span></label>
<label class="full">${esc(f.name)}<span class="in"><input name="name" required maxlength="160" autocomplete="organization"></span></label><label class="full">${esc(f.phone)}<span class="in"><input name="phone" type="tel" inputmode="tel" dir="ltr" required maxlength="40" autocomplete="tel" value="+${dial}${dial ? ' ' : ''}"></span></label>
<input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true"><p class="err" role="alert" hidden></p><button class="btn pri" type="submit">${esc(f.send)}</button><p class="free">${esc(f.free)} <a href="${companyPath('privacy', lang)}" target="_blank" rel="noopener">${esc(lang === 'pt' ? 'Privacidade' : COMPANY_COPY.privacy[lang].short)}</a></p></form>
<a class="btn wa" href="${esc(wa)}">${ICON_WA}${esc(f.wa)}</a></div>
<div class="done" role="status" tabindex="-1" hidden><b>${esc(f.ok)}</b><p>${esc(f.okP)}</p><p>${esc(f.to)} <b dir="ltr" class="num" style="font-size:inherit"></b></p><p class="sub">${esc(f.ref)}${lang === 'fr' ? '\u00a0' : ''}: <span dir="ltr" class="ref"></span></p><a class="btn pri" href="${{ar: '/', fr: '/fr/'}[lang] || '/en/'}#orders">${esc(f.mine)}</a></div></div></div>
<script>(function(){var C=${cfg},b=document.getElementById('request'),f=b.querySelector('form'),e=b.querySelector('.err'),k=f.querySelector('[type=submit]'),q=f.elements.quantity,opened=false;
var land=function(){return !!f.elements.mode&&f.elements.mode.value==='land'},count=function(){return Math.min(9999,Math.max(1,parseInt(cleanPhone(q.value).replace('+',''),10)||1))};
var word=function(n){var w=C.w[land()?'land':'sea'];return n===1?w[0]:w[2]&&n>1&&n<11?w[2]:w[1]};
var show=function(){var t=f.querySelector('.load');f.querySelector('.unit').textContent=word(count());if(t)t.hidden=!land()};
q.addEventListener('input',show);q.addEventListener('click',function(){q.select()});q.addEventListener('blur',function(){q.value=count();show()});f.addEventListener('change',show);f.querySelector('.step').addEventListener('click',function(e){var d=e.target.getAttribute('data-d');if(d){q.value=Math.min(9999,Math.max(1,count()+Number(d)));show()}});show();
var visit=function(o){if(window.slVisit)window.slVisit(o)},say=function(t,el){e.textContent=t;e.hidden=!t;if(el)el.focus()};
document.addEventListener('DOMContentLoaded',function(){var fab=document.querySelector('.fab');if(fab&&window.IntersectionObserver)new IntersectionObserver(function(x){fab.classList.toggle('off',x[0].isIntersecting)},{rootMargin:'0px 0px -35% 0px'}).observe(b)});
${cleanPhone};${swapCode};${fullPhone};
var cs=f.elements.country,ot=f.elements.other,t=f.elements.phone,was=C.d,place=function(){if(!cs)return;var o=cs.options[cs.selectedIndex];ot.parentNode.parentNode.hidden=cs.value!=='Other';C.c=cs.value==='Other'?ot.value.trim():cs.value;C.d=o.getAttribute('data-dial')||'';C.z=!!o.getAttribute('data-zero')};
if(cs)cs.addEventListener('change',function(){place();t.value=swapCode(t.value,was,C.d);was=C.d;say('')});
if(cs){var from=(/[?&]country=([a-z-]+)/.exec(location.search)||[])[1],pre=from&&cs.querySelector('option[data-slug="'+from+'"]');if(pre){pre.selected=true;cs.dispatchEvent(new Event('change'))}}
var WK='sl_wa',sent=false;document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href^="https://wa.me/"]');if(a)try{sessionStorage.setItem(WK,String(Date.now()))}catch(x){}},true);
var back=function(){var ts=0;try{ts=+sessionStorage.getItem(WK)||0}catch(x){}var a=Date.now()-ts;if(!ts||sent||a<3000||a>1800000||document.querySelector('.wab'))return;try{sessionStorage.removeItem(WK)}catch(x){}var w=document.createElement('div');w.className='wab';w.setAttribute('role','status');var p=document.createElement('p');p.textContent=C.bk[0];var g=document.createElement('a');g.href='#request';g.textContent=C.bk[1];var c=document.createElement('button');c.type='button';c.setAttribute('aria-label',C.bk[2]);c.textContent='\u00d7';w.appendChild(p);w.appendChild(g);w.appendChild(c);document.body.appendChild(w);visit({p:'/e/wa-back'});
g.addEventListener('click',function(ev){ev.preventDefault();w.remove();visit({p:'/e/wa-back-click'});b.scrollIntoView({behavior:'smooth',block:'start'});setTimeout(function(){t.focus()},400)});c.addEventListener('click',function(){w.remove()})};
document.addEventListener('visibilitychange',function(){if(document.visibilityState==='visible')back()});addEventListener('pageshow',function(){setTimeout(back,300)});
addEventListener('pageshow',function(){place();was=C.d;show()});
var w=b.querySelector('a.wa');w.addEventListener('click',function(){var s=f.elements.product,n=count(),x=[C.hi,C.lb[0]+': '+s.options[s.selectedIndex].text,C.lb[1]+': '+n+' '+word(n)];if(cs&&cs.value)x.push(C.lb[2]+': '+(cs.value==='Other'&&ot.value.trim()||cs.options[cs.selectedIndex].text));if(!cs)x.push(C.c);if(f.elements.port.value.trim())x.push(f.elements.port.value.trim());x.push('septlion.com'+location.pathname);w.href=w.href.split('?')[0]+'?text='+encodeURIComponent(x.join('\\n'))});
f.addEventListener('focusin',function(){if(!opened){opened=true;visit({p:'/e/request-open'})}});
f.addEventListener('submit',function(ev){ev.preventDefault();say('');place();var name=f.elements.name.value.trim(),d=fullPhone(t.value,C.d,C.z);
if(!name){visit({p:'/e/request-invalid/name'});f.elements.name.reportValidity();return}
if(!C.c){visit({p:'/e/request-invalid/country'});say(C.t.pick,cs.value?ot:cs);return}
if(!d){visit({p:'/e/request-invalid/phone'});say(C.t.bad,f.elements.phone);return}
var n=count(),s=f.elements.product,keep=function(ref){try{var K='septlion.preview.requests.v3',L=JSON.parse(localStorage.getItem(K)||'[]')||[],id=ref||'RFQ-'+Date.now().toString().slice(-7);L.unshift({id:id,ref:ref||'',kind:'free',title:s.options[s.selectedIndex].text,description:n+' '+word(n)+' · '+[C.n||(cs&&cs.value!=='Other'?cs.options[cs.selectedIndex].text:C.c),f.elements.port.value.trim()].filter(Boolean).join(' · '),evaluation:'pending',sent:true,sentVia:'platform',createdAt:new Date().toISOString()});localStorage.setItem(K,JSON.stringify(L.slice(0,50)))}catch(x){}};k.disabled=true;k.textContent=C.t.busy;
var stop=window.AbortController?new AbortController():null,late=setTimeout(function(){if(stop)stop.abort()},25000);
fetch(C.u,{method:'POST',signal:stop?stop.signal:null,headers:{'Content-Type':'application/json'},body:JSON.stringify({companyName:name,contactName:name,phone:'+'+d,country:C.c,destinationPort:f.elements.port.value.trim(),quantity:n+' '+(land()?'truck':'container')+(n===1?'':'s'),packing:s.options[s.selectedIndex].getAttribute('data-pack'),website:f.elements.website.value,product:s.value,channel:C.ch,notes:(f.elements.mode?'By '+(land()?'road':'sea')+'. ':'')+'Page: '+location.pathname+' ('+C.l+')'})})
.then(function(r){return r.json().then(function(j){if(!r.ok||!j.ok)throw 0;return j})})
.then(function(j){clearTimeout(late);sent=true;visit({p:'/e/request-sent',x:j.reference||''});b.querySelector('.ref').textContent=j.reference||'';keep(j.reference);b.querySelector('.num').textContent='+'+d;b.querySelector('.ask').hidden=true;var n=b.querySelector('.done');n.hidden=false;n.focus({preventScroll:true});b.scrollIntoView({block:'start'})})
.catch(function(x){clearTimeout(late);visit({p:'/e/request-error'});k.disabled=false;k.textContent=C.t.send;say(x&&x.name==='AbortError'?C.t.late:C.t.fail)})})})();</script>`;
}
