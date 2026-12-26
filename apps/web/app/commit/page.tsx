'use client';
import {pageLocale} from '../../lib/page-language';
import {DesignLink} from "../../components/design-system";
import {BuyerShell,Stage} from '../../components/buyer-shell';
import {useTradeWorkspace,TestNotice,WorkspaceFallback} from '../../components/trade-workspace';
import {statusNames} from '../../lib/trade-transaction';
export default function Commit(){const{data:w,requestId,loading,error,reload}=useTradeWorkspace();return <BuyerShell context={{requestId,transactionId:w?.item.id,offerId:w?.commercialLock?.offerId}} title="تثبيت الطلب" eyebrow="COMMIT"><section className="buyer-section">{!w?<WorkspaceFallback loading={loading} error={error} onReload={()=>void reload()}/>:<><Stage current={2}/><TestNotice testOnly={w.item.testOnly}/><div className="offer-hero"><small dir="ltr">{w.item.reference}</small><h1>{w.item.testOnly?'تم بدء محاكاة التنفيذ':'تم تثبيت الشروط التجارية'}</h1><p>حُفظت نسخة العرض التي أكّدتَها، وأصبحت مراحل التنفيذ مرتبطة بهذا المرجع.</p></div><div className="terms-grid"><div><small>حالة الصفقة</small><b>{statusNames[w.item.status]||w.item.status}</b></div><div><small>وقت التثبيت</small><b>{w.commercialLock?new Date(w.commercialLock.lockedAt).toLocaleString(pageLocale()):'—'}</b></div></div><DesignLink className="primary-link wide" href={'/execution?id='+encodeURIComponent(w.item.id)}>متابعة التنفيذ</DesignLink></>}</section></BuyerShell>;}
