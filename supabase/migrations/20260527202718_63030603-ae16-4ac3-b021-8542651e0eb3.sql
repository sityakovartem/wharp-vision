-- Roles
CREATE TYPE public.app_role AS ENUM ('operator', 'admin');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users see own roles" ON public.user_roles
  FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;
REVOKE ALL ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO anon, authenticated, service_role;

-- Extend support_tickets
ALTER TABLE public.support_tickets
  ADD COLUMN IF NOT EXISTS topic text,
  ADD COLUMN IF NOT EXISTS operator_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS closed_at timestamptz,
  ADD COLUMN IF NOT EXISTS first_response_at timestamptz,
  ADD COLUMN IF NOT EXISTS rating smallint CHECK (rating BETWEEN 1 AND 5),
  ADD COLUMN IF NOT EXISTS rating_comment text,
  ADD COLUMN IF NOT EXISTS rated_at timestamptz;

CREATE INDEX IF NOT EXISTS idx_support_tickets_status ON public.support_tickets(status);
CREATE INDEX IF NOT EXISTS idx_support_tickets_created_at ON public.support_tickets(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_support_tickets_topic ON public.support_tickets(topic);
CREATE INDEX IF NOT EXISTS idx_support_messages_ticket ON public.support_messages(ticket_id, created_at);

-- Update immutable trigger to handle roles + rating
CREATE OR REPLACE FUNCTION public.support_tickets_protect_immutable()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE
  is_op boolean := COALESCE(public.has_role(auth.uid(), 'operator'), false);
BEGIN
  NEW.id := OLD.id;
  NEW.subject := OLD.subject;
  NEW.created_at := OLD.created_at;
  NEW.updated_at := now();

  IF OLD.status = 'open' AND NEW.status = 'closed' AND NEW.closed_at IS NULL THEN
    NEW.closed_at := now();
  END IF;

  IF NOT is_op THEN
    -- Clients (anon/auth without operator role): cannot change operational fields
    NEW.topic := OLD.topic;
    NEW.operator_id := OLD.operator_id;
    NEW.first_response_at := OLD.first_response_at;
    IF OLD.status = 'closed' THEN
      -- After close: only rating fields may move
      NEW.status := OLD.status;
      NEW.closed_at := OLD.closed_at;
    END IF;
  END IF;

  -- Stamp rated_at when rating set/changed
  IF NEW.rating IS DISTINCT FROM OLD.rating AND NEW.rating IS NOT NULL THEN
    NEW.rated_at := now();
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS tr_support_tickets_immutable ON public.support_tickets;
CREATE TRIGGER tr_support_tickets_immutable
BEFORE UPDATE ON public.support_tickets
FOR EACH ROW EXECUTE FUNCTION public.support_tickets_protect_immutable();

-- Update RLS for support_tickets
DROP POLICY IF EXISTS "anyone can close open ticket" ON public.support_tickets;
DROP POLICY IF EXISTS "anyone can read tickets" ON public.support_tickets;
DROP POLICY IF EXISTS "anyone can create tickets" ON public.support_tickets;

CREATE POLICY "read tickets" ON public.support_tickets
  FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY "create tickets" ON public.support_tickets
  FOR INSERT TO anon, authenticated WITH CHECK (true);

CREATE POLICY "client updates own ticket" ON public.support_tickets
  FOR UPDATE TO anon, authenticated
  USING (status IN ('open','closed'))
  WITH CHECK (status IN ('open','closed'));

CREATE POLICY "operators update tickets" ON public.support_tickets
  FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'operator'))
  WITH CHECK (public.has_role(auth.uid(), 'operator'));

-- support_messages: allow operators to post
DROP POLICY IF EXISTS "users can post messages" ON public.support_messages;
DROP POLICY IF EXISTS "anyone can read messages" ON public.support_messages;

CREATE POLICY "read messages" ON public.support_messages
  FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY "clients post user messages" ON public.support_messages
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    sender = 'user'
    AND EXISTS (SELECT 1 FROM public.support_tickets t WHERE t.id = ticket_id AND t.status = 'open')
  );

CREATE POLICY "operators post operator messages" ON public.support_messages
  FOR INSERT TO authenticated
  WITH CHECK (
    sender = 'operator'
    AND public.has_role(auth.uid(), 'operator')
  );

-- Auto-stamp first_response_at
CREATE OR REPLACE FUNCTION public.set_first_response()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.sender = 'operator' THEN
    UPDATE public.support_tickets
      SET first_response_at = COALESCE(first_response_at, now()),
          operator_id = COALESCE(operator_id, auth.uid())
      WHERE id = NEW.ticket_id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS tr_set_first_response ON public.support_messages;
CREATE TRIGGER tr_set_first_response
AFTER INSERT ON public.support_messages
FOR EACH ROW EXECUTE FUNCTION public.set_first_response();

-- Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.support_tickets;