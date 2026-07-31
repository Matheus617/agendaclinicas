CREATE TABLE public.anamnese_perguntas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  unidade_id uuid NOT NULL REFERENCES public.unidades(id) ON DELETE CASCADE,
  texto text NOT NULL,
  tipo text NOT NULL DEFAULT 'texto',
  ordem integer NOT NULL DEFAULT 0,
  ativo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.anamnese_perguntas TO authenticated;
GRANT ALL ON public.anamnese_perguntas TO service_role;
ALTER TABLE public.anamnese_perguntas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "perguntas da unidade" ON public.anamnese_perguntas FOR ALL TO authenticated
USING ((unidade_id = minha_unidade(auth.uid())) OR has_role(auth.uid(), 'master'::app_role))
WITH CHECK ((unidade_id = minha_unidade(auth.uid())) OR has_role(auth.uid(), 'master'::app_role));
CREATE TRIGGER trg_anamnese_perguntas_updated BEFORE UPDATE ON public.anamnese_perguntas
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.anamnese_respostas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  unidade_id uuid NOT NULL REFERENCES public.unidades(id) ON DELETE CASCADE,
  paciente_id uuid NOT NULL REFERENCES public.pacientes(id) ON DELETE CASCADE,
  pergunta_id uuid NOT NULL REFERENCES public.anamnese_perguntas(id) ON DELETE CASCADE,
  resposta text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (paciente_id, pergunta_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.anamnese_respostas TO authenticated;
GRANT ALL ON public.anamnese_respostas TO service_role;
ALTER TABLE public.anamnese_respostas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "respostas da unidade" ON public.anamnese_respostas FOR ALL TO authenticated
USING ((unidade_id = minha_unidade(auth.uid())) OR has_role(auth.uid(), 'master'::app_role))
WITH CHECK ((unidade_id = minha_unidade(auth.uid())) OR has_role(auth.uid(), 'master'::app_role));
CREATE TRIGGER trg_anamnese_respostas_updated BEFORE UPDATE ON public.anamnese_respostas
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.relatorios_sessao (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  unidade_id uuid NOT NULL REFERENCES public.unidades(id) ON DELETE CASCADE,
  paciente_id uuid NOT NULL REFERENCES public.pacientes(id) ON DELETE CASCADE,
  visita_id uuid REFERENCES public.visitas(id) ON DELETE SET NULL,
  especialista_id uuid REFERENCES public.especialistas(id) ON DELETE SET NULL,
  data date NOT NULL DEFAULT (now() AT TIME ZONE 'America/Sao_Paulo')::date,
  texto text NOT NULL,
  criado_por uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.relatorios_sessao TO authenticated;
GRANT ALL ON public.relatorios_sessao TO service_role;
ALTER TABLE public.relatorios_sessao ENABLE ROW LEVEL SECURITY;
CREATE POLICY "relatorios da unidade" ON public.relatorios_sessao FOR ALL TO authenticated
USING ((unidade_id = minha_unidade(auth.uid())) OR has_role(auth.uid(), 'master'::app_role))
WITH CHECK ((unidade_id = minha_unidade(auth.uid())) OR has_role(auth.uid(), 'master'::app_role));
CREATE TRIGGER trg_relatorios_sessao_updated BEFORE UPDATE ON public.relatorios_sessao
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX idx_relatorios_paciente ON public.relatorios_sessao(paciente_id, data DESC);
CREATE INDEX idx_respostas_paciente ON public.anamnese_respostas(paciente_id);