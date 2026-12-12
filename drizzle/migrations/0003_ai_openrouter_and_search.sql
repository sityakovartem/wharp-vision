-- Ускоряем поиск похожих обращений для ИИ (было ~5 с на запрос).
-- Храним готовый поисковый вектор сообщения, чтобы не считать его заново на каждом поиске.
-- Повторный запуск безопасен.
ALTER TABLE public.support_messages
  ADD COLUMN IF NOT EXISTS body_tsv tsvector
  GENERATED ALWAYS AS (to_tsvector('russian', coalesce(body, ''))) STORED;

CREATE INDEX IF NOT EXISTS support_messages_user_tsv
  ON public.support_messages USING gin (body_tsv)
  WHERE sender = 'user';
DROP INDEX IF EXISTS public.support_messages_user_body_fts;

CREATE OR REPLACE FUNCTION public.ai_find_similar_tickets(q text, svc text, lim integer DEFAULT 5)
RETURNS TABLE (ticket_id uuid, rank real)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  words text[];
  tsq tsquery;
BEGIN
  SELECT array_agg(DISTINCT w)
    INTO words
    FROM (
      SELECT lower(m[1]) AS w
        FROM regexp_matches(coalesce(q, ''), '([[:alnum:]]{3,})', 'g') AS m
       LIMIT 40
    ) s;
  IF words IS NULL OR array_length(words, 1) = 0 THEN
    RETURN;
  END IF;
  tsq := to_tsquery('russian', array_to_string(words, ' | '));
  IF tsq IS NULL OR numnode(tsq) = 0 THEN
    RETURN;
  END IF;
  RETURN QUERY
    WITH best AS (
      SELECT m.ticket_id, max(ts_rank(m.body_tsv, tsq))::real AS rank
        FROM public.support_messages m
        JOIN public.support_tickets t ON t.id = m.ticket_id
       WHERE m.sender = 'user'
         AND m.body_tsv @@ tsq
         AND m.created_at > now() - interval '365 days'
         AND t.service = svc
         AND t.status = 'closed'
       GROUP BY m.ticket_id
       ORDER BY 2 DESC
       LIMIT 60
    )
    SELECT b.ticket_id, b.rank
      FROM best b
     WHERE EXISTS (
         SELECT 1 FROM public.support_messages o
          WHERE o.ticket_id = b.ticket_id AND o.sender = 'operator' AND o.body NOT LIKE '[ИИ]%'
       )
     ORDER BY b.rank DESC
     LIMIT greatest(1, least(lim, 20));
END;
$$;
REVOKE ALL ON FUNCTION public.ai_find_similar_tickets(text, text, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ai_find_similar_tickets(text, text, integer) TO service_role;

-- ИИ через OpenRouter: дешёвая модель разбирает вопрос, сильная — для сложных.
ALTER TABLE public.ai_settings
  ADD COLUMN IF NOT EXISTS cheap_model text NOT NULL DEFAULT 'anthropic/claude-haiku-5.5',
  ADD COLUMN IF NOT EXISTS strong_model text NOT NULL DEFAULT 'anthropic/claude-opus-5.5';
