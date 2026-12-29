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
