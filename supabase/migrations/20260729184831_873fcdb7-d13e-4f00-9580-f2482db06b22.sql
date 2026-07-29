-- 1. Papéis
CREATE TYPE public.app_role AS ENUM ('master', 'unidade');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);

GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role
  )
$$;

CREATE POLICY "ver proprios papeis" ON public.user_roles
FOR SELECT TO authenticated
USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'master'));

-- 2. Unidades
CREATE TABLE public.unidades (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nome text NOT NULL,
  status text NOT NULL DEFAULT 'pendente',
  criado_por uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.unidades TO authenticated;
GRANT ALL ON public.unidades TO service_role;
ALTER TABLE public.unidades ENABLE ROW LEVEL SECURITY;

-- 3. Perfis
CREATE TABLE public.perfis (
  user_id uuid PRIMARY KEY,
  email text,
  nome text,
  unidade_id uuid REFERENCES public.unidades(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.perfis TO authenticated;
GRANT ALL ON public.perfis TO service_role;
ALTER TABLE public.perfis ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.minha_unidade(_user_id uuid)
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT unidade_id FROM public.perfis WHERE user_id = _user_id
$$;

CREATE POLICY "ver proprio perfil" ON public.perfis
FOR SELECT TO authenticated
USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'master'));

CREATE POLICY "criar proprio perfil" ON public.perfis
FOR INSERT TO authenticated
WITH CHECK (user_id = auth.uid());

CREATE POLICY "atualizar perfil" ON public.perfis
FOR UPDATE TO authenticated
USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'master'))
WITH CHECK (user_id = auth.uid() OR public.has_role(auth.uid(), 'master'));

CREATE POLICY "master remove perfis" ON public.perfis
FOR DELETE TO authenticated
USING (public.has_role(auth.uid(), 'master'));

-- Politicas de unidades (dependem de minha_unidade)
CREATE POLICY "ver unidade propria ou master" ON public.unidades
FOR SELECT TO authenticated
USING (id = public.minha_unidade(auth.uid()) OR criado_por = auth.uid() OR public.has_role(auth.uid(), 'master'));

CREATE POLICY "criar unidade" ON public.unidades
FOR INSERT TO authenticated
WITH CHECK (criado_por = auth.uid() AND status = 'pendente');

CREATE POLICY "master atualiza unidades" ON public.unidades
FOR UPDATE TO authenticated
USING (public.has_role(auth.uid(), 'master'))
WITH CHECK (public.has_role(auth.uid(), 'master'));

CREATE POLICY "master remove unidades" ON public.unidades
FOR DELETE TO authenticated
USING (public.has_role(auth.uid(), 'master'));

-- 4. Fontes por unidade
ALTER TABLE public.fontes ADD COLUMN unidade_id uuid REFERENCES public.unidades(id) ON DELETE CASCADE;

DO $$
DECLARE
  u record;
  nova uuid;
BEGIN
  FOR u IN SELECT DISTINCT user_id FROM public.fontes LOOP
    INSERT INTO public.unidades (nome, status, criado_por)
    VALUES ('Unidade principal', 'aprovada', u.user_id)
    RETURNING id INTO nova;

    INSERT INTO public.perfis (user_id, unidade_id)
    VALUES (u.user_id, nova)
    ON CONFLICT (user_id) DO UPDATE SET unidade_id = EXCLUDED.unidade_id;

    INSERT INTO public.user_roles (user_id, role)
    VALUES (u.user_id, 'master')
    ON CONFLICT DO NOTHING;

    UPDATE public.fontes SET unidade_id = nova WHERE user_id = u.user_id;
  END LOOP;
END $$;

DROP POLICY IF EXISTS "own fontes" ON public.fontes;

CREATE POLICY "fontes da unidade" ON public.fontes
FOR ALL TO authenticated
USING (unidade_id = public.minha_unidade(auth.uid()) OR public.has_role(auth.uid(), 'master'))
WITH CHECK (unidade_id = public.minha_unidade(auth.uid()) OR public.has_role(auth.uid(), 'master'));

-- 5. Agendas Google por unidade
CREATE TABLE public.google_agendas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  unidade_id uuid NOT NULL REFERENCES public.unidades(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  calendar_id text NOT NULL,
  nome text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (unidade_id, calendar_id)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.google_agendas TO authenticated;
GRANT ALL ON public.google_agendas TO service_role;
ALTER TABLE public.google_agendas ENABLE ROW LEVEL SECURITY;

CREATE POLICY "agendas da unidade" ON public.google_agendas
FOR ALL TO authenticated
USING (unidade_id = public.minha_unidade(auth.uid()) OR public.has_role(auth.uid(), 'master'))
WITH CHECK (unidade_id = public.minha_unidade(auth.uid()) OR public.has_role(auth.uid(), 'master'));

-- 6. Conexoes do conector (somente servidor)
CREATE TABLE public.app_user_connections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  connector_id text NOT NULL,
  connection_key_ciphertext text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, connector_id)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.app_user_connections TO service_role;
ALTER TABLE public.app_user_connections ENABLE ROW LEVEL SECURITY;

-- 7. updated_at
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_unidades_updated BEFORE UPDATE ON public.unidades
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_perfis_updated BEFORE UPDATE ON public.perfis
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_google_agendas_updated BEFORE UPDATE ON public.google_agendas
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_app_user_connections_updated BEFORE UPDATE ON public.app_user_connections
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();