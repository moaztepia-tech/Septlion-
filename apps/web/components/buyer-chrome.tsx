'use client';
import {useEffect,useRef,useState} from 'react';
import {usePathname} from 'next/navigation';
import {hasSession} from '../lib/api';
import {choosePageLang} from '../lib/page-language';
import type {Lang} from '../lib/composer-fr';
import {LANGUAGES,siteMenu} from '../lib/site-menu';
import {SeptlionWordmark} from './septlion-wordmark';

// The home page's top bar, contact buttons and bottom bar, for the account, offer, execution and
// document pages. The links are plain because the home page is a separate client at /.
const HELLO:Record<Lang,string>={ar:'مرحباً SEPTLION،',en:'Hello SEPTLION, ',fr:'Bonjour SEPTLION, '};

// The home page lists what is saved on this phone; a signed-in buyer's requests are in the account.
function useMenu(lang:Lang){
 const[signed,setSigned]=useState(false);
 useEffect(()=>setSigned(hasSession()),[]);
 return siteMenu(lang).map(m=>signed&&m.href.endsWith('#orders')?{...m,href:'/my-septlion/'}:m);
}

export function BuyerTopBar({lang}:{lang:Lang}){
 const menu=useMenu(lang);
 const details=useRef<HTMLDetailsElement>(null);
 useEffect(()=>{
  const close=(e:Event)=>{const d=details.current;if(!d?.open)return;if(e instanceof KeyboardEvent?e.key==='Escape':!d.contains(e.target as Node))d.open=false;};
  document.addEventListener('click',close);document.addEventListener('keydown',close);
  return()=>{document.removeEventListener('click',close);document.removeEventListener('keydown',close);};
 },[]);
 return <header className="hl-top"><div><a href={siteMenu(lang)[0].href} className="hl-logo" aria-label="سبتليون — الرئيسية"><SeptlionWordmark width={118}/></a>
  <details ref={details} className="hl-menu"><summary aria-label="القائمة"><i/><i/><i/></summary><nav aria-label="القائمة"><div className="hl-langs">{LANGUAGES.filter(([l])=>l!==lang).map(([l,short,name])=><button key={l} type="button" lang={l} aria-label={name} onClick={()=>{choosePageLang(l);const u=new URL(location.href);u.searchParams.delete('lang');location.href=u.href;}}>{short}</button>)}</div><a href="/require/">طلب جديد</a>{menu.map(m=><a key={m.href} href={m.href}>{m.label}</a>)}<a href="/account/">الحساب</a></nav></details></div></header>;
}

// The buttons step aside while the reader moves down the page and come back on the way up.
export function BuyerContact({lang}:{lang:Lang}){
 const [off,setOff]=useState(false);
 useEffect(()=>{let last=scrollY;const move=()=>{const y=scrollY;if(Math.abs(y-last)<8)return;setOff(y>last&&y>40);last=y;};addEventListener('scroll',move,{passive:true});return()=>removeEventListener('scroll',move);},[]);
 return <div className={'hl-fab'+(off?' off':'')}><a className="mail" href="mailto:info@septlion.com" aria-label="البريد الإلكتروني"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7.5 8 6 8-6"/></svg></a><a className="wa" href={'https://wa.me/249123667159?text='+encodeURIComponent(HELLO[lang])} aria-label="واتساب"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z"/></svg></a></div>;
}

export function BuyerDock({lang}:{lang:Lang}){
 const orders=!/^\/(account|company|product|notifications)(\/|$)/.test(usePathname()||'');
 const [home,discover,,,,mine]=useMenu(lang);
 return <nav className="hl-dock" aria-label="التنقل الرئيسي"><div>
  <a href={home.href}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 10 9-7 9 7v10h-6v-6H9v6H3z"/></svg>{home.label}</a>
  <a href={discover.href}><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/></svg>اكتشف</a>
  <a href={mine.href} className={orders?'on':undefined}><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="4" width="14" height="17" rx="1"/><path d="M8 9h8M8 13h8M8 17h5"/></svg>{mine.label}</a>
 </div></nav>;
}
