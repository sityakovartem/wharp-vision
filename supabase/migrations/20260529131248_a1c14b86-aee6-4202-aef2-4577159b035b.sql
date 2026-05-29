CREATE POLICY "operators upload quick-reply files"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'support-attachments'
  AND (storage.foldername(name))[1] = 'quick-replies'
  AND (public.has_role(auth.uid(), 'operator') OR public.has_role(auth.uid(), 'admin'))
);