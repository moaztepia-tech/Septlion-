'use client';
import {useEffect} from 'react';
import {usePathname} from 'next/navigation';

// Visitor counter for the team. No cookies and the server never keeps the IP
// address. The site keeps one random id in localStorage (sl_vid) so a returning
// visitor is recognised. Besides the page it sends the browser's time zone (for
// country and city), language, ?utm_source=, the text of buttons and links that
// are clicked (never what is typed), and when the page is left: seconds spent and
// how far down it was scrolled. Team pages are not counted.
const TEAM=/^\/(command-center|operations|ops|analytics|demand-intelligence\/workbench)(\/|$)/;
const KEY='sl_vid';
function uid(){
  try{
    let v=localStorage.getItem(KEY);
    if(!v||!/^[a-z0-9]{16,40}$/.test(v)){const a=new Uint8Array(12);crypto.getRandomValues(a);v=Array.from(a,b=>b.toString(36).padStart(2,'0')).join('').slice(0,20);localStorage.setItem(KEY,v);}
    return v;
  }catch{return ''}
}
function base(){
  let tz='';try{tz=Intl.DateTimeFormat().resolvedOptions().timeZone||''}catch{/* old browser */}
  return {u:uid(),tz,l:navigator.language||''};
}
function send(body:Record<string,unknown>){
  const root=process.env.NEXT_PUBLIC_SUPABASE_URL;if(!root)return;
  const url=`${root}/functions/v1/track-visit`,data=JSON.stringify({...base(),...body});
  if(!(navigator.sendBeacon&&navigator.sendBeacon(url,new Blob([data],{type:'text/plain'}))))fetch(url,{method:'POST',body:data,keepalive:true,headers:{'Content-Type':'text/plain'}}).catch(()=>{});
}
const counted=()=>navigator.doNotTrack!=='1'&&/(^|\.)septlion\.com$/.test(location.hostname)&&!TEAM.test(location.pathname);
export function labelOf(el:Element){
  const t=el.getAttribute('data-track')||el.getAttribute('aria-label')||(el as HTMLElement).innerText||el.textContent||'';
  return t.replace(/\s+/g,' ').trim().slice(0,60);
}
export function VisitBeacon(){
  const path=usePathname()||'/';
  useEffect(()=>{
    let clicks=0;
    const onClick=(e:MouseEvent)=>{
      try{
        if(!counted()||clicks>=40)return;
        const el=(e.target as Element|null)?.closest?.('a,button,[role=button],[data-track]');
        if(!el||el.closest('input,textarea,[contenteditable]'))return;
        const t=labelOf(el);if(!t)return;
        clicks++;send({p:'/e/click',t});
      }catch{/* never break the page */}
    };
    document.addEventListener('click',onClick,true);
    return()=>document.removeEventListener('click',onClick,true);
  },[]);
  useEffect(()=>{
    try{
      if(!counted())return;
      const q=new URLSearchParams(location.search);
      send({p:path,r:document.referrer||'',s:q.get('utm_source')||q.get('ref')||''});
      const start=Date.now();let sent=false,deep=0;
      const onScroll=()=>{const h=document.documentElement.scrollHeight-innerHeight;deep=Math.max(deep,h>0?Math.round(scrollY/h*100):100);};
      onScroll();addEventListener('scroll',onScroll,{passive:true});
      const leave=()=>{if(sent)return;sent=true;send({p:'/e/leave',d:Math.round((Date.now()-start)/1000),sc:deep});};
      const onHide=()=>{if(document.visibilityState==='hidden')leave();};
      document.addEventListener('visibilitychange',onHide);
      return()=>{removeEventListener('scroll',onScroll);document.removeEventListener('visibilitychange',onHide);leave();};
    }catch{/* counting must never break the page */}
  },[path]);
  return null;
}
