import {SupplyPlan} from './supply-plan';
import {edge,hasSession} from './api';
import {UiRequest} from './buyer-ui-store';
import {displayRequirementValue} from './composer-draft';
import {pageLang} from './page-language';
export type ServerRequirement={id:string;product:string;packing?:unknown;quantity?:string|number|null;unit?:string|null;market?:string|null;containerCount?:number|null;incoterm?:string|null;deliveryPort?:string|null;deliveryCountry?:string|null;paymentPreference?:string|null;status:string;stage?:string|null;createdAt:string;reference?:string|null;knownFacts?:{supplyPlan?:SupplyPlan;fieldStatus?:Record<string,string>}|null};
export type RequestDetail={supplyPlan:SupplyPlan|null;request:UiRequest;rfq:{id:string;reference:string;status:string}|null;offer:{id:string;status:string;currentRevision:number;validUntil?:string|null}|null;transaction:{id:string;reference:string;status:string;updatedAt:string}|null};
const packing=(value:unknown)=>typeof value==='string'?value:value&&typeof value==='object'&&'display'in value?String(value.display):'تُحدد في الطلب';
export function mapRequirement(row:ServerRequirement):UiRequest{
  const containers=row.containerCount||0;
  // Saved values keep the platform's own words («Wheat Flour», «dakar»); the buyer reads names, and
  // sees both prices when both were asked for.
  const lang=pageLang(),facts=row.knownFacts?.fieldStatus,open='تُناقش في العرض';
  const quantityLabel=containers?displayRequirementValue('quantity',containers+' FCL',lang):row.quantity&&row.unit?displayRequirementValue('quantity',row.quantity+' '+row.unit,lang):'الكمية تُراجع في تفاصيل الطلب';
  const place=row.deliveryPort||row.deliveryCountry||row.market||'';
  return{id:row.id,reference:row.reference||row.id.replace(/-/g,'').slice(0,8).toUpperCase(),product:row.product?displayRequirementValue('product',row.product,lang):'طلب توريد',packing:packing(row.packing),containers,quantityLabel:facts?.quantity==='NOT_DECIDED'?open:quantityLabel,incoterm:facts?.incoterm==='QUOTE_CIF_AND_FOB'?'CIF + FOB':row.incoterm||'—',destination:place?displayRequirementValue('destination',place,lang):'—',payment:!row.paymentPreference||row.paymentPreference==='OTHER'?open:row.paymentPreference,status:row.stage||row.status,createdAt:row.createdAt};
}
export async function tradeRequests():Promise<UiRequest[]>{
  if(!hasSession())throw new Error('سجل الدخول لعرض طلبات مؤسستك.');
  const result=await edge<{items:ServerRequirement[]}>('requirements.list');
  return result.items.map(mapRequirement);
}
export async function tradeRequestDetails(id:string):Promise<RequestDetail>{
  if(!hasSession())throw new Error('سجل الدخول لعرض هذا الطلب.');
  const result=await edge<{item:ServerRequirement;rfq:RequestDetail['rfq'];offer:RequestDetail['offer'];transaction:RequestDetail['transaction']}>('requirements.get',{id});
  return{supplyPlan:result.item.knownFacts?.supplyPlan||null,request:mapRequirement({...result.item,reference:result.rfq?.reference}),rfq:result.rfq,offer:result.offer&&['ISSUED','REVISED','ACCEPTED'].includes(result.offer.status)?result.offer:null,transaction:result.transaction};
}
export async function tradeRequest(id:string):Promise<UiRequest|null>{return(await tradeRequestDetails(id)).request;}
export async function createTradeRequirement(input:Record<string,unknown>){return edge<{item:ServerRequirement}>('requirements.create',{input});}
