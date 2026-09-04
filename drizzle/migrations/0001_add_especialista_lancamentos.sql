ALTER TABLE public.financeiro_lancamentos
  ADD COLUMN IF NOT EXISTS especialista_id UUID REFERENCES public.especialistas(id) ON DELETE SET NULL;