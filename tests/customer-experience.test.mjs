import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import ts from 'typescript';
async function moduleUrl(name,imports={}) {
 let source=await readFile(new URL('../apps/web/lib/'+name+'.ts',import.meta.url),'utf8');
 let js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022}}).outputText;
 for(const[path,url]of Object.entries(imports))js=js.replaceAll("'"+path+"'",JSON.stringify(url));
 return 'data:text/javascript;base64,'+Buffer.from(js).toString('base64');
}
const inputUrl=await moduleUrl('requirement-input');
const input=await import(inputUrl);
const supplyUrl=await moduleUrl('supply-plan');
const draftUrl=await moduleUrl('composer-draft',{'./requirement-input':inputUrl,'./supply-plan':supplyUrl,'./composer-fr':await moduleUrl('composer-fr')}),draft=await import(draftUrl);
const contact=await import(await moduleUrl('buyer-contact'));
const journey=await import(await moduleUrl('customer-journey'));
const catalog=await import(await moduleUrl('catalog-preview'));
const feed={source:'product_feed',product:{id:'flour-bakery',name:'دقيق خبازو',nameEn:'Bakery Flour',packing:'50 كجم · 25 كجم'},containerCount:5,septlionScale:'S-1',incoterm:'CIF',destination:{port:'Dar es Salaam',country:'Tanzania',code:'TZDAR'},paymentPreference:'L/C',buyer:{name:'Fixture buyer',company:'Fixture company',whatsapp:'+255712345678',email:null,whatsappStatus:'UNCONFIRMED'}};
const complete=()=>({...draft.draftFromFeed(feed,'draft-fixture'),data:{...draft.draftFromFeed(feed,'draft-fixture').data,packing:'50kg'}});

test('Product Details preserves only a matching valid Discover selection',()=>{
 const raw=JSON.stringify({active:1,count:8,incoterm:'CFR',payment:'L/C',destinationCode:'TZDAR'});
 assert.deepEqual(catalog.restoreCatalogSelection('flour-basic',raw),{quantity:'8 FCL',incoterm:'CFR',payment:'L/C',destination:'Dar es Salaam'});
 assert.deepEqual(catalog.restoreCatalogSelection('flour-bakery',raw),{});
 for(const value of ['{','null',JSON.stringify({active:1,count:-5,incoterm:'invalid',payment:'invalid',destinationCode:'unknown'})])assert.deepEqual(catalog.restoreCatalogSelection('flour-basic',value),{});
});
test('the Composer visit and scheduled deliveries survive review and authentication handoff',()=>{
 const d={...complete(),composerVisited:true,ownerId:'buyer-1',supplyPlan:{version:1,batches:[{sequence:1,quantity:2,unit:'FCL',plannedDate:'2026-11-01',notes:''},{sequence:2,quantity:3,unit:'FCL',plannedDate:'2026-12-01',notes:''}],terms:'',automaticPurchaseOrders:false}};
 const restored=draft.restoreComposerDraft(JSON.stringify(d),'buyer-1');
 assert.equal(restored.composerVisited,true);assert.deepEqual(restored.supplyPlan,d.supplyPlan);
 assert.equal(draft.requirementPayload(restored).idempotencyKey,d.id);
 assert.equal(draft.restoreComposerDraft(JSON.stringify(d),'buyer-2'),null);
 assert.equal(draft.restoreComposerDraft(JSON.stringify({...d,composerVisited:'yes'}),'buyer-1').composerVisited,undefined);
});

test('Feed preserves all selected details and needs nothing more to send',()=>{
 const result=draft.draftFromFeed(feed,'fixture');
 // Flour needs its bag weight (required since 14 Dec 2026); everything else from the Feed is kept.
 assert.deepEqual(draft.missingRequirementFields(result.data),['packing']);
 assert.equal(result.data.product,'Bakery Flour');assert.equal(result.data.application,'Bakery');
 assert.equal(result.data.quantity,'5 FCL');assert.equal(result.data.destination,'Dar es Salaam');
 assert.match(draft.requirementQuestion('packing','ar',feed),/50 كجم · 25 كجم/);
});
test('edited Feed fields, tonnage and payment are the authoritative saved payload',()=>{
 const d={...complete(),data:{...complete().data,quantity:'٤٠ طن',destination:'Tema',payment:'T/T',packing:'25kg'},notes:'Specific quality requirement'};
 const payload=draft.requirementPayload(d);
 assert.equal(payload.quantity,'40 MT');assert.equal(payload.unit,'MT');assert.equal(payload.containerCount,null);
 assert.equal(payload.destination,'Tema');assert.equal(payload.packing,'25kg');assert.equal(payload.paymentPreference,'T/T');
 assert.equal(payload.deliveryCountry,undefined);assert.equal(payload.destinationCode,undefined);
 assert.equal(payload.sourceContext.destination.port,'Dar es Salaam');assert.equal(payload.sourceContext.reviewedRequirement.destination,'Tema');
 assert.match(payload.knownFacts.notes,/^Specific quality requirement\n/);
});
test('existing structured details are never re-asked or replaced by an unrelated answer',()=>{
 let d=draft.draftFromFeed(feed,'fixture');
 d=draft.answerRequirement(d,'الوجهة غانا','ar');
 assert.deepEqual(draft.missingRequirementFields(d.data),['packing']);
 assert.equal(d.data.packing,undefined);assert.equal(d.data.destination,'غانا');
 d=draft.answerRequirement(d,'50 كجم','ar');
 assert.equal(d.data.packing,'50kg');assert.equal(d.data.destination,'غانا');
});
test('a flour bag weight is never invented: «لا أعرف» asks again and the request cannot be sent without it',()=>{
 const d=draft.answerRequirement(draft.draftFromFeed(feed,'fixture'),'لا أعرف','ar');
 assert.equal(d.data.packing,undefined);assert.ok(!(d.unknown||[]).includes('packing'));
 assert.match(d.messages.at(-1).text,/^نحتاج وزن الشوال لتسعير الطلب\./);
 assert.throws(()=>draft.requirementPayload(d),/وزن الشوال/);
 const sugar=draft.requirementPayload({...draft.emptyComposerDraft('s'),data:{product:'Sugar',quantity:'2 FCL',destination:'جدة'}}).knownFacts;
 assert.equal(sugar.fieldStatus.packing,'TEAM_ASSUMES');assert.match(sugar.notes,/العبوة المعتادة/);
});
test('reload and authentication handoff preserve edits, notes, input and conversation',()=>{
 const d={...draft.answerRequirement(complete(),'الكمية ٨ حاويات','ar'),input:'An unsent note',notes:'Buyer notes',ownerId:'buyer-1'};
 const restored=draft.restoreComposerDraft(JSON.stringify(d),'buyer-1');
 assert.deepEqual(restored,d);assert.equal(draft.requirementPayload(restored).containerCount,8);
 assert.deepEqual(draft.requirementPayload(restored).knownFacts.conversation,['الكمية ٨ حاويات']);
});
test('a submitted draft keeps its saved reference and cannot appear for another account',()=>{
 const d={...complete(),ownerId:'buyer-1',savedRequirementId:'requirement-1'};
 assert.equal(draft.restoreComposerDraft(JSON.stringify(d),'buyer-1').savedRequirementId,'requirement-1');
 assert.equal(draft.restoreComposerDraft(JSON.stringify(d),'buyer-2'),null);
 assert.equal(draft.restoreComposerDraft(JSON.stringify(d)),null);
 assert.equal(draft.restoreComposerDraft('{'),null);
});
test('invalid quantity is retained for correction and is not silently truncated or defaulted',()=>{
 for(const quantity of ['0 FCL','7.5 FCL','-5 FCL','1000000001 FCL','8','forty containers']){
  const d={...complete(),data:{...complete().data,quantity}};
  assert.ok(draft.missingRequirementFields(d.data).includes('quantity'));assert.throws(()=>draft.requirementPayload(d));
 }
 for(const message of ['7.5 FCL','-5 حاويات']){
  const d=draft.answerRequirement(complete(),message,'ar');
  assert.ok(draft.missingRequirementFields(d.data).includes('quantity'));
 }
 assert.deepEqual(draft.quantityDetails('١٢,٥ MT'),{amount:12.5,unit:'MT'});
});
test('freeform quantity overrides Home defaults and a complete summary preserves explicit terms',()=>{
 const d=draft.answerRequirement({...draft.emptyComposerDraft('home'),data:{quantity:'1 FCL',incoterm:'CIF',payment:'L/C'}},'٥ حاويات دقيق مخابز ٥٠ كجم إلى تنزانيا','ar');
 assert.deepEqual(draft.missingRequirementFields(d.data),[]);assert.equal(draft.requirementPayload(d).containerCount,5);
});
test('international phone accepts Arabic digits; requests need an email for the free code, profiles do not',()=>{
 assert.equal(contact.normalizePhone('+٢٥٥ (٧١٢) ٣٤٥-٦٧٨'),'+255712345678');
 assert.equal(contact.buyerContactProblem({name:'Buyer',company:'Company',phone:'+255712345678',email:'buyer@example.com'}),'');
 assert.match(contact.buyerContactProblem({name:'Buyer',company:'Company',phone:'+255712345678',email:''}),/رمز التحقق/);
 assert.equal(contact.buyerContactProblem({name:'Buyer',company:'Company',phone:'+255712345678',email:''},{emailRequired:false}),'');
 for(const phone of ['255712345678','+123','+2557abc12345678','++255712345678'])assert.notEqual(contact.buyerContactProblem({name:'Buyer',company:'Company',phone,email:'buyer@example.com'}),'');
 assert.match(contact.buyerContactProblem({name:'Buyer',company:'Company',phone:'+255712345678',email:'invalid'},{emailRequired:false}),/صحّح البريد/);
 assert.equal(contact.normalizeEmail(' Buyer@Example.COM '),'buyer@example.com');
});
test('stage navigation carries the exact request, offer and transaction, never another active trade',()=>{
 const links=journey.tradeNavigation({requestId:'request A',offerId:'offer A',transactionId:'transaction A'});
 assert.equal(links[0].href,'/request?id=request%20A');assert.equal(links[1].href,'/offer?id=offer%20A');
 for(const link of links.slice(2))assert.match(link.href,/\?id=transaction%20A$/);
 assert.ok(journey.tradeNavigation({requestId:'new-request'}).slice(2).every(x=>x.href===null));
 assert.ok(journey.tradeNavigation().every(x=>x.href===null));
});
test('an open claim takes priority over receipt, and only completion proposes reorder',()=>{
 const w={item:{id:'trade-1',status:'DELIVERED'},claims:[{status:'OPEN'}]};
 assert.equal(journey.buyerNextAction(w).owner,'Septlion');assert.match(journey.buyerNextAction(w).title,/مطالبتك/);
 w.claims=[];assert.equal(journey.buyerNextAction(w).owner,'أنت');assert.equal(journey.buyerNextAction(w).href,'/receive?id=trade-1');
 w.item.status='COMPLETED';assert.equal(journey.buyerNextAction(w).href,'/reorder?id=trade-1');assert.match(journey.buyerNextAction(w).detail,/جديد/);
});
test('expired, draft and accepted offers cannot initiate acceptance',()=>{
 const now=Date.parse('2026-10-07T12:00:00Z'),future='2026-10-08T12:00:00Z';
 assert.equal(journey.canAcceptOffer('ISSUED',future,now),true);
 for(const[status,date]of [['ISSUED','2026-10-06T12:00:00Z'],['ISSUED',null],['DRAFT',future],['ACCEPTED',future],['REVISED','invalid']])assert.equal(journey.canAcceptOffer(status,date,now),false);
});

test('reorder reaches a review draft without copying the old price or shipping date',()=>{
 const workspace={item:{id:'previous-trade',status:'COMPLETED',testOnly:true},commercialLock:{snapshot:{product:'Fixture flour',items:[{description:'Fixture flour',quantity:5,unit:'FCL',unitPrice:999}],terms:{incoterm:'CIF',destination:'Dar es Salaam',packing:'50kg',payment:'L/C',shipDate:'2026-01-01'}}}};
 let d=draft.draftFromReorder(workspace,'stable-reorder-key');
 assert.deepEqual(draft.missingComposerFields(d),[]);assert.doesNotMatch(JSON.stringify(d),/unitPrice|shipDate|999|2026-01-01/);
 d=draft.answerRequirement(d,'٨ حاويات إلى غانا','ar');
 assert.equal(d.data.destination,'Dar es Salaam');assert.equal(d.data.quantity,'8 FCL');
 assert.deepEqual(draft.reorderPayload(d),{transactionId:'previous-trade',quantity:8,idempotencyKey:'stable-reorder-key'});
 assert.equal(draft.restoreComposerDraft(JSON.stringify(d)).reorder.testOnly,true);
 assert.throws(()=>draft.draftFromReorder({...workspace,item:{...workspace.item,status:'DELIVERED'}},'key'));
});
test('reorder rejects changing the original unit and preserves its retry key across reload',()=>{
 const d={...complete(),reorder:{transactionId:'previous-trade',unit:'FCL',testOnly:false},data:{...complete().data,quantity:'40 MT'}};
 assert.deepEqual(draft.missingComposerFields(d),['quantity']);assert.throws(()=>draft.reorderPayload(d));
 d.data.quantity='8 FCL';assert.equal(draft.reorderPayload(draft.restoreComposerDraft(JSON.stringify(d))).idempotencyKey,d.id);
});
const apiFixtureUrl='data:text/javascript;base64,'+Buffer.from("export function hasSession(){return true} export async function edge(){throw new Error('Fixture server unavailable')}").toString('base64');
const tradeData=await import(await moduleUrl('trade-data',{'./api':apiFixtureUrl,'./composer-draft':draftUrl,'./page-language':'data:text/javascript,export const pageLang=()=>globalThis.testPageLang||"ar"'}));
test('failed server reads stay explicit instead of falling back to another local draft',async()=>{
 await assert.rejects(tradeData.tradeRequests(),/Fixture server unavailable/);
 await assert.rejects(tradeData.tradeRequestDetails('foreign-request'),/Fixture server unavailable/);
});
test('tonnage and missing quantity are never displayed as a default container',()=>{
 const base={id:'request-1',product:'Fixture',status:'OPEN',createdAt:'2026-10-07'};
 assert.equal(tradeData.mapRequirement({...base,quantity:40,unit:'MT',containerCount:null}).quantityLabel,'40 طن');
 assert.equal(tradeData.mapRequirement(base).containers,0);
 assert.doesNotMatch(tradeData.mapRequirement(base).quantityLabel,/1 حاويات/);
});
test('a generic flour packing answer preserves the selected product variant',()=>{
 const d=draft.answerRequirement(draft.draftFromFeed(feed,'fixture'),'50 كجم من الدقيق','ar');
 assert.equal(d.data.product,'Bakery Flour');assert.equal(d.data.packing,'50kg');
 const changed=draft.answerRequirement(d,'أحتاج دقيق كامل','ar');assert.equal(changed.data.product,'Whole Wheat Flour');
});
test('reorder preserves original unit semantics and supports non-container quantities',()=>{
 for(const[unit,quantity]of [['TEU',8],['MT',12.5],['BAG',100]]){
  const w={item:{id:'trade',status:'COMPLETED',testOnly:false},commercialLock:{snapshot:{items:[{description:'Fixture',quantity,unit}],terms:{}}}};
  const d=draft.draftFromReorder(w,'retry-key');
  assert.equal(d.reorder.unit,unit);assert.equal(d.data.quantity,quantity+' '+unit);assert.equal(draft.reorderPayload(d).quantity,quantity);
 }
});

test('selected live SKU survives restored preparation, quantity review and persisted request facts',()=>{
 const context={...feed,catalogProductId:'published-product',variants:[{skuId:'selected-sku',containers:5}]};
 const initial={...draft.draftFromFeed(context,'catalog-fixture'),data:{...draft.draftFromFeed(context,'catalog-fixture').data,packing:'50kg',quantity:'8 FCL'}};
 const restored=draft.restoreComposerDraft(JSON.stringify(initial));const payload=draft.requirementPayload(restored);
 assert.equal(payload.catalogProductId,'published-product');assert.deepEqual(payload.variants,[{skuId:'selected-sku',containers:8}]);
 assert.deepEqual(payload.knownFacts.variants,payload.variants);assert.equal(payload.knownFacts.catalogProductId,payload.catalogProductId);
});
test('greetings and small talk get a friendly answer and are never stored as a field',()=>{
 for(const text of ['السلام عليكم','مرحبا كيف حالك؟','هلا والله','صباح الخير يا أستاذ','Hi, how are you?','شكرا','تمام']){
  const d=draft.answerRequirement(draft.emptyComposerDraft('home'),text,'ar');
  assert.deepEqual(d.data,{},text);
  assert.match(d.messages.at(-1).text,/منتج/,text);
 }
 assert.match(draft.answerRequirement(draft.emptyComposerDraft('home'),'السلام عليكم ورحمة الله','ar').messages.at(-1).text,/^وعليكم السلام/);
 const mixed=draft.answerRequirement(draft.emptyComposerDraft('home'),'السلام عليكم، أحتاج 5 حاويات دقيق مخابز إلى كوتونو','ar');
 assert.equal(mixed.data.destination,'كوتونو');assert.match(mixed.messages.at(-1).text,/^وعليكم السلام\. /);
 assert.equal(draft.smallTalk('دار السلام'),null);
 // Strict: unclear words are never stored as the product or any other field.
 for (const junk of ['كسبشس','ضصثق','asdfgh','هههه','خلاص','ايوه']) {const j=draft.answerRequirement(draft.emptyComposerDraft('junk'),junk,'ar');assert.equal(j.data.product,undefined,junk);assert.match(j.messages.at(-1).text,/لم يتضح لنا/);}
 const q=draft.answerRequirement({...draft.emptyComposerDraft('q'),data:{product:'سكر'}},'كثير','ar');assert.equal(q.data.quantity,undefined);
 assert.equal(draft.answerRequirement(draft.emptyComposerDraft('ok'),'بن','ar').data.product,'بن');
 assert.equal(draft.smallTalk('سلام عليكم عندي طلب'),'salam'); assert.equal(draft.smallTalk('السلام'),'salam');
});
test('AI guidance may replace a field that only holds the buyer whole sentence',()=>{
 const text='محتاجين حاجة للخرطوم بسرعة يا جماعة';
 const d=draft.answerRequirement(draft.emptyComposerDraft('home'),text,'ar');
 const g=draft.applyGuidance(d,{product:'طحين',quantity:'',destination:''},'ar',text);
 assert.notEqual(g.data.product,text);
});
test('questions are answered, never stored, and the AI reply leads the next question',()=>{
 const start=draft.emptyComposerDraft('home');
 const q=draft.answerRequirement(start,'كم سعر الطن عندكم؟','ar');
 assert.deepEqual(q.data,{});assert.match(q.messages.at(-1).text,/عرض سبتليون المكتوب/);assert.match(q.messages.at(-1).text,/منتج/);
 assert.equal(draft.needsAI(start,q,'كم سعر الطن عندكم؟'),true);
 const g=draft.applyGuidance(q,{product:'',quantity:'',destination:'',packing:'',incoterm:'',payment:''},'ar','كم سعر الطن عندكم؟','السعر يصلك في العرض المكتوب.','question');
 assert.match(g.messages.at(-1).text,/^السعر يصلك في العرض المكتوب\.\n\nأي منتج تحتاج؟$/);
 assert.equal(draft.needsAI(start,draft.answerRequirement(start,'السلام عليكم','ar'),'السلام عليكم'),false);
});
test('a complaint is never kept as a field, and the AI reply leads',()=>{
 const base={...draft.emptyComposerDraft('home'),data:{product:'Wheat Flour',packing:'50kg',quantity:'5 FCL',destination:'كوتونو'}};
 const text='انتم بطيئين جدا في الرد';
 const d=draft.answerRequirement(base,text,'ar');
 assert.equal(Object.values(d.data).includes(text),false);
 const g=draft.applyGuidance(d,{product:'',quantity:'',destination:'',packing:'',incoterm:'',payment:''},'ar',text,'نعتذر عن التأخير، سنهتم بطلبك.','other');
 assert.equal(Object.values(g.data).includes(text),false);assert.match(g.messages.at(-1).text,/^نعتذر/);
});
test('a correction the AI marks as changed replaces the earlier value; the app asks the next question, not the AI',()=>{
 const base={...draft.emptyComposerDraft('home'),data:{product:'Wheat Flour',packing:'50kg',quantity:'5 FCL',destination:'كوتونو'},messages:[{role:'user',text:'x'},{role:'assistant',text:'y'}]};
 const d=draft.answerRequirement(base,'لا خليها 10 حاويات وإلى لومي','ar');
 const g=draft.applyGuidance(d,{product:'Wheat Flour',quantity:'10 حاويات',destination:'لومي',packing:'',incoterm:'',payment:''},'ar','لا خليها 10 حاويات وإلى لومي','تمام، 10 حاويات إلى لومي. ما حجم التعبئة؟','request',['quantity','destination']);
 assert.equal(g.data.quantity,'10 FCL');assert.equal(g.data.destination,'لومي');
 assert.equal(g.messages.at(-1).text,'تمام، 10 حاويات إلى لومي.\n\nسؤال أخير: السعر شاملًا الشحن والتأمين حتى لومي (CIF)، أم عند ميناء التحميل وتتولى أنت الشحن (FOB)؟');
 const same=draft.applyGuidance(d,{product:'دقيق',quantity:'',destination:'',packing:'',incoterm:'',payment:''},'ar','x','', 'request',[]);
 assert.equal(same.data.product,'Wheat Flour');
 assert.deepEqual(Object.keys(draft.aiContext(base)),['fields','history']);
});
test('a trade term named inside a question is not taken as the choice',()=>{
 const d=draft.answerRequirement({...draft.emptyComposerDraft('home'),data:{product:'Wheat Flour',destination:'جيبوتي'}},'حوالي 10 حاويات، بس ايش الفرق بين CIF و FOB؟','ar');
 assert.equal(d.data.quantity,'10 FCL');assert.equal(d.data.incoterm,undefined);
 assert.equal(draft.answerRequirement(d,'CIF','ar').data.incoterm,'CIF');
});

// Chat rules (3 December 2026): three essentials, «ما أدري» accepted, no question repeated word for word.
test('Ahmed\'s chat: no loop, «ما أدري» gets help for the destination, then the trade term is asked once',()=>{
 let d=draft.emptyComposerDraft('ahmed');const said=[];
 for(const text of ['السلام عليكم ابغى دقيق خبازو','50 كجم','كثير','5 حاويات','ما ادري']){d=draft.answerRequirement(d,text,'ar');said.push(d.messages.at(-1).text);}
 said.splice(1,1);assert.equal(d.data.packing,'50kg');
 assert.equal(d.data.application,'Bakery');assert.equal(d.data.quantity,'5 FCL');assert.deepEqual(d.unknown,[]);
 assert.match(said[0],/^وعليكم السلام[^]*وزن الشوال/);assert.match(said[1],/ويبقى تحديد الكمية/);assert.match(said[2],/^سجّلنا 5 حاويات\.\n\nإلى أي مدينة أو ميناء/);
 // The destination is needed for a price: the first «ما أدري» gets help, not a skip.
 assert.equal(said[3],'لا بأس.\n\nيكفي اسم البلد، مثل السودان أو السعودية.');
 // Every question was different from the one before it.
 for(let i=1;i<said.length;i++)assert.notEqual(said[i],said[i-1]);
 d=draft.answerRequirement(d,'بورتسودان','ar');
 assert.equal(d.data.destination,'بورتسودان');assert.deepEqual(d.unknown,[]);assert.deepEqual(draft.missingRequirementFields(d.data),[]);
 assert.match(d.messages.at(-1).text,/^سجّلنا بورتسودان\.\n\nسؤال أخير: السعر شاملًا الشحن والتأمين حتى بورتسودان \(CIF\)، أم عند ميناء التحميل وتتولى أنت الشحن \(FOB\)؟$/);
 assert.equal(draft.chatNext(d),'incoterm');
 assert.match(draft.answerRequirement({...d,asked:{},data:{...d.data,destination:undefined}},'كسلا','ar').messages.at(-1).text,/السعر البحري إلى كسلا ينتهي في ميناء بورتسودان[^]*حتى ميناء بورتسودان \(CIF\)/);
 const both=draft.answerRequirement(d,'سعّروا لي الاثنين','ar');
 assert.equal(both.data.incoterm,undefined);assert.deepEqual(both.unknown,['incoterm']);assert.equal(draft.chatNext(both),undefined);
 assert.match(both.messages.at(-1).text,/^سجّلنا طلب سعرين: CIF وFOB\.\n\nاكتمل طلبك/);
 const cif=draft.answerRequirement(d,'CIF','ar');assert.equal(cif.data.incoterm,'CIF');assert.match(cif.messages.at(-1).text,/اكتمل طلبك/);
 // A second «ما أدري» about the destination leaves it open, and the request cannot be sent without it.
 let open=draft.answerRequirement(draft.answerRequirement({...draft.emptyComposerDraft('x'),data:{product:'Sugar',quantity:'2 FCL'}},'ما ادري','ar'),'ما ادري','ar');
 assert.ok(open.unknown.includes('destination'));assert.throws(()=>draft.requirementPayload(open),/الوجهة/);
});
test('an unclear answer gets another wording, then options, then is left for the team',()=>{
 let d={...draft.emptyComposerDraft('q'),data:{product:'Sugar'}};
 d=draft.answerRequirement(d,'السكر','ar');const first=d.messages.at(-1).text;
 d=draft.answerRequirement(d,'كثير','ar');const second=d.messages.at(-1).text;
 d=draft.answerRequirement(d,'والله كثير','ar');const third=d.messages.at(-1).text;
 assert.notEqual(first,second);assert.notEqual(second,third);assert.match(third,/اختر الأقرب/);
 d=draft.answerRequirement(d,'كثيير','ar');assert.ok(d.unknown.includes('quantity'));assert.match(d.messages.at(-1).text,/مع الفريق/);
});
test('the local reader understands Kassala, a single container and number words',()=>{
 for(const [text,field,value] of [['كسلا','destination','كسلا'],['الى كسلا','destination','كسلا'],['حاوية','quantity','1 FCL'],['حاويه وحده','quantity','1 FCL'],['ألف طن','quantity','1000 MT'],['خمسمائة طن','quantity','500 MT'],['حاويتين','quantity','2 FCL']])
  assert.equal(input.extractRequirement(text)[field],value,text);
 for(const text of ['ما أدري','مادري','لا اعرف','مش متأكد','بعدين','حسب العرض','ما ادري والله'.replace(' والله','')])assert.equal(draft.isUnknownAnswer(text),true,text);
 for(const text of ['5 حاويات','بورتسودان','دقيق'])assert.equal(draft.isUnknownAnswer(text),false,text);
});
test('«خليها 200 بدل 100» changes the quantity and keeps its unit',()=>{
 const base={...draft.emptyComposerDraft('fix'),data:{product:'Sugar',quantity:'100 MT',destination:'جدة'}};
 assert.equal(draft.answerRequirement(base,'خليها 200 بدل 100','ar').data.quantity,'200 MT');
 assert.equal(draft.answerRequirement({...base,data:{...base.data,quantity:'5 FCL'}},'خليها 8','ar').data.quantity,'8 FCL');
});
test('the field the AI marks as not decided is left open, not asked again',()=>{
 let d={...draft.emptyComposerDraft('ai'),data:{product:'Wheat Flour',packing:'50kg'}};
 d=draft.answerRequirement(d,'كم','ar');
 const before={...d};const answered=draft.answerRequirement(before,'والله ما ندري للحين','ar');
 const g=draft.applyGuidance(answered,{product:'Wheat Flour',quantity:'غير محدد',destination:''},'ar','والله ما ندري للحين','ولا يهمك.','request',[],'quantity');
 assert.ok(g.unknown.includes('quantity'));assert.match(g.messages.at(-1).text,/^ولا يهمك\.\n\nإلى أي مدينة أو ميناء/);
});
test('a trade term and payment the buyer did not choose are sent as not decided',()=>{
 const d={...draft.emptyComposerDraft('terms'),data:{product:'Sugar',quantity:'2 FCL',destination:'كسلا'},unknown:[]};
 const p=draft.requirementPayload(d);
 assert.equal(p.incoterm,'CIF');assert.equal(p.paymentPreference,'OTHER');
 assert.equal(p.knownFacts.fieldStatus.incoterm,'QUOTE_CIF_AND_FOB');assert.equal(p.knownFacts.fieldStatus.payment,'TEAM_ASSUMES');
 assert.match(p.knownFacts.notes,/شرط الشحن: لم يحدده المشتري؛ سعّروا CIF وFOB/);assert.match(p.knownFacts.notes,/تحويل بنكي/);
 const chosen=draft.requirementPayload({...d,data:{...d.data,incoterm:'FOB',payment:'T/T'}});
 assert.equal(chosen.incoterm,'FOB');assert.equal(chosen.knownFacts.fieldStatus.incoterm,'BUYER');assert.doesNotMatch(chosen.knownFacts.notes,/شرط الشحن/);
});

test('heavy goods use the standard 20-foot container; flour in tons also shows as containers',()=>{
 const d={...draft.emptyComposerDraft('std'),data:{product:'دقيق قمح',packing:'50kg',quantity:'300 MT',destination:'كسلا'},unknown:['incoterm']};
 assert.equal(draft.standardContainer(d.data),'20');assert.equal(draft.approxContainers(d.data),12);
 const f=draft.requirementPayload(d).knownFacts;
 assert.equal(f.fieldStatus.containerSize,'PRODUCT_STANDARD');assert.match(f.notes,/حجم الحاوية: 20 قدم \(القياسية لهذا المنتج\)، نحو 12 حاوية/);assert.doesNotMatch(f.notes,/افتراض.*حجم الحاوية/);
 assert.equal(draft.standardContainer({product:'Sunflower oil'}),undefined);
});
test('flour: type and bag weight asked right after the product, required, with no «لا أعرف»',()=>{
 let d=draft.answerRequirement(draft.emptyComposerDraft('pk'),'ابغى دقيق','ar');
 assert.equal(draft.chatNext(d),'packing');assert.match(d.messages.at(-1).text,/أي نوع دقيق، وكم وزن الشوال؟/);
 const unsure=draft.answerRequirement(d,'لا أعرف','ar');assert.equal(draft.chatNext(unsure),'packing');assert.ok(!(unsure.unknown||[]).includes('packing'));
 let tries=d;for(const t of ['كثير','والله','هههه','ممم'])tries=draft.answerRequirement(tries,t,'ar');assert.equal(draft.chatNext(tries),'packing');
 const bad=draft.answerRequirement(d,'انتم بطيئين','ar');assert.equal(bad.data.packing,undefined);
 const kg=draft.answerRequirement(d,'25 كجم','ar');assert.equal(kg.data.packing,'25kg');assert.equal(draft.chatNext(kg),'quantity');
 assert.equal(draft.chatNext({data:{product:'سكر'}}),'quantity');
});

test('the chat takes the place after «to», not where the goods or the buyer come from',()=>{
 const to=t=>input.extractRequirement(t).destination;
 for(const[text,want]of[['5 حاويات دقيق من مصر إلى السودان','السودان'],['دقيق من مصر لجدة','جدة'],['أحتاج دقيق للسودان','السودان'],['انا من السودان وعايز الشحن الى دوالا','دوالا'],['دقيق من مصر',undefined],['انا تاجر من السودان','السودان'],['إلى جنوب السودان','جنوب السودان'],['من جنوب السودان','جنوب السودان'],
  ['بدل بورتسودان عايزها دوالا','دوالا'],['خليها دبي','دبي'],['farine de Port-Saïd vers Dakar','dakar'],['flour from Egypt to Mombasa','mombasa'],['to Riyadh please','riyadh'],['لليمن','اليمن'],['نيجيرا','نيجيريا']])assert.equal(to(text),want,text);
 const d={...draft.emptyComposerDraft('x'),data:{product:'Wheat Flour',packing:'50kg',quantity:'5 FCL',destination:'بورتسودان'}};
 assert.equal(draft.answerRequirement(d,'بدل بورتسودان عايزها دوالا','ar').data.destination,'دوالا');
});
test('an unknown quantity never stops the request, and is marked as not decided',()=>{
 let d={...draft.emptyComposerDraft('x'),data:{product:'Wheat Flour',packing:'50kg',destination:'بورتسودان',incoterm:'CIF'}};
 d=draft.answerRequirement(d,"I don’t know",'en');assert.ok(!d.unknown?.includes('quantity'));
 d=draft.answerRequirement({...d,asked:{...d.asked,quantity:3}},"I don’t know",'en');
 assert.ok(d.unknown.includes('quantity'));assert.deepEqual(draft.missingComposerFields(d),[]);
 const sent=draft.requirementPayload(d,'en');assert.equal(sent.quantity,'1 FCL');assert.equal(sent.knownFacts.fieldStatus.quantity,'NOT_DECIDED');assert.equal(sent.knownFacts.language,'en');assert.match(sent.knownFacts.notes,/لم يحددها المشتري/);
});
test('quantities are read as buyers write them, and inland countries are priced to a port',()=>{
 for(const[text,want]of[['5 containers',{amount:5,unit:'FCL'}],['5 conteneurs',{amount:5,unit:'FCL'}],['40 tonnes',{amount:40,unit:'MT'}],['40 طنًا',{amount:40,unit:'MT'}],['5',null]])assert.deepEqual(draft.quantityDetails(text),want,text);
 assert.equal(draft.corridorPort('uganda','en'),'Mombasa');assert.equal(draft.corridorPort('النيجر','ar'),'كوتونو');assert.equal(draft.corridorPort('nigeria','en'),'');assert.equal(draft.corridorPort('كسلا','ar'),'بورتسودان');
 assert.match(draft.requirementQuestion('incoterm','en',null,0,{destination:'uganda'}),/ends at the port of Mombasa.*separately/s);
 assert.doesNotMatch(draft.requirementQuestion('packing','fr',null,0,{product:'Wheat Flour',application:'Bakery'}),/type de farine/);
});
test('a saved request reads as names in the buyer\'s language, with both prices when both were asked for',()=>{
 const row={id:'r',product:'Wheat Flour',containerCount:1,incoterm:'CIF',deliveryPort:'dakar',paymentPreference:'OTHER',status:'SUBMITTED',createdAt:'2026-12-27T00:00:00Z',knownFacts:{fieldStatus:{incoterm:'QUOTE_CIF_AND_FOB'}}};
 const show=lang=>{globalThis.testPageLang=lang;const r=tradeData.mapRequirement(row);return[r.product,r.quantityLabel,r.incoterm,r.destination,r.payment]};
 assert.deepEqual(show('ar'),['دقيق قمح','حاوية واحدة','CIF + FOB','Dakar','تُناقش في العرض']);
 assert.deepEqual(show('fr').slice(0,4),['Farine de blé','1 conteneur','CIF + FOB','Dakar']);assert.equal(show('en')[1],'1 container');delete globalThis.testPageLang;
});
