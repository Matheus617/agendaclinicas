ALTER TABLE public.pacientes
  ADD COLUMN IF NOT EXISTS plano_pagamento text,
  ADD COLUMN IF NOT EXISTS sessoes_contratadas integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS valor_plano numeric;

ALTER TABLE public.visitas
  ADD COLUMN IF NOT EXISTS pagamento text NOT NULL DEFAULT 'pendente',
  ADD COLUMN IF NOT EXISTS forma_pagamento text,
  ADD COLUMN IF NOT EXISTS pago_em timestamptz;