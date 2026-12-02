import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { normalizeOffer, sameJson } from "./offer-input.ts";
import { handleLifecycle } from "./lifecycle-api.ts";
import { handleCatalog } from "./catalog-api.ts";
import { verifiedBuyerContact } from "./phone-input.ts";
const allowedOrigins=new Set(["https://septlion.com","https://www.septlion.com"]);
// This fallback is scoped to the isolated staging project, never production.
if(Deno.env.get("SUPABASE_URL")==="https://vludcbongjozfvpysnuh.supabase.co")allowedOrigins.add("https://septlion-command-staging.moaztepia.chatgpt.site");
for(const value of (Deno.env.get("SEPTLION_ALLOWED_ORIGINS")||"").split(",")){try{const u=new URL(value.trim());if(u.protocol==="https:"&&u.origin===value.trim())allowedOrigins.add(u.origin)}catch{}}
const corsFor=(req:Request)=>{const origin=req.headers.get("Origin")||"";return{"Access-Control-Allow-Origin":allowedOrigins.has(origin)?origin:"https://septlion.com","Vary":"Origin","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST,OPTIONS","Content-Type":"application/json"}};
const numberFrom=(v:unknown)=>{const m=String(v||"").match(/\d+(?:[.,]\d+)?/);return m?Number(m[0].replace(",",".")):null};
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
 if(!token)return out({error:"Authentication required"},401);const {data:{user},error:ae}=await admin.auth.getUser(token);if(ae||!user)return out({error:"Invalid session"},401);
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
 const mutations=new Set(["requirements.create","offers.issue","offers.accept","transactions.advance","receipt.accept","claims.open","claims.resolve","documents.prepare","documents.complete","batches.change","profile.update","reorder.create","maritime.create","supply.add","outbox.retry","catalog.save","catalog.publish","catalog.archive","sectors.save"]);const {data:allowed,error:rateError}=await db.rpc("check_edge_rate_limit",{p_user_id:user.id,p_action:action,p_limit:mutations.has(action)?20:120});if(rateError)return out({error:"Rate limit check failed"},500);if(!allowed)return out({error:"Too many requests"},429);
 const catalogResult=await handleCatalog(action,body,{db,userId:user.id,role:operatorMembership?.role||null,out});if(catalogResult)return catalogResult;
 const handled=await handleLifecycle(action,body,{db,admin,userId:user.id,buyerOrgId:membership.organizationId,operator:Boolean(operatorMembership),out});if(handled)return handled;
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
 if(action==="requirements.list"){const {data,error}=await db.from("QualifiedRequirement").select("id,product,packing,quantity,unit,containerCount,septlionScale,incoterm,deliveryPort,deliveryCountry,paymentPreference,status,createdAt").eq("organizationId",membership.organizationId).order("createdAt",{ascending:false}).limit(100);return error?out({error:error.message},500):out({items:data||[]});}
 if(action==="requirements.get"){const id=String(body.id||"");const {data,error}=await db.from("QualifiedRequirement").select("*").eq("id",id).eq("organizationId",membership.organizationId).maybeSingle();if(error)return out({error:error.message},500);if(!data)return out({error:"Requirement not found"},404);const {data:rfq}=await db.from("RFQ").select("id,reference,status").eq("requirementId",id).maybeSingle();let offer=null,transaction=null;if(rfq){const o=await db.from("SeptlionOffer").select("id,status,currency,validUntil,currentRevision").eq("rfqId",rfq.id).maybeSingle();offer=o.data;if(offer){const l=await db.from("CommercialLock").select("id").eq("offerId",offer.id).maybeSingle();if(l.data){const tx=await db.from("TradeTransaction").select("id,reference,status,updatedAt").eq("commercialLockId",l.data.id).maybeSingle();transaction=tx.data;}}}return out({item:data,rfq,offer,transaction});}
 if(action==="requirements.create"){const i=body.input||{};let buyer;try{buyer=verifiedBuyerContact(i,user)}catch(e){return out({error:e instanceof Error&&e.message==='phone_verification_required'?'أكد بريدك الإلكتروني قبل إرسال الطلب.':'راجع الاسم والشركة والبريد ورقم واتساب.',code:e instanceof Error?e.message:'invalid_buyer_contact'},e instanceof Error&&e.message==='phone_verification_required'?403:400)}const product=String(i.product||"").trim(),market=String(i.destination||i.market||"").trim();if(!product||!market)return out({error:"Product and destination are required"},400);const q=numberFrom(i.quantity),cc=Math.max(0,Math.trunc(numberFrom(i.containerCount??(String(i.quantity||"").toUpperCase().includes("FCL")?i.quantity:0))||0));const packing=typeof i.packing==="string"?{display:i.packing}:i.packing||null;const payload={...i,buyer,product,market,sourceContext:{...i.sourceContext,buyer},quantityNumber:q,containerCount:cc||null,unit:i.unit||(String(i.quantity||"").toUpperCase().includes("FCL")?"FCL":"UNIT"),packing,knownFacts:{...(i.knownFacts||i),buyer}};const {data,error}=await db.rpc("create_buyer_requirement_v2",{p_org_id:membership.organizationId,p_user_id:user.id,p_input:payload,p_key:String(i.idempotencyKey||"")});if(error)return out({error:error.message.includes("conflict")?"تغير الطلب. ابدأ طلبًا جديدًا.":"تعذر حفظ الطلب. راجع البيانات والمنتج المنشور."},error.message.includes("conflict")?409:400);const {data:item}=await db.from("QualifiedRequirement").select("id,product,packing,quantity,unit,containerCount,septlionScale,incoterm,deliveryPort,deliveryCountry,paymentPreference,status,createdAt").eq("id",data.requirementId).single();return out({item,rfq:{id:data.rfqId,reference:data.reference}},201);}
 if(action==="offers.list"){const {data,error}=await db.from("SeptlionOffer").select("id,requirementId,rfqId,status,currentRevision,currency,validUntil,createdAt,updatedAt").eq("buyerOrgId",membership.organizationId).order("updatedAt",{ascending:false}).limit(100);return error?out({error:error.message},500):out({items:data||[]});}
 if(action==="offers.get"){const id=String(body.id||"");const {data,error}=await db.from("SeptlionOffer").select("*").eq("id",id).eq("buyerOrgId",membership.organizationId).maybeSingle();if(error)return out({error:error.message},500);if(!data)return out({error:"Offer not found"},404);const {data:revision}=await db.from("SeptlionOfferRevision").select("*").eq("offerId",id).eq("revisionNo",data.currentRevision).maybeSingle();return out({item:data,revision});}
 if(action==="operator.dashboard"){if(!operatorMembership)return out({error:"Operator access required"},403);const {data:health,error}=await db.rpc("platform_health_snapshot_v2");if(error)return out({error:error.message},500);const [{data:signals},{data:opps},{data:supply},{data:outbox},{data:approvals}]=await Promise.all([db.from("DemandSignal").select("id,market,product,score,status,publishedAt,sourceUrl").order("lastSeenAt",{ascending:false}).limit(20),db.from("Opportunity").select("id,reference,status,title,market,product,nextAction,nextActionAt,commercialValue,currency").order("updatedAt",{ascending:false}).limit(20),db.from("SupplyCandidate").select("id,opportunityId,supplierName,country,confidence,verified,sourceUrl").order("updatedAt",{ascending:false}).limit(30),db.from("OutboxEvent").select("id,type,aggregateType,aggregateId,status,attempts,lastError,createdAt").order("createdAt",{ascending:false}).limit(30),db.from("HumanApproval").select("id,opportunityId,action,decision,title,summary,createdAt").eq("decision","PENDING").order("createdAt",{ascending:false}).limit(30)]);return out({health,signals:signals||[],opportunities:opps||[],supply:supply||[],outbox:outbox||[],approvals:approvals||[]});}
 if(action==="supply.add"){if(!operatorMembership)return out({error:"Operator access required"},403);const x=body.input||{};if(!x.opportunityId||!x.supplierName)return out({error:"Opportunity and supplier are required"},400);const row={id:crypto.randomUUID(),opportunityId:String(x.opportunityId),supplierOrgId:x.supplierOrgId||null,supplierName:String(x.supplierName),country:x.country||null,source:x.source||"OPERATOR",sourceUrl:x.sourceUrl||null,capability:x.capability||{},compliance:x.compliance||{},commercial:x.commercial||{},logistics:x.logistics||{},confidence:Math.max(0,Math.min(100,Number(x.confidence)||0)),verified:Boolean(x.verified),createdAt:now,updatedAt:now};const {data,error}=await db.from("SupplyCandidate").insert(row).select("*").single();return error?out({error:error.message},400):out(data,201);}
 if(action==="outbox.retry"){if(!operatorMembership)return out({error:"Operator access required"},403);const id=String(body.id||"");const {data,error}=await db.from("OutboxEvent").update({status:"PENDING",attempts:0,lastError:null,availableAt:now}).eq("id",id).eq("status","FAILED").select("*").maybeSingle();return error?out({error:error.message},400):out({item:data});}
 if(action==="analytics.snapshot"){if(!operatorMembership)return out({error:"Operator access required"},403);const {data,error}=await db.rpc("platform_health_snapshot_v2");return error?out({error:error.message},500):out(data);}
 if(action==="operator.visitors"){if(!operatorMembership)return out({error:"Operator access required"},403);const day=/^\d{4}-\d{2}-\d{2}$/.test(String(body.day||""))?String(body.day):null;const {data,error}=await db.rpc("site_visit_people",{p_day:day,p_live:body.live===true});return error?out({error:"تعذر تحميل تفاصيل الزوار"},500):out({visitors:data||[]});}
 if(action==="operator.visits"){if(!operatorMembership)return out({error:"Operator access required"},403);const {data,error}=await db.rpc("site_visit_stats");return error?out({error:"تعذر تحميل أرقام الزوار"},500):out(data||{});}
 if(action==="operator.queue"){if(!operatorMembership)return out({error:"Operator access required"},403);const [{data:rfqs,error:rfqError},{data:transactions,error:txError}]=await Promise.all([db.from("RFQ").select("id,reference,status,requirementId,buyerOrgId,deliveryCountry,deliveryPort,incoterm,createdAt").eq("supplierOrgId","septlion-operator").in("status",["OPEN","QUOTED","NEGOTIATING"]).order("createdAt",{ascending:false}).limit(100),db.from("TradeTransaction").select("id,reference,status,testOnly,version,buyerOrgId,updatedAt").eq("supplierOrgId","septlion-operator").order("updatedAt",{ascending:false}).limit(100)]);if(rfqError||txError)return out({error:"تعذر قراءة قائمة العمليات"},503);
  // Each request carries what the team needs to triage it from the list: product, amount, packing and buyer contact.
  const reqIds=[...new Set((rfqs||[]).map((r:any)=>r.requirementId).filter(Boolean))];
  const {data:reqs,error:reqError}=reqIds.length?await db.from("QualifiedRequirement").select("id,product,quantity,unit,containerCount,packing,deliveryPort,deliveryCountry,paymentPreference,sourceContext").in("id",reqIds):{data:[],error:null};
  if(reqError)return out({error:"تعذر قراءة قائمة العمليات"},503);
  const byId=new Map((reqs||[]).map((q:any)=>{const b=q.sourceContext&&q.sourceContext.buyer||null;return [q.id,{product:q.product,quantity:q.quantity,unit:q.unit,containerCount:q.containerCount,packing:q.packing&&q.packing.display||null,deliveryPort:q.deliveryPort,deliveryCountry:q.deliveryCountry,paymentPreference:q.paymentPreference,buyer:b?{name:b.name||null,company:b.company||null,email:b.email||null,whatsapp:b.whatsapp||null}:null}]}));
  return out({rfqs:(rfqs||[]).map((r:any)=>({...r,requirement:byId.get(r.requirementId)||null})),transactions:transactions||[]});}
 if(action==="operator.rfq"){
  if(!operatorMembership)return out({error:"Operator access required"},403);
  const {data:rfq,error}=await db.from("RFQ").select("*").eq("id",String(body.id||"")).eq("supplierOrgId","septlion-operator").maybeSingle();
  if(error)return out({error:error.message},500);if(!rfq)return out({error:"RFQ not found"},404);
  const {data:q0,error:qe}=await db.from("QualifiedRequirement").select("id,product,market,quantity,unit,containerCount,packing,deliveryPort,deliveryCountry,incoterm,paymentPreference,sourceContext").eq("id",rfq.requirementId).single();
  if(qe)return out({error:qe.message},500);
  const b0=(q0 as any).sourceContext&&(q0 as any).sourceContext.buyer||null;const {sourceContext:_sc,...requirement}=q0 as any;requirement.buyer=b0?{name:b0.name||null,company:b0.company||null,email:b0.email||null,whatsapp:b0.whatsapp||null}:null;
  const {data:offer,error:oe}=await db.from("SeptlionOffer").select("id,status,currentRevision,currency,validUntil").eq("rfqId",rfq.id).maybeSingle();if(oe)return out({error:oe.message},500);
  return out({rfq,requirement,offer});
 }
 if(action==="offers.issue"){
  if(!operatorMembership)return out({error:"Operator access required"},403);
  const rfqId=String(body.rfqId||"");
  const {data:rfq,error:re}=await db.from("RFQ").select("id,requirementId,status").eq("id",rfqId).eq("supplierOrgId","septlion-operator").maybeSingle();
  if(re)return out({error:re.message},500);if(!rfq)return out({error:"RFQ not found"},404);
  const {data:requirement,error:qe}=await db.from("QualifiedRequirement").select("id,product,market,deliveryPort,deliveryCountry,packing").eq("id",rfq.requirementId).single();if(qe)return out({error:qe.message},500);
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
  const {data:offer,error}=await db.from("SeptlionOffer").select("id,requirementId,rfqId,buyerOrgId,operatorOrgId,status,currentRevision,currency,validUntil").eq("id",String(body.id||"")).maybeSingle();
  if(error)return out({error:error.message},500);
  if(!offer||!(offer.buyerOrgId===membership.organizationId||(operatorMembership&&offer.operatorOrgId==="septlion-operator")))return out({error:"Offer not found"},404);
  const [{data:revision,error:ve},{data:rfq,error:re},{data:buyer,error:be}]=await Promise.all([
   db.from("SeptlionOfferRevision").select("revisionNo,snapshot,snapshotHash,issuedAt").eq("offerId",offer.id).eq("revisionNo",offer.currentRevision).single(),
   db.from("RFQ").select("reference").eq("id",offer.rfqId).single(),
   db.from("Organization").select("name,legalName,country").eq("id",offer.buyerOrgId).single()
  ]);
  if(ve||re||be)return out({error:"تعذر قراءة مستند العرض المحفوظ"},500);
  return out({offer,revision,rfq,buyer});
 }
 if(action==="maritime.create"){const i=body.input||{},count=Math.max(1,Math.trunc(Number(i.containerCount)||1)),type=String(i.containerType||"20FT"),pol=String(i.pol||""),pod=String(i.pod||""),shipDate=String(i.shipDate||"");if(!pol||!pod||!shipDate)return out({error:"Route and ship date are required"},400);const level=count<=7?"S-1":count<=19?"S-2":count<=49?"S-3":count<=99?"S-4":count<=299?"S-5":count<=999?"S-6":"S-7",term=level==="S-1"?"Spot FCL":level==="S-2"?"Scheduled FCL":level==="S-3"?"Space Allocation":level==="S-4"?"Block Space":level==="S-5"?"Coastal Charter":level==="S-6"?"Feeder Charter":"Full Charter & Bulk",bases:any={"20FT":1650,"40FT":2600,"REEFER":4300,"OPEN_TOP":3350,"FLAT_RACK":3900,"BULK":5200},base=bases[type]||2200,longHaul=/China|Rotterdam|Türkiye/.test(pol+pod)?1.42:1,volume=Math.max(.78,1-Math.min(count,300)*.0007),freight=base*longHaul*volume,factor=1.16,min=Math.round(freight*.9*factor/50)*50,max=Math.round(freight*1.18*factor/50)*50,id=crypto.randomUUID(),reference=`MRFQ-${new Date().getUTCFullYear()}-${id.slice(0,8).toUpperCase()}`,valid=new Date(Date.now()+7*86400000).toISOString();const row={id,reference,idempotencyKey:String(i.idempotencyKey||id),customerName:String(i.customerName||user.email||"Buyer"),company:String(i.company||"Buyer"),email:String(i.email||user.email||""),phone:String(i.phone||""),containerCount:count,containerType:type,teu:type==="40FT"?count*2:count,pol,pod,incoterm:String(i.incoterm||"FOB"),cargoType:String(i.cargoType||"GENERAL"),shipDate:new Date(shipDate).toISOString(),grossWeight:i.grossWeight||null,cbm:i.cbm||null,finalDestinations:Math.max(1,Number(i.finalDestinations)||1),paymentTerm:i.paymentTerm||null,notes:i.notes||null,sCode:level,exclusiveName:level,maritimeTerm:term,priceMin:min,priceMax:max,currency:"USD",surcharges:[{code:"BAF",rate:8},{code:"CAF",rate:3},{code:"PSS",rate:5}],validUntil:valid,status:"ESTIMATED",createdAt:now,updatedAt:now};const {data,error}=await db.from("MaritimeRFQ").insert(row).select("id,reference,priceMin,priceMax,validUntil,sCode,status").single();return error?out({error:error.message},400):out(data,201);}
 if(action==="notifications.list"){const {data,error}=await db.from("Notification").select("*").eq("organizationId",membership.organizationId).or(`userId.is.null,userId.eq.${user.id}`).order("createdAt",{ascending:false}).limit(50);return error?out({error:error.message},500):out({items:data||[]});}
 return out({error:"Unsupported action"},400);
 }catch(e){console.error(JSON.stringify({event:"trade-api.request-failed",type:e instanceof Error?e.name:"Unknown"}));return out({error:e instanceof Error&&(/غير صالح|أدخل|حدد|صف المشكلة|أضف|عدد الحاويات|الأنواع المسموحة|الحد الأقصى|امتداد الملف/.test(e.message))?e.message:"تعذر إتمام العملية. أعد المحاولة أو حدّث بيانات الصفقة."},e instanceof Error&&e.message.startsWith("تعذر قراءة")?503:400);}
});

