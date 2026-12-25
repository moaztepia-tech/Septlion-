// The short quotation form on each /markets/<country>/ page. Buyers who came from search
// could only write on WhatsApp or by email, so a request was lost when they did not finish
// there. This form sends it to submit-demand-rfq, where it is saved and the team is alerted.
import {esc} from './customer-seo.mjs';
import {ICON_WA} from './seo-theme.mjs';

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
// Numbers in these countries keep their leading zero after the calling code.
const KEEPS_ZERO = new Set([225, 229, 242]);

const F = {
  ar: {h: 'اطلب عرض سعر', sub: 'أربع خانات فقط، ويصلك الرد على واتساب.', bag: 'وزن العبوة', qty: 'الكمية', name: 'اسمك أو اسم الشركة', phone: 'رقم واتساب',
    bags: ['50 كجم', '25 كجم', '10 كجم', '1 كجم', 'لم أحدد'], qtys: ['حاوية واحدة', '2–5 حاويات', 'أكثر من 5', 'لم أحدد'],
    send: 'أرسل الطلب', busy: 'جارٍ الإرسال…', bad: 'اكتب رقم واتساب كاملاً مع رمز الدولة.', fail: 'لم يصل الطلب. حاول مرة أخرى أو راسلنا على واتساب.',
    wa: 'أو راسلنا على واتساب', ok: 'وصلنا طلبك', okP: 'سيرد عليك فريق سبتليون على واتساب.', ref: 'رقم الطلب'},
  fr: {h: 'Demander une cotation', sub: 'Quatre champs seulement. Nous répondons sur WhatsApp.', bag: 'Poids du sac', qty: 'Quantité', name: 'Votre nom ou société', phone: 'Numéro WhatsApp',
    bags: ['50 kg', '25 kg', '10 kg', '1 kg', 'À définir'], qtys: ['1 conteneur', '2–5 conteneurs', 'Plus de 5', 'À définir'],
    send: 'Envoyer la demande', busy: 'Envoi…', bad: "Écrivez le numéro WhatsApp complet avec l'indicatif du pays.", fail: "La demande n'est pas partie. Réessayez ou écrivez-nous sur WhatsApp.",
    wa: 'Ou écrivez-nous sur WhatsApp', ok: 'Demande bien reçue', okP: "L'équipe SEPTLION vous répondra sur WhatsApp.", ref: 'Référence'},
  en: {h: 'Request a quotation', sub: 'Four fields only. We reply on WhatsApp.', bag: 'Bag size', qty: 'Quantity', name: 'Your name or company', phone: 'WhatsApp number',
    bags: ['50 kg', '25 kg', '10 kg', '1 kg', 'Not sure'], qtys: ['1 container', '2–5 containers', 'More than 5', 'Not sure'],
    send: 'Send request', busy: 'Sending…', bad: 'Write the full WhatsApp number with the country code.', fail: 'The request was not sent. Try again or write to us on WhatsApp.',
    wa: 'Or write to us on WhatsApp', ok: 'Request received', okP: 'The SEPTLION team will reply on WhatsApp.', ref: 'Reference'},
  pt: {h: 'Pedir cotação', sub: 'Apenas quatro campos. Respondemos no WhatsApp.', bag: 'Peso do saco', qty: 'Quantidade', name: 'O seu nome ou empresa', phone: 'Número de WhatsApp',
    bags: ['50 kg', '25 kg', '10 kg', '1 kg', 'A definir'], qtys: ['1 contentor', '2–5 contentores', 'Mais de 5', 'A definir'],
    send: 'Enviar pedido', busy: 'A enviar…', bad: 'Escreva o número de WhatsApp completo com o indicativo do país.', fail: 'O pedido não foi enviado. Tente novamente ou escreva-nos no WhatsApp.',
    wa: 'Ou escreva-nos no WhatsApp', ok: 'Pedido recebido', okP: 'A equipa SEPTLION responderá no WhatsApp.', ref: 'Referência'},
};
// What the team reads is always English, whatever the page language.
const BAGS = F.en.bags, QTYS = ['1 container', '2–5 containers', 'More than 5 containers', 'Not sure'];

const css = `<style>.hx-top{display:flex;justify-content:space-between;gap:12px;font-size:13px;color:var(--edge)}.market h1{text-align:center;max-width:none;margin:22px 0 20px;color:#fff}.market .lead{margin-top:28px}.market .facts{margin-top:28px}
.qf{scroll-margin-top:88px;max-width:640px;margin-inline:auto;padding:1.5px;background:var(--edge);clip-path:var(--roof)}.qf>div{background:var(--card);clip-path:var(--roof);padding:26px 24px 24px;color:var(--ink)}.qf:focus-within{background:#8fa6d6}
.qf .sub{margin:0 0 14px;color:var(--ink2);font-size:14px;text-align:center}.qf form{display:grid;grid-template-columns:1fr 1fr;gap:12px}.qf label{display:grid;gap:5px;font-size:13.5px;font-weight:600;color:var(--ink)}
.qf .in{display:block;padding:1.5px;background:var(--edge);clip-path:var(--cut8)}.qf .in:focus-within{background:#051945}.qf .in>*{display:block;width:100%;min-height:47px;padding:9px 14px;border:0;border-radius:0;outline:0;clip-path:var(--cut8);background:#fff;color:var(--ink);color-scheme:light;font:500 16px/1.4 var(--font)}
.qf .hp{position:absolute;inset-inline-start:-9999px}.qf .btn,.qf .err{grid-column:1/-1}.qf .btn{cursor:pointer;font-family:inherit}.qf .btn.pri{background:#051945;color:#fff}.qf .btn.wa{background:#dfe5f0;color:var(--ink);margin-top:10px;width:100%}.qf .btn:disabled{opacity:.6}.qf .err{margin:0;color:#a3212b;font-size:14px}
.qf .done{text-align:center;outline:0}.qf .done b{font-size:22px}.qf .done p{margin:8px 0 0}@media(max-width:480px){.qf>div{padding:24px 16px 18px}.qf form{gap:10px;grid-template-columns:.85fr 1.15fr}.qf select{padding-inline:12px 4px!important}.qf .full{grid-column:1/-1}}@media(max-width:350px){.hx-top{font-size:11px;white-space:nowrap}.qf label{grid-column:1/-1}}</style>`;

export function quoteForm(m, lang, wa) {
  const f = F[lang], dial = DIAL[m.slug];
  const opts = (labels, values) => labels.map((l, i) => `<option value="${esc(values[i])}">${esc(l)}</option>`).join('');
  const cfg = JSON.stringify({u: ENDPOINT, c: m.names.en, l: lang, d: KEEPS_ZERO.has(dial) ? '' : String(dial), t: {busy: f.busy, send: f.send, bad: f.bad, fail: f.fail}}).replace(/</g, '\\u003c');
  return `${css}<div class="qf" id="request"><div><div class="ask"><p class="sub">${esc(f.sub)}</p>
<form novalidate aria-label="${esc(f.h)}"><label>${esc(f.bag)}<span class="in"><select name="packing">${opts(f.bags, BAGS)}</select></span></label><label>${esc(f.qty)}<span class="in"><select name="quantity">${opts(f.qtys, QTYS)}</select></span></label>
<label class="full">${esc(f.name)}<span class="in"><input name="name" required maxlength="160" autocomplete="organization"></span></label><label class="full">${esc(f.phone)}<span class="in"><input name="phone" type="tel" inputmode="tel" dir="ltr" required maxlength="40" autocomplete="tel" value="+${dial} "></span></label>
<input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true"><p class="err" role="alert" hidden></p><button class="btn pri" type="submit">${esc(f.send)}</button></form>
<a class="btn wa" href="${esc(wa)}">${ICON_WA}${esc(f.wa)}</a></div>
<div class="done" role="status" tabindex="-1" hidden><b>${esc(f.ok)}</b><p>${esc(f.okP)}</p><p class="sub">${esc(f.ref)}: <span dir="ltr" class="ref"></span></p></div></div></div>
<script>(function(){var C=${cfg},b=document.getElementById('request'),f=b.querySelector('form'),e=b.querySelector('.err'),k=f.querySelector('button'),opened=false;
var visit=function(o){if(window.slVisit)window.slVisit(o)},say=function(t,el){e.textContent=t;e.hidden=!t;if(el)el.focus()};
document.addEventListener('DOMContentLoaded',function(){var fab=document.querySelector('.fab');if(fab&&window.IntersectionObserver)new IntersectionObserver(function(x){fab.classList.toggle('off',x[0].isIntersecting)}).observe(b)});
f.addEventListener('focusin',function(){if(!opened){opened=true;visit({p:'/e/request-open'})}});
f.addEventListener('submit',function(ev){ev.preventDefault();say('');var name=f.elements.name.value.trim(),d=f.elements.phone.value.replace(/\\D/g,'').replace(/^00/,'');
if(!name){f.elements.name.reportValidity();return}
if(C.d&&d.indexOf(C.d+'0')===0)d=C.d+d.slice(C.d.length+1);
if(!/^[1-9]\\d{9,14}$/.test(d)){say(C.t.bad,f.elements.phone);return}
k.disabled=true;k.textContent=C.t.busy;
fetch(C.u,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({companyName:name,contactName:name,phone:'+'+d,country:C.c,quantity:f.elements.quantity.value,packing:f.elements.packing.value,website:f.elements.website.value,product:'ZOLLANA wheat flour',channel:'market_page',notes:'Page: '+location.pathname+' ('+C.l+')'})})
.then(function(r){return r.json().then(function(j){if(!r.ok||!j.ok)throw 0;return j})})
.then(function(j){visit({p:'/e/request-sent',x:j.reference||''});b.querySelector('.ref').textContent=j.reference||'';b.querySelector('.ask').hidden=true;var n=b.querySelector('.done');n.hidden=false;n.focus()})
.catch(function(){visit({p:'/e/request-error'});k.disabled=false;k.textContent=C.t.send;say(C.t.fail)})})})();</script>`;
}
