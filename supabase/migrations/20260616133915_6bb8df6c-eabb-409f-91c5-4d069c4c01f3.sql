
DROP POLICY IF EXISTS "operators update quick replies" ON public.quick_replies;
CREATE POLICY "operators update quick replies" ON public.quick_replies
FOR UPDATE
USING (
  can_access_service(auth.uid(), service)
  AND (
    has_role(auth.uid(), 'admin'::app_role)
    OR (created_by = auth.uid() AND is_global = false)
  )
)
WITH CHECK (
  can_access_service(auth.uid(), service)
  AND (
    has_role(auth.uid(), 'admin'::app_role)
    OR (
      has_role(auth.uid(), 'operator'::app_role)
      AND created_by = auth.uid()
      AND is_global = false
    )
  )
);

DROP POLICY IF EXISTS "support attachments select" ON storage.objects;
DROP POLICY IF EXISTS "support attachments insert" ON storage.objects;
DROP POLICY IF EXISTS "support attachments update" ON storage.objects;
DROP POLICY IF EXISTS "support attachments delete" ON storage.objects;

CREATE POLICY "support attachments select" ON storage.objects
FOR SELECT TO authenticated
USING (
  bucket_id = 'support-attachments'
  AND EXISTS (
    SELECT 1 FROM public.support_tickets t
    WHERE t.id::text = split_part(storage.objects.name, '/', 1)
      AND (t.client_id = auth.uid()::text OR public.can_access_service(auth.uid(), t.service))
  )
);

CREATE POLICY "support attachments insert" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'support-attachments'
  AND EXISTS (
    SELECT 1 FROM public.support_tickets t
    WHERE t.id::text = split_part(storage.objects.name, '/', 1)
      AND (t.client_id = auth.uid()::text OR public.can_access_service(auth.uid(), t.service))
  )
);

CREATE POLICY "support attachments update" ON storage.objects
FOR UPDATE TO authenticated
USING (
  bucket_id = 'support-attachments'
  AND EXISTS (
    SELECT 1 FROM public.support_tickets t
    WHERE t.id::text = split_part(storage.objects.name, '/', 1)
      AND (
        (t.client_id = auth.uid()::text AND storage.objects.owner = auth.uid())
        OR public.can_access_service(auth.uid(), t.service)
      )
  )
)
WITH CHECK (
  bucket_id = 'support-attachments'
  AND EXISTS (
    SELECT 1 FROM public.support_tickets t
    WHERE t.id::text = split_part(storage.objects.name, '/', 1)
      AND (
        (t.client_id = auth.uid()::text AND storage.objects.owner = auth.uid())
        OR public.can_access_service(auth.uid(), t.service)
      )
  )
);

CREATE POLICY "support attachments delete" ON storage.objects
FOR DELETE TO authenticated
USING (
  bucket_id = 'support-attachments'
  AND EXISTS (
    SELECT 1 FROM public.support_tickets t
    WHERE t.id::text = split_part(storage.objects.name, '/', 1)
      AND (
        (t.client_id = auth.uid()::text AND storage.objects.owner = auth.uid())
        OR public.can_access_service(auth.uid(), t.service)
      )
  )
);
