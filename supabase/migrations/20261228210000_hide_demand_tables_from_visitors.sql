-- The public demand pages are retired, so nothing on the site reads these tables any more.
-- They held what the radar knows: demand scores, signal counts and the names of the source sites.
-- The team's screens read them through edge functions with the service role, which keeps its access.
-- Apply after the release that retires /demand/ and /intent/demand/.
REVOKE SELECT ON public."PublicDemandCluster", public."PublicDemandIntentPage" FROM anon, authenticated;
-- Production already lets only the team read this copy of buyers' requests; repeated here so a
-- rebuilt database matches. The team's radar page reads it directly, so signed-in access stays.
REVOKE SELECT ON public."PublicDemandSignal" FROM anon;
CREATE OR REPLACE FUNCTION public.is_septlion_team() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $function$
 select exists(select 1 from core."Membership" m join core."User" u on u.id=m."userId" where u."isActive" and m."userId"=auth.uid()::text and m."organizationId"='septlion-operator' and m.role::text in ('ADMIN','SALES'))
$function$;
DROP POLICY IF EXISTS "public_read_demand_projection" ON public."PublicDemandSignal";
DROP POLICY IF EXISTS team_read_demand_signal ON public."PublicDemandSignal";
CREATE POLICY team_read_demand_signal ON public."PublicDemandSignal" FOR SELECT TO authenticated USING (public.is_septlion_team());
-- The site reads only the texts, not which team member saved them.
REVOKE SELECT ON public."SiteContent" FROM anon, authenticated;
GRANT SELECT (key, value) ON public."SiteContent" TO anon, authenticated;
