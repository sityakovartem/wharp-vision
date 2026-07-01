REVOKE EXECUTE ON FUNCTION public.operator_services(uuid) FROM anon, PUBLIC;
GRANT EXECUTE ON FUNCTION public.operator_services(uuid) TO authenticated, service_role;