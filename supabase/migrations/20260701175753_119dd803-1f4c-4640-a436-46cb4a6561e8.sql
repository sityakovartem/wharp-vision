
-- Allow operators to have multiple rows (one per service)
ALTER TABLE public.user_roles DROP CONSTRAINT IF EXISTS user_roles_user_id_role_key;

-- Uniqueness: one row per (user, role, service). For admin/user (service NULL), enforce one per user via partial index.
CREATE UNIQUE INDEX IF NOT EXISTS user_roles_user_role_service_uidx
  ON public.user_roles (user_id, role, service)
  WHERE service IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS user_roles_user_role_noservice_uidx
  ON public.user_roles (user_id, role)
  WHERE service IS NULL;

-- Rewrite can_access_service: admin OR operator row with matching service exists
CREATE OR REPLACE FUNCTION public.can_access_service(_user_id uuid, _service text)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.has_role(_user_id, 'admin')
      OR EXISTS (
        SELECT 1 FROM public.user_roles
         WHERE user_id = _user_id
           AND role = 'operator'
           AND service = _service
      )
$$;

-- Helper: list all services an operator has access to (admins see all)
CREATE OR REPLACE FUNCTION public.operator_services(_user_id uuid)
RETURNS text[]
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE
    WHEN public.has_role(_user_id, 'admin')
      THEN ARRAY['wharp','horda','hit']::text[]
    ELSE COALESCE(
      (SELECT array_agg(DISTINCT service ORDER BY service)
         FROM public.user_roles
        WHERE user_id = _user_id AND role = 'operator' AND service IS NOT NULL),
      ARRAY[]::text[]
    )
  END
$$;

-- Admins can view all roles (needed for user management UI)
DROP POLICY IF EXISTS "admins see all roles" ON public.user_roles;
CREATE POLICY "admins see all roles"
  ON public.user_roles FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));
