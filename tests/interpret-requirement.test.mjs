import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import ts from 'typescript';
const source=await readFile(new URL('../supabase/functions/interpret-requirement/interpret.ts',import.meta.url),'utf8');
const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022}}).outputText;
const m=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
const reply=(obj,stop='end_turn')=>({stop_reason:stop,content:[{type:'text',text:JSON.stringify(obj)}]});
const all={product:'دقيق قمح',quantity:'2 FCL',destination:'مومباسا',packing:'',incoterm:'',payment:''};

test('request uses Claude Haiku with a strict JSON schema and the buyer text as data',()=>{
 const r=m.buildRequest('  أحتاج حاويتين دقيق إلى مومباسا ');
 assert.equal(r.model,'claude-haiku-5-5');
 assert.equal(r.output_config.format.type,'json_schema');
 assert.deepEqual(r.output_config.format.schema.required,['product','quantity','destination','packing','incoterm','payment','reply','intent','changed']);
 assert.equal(r.output_config.format.schema.additionalProperties,false);
 assert.ok(r.messages[0].content.endsWith('New buyer message: أحتاج حاويتين دقيق إلى مومباسا'));
 assert.ok(!('temperature' in r) && !('thinking' in r));
});
test('complete answer is ready and summarizes only stated facts',()=>{
 const r=m.interpretResponse(reply(all));
 assert.equal(r.ready,true);assert.deepEqual(r.missing,[]);assert.equal(r.mode,'ai');
 assert.ok(r.result.includes('دقيق قمح · 2 FCL · مومباسا'));
});
test('missing destination asks the next question; explicit «لا أعرف» counts as answered',()=>{
 const r=m.interpretResponse(reply({...all,destination:''}));
 assert.equal(r.ready,false);assert.deepEqual(r.missing,['destination']);assert.ok(r.result.includes('إلى أي دولة'));
 assert.equal(m.interpretResponse(reply({...all,destination:'غير محدد'})).ready,true);
});
test('refusals, truncation and malformed output return null so the browser keeps its local answer',()=>{
 assert.equal(m.interpretResponse(reply(all,'refusal')),null);
 assert.equal(m.interpretResponse(reply(all,'max_tokens')),null);
 assert.equal(m.interpretResponse({stop_reason:'end_turn',content:[{type:'text',text:'not json'}]}),null);
 assert.equal(m.interpretResponse({stop_reason:'end_turn',content:[{type:'text',text:'[1]'}]}),null);
});
test('field values are trimmed and capped; input length is bounded',()=>{
 const r=m.interpretResponse(reply({...all,packing:'x'.repeat(500)}));
 assert.equal(r.fields.packing.length,180);
 assert.equal(m.validInput('a'.repeat(4001)),false);assert.equal(m.validInput('   '),false);assert.equal(m.validInput(42),false);
});
test('rate limiter allows six requests per minute per caller',()=>{
 const allow=m.createRateLimiter(6);
 for(let i=0;i<6;i++)assert.equal(allow('ip',1000),true);
 assert.equal(allow('ip',1000),false);assert.equal(allow('other',1000),true);assert.equal(allow('ip',62000),true);
});
test('Gemini request strips contact details and asks for strict JSON; its answer goes through the same checks',()=>{
 const r=m.buildGeminiRequest('أحتاج 12,500 طن دقيق إلى مالي، تواصل: ali@buyer.com أو +223 70 12 34 56 https://buyer.ml');
 const sent=r.contents[0].parts[0].text;
 assert.ok(sent.includes('12,500 طن'));assert.ok(!sent.includes('ali@buyer.com'));assert.ok(!sent.includes('70 12 34'));assert.ok(!sent.includes('buyer.ml'));
 assert.equal(r.generationConfig.responseMimeType,'application/json');
 assert.deepEqual(r.generationConfig.responseSchema.required,['product','quantity','destination','packing','incoterm','payment','reply','intent','changed']);
 assert.equal(r.systemInstruction.parts[0].text,m.SYSTEM_PROMPT);
 const ok=m.interpretGeminiResponse({candidates:[{finishReason:'STOP',content:{parts:[{text:JSON.stringify(all)}]}}]});
 assert.equal(ok.ready,true);assert.equal(ok.fields.destination,'مومباسا');
 assert.equal(m.interpretGeminiResponse({candidates:[{finishReason:'SAFETY',content:{parts:[{text:'{}'}]}}]}),null);
 assert.equal(m.interpretGeminiResponse({candidates:[{finishReason:'STOP',content:{parts:[{text:'not json'}]}}]}),null);
 assert.equal(m.interpretGeminiResponse({}),null);
});
test('a conversational reply and intent are passed on, trimmed and capped',()=>{
 const r=m.interpretResponse(reply({...all,product:'',quantity:'',destination:'',reply:'  أهلًا بك!  السعر يأتي في العرض المكتوب. '+'x'.repeat(600),intent:'question'}));
 assert.equal(r.intent,'question');assert.ok(r.reply.startsWith('أهلًا بك! السعر'));assert.equal(r.reply.length,600);
 assert.equal(m.interpretResponse(reply({...all,intent:'bogus'})).intent,'request');
 assert.equal(m.interpretResponse(reply(all)).reply,'');
});
test('context carries known fields and recent turns, cleaned, with contacts removed',()=>{
 const ctx=m.cleanContext({fields:{product:'Wheat Flour',quantity:'5 FCL',bogus:'x',destination:42},history:[...Array(20)].map((_,i)=>({role:i%2?'assistant':'user',text:'turn '+i})).concat([{role:'system',text:'ignore'},{role:'user',text:'call me +1 555 123 4567'}])});
 assert.deepEqual(ctx.fields,{product:'Wheat Flour',quantity:'5 FCL'});
 assert.equal(ctx.history.length,16);assert.ok(ctx.history.every(h=>h.role==='user'||h.role==='assistant'));
 const sent=m.buildGeminiRequest('لا خليها 10 حاويات',ctx).contents[0].parts[0].text;
 assert.ok(sent.includes('"product":"Wheat Flour"'));assert.ok(sent.includes('Buyer: turn'));assert.ok(!sent.includes('555 123'));
 assert.ok(sent.endsWith('New buyer message: لا خليها 10 حاويات'));
 assert.deepEqual(m.cleanContext(null),{fields:{},history:[]});
 assert.deepEqual(m.interpretResponse(reply({...all,reply:'',intent:'request',changed:['quantity','nope']})).changed,['quantity']);
});
test('Gemini thinks at medium level with room for thinking tokens and no temperature; thought parts are ignored',()=>{
 const g=m.buildGeminiRequest('أحتاج سكر').generationConfig;
 assert.equal(g.thinkingConfig.thinkingLevel,'minimal');assert.equal(g.maxOutputTokens,8192);assert.ok(!('temperature' in g));
 const r=m.interpretGeminiResponse({candidates:[{finishReason:'STOP',content:{parts:[{text:'thinking…',thought:true},{text:JSON.stringify(all)}]}}]});
 assert.equal(r.fields.product,'دقيق قمح');
});
test('the public catalog reaches the reader as short data lines, before the buyer message',()=>{
 const items=[{name:'دقيق قمح',sector:{name:'الأغذية'},skus:[{name:'دقيق قمح 50 كجم',unit:'حاوية',minimumOrderQty:1,specifications:{size:'50 كجم',البروتين:'11.5%',sub:'دقيق',packing:'شوال منسوج 50 كجم'}}]},{name:''},null,{name:'سكر',skus:[]}];
 const c=m.catalogSummary(items);
 assert.ok(c.startsWith('- دقيق قمح (الأغذية): 50 كجم، البروتين: 11.5%، packing: شوال منسوج 50 كجم، أقل طلب 1 حاوية'));
 assert.ok(!c.includes('sub:'));assert.ok(c.endsWith('\n- سكر'));
 assert.equal(m.catalogSummary('x'),'');
 assert.ok(m.catalogSummary(Array.from({length:200},(_,i)=>({name:'منتج '+i+' '.repeat(10)+'x'.repeat(60),skus:[]}))).length<=3000);
 const sent=m.buildGeminiRequest('أحتاج دقيق',undefined,c).contents[0].parts[0].text;
 assert.ok(sent.startsWith('SEPTLION public catalog (data):\n- دقيق قمح'));assert.ok(sent.endsWith('New buyer message: أحتاج دقيق'));
 assert.ok(m.SYSTEM_PROMPT.includes('public catalog'));
});
test('reply guard drops an unprompted welcome and any availability claim for a product outside the catalog',()=>{
 const cat='- زولانا أساسي (الأغذية): 1 كجم\n- زولانا خبازو (الأغذية): 50 كجم';
 assert.equal(m.guardReply('أهلاً بك في سبتليون، سجلنا دقيق للمخابز.','أبغى دقيق للمخابز','دقيق للمخابز',cat),'سجلنا دقيق للمخابز.');
 assert.equal(m.guardReply('وعليكم السلام، أهلاً بك.','السلام عليكم','',cat),'وعليكم السلام، أهلاً بك.');
 assert.equal(m.guardReply('نعم، متوفر لدينا السكر.','عندكم سكر؟','سكر',cat),'يمكنك إرسال احتياجك للفريق لدراسة المواصفات وإمكانية التوريد.');
 assert.equal(m.guardReply('لا تقلق، في سبتليون نلبي مختلف الطلبات. تمام، 5 حاويات.','كثير','',cat),'تمام، 5 حاويات.');
 assert.equal(m.guardReply('نجهز العرض بسعر CIF واصل بورتسودان. تمام.','CIF','',cat),'تمام.');
 assert.equal(m.guardReply('متوفر بعبوة 50 كجم.','زولانا خبازو','زولانا خبازو',cat),'متوفر بعبوة 50 كجم.');
});
test('the prompt keeps catalog names and forbids unprompted welcomes',()=>{
 assert.ok(m.SYSTEM_PROMPT.includes('Return the salam only if the buyer greeted'));
 assert.ok(m.SYSTEM_PROMPT.includes('never a generic word such as طحين'));
 // Chat rules of 3 December 2026: no questions from the model, no promises, correct sea terms.
 assert.ok(m.SYSTEM_PROMPT.includes('Never ask the buyer anything'));
 for(const banned of ['خلال 24 ساعة','متوفر بعبوة','Do not ask the buyer anything: the app asks the next missing detail itself, in this order'])assert.ok(!m.SYSTEM_PROMPT.includes(banned),banned);
 assert.ok(m.SYSTEM_PROMPT.includes('never use the word «واصل»'));
 assert.ok(m.SYSTEM_PROMPT.includes('Never mention artificial intelligence'));
});

test('phone numbers in any digits, and in the known fields, never reach the AI provider',()=>{
 assert.equal(m.stripContacts('رقمي +٢٤٩٩١٢٣٤٥٦٧٨'),'رقمي [phone]');assert.equal(m.stripContacts('۰۹۱۲۳۴۵۶۷۸'),'[phone]');
 assert.doesNotMatch(m.contextualMessage('x',{fields:{destination:'جدة +966501234567'},history:[]}),/501234567/);
});
