
CREATE TABLE public.fontes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  nome TEXT NOT NULL,
  url TEXT NOT NULL,
  aba TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.fontes TO authenticated;
GRANT ALL ON public.fontes TO service_role;
ALTER TABLE public.fontes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own fontes" ON public.fontes FOR ALL
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
