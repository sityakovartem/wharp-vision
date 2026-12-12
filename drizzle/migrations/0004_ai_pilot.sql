-- Пилот ИИ на реальных клиентах: «ИИ берёт следующие N новых обращений».
-- Повторный запуск безопасен.

ALTER TABLE public.ai_settings
  ADD COLUMN IF NOT EXISTS pilot_remaining integer NOT NULL DEFAULT 0;

ALTER TABLE public.support_tickets
  ADD COLUMN IF NOT EXISTS ai_pilot boolean NOT NULL DEFAULT false;

-- Атомарно занимает одно место в пилоте для нового обращения.
CREATE OR REPLACE FUNCTION public.ai_claim_pilot(p_ticket uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  ok boolean;
BEGIN
  UPDATE public.ai_settings
     SET pilot_remaining = pilot_remaining - 1
   WHERE id = 1 AND pilot_remaining > 0 AND mode = 'test'
  RETURNING true INTO ok;
  IF ok THEN
    UPDATE public.support_tickets SET ai_pilot = true WHERE id = p_ticket;
    RETURN true;
  END IF;
  RETURN false;
END;
$$;

REVOKE ALL ON FUNCTION public.ai_claim_pilot(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ai_claim_pilot(uuid) TO service_role;
