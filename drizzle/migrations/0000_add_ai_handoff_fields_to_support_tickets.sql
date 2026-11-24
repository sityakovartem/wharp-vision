ALTER TABLE public.support_tickets
  ADD COLUMN IF NOT EXISTS ai_handed_off boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS ai_handoff_reason text,
  ADD COLUMN IF NOT EXISTS ai_operator_requests integer NOT NULL DEFAULT 0;