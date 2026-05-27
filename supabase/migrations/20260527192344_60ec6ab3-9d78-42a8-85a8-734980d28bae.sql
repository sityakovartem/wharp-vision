
-- Tighten USING to only allow updating tickets that are currently open
DROP POLICY IF EXISTS "anyone can close own ticket" ON public.support_tickets;

CREATE POLICY "anyone can close open ticket"
ON public.support_tickets
FOR UPDATE
TO anon, authenticated
USING (status = 'open')
WITH CHECK (status IN ('open', 'closed'));

-- Trigger function does not need SECURITY DEFINER; revoke execute from clients
CREATE OR REPLACE FUNCTION public.support_tickets_protect_immutable()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  NEW.id := OLD.id;
  NEW.subject := OLD.subject;
  NEW.created_at := OLD.created_at;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.support_tickets_protect_immutable() FROM PUBLIC, anon, authenticated;
