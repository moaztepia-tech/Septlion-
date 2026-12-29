'use client';
import {OpsFrame} from '../../components/ops-console';
export default function CommandAccess({busy,error,offline=false,onEnter}:{busy:boolean;error?:string;offline?:boolean;onEnter:()=>void}) {
 return <OpsFrame active="home" signIn><section className="ops-card" style={{maxWidth:520,margin:'8vh auto 0',textAlign:'center'}}>
  <h1 className="ops-h1">لوحة فريق سبتليون</h1>
  <p className="ops-sub">{busy?'نتحقق من حسابك…':offline?'ما زلت داخل حسابك، لكن الاتصال لم يكتمل.':'سجّل الدخول بحساب الفريق للمتابعة.'}</p>
  <div className="ops-actions" style={{justifyContent:'center',marginTop:16}}>
   {!offline&&!busy&&<a className="ops-btn pri" href="/account?next=/command-center">تسجيل الدخول</a>}
   <button className={'ops-btn'+(offline?' pri':'')} disabled={busy} onClick={onEnter}>{busy?'جارٍ التحقق…':offline?'إعادة المحاولة':'لقد سجّلت الدخول'}</button>
  </div>
  {error&&<p className="ops-alert" role="alert" style={{marginTop:12}}>{error}</p>}
 </section></OpsFrame>;
}
