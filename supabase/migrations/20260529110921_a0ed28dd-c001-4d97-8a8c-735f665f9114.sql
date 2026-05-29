
CREATE TABLE public.quick_replies (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title text NOT NULL,
  body text NOT NULL,
  created_by uuid NULL,
  is_global boolean NOT NULL DEFAULT false,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.quick_replies TO authenticated;
GRANT ALL ON public.quick_replies TO service_role;

ALTER TABLE public.quick_replies ENABLE ROW LEVEL SECURITY;

-- Operators and admins can see all replies (their personal + global + admins' shared)
CREATE POLICY "operators read quick replies"
ON public.quick_replies FOR SELECT
TO authenticated
USING (
  public.has_role(auth.uid(), 'operator'::app_role)
  OR public.has_role(auth.uid(), 'admin'::app_role)
);

-- Operators can insert personal (not global); admins can insert anything
CREATE POLICY "operators insert own quick replies"
ON public.quick_replies FOR INSERT
TO authenticated
WITH CHECK (
  (
    public.has_role(auth.uid(), 'operator'::app_role)
    AND created_by = auth.uid()
    AND is_global = false
  )
  OR public.has_role(auth.uid(), 'admin'::app_role)
);

-- Operators can update/delete own; admins can update/delete any
CREATE POLICY "operators update own quick replies"
ON public.quick_replies FOR UPDATE
TO authenticated
USING (
  (public.has_role(auth.uid(), 'operator'::app_role) AND created_by = auth.uid())
  OR public.has_role(auth.uid(), 'admin'::app_role)
)
WITH CHECK (
  (public.has_role(auth.uid(), 'operator'::app_role) AND created_by = auth.uid() AND is_global = false)
  OR public.has_role(auth.uid(), 'admin'::app_role)
);

CREATE POLICY "operators delete own quick replies"
ON public.quick_replies FOR DELETE
TO authenticated
USING (
  (public.has_role(auth.uid(), 'operator'::app_role) AND created_by = auth.uid())
  OR public.has_role(auth.uid(), 'admin'::app_role)
);

-- Seed a few default global quick replies (created_by NULL, is_global true)
INSERT INTO public.quick_replies (title, body, is_global, created_by, sort_order) VALUES
  ('Приветствие', 'Здравствуйте! Меня зовут оператор поддержки wharp. Слушаю Вас.', true, NULL, 10),
  ('До свидания', 'Спасибо за обращение! Если возникнут ещё вопросы — мы всегда на связи. Хорошего дня!', true, NULL, 20),
  ('Уточнение', 'Подскажите, пожалуйста, на каком устройстве и в какой стране возникает проблема?', true, NULL, 30),
  ('Проверяем', 'Минуту, проверяем информацию по Вашему обращению.', true, NULL, 40);
