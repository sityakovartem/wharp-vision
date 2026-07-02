-- 1. Table
CREATE TABLE public.user_activity (
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  minute TIMESTAMPTZ NOT NULL,
  ip TEXT,
  user_agent TEXT,
  PRIMARY KEY (user_id, minute)
);

CREATE INDEX idx_user_activity_minute ON public.user_activity(minute DESC);
CREATE INDEX idx_user_activity_user_minute ON public.user_activity(user_id, minute DESC);

GRANT SELECT, INSERT ON public.user_activity TO authenticated;
GRANT ALL ON public.user_activity TO service_role;

ALTER TABLE public.user_activity ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users insert own activity"
  ON public.user_activity FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins read all activity"
  ON public.user_activity FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users read own activity"
  ON public.user_activity FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- 2. Heartbeat RPC
CREATE OR REPLACE FUNCTION public.record_user_activity(_ip TEXT, _ua TEXT)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid UUID := auth.uid();
BEGIN
  IF uid IS NULL THEN RETURN; END IF;
  INSERT INTO public.user_activity(user_id, minute, ip, user_agent)
  VALUES (uid, date_trunc('minute', now()), _ip, _ua)
  ON CONFLICT (user_id, minute) DO UPDATE
    SET ip = COALESCE(EXCLUDED.ip, public.user_activity.ip),
        user_agent = COALESCE(EXCLUDED.user_agent, public.user_activity.user_agent);
END;
$$;

GRANT EXECUTE ON FUNCTION public.record_user_activity(TEXT, TEXT) TO authenticated;

-- 3. Daily aggregate: minutes online + tickets closed per user, for [_from, _to)
CREATE OR REPLACE FUNCTION public.get_user_activity_daily(_from TIMESTAMPTZ, _to TIMESTAMPTZ)
RETURNS TABLE (
  user_id UUID,
  minutes_online INT,
  tickets_closed INT,
  first_seen TIMESTAMPTZ,
  last_seen TIMESTAMPTZ
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH act AS (
    SELECT ua.user_id,
           COUNT(*)::INT AS minutes_online,
           MIN(ua.minute) AS first_seen,
           MAX(ua.minute) AS last_seen
      FROM public.user_activity ua
     WHERE ua.minute >= _from AND ua.minute < _to
     GROUP BY ua.user_id
  ),
  tix AS (
    SELECT st.operator_id AS user_id, COUNT(*)::INT AS tickets_closed
      FROM public.support_tickets st
     WHERE st.status = 'closed'
       AND st.closed_at >= _from AND st.closed_at < _to
       AND st.operator_id IS NOT NULL
     GROUP BY st.operator_id
  )
  SELECT COALESCE(a.user_id, t.user_id) AS user_id,
         COALESCE(a.minutes_online, 0) AS minutes_online,
         COALESCE(t.tickets_closed, 0) AS tickets_closed,
         a.first_seen,
         a.last_seen
    FROM act a
    FULL OUTER JOIN tix t ON t.user_id = a.user_id
   WHERE public.has_role(auth.uid(), 'admin');
$$;

GRANT EXECUTE ON FUNCTION public.get_user_activity_daily(TIMESTAMPTZ, TIMESTAMPTZ) TO authenticated;