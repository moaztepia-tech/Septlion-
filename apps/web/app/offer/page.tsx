'use client';
import {pageLocale} from '../../lib/page-language';
import {DesignButton,DesignLink} from "../../components/design-system";
import {SupplyPlanSummary} from '../../components/supply-plan';
import {SupplyPlan} from '../../lib/supply-plan';
import {useCallback,useEffect,useRef,useState} from 'react';
import {BuyerShell,Stage} from '../../components/buyer-shell';
import {activeRequestId,rememberActiveRequest} from '../../lib/buyer-ui-store';
import {RequestDetail,tradeRequestDetails} from '../../lib/trade-data';
import {acceptBuyerOffer,buyerOffer,BuyerOffer,offerForRequirement} from '../../lib/offer-data';
import {paymentTerms,quantityLabel,tradeTerm,offerDetails,BANK_NOTE} from '../../lib/offer-document';
import {canAcceptOffer} from '../../lib/customer-journey';
import {contactConfirmed,hasSession} from '../../lib/api';
import {ConfirmEmail} from '../../components/confirm-email';
import {renewOfferLink} from '../../lib/offer-document';
export default function Offer(){
 const[detail,setDetail]=useState<RequestDetail|null>(null),[offer,setOffer]=useState<BuyerOffer|null>(null),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState(''),[reviewed,setReviewed]=useState(false),[guest,setGuest]=useState(false);
 const accepting=useRef(false);
 const load=useCallback(async()=>{setLoading(true);setError('');setReviewed(false);setDetail(null);setOffer(null);try{
   const query=new URLSearchParams(window.location.search),offerId=query.get('id'),requestId=query.get('requirement')||activeRequestId();
   if(!offerId&&!requestId){setDetail(null);setOffer(null);return;}
   const result=offerId?await buyerOffer(offerId):await offerForRequirement(requestId!);
   const requirement=result?.requirementId||requestId;
   if(!requirement)throw new Error('تعذر قراءة الطلب المرتبط بالعرض.');
   const request=await tradeRequestDetails(requirement);rememberActiveRequest(requirement);setDetail(request);setOffer(result);contactConfirmed().then(ok=>setGuest(ok===false)).catch(()=>{});
 }catch(e){setError(e instanceof Error?e.message:'تعذر تحميل العرض.');}finally{setLoading(false);}},[]);
 useEffect(()=>{void load();},[load]);
 const snapshot=offer?.revision?.snapshot,items:Array<{description:string;quantity:number;unit:string;unitPrice:number}>=Array.isArray(snapshot?.items)?snapshot.items:[];
 const testOnly=Boolean(snapshot?.testOnly),terms=snapshot?.terms||{},total=items.reduce((sum,x)=>sum+Number(x.quantity)*Number(x.unitPrice),0);
 const eligible=offer&&canAcceptOffer(offer.status,offer.validUntil),r=detail?.request,tx=detail?.transaction;
 async function accept(){
   if(!offer||!reviewed||accepting.current)return;
   if(!canAcceptOffer(offer.status,offer.validUntil)){setReviewed(false);setError('انتهت صلاحية هذه النسخة. حدّث العرض قبل المتابعة.');return;}
   accepting.current=true;setBusy(true);setError('');
   try{const result=await acceptBuyerOffer(offer.id,offer.currentRevision,testOnly?'TEST':'COMMERCIAL');if(!result.transactionId)throw new Error('تعذر قراءة مرجع الصفقة.');sessionStorage.setItem('septlion_active_transaction',result.transactionId);window.location.href='/commit?id='+encodeURIComponent(result.transactionId);}
   catch(e){setReviewed(false);setError(e instanceof Error?e.message:'تعذر تثبيت العرض.');}
   finally{accepting.current=false;setBusy(false);}
 }
 return <BuyerShell title="عرض Septlion" context={{requestId:r?.id,offerId:offer?.id,transactionId:tx?.id}}><section className="buyer-section">
 {loading?<p className="workspace-loading" role="status">جارٍ تحميل نسخة العرض المحفوظة…</p>:error&&!detail?<div className="empty-state"><b role="alert">{error}</b><div className="two-actions">{hasSession()?<DesignButton className="primary-link" onClick={()=>void load()}>إعادة المحاولة</DesignButton>:<DesignLink className="primary-link" href={'/account?next='+encodeURIComponent('/offer'+(typeof window!=='undefined'?window.location.search:''))}>تسجيل الدخول والمتابعة</DesignLink>}<DesignLink className="secondary-link" href="/requests">طلباتي</DesignLink></div></div>:!r?<div className="empty-state"><b>اختر طلبًا لعرض حالته التجارية</b><DesignLink className="primary-link" href="/requests">طلباتي</DesignLink></div>:!offer?<><Stage current={0}/><div className="offer-hero"><small dir="ltr">{r.reference}</small><h1>{r.product}</h1><p>لم يصدر عرض Septlion لهذا الطلب بعد. سيظهر هنا عند إصداره.</p><DesignButton className="secondary-link" onClick={()=>void load()}>تحديث العرض</DesignButton></div><div className="terms-grid">{[['الكمية',r.quantityLabel||'—'],['التعبئة',r.packing],['الوجهة',r.destination],['شرط الشحن',r.incoterm],['الدفع',paymentTerms(r.payment)]].map(([label,value])=><div key={label}><small>{label}</small><b>{value}</b></div>)}</div></>:<>
 <Stage current={1}/><div className="workspace-heading"><div className="offer-hero"><small>عرض Septlion · النسخة {offer.currentRevision}</small><h1>{r.product}</h1><p>{testOnly?'TEST — محاكاة غير تجارية. هذا العرض لا يمثل بيعًا أو التزامًا بالدفع.':'راجع العرض جيدًا. بقبوله تصبح أسعاره وشروطه هي المتفق عليها.'}</p></div><DesignButton className="secondary-link" disabled={busy} onClick={()=>void load()}>تحديث النسخة</DesignButton></div>
 <div className="terms-grid"><div><small>الإجمالي</small><b dir="auto">{Number.isFinite(total)?total.toLocaleString('en',{minimumFractionDigits:2,maximumFractionDigits:2})+' '+offer.currency:'راجع المستند'}</b></div><div><small>صالح حتى</small><b>{offer.validUntil?new Date(offer.validUntil).toLocaleDateString(pageLocale(),{timeZone:'UTC',year:'numeric',month:'long',day:'numeric'}):'غير محدد'}</b></div>{[['شرط الشحن',tradeTerm(terms)],['الوجهة',terms.destination],['التعبئة',terms.packing],['شروط الدفع',paymentTerms(terms.payment)],...offerDetails(terms)].map(([label,value])=><div key={label}><small>{label}</small><b>{String(value||'غير محدد')}</b></div>)}</div>
 {items.length>0&&<div className="offer-note"><h2>بنود النسخة {offer.currentRevision}</h2>{items.map((x,i)=><p key={i}><span>{x.description}</span><br/><bdi>{quantityLabel(x.quantity,x.unit)}</bdi> · <span>سعر الوحدة</span> <bdi dir="ltr">{Number(x.unitPrice).toLocaleString('en',{minimumFractionDigits:2})+' '+offer.currency}</bdi></p>)}</div>}
 {!testOnly&&<div className="offer-note"><h2>الشروط العامة</h2><p>{String(terms.notice||'')}</p><p>{BANK_NOTE}</p></div>}
 <SupplyPlanSummary plan={terms.supplyPlan as SupplyPlan|undefined}/>
 <DesignLink className="secondary-link" href={'/offer-document?id='+encodeURIComponent(offer.id)}>مراجعة المستند الكامل وتنزيل PDF</DesignLink>
 {eligible&&guest&&!testOnly?<ConfirmEmail title="أكد بريدك لقبول العرض" text="نرسل رمزًا إلى بريدك مرة واحدة، ثم يظهر زر القبول هنا." onDone={()=>setGuest(false)}/>:eligible?<div className="offer-acceptance"><label><input type="checkbox" checked={reviewed} disabled={busy} onChange={e=>setReviewed(e.target.checked)}/><span>{testOnly?'راجعت نسخة '+offer.currentRevision+' وأريد بدء محاكاة غير تجارية.':'راجعت بنود وشروط وصلاحية نسخة '+offer.currentRevision+'، وأوافق على تثبيتها.'}</span></label><DesignButton className="primary-link" disabled={busy||!reviewed} onClick={()=>void accept()}>{busy?'جارٍ التثبيت…':testOnly?'بدء المحاكاة للنسخة '+offer.currentRevision:'قبول النسخة '+offer.currentRevision+' وتثبيت الطلب'}</DesignButton></div>:tx?<DesignLink className="primary-link wide" href={'/execution?id='+encodeURIComponent(tx.id)}>متابعة الصفقة المرتبطة بهذا العرض</DesignLink>:<div className="offer-note"><h2>انتهت صلاحية هذا العرض</h2><p>راسلنا على واتساب لنجدد لك العرض بسعر اليوم.</p><DesignLink className="primary-link" href={renewOfferLink(r.reference)}>طلب عرض محدث على واتساب</DesignLink></div>}
 {error&&<p role="alert" className="workspace-error">{error}</p>}
 </>}
 </section></BuyerShell>;
}
