// The short quotation form on each /markets/<country>/ page. Buyers who came from search
// could only write on WhatsApp or by email, so a request was lost when they did not finish
// there. This form sends it to submit-demand-rfq, where it is saved and the team is alerted.
// The choices are the ones the client's own quotation sheet offers: the catalog products with
// their pack, an exact number of containers (or trucks where a truck can reach the country)
// and the S-1 to S-7 order levels, read from the client's page so the two cannot drift.
import {esc, englishProduct} from './customer-seo.mjs';
import {CLIENT, ICON_WA} from './seo-theme.mjs';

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
const levels = /const LEVELS=(\[\[.*?\]\]);/.exec(CLIENT)?.[1], truck = /TRUCK_T=([\d.]+)/.exec(CLIENT)?.[1];
if (!levels || !truck) throw new Error('Home page: order levels or truck load not found');
export const LEVELS = JSON.parse(levels.replace(/'/g, '"'));
const TRUCK_T = Number(truck);
// Numbers in these countries keep their leading zero after the calling code.
const KEEPS_ZERO = new Set([225, 229, 242]);

const F = {
  ar: {country: 'بلد الوصول', other: 'بلد آخر', pick: 'اختر بلد الوصول.', h: 'اطلب عرض سعر', sub: 'حدّد طلبك، ويصلك الرد على واتساب.', prod: 'الصنف والعبوة', qty: 'كم تحتاج؟', ship: 'طريقة الشحن', sea: 'بحراً · حاويات', land: 'براً · شاحنات', box: ['حاوية', 'حاوية'], lorry: ['شاحنة', 'شاحنة'], more: 'فأكثر', load: `الشاحنة ≈ ${TRUCK_T} طن`, less: 'تقليل', add: 'زيادة', name: 'اسمك أو اسم الشركة', phone: 'رقم واتساب',
    send: 'أرسل الطلب', busy: 'جارٍ الإرسال…', bad: 'اكتب رقم واتساب كاملاً مع رمز الدولة.', fail: 'لم يصل الطلب. حاول مرة أخرى أو راسلنا على واتساب.',
    wa: 'أو راسلنا على واتساب', ok: 'وصلنا طلبك', okP: 'سيرد عليك فريق سبتليون على واتساب.', ref: 'رقم الطلب'},
  fr: {country: 'Pays de destination', other: 'Autre pays', pick: 'Choisissez le pays de destination.', h: 'Demander une cotation', sub: 'Précisez votre besoin. Nous répondons sur WhatsApp.', prod: 'Produit et sac', qty: 'Quelle quantité ?', ship: 'Transport', sea: 'Mer · conteneurs', land: 'Route · camions', box: ['conteneur', 'conteneurs'], lorry: ['camion', 'camions'], more: 'et plus', load: `Un camion ≈ ${String(TRUCK_T).replace('.', ',')} t`, less: 'Moins', add: 'Plus', name: 'Votre nom ou société', phone: 'Numéro WhatsApp',
    send: 'Envoyer la demande', busy: 'Envoi…', bad: "Écrivez le numéro WhatsApp complet avec l'indicatif du pays.", fail: "La demande n'est pas partie. Réessayez ou écrivez-nous sur WhatsApp.",
    wa: 'Ou écrivez-nous sur WhatsApp', ok: 'Demande bien reçue', okP: "L'équipe SEPTLION vous répondra sur WhatsApp.", ref: 'Référence'},
  en: {country: 'Destination country', other: 'Another country', pick: 'Choose the destination country.', h: 'Request a quotation', sub: 'Set your order. We reply on WhatsApp.', prod: 'Product and pack', qty: 'How much do you need?', ship: 'Shipping', sea: 'Sea · containers', land: 'Road · trucks', box: ['container', 'containers'], lorry: ['truck', 'trucks'], more: 'and more', load: `One truck ≈ ${TRUCK_T} t`, less: 'Less', add: 'More', name: 'Your name or company', phone: 'WhatsApp number',
    send: 'Send request', busy: 'Sending…', bad: 'Write the full WhatsApp number with the country code.', fail: 'The request was not sent. Try again or write to us on WhatsApp.',
    wa: 'Or write to us on WhatsApp', ok: 'Request received', okP: 'The SEPTLION team will reply on WhatsApp.', ref: 'Reference'},
  pt: {country: 'País de destino', other: 'Outro país', pick: 'Escolha o país de destino.', h: 'Pedir cotação', sub: 'Indique o seu pedido. Respondemos no WhatsApp.', prod: 'Produto e saco', qty: 'Que quantidade?', ship: 'Transporte', sea: 'Mar · contentores', land: 'Estrada · camiões', box: ['contentor', 'contentores'], lorry: ['camião', 'camiões'], more: 'ou mais', load: `Um camião ≈ ${String(TRUCK_T).replace('.', ',')} t`, less: 'Menos', add: 'Mais', name: 'O seu nome ou empresa', phone: 'Número de WhatsApp',
    send: 'Enviar pedido', busy: 'A enviar…', bad: 'Escreva o número de WhatsApp completo com o indicativo do país.', fail: 'O pedido não foi enviado. Tente novamente ou escreva-nos no WhatsApp.',
    wa: 'Ou escreva-nos no WhatsApp', ok: 'Pedido recebido', okP: 'A equipa SEPTLION responderá no WhatsApp.', ref: 'Referência'},
};

const css = `<style>.hx-top{display:flex;justify-content:space-between;gap:12px;font-size:13px;color:var(--edge)}.market h1{text-align:center;max-width:none;margin:22px 0 20px;color:#fff}.market .lead{margin-top:28px}.market .facts{margin-top:28px}
.qf{scroll-margin-top:88px;max-width:640px;margin-inline:auto;padding:1.5px;background:var(--edge);clip-path:var(--roof)}.qf>div{background:var(--card);clip-path:var(--roof);padding:26px 24px 24px;color:var(--ink)}.qf:focus-within{background:#8fa6d6}
.qf .sub{margin:0 0 14px;color:var(--ink2);font-size:14px;text-align:center}.qf form{display:grid;grid-template-columns:1fr 1fr;gap:12px}.qf label{display:grid;gap:5px;font-size:13.5px;font-weight:600;color:var(--ink)}
.qf .in{display:block;padding:1.5px;background:var(--edge);clip-path:var(--cut8)}.qf .in:focus-within{background:#051945}.qf .in>*{display:block;width:100%;min-height:47px;padding:9px 14px;border:0;border-radius:0;outline:0;clip-path:var(--cut8);background:#fff;color:var(--ink);color-scheme:light;font:500 16px/1.4 var(--font)}
.qf .wide{grid-column:1/-1}.qf fieldset{border:0;margin:0;padding:0;min-width:0}.qf legend,.qf .lb{padding:0;margin:0 0 5px;font-size:13.5px;font-weight:600}.qf .seg{display:grid;grid-template-columns:1fr 1fr;gap:8px}.qf .seg label{position:relative;display:block}.qf .seg input{position:absolute;opacity:0;inset:0;width:100%;height:100%;margin:0;cursor:pointer}
.qf .seg span{display:grid;place-items:center;min-height:44px;background:#dfe5f0;clip-path:var(--cut8);font-size:14px}.qf .seg input:checked+span{background:#051945;color:#fff}.qf .seg input:focus-visible+span{background:#3b5784;color:#fff}
.qf .step>div{display:grid;grid-template-columns:48px minmax(0,1fr) 48px;align-items:center;min-height:50px;padding:3px}.qf .step button{height:44px;border:0;background:#051945;color:#fff;font:600 24px/1 var(--font);clip-path:var(--cut8);cursor:pointer}.qf .step .mid{padding:0;display:flex;justify-content:center;align-items:center;gap:8px;font-size:15px}.qf .mid input{width:60px;padding:0;border:0;outline:0;background:none;color:var(--ink);text-align:center;font:700 22px/1.4 var(--font);-moz-appearance:textfield;appearance:textfield}.qf .mid input::-webkit-inner-spin-button{appearance:none}
.qf .lv{display:flex;justify-content:space-between;gap:10px;margin:7px 0 0;font-size:13px;color:var(--ink2)}.qf .lv b{color:var(--ink)}.qf .load{margin:2px 0 0;font-size:13px;color:var(--ink2)}
.qf .hp{position:absolute;inset-inline-start:-9999px}.qf .btn,.qf .err{grid-column:1/-1}.qf .btn{cursor:pointer;font-family:inherit}.qf .btn.pri{background:#051945;color:#fff}.qf .btn.wa{background:#dfe5f0;color:var(--ink);margin-top:10px;width:100%}.qf .btn:disabled{opacity:.6}.qf .err{margin:0;color:#a3212b;font-size:14px}
.qf .done{text-align:center;outline:0}.qf .done b{font-size:22px}.qf .done p{margin:8px 0 0}@media(max-width:480px){.qf>div{padding:24px 16px 18px}.qf form{gap:10px}.qf .full{grid-column:1/-1}}@media(max-width:350px){.qf .step .mid{gap:3px;font-size:12px}.qf .mid input{width:42px;font-size:19px}.hx-top{font-size:10.5px;white-space:nowrap}.hx-top span:first-child{overflow:hidden;text-overflow:ellipsis}}</style>`;

// `products` are the catalog entries with their name in the page language; `land` says a truck
// from the mill can reach this country, as in the client's sheet.
// Without a market (`m` null: product pages and guides) the buyer picks the country from
// `countries` ([slug, name in the page language, English name]), which also sets the calling code.
export function quoteForm(m, lang, wa, products, land, {countries = [], channel = 'market_page'} = {}) {
  const f = F[lang], dial = m ? DIAL[m.slug] : '';
  const pick = m ? '' : `<label class="wide">${esc(f.country)}<span class="in"><select name="country" required><option value="">${esc(f.pick.replace(/\.$/, ''))}</option>${countries.map(([slug, name, en]) => `<option value="${esc(en)}" data-dial="${DIAL[slug]}"${KEEPS_ZERO.has(DIAL[slug]) ? ' data-zero="1"' : ''}>${esc(name)}</option>`).join('')}<option value="Other">${esc(f.other)}</option></select></span></label>`;
  const options = products.map(p => {
    const e = englishProduct(p);
    return `<option value="${esc(e.name + ' ' + e.size)}" data-pack="${esc(e.size)}">${esc((lang === 'ar' ? p.name : e.name) + ' · ' + (lang === 'ar' ? p.size : e.size))}</option>`;
  }).join('');
  const cfg = JSON.stringify({u: ENDPOINT, c: m ? m.names.en : '', ch: channel, l: lang, d: KEEPS_ZERO.has(dial) ? '' : String(dial), v: LEVELS.map(l => lang === 'ar' ? l : [l[0], '', l[2], l[3]]), w: {sea: f.box, land: f.lorry}, t: {more: f.more, busy: f.busy, send: f.send, bad: f.bad, fail: f.fail, pick: f.pick}}).replace(/</g, '\\u003c');
  const ship = land ? `<fieldset class="wide"><legend>${esc(f.ship)}</legend><div class="seg"><label><input type="radio" name="mode" value="sea" checked><span>${esc(f.sea)}</span></label><label><input type="radio" name="mode" value="land"><span>${esc(f.land)}</span></label></div></fieldset>` : '';
  return `${css}<div class="qf" id="request"><div><div class="ask"><p class="sub">${esc(f.sub)}</p>
<form novalidate aria-label="${esc(f.h)}"><label class="wide">${esc(f.prod)}<span class="in"><select name="product">${options}</select></span></label>${ship}
<div class="wide step" role="group" aria-label="${esc(f.qty)}"><p class="lb">${esc(f.qty)}</p><div class="in"><button type="button" data-d="-1" aria-label="${esc(f.less)}">−</button><span class="mid"><input name="quantity" type="number" inputmode="numeric" min="1" max="9999" step="1" value="1" aria-label="${esc(f.qty)}"><span class="unit">${esc(f.box[0])}</span></span><button type="button" data-d="1" aria-label="${esc(f.add)}">+</button></div><p class="lv" aria-live="polite"><b></b><span></span></p>${land ? `<p class="load" hidden>${esc(f.load)}</p>` : ''}</div>${pick}
<label class="full">${esc(f.name)}<span class="in"><input name="name" required maxlength="160" autocomplete="organization"></span></label><label class="full">${esc(f.phone)}<span class="in"><input name="phone" type="tel" inputmode="tel" dir="ltr" required maxlength="40" autocomplete="tel" value="+${dial}${dial ? ' ' : ''}"></span></label>
<input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true"><p class="err" role="alert" hidden></p><button class="btn pri" type="submit">${esc(f.send)}</button></form>
<a class="btn wa" href="${esc(wa)}">${ICON_WA}${esc(f.wa)}</a></div>
<div class="done" role="status" tabindex="-1" hidden><b>${esc(f.ok)}</b><p>${esc(f.okP)}</p><p class="sub">${esc(f.ref)}: <span dir="ltr" class="ref"></span></p></div></div></div>
<script>(function(){var C=${cfg},b=document.getElementById('request'),f=b.querySelector('form'),e=b.querySelector('.err'),k=f.querySelector('[type=submit]'),q=f.elements.quantity,opened=false;
var land=function(){return !!f.elements.mode&&f.elements.mode.value==='land'},count=function(){return Math.min(9999,Math.max(1,parseInt(q.value,10)||1))},lv=function(){var n=count();return C.v.filter(function(l){return n>=l[2]&&(l[3]===null||n<=l[3])})[0]};
var show=function(){var l=lv(),w=C.w[land()?'land':'sea'],p=f.querySelector('.lv'),t=f.querySelector('.load');f.querySelector('.unit').textContent=w[count()===1?0:1];p.firstChild.textContent=l[0]+(l[1]?' · '+l[1]:'');p.lastChild.textContent=(l[3]===null?l[2]+' '+w[1]+' '+C.t.more:l[2]+'–'+l[3]+' '+w[1]);if(t)t.hidden=!land()};
q.addEventListener('input',show);q.addEventListener('blur',function(){q.value=count();show()});f.addEventListener('change',show);f.querySelector('.step').addEventListener('click',function(e){var d=e.target.getAttribute('data-d');if(d){q.value=Math.min(9999,Math.max(1,count()+Number(d)));show()}});show();
var visit=function(o){if(window.slVisit)window.slVisit(o)},say=function(t,el){e.textContent=t;e.hidden=!t;if(el)el.focus()};
document.addEventListener('DOMContentLoaded',function(){var fab=document.querySelector('.fab');if(fab&&window.IntersectionObserver)new IntersectionObserver(function(x){fab.classList.toggle('off',x[0].isIntersecting)}).observe(b)});
var cs=f.elements.country;if(cs)cs.addEventListener('change',function(){var o=cs.options[cs.selectedIndex],d=o.getAttribute('data-dial')||'',t=f.elements.phone,old=C.dial||'';C.c=cs.value;C.d=o.getAttribute('data-zero')?'':d;C.dial=d;var rest=t.value.replace(/\\s+/g,' ').trim();if(rest.indexOf('+'+old)===0)rest=rest.slice(1+old.length).trim();t.value='+'+d+(d?' ':'')+rest;say('')});
f.addEventListener('focusin',function(){if(!opened){opened=true;visit({p:'/e/request-open'})}});
f.addEventListener('submit',function(ev){ev.preventDefault();say('');var name=f.elements.name.value.trim(),d=f.elements.phone.value.replace(/\\D/g,'').replace(/^00/,'');
if(!name){f.elements.name.reportValidity();return}
if(!C.c){say(C.t.pick,cs);return}
if(C.d&&d.indexOf(C.d+'0')===0)d=C.d+d.slice(C.d.length+1);
if(!/^[1-9]\\d{9,14}$/.test(d)){say(C.t.bad,f.elements.phone);return}
var n=count(),s=f.elements.product;k.disabled=true;k.textContent=C.t.busy;
fetch(C.u,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({companyName:name,contactName:name,phone:'+'+d,country:C.c,quantity:n+' '+(land()?'truck':'container')+(n===1?'':'s'),packing:s.options[s.selectedIndex].getAttribute('data-pack'),website:f.elements.website.value,product:s.value,channel:C.ch,notes:'Level '+lv()[0]+(f.elements.mode?', by '+(land()?'road':'sea'):'')+'. Page: '+location.pathname+' ('+C.l+')'})})
.then(function(r){return r.json().then(function(j){if(!r.ok||!j.ok)throw 0;return j})})
.then(function(j){visit({p:'/e/request-sent',x:j.reference||''});b.querySelector('.ref').textContent=j.reference||'';b.querySelector('.ask').hidden=true;var n=b.querySelector('.done');n.hidden=false;n.focus()})
.catch(function(){visit({p:'/e/request-error'});k.disabled=false;k.textContent=C.t.send;say(C.t.fail)})})})();</script>`;
}
