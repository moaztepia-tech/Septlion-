'use client';
import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import {OperatorExecution} from '../../components/operator-execution';
import { edge, hasSession } from '../../lib/api';
import {OpsFrame,OpsRfq,OpsRequirement,place,statusOf,isTest,amount,packingOf,ago,waLink,nNew} from '../../components/ops-console';

type Dashboard={health:Record<string,number>;outbox:any[]};
type Detail={rfq:OpsRfq;requirement:OpsRequirement;offer:{id:string;status:string;currentRevision:number;validUntil:string|null}|null};
type SavedOffer={offer:{currency:string;validUntil:string|null};revision:{snapshot:{items:Array<{description:string;quantity:number;unit:string;unitPrice:number}>;terms:Record<string,string>&{supplyPlan?:unknown};supplyEvidence?:{reference?:string}}}};
const UNITS:Record<string,[string,string]>={FCL:['حاوية','سعر الحاوية'],MT:['طن','سعر الطن'],KG:['كجم','سعر الكيلوجرام']};
// The founder's own WhatsApp opens with this text; they press send. No price in it: the link shows the offer.
const offerText=(lang:string,name:string,ref:string,url:string)=>lang==='en'?`Hello ${name}, your Septlion quote for request ${ref} is ready. Open it here: ${url}`:lang==='fr'?`Bonjour ${name}, votre offre Septlion pour la demande ${ref} est prête. Ouvrez-la ici : ${url}`:`مرحبًا ${name}، عرض سعر سبتليون لطلبك ${ref} جاهز. افتحه من هنا: ${url}`;
// What to settle before pricing a truck request (founder and trade research, Dec 2026). For the team only.
const TRUCK_NOTE=(note?:string|null)=>/حتى المعبر: أوسيف/.test(note||'')?'أوسيف: تُنقل البضاعة إلى شاحنة سودانية. احسب تكلفة النقل بين الشاحنتين، وحدد في العرض مكان التسليم.':/حتى مدينة المشتري/.test(note||'')?'أكّد مع المخلّص أن الشاحنة المصرية تصل إلى هذه المدينة. إن لم تصل، احسب تكلفة النقل إلى شاحنة محلية. واكتب في العرض العنوان، ومن يفرّغ، وأيام الانتظار.':'';
type Tab='requests'|'deals'|'system';
type Filter='new'|'sent'|'all';
const PAY:Record<string,string>={LC:'اعتماد مستندي (L/C)','L/C':'اعتماد مستندي (L/C)',TT:'تحويل بنكي (TT)','T/T':'تحويل بنكي (T/T)',OPEN_ACCOUNT:'حساب مفتوح'};

export default function Operations(){
 const[tab,setTab]=useState<Tab>('requests'),[filter,setFilter]=useState<Filter>('new'),[showTest,setShowTest]=useState(false);
 const[d,setD]=useState<Dashboard|null>(null),[rfqs,setRfqs]=useState<OpsRfq[]|null>(null),[selected,setSelected]=useState(''),[detail,setDetail]=useState<Detail|null>(null);
 const[err,setErr]=useState(''),[formErr,setFormErr]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const[description,setDescription]=useState(''),[quantity,setQuantity]=useState(''),[unit,setUnit]=useState(''),[price,setPrice]=useState('');
 const[currency,setCurrency]=useState('USD'),[incoterm,setIncoterm]=useState(''),[payment,setPayment]=useState(''),[valid,setValid]=useState(''),[evidence,setEvidence]=useState(''),[extra,setExtra]=useState<Record<string,string>>({}),[notes,setNotes]=useState(''),[key,setKey]=useState(''),[editing,setEditing]=useState(0),[withdrawing,setWithdrawing]=useState(false),[confirming,setConfirming]=useState(false),[noPlan,setNoPlan]=useState(false);
 const load=useCallback(async()=>{
  if(!hasSession()){setErr('سجّل الدخول بحساب فريق سبتليون لرؤية الطلبات.');return}
  try{const[dashboard,queue]=await Promise.all([edge<Dashboard>('operator.dashboard'),edge<{rfqs:OpsRfq[]}>('operator.queue')]);setD(dashboard);setRfqs(queue.rfqs);setErr('')}
  catch(e){setErr(e instanceof Error?e.message:'تعذر تحميل الطلبات')}
 },[]);
 useEffect(()=>{void load();const q=new URLSearchParams(window.location.search);const id=q.get('rfq');if(id)setSelected(id);if(q.get('tab')==='deals'||q.get('transactionId'))setTab('deals')},[load]);
 useEffect(()=>{
  if(!selected){setDetail(null);return}let cancelled=false;setDetail(null);setFormErr('');setMessage('');setEditing(0);setWithdrawing(false);setConfirming(false);setNoPlan(false);
  edge<Detail>('operator.rfq',{id:selected}).then(x=>{if(cancelled)return;setDetail(x);setDescription([x.requirement.product,packingOf(x.requirement)].filter(Boolean).join(' — '));setQuantity(String(Number(x.requirement.quantity)||''));setUnit(UNITS[(x.requirement.unit||'').toUpperCase()]?(x.requirement.unit||'').toUpperCase():'');setPrice('');setIncoterm(x.requirement.incoterm||x.rfq.incoterm||'');setPayment((x.requirement.paymentPreference||'').replace('L/C','LC'));setValid(new Date(Date.now()+7*86400000).toISOString().slice(0,10));setEvidence('');setExtra({origin:'مصر',documents:'فاتورة تجارية · قائمة تعبئة · شهادة منشأ · شهادة صحية',place:['CIF','CFR','DAP'].includes(x.requirement.incoterm||'')?x.requirement.deliveryPort||x.requirement.deliveryCountry||'':''});setNotes('');setKey(crypto.randomUUID())}).catch(e=>{if(!cancelled)setFormErr(e.message)});
  return()=>{cancelled=true};
 },[selected]);
 const open=(id:string)=>{setSelected(id);try{const u=new URL(window.location.href);if(id)u.searchParams.set('rfq',id);else u.searchParams.delete('rfq');history.replaceState(null,'',u)}catch{};if(id&&window.innerWidth<900)window.scrollTo({top:0})};

 const real=useMemo(()=>(rfqs||[]).filter(r=>showTest||!isTest(r)),[rfqs,showTest]);
 const counts={new:real.filter(r=>r.status==='OPEN').length,sent:real.filter(r=>r.status!=='OPEN').length,all:real.length};
 const shown=real.filter(r=>filter==='all'||(filter==='new'?r.status==='OPEN':r.status!=='OPEN'));
 const testCount=(rfqs||[]).filter(isTest).length;

 const test=/^TEST(?:\s|—|-|$)/i.test(detail?.requirement.product||'');const total=Number(quantity)*Number(price);
 async function issue(e:FormEvent<HTMLFormElement>){
  e.preventDefault();if(!detail||detail.offer&&!editing||busy)return;if(!confirming){setConfirming(true);return}setBusy(true);setFormErr('');setMessage('');
  try{await edge(editing?'offers.revise':'offers.issue',{...(editing?{id:detail.offer!.id,revision:editing}:{rfqId:detail.rfq.id}),withoutPlan:noPlan,currency,validUntil:new Date(valid+'T23:59:59Z').toISOString(),idempotencyKey:key,snapshot:{items:[{description,quantity:Number(quantity),unit,unitPrice:Number(price)}],terms:{incoterm,payment,notes,...extra},supplyEvidence:{reference:evidence}}});
   setDetail(await edge<Detail>('operator.rfq',{id:detail.rfq.id}));setEditing(0);setMessage('حُفظ العرض. أرسله الآن إلى العميل على واتساب.');await load()
  }catch(x){setFormErr(x instanceof Error?x.message:'تعذر إصدار العرض')}finally{setBusy(false);setConfirming(false)}
 }
 async function act(work:()=>Promise<void>,fallback:string){if(busy)return;setBusy(true);setFormErr('');setMessage('');try{await work()}catch(x){setFormErr(x instanceof Error?x.message:fallback)}finally{setBusy(false)}}
 const buyerLang=/الإنجليزية/.test(detail?.requirement.buyerNote||'')?'en':/الفرنسية/.test(detail?.requirement.buyerNote||'')?'fr':'ar';
 const offerLink=async()=>{const{url}=await edge<{url:string}>('offers.link',{id:detail!.offer!.id});return url.replace('/#','/?lang='+buyerLang+'#')};
 const sendOffer=()=>act(async()=>{const url=await offerLink();window.location.href=wa+'?text='+encodeURIComponent(offerText(buyerLang,buyer?.name||'',detail!.rfq.reference,url))},'تعذر تجهيز رابط العرض');
 const copyOffer=()=>act(async()=>{await navigator.clipboard.writeText(await offerLink());setMessage('نُسخ رابط العرض. الصقه للعميل.')},'تعذر نسخ الرابط');
 const withdraw=()=>act(async()=>{await edge('offers.withdraw',{id:detail!.offer!.id,revision:detail!.offer!.currentRevision});setDetail(await edge<Detail>('operator.rfq',{id:detail!.rfq.id}));setWithdrawing(false);setMessage('سُحب العرض، ولم يعد العميل يستطيع قبوله.');await load()},'تعذر سحب العرض');
 const edit=()=>act(async()=>{const o=await edge<SavedOffer>('offers.document',{id:detail!.offer!.id}),s=o.revision.snapshot,i=s.items[0];
  setDescription(i.description);setQuantity(String(i.quantity));setUnit(i.unit);setPrice(String(i.unitPrice));setCurrency(o.offer.currency);setIncoterm(s.terms.incoterm);setPayment(s.terms.payment);setNotes(s.terms.notes||'');setEvidence(s.supplyEvidence?.reference||'');
  setExtra(Object.fromEntries(['place','specification','shipment','origin','documents','tolerance'].map(k=>[k,s.terms[k]||''])));setNoPlan(!s.terms.supplyPlan);setKey(crypto.randomUUID());
  const until=o.offer.validUntil?Date.parse(o.offer.validUntil):0;setValid(new Date(until>Date.now()?until:Date.now()+7*86400000).toISOString().slice(0,10));setWithdrawing(false);setConfirming(false);setEditing(detail!.offer!.currentRevision);},'تعذر فتح العرض للتعديل');

 const q=detail?.requirement;const p=place(q||detail?.rfq);const buyer=q?.buyer||null;const wa=waLink(buyer?.whatsapp);
 return <OpsFrame active={tab==='deals'?'deals':'requests'}>
  <div className="ops-row">
   <div><h1 className="ops-h1">الطلبات</h1><p className="ops-sub">{rfqs?(counts.new?`${nNew(counts.new)} بانتظار عرض سعر`:'لا توجد طلبات جديدة الآن'):'طلبات العملاء الواردة من الموقع'}</p></div>
   <div className="ops-seg" role="tablist" aria-label="عرض">
    {([['requests','الطلبات'],['deals','الصفقات'],['system','التنبيهات']] as const).map(([k,l])=><button key={k} role="tab" aria-selected={tab===k} onClick={()=>setTab(k)}>{l}</button>)}
   </div>
  </div>
  {err&&<div className="ops-card ops-row"><p className="ops-alert" role="alert">{err}</p>{hasSession()?<button className="ops-btn pri" onClick={()=>void load()}>إعادة المحاولة</button>:<a className="ops-btn pri" href="/account?next=/operations">تسجيل الدخول</a>}</div>}
  {!err&&!rfqs&&<p className="ops-sub" role="status">جارٍ تحميل الطلبات…</p>}

  {tab==='requests'&&rfqs&&<div className={'ops-split'+(selected?' has-detail':'')}>
   <section className="ops-split-list" aria-label="قائمة الطلبات">
    <div className="ops-row" style={{marginBottom:10}}>
     <div className="ops-chips">
      {([['new','جديدة'],['sent','صدر العرض'],['all','الكل']] as const).map(([k,l])=><button key={k} className="ops-chip" aria-pressed={filter===k} onClick={()=>setFilter(k)}>{l}<i>{counts[k]}</i></button>)}
     </div>
     {testCount>0&&<button className="ops-link" onClick={()=>setShowTest(x=>!x)}>{showTest?'إخفاء طلبات الاختبار':`طلبات الاختبار (${testCount})`}</button>}
    </div>
    {shown.length===0?<div className="ops-empty">{filter==='new'?'لا توجد طلبات جديدة الآن. ستظهر هنا فور إرسال العميل طلبه.':'لا توجد طلبات هنا.'}</div>:
    <div className="ops-list">{shown.map(r=>{const rq=r.requirement;const pl=place(rq||r);const st=statusOf(r.status);const b=rq?.buyer;return <button key={r.id} className="ops-item" aria-current={selected===r.id} onClick={()=>open(r.id)}>
     <div className="ops-item-top"><span className="ops-item-place">{pl.flag&&<span className="ops-flag" aria-hidden>{pl.flag}</span>}{pl.label}</span><span>{ago(r.createdAt)}</span></div>
     <h3>{rq?.product||r.reference}{isTest(r)&&<span className="ops-test">اختبار</span>}</h3>
     <div className="ops-item-meta">{[amount(rq),packingOf(rq),r.incoterm||rq?.incoterm].filter(Boolean).join(' · ')}</div>
     <div className="ops-item-foot"><span className="ops-item-meta">{b?[b.name,b.company].filter(Boolean).join(' — '):'—'}</span><span className={'ops-badge '+st.tone}>{st.label}</span></div>
    </button>})}</div>}
   </section>
   <section className="ops-split-detail" aria-label="تفاصيل الطلب">
    {!selected?<div className="ops-empty">اختر طلبًا من القائمة لعرض تفاصيله وإرسال عرض السعر.</div>:
    <div className="ops-detail">
     <button className="ops-link ops-detail-back" onClick={()=>open('')}>→ كل الطلبات</button>
     {!detail&&!formErr&&<p className="ops-sub" role="status">جارٍ تحميل الطلب…</p>}
     {detail&&q&&<>
      <div className="ops-card">
       <div className="ops-detail-head"><div><span className="ops-ref">{detail.rfq.reference}</span><h2 className="ops-h1" style={{fontSize:22}}>{q.product}</h2></div><span className={'ops-badge '+statusOf(detail.rfq.status).tone}>{statusOf(detail.rfq.status).label}</span></div>
       <dl className="ops-facts" style={{marginTop:12}}>
        <div><dt>الكمية</dt><dd>{amount(q)||'—'}</dd></div>
        <div><dt>التعبئة</dt><dd>{packingOf(q)||'—'}</dd></div>
        <div><dt>الوجهة</dt><dd>{p.flag&&<span className="ops-flag" aria-hidden>{p.flag} </span>}{p.label}</dd></div>
        <div><dt>شرط التسليم</dt><dd>{q.incoterm||detail.rfq.incoterm||'—'}</dd></div>
        <div><dt>الدفع المفضّل</dt><dd>{PAY[q.paymentPreference||'']||q.paymentPreference||'—'}</dd></div>
        {q.buyerNote&&<div style={{gridColumn:'1/-1'}}><dt>ملاحظة العميل والشحن</dt><dd>{q.buyerNote}</dd></div>}
        {TRUCK_NOTE(q.buyerNote)&&<div style={{gridColumn:'1/-1'}}><dt>قبل التسعير</dt><dd>{TRUCK_NOTE(q.buyerNote)}</dd></div>}
        <div><dt>وصل</dt><dd>{ago((detail.rfq as any).createdAt)||'—'}</dd></div>
       </dl>
      </div>
      <div className="ops-card ops-person">
       <div><small>العميل</small><b>{buyer?.name||'غير محدد'}</b><small>{[buyer?.company,buyer?.email].filter(Boolean).join(' · ')}</small>{buyer?.whatsapp&&<small style={{display:'block'}}><bdi dir="ltr">{buyer.whatsapp}</bdi>{buyer.confirmed===false?' · لم يؤكد العميل بياناته بعد':''}</small>}</div>
       <div className="ops-actions">
        {wa&&<a className="ops-btn" href={wa} target="_blank" rel="noopener">واتساب</a>}
        {buyer?.email&&<a className="ops-btn" href={'mailto:'+buyer.email+'?subject='+encodeURIComponent('عرض سعر — '+detail.rfq.reference)}>بريد</a>}
       </div>
      </div>
      {test&&<p className="ops-card ops-alert"><b>طلب اختبار.</b> لا يُنشئ بيعًا أو التزامًا بالدفع.</p>}
      {detail.offer&&!editing?(()=>{const o=detail.offer,live=['ISSUED','REVISED'].includes(o.status),expired=live&&!!o.validUntil&&Date.parse(o.validUntil)<=Date.now();return <div className="ops-card">
       <h2 className="ops-h2">{o.status==='ACCEPTED'?'قبل العميل العرض':o.status==='WITHDRAWN'?'العرض مسحوب':expired?'انتهت صلاحية العرض':'العرض جاهز للإرسال'}</h2>
       <p className="ops-sub">{o.status==='ACCEPTED'?'تابع التنفيذ من «الصفقات».':o.status==='WITHDRAWN'?'عدّله ليصبح متاحًا من جديد.':expired?'عدّله واختر تاريخ صلاحية جديدًا، ثم أرسله.':'يفتح واتساب برسالة جاهزة فيها رابط خاص بالعرض، وتضغط أنت إرسال.'}</p>
       <div className="ops-actions" style={{marginTop:12,flexWrap:'wrap'}}>
        {live&&!expired&&wa&&<button className="ops-btn pri" disabled={busy} onClick={()=>void sendOffer()}>إرسال العرض على واتساب</button>}
        {live&&!expired&&<button className="ops-btn" disabled={busy} onClick={()=>void copyOffer()}>نسخ الرابط</button>}
        {o.status==='ACCEPTED'&&<a className="ops-btn pri" href="/operations?tab=deals">الصفقات</a>}
        {o.status!=='ACCEPTED'&&<button className={'ops-btn'+(live&&!expired?'':' pri')} disabled={busy} onClick={()=>void edit()}>تعديل العرض</button>}
        <a className="ops-btn" href={'/offer-document?id='+encodeURIComponent(o.id)}>فتح المستند</a>
        {live&&!withdrawing&&<button className="ops-btn" disabled={busy} onClick={()=>setWithdrawing(true)}>سحب العرض</button>}
       </div>
       {withdrawing&&<div className="ops-row" style={{marginTop:12}}><p className="ops-alert">بعد السحب لا يستطيع العميل قبول العرض. هل تسحبه؟</p><div className="ops-actions"><button className="ops-btn pri" disabled={busy} onClick={()=>void withdraw()}>نعم، اسحبه</button><button className="ops-btn" onClick={()=>setWithdrawing(false)}>تراجع</button></div></div>}
      </div>})():
      <form className="ops-card" onSubmit={issue} onChange={()=>setConfirming(false)}>
       <div className="ops-row" style={{marginBottom:12}}><h2 className="ops-h2">{editing?'تعديل العرض':'إصدار عرض سعر'}</h2>{editing>0&&<button type="button" className="ops-link" onClick={()=>setEditing(0)}>إلغاء التعديل</button>}</div>
       {q.quantityText&&<p className="ops-sub" style={{marginBottom:12}}>كتب العميل الكمية هكذا: <bdi>{q.quantityText}</bdi></p>}
       <div className="ops-form">
        <label className="wide">وصف البند (يراه العميل)<input disabled={busy} required maxLength={500} value={description} onChange={e=>setDescription(e.target.value)}/></label>
        <label>الكمية<input disabled={busy} required type="number" inputMode="decimal" min="0.001" max="1000000000" step="0.001" value={quantity} onChange={e=>setQuantity(e.target.value)}/></label>
        <label>الوحدة<select disabled={busy} required value={unit} onChange={e=>setUnit(e.target.value)}><option value="">اختر</option>{unit&&!UNITS[unit]&&<option value={unit}>{unit}</option>}{Object.entries(UNITS).map(([k,[l]])=><option key={k} value={k}>{l}</option>)}</select></label>
        <label>{UNITS[unit]?.[1]||'سعر الوحدة'}<input disabled={busy} required type="number" inputMode="decimal" min="0.01" max="1000000000" step="0.01" value={price} onChange={e=>setPrice(e.target.value)} placeholder="0.00"/></label>
        <label>العملة<select disabled={busy} value={currency} onChange={e=>setCurrency(e.target.value)}>{['USD','EUR','AED','SAR','EGP'].map(x=><option key={x}>{x}</option>)}</select></label>
        <label>شرط التسليم<select disabled={busy} required value={incoterm} onChange={e=>setIncoterm(e.target.value)}><option value="">اختر</option>{['FOB','CIF','CFR','EXW','DAP','FCA'].map(x=><option key={x}>{x}</option>)}</select></label>
        <label>مكان التسليم المسمى<input disabled={busy} required={!test} maxLength={160} value={extra.place||''} onChange={e=>setExtra({...extra,place:e.target.value})} placeholder={['FOB','FCA','EXW'].includes(incoterm)?'مثال: ميناء الإسكندرية، مصر':'مثال: ميناء مومباسا، كينيا'}/></label>
        <label>الدفع<select disabled={busy} required value={payment} onChange={e=>setPayment(e.target.value)}><option value="">اختر</option><option value="LC">اعتماد مستندي (L/C)</option><option value="TT">تحويل بنكي (TT)</option><option value="OPEN_ACCOUNT">حساب مفتوح</option></select></label>
        <label>العرض صالح حتى<input disabled={busy} required type="date" min={new Date().toISOString().slice(0,10)} value={valid} onChange={e=>setValid(e.target.value)}/></label>
        {!test&&<label>مرجع عرض المورد<input disabled={busy} required maxLength={200} value={evidence} onChange={e=>setEvidence(e.target.value)} placeholder="رقم عرض المصنع أو المورد"/></label>}
        <label className="wide">مواصفات الصنف (يراها العميل)<textarea disabled={busy} required={!test} maxLength={1000} value={extra.specification||''} onChange={e=>setExtra({...extra,specification:e.target.value})} placeholder="البروتين، الرطوبة، الرماد، الجلوتين…"/></label>
        <label>موعد الشحن<input disabled={busy} required={!test} maxLength={200} value={extra.shipment||''} onChange={e=>setExtra({...extra,shipment:e.target.value})} placeholder="مثال: خلال 30 يومًا من فتح الاعتماد"/></label>
        <label>بلد المنشأ<input disabled={busy} maxLength={100} value={extra.origin||''} onChange={e=>setExtra({...extra,origin:e.target.value})}/></label>
        <label>نسبة السماح في الكمية<input disabled={busy} maxLength={100} value={extra.tolerance||''} onChange={e=>setExtra({...extra,tolerance:e.target.value})} placeholder="مثال: ±5%"/></label>
        <label className="wide">المستندات<input disabled={busy} maxLength={500} value={extra.documents||''} onChange={e=>setExtra({...extra,documents:e.target.value})}/></label>
        <label className="wide">ملاحظات للعميل<textarea disabled={busy} maxLength={1000} value={notes} onChange={e=>setNotes(e.target.value)}/></label>
        {q.hasPlan&&<label className="wide" style={{display:'flex',flexDirection:'row',gap:10,alignItems:'center'}}><input type="checkbox" style={{width:22,height:22,minHeight:0}} disabled={busy} checked={noPlan} onChange={e=>setNoPlan(e.target.checked)}/>عرض بدون جدول دفعات العميل (إذا عرضت كمية مختلفة)</label>}
        <div className="ops-total wide"><span>{total>0&&UNITS[unit]?<>{Number(quantity).toLocaleString('en')} {UNITS[unit][0]} × {Number(price).toLocaleString('en')}</>:'الإجمالي'}</span><b>{Number.isFinite(total)&&total>0?total.toLocaleString('en',{maximumFractionDigits:2})+' '+currency:'—'}</b></div>
        <button className="ops-btn pri wide" disabled={busy}>{busy?'جارٍ الحفظ…':confirming?`تأكيد: ${total.toLocaleString('en',{maximumFractionDigits:2})} ${currency}`:editing?'حفظ النسخة الجديدة':test?'إصدار عرض اختبار':'إصدار العرض'}</button>
       </div>
      </form>}
     </>}
     {formErr&&<p className="ops-alert" role="alert">{formErr}</p>}{message&&<p className="ops-ok" role="status">{message}</p>}
    </div>}
   </section>
  </div>}

  {tab==='deals'&&<section className="ops-card command-data"><OperatorExecution onChanged={()=>void load()}/></section>}

  {tab==='system'&&d&&<>
   <div className="ops-stats">{([['الطلبات','requirements'],['طلبات مفتوحة','openRfqs'],['العروض','offers'],['صفقات نشطة','activeTransactions'],['صفقات مكتملة','completedTransactions'],['مطالبات مفتوحة','openClaims']] as const).map(([l,k])=><div key={k} className="ops-stat"><b>{d.health[k]??0}</b><small>{l}</small></div>)}</div>
   <p className="ops-sub">الأرقام لا تشمل طلبات الاختبار ({d.health.testTransactions??0}).</p>
   <section className="ops-card"><h2 className="ops-h2">تنبيهات البريد للفريق</h2>
    {d.outbox.length===0?<p className="ops-sub">وصلت كل التنبيهات. لا يوجد تنبيه متأخر.</p>:<div className="ops-list" style={{marginTop:10}}>{d.outbox.map(x=><div key={x.id} className="ops-item ops-row" style={{cursor:'default'}}><span><b>{x.subject}</b><div className="ops-item-meta">{({FAILED:'فشل الإرسال',PENDING:'بانتظار الإرسال',SENT:'أُرسل'} as Record<string,string>)[x.status]||x.status} · محاولات {x.attempts??0}</div></span><button className="ops-btn" onClick={async()=>{try{await edge('outbox.retry',{id:x.id});await load()}catch(e){setErr(e instanceof Error?e.message:'تعذر إعادة الإرسال')}}}>إعادة</button></div>)}</div>}
   </section>
  </>}
 </OpsFrame>;
}
