
ALTER TABLE public.support_tickets
  ADD COLUMN IF NOT EXISTS source text NOT NULL DEFAULT 'web',
  ADD COLUMN IF NOT EXISTS telegram_chat_id bigint,
  ADD COLUMN IF NOT EXISTS telegram_user_id bigint,
  ADD COLUMN IF NOT EXISTS telegram_username text,
  ADD COLUMN IF NOT EXISTS telegram_bot text;

CREATE INDEX IF NOT EXISTS idx_support_tickets_tg_chat
  ON public.support_tickets (telegram_chat_id, telegram_bot)
  WHERE telegram_chat_id IS NOT NULL;

-- Preserve telegram/source fields from being modified after creation
CREATE OR REPLACE FUNCTION public.support_tickets_protect_immutable()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
DECLARE
  is_op boolean := COALESCE(public.has_role(auth.uid(), 'operator'), false);
BEGIN
  NEW.id := OLD.id;
  NEW.subject := OLD.subject;
  NEW.service := OLD.service;
  NEW.created_at := OLD.created_at;
  NEW.updated_at := now();
  NEW.source := OLD.source;
  NEW.telegram_chat_id := OLD.telegram_chat_id;
  NEW.telegram_user_id := OLD.telegram_user_id;
  NEW.telegram_username := OLD.telegram_username;
  NEW.telegram_bot := OLD.telegram_bot;

  IF OLD.status = 'open' AND NEW.status = 'closed' AND NEW.closed_at IS NULL THEN
    NEW.closed_at := now();
  END IF;

  IF NOT is_op THEN
    NEW.topic := OLD.topic;
    NEW.operator_id := OLD.operator_id;
    NEW.first_response_at := OLD.first_response_at;
    IF OLD.status = 'closed' THEN
      NEW.status := OLD.status;
      NEW.closed_at := OLD.closed_at;
    END IF;
  END IF;

  IF NEW.rating IS DISTINCT FROM OLD.rating AND NEW.rating IS NOT NULL THEN
    NEW.rated_at := now();
  END IF;

  RETURN NEW;
END;
$function$;
