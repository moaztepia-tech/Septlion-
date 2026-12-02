'use client';
import {useEffect} from 'react';
import {usePathname} from 'next/navigation';

// Visitor counter: no cookies, nothing stored in the browser, and the server
// never keeps the IP address. Team pages are not counted.
// Besides the page it sends the browser's time zone (for country and city),
// language, the ?utm_source= tag, and, when the page is left, the seconds spent.
const TEAM=/^\/(command-center|operations|ops|demand-intelligence\/workbench)(\/|$)/;
function send(body:Record<string,unknown>){
  const base=process.env.NEXT_PUBLIC_SUPABASE_URL;if(!base)return;
  const url=`${base}/functions/v1/track-visit`,data=JSON.stringify(body);
  if(!(navigator.sendBeacon&&navigator.sendBeacon(url,new Blob([data],{type:'text/plain'}))))fetch(url,{method:'POST',body:data,keepalive:true,headers:{'Content-Type':'text/plain'}}).catch(()=>{});
}
export function VisitBeacon(){
  const path=usePathname()||'/';
  useEffect(()=>{
    try{
      if(TEAM.test(path)||navigator.doNotTrack==='1'||!/(^|\.)septlion\.com$/.test(location.hostname))return;
      let tz='';try{tz=Intl.DateTimeFormat().resolvedOptions().timeZone||''}catch{/* old browser */}
      const q=new URLSearchParams(location.search);
      const base={tz,l:navigator.language||''};
      send({...base,p:path,r:document.referrer||'',s:q.get('utm_source')||q.get('ref')||''});
      const start=Date.now();let sent=false;
      const leave=()=>{if(sent||document.visibilityState!=='hidden')return;sent=true;send({...base,p:'/e/leave',d:Math.round((Date.now()-start)/1000)});};
      document.addEventListener('visibilitychange',leave);
      return()=>{document.removeEventListener('visibilitychange',leave);if(!sent){sent=true;send({...base,p:'/e/leave',d:Math.round((Date.now()-start)/1000)});}};
    }catch{/* counting must never break the page */}
  },[path]);
  return null;
}
