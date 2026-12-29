import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { normalizeOffer, sameJson } from "./offer-input.ts";
import { handleLifecycle } from "./lifecycle-api.ts";
import { handleCatalog } from "./catalog-api.ts";
import { verifiedBuyerContact } from "./phone-input.ts";
// What a buyer receives is listed field by field, so a new internal column can never reach them by default.
const pick = (row: any, fields: string[]) => row && Object.fromEntries(fields.filter(k => k in row).map(k => [k, row[k]]));
// The supplier reference, the issue key and the staff member behind an offer are for the team only.
const buyerRevision = (revision: any) => revision && { ...pick(revision, ["id", "revisionNo", "issuedAt"]), snapshot: pick(revision.snapshot || {}, ["product", "testOnly", "items", "terms"]) };
const REQUIREMENT_FIELDS = ["id", "product", "market", "packing", "quantity", "unit", "containerCount", "incoterm", "deliveryPort", "deliveryCountry", "paymentPreference", "status", "createdAt"];
// Scores, guesses, the source of the lead and internal notes on a requirement stay with the team.
const buyerRequirement = (row: any) => ({ ...pick(row, REQUIREMENT_FIELDS), knownFacts: pick(row.knownFacts || {}, ["supplyPlan", "fieldStatus"]) });
const OFFER_FIELDS = ["id", "requirementId", "rfqId", "status", "currentRevision", "currency", "validUntil", "createdAt", "updatedAt"];
// An offer the team is still preparing does not exist yet for the buyer.
const issued = (offer: any) => offer && offer.status !== "DRAFT" ? offer : null;
const allowedOrigins=new Set(["https://septlion.com","https://www.septlion.com"]);
// This fallback is scoped to the isolated staging project, never production.
if(Deno.env.get("SUPABASE_URL")==="https://vludcbongjozfvpysnuh.supabase.co")allowedOrigins.add("https://septlion-command-staging.moaztepia.chatgpt.site");
for(const value of (Deno.env.get("SEPTLION_ALLOWED_ORIGINS")||"").split(",")){try{const u=new URL(value.trim());if(u.protocol==="https:"&&u.origin===value.trim())allowedOrigins.add(u.origin)}catch{}}
const corsFor=(req:Request)=>{const origin=req.headers.get("Origin")||"";return{"Access-Control-Allow-Origin":allowedOrigins.has(origin)?origin:"https://septlion.com","Vary":"Origin","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST,OPTIONS","Content-Type":"application/json"}};
const numberFrom=(v:unknown)=>{const m=String(v||"").match(/\d+(?:[.,]\d+)?/);return m?Number(m[0].replace(",",".")):null};
const sha256=async(v:string)=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(v)))).map(n=>n.toString(16).padStart(2,"0")).join("");
const LINK_TOKEN=/^[A-Za-z0-9_-]{43}$/,LINK_GONE="هذا الرابط لم يعد متاحًا. اطلب من فريقنا رابطًا جديدًا.";
const ACTIONS=new Set(["me","profile.get","profile.update","requirements.list","requirements.get","requirements.create","offers.list","offers.get","offers.issue","offers.revise","offers.withdraw","offers.link","offers.claim","offers.document","offers.accept","operator.dashboard","operator.queue","operator.rfq","operator.visits","operator.transaction","supply.add","outbox.retry","analytics.snapshot","notifications.list","notifications.read","transactions.get","transactions.list","transactions.advance","transactions.cancel","batches.change","receipt.accept","claims.open","claims.resolve","reorder.create","documents.prepare","documents.complete","documents.list","documents.download","catalog.list","catalog.save","catalog.publish","catalog.archive","sectors.list","sectors.save"]);
// What an offer document shows: the team sees the whole version, a buyer or a link holder only the buyer's fields.
async function offerDocument(db:any,offer:any,full:boolean){
 const [{data:revision,error:ve},{data:rfq,error:re},{data:buyer,error:be}]=await Promise.all([
  db.from("SeptlionOfferRevision").select("revisionNo,snapshot,snapshotHash,issuedAt").eq("offerId",offer.id).eq("revisionNo",offer.currentRevision).single(),
  db.from("RFQ").select("reference").eq("id",offer.rfqId).single(),
  db.from("Organization").select("name,legalName,country").eq("id",offer.buyerOrgId).single()
 ]);
 if(ve||re||be)return null;
 return{offer:full?offer:pick(offer,OFFER_FIELDS),revision:full?revision:buyerRevision(revision),rfq,buyer};
}
const OFFER_ROW="id,requirementId,rfqId,buyerOrgId,operatorOrgId,status,currentRevision,currency,validUntil";
Deno.serve(async(req)=>{
 const cors=corsFor(req);
 const out=(b:unknown,s=200)=>new Response(JSON.stringify(b),{status:s,headers:cors});
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 if(req.method!=="POST")return out({error:"Method not allowed"},405);
 let body:Record<string,any>;try{if(Number(req.headers.get("Content-Length"))>65536)return out({error:"Request too large"},413);const raw=await req.text();if(new TextEncoder().encode(raw).length>65536)return out({error:"Request too large"},413);body=JSON.parse(raw);if(!body||typeof body!=="object"||Array.isArray(body))return out({error:"Invalid JSON object"},400);}catch{return out({error:"Invalid JSON"},400);}
 try{
 const url=Deno.env.get("SUPABASE_URL")!,keys=JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")||"{}"),secret=keys.default||Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");if(!secret)return out({error:"Server configuration unavailable"},500);
 const admin=createClient(url,secret,{auth:{persistSession:false}}),db=admin.schema("core"),token=(req.headers.get("Authorization")||"").replace(/^Bearer\s+/i,"");
 if(body.action==="catalog.public"){
  const {data,error}=await db.from("Product").select("id,name,description,sector:Sector(id,name),skus:SKU(id,name,unit,minimumOrderQty,specifications,media:Media(url,type,sortOrder))").eq("organizationId","septlion-operator").eq("status","ACTIVE").eq("visibility","PUBLIC").order("name").limit(100);
  return error?out({error:"تعذر تحميل الكتالوج"},503):out({items:data||[]});
 }
 // The private link sent on WhatsApp: it shows one offer and nothing else, and never signs anyone in.
 if(body.action==="offers.open"){
  const ip=(req.headers.get("cf-connecting-ip")||req.headers.get("x-forwarded-for")||"unknown").split(",")[0].trim();
  const {data:allowed,error:limitError}=await db.rpc("check_edge_rate_limit",{p_user_id:"ip:"+(await sha256(ip+"|"+secret)).slice(0,32),p_action:"offers.open",p_limit:20});
  if(limitError)return out({error:"تعذر فتح العرض. حاول مجددًا."},503);if(!allowed)return out({error:"محاولات كثيرة. انتظر دقيقة ثم أعد المحاولة."},429);
  if(!LINK_TOKEN.test(String(body.token||"")))return out({error:LINK_GONE},404);
  const {data:offerId,error}=await db.rpc("open_offer_link",{p_token_hash:await sha256(String(body.token))});
  if(error)return out({error:"تعذر فتح العرض. حاول مجددًا."},503);if(!offerId)return out({error:LINK_GONE},404);
  const {data:offer}=await db.from("SeptlionOffer").select(OFFER_ROW).eq("id",offerId).maybeSingle();
  const doc=offer&&await offerDocument(db,offer,false);if(!doc)return out({error:"تعذر فتح العرض. حاول مجددًا."},503);
  return out({offer:pick(doc.offer,["id","status","currentRevision","currency","validUntil"]),revision:pick(doc.revision,["revisionNo","issuedAt","snapshot"]),rfq:doc.rfq,buyer:pick(doc.buyer,["name","legalName"])});
 }
 // A fault in the Auth service is not a rejected session: answering 401 would sign the person out.
 if(!token)return out({error:"Authentication required"},401);const {data:{user},error:ae}=await admin.auth.getUser(token);if(ae&&(ae.name==="AuthRetryableFetchError"||Number(ae.status)>=500))return out({error:"خدمة الدخول غير متاحة مؤقتًا. حاول بعد قليل."},503);if(ae||!user)return out({error:"Invalid session"},401);
 if(!ACTIONS.has(String(body.action||"me")))return out({error:"Unsupported action"},400);
 const now=new Date().toISOString();
 const {data:identity,error:identityError}=await db.rpc("provision_trade_identity",{p_user_id:user.id,p_email:user.email||null});
 if(identityError)return out({error:identityError.message?.includes("access_denied")?"الحساب غير نشط":"تعذر تجهيز هوية الطلب. حاول مجددًا."},identityError.message?.includes("access_denied")?403:503);
 const profile=identity?.user,membership=identity?.membership;
 if(!profile?.id||!membership?.organizationId)return out({error:"تعذر قراءة هوية الطلب"},503);
 const {data:op,error:opError}=await db.from("Membership").select("role").eq("userId",user.id).eq("organizationId","septlion-operator").in("role",["SALES","ADMIN"]).limit(1).maybeSingle();
 if(opError)return out({error:"تعذر التحقق من صلاحيات العمليات"},500);
 const {data:buyerOrg,error:orgError}=await db.from("Organization").select("status").eq("id",membership.organizationId).maybeSingle();if(orgError)return out({error:"تعذر التحقق من المؤسسة"},500);if(!buyerOrg||buyerOrg.status!=="ACTIVE")return out({error:"المؤسسة غير نشطة"},403);
 const {data:operatorOrg}=op?await db.from("Organization").select("status").eq("id","septlion-operator").maybeSingle():{data:null};
 const operatorMembership=op&&operatorOrg?.status==="ACTIVE"?op:null;
 const action=String(body.action||"me");
 const mutations=new Set(["requirements.create","offers.issue","offers.revise","offers.withdraw","offers.link","offers.claim","transactions.cancel","offers.accept","transactions.advance","receipt.accept","claims.open","claims.resolve","documents.prepare","documents.complete","batches.change","profile.update","reorder.create","supply.add","outbox.retry","catalog.save","catalog.publish","catalog.archive","sectors.save"]);const {data:allowed,error:rateError}=await db.rpc("check_edge_rate_limit",{p_user_id:user.id,p_action:action,p_limit:mutations.has(action)?20:120});if(rateError)return out({error:"Rate limit check failed"},500);if(!allowed)return out({error:"Too many requests"},429);
 const catalogResult=await handleCatalog(action,body,{db,userId:user.id,role:operatorMembership?.role||null,out});if(catalogResult)return catalogResult;
 const handled=await handleLifecycle(action,body,{db,admin,userId:user.id,buyerOrgId:membership.organizationId,operator:Boolean(operatorMembership),confirmed:Boolean(user.email_confirmed_at||user.phone_confirmed_at),out});if(handled)return handled;
 if(action==="me")return out({user:profile,membership,isOperator:Boolean(operatorMembership),operatorRole:operatorMembership?.role||null});
 if(action==='profile.get'){
  const {data:p,error:e}=await db.from('BuyerProfile').select('canonicalName,country,website').eq('organizationId',membership.organizationId).maybeSingle();if(e)return out({error:'تعذر تحميل الملف التجاري.'},503);
  const {data:contact,error:ce}=await db.from('BuyerContact').select('name,company,whatsapp,email,whatsappReachability').eq('id','account:'+user.id).maybeSingle();if(ce)return out({error:'تعذر تحميل بيانات التواصل.'},503);
  const verified=!!(user.phone_confirmed_at&&user.phone&&contact?.whatsapp?.replace(/[^0-9]/g,'')===user.phone.replace(/[^0-9]/g,''));
  return out({name:contact?.name||profile.firstName||'',company:p?.canonicalName||contact?.company||'',country:p?.country||'',website:p?.website||'',whatsapp:contact?.whatsapp||'',email:contact?.email||'',whatsappVerified:verified,isOperator:Boolean(operatorMembership)});
 }
 if(action==='profile.update'){
  const i=body.input||{};const r=await db.rpc('save_buyer_account_profile',{p_org_id:membership.organizationId,p_user_id:user.id,p_input:i});return r.error?out({error:'راجع الاسم والشركة ورقم واتساب والبريد الاختياري.'},400):out({saved:true});
 }
 const offerChangeError=(e:{message:string})=>e.message.includes("revision_changed")?out({error:"تغيرت نسخة العرض. حدّث الصفحة ثم أعد المحاولة."},409):e.message.includes("offer_not_revisable")?out({error:"قُبل هذا العرض، فلا يمكن تعديله أو سحبه."},409):e.message.includes("offer_expired")?out({error:"اختر تاريخ صلاحية في المستقبل."},400):out({error:"تعذر حفظ تغيير العرض. حاول مجددًا."},500);
 // The short reference the customer was given, instead of the long internal id.
 const withReferences=async(rows:any[])=>{if(!rows.length)return rows;const {data:rfqs}=await db.from("RFQ").select("requirementId,reference").in("requirementId",rows.map(r=>r.id));const byId=new Map((rfqs||[]).map((r:any)=>[r.requirementId,r.reference]));return rows.map(r=>({...r,reference:byId.get(r.id)||null}));};
 // Where each request stands now: its deal, else its offer, else nothing yet.
 const withStages=async(rows:any[])=>{if(!rows.length)return rows;const ids=rows.map(r=>r.id);const {data:offers}=await db.from("SeptlionOffer").select("id,requirementId,status,validUntil").in("requirementId",ids);const shown=(offers||[]).filter((o:any)=>["ISSUED","REVISED","ACCEPTED"].includes(o.status));
  const {data:locks}=shown.length?await db.from("CommercialLock").select("id,offerId").in("offerId",shown.map((o:any)=>o.id)):{data:[]};const {data:txs}=locks?.length?await db.from("TradeTransaction").select("commercialLockId,status").in("commercialLockId",locks.map((l:any)=>l.id)):{data:[]};
  return rows.map(r=>{const o=shown.find((x:any)=>x.requirementId===r.id),l=o&&(locks||[]).find((x:any)=>x.offerId===o.id),t=l&&(txs||[]).find((x:any)=>x.commercialLockId===l.id);return{...r,stage:t?t.status:o?(o.status!=="ACCEPTED"&&o.validUntil&&Date.parse(o.validUntil+(/[zZ+]/.test(o.validUntil)?"":"Z"))<=Date.now()?"OFFER_EXPIRED":"QUOTED"):null};});};
 if(action==="requirements.list"){const {data,error}=await db.from("QualifiedRequirement").select("id,product,packing,quantity,unit,containerCount,incoterm,deliveryPort,deliveryCountry,paymentPreference,status,createdAt").eq("organizationId",membership.organizationId).order("createdAt",{ascending:false}).limit(100);return error?out({error:"تعذر تحميل الطلبات. حاول مجددًا."},500):out({items:await withStages(await withReferences(data||[]))});}
 if(action==="requirements.get"){const id=String(body.id||"");const {data,error}=await db.from("QualifiedRequirement").select("*").eq("id",id).eq("organizationId",membership.organizationId).maybeSingle();if(error)return out({error:"تعذر فتح الطلب. حاول مجددًا."},500);if(!data)return out({error:"لم نجد هذا الطلب في حسابك."},404);const {data:rfq}=await db.from("RFQ").select("id,reference,status").eq("requirementId",id).maybeSingle();let offer=null,transaction=null;if(rfq){const o=await db.from("SeptlionOffer").select("id,status,currency,validUntil,currentRevision").eq("rfqId",rfq.id).maybeSingle();offer=issued(o.data);if(offer){const l=await db.from("CommercialLock").select("id").eq("offerId",offer.id).maybeSingle();if(l.data){const tx=await db.from("TradeTransaction").select("id,reference,status,updatedAt").eq("commercialLockId",l.data.id).maybeSingle();transaction=tx.data;}}}return out({item:buyerRequirement(data),rfq,offer,transaction});}
 if(action==="requirements.create"){const i=body.input||{};let buyer;try{buyer=verifiedBuyerContact(i,user)}catch(e){return out({error:e instanceof Error&&e.message==='phone_verification_required'?'أكد بريدك الإلكتروني قبل إرسال الطلب.':'راجع الاسم والشركة والبريد ورقم واتساب.',code:e instanceof Error?e.message:'invalid_buyer_contact'},e instanceof Error&&e.message==='phone_verification_required'?403:400)}const product=String(i.product||"").trim(),market=String(i.destination||i.market||"").trim();if(!product||!market)return out({error:"Product and destination are required"},400);const q=numberFrom(i.quantity),cc=Math.max(0,Math.trunc(numberFrom(i.containerCount??(String(i.quantity||"").toUpperCase().includes("FCL")?i.quantity:0))||0));const packing=typeof i.packing==="string"?{display:i.packing}:i.packing||null;const payload={...i,buyer,product,market,sourceContext:{...i.sourceContext,buyer},quantityNumber:q,containerCount:cc||null,unit:i.unit||(String(i.quantity||"").toUpperCase().includes("FCL")?"FCL":"UNIT"),packing,knownFacts:{...(i.knownFacts||i),buyer}};const {data,error}=await db.rpc("create_buyer_requirement_v2",{p_org_id:membership.organizationId,p_user_id:user.id,p_input:payload,p_key:String(i.idempotencyKey||"")});if(error)return out({error:error.message.includes("conflict")?"تغير الطلب. ابدأ طلبًا جديدًا.":"تعذر حفظ الطلب. راجع البيانات والمنتج المنشور."},error.message.includes("conflict")?409:400);const {data:item}=await db.from("QualifiedRequirement").select("id,product,packing,quantity,unit,containerCount,septlionScale,incoterm,deliveryPort,deliveryCountry,paymentPreference,status,createdAt").eq("id",data.requirementId).single();return out({item,rfq:{id:data.rfqId,reference:data.reference}},201);}
 if(action==="offers.list"){const {data,error}=await db.from("SeptlionOffer").select("id,requirementId,rfqId,status,currentRevision,currency,validUntil,createdAt,updatedAt").eq("buyerOrgId",membership.organizationId).order("updatedAt",{ascending:false}).limit(100);return error?out({error:"تعذر تحميل العروض. حاول مجددًا."},500):out({items:(data||[]).filter(issued)});}
 if(action==="offers.get"){const id=String(body.id||"");const {data,error}=await db.from("SeptlionOffer").select("*").eq("id",id).eq("buyerOrgId",membership.organizationId).maybeSingle();if(error)return out({error:"تعذر فتح العرض. حاول مجددًا."},500);if(!issued(data))return out({error:"لم نجد هذا العرض في حسابك."},404);const {data:revision}=await db.from("SeptlionOfferRevision").select("*").eq("offerId",id).eq("revisionNo",data.currentRevision).maybeSingle();return out({item:pick(data,OFFER_FIELDS),revision:buyerRevision(revision)});}
 if(action==="operator.dashboard"){if(!operatorMembership)return out({error:"Operator access required"},403);const {data:health,error}=await db.rpc("platform_health_snapshot_v2");if(error)return out({error:"تعذر تحميل ملخص المنصة"},500);const [{data:signals},{data:opps},{data:supply},{data:outbox},{data:approvals}]=await Promise.all([db.from("DemandSignal").select("id,market,product,score,status,publishedAt,sourceUrl").order("lastSeenAt",{ascending:false}).limit(20),db.from("Opportunity").select("id,reference,status,title,market,product,nextAction,nextActionAt,commercialValue,currency").order("updatedAt",{ascending:false}).limit(20),db.from("SupplyCandidate").select("id,opportunityId,supplierName,country,confidence,verified,sourceUrl").order("updatedAt",{ascending:false}).limit(30),admin.from("TeamAlert").select("id,subject,status,attempts,lastError,createdAt").eq("channel","email").neq("status","SENT").not("reference","like","visit-%").order("createdAt",{ascending:false}).limit(30),db.from("HumanApproval").select("id,opportunityId,action,decision,title,summary,createdAt").eq("decision","PENDING").order("createdAt",{ascending:false}).limit(30)]);return out({health,signals:signals||[],opportunities:opps||[],supply:supply||[],outbox:outbox||[],approvals:approvals||[]});}
 if(action==="supply.add"){if(!operatorMembership)return out({error:"Operator access required"},403);const x=body.input||{};if(!x.opportunityId||!x.supplierName)return out({error:"Opportunity and supplier are required"},400);const row={id:crypto.randomUUID(),opportunityId:String(x.opportunityId),supplierOrgId:x.supplierOrgId||null,supplierName:String(x.supplierName),country:x.country||null,source:x.source||"OPERATOR",sourceUrl:x.sourceUrl||null,capability:x.capability||{},compliance:x.compliance||{},commercial:x.commercial||{},logistics:x.logistics||{},confidence:Math.max(0,Math.min(100,Number(x.confidence)||0)),verified:Boolean(x.verified),createdAt:now,updatedAt:now};const {data,error}=await db.from("SupplyCandidate").insert(row).select("*").single();return error?out({error:error.message},400):out(data,201);}
 if(action==="outbox.retry"){if(!operatorMembership)return out({error:"Operator access required"},403);const id=String(body.id||"");const {data,error}=await admin.from("TeamAlert").update({status:"PENDING",attempts:0,lastError:null,createdAt:now}).eq("id",id).neq("status","SENT").select("*").maybeSingle();return error?out({error:error.message},400):out({item:data});}
 if(action==="analytics.snapshot"){if(!operatorMembership)return out({error:"Operator access required"},403);const {data,error}=await db.rpc("platform_health_snapshot_v2");return error?out({error:error.message},500):out(data);}
 if(action==="operator.visits"){if(!operatorMembership)return out({error:"Operator access required"},403);const {data,error}=await db.rpc("site_visit_stats");return error?out({error:"تعذر تحميل أرقام الزوار"},500):out(data||{});}
 if(action==="operator.queue"){if(!operatorMembership)return out({error:"Operator access required"},403);const [{data:rfqs,error:rfqError},{data:transactions,error:txError}]=await Promise.all([db.from("RFQ").select("id,reference,status,requirementId,buyerOrgId,deliveryCountry,deliveryPort,incoterm,createdAt").eq("supplierOrgId","septlion-operator").in("status",["OPEN","QUOTED","NEGOTIATING"]).order("createdAt",{ascending:false}).limit(100),db.from("TradeTransaction").select("id,reference,status,testOnly,version,buyerOrgId,updatedAt").eq("supplierOrgId","septlion-operator").order("updatedAt",{ascending:false}).limit(100)]);if(rfqError||txError)return out({error:"تعذر قراءة قائمة العمليات"},503);
  // Each request carries what the team needs to triage it from the list: product, amount, packing and buyer contact.
  const reqIds=[...new Set((rfqs||[]).map((r:any)=>r.requirementId).filter(Boolean))];
  const {data:reqs,error:reqError}=reqIds.length?await db.from("QualifiedRequirement").select("id,product,quantity,unit,containerCount,packing,deliveryPort,deliveryCountry,paymentPreference,sourceContext,knownFacts").in("id",reqIds):{data:[],error:null};
  if(reqError)return out({error:"تعذر قراءة قائمة العمليات"},503);
  const byId=new Map((reqs||[]).map((q:any)=>{const b=q.sourceContext&&q.sourceContext.buyer||null;return [q.id,{product:q.product,quantity:q.quantity,unit:q.unit,containerCount:q.containerCount,quantityText:q.knownFacts?.quantityText||null,packing:q.packing&&q.packing.display||null,deliveryPort:q.deliveryPort,deliveryCountry:q.deliveryCountry,paymentPreference:q.paymentPreference,buyer:b?{name:b.name||null,company:b.company||null,email:b.email||null,whatsapp:b.whatsapp||null}:null}]}));
  return out({rfqs:(rfqs||[]).map((r:any)=>({...r,requirement:byId.get(r.requirementId)||null})),transactions:transactions||[]});}
 if(action==="operator.rfq"){
  if(!operatorMembership)return out({error:"Operator access required"},403);
  const {data:rfq,error}=await db.from("RFQ").select("*").eq("id",String(body.id||"")).eq("supplierOrgId","septlion-operator").maybeSingle();
  if(error)return out({error:error.message},500);if(!rfq)return out({error:"RFQ not found"},404);
  const {data:q0,error:qe}=await db.from("QualifiedRequirement").select("id,product,market,quantity,unit,containerCount,packing,deliveryPort,deliveryCountry,incoterm,paymentPreference,sourceContext,knownFacts").eq("id",rfq.requirementId).single();
  if(qe)return out({error:qe.message},500);
  const b0=(q0 as any).sourceContext&&(q0 as any).sourceContext.buyer||null;const {sourceContext:_sc,knownFacts,...requirement}=q0 as any;requirement.buyerNote=[knownFacts?.note,knownFacts?.terms,knownFacts?.quantityText].filter((x:unknown)=>typeof x==='string'&&x).join(' · ')||null;requirement.quantityText=knownFacts?.quantityText||null;requirement.hasPlan=Boolean(knownFacts?.supplyPlan);requirement.buyer=b0?{name:b0.name||null,company:b0.company||null,email:b0.email||null,whatsapp:b0.whatsapp||null,confirmed:b0.verifiedBy==="NONE"?false:b0.verifiedBy?true:null}:null;
  const {data:offer,error:oe}=await db.from("SeptlionOffer").select("id,status,currentRevision,currency,validUntil").eq("rfqId",rfq.id).maybeSingle();if(oe)return out({error:oe.message},500);
  return out({rfq,requirement,offer});
 }
 if(action==="offers.link"||action==="offers.withdraw"){
  if(!operatorMembership)return out({error:"Operator access required"},403);
  const {data:offer,error}=await db.from("SeptlionOffer").select(OFFER_ROW).eq("id",String(body.id||"")).eq("operatorOrgId","septlion-operator").maybeSingle();
  if(error)return out({error:"تعذر قراءة العرض"},503);if(!offer)return out({error:"Offer not found"},404);
  if(action==="offers.withdraw"){const r=await db.rpc("withdraw_septlion_offer",{p_offer_id:offer.id,p_user_id:user.id,p_expected_revision:Number(body.revision)});return r.error?offerChangeError(r.error):out(r.data);}
  if(!["ISSUED","REVISED"].includes(offer.status))return out({error:"هذا العرض غير متاح للإرسال."},409);
  const token=btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
  const {error:linkError}=await db.from("OfferLink").insert({offerId:offer.id,tokenHash:await sha256(token),createdById:user.id,expiresAt:new Date(Date.now()+31*86400000).toISOString()});
  return linkError?out({error:"تعذر تجهيز رابط العرض"},503):out({url:"https://www.septlion.com/offer-document/#t="+token},201);
 }
 if(action==="offers.claim"){
  // The team opens links to check them; that must not take the request from the buyer.
  if(operatorMembership)return out({error:"هذا الرابط للعميل. أنت داخل بحساب الفريق."},403);
  if(!LINK_TOKEN.test(String(body.token||"")))return out({error:LINK_GONE},404);
  const r=await db.rpc("claim_offer_link",{p_token_hash:await sha256(String(body.token)),p_user_id:user.id,p_org_id:membership.organizationId,p_email:user.email_confirmed_at?user.email:null});
  if(r.error){const m=r.error.message;return m.includes("confirm_email")?out({error:"أكد بريدك الإلكتروني للمتابعة.",code:"confirm_email"},403):m.includes("offer_email_mismatch")?out({error:"أكد البريد الذي كتبته في طلبك، أو راسلنا على واتساب لتغييره.",code:"email_mismatch"},403):m.includes("offer_link_taken")?out({error:"هذا الطلب مرتبط بحساب آخر. سجّل الدخول بذلك الحساب، أو راسلنا على واتساب."},409):m.includes("offer_link_invalid")?out({error:LINK_GONE},404):out({error:"تعذر ربط الطلب بحسابك. حاول مجددًا."},500);}
  return out(r.data);
 }
 if(action==="offers.revise"){
  if(!operatorMembership)return out({error:"Operator access required"},403);
  const {data:offer,error}=await db.from("SeptlionOffer").select(OFFER_ROW).eq("id",String(body.id||"")).eq("operatorOrgId","septlion-operator").maybeSingle();
  if(error)return out({error:"تعذر قراءة العرض"},503);if(!offer)return out({error:"Offer not found"},404);
  const {data:requirement,error:qe}=await db.from("QualifiedRequirement").select("id,product,market,quantity,unit,deliveryPort,deliveryCountry,packing,knownFacts").eq("id",offer.requirementId).single();if(qe)return out({error:"تعذر قراءة الطلب"},503);
  let prepared;try{prepared=normalizeOffer(body,requirement)}catch(e){return out({error:e instanceof Error?e.message:"Invalid offer"},400)}
  const r=await db.rpc("revise_septlion_offer",{p_offer_id:offer.id,p_user_id:user.id,p_expected_revision:Number(body.revision),p_snapshot:prepared.snapshot,p_currency:prepared.currency,p_valid_until:prepared.validUntil});
  return r.error?offerChangeError(r.error):out(r.data);
 }
 if(action==="offers.issue"){
  if(!operatorMembership)return out({error:"Operator access required"},403);
  const rfqId=String(body.rfqId||"");
  const {data:rfq,error:re}=await db.from("RFQ").select("id,requirementId,status").eq("id",rfqId).eq("supplierOrgId","septlion-operator").maybeSingle();
  if(re)return out({error:re.message},500);if(!rfq)return out({error:"RFQ not found"},404);
  const {data:requirement,error:qe}=await db.from("QualifiedRequirement").select("id,product,market,quantity,unit,deliveryPort,deliveryCountry,packing,knownFacts").eq("id",rfq.requirementId).single();if(qe)return out({error:qe.message},500);
  let prepared;try{prepared=normalizeOffer(body,requirement)}catch(e){return out({error:e instanceof Error?e.message:"Invalid offer"},400)}
  const existing=async()=>{
   const {data:offer}=await db.from("SeptlionOffer").select("id,currentRevision,currency,validUntil").eq("rfqId",rfqId).maybeSingle();if(!offer)return null;
   const {data:revision}=await db.from("SeptlionOfferRevision").select("id,snapshot,snapshotHash,issuedById").eq("offerId",offer.id).eq("revisionNo",offer.currentRevision).maybeSingle();
   const same=revision?.issuedById===user.id&&offer.currency===prepared.currency&&offer.validUntil&&new Date(offer.validUntil).toISOString()===prepared.validUntil&&sameJson(revision.snapshot,prepared.snapshot);
   return same?out({offerId:offer.id,revisionId:revision.id,snapshotHash:revision.snapshotHash,idempotent:true}):out({error:"صدر عرض لهذا الطلب بالفعل. راجع العرض المحفوظ."},409);
  };
  const prior=await existing();if(prior)return prior;
  if(rfq.status!=="OPEN")return out({error:"الطلب غير مفتوح لإصدار عرض"},409);
  const {data,error}=await db.rpc("issue_septlion_offer",{p_rfq_id:rfqId,p_user_id:user.id,p_snapshot:prepared.snapshot,p_currency:prepared.currency,p_valid_until:prepared.validUntil});
  if(error){if(error.message.includes("offer_already_exists")){const retry=await existing();if(retry)return retry}return out({error:error.message},400)}
  return out(data,201);
 }
 if(action==="offers.document"){
  const {data:offer,error}=await db.from("SeptlionOffer").select(OFFER_ROW).eq("id",String(body.id||"")).maybeSingle();
  if(error)return out({error:"تعذر فتح العرض. حاول مجددًا."},500);
  if(!offer||!(issued(offer)&&offer.buyerOrgId===membership.organizationId||(operatorMembership&&offer.operatorOrgId==="septlion-operator")))return out({error:"Offer not found"},404);
  const doc=await offerDocument(db,offer,Boolean(operatorMembership));
  return doc?out(doc):out({error:"تعذر قراءة مستند العرض المحفوظ"},500);
 }
 if(action==="notifications.list"){const {data,error}=await db.from("Notification").select("id,type,title,body,entityType,entityId,readAt,createdAt").eq("organizationId",membership.organizationId).or(`userId.is.null,userId.eq.${user.id}`).order("createdAt",{ascending:false}).limit(50);return error?out({error:"تعذر تحميل التنبيهات. حاول مجددًا."},500):out({items:data||[]});}
 return out({error:"Unsupported action"},400);
 }catch(e){console.error(JSON.stringify({event:"trade-api.request-failed",type:e instanceof Error?e.name:"Unknown"}));return out({error:e instanceof Error&&(/غير صالح|أدخل|حدد|صف المشكلة|أضف|عدد الحاويات|الأنواع المسموحة|الحد الأقصى|امتداد الملف/.test(e.message))?e.message:"تعذر إتمام العملية. أعد المحاولة أو حدّث بيانات الصفقة."},e instanceof Error&&e.message.startsWith("تعذر قراءة")?503:400);}
});

