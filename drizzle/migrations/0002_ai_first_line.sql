-- ИИ первой линией поддержки (Claude). Применяется вручную:
--   docker exec -i supabase-db psql -U supabase_admin -d postgres -v ON_ERROR_STOP=1 < 0002_ai_first_line.sql
-- Повторный запуск безопасен.

-- 1. Настройки ИИ: одна строка (id = 1). Доступ только у сервера (service_role).
CREATE TABLE IF NOT EXISTS public.ai_settings (
  id smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  -- off  — ИИ выключен для всех;
  -- test — ИИ отвечает только Telegram ID из test_telegram_ids;
  -- all  — ИИ отвечает всем клиентам в Telegram-ботах.
  mode text NOT NULL DEFAULT 'off' CHECK (mode IN ('off', 'test', 'all')),
  test_telegram_ids bigint[] NOT NULL DEFAULT '{506205358}',
  model text NOT NULL DEFAULT 'claude-opus-5-5',
  api_key text,
  -- Свободный текст, который админ пишет для ИИ: цены, ссылки, инструкции.
  knowledge text NOT NULL DEFAULT '',
  -- Сколько раз ИИ может ответить в одном обращении, потом зовёт оператора.
  max_ai_replies integer NOT NULL DEFAULT 6 CHECK (max_ai_replies BETWEEN 1 AND 30),
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid
);
INSERT INTO public.ai_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;
ALTER TABLE public.ai_settings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.ai_settings FROM anon, authenticated;
GRANT ALL ON public.ai_settings TO service_role;

-- 2. Поля тикета для ИИ.
ALTER TABLE public.support_tickets
  ADD COLUMN IF NOT EXISTS ai_handed_off boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS ai_handoff_reason text,
  ADD COLUMN IF NOT EXISTS ai_operator_requests integer NOT NULL DEFAULT 0,
  -- true, пока обращение ведёт ИИ (до передачи оператору).
  ADD COLUMN IF NOT EXISTS ai_active boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS ai_replies integer NOT NULL DEFAULT 0,
  -- Краткая выдержка от ИИ для оператора: что уже обсудили с клиентом.
  ADD COLUMN IF NOT EXISTS ai_summary text;

-- 3. Полнотекстовый поиск по сообщениям клиентов (для поиска похожих решённых обращений).
CREATE INDEX IF NOT EXISTS support_messages_user_body_fts
  ON public.support_messages
  USING gin (to_tsvector('russian', body))
  WHERE sender = 'user';

-- Похожие закрытые обращения сервиса, в которых отвечал оператор.
-- q — свободный текст клиента; слова объединяются через ИЛИ.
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
    SELECT m.ticket_id, max(ts_rank(to_tsvector('russian', m.body), tsq))::real AS rank
      FROM public.support_messages m
      JOIN public.support_tickets t ON t.id = m.ticket_id
     WHERE m.sender = 'user'
       AND to_tsvector('russian', m.body) @@ tsq
       AND t.service = svc
       AND t.status = 'closed'
       AND EXISTS (
         SELECT 1 FROM public.support_messages o
          WHERE o.ticket_id = t.id AND o.sender = 'operator' AND o.body NOT LIKE '[ИИ]%'
       )
     GROUP BY m.ticket_id
     ORDER BY 2 DESC
     LIMIT greatest(1, least(lim, 20));
END;
$$;
REVOKE ALL ON FUNCTION public.ai_find_similar_tickets(text, text, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ai_find_similar_tickets(text, text, integer) TO service_role;

-- 4. Ответ ИИ (сообщение оператора с префиксом "[ИИ]") не считается первым
--    ответом сотрудника: не ставим first_response_at и operator_id.
CREATE OR REPLACE FUNCTION public.set_first_response()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.sender = 'operator' AND NEW.body NOT LIKE '[ИИ]%' THEN
    UPDATE public.support_tickets
      SET first_response_at = COALESCE(first_response_at, now()),
          operator_id = COALESCE(operator_id, auth.uid())
      WHERE id = NEW.ticket_id;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.set_first_response() FROM PUBLIC, anon, authenticated;
