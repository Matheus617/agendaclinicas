CREATE TABLE public.financeiro_contas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  unidade_id uuid NOT NULL REFERENCES public.unidades(id) ON DELETE CASCADE,
  nome text NOT NULL,
  tipo text NOT NULL DEFAULT 'cliente',
  documento text,
  contato text,
  observacoes text,
  ativo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.financeiro_contas TO authenticated;
GRANT ALL ON public.financeiro_contas TO service_role;
ALTER TABLE public.financeiro_contas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "contas financeiras da unidade" ON public.financeiro_contas
  FOR ALL TO authenticated
  USING ((unidade_id = public.minha_unidade(auth.uid())) OR public.has_role(auth.uid(), 'master'::app_role))
  WITH CHECK ((unidade_id = public.minha_unidade(auth.uid())) OR public.has_role(auth.uid(), 'master'::app_role));
CREATE TRIGGER trg_financeiro_contas_updated BEFORE UPDATE ON public.financeiro_contas
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.financeiro_lancamentos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  unidade_id uuid NOT NULL REFERENCES public.unidades(id) ON DELETE CASCADE,
  tipo text NOT NULL DEFAULT 'receber',
  conta_id uuid REFERENCES public.financeiro_contas(id) ON DELETE SET NULL,
  paciente_id uuid REFERENCES public.pacientes(id) ON DELETE SET NULL,
  descricao text NOT NULL,
  categoria text,
  valor numeric NOT NULL DEFAULT 0,
  vencimento date NOT NULL DEFAULT current_date,
  status text NOT NULL DEFAULT 'aberto',
  pago_em timestamptz,
  forma_pagamento text,
  observacoes text,
  criado_por uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.financeiro_lancamentos TO authenticated;
GRANT ALL ON public.financeiro_lancamentos TO service_role;
ALTER TABLE public.financeiro_lancamentos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "lancamentos da unidade" ON public.financeiro_lancamentos
  FOR ALL TO authenticated
  USING ((unidade_id = public.minha_unidade(auth.uid())) OR public.has_role(auth.uid(), 'master'::app_role))
  WITH CHECK ((unidade_id = public.minha_unidade(auth.uid())) OR public.has_role(auth.uid(), 'master'::app_role));
CREATE TRIGGER trg_financeiro_lancamentos_updated BEFORE UPDATE ON public.financeiro_lancamentos
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX idx_fin_lanc_unidade_venc ON public.financeiro_lancamentos (unidade_id, vencimento);
