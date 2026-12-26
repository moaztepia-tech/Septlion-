'use client';
import {useEffect,useRef} from 'react';
import {usePathname} from 'next/navigation';
import {SeptlionWordmark} from './septlion-wordmark';

// The home page's top bar, contact buttons and bottom bar, for the account, offer, execution and
// document pages. The links are plain because the home page is a separate client at /.
const WHATSAPP='https://wa.me/249123667159?text='+encodeURIComponent('مرحباً SEPTLION،');
const menu=[['/require/','طلب جديد'],['/my-septlion/','طلباتي'],['/#notifications','الإشعارات'],['/account/','الحساب'],['mailto:info@septlion.com','البريد الإلكتروني']] as const;

export function BuyerTopBar(){
 const details=useRef<HTMLDetailsElement>(null);
 useEffect(()=>{
  const close=(e:Event)=>{const d=details.current;if(!d?.open)return;if(e instanceof KeyboardEvent?e.key==='Escape':!d.contains(e.target as Node))d.open=false;};
  document.addEventListener('click',close);document.addEventListener('keydown',close);
  return()=>{document.removeEventListener('click',close);document.removeEventListener('keydown',close);};
 },[]);
 return <header className="hl-top"><div><a href="/" className="hl-logo" aria-label="سبتليون — الرئيسية"><SeptlionWordmark width={118}/></a>
  <details ref={details} className="hl-menu"><summary aria-label="القائمة"><i/><i/><i/></summary><nav aria-label="القائمة">{menu.map(([href,label])=><a key={href} href={href}>{label}</a>)}</nav></details></div></header>;
}

export function BuyerContact(){
 return <div className="hl-fab"><a className="mail" href="mailto:info@septlion.com" aria-label="البريد الإلكتروني"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7.5 8 6 8-6"/></svg></a><a className="wa" href={WHATSAPP} aria-label="واتساب"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z"/></svg></a></div>;
}

export function BuyerDock(){
 const orders=!/^\/(account|company|product|notifications)(\/|$)/.test(usePathname()||'');
 return <nav className="hl-dock" aria-label="التنقل الرئيسي"><div>
  <a href="/"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 10 9-7 9 7v10h-6v-6H9v6H3z"/></svg>الرئيسية</a>
  <a href="/#discover"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/></svg>اكتشف</a>
  <a href="/#orders" className={orders?'on':undefined}><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="4" width="14" height="17" rx="1"/><path d="M8 9h8M8 13h8M8 17h5"/></svg>طلباتي</a>
 </div></nav>;
}
