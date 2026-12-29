-- The public demand pages are retired, so nothing on the site reads these tables any more.
-- They held what the radar knows: demand scores, signal counts and the names of the source sites.
-- The team's screens read them through edge functions with the service role, which keeps its access.
-- Apply after the release that retires /demand/ and /intent/demand/.
REVOKE SELECT ON public."PublicDemandCluster", public."PublicDemandIntentPage" FROM anon, authenticated;
