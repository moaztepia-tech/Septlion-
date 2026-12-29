'use client';

// Shows its content only to a signed-in Septlion team member (ADMIN or SALES).
// Everyone else sees a sign-in card inside the team panel frame.
import Link from 'next/link';
import {ReactNode, useEffect, useState} from 'react';
import {hasSession} from '../lib/api';
import {operatorRole} from '../app/command-center/gate';

export function TeamGate({children, next}: {children: ReactNode; next: string}) {
  const [state, setState] = useState<'checking' | 'allowed' | 'denied' | 'offline'>('checking');
  const [again, setAgain] = useState(0);
  useEffect(() => {
    setState('checking');
    if (!hasSession()) { setState('denied'); return; }
    operatorRole().then(role => setState(role ? 'allowed' : 'denied')).catch(() => setState(hasSession() ? 'offline' : 'denied'));
  }, [again]);
  if (state === 'allowed') return <>{children}</>;
  return <section className="ops-card" aria-live="polite">
    <h1 className="ops-h1">للفريق فقط</h1>
    <p className="ops-sub">{state === 'checking' ? 'جارٍ التحقق من حسابك…' : state === 'offline' ? 'تعذر الاتصال. ما زلت داخل حسابك.' : 'هذه الصفحة لفريق سبتليون. سجّل الدخول بحساب الفريق لفتحها.'}</p>
    {state === 'offline' && <button className="ops-btn pri" style={{marginTop: 12}} onClick={() => setAgain(n => n + 1)}>إعادة المحاولة</button>}
    {state === 'denied' && <div className="ops-row" style={{marginTop: 12}}>
      <Link href={'/account?next=' + encodeURIComponent(next)} className="ops-btn pri">تسجيل الدخول</Link>
      <Link href="/markets/ar/" className="ops-link">صفحات الدول ←</Link>
    </div>}
  </section>;
}
