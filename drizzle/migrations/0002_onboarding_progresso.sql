CREATE TABLE public.onboarding_progresso (
  user_id uuid PRIMARY KEY,
  status text NOT NULL DEFAULT 'novo',
  etapa integer NOT NULL DEFAULT 0,
  iniciado_em timestamptz,
  concluido_em timestamptz,
  pulado_em timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.onboarding_progresso TO authenticated;
GRANT ALL ON public.onboarding_progresso TO service_role;
ALTER TABLE public.onboarding_progresso ENABLE ROW LEVEL SECURITY;
CREATE POLICY "proprio progresso select" ON public.onboarding_progresso FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "proprio progresso insert" ON public.onboarding_progresso FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "proprio progresso update" ON public.onboarding_progresso FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);