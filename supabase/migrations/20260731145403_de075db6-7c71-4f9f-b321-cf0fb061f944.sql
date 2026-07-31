CREATE TABLE public.especialidades (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  unidade_id uuid NOT NULL REFERENCES public.unidades(id) ON DELETE CASCADE,
  nome text NOT NULL,
  cor text NOT NULL DEFAULT '#0f8a86',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.especialidades TO authenticated;
GRANT ALL ON public.especialidades TO service_role;
ALTER TABLE public.especialidades ENABLE ROW LEVEL SECURITY;
CREATE POLICY "especialidades da unidade" ON public.especialidades FOR ALL TO authenticated
USING (unidade_id = public.minha_unidade(auth.uid()) OR public.has_role(auth.uid(),'master'))
WITH CHECK (unidade_id = public.minha_unidade(auth.uid()) OR public.has_role(auth.uid(),'master'));

CREATE TABLE public.salas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  unidade_id uuid NOT NULL REFERENCES public.unidades(id) ON DELETE CASCADE,
  nome text NOT NULL,
  observacao text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.salas TO authenticated;
GRANT ALL ON public.salas TO service_role;
ALTER TABLE public.salas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "salas da unidade" ON public.salas FOR ALL TO authenticated
USING (unidade_id = public.minha_unidade(auth.uid()) OR public.has_role(auth.uid(),'master'))
WITH CHECK (unidade_id = public.minha_unidade(auth.uid()) OR public.has_role(auth.uid(),'master'));

CREATE TABLE public.especialistas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  unidade_id uuid NOT NULL REFERENCES public.unidades(id) ON DELETE CASCADE,
  nome text NOT NULL,
  contato text,
  especialidade_id uuid REFERENCES public.especialidades(id) ON DELETE SET NULL,
  sala_id uuid REFERENCES public.salas(id) ON DELETE SET NULL,
  dias_semana integer[] NOT NULL DEFAULT '{1,2,3,4,5}',
  hora_inicio text NOT NULL DEFAULT '08:00',
  hora_fim text NOT NULL DEFAULT '18:00',
  duracao_min integer NOT NULL DEFAULT 30,
  ativo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.especialistas TO authenticated;
GRANT ALL ON public.especialistas TO service_role;
ALTER TABLE public.especialistas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "especialistas da unidade" ON public.especialistas FOR ALL TO authenticated
USING (unidade_id = public.minha_unidade(auth.uid()) OR public.has_role(auth.uid(),'master'))
WITH CHECK (unidade_id = public.minha_unidade(auth.uid()) OR public.has_role(auth.uid(),'master'));

CREATE TABLE public.pacientes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  unidade_id uuid NOT NULL REFERENCES public.unidades(id) ON DELETE CASCADE,
  nome text NOT NULL,
  telefone text,
  email text,
  idade text,
  observacoes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.pacientes TO authenticated;
GRANT ALL ON public.pacientes TO service_role;
ALTER TABLE public.pacientes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "pacientes da unidade" ON public.pacientes FOR ALL TO authenticated
USING (unidade_id = public.minha_unidade(auth.uid()) OR public.has_role(auth.uid(),'master'))
WITH CHECK (unidade_id = public.minha_unidade(auth.uid()) OR public.has_role(auth.uid(),'master'));

CREATE TABLE public.visitas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  unidade_id uuid NOT NULL REFERENCES public.unidades(id) ON DELETE CASCADE,
  paciente_id uuid REFERENCES public.pacientes(id) ON DELETE SET NULL,
  especialista_id uuid REFERENCES public.especialistas(id) ON DELETE SET NULL,
  sala_id uuid REFERENCES public.salas(id) ON DELETE SET NULL,
  especialidade_id uuid REFERENCES public.especialidades(id) ON DELETE SET NULL,
  data date,
  hora_inicio text,
  hora_fim text,
  etapa text NOT NULL DEFAULT 'contato',
  origem text,
  valor numeric,
  observacoes text,
  criado_por uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.visitas TO authenticated;
GRANT ALL ON public.visitas TO service_role;
ALTER TABLE public.visitas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "visitas da unidade" ON public.visitas FOR ALL TO authenticated
USING (unidade_id = public.minha_unidade(auth.uid()) OR public.has_role(auth.uid(),'master'))
WITH CHECK (unidade_id = public.minha_unidade(auth.uid()) OR public.has_role(auth.uid(),'master'));

CREATE INDEX visitas_unidade_data_idx ON public.visitas (unidade_id, data);
CREATE INDEX visitas_etapa_idx ON public.visitas (unidade_id, etapa);

CREATE TRIGGER especialidades_updated_at BEFORE UPDATE ON public.especialidades FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER salas_updated_at BEFORE UPDATE ON public.salas FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER especialistas_updated_at BEFORE UPDATE ON public.especialistas FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER pacientes_updated_at BEFORE UPDATE ON public.pacientes FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER visitas_updated_at BEFORE UPDATE ON public.visitas FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();