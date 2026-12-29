'use client';
import {buyerContactProblem,normalizePhone} from '../lib/buyer-contact';
import {DesignField, DesignLink, DesignButton, DesignLayers} from "./design-system";
import {SupplyPlanEditor} from './supply-plan';
import {supplyPlanProblem} from '../lib/supply-plan';
import {quantityDetails} from '../lib/composer-draft';
import {FormEvent, useEffect, useRef, useState} from 'react';
import {SeptlionSymbol} from './septlion-symbol';
import {SeptlionWordmark, SeptlionThinking} from './septlion-wordmark';
import {OFFLINE, edge, ensureGuestSession, hasSession, publicFunction, sessionUserId, verifiedEmail} from '../lib/api';
import {createTradeRequirement} from '../lib/trade-data';
import {usePublicCatalog} from '../lib/use-public-catalog';
import {matchCatalogProducts, productKind} from '../lib/catalog-match';
import {catalogEnglish, catalogFrench, hasArabic} from '../lib/catalog-en';
import {say, type Lang} from '../lib/composer-fr';
import {extractRequirement} from '../lib/requirement-input';
import {DIAL, countryName, dialFor, dialTooShort, joinDial, splitDial} from '../lib/dial-codes';
import {initialPageLang, pageTranslator} from '../lib/page-language';
import {LANGUAGES, siteMenu} from '../lib/site-menu';
import {COMPOSER_DRAFT_KEY, ComposerDraft, RequirementField, answerRequirement, applyGuidance, askNext, chatNext, standardContainer, approxContainers, corridorPort, quantityOpen, needsAI, aiContext, draftFromFeed, emptyComposerDraft, isFeedContext, displayRequirementValue, missingComposerFields, requirementFields, reorderPayload, requirementPayload, requirementQuestion, restoreComposerDraft} from '../lib/composer-draft';

const labels = {
  ar: {product:'المنتج', application:'الاستخدام', quantity:'الكمية', packing:'التعبئة', destination:'الوجهة', incoterm:'شرط الشحن', payment:'طريقة الدفع'},
  en: {product:'Product', application:'Use', quantity:'Quantity', packing:'Pack size', destination:'Destination', incoterm:'Trade term', payment:'Payment method'},
  fr: {product:'Produit', application:'Usage', quantity:'Quantité', packing:'Emballage', destination:'Destination', incoterm:'Incoterm', payment:'Mode de paiement'},
};
// Icons from the product cards on the home page (www.septlion.com «اكتشف»).
const ICONS={
  type:'<path d="M12 3 3 8l9 5 9-5zM3 13l9 5 9-5"/>',
  pack:'<path d="m4 8 8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8"/>',
  brand:'<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6zM9 12l2 2 4-4"/>',
  origin:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  moq:'<path d="m3 9 4-2 4 2-4 2zM13 9l4-2 4 2-4 2zM8 15l4-2 4 2-4 2z"/>',
};
const turnParts=(t:string)=>t.split(/\n{2,}/).map(x=>x.trim()).filter(Boolean);
export function RequirementComposer({reviewOnly=false}: {reviewOnly?:boolean}) {
  const [contact,setContact]=useState({name:'',company:'',email:'',phone:''});
  const [contactTried,setContactTried]=useState(false);
  const [lang,setLang] = useState<Lang>('ar');
  const [thinking,setThinking] = useState(false);
  const [showOpts,setShowOpts] = useState(false);
  const [menu,setMenu] = useState(false);
  useEffect(()=>{if(!menu)return;const k=(e:KeyboardEvent)=>{if(e.key==='Escape')setMenu(false)};addEventListener('keydown',k);const html=document.documentElement,prev=html.style.overflow;html.style.overflow='hidden';requestAnimationFrame(()=>(document.querySelector('.tm-close') as HTMLElement|null)?.focus());return()=>{removeEventListener('keydown',k);html.style.overflow=prev;}},[menu]);
  const [draft,setDraft] = useState<ComposerDraft>(()=>emptyComposerDraft(''));
  const [hydrated,setHydrated] = useState(false), [saving,setSaving] = useState(false);
  const [saveError,setSaveError] = useState(''), [storageError,setStorageError] = useState(false);
  const [undo,setUndo] = useState<ComposerDraft|null>(null);
  const mounted = useRef(false), busy = useRef(false), turn = useRef(0), box = useRef<HTMLTextAreaElement>(null), end = useRef<HTMLDivElement>(null);
  const ar = lang === 'ar', fr = lang === 'fr', t = (arabic: string, english: string) => say(lang, arabic, english), missing = missingComposerFields(draft), planError = supplyPlanProblem(draft.supplyPlan,quantityDetails(draft.data.quantity)||undefined), ready = missing.length === 0 && !planError;

  useEffect(()=>{
    if (mounted.current) return;
    mounted.current = true;
    const id = crypto.randomUUID(), ownerId = sessionUserId();
    let savedLang:string|null=null,firstMessage='';try{savedLang=sessionStorage.getItem('septlion_lang');firstMessage=sessionStorage.getItem('septlion_requirement_seed')||''}catch{}
    // A buyer who writes in Arabic is answered in Arabic, whatever language the device is set to.
    const startLang=hasArabic(firstMessage)?'ar':initialPageLang(location.search,document.referrer,navigator.languages?.length?navigator.languages:[navigator.language||''],savedLang);
    setLang(startLang);
    let next = emptyComposerDraft(id);
    // The first message typed on the home page is answered here; the AI reads it too.
    let seeded:{before:ComposerDraft;answered:ComposerDraft;text:string}|null=null;
    try {
      const feedRaw = sessionStorage.getItem('septlion_feed_context');
      const seed = sessionStorage.getItem('septlion_requirement_seed');
      const restored = restoreComposerDraft(sessionStorage.getItem(COMPOSER_DRAFT_KEY),ownerId);
      if (feedRaw) {
        const feed = JSON.parse(feedRaw);
        if (isFeedContext(feed)) {
          // The preparation page already persisted this draft; do not overwrite later edits.
          next = restored?.feed?.product.id === feed.product.id ? restored : draftFromFeed(feed,id);
        } else if (restored) next = restored;
      } else if (seed) {
        let context = {};
        try {context = JSON.parse(sessionStorage.getItem('septlion_requirement_context') || '{}');} catch {}
        const before={...next,data:context};
        next = answerRequirement(before,seed,startLang);
        seeded={before,answered:next,text:seed};
      } else {
        if (restored) next = restored;
        else {
          const pending = JSON.parse(sessionStorage.getItem('septlion_pending_requirement') || 'null');
          if (isFeedContext(pending)) next = draftFromFeed(pending,id);
          else if (pending && typeof pending === 'object') next = restoreComposerDraft(JSON.stringify({...next,data:pending}),ownerId) || next;
        }
      }
      // Persist first: interrupted navigation must not consume the only draft.
      next = {...next,ownerId,...(!reviewOnly ? {composerVisited:true} : {})};
      sessionStorage.setItem(COMPOSER_DRAFT_KEY,JSON.stringify(next));
      for (const key of ['septlion_feed_context','septlion_requirement_seed','septlion_requirement_context','septlion_pending_requirement']) sessionStorage.removeItem(key);
    } catch {setStorageError(true);}
    if(next.feed)setContact({name:next.feed.buyer.name,company:next.feed.buyer.company,email:next.feed.buyer.email||'',phone:next.feed.buyer.whatsapp});
    try{const saved=JSON.parse(sessionStorage.getItem('septlion_buyer_contact')||'null');if(saved&&typeof saved.name==='string'&&typeof saved.company==='string'&&typeof saved.phone==='string')setContact({...saved,email:saved.email||''})}catch{}
    setDraft(next); setHydrated(true);
    if(seeded)askAI(seeded.before,{...seeded.answered,...next},seeded.text,startLang);
  },[]);
  useEffect(()=>{
    if (!hydrated) return;
    try {sessionStorage.setItem(COMPOSER_DRAFT_KEY,JSON.stringify(draft));setStorageError(false);} catch {setStorageError(true);}
  },[draft,hydrated]);

  // Each new message and each reply keeps the latest line in view, above the message box, also
  // when the phone keyboard is open.
  // The typing box grows with the text, up to its max height, so long orders stay inside the frame.
  useEffect(()=>{const el=box.current;if(!el)return;el.style.setProperty('height','auto','important');el.style.setProperty('height',Math.min(el.scrollHeight,132)+'px','important');},[draft.input,hydrated]);
  useEffect(()=>{const html=document.documentElement;html.lang=lang;html.dir=ar?'rtl':'ltr';},[lang,ar]);
  const lastText=draft.messages.at(-1)?.text;
  useEffect(()=>{if(!hydrated||reviewOnly)return;const f=requestAnimationFrame(()=>{
    // The finished request opens at its summary, so the buyer reads it before the contact fields.
    const summary=document.querySelector('.composer-contact');
    if(summary)summary.scrollIntoView({block:'start',behavior:'smooth'});else end.current?.scrollIntoView({block:'end',behavior:'smooth'});
  });return()=>cancelAnimationFrame(f);},[hydrated,reviewOnly,draft.messages.length,lastText,thinking]);
  useEffect(()=>{if(hydrated)try{sessionStorage.setItem('septlion_buyer_contact',JSON.stringify(contact))}catch{}},[contact,hydrated]);
  function askAI(before:ComposerDraft,answered:ComposerDraft,submitted:string,inLang:Lang=lang) {
    if (needsAI(before,answered,submitted)) {
      // One turn at a time: only the latest message's answer may change the chat or end the thinking state.
      const id = ++turn.current;
      const guidance = new AbortController();
      const guidanceTimeout = setTimeout(()=>guidance.abort(),7000);
      setThinking(true);
      void publicFunction('interpret-requirement', {text:submitted, context:aiContext(before)}, guidance.signal)
        .then(async response=>{
        if(!response.ok||id!==turn.current)return;
        const payload:unknown=await response.json();
        const body=(payload && typeof payload==='object' ? payload : {}) as {fields?:unknown;reply?:unknown;intent?:unknown;changed?:unknown};
        const reply=typeof body.reply==='string'?body.reply:'';
        const intent=typeof body.intent==='string'?body.intent:'request';
        // Fields the instant local reading filled from this same message may be corrected by the AI,
        // which reads the whole sentence and the conversation.
        const localGuess=(Object.keys(answered.data) as RequirementField[]).filter(f=>answered.data[f]!==before.data[f]);
        const changedFields=[...(Array.isArray(body.changed)?body.changed.filter((f):f is string=>typeof f==='string'):[]),...localGuess];
        setDraft(current=>{
          if(current.savedRequirementId || current.messages.at(-2)?.role!=='user' || current.messages.at(-2)?.text!==submitted) return current;
          const guided=applyGuidance(current,body.fields??null,inLang,submitted,reply,intent,changedFields,chatNext(before));
          // A late answer never changes the question the buyer has already started answering.
          return current.input.trim()&&guided.lastQuestion!==current.lastQuestion?{...guided,messages:current.messages,asked:current.asked,lastAsked:current.lastAsked,lastQuestion:current.lastQuestion}:guided;
        });
      }).catch(()=>{ /* The composer works without optional guidance. */ })
        .finally(()=>{clearTimeout(guidanceTimeout);if(id===turn.current)setThinking(false);});
    }
  }
  function submit(event?:FormEvent, quick?:string) {
    event?.preventDefault();
    const submitted = (quick ?? draft.input).trim();
    if (!submitted || saving || draft.savedRequirementId || thinking) return;
    // Typed Arabic turns an English or French chat to Arabic; a tapped choice never changes the language.
    const inLang=!quick&&hasArabic(submitted)?'ar':lang;if(inLang!==lang)setLang(inLang);
    const answered=answerRequirement(draft,submitted,inLang);
    // A tapped answer chip leaves whatever the buyer was typing in the box.
    setDraft(quick?{...answered,input:draft.input}:answered); setSaveError('');
    // Only when the buyer's own words leave the product, quantity or destination unknown, ask the
    // interpret-requirement function. It fills empty fields only; local parsing stays authoritative.
    askAI(draft,answered,submitted,inLang);
    requestAnimationFrame(()=>{end.current?.scrollIntoView({block:'nearest'});box.current?.focus();});
  }
  function edit(field:RequirementField,value:string) {
    setDraft(d=>({...d,data:{...d.data,[field]:value}}));setSaveError('');
  }
  function reset() {
    if (saving) return;
    // A request already sent is in «My requests»; only an unsent one can be brought back here.
    setUndo(draft.savedRequirementId?null:draft); setDraft({...emptyComposerDraft(crypto.randomUUID()),ownerId:sessionUserId(),composerVisited:!reviewOnly});setSaveError('');
  }
  async function save() {
    if ((!reviewOnly&&!!draft.reorder) || !hydrated || storageError || !draft.composerVisited || busy.current || !ready || draft.savedRequirementId) return;
    busy.current=true;setSaving(true);setSaveError('');
    try {
      if(!draft.reorder){const problem=buyerContactProblem(contact,{emailRequired:false});if(problem)throw new Error(problem);await ensureGuestSession();}
      // A signed-in buyer who leaves the optional email empty is known by the email of the account.
      const email=draft.reorder?null:contact.email.trim()||await verifiedEmail().catch(()=>null);
      const input=draft.reorder?reorderPayload(draft):{...requirementPayload(draft,lang),buyer:{name:contact.name,company:contact.company,email,whatsapp:normalizePhone(contact.phone)}};
      if(!hasSession())throw new Error('أكد رقم التواصل للمتابعة.');
      const result=draft.reorder?await edge<{id:string}>('reorder.create',input):await createTradeRequirement(input);
      const id='item' in result?result.item.id:result.id;
      if (!id) throw new Error(t('تعذر قراءة مرجع الطلب المحفوظ.','Could not read the saved request reference.'));
      setDraft(d=>({...d,savedRequirementId:id}));
      sessionStorage.setItem(COMPOSER_DRAFT_KEY,JSON.stringify({...draft,savedRequirementId:id,ownerId:sessionUserId()}));
      sessionStorage.setItem('septlion_active_request',id);
      window.location.href='/request?id='+encodeURIComponent(id);
    } catch (e) {setSaveError(e instanceof Error&&e.message===OFFLINE?t('تعذر الاتصال. بياناتك محفوظة، حاول مرة أخرى.','No connection. Your details are kept, please try again.'):e instanceof Error?(ar?e.message:pageTranslator(lang)(e.message)):(storageError?(t('تعذر إرسال الطلب الآن، ولم نتمكن من حفظ التفاصيل على هذا الجهاز. انسخ الملخص قبل مغادرة الصفحة.','Could not send now, and the details could not be saved on this device. Copy the summary before leaving.')):(t('تعذر إرسال الطلب الآن. احتفظنا بالتفاصيل لتعيد المحاولة.','Could not send now. We kept the details so you can try again.'))));}
    finally {busy.current=false;setSaving(false);}
  }
  const lastReply=draft.messages.filter(m=>m.role==='assistant').at(-1)?.text;
  // When the buyer names something we list, it appears as its catalog card under the conversation.
  const {products:catalog}=usePublicCatalog();
  // A product already chosen shows as its full card; a general word («دقيق») offers every matching type to tap.
  const chosen=draft.data.product?catalog.find(p=>p.name.trim()===draft.data.product?.trim()):undefined;
  const matches=!reviewOnly&&!thinking&&draft.messages.length&&!chosen?matchCatalogProducts(catalog,draft.data.product,draft.messages.filter(m=>m.role==='user').at(-1)?.text).slice(0,6):[];
  const shown=chosen&&!reviewOnly&&!thinking?[chosen]:matches.length===1?matches:[];
  const lastIx=draft.messages.length-1;
  const waiting=!thinking&&lastIx>=0&&draft.messages[lastIx].role==='assistant'&&(!ready||!!chatNext(draft))&&!draft.savedRequirementId;
  const askAfter=shown.length&&waiting?lastIx:-1;
  // A one-line explanation of the term being asked, and an answer-shaped placeholder.
  const port=draft.data.destination||(t('ميناءك','your port'));
  // Answer chips for the question on screen: common answers, «لا أعرف» and «أكمل مع الفريق».
  const inland=corridorPort(draft.data.destination,lang),next=chatNext(draft), wrap=!reviewOnly&&!draft.reorder&&draft.messages.length>0&&!next&&!draft.savedRequirementId;
  const flourPacks=chosen?[...new Set(chosen.skus.map(k=>(k.specifications?.packing||k.name).split(' · ')[0]).filter(Boolean))]:[];
  const hint:[string,string][]=waiting&&next==='packing'?(flourPacks.length?flourPacks:(ar?['50 كجم','25 كجم']:['50 kg','25 kg'])).map(x=>[x,''] as [string,string]):waiting&&next==='quantity'?(ar?[['حاوية واحدة',''],['5 حاويات',''],['10 حاويات','']]:fr?[['1 conteneur',''],['5 conteneurs',''],['10 conteneurs','']]:[['1 container',''],['5 containers',''],['10 containers','']]):waiting&&next==='destination'?(ar?[['بورتسودان',''],['كسلا',''],['جدة',''],['عدن','']]:fr?[['Dakar',''],['Abidjan',''],['Douala',''],['Djibouti','']]:[['Mombasa',''],['Dar es Salaam',''],['Jeddah',''],['Lagos','']]):waiting&&next==='incoterm'?(ar?[['CIF',''],['FOB',''],['سعّروا لي الاثنين','']]:[['CIF',''],['FOB',''],[t('','Quote both'),'']]):[];
  // Catalog words in the language of the chat.
  const show=(t:string)=>ar?t:fr?catalogFrench(t):catalogEnglish(t);
  const answerHint=t('اكتب إجابتك…','Type your answer…');
  // «أكمل مع الفريق»: the questions stop, the summary opens, and what is still open goes to the team.
  function teamUp(){
    if(saving||thinking||draft.savedRequirementId)return;
    setDraft(d=>{const open=[...missingComposerFields(d),...(!d.data.incoterm?['incoterm' as const]:[])].filter(f=>f!=='packing'&&!d.unknown?.includes(f));const state={...d,unknown:[...(d.unknown||[]),...open]};const nx=askNext(state,lang);
      return {...state,input:d.input,messages:[...d.messages,{role:'user' as const,text:t('أكمل مع الفريق','Continue with the team')},{role:'assistant' as const,text:nx.text}].slice(-100)};});
    requestAnimationFrame(()=>end.current?.scrollIntoView({block:'nearest'}));
  }
  const chipRow:{t:string;go:()=>void;soft?:boolean}[]=waiting&&next?[...hint.map(([t])=>({t,go:()=>submit(undefined,t)})),...(next!=='product'&&next!=='incoterm'&&next!=='packing'?[{t:t('لا أعرف','Not sure'),soft:true,go:()=>submit(undefined,t('لا أعرف','not sure'))}]:[]),...(next!=='packing'?[{t:t('أكمل مع الفريق','Continue with the team'),soft:true,go:teamUp}]:[])]:[];
  const choices=matches.length>1?matches:[];
  const packsOf=(p:typeof catalog[number])=>[...new Set(p.skus.map(k=>k.specifications?.packing||k.name).filter(Boolean))];
  // Tapping a pack size answers the packing question, as if the buyer had typed it.
  // Tapping a pack on a card also settles the product, so the card stays and the next question follows.
  function pickPack(pack:string,product?:string){
    if(saving||draft.savedRequirementId||thinking)return;
    setDraft(d=>{const data={...d.data,...(product&&!d.data.product?{product}:{}),packing:pack};const a=answerRequirement({...d,data},pack,lang);return {...a,data:{...a.data,...data}};});
    requestAnimationFrame(()=>end.current?.scrollIntoView({block:'nearest'}));
  }
  function pick(name:string){
    if(saving||draft.savedRequirementId||thinking)return;
    setDraft(d=>{const a=answerRequirement({...d,data:{...d.data,product:name}},name,lang);return {...a,data:{...a.data,product:name}};});
    requestAnimationFrame(()=>end.current?.scrollIntoView({block:'nearest'}));
  }
  // The same face as the product card on «اكتشف»: title with the price pill, key facts with icons, the photo.
  // The same facts as the product card on «اكتشف», for the pack the buyer picked (or the first):
  // brand, grade or protein, origin, certificate, trade terms, payment, the pack, and the minimum
  // load on its own full line ("أقل طلب: حاوية 20 قدماً · 450 شوالاً · 22.5 طن"). Nothing is cut short.
  // The SKU of the pack the buyer named: the exact label, or the same weight («50 كجم» → «شوال منسوج 50 كجم»).
  const kgOf=(t='')=>(t.replace(/[٠-٩]/g,d=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).match(/(\d+(?:\.\d+)?)\s*(?:كجم|كغ|كيلو|kg)/i)||[])[1]||'';
  const skuFor=(p:typeof catalog[number],packing=draft.data.packing||'')=>{if(!packing)return undefined;const label=(k:typeof p.skus[number])=>k.specifications?.packing||k.name;return p.skus.find(k=>label(k)===packing)||(kgOf(packing)?p.skus.find(k=>kgOf(label(k).split(' · ')[0])===kgOf(packing)):undefined)};
  // The photo of the pack the buyer picked, else the product's first photo.
  const imageOf=(p:typeof catalog[number])=>(skuFor(p)?.media||[]).filter(m=>m.type==='IMAGE'&&/^https:\/\//.test(m.url)).sort((a,b)=>a.sortOrder-b.sortOrder)[0]?.url||p.image;
  const factsOf=(p:typeof catalog[number])=>{
    const facts:{ic:keyof typeof ICONS;v:string;wide?:boolean}[]=[];
    const sku=skuFor(p)||p.skus[0];
    const spec=(sku?.specifications||{}) as Record<string,unknown>;
    const val=(k:string)=>typeof spec[k]==='string'?String(spec[k]).trim():'';
    const brand=val('brand')||(p.description||'').match(/(?:^|\s)(?:من|from)\s+([A-Z][A-Z0-9&\- ]{1,30}[A-Z0-9])/)?.[1]||'';
    if(brand)facts.push({ic:'brand',v:(t('علامة ','Brand '))+brand});
    if(val('grade'))facts.push({ic:'type',v:val('grade')});else if(val('protein'))facts.push({ic:'type',v:(t('بروتين ','Protein '))+val('protein')});
    if(val('origin'))facts.push({ic:'origin',v:(t('منشأ ','Origin '))+val('origin')});
    const cert=val('certificates').split(/\s*[·،,]\s*/)[0];if(cert)facts.push({ic:'brand',v:cert});
    const terms=[...new Set(val('delivery').toUpperCase().match(/\b(EXW|FCA|FOB|CFR|CIF|CPT|CIP|DAP|DPU|DDP)\b/g)||[])];
    if(val('delivery'))facts.push({ic:'type',v:terms.length?terms.join(t(' أو ',' or ')):val('delivery')});
    if(val('payment'))facts.push({ic:'type',v:/قبل الشحن/.test(val('payment'))?(t('اعتماد مستندي أو تحويل','LC or bank transfer')):val('payment')});
    // The pack itself shows as the chips above, so it is not repeated here.
    const packing=val('packing')||sku?.name||'';if(packing&&packsOf(p).length<2)facts.push({ic:'pack',v:packing.split(' · ')[0],wide:packing.length>22});
    const digits=(t:string)=>t.replace(/[٠-٩]/g,d=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
    const num=(t:string)=>Number((digits(t).replace(/,/g,'').match(/\d+(?:\.\d+)?/)||[])[0])||0;
    const kg=digits(packing).match(/(\d+(?:\.\d+)?)\s*(كجم|كغ|كيلو|kg)/i);
    const per=val('perContainer').replace(/^نحو\s+/,'');
    const tons=num(val('tonsPerContainer'))||(num(per)&&kg&&!/شرنك/.test(per)?Math.round(num(per)*Number(kg[1]))/1000:0);
    const qty=Number(sku?.minimumOrderQty)||0,UNIT:Record<string,[string,string]>={FCL:['حاوية','container'],MT:['طن','t'],KG:['كجم','kg']};
    const unit=fr&&sku?.unit==='FCL'?'conteneurs':UNIT[sku?.unit||'']?.[ar?0:1]||sku?.unit||'';
    const load=val('container')?[(ar?'حاوية ':fr?'conteneur de ':'')+val('container')+(lang==='en'?' container':''),per,tons?+tons.toFixed(1)+(t(' طن',' t')):''].filter(Boolean).join(' · '):qty?(qty===1&&sku?.unit==='FCL'?(t('حاوية واحدة','one container')):qty+' '+unit):'';
    if(load)facts.push({ic:'moq',v:(t('أقل طلب: ','Minimum: '))+load,wide:true});
    // The buyer's own order worked out: «طلبك: 7 حاويات = 3,360 شوالًا = 168 طنًا».
    const fcl=Number((digits(draft.data.quantity||'').match(/(\d+)\s*(?:FCL|حاوي)/i)||[])[1])||0;
    if(fcl>1&&val('container')){const n=(x:number)=>x.toLocaleString(fr?'fr-FR':'en-US',{maximumFractionDigits:1});const sacks=num(per)&&!/شرنك/.test(per)?num(per)*fcl:0;
      facts.push({ic:'moq',wide:true,v:ar?['طلبك: '+fcl+(fcl<=10?' حاويات':' حاوية'),sacks?n(sacks)+' شوالًا':'',tons?n(tons*fcl)+' طنًا':''].filter(Boolean).join(' = '):fr?['Votre commande : '+fcl+' conteneurs',sacks?n(sacks)+' sacs':'',tons?n(tons*fcl)+' t':''].filter(Boolean).join(' = '):['Your order: '+fcl+' containers',sacks?n(sacks)+' bags':'',tons?n(tons*fcl)+' t':''].filter(Boolean).join(' = ')});}
    // In English and French a value without a translation is left out instead of showing Arabic.
    return facts.map(f=>({...f,v:show(f.v)})).filter(f=>ar||!hasArabic(f.v));
  };
  // A catalog product the buyer names in full («زولانا خبازو») fills the product, and the pack weight
  // they gave picks its pack, as the AI would; the next question follows. Nothing is overwritten.
  useEffect(()=>{
    if(!hydrated||reviewOnly||thinking||draft.savedRequirementId||draft.data.product||!catalog.length)return;
    const last=draft.messages.filter(m=>m.role==='user').at(-1)?.text||'';if(!last||draft.messages.at(-1)?.role!=='assistant')return;
    const named=catalog.filter(p=>last.includes(p.name));if(named.length!==1)return;
    const p=named[0],kg=kgOf(last),k=kg?p.skus.find(x=>kgOf((x.specifications?.packing||x.name).split(' · ')[0])===kg):undefined;
    setDraft(d=>applyGuidance(d,{product:p.name,...(k&&!d.data.packing?{packing:k.specifications?.packing||k.name}:{})},lang,last));
  },[hydrated,thinking,catalog,draft.messages,draft.data.product,draft.savedRequirementId,reviewOnly,lang]);
  // The summary card's optional choices. Tapping the chosen one again clears it.
  const setOpt=(field:RequirementField,value:string)=>setDraft(d=>{const data={...d.data};if(data[field]===value)delete data[field];else data[field]=value;return {...d,data};});
  const packs=chosen?packsOf(chosen):[];
  const st=(on:boolean,proposed?:string)=>on?(t('اخترته','Your choice')):proposed||(t('يحدده الفريق في العرض','The team sets it in the offer'));
  const optionGroups:{key:string;label:string;status:string;options:{label:string;on:boolean;go:()=>void}[]}[]=[
    ...(packs.length?[{key:'packing',label:t('التعبئة','Packing'),status:st(!!draft.data.packing),options:packs.map(p=>({label:show(p.split(' · ')[0]),on:draft.data.packing===p,go:()=>setOpt('packing',p)}))}]:[]),
    ...(standardContainer(draft.data)?[]:[{key:'container',label:t('حجم الحاوية','Container size'),status:st(draft.containerSize==='20'||draft.containerSize==='40'),options:(['20','40'] as const).map(c=>({label:c+t(' قدم',' ft'),on:draft.containerSize===c,go:()=>setDraft(d=>({...d,containerSize:d.containerSize===c?undefined:c}))}))}]),
    {key:'incoterm',label:t('شرط الشحن','Trade term'),status:st(!!draft.data.incoterm,t('نسعّر لك الاثنين','We quote both')),options:['CIF','FOB'].map(t=>({label:t,on:draft.data.incoterm===t,go:()=>setOpt('incoterm',t)}))},
    {key:'payment',label:t('طريقة الدفع','Payment'),status:st(!!draft.data.payment&&draft.data.payment!=='OTHER',draft.data.payment==='OTHER'?(t('نتفق عليها في العرض','Agreed in the offer')):undefined),options:([['T/T',t('تحويل بنكي','Bank transfer')],['L/C',t('اعتماد مستندي','Letter of credit')],['OTHER',t('نتفق في العرض','Agree in the offer')]] as const).map(([v,l])=>({label:l,on:draft.data.payment===v,go:()=>setOpt('payment',v)}))},
  ];
  // WhatsApp: the country code is chosen for the buyer (from the delivery country, else the
  // visitor's time zone), so they type only their local number; a leading 0 is dropped.
  const guessCode=()=>dialFor(draft.data.destination||'')||dialFor((()=>{try{return Intl.DateTimeFormat().resolvedOptions().timeZone}catch{return ''}})())||'+249';
  const typedPhone=normalizePhone(contact.phone).replace(/^00/,'+');
  const [phoneCode,phoneLocal]=typedPhone.startsWith('+')?splitDial(typedPhone):[guessCode(),contact.phone];
  const setPhone=(code:string,local:string)=>setContact(c=>({...c,phone:joinDial(code,normalizePhone(local))}));
  // Name, company, WhatsApp and an optional email: where the offer is sent. No code is needed to send.
  const contactProblem=buyerContactProblem(contact,{emailRequired:false})||(dialTooShort(typedPhone)?'أدخل رقم واتساب كاملًا.':'');
  const contactField=!contactProblem?'':/اسمك/.test(contactProblem)?'name':/الشركة/.test(contactProblem)?'company':/البريد/.test(contactProblem)?'email':'phone';
  const fieldError=(f:string)=>contactTried&&contactField===f?<p className="field-error" role="alert">{t(contactProblem,f==='name'?'Enter your name.':f==='company'?'Enter your company name.':f==='email'?'Check the email address.':'Enter your full WhatsApp number.')}</p>:null;
  const pressSend=()=>{if(contactProblem){setContactTried(true);requestAnimationFrame(()=>{const el=document.getElementById('contact-'+contactField) as HTMLInputElement|null;el?.scrollIntoView({block:'center',behavior:'smooth'});el?.focus({preventScroll:true});});return;}void save();};
  const contactFields=<><div className="composer-field-grid"><label key={'name'}>{t('الاسم','Name')}<DesignField><input id="contact-name" aria-invalid={contactTried&&contactField==='name'} disabled={saving} type={'text'} autoComplete="name" maxLength={254} value={contact.name} onChange={e=>setContact({...contact,name:e.target.value})}/></DesignField>{fieldError('name')}</label><label key={'company'}>{t('الشركة','Company')}<DesignField><input id="contact-company" aria-invalid={contactTried&&contactField==='company'} disabled={saving} type={'text'} autoComplete="organization" maxLength={254} value={contact.company} onChange={e=>setContact({...contact,company:e.target.value})}/></DesignField>{fieldError('company')}</label><label className="composer-phone">{t('رقم واتساب','WhatsApp number')}<span><select aria-label={t('رمز الدولة','Country code')} disabled={saving} value={phoneCode} onChange={e=>setPhone(e.target.value,phoneLocal.replace(/^\+/,''))}>{DIAL.map(([c,region,n])=><option key={c} value={c}>{c} {countryName(region,n,lang)}</option>)}<option value="">{t('بلد آخر','Another country')}</option></select><input id="contact-phone" aria-invalid={contactTried&&contactField==='phone'} disabled={saving} type="tel" inputMode="tel" dir="ltr" autoComplete="tel-national" maxLength={24} placeholder={t('رقم الهاتف','Phone number')} value={phoneLocal} onChange={e=>setPhone(phoneCode,e.target.value)}/></span>{fieldError('phone')}</label><label key={'email'}><span>{t('البريد الإلكتروني ','Email ')}<small>{t('(اختياري)','(optional)')}</small></span><DesignField><input id="contact-email" aria-invalid={contactTried&&contactField==='email'} disabled={saving} type={'email'} inputMode="email" dir="ltr" autoComplete="email" maxLength={254} value={contact.email} onChange={e=>setContact({...contact,email:e.target.value})}/></DesignField>{fieldError('email')}</label></div></>;
  const menuItems=siteMenu(lang);
  const canSend=hydrated&&!storageError&&ready&&!saving;
  return <main className="chat-ai customer-composer" dir={ar?'rtl':'ltr'} lang={lang}>
    {/* The home page's screen frame, so the conversation sits in the same device outline. */}
    <svg className="composer-frame" aria-hidden="true" preserveAspectRatio="none" viewBox="0 0 390 850"><defs><linearGradient id="composer-edge" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#8FA6D6"/><stop offset=".25" stopColor="#3D5185"/><stop offset=".5" stopColor="#051945"/><stop offset=".8" stopColor="#3D5185"/><stop offset="1" stopColor="#8FA6D6"/></linearGradient></defs><path d="M195 3 L386 14 L386 828 L374 847 L16 847 L4 828 L4 14 Z"/><path className="inner" d="M195 10 L379 21 L379 825 L370 840 L20 840 L11 825 L11 21 Z"/></svg>
    <header className="composer-top">
      <a href={menuItems[0].href} className="composer-brand" aria-label={t('سبتليون — الرئيسية','Septlion — Home')}><SeptlionWordmark/></a>
      <div className="composer-top-actions"><button type="button" className={'top-menu-btn'+(menu?' open':'')} aria-haspopup="menu" aria-expanded={menu} aria-controls="top-menu" aria-label={t('القائمة','Menu')} onClick={()=>setMenu(m=>!m)}><i/><i/><i/></button></div>
    </header>{menu&&<><div className="top-menu-scrim" onClick={()=>setMenu(false)}/><nav className="top-menu" id="top-menu" aria-label={t('القائمة','Menu')}><div className="tm-head"><SeptlionWordmark/><div className="tm-head-end">{LANGUAGES.filter(([l])=>l!==lang).map(([l,short,name])=><button key={l} type="button" className="tm-lang" lang={l} aria-label={name} onClick={()=>{setMenu(false);setLang(l);try{sessionStorage.setItem('septlion_lang',l);const u=new URL(location.href);if(u.searchParams.has('lang')){u.searchParams.set('lang',l);history.replaceState(history.state,'',u)}}catch{}}}>{short}</button>)}<button type="button" className="tm-close" aria-label={t('إغلاق','Close')} onClick={()=>setMenu(false)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div></div><div className="tm-list" role="menu"><button type="button" role="menuitem" disabled={saving} onClick={()=>{setMenu(false);reset();}}><span className="tm-ic"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></span><span className="tm-tx"><b>{t('طلب جديد','New request')}</b></span></button>{menuItems.map(m=><a key={m.href} role="menuitem" href={m.href}><span className="tm-ic"><svg viewBox="0 0 24 24" aria-hidden="true"><path d={m.icon}/></svg></span><span className="tm-tx"><b>{m.label}</b></span></a>)}</div></nav></>}
    <section className={'chat-stage '+(draft.messages.length?'has-chat':'')} aria-labelledby="composer-title">
      {!reviewOnly&&!storageError&&draft.messages.length>0?<ol className="composer-progress" aria-label={t('تقدم الطلب','Request progress')}>{(['product','quantity','destination','incoterm'] as const).map((k,n)=><li key={k} className={draft.data[k]||(k==='incoterm'&&draft.unknown?.includes('incoterm'))?'done':undefined} data-step={t('الخطوة ','Step ')+(n+1)+t(' من 4 · ',' of 4 · ')+({product:t('المنتج','Product'),quantity:t('الكمية','Quantity'),destination:t('الوجهة','Destination'),incoterm:t('الشحن','Shipping')})[k]}><i aria-hidden="true">{draft.data[k]||(k==='incoterm'&&draft.unknown?.includes('incoterm'))?'✓':''}</i>{({product:t('المنتج','Product'),quantity:t('الكمية','Quantity'),destination:t('الوجهة','Destination'),incoterm:t('الشحن','Shipping')})[k]}{!draft.data[k]&&<span className="sr-only">{t(' (لم يُحدد)',' (missing)')}</span>}</li>)}</ol>:<div className="composer-status"><span>{reviewOnly?(t('مراجعة الطلب','Request review')):(t('طلب التوريد','Supply request'))}</span><i aria-hidden="true"/><span>{storageError?(t('تعذر حفظ المسودة على هذا الجهاز','Draft storage unavailable')):(t('مسودتك محفوظة','Draft saved'))}</span></div>}
      {undo&&<p className="composer-undo" role="status">{t('بدأت طلبًا جديدًا.','New request started.')} <DesignButton onClick={()=>{setDraft(undo);setUndo(null);}}>{t('استعادة الطلب السابق','Restore previous request')}</DesignButton></p>}
      {reviewOnly&&!draft.composerVisited&&hydrated?<div className="empty-state"><h1>{t('اكتب طلبك أولًا','Write your request first')}</h1><p>{t('أخبرنا بما تحتاجه، ثم راجعه هنا قبل الإرسال.','Tell us what you need, then review it here before sending.')}</p><DesignLink className="primary-link" href="/require">{t('اكتب طلبك','Write a request')}</DesignLink></div>:<div className="intent-canvas"><div className="chat-thread">
        <div className={"chat-welcome"+(draft.messages.length&&!reviewOnly?" sr-only":"")}><h1 id="composer-title">{reviewOnly?(t('مراجعة طلب التوريد','Review your request')):draft.reorder?(t('مراجعة إعادة الطلب','Review reorder')):draft.feed?(t('نكمل طلبك من هنا','Continue your request')):(t('ماذا تحتاج؟','What do you need?'))}</h1><p>{t('أخبرنا باحتياجك، ثم راجع تفاصيله قبل إرساله لإعداد عرض سبتليون.','Describe your need, then review the details before requesting a Septlion offer.')}</p></div>
        {draft.reorder&&<p className={draft.reorder.testOnly?'test-notice':'workspace-muted'}>{draft.reorder.testOnly?'TEST — إعادة طلب لمحاكاة غير تجارية. ':''}{t('ستحتفظ هذه الإعادة بالتكوين المعتمد مع إمكانية تعديل الكمية. السعر والتوفر وموعد الشحن تُراجع في عرض جديد.','This reorder preserves the approved configuration. You can change the quantity. Price, availability and shipping date will be checked in a new offer.')}</p>}
        {draft.feed&&<div className="feed-context-card"><div><small>{t('منتج اخترته من اكتشف','Selected in Discover')}{draft.feed.buyer.company ? ' · '+draft.feed.buyer.company : ''}</small><b>{draft.feed.product.name}</b>{draft.feed.containerSize&&<small>{t('مقاس الحاوية المفضل: ','Preferred container size: ')}{draft.feed.containerSize} {t('قدم','ft')}</small>}</div><span>{t('معلومات اختيارك مرفقة، والتعديلات أدناه هي تفاصيل الطلب الذي سيُرسل.','Your selection is attached. The edited details below will be sent.')}</span></div>}
        {!reviewOnly&&<div className="composer-conversation" role="log" aria-label={t('محادثة الطلب','Request conversation')}>
          {draft.feed&&!draft.messages.length&&missing.length>0&&<div className="chat-msg assistant"><div>{requirementQuestion(missing[0],lang,draft.feed)}</div></div>}
          {draft.messages.map((message,i)=>i===askAfter?null:thinking&&i===draft.messages.length-1&&message.role==='assistant'?<div key={i} className="chat-msg assistant thinking" aria-label={t('سبتليون يفكّر…','Septlion is thinking…')}><div><SeptlionThinking size={34}/></div></div>:<div key={i} className={'chat-msg '+message.role}><div>{message.role==='assistant'?turnParts(show(message.text)).map((t,j,a)=><p key={j} className={i===lastIx&&waiting&&j===a.length-1?'ask':'ack'}>{t}</p>):show(message.text)}</div></div>)}
        </div>}
        {askAfter<0&&chipRow.length>0&&<div className="composer-quick composer-quick-solo" role="group" aria-label={t('اختر إجابة','Choose an answer')}>{chipRow.map(c=><button key={c.t} type="button" className={c.soft?'is-soft':undefined} disabled={saving||thinking||!!draft.savedRequirementId} onClick={c.go}><b dir="auto">{show(c.t)}</b></button>)}</div>}
        <span className="sr-only" aria-live="polite">{show(lastReply||'')}</span>
        {choices.length>0&&<div className="composer-choices" role="group" aria-label={t('اختر النوع','Choose the type')}><small>{t('لدينا ','')+choices.length+t(' أنواع، اختر ما يناسبك',' types available, choose one')}</small>{choices.map(p=><button key={p.id} type="button" disabled={saving||!!draft.savedRequirementId} onClick={()=>pick(p.name)}>{p.image?<img src={p.image} alt="" loading="lazy"/>:<span className="ph" aria-hidden="true"><SeptlionSymbol/></span>}<span><b>{show(p.name)}</b>{p.description&&<em>{show(productKind(p.description))}</em>}</span><i aria-hidden="true">‹</i></button>)}</div>}
        {shown.map(p=>{const facts=factsOf(p);return <article key={p.id} className="composer-product" aria-label={show(p.name)}><header><h2>{show(p.name)}</h2><span className="composer-price"><small>{t('السعر','Price')}</small><b>{t('حسب العرض','In the quotation')}</b></span></header>{p.description&&<p>{show(productKind(p.description))}</p>}{packsOf(p).length>0&&<div className="composer-packs" role="group" aria-label={t('التعبئة','Pack size')}><small>{t('التعبئة','Pack size')}</small>{packsOf(p).map(x=><button key={x} type="button" aria-pressed={(skuFor(p)?.specifications?.packing||skuFor(p)?.name)===x} disabled={saving||!!draft.savedRequirementId} onClick={()=>pickPack(x,p.name)}>{show(x)}</button>)}</div>}{facts.length>0&&<ul>{facts.map(f=><li key={f.ic+f.v} className={f.wide?'wide':undefined}><svg viewBox="0 0 24 24" aria-hidden="true" dangerouslySetInnerHTML={{__html:ICONS[f.ic]}}/><span dir="auto">{f.v}</span></li>)}</ul>}{imageOf(p)&&<div className="composer-product-photo"><img src={imageOf(p)} alt={p.name} loading="lazy"/></div>}</article>})}
        {askAfter>=0&&<div className="chat-msg assistant composer-ask" role="status"><div>{turnParts(show(draft.messages[askAfter].text)).map((t,j,a)=><p key={j} className={j===a.length-1?'ask':'ack'}>{t}</p>)}{chipRow.length>0&&<span className="composer-quick" role="group" aria-label={t('اختر إجابة','Choose an answer')}>{chipRow.map(c=><button key={c.t} type="button" className={c.soft?'is-soft':undefined} disabled={saving||thinking||!!draft.savedRequirementId} onClick={c.go}><b dir="auto">{show(c.t)}</b></button>)}</span>}</div></div>}
        {hydrated&&!reviewOnly&&!draft.reorder&&((ready&&(!next||!draft.messages.length))||wrap)&&!draft.savedRequirementId&&!storageError&&<section className="composer-contact" aria-labelledby="contact-title"><div className="composer-summary"><div className="cs-head"><b>{t('ملخص طلبك','Your request')}</b></div><p className="cs-lead">{t('تحقّق من التفاصيل قبل الإرسال.','Check the details before sending.')}</p><dl>{(['product','application','quantity','destination'] as RequirementField[]).filter(k=>draft.data[k]||k!=='application').map(k=><div key={k} className={draft.data[k]||k==='quantity'&&quantityOpen(draft)?undefined:'is-open'}><dt>{k==='destination'&&inland?(t('الوجهة النهائية','Final destination')):labels[lang][k]}</dt><dd><bdi>{draft.data[k]?show(displayRequirementValue(k,draft.data[k]||'',lang)):k==='quantity'&&quantityOpen(draft)?t('نتفق عليها معك في العرض','To agree with you in the offer'):t('مطلوب للإرسال','Needed to send')}</bdi></dd></div>)}{inland&&<div key="port"><dt>{t('ميناء التسعير','Pricing port')}</dt><dd>{inland}</dd></div>}{draft.data.packing&&<div key="packing"><dt>{labels[lang].packing}</dt><dd><bdi>{show(displayRequirementValue('packing',draft.data.packing,lang))}</bdi></dd></div>}<div key="incoterm"><dt>{t('شرط الشحن','Trade term')}</dt><dd>{draft.data.incoterm||(t('CIF وFOB (سعران)','CIF and FOB (two prices)'))}</dd></div><div key="payment"><dt>{labels[lang].payment}</dt><dd className={draft.data.payment&&draft.data.payment!=='OTHER'?undefined:'is-est'}>{draft.data.payment==='T/T'?(t('تحويل بنكي','Bank transfer')):draft.data.payment==='L/C'?(t('اعتماد مستندي','Letter of credit')):(t('تُحدَّد في العرض','Set in the offer'))}</dd></div>{standardContainer(draft.data)&&<div key="container" className="cs-est"><dt>{t('الحاوية (تقدير مبدئي)','Container (estimate)')}</dt><dd>{ar?(approxContainers(draft.data)?'نحو '+approxContainers(draft.data)+' حاوية 20 قدمًا، يؤكده العرض':'20 قدمًا، يؤكدها العرض'):fr?(approxContainers(draft.data)?'Environ '+approxContainers(draft.data)+' × 20 pieds, confirmé dans l’offre':'20 pieds, confirmé dans l’offre'):(approxContainers(draft.data)?'About '+approxContainers(draft.data)+' × 20 ft, confirmed in the offer':'20 ft, confirmed in the offer')}</dd></div>}</dl>
          {/* Optional choices: what the buyer does not tap is sent as not decided, never as their choice. */}
          {showOpts&&<div className="cs-opts">{optionGroups.map(g=><div key={g.key} className="cs-opt" role="group" aria-label={g.label}><span>{g.label}<small>{g.status}</small></span><div className="composer-quick">{g.options.map(o=><button key={o.label} type="button" aria-pressed={o.on} className={o.on?'is-on':undefined} disabled={saving} onClick={o.go}><b dir="auto">{o.label}</b></button>)}</div></div>)}</div>}
          <div className="cs-actions"><button type="button" className="cs-edit" aria-expanded={showOpts} onClick={()=>setShowOpts(v=>!v)}>{t('تعديل الشروط','Edit terms')}</button><DesignLink className="cs-edit" href="/review">{t('أعدّل التفاصيل','Edit details')}</DesignLink><button type="button" className="cs-edit cs-more" onClick={()=>box.current?.focus()}>{t('أضيف تفاصيل','Add details')}</button></div></div><h2 id="contact-title">{t('أين نرسل لك العرض؟','Where should we send your offer?')}</h2>{contactFields}<p className="cs-note cs-time">{t('يراجع الفريق طلبك ويتواصل معك.','Our team reviews your request and contacts you.')}</p><p className="cs-note">{t('لا نطلب أي دفعة قبل فاتورة مبدئية (Proforma) موقّعة.','We never ask for payment before a signed proforma invoice.')}</p><p className="cs-note"><a href={ar?'/privacy/':'/privacy/'+lang+'/'} target="_blank" rel="noopener">{t('كيف نستخدم بياناتك','How we use your details')}</a></p><DesignButton className="primary-link composer-next" disabled={!canSend} onClick={pressSend}>{saving?(t('جارٍ الإرسال…','Sending…')):(t('أرسل الطلب','Send request'))}</DesignButton>{saveError&&<p className="workspace-error" role="alert">{saveError}</p>}</section>}
        {/* Back from the request page: say it was sent, and offer the two ways on. */}
        {hydrated&&!reviewOnly&&draft.savedRequirementId&&<section className="composer-contact composer-sent" role="status"><h2>{t('أُرسل طلبك','Your request was sent')}</h2><p className="cs-note">{t('يراجع الفريق طلبك ويتواصل معك.','Our team reviews your request and contacts you.')}</p><DesignLink className="primary-link composer-next" href={'/request?id='+encodeURIComponent(draft.savedRequirementId)}>{t('فتح الطلب','Open the request')}</DesignLink><DesignButton className="secondary-link" onClick={reset}>{t('طلب جديد','New request')}</DesignButton></section>}
        {hydrated&&Object.keys(draft.data).length>0&&!reviewOnly&&(draft.reorder||storageError)&&(storageError?<p role="alert" className="workspace-error">{t('تعذر حفظ المسودة؛ لا تنتقل قبل حل مشكلة التخزين.','Could not save your draft; resolve storage before continuing.')}</p>:<DesignLink className={'primary-link composer-next'+(missing.length?' is-soft':'')} href="/review">{t('مراجعة التفاصيل وإرسال الطلب','Review details and send request')}</DesignLink>)}
        {hydrated&&Object.keys(draft.data).length>0&&reviewOnly&&<section className="composer-review layer-4" aria-labelledby="review-title"><DesignLayers sheen/><div className="card-content">
          <div className="composer-review-head"><div><small>{t('تفاصيل الطلب','REQUEST DETAILS')}</small><h2 id="review-title">{t('راجع ما سنرسله','Review what we will send')}</h2></div><span>{ready?(t('الأساسيات مكتملة','Essentials complete')):(missing.length+t(' معلومات متبقية',' details remaining'))}</span></div>
          <p>{draft.reorder?(ar?'يمكنك تعديل الكمية بوحدة '+draft.reorder.unit+'. لبقية التغييرات، ابدأ طلبًا جديدًا.':fr?'Changez la quantité en '+draft.reorder.unit+'. Pour un autre changement, commencez une nouvelle demande.':'Change the quantity in '+draft.reorder.unit+'. Start a new request for other changes.'):(t('يمكنك تعديل أي حقل مباشرة. التعبئة غير المحددة تبقى للمناقشة، ولا نعتمد مواصفة نيابةً عنك.','Edit any field directly. Unconfirmed packing remains to be agreed with you.'))}</p>
          <div className="composer-field-grid">{requirementFields.filter(k=>k!=='application'||(!draft.reorder&&/flour|دقيق/i.test(draft.data.product||''))).map(field=><label key={field}><span>{labels[lang][field]}{missing.includes(field)&&<small>{t(' مطلوب',' required')}</small>}</span>{!draft.reorder&&(field==='incoterm'||field==='payment')?<DesignField><select disabled={saving||!!draft.savedRequirementId} value={draft.data[field]||''} onChange={e=>edit(field,e.target.value)}><option value="">{t('اختر','Choose')}</option>{(field==='incoterm'?[['CIF','CIF'],['CFR','CFR'],['FOB','FOB']]:[['L/C',t('L/C — اعتماد مستندي','L/C')],['T/T',t('T/T — تحويل بنكي','T/T')],['OTHER',t('تُناقش في العرض','Discuss in the offer')]]).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></DesignField>:<DesignField><input disabled={saving||!!draft.savedRequirementId||!!draft.reorder&&field!=='quantity'} value={draft.data[field]||''} onChange={e=>edit(field,e.target.value)} onBlur={e=>{const q=field==='quantity'&&!draft.reorder&&!quantityDetails(e.target.value)&&extractRequirement(e.target.value).quantity;if(q)edit(field,q)}} placeholder={field==='quantity'?(t('مثل: 5 حاويات أو 40 طنًا','e.g. 5 containers or 40 tonnes')):field==='packing'?(t('مثل: 50 كجم أو نحددها معك','e.g. 50 kg or agree with Septlion')):''} maxLength={2000} autoComplete="off"/></DesignField>}{!draft.reorder&&field==='quantity'&&!!draft.data.quantity?.trim()&&!quantityDetails(draft.data.quantity)&&<p className="field-error" role="alert">{t('أضف الوحدة، مثل 5 حاويات أو 40 طنًا.','Add the unit, such as 5 containers or 40 tonnes.')}</p>}</label>)}</div>
          {!draft.reorder&&<label className="composer-notes"><span>{t('ملاحظات المواصفة والتوريد — اختياري','Specification and supply notes — optional')}</span><DesignField multiline><textarea disabled={saving||!!draft.savedRequirementId} value={draft.notes} onChange={e=>setDraft(d=>({...d,notes:e.target.value}))} maxLength={8000} rows={3} placeholder={t('أضف متطلبات الجودة أو التعبئة أو أي تفصيل مهم لعرضك…','Add quality, packaging or other requirements for your offer…')}/></DesignField></label>}
          {!draft.reorder&&<SupplyPlanEditor plan={draft.supplyPlan||null} onChange={supplyPlan=>setDraft(d=>({...d,supplyPlan}))} unit={quantityDetails(draft.data.quantity)?.unit||'FCL'} disabled={saving||!!draft.savedRequirementId} lang={lang}/>}
          {planError&&<p className="workspace-error" role="alert">{ar?planError:pageTranslator(lang)(planError)}</p>}
          {!draft.reorder&&!draft.savedRequirementId&&<section aria-label={t('بيانات التواصل','Contact details')}><h3>{t('بيانات التواصل','Contact details')}</h3>{contactFields}</section>}
          {draft.savedRequirementId?<DesignLink className="primary-link" href={'/request?id='+encodeURIComponent(draft.savedRequirementId)}>{t('فتح الطلب الذي أُرسل','Open submitted request')}</DesignLink>:<div className="composer-review-actions"><p>{ready?(t('الإرسال يطلب إعداد عرض؛ تثبيت الشروط يتم عند قبول العرض لاحقًا.','Sending requests an offer. Terms are locked when you accept the offer later.')):missing.length?requirementQuestion(missing[0],lang,draft.feed):ar?planError:pageTranslator(lang)(planError)}</p>{reviewOnly?<DesignButton className="primary-link" disabled={!hydrated||storageError||!ready||saving} onClick={()=>draft.reorder?void save():pressSend()}>{saving?(t('جارٍ الإرسال…','Sending…')):(t('إرسال الطلب لإعداد العرض','Request a Septlion offer'))}</DesignButton>:<DesignLink className="primary-link" href="/review">{t('متابعة إلى مراجعة الطلب','Continue to request review')}</DesignLink>}</div>}
          {saveError&&<p className="workspace-error" role="alert">{saveError}</p>}
        </div></section>}
        <div ref={end} className="chat-end"/>
      </div></div>}
      {!reviewOnly&&!draft.savedRequirementId&&<form className={'chat-composer-wrap'+(!draft.reorder&&((ready&&(!next||!draft.messages.length))||wrap)?' is-resting':'')} onSubmit={submit}><div className="chat-composer"><DesignField multiline><textarea aria-label={t('احتياجك أو إجابتك','Your requirement or answer')} ref={box} rows={1} disabled={!hydrated||saving||!!draft.savedRequirementId} value={draft.input} onChange={e=>setDraft(d=>({...d,input:e.target.value}))} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();submit();}}} maxLength={4000} placeholder={draft.feed?(t('أجب عن السؤال أو اكتب التعديل المطلوب…','Answer the question or describe a change…')):askAfter>=0&&missing.length?answerHint:(t('اكتب ما تحتاجه…','Describe your requirement…'))}/></DesignField><div className="chat-tools"><span className="trade-capability">{t('سؤال واحد في كل مرة · ويمكنك تعديل الملخص','One question at a time · editable summary')}</span><DesignButton type="submit" className="chat-send" disabled={!hydrated||thinking||!draft.input.trim()||saving||!!draft.savedRequirementId} aria-label={t('إضافة إلى الطلب','Add to requirement')}>↑</DesignButton></div></div>{!draft.messages.length&&!draft.feed&&!draft.reorder&&<div className="chat-starters" aria-label={t('أمثلة جاهزة','Examples')}>{(ar?['5 حاويات دقيق مخابز إلى بورتسودان','دقيق زولانا خبازو بتعبئة 50 كجم','عرض سعر لحاوية دقيق واحدة']:fr?['5 conteneurs de farine boulangère vers Dakar','Farine boulangère ZOLLANA, sacs de 50 kg','Le prix d’un conteneur de farine']:['5 containers of bakery flour to Mombasa','ZOLLANA bakery flour, 50 kg bags','A price for one container of flour']).map(t=><button type="button" key={t} disabled={!hydrated||saving} onClick={()=>{setDraft(d=>({...d,input:t}));requestAnimationFrame(()=>box.current?.focus());}}>{t}</button>)}</div>}</form>}
      {reviewOnly&&draft.composerVisited&&<DesignLink className="secondary-link" href="/require">{t('العودة إلى محرّر الطلب','Back to Composer')}</DesignLink>}
    </section>
    <footer className="chat-foot">{t('سبتليون · من احتياجك إلى التوريد','SEPTLION · From demand to trade.')}</footer>
  </main>;
}
