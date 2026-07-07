REVOKE EXECUTE ON FUNCTION public.is_senior(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_user_activity_daily(timestamptz, timestamptz) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.reassign_ticket(uuid, uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.record_user_activity(text, text) FROM PUBLIC, anon;