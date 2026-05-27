
ALTER TABLE public.support_messages
  ADD COLUMN IF NOT EXISTS attachments jsonb NOT NULL DEFAULT '[]'::jsonb;

INSERT INTO storage.buckets (id, name, public)
VALUES ('support-attachments', 'support-attachments', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "support attachments are public" ON storage.objects;
CREATE POLICY "support attachments are public"
ON storage.objects FOR SELECT
USING (bucket_id = 'support-attachments');

DROP POLICY IF EXISTS "anyone can upload support attachments" ON storage.objects;
CREATE POLICY "anyone can upload support attachments"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'support-attachments');

-- Allow closing tickets from the client
DROP POLICY IF EXISTS "anyone can update tickets" ON public.support_tickets;
CREATE POLICY "anyone can update tickets"
ON public.support_tickets FOR UPDATE
USING (true)
WITH CHECK (true);
