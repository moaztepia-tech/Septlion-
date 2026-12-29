'use client';
import {DesignButton,DesignLink} from "../../components/design-system";
import { useEffect, useState } from 'react';
import { BuyerShell } from '../../components/buyer-shell';
import { pageLang, pageLocale, pageTranslator } from '../../lib/page-language';
import { contactConfirmed, edge, hasSession, publicFunction } from '../../lib/api';
import { ConfirmEmail } from '../../components/confirm-email';
import { canAcceptOffer } from '../../lib/customer-journey';
import { OfferDocument, offerDocumentModel, offerStatusNames, quantityLabel, BANK_NOTE, downloadOfferPdf, renewOfferLink } from '../../lib/offer-document';
// The private link carries its key after «#», which browsers never send to a server. It leaves the
// address bar at once and stays in this tab only.
const LINK_KEY='septlion_offer_link';
function linkToken(){const t=new URLSearchParams(window.location.hash.slice(1)).get('t');if(t){sessionStorage.setItem(LINK_KEY,t);history.replaceState(null,'',window.location.pathname+window.location.search);return t;}return sessionStorage.getItem(LINK_KEY)||'';}
async function openLink(token:string){const r=await publicFunction('trade-api',{action:'offers.open',token}),b=await r.json().catch(()=>null);if(!r.ok||!b)throw new Error(b?.error||'تعذر فتح العرض. حاول مجددًا.');return b as OfferDocument;}
const documentLocale=()=>pageLocale()==='ar'?'ar-EG':pageLocale();
export default function OfferDocumentPage(){
  const[d,setD]=useState<OfferDocument|null>(null),[err,setErr]=useState(''),[busy,setBusy]=useState(false),[token,setToken]=useState(''),[confirmed,setConfirmed]=useState<boolean|null>(null);
  useEffect(()=>{const id=new URLSearchParams(window.location.search).get('id'),link=id?'':linkToken();if(link){setToken(link);openLink(link).then(setD).catch(e=>setErr(e.message));contactConfirmed().then(setConfirmed).catch(()=>{});return}if(!id){setErr('اختر عرضًا لعرض مستنده.');return}if(!hasSession()){setErr('سجل الدخول لفتح مستند العرض.');return}edge<OfferDocument>('offers.document',{id}).then(setD).catch(e=>setErr(e.message))},[]);
  const m=d?offerDocumentModel(d,documentLocale()):null;
  async function claim(){if(busy)return;setBusy(true);setErr('');try{const r=await edge<{offerId:string}>('offers.claim',{token});sessionStorage.removeItem(LINK_KEY);window.location.href='/offer?id='+encodeURIComponent(r.offerId);}catch(e){setErr(e instanceof Error?e.message:'تعذر ربط الطلب بحسابك. حاول مجددًا.');setBusy(false)}}
  async function download(){if(!d||busy)return;setBusy(true);setErr('');try{const lang=pageLang();await downloadOfferPdf(d,documentLocale(),lang==='ar'?undefined:pageTranslator(lang))}catch(e){setErr(e instanceof Error?e.message:'تعذر تنزيل المستند')}finally{setBusy(false)}}
  return <BuyerShell title="مستند العرض" context={token?undefined:{offerId:d?.offer.id}}><section className="buyer-section offer-document-workspace">
    <div className="offer-document-actions">{!token&&<a href={d?"/offer?id="+encodeURIComponent(d.offer.id):"/requests"}>العودة إلى العرض والطلب</a>}{d&&<><DesignButton className="primary-link" disabled={busy} onClick={download}>{busy?'جارٍ تجهيز PDF…':'تنزيل PDF'}</DesignButton><DesignButton onClick={()=>window.print()}>طباعة / حفظ PDF نصي</DesignButton></>}</div>
    {err&&<p role="alert">{err}</p>}{err&&!d&&!token&&!hasSession()&&<DesignLink className="primary-link" href={'/account?next='+encodeURIComponent('/offer-document'+window.location.search)}>تسجيل الدخول والمتابعة</DesignLink>}{!d&&!err&&<p role="status">جارٍ تحميل المستند المحفوظ…</p>}
    {d&&m&&<article className="offer-document-sheet">
      <header><img src="/brand/septlion-primary-navy.png" alt="Septlion"/><div><small>SEPTLION</small><h1>{m.testOnly?'عرض TEST غير ملزم':'عرض سعر'}</h1></div></header>
      <div className="offer-document-reference" dir="ltr">{m.reference}</div>
      {m.testOnly&&<p className="test-notice">{m.notice}</p>}
      <dl className="offer-document-meta">{[['مرجع الطلب',d.rfq.reference],['العميل',d.buyer.legalName||d.buyer.name],['تاريخ الإصدار',m.date(d.revision.issuedAt)],['صالح حتى',m.date(d.offer.validUntil)],['الحالة',offerStatusNames[d.offer.status]||d.offer.status],['المنتج',d.revision.snapshot.product||'حسب البنود']].map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      <table><thead><tr><th>البند</th><th>الكمية</th><th>سعر الوحدة</th><th>الإجمالي</th></tr></thead><tbody>{m.items.map((x,i)=><tr key={i}><td>{x.description}</td><td>{quantityLabel(x.quantity,x.unit)}</td><td><bdi dir="ltr">{m.money(x.unitPrice)}</bdi></td><td><bdi dir="ltr">{m.money(x.quantity*x.unitPrice)}</bdi></td></tr>)}</tbody></table>
      <div className="offer-document-total"><span>إجمالي العرض</span><strong dir="ltr">{m.money(m.total)}</strong></div>
      <h2>الشروط</h2><dl className="offer-document-meta">{m.conditions.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      {m.notes&&<><h2>ملاحظات</h2><p>{m.notes}</p></>}<h2>الشروط العامة</h2><p>{m.notice}</p>{!m.testOnly&&<p>{BANK_NOTE}</p>}
      <footer><span>septlion.com</span><span>نسخة العرض {d.revision.revisionNo} · {m.testOnly?'غير تجاري':'عرض محفوظ'}</span></footer>
    </article>}
    {d&&m&&token&&(!['ISSUED','REVISED'].includes(d.offer.status)?null:!canAcceptOffer(d.offer.status,d.offer.validUntil)?<div className="action-card"><h2>انتهت صلاحية هذا العرض</h2><p>راسلنا على واتساب لنجدد لك العرض بسعر اليوم.</p><DesignLink className="primary-link" href={renewOfferLink(d.rfq.reference)}>طلب عرض محدث على واتساب</DesignLink></div>:confirmed?<div className="action-card"><h2>هل يناسبك العرض؟</h2><p>افتحه في حسابك لقبوله ومتابعة طلبك. لا يلزمك شيء قبل أن تضغط زر القبول.</p><DesignButton className="primary-link" disabled={busy} onClick={()=>void claim()}>{busy?'جارٍ الفتح…':'المتابعة إلى قبول العرض'}</DesignButton></div>:<ConfirmEmail title="هل يناسبك العرض؟" text="أكد بريدك برمز واحد لقبول العرض ومتابعة طلبك. لا يلزمك شيء قبل أن تضغط زر القبول." onDone={()=>{setConfirmed(true);void claim();}}/>)}
  </section></BuyerShell>;
}
