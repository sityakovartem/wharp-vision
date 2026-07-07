
ALTER TABLE public.support_tickets
  ADD COLUMN IF NOT EXISTS closed_by_kind text,
  ADD COLUMN IF NOT EXISTS closed_by_user_id uuid;

ALTER TABLE public.support_tickets
  DROP CONSTRAINT IF EXISTS support_tickets_closed_by_kind_check;
ALTER TABLE public.support_tickets
  ADD CONSTRAINT support_tickets_closed_by_kind_check
  CHECK (closed_by_kind IS NULL OR closed_by_kind IN ('client','operator','auto'));
