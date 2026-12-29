'use client';
import {useState} from 'react';
import {DesignField} from './design-system';
import {EmailVerification} from './email-verification';

/** One card that asks for an email and confirms it with a code: a guest keeps the request, a link holder opens the offer. */
export function ConfirmEmail({title,text,onDone}:{title:string;text:string;onDone:()=>void}){
 const[email,setEmail]=useState('');
 return <section className="action-card" aria-label={title}><h2>{title}</h2><p>{text}</p><label>البريد الإلكتروني<DesignField><input type="email" value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email"/></DesignField></label><EmailVerification email={email} onVerified={e=>{if(e)onDone();}}/></section>;
}
