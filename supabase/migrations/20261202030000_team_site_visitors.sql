-- Team dashboard reads visitor details straight from the database, signed in.
-- Only an active Septlion team member (ADMIN or SALES) may call it.
create or replace function public.team_site_visitors(p_day date default null, p_live boolean default false)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, core, pg_temp
as $$
declare
  uid text := auth.uid()::text;
begin
  if uid is null or not exists (
    select 1 from core."Membership" m join core."Organization" o on o.id = m."organizationId"
    where m."userId" = uid and m."organizationId" = 'septlion-operator'
      and m.role::text in ('ADMIN','SALES') and o.status::text = 'ACTIVE'
  ) then
    raise exception 'يتطلب عرض الزوار حساب فريق سبتليون.' using errcode = '42501';
  end if;
  return core.site_visit_people(p_day, p_live);
end;
$$;
revoke all on function public.team_site_visitors(date, boolean) from public, anon;
grant execute on function public.team_site_visitors(date, boolean) to authenticated;
notify pgrst, 'reload schema';
