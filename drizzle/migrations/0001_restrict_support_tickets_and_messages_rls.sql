DROP POLICY IF EXISTS "create tickets" ON public.support_tickets;
DROP POLICY IF EXISTS "read tickets" ON public.support_tickets;
DROP POLICY IF EXISTS "read messages" ON public.support_messages;

CREATE POLICY "operators read tickets"
ON public.support_tickets
FOR SELECT
TO authenticated
USING (public.can_access_service(auth.uid(), service));

CREATE POLICY "operators read messages"
ON public.support_messages
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.support_tickets t
    WHERE t.id = support_messages.ticket_id
      AND public.can_access_service(auth.uid(), t.service)
  )
);