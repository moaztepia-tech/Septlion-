-- The platform's missing links (second expert review, 29 Dec 2026):
-- 1. a request sent from the site becomes a request the team can quote;
-- 2. an issued offer can be revised or withdrawn, and a deal cancelled before shipping;
-- 3. a private offer link the founder sends on WhatsApp, and claiming the request with a confirmed email;
-- 4. the team is told when an offer is accepted, a claim opened or a receipt confirmed.
-- Apply together with the matching trade-api release.

-- 1. Site request -> request ---------------------------------------------------------------
create or replace function core.convert_demand_submission(p_id uuid)
returns text language plpgsql security definer set search_path=core,public,pg_temp as $$
declare s public."DemandRfqSubmission"%rowtype;v_id text:='guest-'||p_id;t text;nums text[];v_unit text;v_qty numeric;v_now timestamp(3):=current_timestamp;
begin
 select * into s from public."DemandRfqSubmission" where id=p_id for update;
 if not found then raise exception 'submission_not_found';end if;
 if exists(select 1 from core."RFQ" where id=v_id) then return v_id;end if;
 -- The buyer writes the amount freely. It is counted only when it holds one clear number and unit;
 -- otherwise the team reads the buyer's own words («2 trucks»).
 t:=lower(translate(s.quantity,'٠١٢٣٤٥٦٧٨٩٫','0123456789.'));
 t:=regexp_replace(t,'([0-9])[,٬]([0-9]{3})(?![0-9])','\1\2','g');
 nums:=array(select (regexp_matches(t,'[0-9]+(?:\.[0-9]+)?','g'))[1]);
 v_unit:=case when t~'truck|شاحن|camion|cami' then null when t~'fcl|حاوي|container|conteneur|contentor' then 'FCL' when t~'طن|\mton|\mmt\M|tonel' then 'MT' when t~'كجم|كيلو|\mkg' then 'KG' end;
 if cardinality(nums)=1 and v_unit is not null and length(nums[1])<=12 then v_qty:=nums[1]::numeric;end if;
 if v_qty is null or v_qty<=0 or v_qty>1000000000 or (v_unit='FCL' and (v_qty<>trunc(v_qty) or v_qty>100000)) then v_qty:=null;v_unit:=null;end if;
 insert into core."Organization"(id,name,country,"organizationType",status,"createdAt","updatedAt") values(v_id,s."companyName",s.country,'BUYER','ACTIVE',v_now,v_now);
 insert into core."QualifiedRequirement"(id,"organizationId",source,"sourceContext",status,product,market,quantity,unit,"containerCount","deliveryCountry","deliveryPort",incoterm,packing,"knownFacts","createdAt","updatedAt")
  values(v_id,v_id,'INTERNAL',jsonb_build_object('channel','septlion.com','demandSubmissionId',s.id,'intakeReference',s.reference,'buyer',jsonb_build_object('name',s."contactName",'company',s."companyName",'email',nullif(s.email,''),'whatsapp',s.phone,'verifiedBy','NONE')),
   'QUALIFIED',s.product,s.country,v_qty,v_unit,case when v_unit='FCL' then v_qty::int end,s.country,s."destinationPort",s.incoterm,case when nullif(s.packing,'') is not null then jsonb_build_object('display',s.packing) end,
   jsonb_strip_nulls(jsonb_build_object('note',nullif(s.notes,''),'quantityText',case when v_qty is null then s.quantity end,'deliveryWindow',nullif(s."deliveryWindow",''))),s."createdAt",v_now);
 insert into core."RFQ"(id,"requirementId","buyerOrgId","supplierOrgId","sectorId",reference,status,"deliveryCountry","deliveryPort",incoterm,"createdAt","updatedAt")
  values(v_id,v_id,v_id,'septlion-operator','sector-general-trade',s.reference,'OPEN',s.country,s."destinationPort",s.incoterm,s."createdAt",v_now);
 update public."DemandRfqSubmission" set status='CONVERTED',"updatedAt"=now() where id=p_id;
 update public."DemandTask" set status='DONE',"updatedAt"=now() where "signalId"=s."signalId" and status in ('OPEN','IN_PROGRESS');
 return v_id;
end $$;
revoke all on function core.convert_demand_submission(uuid) from public,anon,authenticated;
grant execute on function core.convert_demand_submission(uuid) to service_role;

-- Runs before the alert (triggers fire by name), so the alert links to the request itself.
-- A failure here never loses the buyer's request: it stays in the workbench as before.
create or replace function core.on_demand_submission_convert() returns trigger
language plpgsql security definer set search_path=core,public,pg_temp as $$
begin
 perform core.convert_demand_submission(NEW.id);return NEW;
exception when others then raise warning 'convert_demand_submission(%) failed: %',NEW.reference,sqlerrm;return NEW;
end $$;
revoke all on function core.on_demand_submission_convert() from public,anon,authenticated;
drop trigger if exists convert_submission_to_request on public."DemandRfqSubmission";
create trigger convert_submission_to_request after insert on public."DemandRfqSubmission" for each row execute function core.on_demand_submission_convert();

-- The older workbench task is opened after the insert; the request now waits in one place only.
create or replace function core.on_converted_task() returns trigger
language plpgsql security definer set search_path=core,public,pg_temp as $$
begin
 if NEW.status='OPEN' and exists(select 1 from public."DemandRfqSubmission" where "signalId"=NEW."signalId" and status='CONVERTED') then NEW.status:='DONE';end if;
 return NEW;
end $$;
revoke all on function core.on_converted_task() from public,anon,authenticated;
drop trigger if exists converted_request_task on public."DemandTask";
create trigger converted_request_task before insert on public."DemandTask" for each row execute function core.on_converted_task();

create or replace function public.on_demand_submission_team_alert()
returns trigger
language plpgsql
security definer
set search_path = public, core, pg_temp
as $$
begin
  perform public.queue_team_alert(
    'demand_page',
    NEW.reference,
    'طلب جديد من مشترٍ: ' || coalesce(NEW.product, 'منتج') || ' — ' || coalesce(NEW.country, ''),
    concat_ws(E'\n',
      'وصل طلب جديد من صفحات الطلب في septlion.com',
      'المرجع: ' || NEW.reference,
      'المنتج: ' || coalesce(NEW.product, '-'),
      'الكمية: ' || coalesce(NEW.quantity, '-'),
      'الدولة: ' || coalesce(NEW.country, '-') || coalesce(' / ' || nullif(NEW."destinationPort", ''), ''),
      'الشركة: ' || coalesce(NEW."companyName", '-'),
      'الاسم: ' || coalesce(NEW."contactName", '-'),
      'واتساب/هاتف: ' || coalesce(NEW.phone, '-'),
      'البريد: ' || coalesce(nullif(NEW.email, ''), '-'),
      case when coalesce(NEW.notes, '') <> '' then 'ملاحظات: ' || left(NEW.notes, 500) end,
      '',
      'افتح الطلب: https://www.septlion.com/' || case when exists(select 1 from core."RFQ" where id = 'guest-' || NEW.id)
        then 'operations/?rfq=guest-' || NEW.id else 'demand-intelligence/workbench/' end
    )
  );
  return NEW;
end;
$$;

create or replace function core.on_rfq_team_alert()
returns trigger
language plpgsql
security definer
set search_path = core, public, pg_temp
as $$
declare
  q record;
  b jsonb;
  place text;
begin
  if NEW."supplierOrgId" is distinct from 'septlion-operator' then return NEW; end if;
  select product, quantity, unit, "containerCount", market, "deliveryCountry", "deliveryPort", incoterm, "sourceContext"
    into q from core."QualifiedRequirement" where id = NEW."requirementId";
  -- A request sent from the site already has its own alert.
  if q."sourceContext" ? 'demandSubmissionId' then return NEW; end if;
  b := coalesce(q."sourceContext"->'buyer', '{}'::jsonb);
  place := coalesce(nullif(NEW."deliveryCountry", ''), nullif(q."deliveryCountry", ''), q.market, '-')
        || coalesce(' / ' || nullif(coalesce(NEW."deliveryPort", q."deliveryPort"), ''), '');
  perform public.queue_team_alert(
    'customer_site',
    NEW.reference,
    'طلب جديد من مشترٍ: ' || coalesce(q.product, 'منتج') || ' — ' || place,
    concat_ws(E'\n',
      'وصل طلب جديد من موقع العملاء septlion.com',
      'المرجع: ' || NEW.reference,
      'المنتج: ' || coalesce(q.product, '-'),
      'الكمية: ' || coalesce(trim(trailing '.' from trim(trailing '0' from q.quantity::text)) || ' ' || coalesce(q.unit, ''), '-'),
      'الوجهة: ' || place,
      'شرط التسليم: ' || coalesce(NEW.incoterm, q.incoterm, '-'),
      'الشركة: ' || coalesce(b->>'company', '-'),
      'الاسم: ' || coalesce(b->>'name', '-'),
      'واتساب: ' || coalesce(b->>'whatsapp', '-'),
      'البريد: ' || coalesce(b->>'email', '-'),
      '',
      'افتح الطلب: https://www.septlion.com/operations?rfq=' || NEW.id
    )
  );
  perform public.call_team_function('push-demand-alert', jsonb_build_object('event', 'NEW_RFQ', 'reference', NEW.reference));
  return NEW;
exception when others then
  raise warning 'on_rfq_team_alert(%) failed: %', NEW.reference, sqlerrm;
  return NEW;
end;
$$;

do $$ declare s record;begin
 for s in select id,reference from public."DemandRfqSubmission" where status in ('RECEIVED','QUALIFYING','QUALIFIED') loop
  begin perform core.convert_demand_submission(s.id);exception when others then raise warning 'convert % failed: %',s.reference,sqlerrm;end;
 end loop;
end $$;

-- 2. Revise, withdraw, cancel ---------------------------------------------------------------
create or replace function core.revise_septlion_offer(p_offer_id text,p_user_id text,p_expected_revision integer,p_snapshot jsonb,p_currency text,p_valid_until timestamp)
returns jsonb language plpgsql security definer set search_path=core,pg_catalog,extensions as $$
declare o core."SeptlionOffer"%rowtype;r core."SeptlionOfferRevision"%rowtype;h text;n int;t timestamp(3):=current_timestamp;v_rev text:=gen_random_uuid()::text;
begin
 perform core.require_trade_actor(p_user_id,'septlion-operator',true);
 select * into o from core."SeptlionOffer" where id=p_offer_id and "operatorOrgId"='septlion-operator' for update;
 if not found then raise exception 'offer_not_found';end if;
 h:=encode(extensions.digest(convert_to(p_snapshot::text,'UTF8'),'sha256'::text),'hex');
 select * into r from core."SeptlionOfferRevision" where "offerId"=o.id and "revisionNo"=o."currentRevision";
 if o.status='REVISED' and o."currentRevision"=p_expected_revision+1 and r."snapshotHash"=h then return jsonb_build_object('offerId',o.id,'revision',o."currentRevision",'idempotent',true);end if;
 if o."currentRevision" is distinct from p_expected_revision then raise exception 'revision_changed';end if;
 if o.status not in ('ISSUED','REVISED','WITHDRAWN') then raise exception 'offer_not_revisable';end if;
 if p_valid_until is null or p_valid_until<=t then raise exception 'offer_expired';end if;
 n:=o."currentRevision"+1;
 update core."SeptlionOfferRevision" set status='SUPERSEDED' where id=r.id;
 insert into core."SeptlionOfferRevision"(id,"offerId","revisionNo",status,snapshot,"snapshotHash","issuedById","issuedAt","createdAt") values(v_rev,o.id,n,'ISSUED',p_snapshot,h,p_user_id,t,t);
 update core."SeptlionOffer" set status='REVISED',"currentRevision"=n,currency=p_currency,"validUntil"=p_valid_until,"updatedAt"=t where id=o.id;
 update core."RFQ" set status='QUOTED',"updatedAt"=t where id=o."rfqId";
 insert into core."Notification"(id,"organizationId",type,title,body,"entityType","entityId","createdAt") values(gen_random_uuid()::text,o."buyerOrgId",'QUOTE','نسخة جديدة من العرض','حدّثنا عرض السعر لطلبك. راجع النسخة الجديدة قبل القبول.','QUOTE',o.id,t);
 insert into core."AuditLog"(id,"organizationId","userId",action,"entityType","entityId",metadata,"createdAt") values(gen_random_uuid()::text,'septlion-operator',p_user_id,'UPDATE','SeptlionOffer',o.id,jsonb_build_object('revision',n),t);
 return jsonb_build_object('offerId',o.id,'revisionId',v_rev,'revision',n,'snapshotHash',h,'idempotent',false);
end $$;

create or replace function core.withdraw_septlion_offer(p_offer_id text,p_user_id text,p_expected_revision integer)
returns jsonb language plpgsql security definer set search_path=core,pg_catalog as $$
declare o core."SeptlionOffer"%rowtype;t timestamp(3):=current_timestamp;
begin
 perform core.require_trade_actor(p_user_id,'septlion-operator',true);
 select * into o from core."SeptlionOffer" where id=p_offer_id and "operatorOrgId"='septlion-operator' for update;
 if not found then raise exception 'offer_not_found';end if;
 if o."currentRevision" is distinct from p_expected_revision then raise exception 'revision_changed';end if;
 if o.status='WITHDRAWN' then return jsonb_build_object('offerId',o.id,'idempotent',true);end if;
 if o.status not in ('ISSUED','REVISED') then raise exception 'offer_not_revisable';end if;
 update core."SeptlionOffer" set status='WITHDRAWN',"updatedAt"=t where id=o.id;
 update core."SeptlionOfferRevision" set status='SUPERSEDED' where "offerId"=o.id and "revisionNo"=o."currentRevision";
 update core."RFQ" set status='NEGOTIATING',"updatedAt"=t where id=o."rfqId";
 insert into core."Notification"(id,"organizationId",type,title,body,"entityType","entityId","createdAt") values(gen_random_uuid()::text,o."buyerOrgId",'QUOTE','سُحب عرض السعر','لم يعد هذا العرض متاحًا للقبول. نتواصل معك بعرض محدث.','QUOTE',o.id,t);
 insert into core."AuditLog"(id,"organizationId","userId",action,"entityType","entityId",metadata,"createdAt") values(gen_random_uuid()::text,'septlion-operator',p_user_id,'UPDATE','SeptlionOffer',o.id,jsonb_build_object('withdrawn',true,'revision',o."currentRevision"),t);
 return jsonb_build_object('offerId',o.id,'idempotent',false);
end $$;

create or replace function core.cancel_trade_transaction(p_transaction_id text,p_user_id text,p_expected_version integer,p_note text)
returns jsonb language plpgsql security definer set search_path=core,pg_catalog as $$
declare x core."TradeTransaction"%rowtype;t timestamp(3):=current_timestamp;v_seq int;
begin
 perform core.require_trade_actor(p_user_id,'septlion-operator',true);
 if length(btrim(coalesce(p_note,''))) not between 5 and 1000 then raise exception 'invalid_execution_input';end if;
 select * into x from core."TradeTransaction" where id=p_transaction_id and "supplierOrgId"='septlion-operator' for update;
 if not found then raise exception 'transaction_not_found';end if;
 if x.status='CANCELLED' then return jsonb_build_object('transactionId',x.id,'status','CANCELLED','idempotent',true);end if;
 if p_expected_version is distinct from x.version then raise exception 'stale_transaction';end if;
 if x.status not in ('COMMITTED','IN_EXECUTION','READY_TO_SHIP') or exists(select 1 from core."TradeSupplyBatch" where "transactionId"=x.id and status not in ('WAITING','IN_EXECUTION','READY_TO_SHIP')) then raise exception 'cancel_not_available';end if;
 update core."TradeTransaction" set status='CANCELLED',version=version+1,"updatedAt"=t where id=x.id;
 update core."RFQ" set status='CANCELLED',"updatedAt"=t where id=(select o."rfqId" from core."CommercialLock" l join core."SeptlionOffer" o on o.id=l."offerId" where l.id=x."commercialLockId");
 select coalesce(max(sequence),0)+1 into v_seq from core."TradeEvent" where "transactionId"=x.id;
 insert into core."TradeEvent"(id,"transactionId",sequence,type,visibility,"actorOrgId","actorUserId","occurredAt",payload,"idempotencyKey","createdAt") values(gen_random_uuid()::text,x.id,v_seq,'TRANSACTION_CANCELLED','BUYER','septlion-operator',p_user_id,t,jsonb_build_object('note',btrim(p_note),'testOnly',x."testOnly"),'cancel:'||x.id,t);
 insert into core."Notification"(id,"organizationId",type,title,body,"entityType","entityId","createdAt") values(gen_random_uuid()::text,x."buyerOrgId",'TRANSACTION',case when x."testOnly" then 'TEST — إلغاء المحاكاة' else 'أُلغيت الصفقة' end,btrim(p_note),'TRANSACTION',x.id,t);
 insert into core."AuditLog"(id,"organizationId","userId",action,"entityType","entityId",before,after,metadata,"createdAt") values(gen_random_uuid()::text,'septlion-operator',p_user_id,'STATUS_CHANGE','TradeTransaction',x.id,jsonb_build_object('status',x.status),jsonb_build_object('status','CANCELLED'),jsonb_build_object('note',btrim(p_note)),t);
 return jsonb_build_object('transactionId',x.id,'status','CANCELLED','version',x.version+1,'idempotent',false);
end $$;

-- 3. Private offer link ----------------------------------------------------------------------
-- Only the token's fingerprint is stored. The link shows the offer; accepting still needs a confirmed email.
create table if not exists core."OfferLink"(
 id text primary key default gen_random_uuid()::text,
 "offerId" text not null references core."SeptlionOffer"(id) on delete cascade,
 "tokenHash" text not null unique,
 "createdById" text not null,
 "createdAt" timestamp(3) not null default current_timestamp,
 "expiresAt" timestamp(3) not null,
 "lastOpenedAt" timestamp(3),
 "openCount" integer not null default 0
);
create index if not exists "OfferLink_offerId_idx" on core."OfferLink"("offerId");
alter table core."OfferLink" enable row level security;
revoke all on core."OfferLink" from public,anon,authenticated;
grant select,insert,update on core."OfferLink" to service_role;

create or replace function core.open_offer_link(p_token_hash text)
returns text language plpgsql security definer set search_path=core,pg_catalog as $$
declare v_offer text;
begin
 update core."OfferLink" l set "lastOpenedAt"=current_timestamp,"openCount"="openCount"+1 from core."SeptlionOffer" o
  where l."tokenHash"=p_token_hash and l."expiresAt">current_timestamp and o.id=l."offerId" and o.status in ('ISSUED','REVISED','ACCEPTED') returning o.id into v_offer;
 return v_offer;
end $$;

-- Moves the request behind a link into the account of the buyer who opened it. The account's email is
-- confirmed by the Auth server (p_email) and must be the one on the request when the buyer gave one.
-- Only a request nobody confirmed yet can move: a site request, or one sent from a guest session.
create or replace function core.claim_offer_link(p_token_hash text,p_user_id text,p_org_id text,p_email text)
returns jsonb language plpgsql security definer set search_path=core,pg_catalog as $$
declare v_offer core."SeptlionOffer"%rowtype;v_mail text;v_id text;
begin
 perform core.require_trade_actor(p_user_id,p_org_id);
 v_id:=core.open_offer_link(p_token_hash);
 if v_id is null then raise exception 'offer_link_invalid';end if;
 select * into v_offer from core."SeptlionOffer" where id=v_id for update;
 if v_offer."buyerOrgId"=p_org_id then return jsonb_build_object('offerId',v_offer.id,'idempotent',true);end if;
 if p_org_id='septlion-operator' or nullif(btrim(coalesce(p_email,'')),'') is null then raise exception 'confirm_email';end if;
 if v_offer.status='ACCEPTED' or exists(select 1 from core."Membership" m join auth.users u on u.id::text=m."userId" where m."organizationId"=v_offer."buyerOrgId" and (u.email_confirmed_at is not null or u.phone_confirmed_at is not null)) then raise exception 'offer_link_taken';end if;
 select lower(nullif(btrim("sourceContext"->'buyer'->>'email'),'')) into v_mail from core."QualifiedRequirement" where id=v_offer."requirementId" for update;
 if v_mail is not null and v_mail<>lower(btrim(p_email)) then raise exception 'offer_email_mismatch';end if;
 update core."QualifiedRequirement" set "organizationId"=p_org_id,"sourceContext"=jsonb_set("sourceContext",'{buyer}',coalesce("sourceContext"->'buyer','{}'::jsonb)||jsonb_build_object('email',lower(btrim(p_email)),'verifiedBy','EMAIL')),"updatedAt"=current_timestamp where id=v_offer."requirementId";
 update core."RFQ" set "buyerOrgId"=p_org_id,"updatedAt"=current_timestamp where id=v_offer."rfqId";
 update core."SeptlionOffer" set "buyerOrgId"=p_org_id,"updatedAt"=current_timestamp where id=v_offer.id;
 update core."Notification" set "organizationId"=p_org_id,"userId"=null where "organizationId"=v_offer."buyerOrgId" and "entityId" in (v_offer.id,v_offer."rfqId");
 -- A new account is called «Buyer» until its owner writes a name: the documents carry the company of the request.
 update core."Organization" n set name=o.name,country=coalesce(n.country,o.country),"updatedAt"=current_timestamp from core."Organization" o where n.id=p_org_id and n.name='Buyer' and o.id=v_offer."buyerOrgId" and o.id like 'guest-%';
 insert into core."AuditLog"(id,"organizationId","userId",action,"entityType","entityId",metadata,"createdAt") values(gen_random_uuid()::text,p_org_id,p_user_id,'UPDATE','SeptlionOffer',v_offer.id,jsonb_build_object('claimedFrom',v_offer."buyerOrgId"),current_timestamp);
 return jsonb_build_object('offerId',v_offer.id,'idempotent',false);
end $$;
revoke all on function core.revise_septlion_offer(text,text,integer,jsonb,text,timestamp),core.withdraw_septlion_offer(text,text,integer),core.cancel_trade_transaction(text,text,integer,text),core.open_offer_link(text),core.claim_offer_link(text,text,text,text) from public,anon,authenticated;
grant execute on function core.revise_septlion_offer(text,text,integer,jsonb,text,timestamp),core.withdraw_septlion_offer(text,text,integer),core.cancel_trade_transaction(text,text,integer,text),core.open_offer_link(text),core.claim_offer_link(text,text,text,text) to service_role;

-- 4. Alerts ------------------------------------------------------------------------------------
create or replace function core.on_trade_event_alert() returns trigger
language plpgsql security definer set search_path=core,public,pg_temp as $$
declare t record;kind text;act text:=NEW.payload->'batchInput'->>'action';
begin
 kind:=case when NEW.type='TRANSACTION_COMMITTED' then 'قبل المشتري العرض'
  when NEW.type='CLAIM_OPENED' or act='CLAIM_OPEN' then 'مطالبة جديدة من المشتري'
  when NEW.type='RECEIPT_ACCEPTED' then 'أكد المشتري الاستلام' end;
 if kind is null and NEW.type<>'CLAIM_RESOLVED' then return NEW;end if;
 -- On acceptance the deal is marked as a test only after this event, so the locked copy is read.
 select x.id,x."buyerOrgId",r.reference,q.product,l.snapshot->>'testOnly'='true' as test into t
  from core."TradeTransaction" x join core."CommercialLock" l on l.id=x."commercialLockId" join core."SeptlionOffer" o on o.id=l."offerId"
  join core."RFQ" r on r.id=o."rfqId" join core."QualifiedRequirement" q on q.id=o."requirementId" where x.id=NEW."transactionId";
 if t.id is null then return NEW;end if;
 if kind is null then
  insert into core."Notification"(id,"organizationId",type,title,body,"entityType","entityId","createdAt") values(gen_random_uuid()::text,t."buyerOrgId",'CLAIM','تمت معالجة مطالبتك',coalesce(NEW.payload->>'note','راجع المعالجة ثم أكد الاستلام.'),'TRANSACTION',t.id,current_timestamp);
  return NEW;
 end if;
 perform public.queue_team_alert('customer_site','trade-'||NEW.id,case when t.test then 'اختبار: ' else '' end||kind||' — '||t.reference,
  concat_ws(E'\n',kind,'المرجع: '||t.reference,'المنتج: '||t.product,left(coalesce(NEW.payload->>'description',NEW.payload->'batchInput'->>'note'),500),'','افتح الصفقة: https://www.septlion.com/operations/?tab=deals&transactionId='||t.id));
 return NEW;
exception when others then raise warning 'trade alert % failed: %',NEW.id,sqlerrm;return NEW;
end $$;
revoke all on function core.on_trade_event_alert() from public,anon,authenticated;
drop trigger if exists trade_event_alert on core."TradeEvent";
create trigger trade_event_alert after insert on core."TradeEvent" for each row execute function core.on_trade_event_alert();

-- 5. Corrections ---------------------------------------------------------------------------------
-- A reorder keeps the buyer's name and number, and drops the old split when the amount changes.
create or replace function core.reorder_trade_transaction(p_transaction_id text,p_buyer_org_id text,p_user_id text,p_quantity numeric default null)
returns jsonb language plpgsql security definer set search_path=core,pg_catalog,public as $$
declare v_now timestamp(3):=current_timestamp; v_old_req core."QualifiedRequirement"%rowtype; v_old_rfq core."RFQ"%rowtype; v_new_req text:=gen_random_uuid()::text; v_new_rfq text:=gen_random_uuid()::text; v_ref text;
begin
 if not exists(select 1 from core."TradeTransaction" where id=p_transaction_id and "buyerOrgId"=p_buyer_org_id and status='COMPLETED') then raise exception 'reorder_not_available'; end if;
 select qr.* into v_old_req from core."QualifiedRequirement" qr join core."SeptlionOffer" o on o."requirementId"=qr.id join core."CommercialLock" l on l."offerId"=o.id join core."TradeTransaction" t on t."commercialLockId"=l.id where t.id=p_transaction_id;
 select r.* into v_old_rfq from core."RFQ" r where r."requirementId"=v_old_req.id;
 insert into core."QualifiedRequirement" select v_new_req,"buyerProfileId","buyerContactId",null,p_buyer_org_id,'REORDER',jsonb_strip_nulls(jsonb_build_object('reorderOf',p_transaction_id,'buyer',"sourceContext"->'buyer')),'QUALIFIED',product,market,coalesce(p_quantity,quantity),unit,"containerCount","septlionScale","deliveryCountry","deliveryPort","destinationCode",incoterm,"paymentPreference","targetPrice",currency,"requiredDate","knownFacts","inferredFacts","fieldStates","criticalMissing","productConfiguration",specifications,case when p_quantity is not null and packing ? 'display' then jsonb_set(packing,'{display}',to_jsonb(regexp_replace(packing->>'display','\s*×\s*[0-9.]+','','g'))) else packing end,compliance,confidence,v_now,v_now from core."QualifiedRequirement" where id=v_old_req.id;
 v_ref:='RFQ-'||to_char(v_now,'YYYYMMDDHH24MISS')||'-'||upper(substr(replace(v_new_rfq,'-',''),1,6));
 insert into core."RFQ"(id,"requirementId","buyerOrgId","supplierOrgId","sectorId",reference,status,"deliveryCountry","deliveryPort",incoterm,"requestedDocuments","requestedDate",notes,"createdAt","updatedAt") values(v_new_rfq,v_new_req,p_buyer_org_id,v_old_rfq."supplierOrgId",v_old_rfq."sectorId",v_ref,'OPEN',v_old_rfq."deliveryCountry",v_old_rfq."deliveryPort",v_old_rfq.incoterm,v_old_rfq."requestedDocuments",v_old_rfq."requestedDate",'Reorder of '||p_transaction_id,v_now,v_now);
 insert into core."RFQItem"(id,"rfqId","skuId",quantity,unit,"targetPrice","createdAt") select gen_random_uuid()::text,v_new_rfq,"skuId",case when (select count(*) from core."RFQItem" where "rfqId"=v_old_rfq.id)=1 then coalesce(p_quantity,quantity) else quantity end,unit,"targetPrice",v_now from core."RFQItem" where "rfqId"=v_old_rfq.id;
 insert into core."Notification"(id,"organizationId","userId",type,title,body,"entityType","entityId","createdAt") values(gen_random_uuid()::text,p_buyer_org_id,p_user_id,'RFQ','تم إنشاء إعادة الطلب','أعدنا فتح RFQ جديدًا من ذاكرة الصفقة السابقة.','RFQ',v_new_rfq,v_now);
 return jsonb_build_object('id',v_new_req,'rfqId',v_new_rfq,'reference',v_ref);
end $$;

create or replace function core.platform_health_snapshot_v2()
returns jsonb language sql security definer set search_path=core,pg_catalog as $$
 select core.platform_health_snapshot()||jsonb_build_object(
 'requirements',(select count(*) from core."QualifiedRequirement" where product!~*'^TEST([[:space:]—-]|$)' and id not like 'radar-req-%'),
 'openRfqs',(select count(*) from core."RFQ" r join core."QualifiedRequirement" q on q.id=r."requirementId" where r.status in ('OPEN','QUOTED','NEGOTIATING') and q.product!~*'^TEST([[:space:]—-]|$)'),
 'offers',(select count(*) from core."SeptlionOffer" o join core."QualifiedRequirement" q on q.id=o."requirementId" where q.product!~*'^TEST([[:space:]—-]|$)'),
 'activeTransactions',(select count(*) from core."TradeTransaction" where status not in ('COMPLETED','CANCELLED') and not "testOnly"),
 'completedTransactions',(select count(*) from core."TradeTransaction" where status='COMPLETED' and not "testOnly"),
 'openClaims',(select count(*) from core."TradeClaim" c join core."TradeTransaction" t on t.id=c."transactionId" where c.status in ('OPEN','UNDER_REVIEW') and not t."testOnly")
  +(select count(*) from core."TradeSupplyBatch" b join core."TradeTransaction" t on t.id=b."transactionId" where b.status='CLAIM_OPEN' and not t."testOnly"),
 'testTransactions',(select count(*) from core."TradeTransaction" where "testOnly"));
$$;

-- Only an active member of Septlion's own team edits the site's texts.
create or replace function public.site_content_save(items jsonb)
returns integer
language plpgsql
security definer
set search_path = public, core, pg_temp
as $$
declare
  uid text := auth.uid()::text;
  item jsonb;
  k text;
  v text;
  old text;
  n integer := 0;
begin
  if uid is null or not exists (
    select 1 from core."Membership" m join core."User" u on u.id = m."userId" where m."userId" = uid and u."isActive" and m."organizationId" = 'septlion-operator' and m.role::text in ('ADMIN','SALES')
  ) then
    raise exception 'يتطلب تعديل محتوى الموقع حساب فريق سبتليون.' using errcode = '42501';
  end if;
  if jsonb_typeof(items) <> 'array' or jsonb_array_length(items) > 200 then
    raise exception 'قائمة التعديلات غير صالحة.' using errcode = '22023';
  end if;
  for item in select * from jsonb_array_elements(items) loop
    k := item->>'key';
    v := btrim(coalesce(item->>'value',''));
    if k is null or k !~ '^[a-z0-9_.]{1,80}$' then
      raise exception 'مفتاح محتوى غير صالح.' using errcode = '22023';
    end if;
    if char_length(v) > 2000 then
      raise exception 'النص أطول من المسموح (2000 حرف).' using errcode = '22023';
    end if;
    select value into old from public."SiteContent" where key = k;
    if v = '' then
      if old is not null then
        delete from public."SiteContent" where key = k;
        insert into public."SiteContentHistory"(key,"oldValue","newValue","changedBy") values (k, old, null, uid);
        n := n + 1;
      end if;
    elsif old is distinct from v then
      insert into public."SiteContent"(key,value,"updatedAt","updatedBy") values (k, v, now(), uid)
        on conflict (key) do update set value = excluded.value, "updatedAt" = now(), "updatedBy" = uid;
      insert into public."SiteContentHistory"(key,"oldValue","newValue","changedBy") values (k, old, v, uid);
      n := n + 1;
    end if;
  end loop;
  return n;
end;
$$;
notify pgrst,'reload schema';
