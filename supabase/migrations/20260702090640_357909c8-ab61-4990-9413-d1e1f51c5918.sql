CREATE OR REPLACE FUNCTION public.support_tickets_protect_immutable()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
DECLARE
  uid uuid := auth.uid();
  is_op boolean := COALESCE(public.has_role(uid, 'operator'), false);
  is_admin boolean := COALESCE(public.has_role(uid, 'admin'), false);
  is_sen boolean := COALESCE(public.is_senior(uid), false);
BEGIN
  NEW.id := OLD.id;
  NEW.subject := OLD.subject;
  NEW.service := OLD.service;
  NEW.created_at := OLD.created_at;
  NEW.updated_at := now();
  NEW.source := OLD.source;
  NEW.telegram_chat_id := OLD.telegram_chat_id;
  NEW.telegram_user_id := OLD.telegram_user_id;
  NEW.telegram_username := OLD.telegram_username;
  NEW.telegram_bot := OLD.telegram_bot;

  IF OLD.status = 'open' AND NEW.status = 'closed' AND NEW.closed_at IS NULL THEN
    NEW.closed_at := now();
  END IF;

  IF NOT (is_op OR is_admin OR is_sen) THEN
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

CREATE OR REPLACE FUNCTION public.reassign_ticket(_ticket_id uuid, _new_operator uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  uid uuid := auth.uid();
BEGIN
  IF uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;
  IF NOT (public.has_role(uid, 'admin') OR public.is_senior(uid)) THEN
    RAISE EXCEPTION 'Forbidden';
  END IF;
  UPDATE public.support_tickets
     SET operator_id = _new_operator
   WHERE id = _ticket_id;
END;
$function$;

GRANT EXECUTE ON FUNCTION public.reassign_ticket(uuid, uuid) TO authenticated;