CREATE TABLE public.anamnese_modelos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  unidade_id uuid NOT NULL REFERENCES public.unidades(id) ON DELETE CASCADE,
  nome text NOT NULL,
  descricao text,
  ativo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.anamnese_modelos TO authenticated;
GRANT ALL ON public.anamnese_modelos TO service_role;
ALTER TABLE public.anamnese_modelos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "modelos da unidade" ON public.anamnese_modelos FOR ALL TO authenticated
USING (unidade_id = minha_unidade(auth.uid()) OR has_role(auth.uid(), 'master'))
WITH CHECK (unidade_id = minha_unidade(auth.uid()) OR has_role(auth.uid(), 'master'));
CREATE TRIGGER anamnese_modelos_updated BEFORE UPDATE ON public.anamnese_modelos
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.anamnese_perguntas ADD COLUMN modelo_id uuid REFERENCES public.anamnese_modelos(id) ON DELETE CASCADE;

INSERT INTO public.anamnese_modelos (unidade_id, nome)
SELECT DISTINCT unidade_id, 'Anamnese padrão' FROM public.anamnese_perguntas;

UPDATE public.anamnese_perguntas p
SET modelo_id = m.id
FROM public.anamnese_modelos m
WHERE m.unidade_id = p.unidade_id AND m.nome = 'Anamnese padrão' AND p.modelo_id IS NULL;

CREATE TABLE public.paciente_modelos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  unidade_id uuid NOT NULL REFERENCES public.unidades(id) ON DELETE CASCADE,
  paciente_id uuid NOT NULL REFERENCES public.pacientes(id) ON DELETE CASCADE,
  modelo_id uuid NOT NULL REFERENCES public.anamnese_modelos(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (paciente_id, modelo_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.paciente_modelos TO authenticated;
GRANT ALL ON public.paciente_modelos TO service_role;
ALTER TABLE public.paciente_modelos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "modelos do cliente da unidade" ON public.paciente_modelos FOR ALL TO authenticated
USING (unidade_id = minha_unidade(auth.uid()) OR has_role(auth.uid(), 'master'))
WITH CHECK (unidade_id = minha_unidade(auth.uid()) OR has_role(auth.uid(), 'master'));

CREATE TABLE public.paciente_arquivos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  unidade_id uuid NOT NULL REFERENCES public.unidades(id) ON DELETE CASCADE,
  paciente_id uuid NOT NULL REFERENCES public.pacientes(id) ON DELETE CASCADE,
  nome text NOT NULL,
  caminho text NOT NULL,
  tipo text,
  tamanho integer,
  criado_por uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.paciente_arquivos TO authenticated;
GRANT ALL ON public.paciente_arquivos TO service_role;
ALTER TABLE public.paciente_arquivos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "arquivos do cliente da unidade" ON public.paciente_arquivos FOR ALL TO authenticated
USING (unidade_id = minha_unidade(auth.uid()) OR has_role(auth.uid(), 'master'))
WITH CHECK (unidade_id = minha_unidade(auth.uid()) OR has_role(auth.uid(), 'master'));