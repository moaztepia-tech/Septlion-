'use client';
import {useEffect, useState} from 'react';
import {edge, rpc} from '../../lib/api';

type Visits = {now:number; today:number; todayViews:number; week:number;
  days:{day:string; visitors:number}[]; countries:{country:string; visitors:number}[];
  pages:{path:string; views:number}[]; devices:Record<string,number>;
  steps?:{requestOpen:number; requestSent:number; requestError:number; whatsapp:number; email:number}};

const isoFlag=(c:string)=>/^[A-Z]{2}$/.test(c)?String.fromCodePoint(...[...c].map(x=>0x1F1E6+x.charCodeAt(0)-65)):'';
const names=(()=>{try{return new Intl.DisplayNames(['ar'],{type:'region'})}catch{return null}})();
const countryName=(c:string)=>/^[A-Z]{2}$/.test(c)?(names?.of(c)||c):'غير معروف';
const dayName=(d:string)=>new Date(d+'T12:00:00Z').toLocaleDateString('ar',{weekday:'short'});
const PAGE:Record<string,string>={'/':'الصفحة الرئيسية','/discover':'اكتشف','/require':'الطلب','/demand-intelligence':'الرادار','/markets':'فهرس الأسواق','/en':'الصفحة الإنجليزية'};
const pageName=(p:string)=>PAGE[p]||(p.startsWith('/demand/')?'صفحة طلب: '+decodeURIComponent(p.slice(8)):p.startsWith('/markets/')?'سوق: '+decodeURIComponent(p.slice(9)):p);

type Person = {id:string; first:string; last:string; country:string|null; city:string|null; lang:string|null;
  device:string|null; os:string|null; browser:string|null; referrer:string|null; source:string|null;
  views:number; seconds:number; pages:string[]; scroll:number|null; current:string|null; clicks:string[];
  firstSeen:string|null; daysSeen:number; ref:string|null; requestOpen:boolean; requestSent:boolean; requestError:boolean; whatsapp:boolean; email:boolean};
const DEVICE:Record<string,string>={mobile:'جوال',desktop:'كمبيوتر',tablet:'تابلت'};
const LANG=(()=>{try{return new Intl.DisplayNames(['ar'],{type:'language'})}catch{return null}})();
const time=(t:string)=>new Date(t).toLocaleTimeString('ar',{hour:'numeric',minute:'2-digit'});
const duration=(s:number)=>s<60?`${s} ث`:s<3600?`${Math.round(s/60)} د`:`${Math.floor(s/3600)} س ${Math.round(s%3600/60)} د`;
const sourceOf=(p:Person)=>p.source?`حملة: ${p.source}`:p.referrer?`من ${p.referrer}`:'دخول مباشر';
function stepOf(p:Person){
  if(p.requestSent)return {t:'أرسل طلبًا',c:'ok'};
  if(p.whatsapp)return {t:'ضغط واتساب',c:'ok'};
  if(p.requestError)return {t:'واجه خطأ في الطلب',c:'bad'};
  if(p.requestOpen)return {t:'فتح الطلب ولم يرسل',c:'warn'};
  return null;
}

const today=()=>new Date().toISOString().slice(0,10);
const shortDate=(d:string)=>new Date(d+'T12:00:00Z').toLocaleDateString('ar',{day:'numeric',month:'short'});
function returning(p:Person){
  if(!p.firstSeen||p.daysSeen<=1||p.firstSeen>=today())return null;
  return `زائر عائد · ${p.daysSeen} أيام منذ ${shortDate(p.firstSeen)}`;
}

// Who is on the site right now: refreshed every 30 seconds.
function LiveNow(){
  const [list,setList]=useState<Person[]|null>(null);
  useEffect(()=>{
    let stop=false;
    const load=()=>rpc<Person[]>('team_site_visitors',{p_day:null,p_live:true}).then(r=>{if(!stop)setList(r||[])}).catch(()=>{});
    load();const t=setInterval(load,30000);
    return()=>{stop=true;clearInterval(t)};
  },[]);
  if(!list)return null;
  return <div className="ops-people ops-live" aria-live="polite">
    <h3 className="ops-visit-h"><span className="ops-live-dot" aria-hidden="true"/> على الموقع الآن ({list.length}) · يتحدث كل 30 ثانية</h3>
    {list.length===0?<p className="ops-sub">لا أحد على الموقع في آخر 5 دقائق.</p>:<ul>{list.map(p=><li key={p.id} className="ops-person-top">
      <b>{p.country?isoFlag(p.country)+' '+countryName(p.country):'دولة غير معروفة'}{p.city?' · '+p.city:''}</b>
      <small dir="auto">{p.current?pageName(p.current):''} · {DEVICE[p.device||'']||''}</small>
    </li>)}</ul>}
  </div>;
}

function TodayVisitors(){
  const [list,setList]=useState<Person[]|null>(null);
  const [err,setErr]=useState(false);
  useEffect(()=>{rpc<Person[]>('team_site_visitors',{p_day:null,p_live:false}).then(r=>setList(r||[])).catch(()=>setErr(true))},[]);
  if(err)return <p className="ops-sub">تعذر تحميل تفاصيل زوار اليوم.</p>;
  if(!list)return null;
  return <div className="ops-people">
    <h3 className="ops-visit-h">زوار اليوم واحدًا واحدًا ({list.length})</h3>
    {list.length===0?<div className="ops-empty">لا زوار اليوم بعد.</div>:<ul>{list.map(p=>{const st=stepOf(p),back=returning(p);return <li key={p.id}>
      <div className="ops-person-top">
        <b>{p.country?isoFlag(p.country)+' '+countryName(p.country):'دولة غير معروفة'}{p.city?' · '+p.city:''}</b>
        <small>{time(p.first)}{p.last!==p.first?' – '+time(p.last):''}</small>
      </div>
      <div className="ops-person-meta">
        <span>{DEVICE[p.device||'']||'جهاز آخر'}{p.os&&p.os!=='other'?' · '+p.os:''}{p.browser&&p.browser!=='other'?' · '+p.browser:''}</span>
        {p.lang&&<span>اللغة: {LANG?.of(p.lang)||p.lang}</span>}
        <span>{sourceOf(p)}</span>
        <span>{p.views} صفحة · {duration(p.seconds)}{p.scroll!=null?` · نزل ${p.scroll}٪ من الصفحة`:''}</span>
        {back&&<span className="ops-person-step warn">{back}</span>}
        {st&&<span className={'ops-person-step '+st.c}>{st.t}</span>}
        {p.ref&&<span className="ops-person-step ok">رقم الطلب: {p.ref}</span>}
      </div>
      {p.pages.length>0&&<div className="ops-person-path" dir="rtl">{p.pages.map((x,i)=><span key={i} dir="auto">{pageName(x)}</span>)}</div>}
      {p.clicks.length>0&&<div className="ops-person-meta">ضغط على: {p.clicks.map((c,i)=><span key={i} dir="auto" className="ops-person-click">«{c}»</span>)}</div>}
    </li>})}</ul>}
  </div>;
}

export function VisitorsCard(){
  const [v,setV]=useState<Visits|null>(null);
  const [err,setErr]=useState(false);
  useEffect(()=>{edge<Visits>('operator.visits').then(setV).catch(()=>setErr(true))},[]);
  const max=Math.max(1,...(v?.days||[]).map(d=>d.visitors));
  return <section className="ops-card" aria-labelledby="visitors">
    <div className="ops-row" style={{marginBottom:10}}><h2 id="visitors" className="ops-h2">زوار الموقع</h2><small className="ops-sub">بدون كوكيز · كل شخص يُحسب مرة في اليوم</small></div>
    {err&&<p className="ops-sub">تعذر تحميل أرقام الزوار الآن.</p>}
    {!v&&!err&&<p className="ops-sub" role="status">جارٍ التحميل…</p>}
    {v&&<>
      <div className="ops-stats">
        <div className="ops-stat hl"><b>{v.now}</b><small>الآن (آخر 5 دقائق)</small></div>
        <div className="ops-stat"><b>{v.today}</b><small>زائر اليوم · {v.todayViews} مشاهدة</small></div>
        <div className="ops-stat"><b>{v.week}</b><small>زيارة في 7 أيام</small></div>
      </div>
      <div className="ops-visit-bars" role="img" aria-label={'الزوار يوميًا: '+v.days.map(d=>`${dayName(d.day)} ${d.visitors}`).join('، ')}>
        {v.days.map(d=><div key={d.day} className="ops-visit-bar"><span className="n">{d.visitors||''}</span><i style={{height:`${Math.max(4,d.visitors/max*64)}px`}}/><small>{dayName(d.day)}</small></div>)}
      </div>
      {v.steps&&<div className="ops-stats" aria-label="خطوات الطلب في 7 أيام" style={{marginTop:12}}>
        <div className="ops-stat"><b>{v.steps.requestOpen}</b><small>فتح نموذج الطلب</small></div>
        <div className="ops-stat hl"><b>{v.steps.requestSent}</b><small>أرسل الطلب</small></div>
        <div className="ops-stat"><b>{v.steps.whatsapp}</b><small>ضغط واتساب</small></div>
        <div className="ops-stat"><b>{v.steps.requestError}</b><small>واجه خطأ</small></div>
      </div>}
      {v.week===0?<div className="ops-empty">لم تُسجَّل زيارات بعد. ستظهر هنا فور دخول أول زائر.</div>:<div className="ops-visit-lists">
        <div><h3 className="ops-visit-h">من أين يأتون (7 أيام)</h3><ul>{v.countries.map(c=><li key={c.country}><span>{isoFlag(c.country)} {countryName(c.country)}</span><b>{c.visitors}</b></li>)}</ul></div>
        <div><h3 className="ops-visit-h">أكثر الصفحات زيارة</h3><ul>{v.pages.map(p=><li key={p.path}><span dir="auto">{pageName(p.path)}</span><b>{p.views}</b></li>)}</ul></div>
      </div>}
      <LiveNow/>
      <TodayVisitors/>
    </>}
  </section>;
}
