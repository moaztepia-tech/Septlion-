'use client';
import {DesignButton} from "../../components/design-system";
import { useEffect, useState } from 'react';
import { BuyerShell } from '../../components/buyer-shell';
import { pageLang, pageLocale, pageTranslator } from '../../lib/page-language';
import { edge, hasSession } from '../../lib/api';
import { OfferDocument, offerDocumentModel, offerStatusNames, quantityLabel, BANK_NOTE, downloadOfferPdf } from '../../lib/offer-document';
const documentLocale=()=>pageLocale()==='ar'?'ar-EG':pageLocale();
export default function OfferDocumentPage(){
  const[d,setD]=useState<OfferDocument|null>(null),[err,setErr]=useState(''),[busy,setBusy]=useState(false);
  useEffect(()=>{const id=new URLSearchParams(window.location.search).get('id');if(!id){setErr('اختر عرضًا لعرض مستنده.');return}if(!hasSession()){setErr('سجل الدخول لفتح مستند العرض.');return}edge<OfferDocument>('offers.document',{id}).then(setD).catch(e=>setErr(e.message))},[]);
  const m=d?offerDocumentModel(d,documentLocale()):null;
  async function download(){if(!d||busy)return;setBusy(true);setErr('');try{const lang=pageLang();await downloadOfferPdf(d,documentLocale(),lang==='ar'?undefined:pageTranslator(lang))}catch(e){setErr(e instanceof Error?e.message:'تعذر تنزيل المستند')}finally{setBusy(false)}}
  return <BuyerShell title="مستند العرض" context={{offerId:d?.offer.id}}><section className="buyer-section offer-document-workspace">
    <div className="offer-document-actions"><a href={d?"/offer?id="+encodeURIComponent(d.offer.id):"/requests"}>العودة إلى العرض والطلب</a>{d&&<><DesignButton className="primary-link" disabled={busy} onClick={download}>{busy?'جارٍ تجهيز PDF…':'تنزيل PDF'}</DesignButton><DesignButton onClick={()=>window.print()}>طباعة / حفظ PDF نصي</DesignButton></>}</div>
    {err&&<p role="alert">{err}</p>}{!d&&!err&&<p role="status">جارٍ تحميل المستند المحفوظ…</p>}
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
  </section></BuyerShell>;
}
