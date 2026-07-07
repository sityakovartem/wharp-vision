
CREATE TABLE IF NOT EXISTS public.service_welcome (
  service text PRIMARY KEY,
  title text NOT NULL DEFAULT '',
  body text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid
);

GRANT SELECT ON public.service_welcome TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.service_welcome TO authenticated;
GRANT ALL ON public.service_welcome TO service_role;

ALTER TABLE public.service_welcome ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "service_welcome read all" ON public.service_welcome;
CREATE POLICY "service_welcome read all" ON public.service_welcome FOR SELECT USING (true);

DROP POLICY IF EXISTS "service_welcome admin write" ON public.service_welcome;
CREATE POLICY "service_welcome admin write" ON public.service_welcome
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

INSERT INTO public.service_welcome (service, title, body) VALUES
  ('wharp', 'Поддержка Wharp', 'Опишите свой вопрос — мы откроем чат и оператор ответит. Ссылку на диалог можно сохранить и вернуться к нему в любой момент.'),
  ('horda', 'Поддержка Хорды', 'Вы попали в чат поддержки Хорды. Опишите свой вопрос — оператор ответит в чате.'),
  ('hit', 'Добро пожаловать в поддержку hitvpn', 'Вы попали в чат поддержки hitvpn. Опишите свой вопрос — оператор ответит в чате.'),
  ('polus', 'Поддержка Полюс', 'Вы попали в чат поддержки Полюс. Опишите свой вопрос — оператор ответит в чате.')
ON CONFLICT (service) DO NOTHING;
