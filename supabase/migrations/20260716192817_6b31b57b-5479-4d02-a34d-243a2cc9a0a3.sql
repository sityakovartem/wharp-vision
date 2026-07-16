
CREATE TABLE public.service_db_configs (
  service TEXT PRIMARY KEY,
  dsn TEXT NOT NULL,
  enabled BOOLEAN NOT NULL DEFAULT true,
  note TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by UUID
);

GRANT ALL ON public.service_db_configs TO service_role;
ALTER TABLE public.service_db_configs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "service_db_configs_no_direct_access"
  ON public.service_db_configs
  FOR ALL
  TO authenticated
  USING (false)
  WITH CHECK (false);
