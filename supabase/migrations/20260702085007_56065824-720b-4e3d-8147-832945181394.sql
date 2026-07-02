
-- 1. user_flags table
CREATE TABLE public.user_flags (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  is_senior boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.user_flags TO authenticated;
GRANT ALL ON public.user_flags TO service_role;
ALTER TABLE public.user_flags ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read own or admin"
  ON public.user_flags FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.has_role(auth.uid(),'admin'));

-- 2. is_senior helper
CREATE OR REPLACE FUNCTION public.is_senior(_user_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT COALESCE((SELECT is_senior FROM public.user_flags WHERE user_id = _user_id), false)
$$;

-- 3. tighten support_tickets UPDATE policy
DROP POLICY IF EXISTS "operators update tickets" ON public.support_tickets;
CREATE POLICY "operators update tickets"
  ON public.support_tickets FOR UPDATE
  TO authenticated
  USING (
    public.has_role(auth.uid(),'admin')
    OR public.is_senior(auth.uid())
    OR (
      public.can_access_service(auth.uid(), service)
      AND (operator_id IS NULL OR operator_id = auth.uid())
    )
  )
  WITH CHECK (
    public.has_role(auth.uid(),'admin')
    OR public.is_senior(auth.uid())
    OR (
      public.can_access_service(auth.uid(), service)
      AND (operator_id IS NULL OR operator_id = auth.uid())
    )
  );

-- 4. tighten operator message insert
DROP POLICY IF EXISTS "operators post operator messages" ON public.support_messages;
CREATE POLICY "operators post operator messages"
  ON public.support_messages FOR INSERT TO authenticated
  WITH CHECK (
    sender = 'operator'
    AND EXISTS (
      SELECT 1 FROM public.support_tickets t
      WHERE t.id = support_messages.ticket_id
        AND public.can_access_service(auth.uid(), t.service)
        AND (
          public.has_role(auth.uid(),'admin')
          OR public.is_senior(auth.uid())
          OR t.operator_id IS NULL
          OR t.operator_id = auth.uid()
        )
    )
  );
