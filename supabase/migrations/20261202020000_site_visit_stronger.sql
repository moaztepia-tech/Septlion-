-- Stronger visitor tracking for the team (still no cookies and no IP address):
--  * uid: a random first-party id the site keeps in the visitor's browser
--    (localStorage), so a returning visitor is recognised on later days and
--    their earlier visits are joined to the request they send.
--  * scroll: how far down the page they scrolled (percent).
--  * label: the text of a button or link they clicked.
--  * ref: the reference of a request they sent.
alter table core."SiteVisit"
  add column if not exists uid text,
  add column if not exists scroll smallint,
  add column if not exists label text,
  add column if not exists ref text;
create index if not exists "SiteVisit_uid_idx" on core."SiteVisit"(uid) where uid is not null;

-- Team alerts for visitors, on the same email and phone channels as request alerts.
alter table public."TeamAlert" drop constraint if exists "TeamAlert_source_check";
alter table public."TeamAlert" add constraint "TeamAlert_source_check"
  check (source in ('demand_page','customer_site','test','site_visitor'));

create or replace function core.site_visit_alert(p_reference text, p_subject text, p_body text)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public."TeamAlert"(source, reference, channel, subject, body)
  select 'site_visitor', left(p_reference, 120), c, left(p_subject, 200), left(p_body, 1500)
  from unnest(array['email','whatsapp']) c
  on conflict (reference, channel) do nothing;
  if found then perform public.call_team_function('notify-team', jsonb_build_object('reference', p_reference)); end if;
exception when others then
  raise warning 'site_visit_alert(%) failed: %', p_reference, sqlerrm;
end;
$$;
revoke all on function core.site_visit_alert(text, text, text) from public, anon, authenticated;
grant execute on function core.site_visit_alert(text, text, text) to service_role;

-- Visitors of a day one by one (default today), newest first. For returning
-- visitors: the first day they were seen and how many days they came.
-- p_live = true keeps only those active in the last 5 minutes.
drop function if exists core.site_visit_today(date);
create or replace function core.site_visit_today(p_day date default null, p_live boolean default false)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  with d as (select coalesce(p_day, (now() at time zone 'utc')::date) d),
  v as (select s.* from core."SiteVisit" s, d where s.day = d.d),
  per as (
    select visitor,
      max(uid) uid,
      min(at) first_at, max(at) last_at,
      max(country) country, max(city) city, max(lang) lang,
      max(device) device, max(os) os, max(browser) browser,
      max(referrer) referrer, max(source) source,
      count(*) filter (where path not like '/e/%') views,
      coalesce(sum(seconds), 0) seconds,
      max(scroll) scroll,
      (array_agg(path order by at) filter (where path not like '/e/%'))[1:30] pages,
      (array_agg(path order by at desc) filter (where path not like '/e/%'))[1] current_page,
      (array_agg(distinct label) filter (where label is not null))[1:15] clicks,
      max(ref) ref,
      bool_or(path = '/e/request-open') request_open,
      bool_or(path = '/e/request-sent') request_sent,
      bool_or(path = '/e/request-error') request_error,
      bool_or(path = '/e/request-whatsapp' or path like '/e/wa/%') whatsapp,
      bool_or(path like '/e/email/%') email
    from v group by visitor
  ),
  pick as (select * from per where not p_live or last_at > now() - interval '5 minutes' order by last_at desc limit 200),
  hist as (
    select s.uid, min(s.day) first_day, count(distinct s.day) days, max(s.ref) any_ref
    from core."SiteVisit" s where s.uid in (select uid from pick where uid is not null) group by s.uid
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', left(p.visitor, 6), 'first', p.first_at, 'last', p.last_at,
    'country', p.country, 'city', p.city, 'lang', p.lang, 'device', p.device, 'os', p.os, 'browser', p.browser,
    'referrer', p.referrer, 'source', p.source, 'views', p.views,
    -- time on site: the recorded seconds, or the gap between first and last page when longer
    'seconds', greatest(p.seconds, extract(epoch from p.last_at - p.first_at)::int),
    'scroll', p.scroll, 'current', p.current_page,
    'pages', coalesce(to_jsonb(p.pages), '[]'::jsonb), 'clicks', coalesce(to_jsonb(p.clicks), '[]'::jsonb),
    'firstSeen', h.first_day, 'daysSeen', coalesce(h.days, 1), 'ref', coalesce(p.ref, h.any_ref),
    'requestOpen', p.request_open, 'requestSent', p.request_sent, 'requestError', p.request_error,
    'whatsapp', p.whatsapp, 'email', p.email) order by p.last_at desc), '[]'::jsonb)
  from pick p left join hist h on h.uid = p.uid;
$$;
revoke all on function core.site_visit_today(date, boolean) from public, anon, authenticated;
grant execute on function core.site_visit_today(date, boolean) to service_role;
notify pgrst, 'reload schema';
