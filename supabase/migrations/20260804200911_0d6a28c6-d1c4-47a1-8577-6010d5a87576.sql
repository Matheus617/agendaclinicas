CREATE TABLE public.servicos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  unidade_id uuid NOT NULL REFERENCES public.unidades(id) ON DELETE CASCADE,
  nome text NOT NULL,
  especialidade_id uuid REFERENCES public.especialidades(id) ON DELETE SET NULL,
  duracao_min integer NOT NULL DEFAULT 60,
  valor numeric NOT NULL DEFAULT 0,
  ativo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.servicos TO authenticated;
GRANT ALL ON public.servicos TO service_role;
ALTER TABLE public.servicos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "servicos da unidade" ON public.servicos FOR ALL TO authenticated
  USING (unidade_id = minha_unidade(auth.uid()) OR has_role(auth.uid(), 'master'::app_role))
  WITH CHECK (unidade_id = minha_unidade(auth.uid()) OR has_role(auth.uid(), 'master'::app_role));
CREATE TRIGGER trg_servicos_updated BEFORE UPDATE ON public.servicos FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TABLE public.produtos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  unidade_id uuid NOT NULL REFERENCES public.unidades(id) ON DELETE CASCADE,
  nome text NOT NULL,
  valor numeric NOT NULL DEFAULT 0,
  comissao_pct numeric NOT NULL DEFAULT 10,
  ativo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.produtos TO authenticated;
GRANT ALL ON public.produtos TO service_role;
ALTER TABLE public.produtos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "produtos da unidade" ON public.produtos FOR ALL TO authenticated
  USING (unidade_id = minha_unidade(auth.uid()) OR has_role(auth.uid(), 'master'::app_role))
  WITH CHECK (unidade_id = minha_unidade(auth.uid()) OR has_role(auth.uid(), 'master'::app_role));
CREATE TRIGGER trg_produtos_updated BEFORE UPDATE ON public.produtos FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TABLE public.visita_produtos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  unidade_id uuid NOT NULL REFERENCES public.unidades(id) ON DELETE CASCADE,
  visita_id uuid NOT NULL REFERENCES public.visitas(id) ON DELETE CASCADE,
  produto_id uuid REFERENCES public.produtos(id) ON DELETE SET NULL,
  nome text NOT NULL,
  quantidade integer NOT NULL DEFAULT 1,
  valor_unit numeric NOT NULL DEFAULT 0,
  comissao_pct numeric NOT NULL DEFAULT 10,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.visita_produtos TO authenticated;
GRANT ALL ON public.visita_produtos TO service_role;
ALTER TABLE public.visita_produtos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "itens da unidade" ON public.visita_produtos FOR ALL TO authenticated
  USING (unidade_id = minha_unidade(auth.uid()) OR has_role(auth.uid(), 'master'::app_role))
  WITH CHECK (unidade_id = minha_unidade(auth.uid()) OR has_role(auth.uid(), 'master'::app_role));
CREATE TRIGGER trg_visita_produtos_updated BEFORE UPDATE ON public.visita_produtos FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

ALTER TABLE public.visitas
  ADD COLUMN servico_id uuid REFERENCES public.servicos(id) ON DELETE SET NULL,
  ADD COLUMN vendedor text;