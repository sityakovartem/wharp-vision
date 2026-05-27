
-- 1. Lock down support_tickets UPDATE: only allow status flips, keep subject/created_at immutable
DROP POLICY IF EXISTS "anyone can update tickets" ON public.support_tickets;

CREATE POLICY "anyone can close own ticket"
ON public.support_tickets
FOR UPDATE
TO anon, authenticated
USING (true)
WITH CHECK (status IN ('open', 'closed'));

CREATE OR REPLACE FUNCTION public.support_tickets_protect_immutable()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Prevent tampering with non-status fields from client updates
  NEW.id := OLD.id;
  NEW.subject := OLD.subject;
  NEW.created_at := OLD.created_at;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS support_tickets_protect_immutable_trg ON public.support_tickets;
CREATE TRIGGER support_tickets_protect_immutable_trg
BEFORE UPDATE ON public.support_tickets
FOR EACH ROW
EXECUTE FUNCTION public.support_tickets_protect_immutable();

-- 2. Stop bucket listing: remove broad SELECT policy. Public bucket still serves files by direct URL.
DROP POLICY IF EXISTS "support attachments are public" ON storage.objects;

-- 3. Restrict uploads: path must start with an existing ticket UUID folder
DROP POLICY IF EXISTS "anyone can upload support attachments" ON storage.objects;

CREATE POLICY "uploads must target an existing ticket folder"
ON storage.objects
FOR INSERT
TO anon, authenticated
WITH CHECK (
  bucket_id = 'support-attachments'
  AND (storage.foldername(name))[1] IS NOT NULL
  AND EXISTS (
    SELECT 1 FROM public.support_tickets t
    WHERE t.id::text = (storage.foldername(name))[1]
      AND t.status = 'open'
  )
);

-- 4. Add file size limit (5 MB) and allowed mime types on the bucket
UPDATE storage.buckets
SET file_size_limit = 5242880,
    allowed_mime_types = ARRAY[
      'image/png','image/jpeg','image/webp','image/gif','image/heic',
      'application/pdf','text/plain'
    ]
WHERE id = 'support-attachments';
