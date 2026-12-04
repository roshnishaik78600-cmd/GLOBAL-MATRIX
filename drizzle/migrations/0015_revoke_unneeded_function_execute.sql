REVOKE EXECUTE ON FUNCTION public.grant_allowlisted_admin() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.is_mfa_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_mfa_admin() TO authenticated, service_role;