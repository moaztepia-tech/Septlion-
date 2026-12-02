-- Visitor details for the team: city, language, system, browser, campaign
-- source and time on page. Still no cookies and no IP address: country and
-- city come from the network header or the browser's time zone.
alter table core."SiteVisit"
  add column if not exists city text,
  add column if not exists lang text,
  add column if not exists os text,
  add column if not exists browser text,
  add column if not exists source text,
  add column if not exists seconds integer;

-- Today's visitors one by one, newest first: where they came from, what they
-- used, the pages in order, time on site and how far they went with a request.
create or replace function core.site_visit_today(p_day date default null)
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
      min(at) first_at, max(at) last_at,
      max(country) country, max(city) city, max(lang) lang,
      max(device) device, max(os) os, max(browser) browser,
      max(referrer) referrer, max(source) source,
      count(*) filter (where path not like '/e/%') views,
      coalesce(sum(seconds), 0) seconds,
      (array_agg(path order by at) filter (where path not like '/e/%'))[1:30] pages,
      bool_or(path = '/e/request-open') request_open,
      bool_or(path = '/e/request-sent') request_sent,
      bool_or(path = '/e/request-error') request_error,
      bool_or(path = '/e/request-whatsapp' or path like '/e/wa/%') whatsapp,
      bool_or(path like '/e/email/%') email
    from v group by visitor
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', left(visitor, 6), 'first', first_at, 'last', last_at,
    'country', country, 'city', city, 'lang', lang, 'device', device, 'os', os, 'browser', browser,
    'referrer', referrer, 'source', source, 'views', views,
    -- time on site: the recorded seconds, or the gap between first and last page when longer
    'seconds', greatest(seconds, extract(epoch from last_at - first_at)::int),
    'pages', coalesce(to_jsonb(pages), '[]'::jsonb),
    'requestOpen', request_open, 'requestSent', request_sent, 'requestError', request_error,
    'whatsapp', whatsapp, 'email', email) order by last_at desc), '[]'::jsonb)
  from (select * from per order by last_at desc limit 200) x;
$$;
revoke all on function core.site_visit_today(date) from public, anon, authenticated;
grant execute on function core.site_visit_today(date) to service_role;
notify pgrst, 'reload schema';
