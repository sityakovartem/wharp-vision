
DROP POLICY IF EXISTS "operators update own quick replies" ON public.quick_replies;
DROP POLICY IF EXISTS "operators delete own quick replies" ON public.quick_replies;

CREATE POLICY "operators update quick replies"
ON public.quick_replies
FOR UPDATE
TO authenticated
USING (has_role(auth.uid(), 'operator'::app_role) OR has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'operator'::app_role) OR has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "operators delete quick replies"
ON public.quick_replies
FOR DELETE
TO authenticated
USING (has_role(auth.uid(), 'operator'::app_role) OR has_role(auth.uid(), 'admin'::app_role));
