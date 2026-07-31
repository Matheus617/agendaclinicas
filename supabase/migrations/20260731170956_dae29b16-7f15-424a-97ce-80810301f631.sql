ALTER TABLE public.especialistas ADD COLUMN IF NOT EXISTS especialidade_ids uuid[] NOT NULL DEFAULT '{}'::uuid[];

UPDATE public.especialistas
SET especialidade_ids = ARRAY[especialidade_id]
WHERE especialidade_id IS NOT NULL AND cardinality(especialidade_ids) = 0;