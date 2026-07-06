ALTER TABLE public.support_tickets DROP CONSTRAINT IF EXISTS support_tickets_service_check;
ALTER TABLE public.support_tickets ADD CONSTRAINT support_tickets_service_check CHECK (service = ANY (ARRAY['wharp'::text, 'horda'::text, 'hit'::text, 'polus'::text]));

ALTER TABLE public.telegram_sessions ADD COLUMN IF NOT EXISTS start_param text;

CREATE OR REPLACE FUNCTION public.operator_services(_user_id uuid)
 RETURNS text[]
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT CASE
    WHEN public.has_role(_user_id, 'admin')
      THEN ARRAY['wharp','horda','hit','polus']::text[]
    ELSE COALESCE(
      (SELECT array_agg(DISTINCT service ORDER BY service)
         FROM public.user_roles
        WHERE user_id = _user_id AND role = 'operator' AND service IS NOT NULL),
      ARRAY[]::text[]
    )
  END
$function$;