
CREATE TABLE public.telegram_sessions (
  chat_id BIGINT NOT NULL,
  bot TEXT NOT NULL,
  state TEXT NOT NULL DEFAULT 'idle',
  topic TEXT,
  rated_ticket_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (chat_id, bot)
);

GRANT ALL ON public.telegram_sessions TO service_role;

ALTER TABLE public.telegram_sessions ENABLE ROW LEVEL SECURITY;

-- No policies: table is service-role only (used by webhook handler)
