// The platform's missing links, on a database rebuilt from the migrations: a site request becomes a
// request the team can quote, an offer can be revised, withdrawn and claimed by a private link, a deal
// can be cancelled, and the team hears about every step the buyer takes.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readdir,readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
import {pgcrypto} from '@electric-sql/pglite/contrib/pgcrypto';
const dir=new URL('../supabase/migrations/',import.meta.url);
test('site request to quote, private link, acceptance, cancel, claim and alerts',async()=>{
 const pg=new PGlite({extensions:{pgcrypto}});
await pg.exec(`create extension pgcrypto; create schema extensions; create schema auth; create schema vault; create schema cron; create schema net; create schema graphql_public;
 create role anon; create role authenticated; create role service_role bypassrls; create role authenticator; create role supabase_admin; create role postgres_role;
 create function auth.uid() returns uuid language sql as 'select null::uuid'; create function auth.role() returns text language sql as 'select null::text'; create function auth.jwt() returns jsonb language sql as 'select null::jsonb';
 create table auth.users(id uuid primary key, email text, phone text, phone_confirmed_at timestamptz, email_confirmed_at timestamptz);
 create table vault.secrets(id uuid primary key default gen_random_uuid(), name text unique, secret text, created_at timestamptz default now());
 create view vault.decrypted_secrets as select id,name,secret as decrypted_secret,created_at from vault.secrets;
 create function vault.create_secret(s text, n text default null, d text default null) returns uuid language sql as $$ insert into vault.secrets(name,secret) values(n,s) returning id $$;
 create function cron.schedule(a text,b text,c text) returns bigint language sql as 'select 1::bigint';
 create function cron.unschedule(a text) returns boolean language sql as 'select true';
 create function net.http_post(url text, body jsonb default '{}', params jsonb default '{}', headers jsonb default '{}', timeout_milliseconds int default 5000) returns bigint language sql as 'select 1::bigint';
 create function net.http_get(url text, params jsonb default '{}', headers jsonb default '{}', timeout_milliseconds int default 5000) returns bigint language sql as 'select 1::bigint';
 create table net._http_response(id bigint, status_code int, content text, created timestamptz);
 create function extensions.digest(t text, a text) returns bytea language sql as 'select public.digest(t,a)';
 create function extensions.digest(t bytea, a text) returns bytea language sql as 'select public.digest(t,a)';
 create function extensions.gen_random_bytes(n int) returns bytea language sql as 'select public.gen_random_bytes(n)';
 set app.septlion_project_url='https://example.supabase.co'; set app.septlion_anon_key='test'; set app.septlion_vapid_private='test'; set app.septlion_operator_key_hash='${'0'.repeat(64)}';`);
 
 const files=(await readdir(dir)).filter(f=>f.endsWith('.sql')).sort();
 for(const f of files){
  const sql=(await readFile(new URL(f,dir),'utf8')).replace(/create extension if not exists (pg_cron|pg_net)[^;]*;/gi,'').replace(/ALTER ROLE authenticator SET[^;]*;/gi,'').replace(/NOTIFY pgrst[^;]*;/gi,'');
  try{await pg.exec(sql)}catch(e){assert.fail(f+': '+e.message)}
 }

 const rows=async(s,p=[])=>(await pg.query(s,p)).rows,one=async(s,p)=>(await rows(s,p))[0]?.v;
 const alerts=async()=>(await rows(`select subject from public."TeamAlert" where channel='email' order by "createdAt",id`)).map(r=>r.subject);
 await pg.exec(`insert into core."Organization"(id,name,"organizationType",status,"updatedAt") values('septlion-operator','op','BOTH','ACTIVE',now()) on conflict do nothing;
  insert into core."Sector"(id,code,name,"updatedAt") values('sector-general-trade','G','G',now()) on conflict do nothing;
  insert into core."User"(id,email,"passwordHash","isActive","updatedAt") values('op','o@x.invalid','T',true,now());
  insert into core."Membership"(id,"userId","organizationId",role) values('n','op','septlion-operator','SALES');`);
 const send=async(quantity,email)=>(await rows(`select * from public.create_public_demand_rfq($1)`,[JSON.stringify({productKey:'wheat_flour',product:'دقيق قمح',companyName:'شركة النيل',contactName:'سارة',phone:'+249111222333',email,country:'السودان',destinationPort:'بورتسودان',quantity,incoterm:'CIF',packing:'شوال 50 كجم',notes:'الدفع: اعتماد مستندي',channel:'customer_site'})]))[0];

 // Every site request can be quoted, and its alert opens it.
 const amounts={'3 FCL':['3.0000','FCL',3],'١٢ حاوية':['12.0000','FCL',12],'1,500 طن':['1500.0000','MT',null],'2 trucks':[null,null,null],'62.5 طن في 2 شاحنة':[null,null,null],'5 حاويات':['5.0000','FCL',5],'500 kg':['500.0000','KG',null]};
 for(const [text,want] of Object.entries(amounts)){
  const sent=await send(text);
  const q=(await rows(`select r.id,r.status,q.quantity,q.unit,q."containerCount" c,q."knownFacts"->>'quantityText' raw,q."sourceContext"->'buyer'->>'whatsapp' wa from core."RFQ" r join core."QualifiedRequirement" q on q.id=r."requirementId" where r.reference=$1 and r."supplierOrgId"='septlion-operator'`,[sent.reference??sent.rfq_reference]))[0];
  assert.ok(q,'converted: '+text);assert.equal(q.status,'OPEN');assert.deepEqual([q.quantity,q.unit,q.c],want,text);
  assert.equal(q.raw,want[0]?null:text);assert.equal(q.wa,'+249111222333');
 }
 assert.deepEqual(await rows(`select "taskType",status,count(*)::int from public."DemandTask" where status in ('OPEN','IN_PROGRESS') group by 1,2`),[],'no second inbox');
 const a1=await rows(`select body from public."TeamAlert" where channel='email'`);
 assert.equal(a1.length,7,'one alert for each request');assert.match(a1[0].body,/operations\/\?rfq=guest-/);
 await pg.exec('delete from public."TeamAlert"');

 const first=await one(`select id v from core."RFQ" where "deliveryCountry"='السودان' order by "createdAt",id limit 1`);
 const snap=p=>JSON.stringify({testOnly:false,issueKey:'k'+p,items:[{quantity:3,unit:'FCL',unitPrice:p}],terms:{}});
 const issue=async(id,ago='7 days')=>one(`select core.issue_septlion_offer($1,'op',$2,'USD',(current_timestamp+$3::interval)::timestamp) v`,[id,snap(1),ago]);
 const revise=(o,n,p)=>one(`select core.revise_septlion_offer($1,'op',$2,$3,'USD','2099-01-01') v`,[o,n,snap(p)]);
 const withdraw=(o,n)=>one(`select core.withdraw_septlion_offer($1,'op',$2) v`,[o,n]);
 const accept=(o,org,u,n)=>one(`select core.accept_trade_offer_v3($1,$2,$3,$4,'COMMERCIAL') v`,[o,org,u,n]);
 const person=async(id,email,confirmed)=>{const uid='00000000-0000-4000-8000-0000000000'+id;await pg.query(`insert into auth.users(id,email,email_confirmed_at) values($1,$2,$3)`,[uid,email,confirmed?new Date().toISOString():null]);const v=await one(`select core.provision_trade_identity($1,$2) v`,[uid,email]);return[uid,v.membership.organizationId];};
 const link=async(offer,hash,days=5)=>pg.query(`insert into core."OfferLink"("offerId","tokenHash","createdById","expiresAt") values($1,$2,'op',current_timestamp+$3*interval '1 day')`,[offer,hash,days]);
 const claim=(h,p,mail)=>one(`select core.claim_offer_link($1,$2,$3,$4) v`,[h,p[0],p[1],mail]);

 // An expired offer is renewed with a new version; an old version or a withdrawn offer cannot be accepted.
 const {offerId:o}=await issue(first,'-1 day'),org='guest-'+first.slice(6);
 assert.equal((await revise(o,1,2)).revision,2);assert.equal((await revise(o,1,2)).idempotent,true);
 await assert.rejects(revise(o,1,3),/revision_changed/);
 await withdraw(o,2);assert.equal((await withdraw(o,2)).idempotent,true);
 await link(o,'h1');await link(o,'old',-1);
 assert.equal(await one(`select core.open_offer_link('h1') v`),null,'a withdrawn offer is not shown');
 assert.equal((await revise(o,2,4)).revision,3);
 assert.equal(await one(`select core.open_offer_link('h1') v`),o);
 assert.equal(await one(`select core.open_offer_link('old') v`),null);assert.equal(await one(`select core.open_offer_link('nope') v`),null);

 // The link moves the request into one confirmed account, once.
 const buyer=await person('01','buyer@x.test',true),other=await person('02','other@x.test',true);
 await assert.rejects(claim('nope',buyer,'buyer@x.test'),/offer_link_invalid/);
 await assert.rejects(claim('h1',buyer,null),/confirm_email/);
 await claim('h1',buyer,'buyer@x.test');assert.equal((await claim('h1',buyer,'buyer@x.test')).idempotent,true);
 await assert.rejects(claim('h1',other,'other@x.test'),/offer_link_taken/);
 assert.equal(await one(`select "buyerOrgId" v from core."RFQ" where id=$1`,[first]),buyer[1]);
 assert.equal(await one(`select name v from core."Organization" where id=$1`,[buyer[1]]),'شركة النيل');
 assert.ok(await one(`select count(*)::int v from core."Notification" where "organizationId"=$1`,[buyer[1]])>=3);
 await assert.rejects(accept(o,other[1],other[0],3),/offer_not_found/);
 await assert.rejects(accept(o,buyer[1],buyer[0],2),/revision_changed/);
 const deal=await accept(o,buyer[1],buyer[0],3);
 assert.deepEqual((await alerts()).map(s=>s.split(' — ')[0]),['قبل المشتري العرض']);
 await assert.rejects(revise(o,3,5),/offer_not_revisable/);await assert.rejects(withdraw(o,3),/offer_not_revisable/);

 // The email the buyer gave decides who may take the request.
 await send('4 FCL','Real@x.test');const second=await one(`select "requirementId" v from core."QualifiedRequirement" q join core."RFQ" r on r."requirementId"=q.id where q."sourceContext"->'buyer'->>'email' ilike 'real@x.test'`);
 const {offerId:o2}=await issue(second);await link(o2,'h2');
 await assert.rejects(claim('h2',other,'other@x.test'),/offer_email_mismatch/);
 const real=await person('03','real@x.test',true);await claim('h2',real,'real@x.test');

 // Cancel before shipping only; the counters follow.
 const cancel=(t,v,n='لم يصل الدفع')=>one(`select core.cancel_trade_transaction($1,'op',$2,$3) v`,[t,v,n]);
 await assert.rejects(cancel(deal.transactionId,99),/stale_transaction/);
 assert.equal((await one(`select core.platform_health_snapshot_v2() v`)).activeTransactions,1);
 assert.equal((await cancel(deal.transactionId,1)).status,'CANCELLED');assert.equal((await cancel(deal.transactionId,1)).idempotent,true);
 assert.equal((await one(`select core.platform_health_snapshot_v2() v`)).activeTransactions,0);
 const d2=await accept(o2,real[1],real[0],1);await pg.query(`update core."TradeTransaction" set status='SHIPPED' where id=$1`,[d2.transactionId]);
 await assert.rejects(cancel(d2.transactionId,1),/cancel_not_available/);

 // Claim, its answer to the buyer, receipt, and a reorder that still knows the buyer.
 await pg.query(`update core."TradeTransaction" set status='RECEIPT_REVIEW' where id=$1`,[d2.transactionId]);
 const c=await one(`select core.open_trade_claim_v2($1,$2,$3,'شوالات تالفة',1,'claim-key-00001') v`,[d2.transactionId,real[1],real[0]]);
 let ver=await one(`select version v from core."TradeTransaction" where id=$1`,[d2.transactionId]);
 await one(`select core.resolve_trade_claim_v2($1,$2,'op','خصم من الفاتورة',$3) v`,[d2.transactionId,c.claimId,ver]);
 assert.equal(await one(`select body v from core."Notification" where "organizationId"=$1 and title='تمت معالجة مطالبتك'`,[real[1]]),'خصم من الفاتورة');
 ver=await one(`select version v from core."TradeTransaction" where id=$1`,[d2.transactionId]);
 await one(`select core.accept_trade_receipt_v2($1,$2,$3,$4) v`,[d2.transactionId,real[1],real[0],ver]);
 const re=await one(`select core.reorder_trade_transaction_v3($1,$2,$3,6,'reorder-key-0001') v`,[d2.transactionId,real[1],real[0]]);
 assert.equal(await one(`select "sourceContext"->'buyer'->>'whatsapp' v from core."QualifiedRequirement" where id=$1`,[re.id]),'+249111222333');
 const heard=(await alerts()).map(s=>s.split(' — ')[0]);
 assert.deepEqual(heard.filter(s=>!s.startsWith('طلب جديد')),['قبل المشتري العرض','قبل المشتري العرض','مطالبة جديدة من المشتري','أكد المشتري الاستلام']);
 assert.equal(heard.filter(s=>s.startsWith('طلب جديد')).length,2,'the second request and the reorder, once each');

 // A broken conversion never loses the request, and visitors reach none of this.
 await pg.exec('alter table core."Organization" rename to "Org_off"');await send('1 FCL').catch(e=>assert.fail(e.message));await pg.exec('alter table core."Org_off" rename to "Organization"');
 for(const role of ['anon','authenticated']){
  assert.equal(await one(`select has_table_privilege($1,'core."OfferLink"','select') v`,[role]),false);
  for(const f of ['convert_demand_submission(uuid)','open_offer_link(text)','claim_offer_link(text,text,text,text)','revise_septlion_offer(text,text,integer,jsonb,text,timestamp)','cancel_trade_transaction(text,text,integer,text)'])assert.equal(await one(`select has_function_privilege($1,$2,'execute') v`,[role,'core.'+f]),false,f);
 }
 await pg.close();
});
