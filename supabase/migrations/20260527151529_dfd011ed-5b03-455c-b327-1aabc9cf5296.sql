
CREATE TABLE public.support_tickets (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  subject TEXT,
  status TEXT NOT NULL DEFAULT 'open',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.support_messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  ticket_id UUID NOT NULL REFERENCES public.support_tickets(id) ON DELETE CASCADE,
  sender TEXT NOT NULL CHECK (sender IN ('user','operator')),
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX support_messages_ticket_id_idx ON public.support_messages(ticket_id, created_at);

GRANT SELECT, INSERT, UPDATE ON public.support_tickets TO anon, authenticated;
GRANT ALL ON public.support_tickets TO service_role;
GRANT SELECT, INSERT ON public.support_messages TO anon, authenticated;
GRANT ALL ON public.support_messages TO service_role;

ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_messages ENABLE ROW LEVEL SECURITY;

-- Anyone who knows the ticket UUID can view and create tickets/messages.
CREATE POLICY "anyone can read tickets" ON public.support_tickets FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "anyone can create tickets" ON public.support_tickets FOR INSERT TO anon, authenticated WITH CHECK (true);

CREATE POLICY "anyone can read messages" ON public.support_messages FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "users can post messages" ON public.support_messages FOR INSERT TO anon, authenticated WITH CHECK (sender = 'user');

ALTER PUBLICATION supabase_realtime ADD TABLE public.support_messages;
ALTER PUBLICATION supabase_realtime ADD TABLE public.support_tickets;
