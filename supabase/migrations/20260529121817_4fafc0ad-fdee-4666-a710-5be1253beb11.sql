-- 1) Колонка service на support_tickets
ALTER TABLE public.support_tickets
  ADD COLUMN service text NOT NULL DEFAULT 'wharp';
ALTER TABLE public.support_tickets
  ADD CONSTRAINT support_tickets_service_check CHECK (service IN ('wharp','horda'));
CREATE INDEX idx_support_tickets_service ON public.support_tickets(service);

-- 2) Колонка service на quick_replies
ALTER TABLE public.quick_replies
  ADD COLUMN service text NOT NULL DEFAULT 'wharp';
ALTER TABLE public.quick_replies
  ADD CONSTRAINT quick_replies_service_check CHECK (service IN ('wharp','horda'));

-- 3) Колонка service на user_roles (для operator — обязательна, для admin — NULL = все сервисы)
ALTER TABLE public.user_roles
  ADD COLUMN service text;
ALTER TABLE public.user_roles
  ADD CONSTRAINT user_roles_service_check CHECK (service IS NULL OR service IN ('wharp','horda'));
UPDATE public.user_roles SET service = 'wharp' WHERE role = 'operator' AND service IS NULL;

-- 4) Хелперы
CREATE OR REPLACE FUNCTION public.operator_service(_user_id uuid)
RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT service FROM public.user_roles
   WHERE user_id = _user_id AND role = 'operator'
   LIMIT 1
$$;

CREATE OR REPLACE FUNCTION public.can_access_service(_user_id uuid, _service text)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT public.has_role(_user_id, 'admin')
      OR (public.has_role(_user_id, 'operator')
          AND public.operator_service(_user_id) = _service)
$$;

-- 5) Защитный триггер: service не меняется после создания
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

-- 6) Обновлённые RLS
DROP POLICY IF EXISTS "operators update tickets" ON public.support_tickets;
CREATE POLICY "operators update tickets"
  ON public.support_tickets FOR UPDATE TO authenticated
  USING (public.can_access_service(auth.uid(), service))
  WITH CHECK (public.can_access_service(auth.uid(), service));

DROP POLICY IF EXISTS "operators post operator messages" ON public.support_messages;
CREATE POLICY "operators post operator messages"
  ON public.support_messages FOR INSERT TO authenticated
  WITH CHECK (
    sender = 'operator'
    AND EXISTS (
      SELECT 1 FROM public.support_tickets t
       WHERE t.id = support_messages.ticket_id
         AND public.can_access_service(auth.uid(), t.service)
    )
  );

DROP POLICY IF EXISTS "operators read quick replies" ON public.quick_replies;
DROP POLICY IF EXISTS "operators insert own quick replies" ON public.quick_replies;
DROP POLICY IF EXISTS "operators update quick replies" ON public.quick_replies;
DROP POLICY IF EXISTS "operators delete quick replies" ON public.quick_replies;

CREATE POLICY "operators read quick replies"
  ON public.quick_replies FOR SELECT TO authenticated
  USING (public.can_access_service(auth.uid(), service));

CREATE POLICY "operators insert quick replies"
  ON public.quick_replies FOR INSERT TO authenticated
  WITH CHECK (
    public.can_access_service(auth.uid(), service)
    AND (
      public.has_role(auth.uid(), 'admin')
      OR (public.has_role(auth.uid(), 'operator')
          AND created_by = auth.uid()
          AND is_global = false)
    )
  );

CREATE POLICY "operators update quick replies"
  ON public.quick_replies FOR UPDATE TO authenticated
  USING (public.can_access_service(auth.uid(), service))
  WITH CHECK (public.can_access_service(auth.uid(), service));

CREATE POLICY "operators delete quick replies"
  ON public.quick_replies FOR DELETE TO authenticated
  USING (public.can_access_service(auth.uid(), service));