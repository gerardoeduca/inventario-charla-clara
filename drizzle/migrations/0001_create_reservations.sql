CREATE SEQUENCE public.reservations_code_seq START 101;

CREATE TABLE public.reservations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE DEFAULT ('APT-' || nextval('public.reservations_code_seq')::text),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid NOT NULL,
  sku text NOT NULL,
  producto text NOT NULL,
  talla text NOT NULL,
  color text NOT NULL,
  sucursal_origen text NOT NULL,
  sucursal_destino text NOT NULL,
  modalidad text NOT NULL CHECK (modalidad IN ('retiro_gratis','envio_express')),
  estado text NOT NULL DEFAULT 'pendiente_pago' CHECK (estado IN ('pendiente_pago','apartado_bodega','en_traslado','listo_retiro','entregado','cancelado')),
  cliente text,
  telefono text,
  notas text
);

GRANT SELECT, INSERT, UPDATE ON public.reservations TO authenticated;
GRANT ALL ON public.reservations TO service_role;
GRANT USAGE ON SEQUENCE public.reservations_code_seq TO authenticated, service_role;

ALTER TABLE public.reservations ENABLE ROW LEVEL SECURITY;

CREATE INDEX reservations_created_at_idx ON public.reservations (created_at DESC);

CREATE POLICY "Staff read reservations" ON public.reservations FOR SELECT TO authenticated
USING ((select public.has_role((select auth.uid()), 'vendor')) OR (select public.has_role((select auth.uid()), 'admin')));

CREATE POLICY "Staff create own reservations" ON public.reservations FOR INSERT TO authenticated
WITH CHECK (created_by = (select auth.uid()) AND ((select public.has_role((select auth.uid()), 'vendor')) OR (select public.has_role((select auth.uid()), 'admin'))));

CREATE POLICY "Staff update reservations" ON public.reservations FOR UPDATE TO authenticated
USING ((select public.has_role((select auth.uid()), 'vendor')) OR (select public.has_role((select auth.uid()), 'admin')))
WITH CHECK ((select public.has_role((select auth.uid()), 'vendor')) OR (select public.has_role((select auth.uid()), 'admin')));

CREATE OR REPLACE FUNCTION public.touch_reservation() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at := now(); NEW.code := OLD.code; NEW.created_by := OLD.created_by; NEW.created_at := OLD.created_at; RETURN NEW; END $$;

CREATE TRIGGER reservations_touch BEFORE UPDATE ON public.reservations FOR EACH ROW EXECUTE FUNCTION public.touch_reservation();