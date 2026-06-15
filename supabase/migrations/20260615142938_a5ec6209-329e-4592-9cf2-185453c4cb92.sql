
-- Tighten quick_replies UPDATE: operators can only update their own non-global replies
DROP POLICY IF EXISTS "operators update quick replies" ON public.quick_replies;
CREATE POLICY "operators update quick replies" ON public.quick_replies
FOR UPDATE TO authenticated
USING (
  can_access_service(auth.uid(), service)
  AND (
    has_role(auth.uid(), 'admin'::app_role)
    OR is_global = true
    OR created_by = auth.uid()
  )
)
WITH CHECK (
  can_access_service(auth.uid(), service)
  AND (
    has_role(auth.uid(), 'admin'::app_role)
    OR (has_role(auth.uid(), 'operator'::app_role) AND created_by = auth.uid() AND is_global = false)
  )
);

-- Revoke EXECUTE on SECURITY DEFINER functions from public/anon
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, app_role) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.can_access_service(uuid, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.operator_service(uuid) FROM PUBLIC, anon;
-- Trigger functions: revoke from everyone except table owner/postgres
REVOKE EXECUTE ON FUNCTION public.set_first_response() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.support_tickets_protect_immutable() FROM PUBLIC, anon, authenticated;
