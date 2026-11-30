CREATE TABLE public.simulated_sales (
 id text PRIMARY KEY,
 fecha date NOT NULL CHECK (fecha BETWEEN DATE '2026-10-01' AND DATE '2026-11-30'),
 source_record text NOT NULL,
 sku text NOT NULL, producto text NOT NULL, categoria text NOT NULL,
 talla text NOT NULL, color text NOT NULL, sucursal text NOT NULL,
 unidades integer NOT NULL CHECK (unidades > 0),
 precio_unitario_cop integer NOT NULL CHECK (precio_unitario_cop > 0),
 total_cop bigint GENERATED ALWAYS AS (unidades::bigint * precio_unitario_cop) STORED,
 is_simulated boolean NOT NULL DEFAULT true CHECK (is_simulated),
 simulation_version text NOT NULL DEFAULT 'oct-nov-2026-v1'
);
GRANT SELECT ON public.simulated_sales TO authenticated;
GRANT ALL ON public.simulated_sales TO service_role;
ALTER TABLE public.simulated_sales ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Administrators read simulated sales" ON public.simulated_sales FOR SELECT TO authenticated USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')));
CREATE INDEX simulated_sales_fecha_idx ON public.simulated_sales(fecha, id);
COMMENT ON TABLE public.simulated_sales IS 'Fictitious seeded sales; independent snapshots, no stock decrement, no real sale or price claim.';
INSERT INTO public.simulated_sales (id,fecha,source_record,sku,producto,categoria,talla,color,sucursal,unidades,precio_unitario_cop)
SELECT 'SIM-'||s.m||'-'||lpad(s.n::text,3,'0'), make_date(2026,s.m,s.d), i.id_registro,i.sku,i.producto,i.producto,i.talla,i.color,i.sucursal,s.u,
CASE i.producto WHEN 'Tenis deportivos' THEN 180000 WHEN 'Chaqueta ligera' THEN 220000 WHEN 'Mochila viajera' THEN 95000 WHEN 'Pantalón clásico' THEN 130000 WHEN 'Camisa urbana' THEN 55000 ELSE 85000 END
FROM (VALUES
(1,10,3,2),(2,10,17,4),(3,10,8,1),(4,10,23,5),(5,10,11,3),(6,10,1,6),(7,10,29,2),(8,10,15,7),(9,10,6,3),(10,10,31,4),
(11,10,4,5),(12,10,18,2),(13,10,9,6),(14,10,24,1),(15,10,12,4),(16,10,2,3),(17,10,30,7),(18,10,16,2),(19,10,7,5),(20,10,28,3),
(21,10,5,4),(22,10,19,6),(23,10,10,2),(24,10,25,7),(25,10,13,1),(26,10,3,5),(27,10,27,3),(28,10,17,4),(29,10,8,2),(30,10,26,6),
(31,10,6,1),(32,10,20,5),(33,10,11,3),(34,10,26,4),(35,10,14,7),(36,10,4,2),(37,10,28,6),(38,10,18,3),(39,10,9,4),(40,10,25,5),
(41,10,7,3),(42,10,21,1),(43,10,12,4),(44,10,27,2),(45,10,15,6),(46,10,5,7),(47,10,29,4),(48,10,19,5),(49,10,10,3),(50,10,24,2),
(51,10,8,6),(52,10,22,3),(53,10,13,5),(54,10,28,4),(55,10,16,2),(56,10,6,1),(57,10,30,3),(58,10,20,6),(59,10,11,7),(60,10,23,4),
(61,10,9,2),(62,10,23,7),(63,10,14,3),(64,10,29,6),(65,10,17,5),(66,10,7,4),(67,10,31,1),(68,10,21,2),(69,10,12,6),(70,10,22,3),
(71,10,10,4),(72,10,24,2),(73,10,15,7),(74,10,30,3),(75,10,18,1),(76,10,8,6),(77,10,1,5),(78,10,22,4),(79,10,13,2),(80,10,21,7),
(81,10,11,5),(82,10,25,3),(83,10,16,2),(84,10,31,4),(85,10,19,7),(86,10,9,3),(87,10,2,6),(88,10,23,1),(89,10,14,5),(90,10,20,2),
(91,10,12,3),(92,10,26,6),(93,10,17,4),(94,10,1,2),(95,10,20,5),(96,10,10,7),(97,10,3,3),(98,10,24,4),(99,10,15,1),(100,10,19,6),
(1,11,18,5),(2,11,4,2),(3,11,26,7),(4,11,9,3),(5,11,21,6),(6,11,12,4),(7,11,30,8),(8,11,1,2),(9,11,15,6),(10,11,7,5),
(11,11,19,3),(12,11,5,7),(13,11,27,4),(14,11,10,6),(15,11,22,2),(16,11,13,8),(17,11,29,5),(18,11,2,4),(19,11,16,7),(20,11,8,3),
(21,11,20,8),(22,11,6,4),(23,11,28,5),(24,11,11,2),(25,11,23,7),(26,11,14,3),(27,11,28,6),(28,11,3,8),(29,11,17,4),(30,11,9,5),
(31,11,21,4),(32,11,7,6),(33,11,29,2),(34,11,12,8),(35,11,24,3),(36,11,15,7),(37,11,27,4),(38,11,4,5),(39,11,18,8),(40,11,10,6),
(41,11,22,7),(42,11,8,5),(43,11,30,3),(44,11,13,4),(45,11,25,8),(46,11,16,2),(47,11,26,7),(48,11,5,6),(49,11,19,4),(50,11,11,8),
(51,11,23,2),(52,11,9,8),(53,11,1,6),(54,11,14,5),(55,11,26,4),(56,11,17,7),(57,11,25,3),(58,11,6,8),(59,11,20,2),(60,11,12,7),
(61,11,24,6),(62,11,10,3),(63,11,2,8),(64,11,15,4),(65,11,27,5),(66,11,18,2),(67,11,24,7),(68,11,7,6),(69,11,21,3),(70,11,13,8),
(71,11,25,5),(72,11,11,8),(73,11,3,4),(74,11,16,7),(75,11,28,6),(76,11,19,3),(77,11,23,8),(78,11,8,2),(79,11,22,5),(80,11,14,4),
(81,11,26,8),(82,11,12,4),(83,11,4,6),(84,11,17,3),(85,11,29,2),(86,11,20,8),(87,11,22,5),(88,11,9,7),(89,11,23,4),(90,11,15,6),
(91,11,27,4),(92,11,13,2),(93,11,5,8),(94,11,18,7),(95,11,30,3),(96,11,21,5),(97,11,21,6),(98,11,10,8),(99,11,24,7),(100,11,16,4)
) AS s(n,m,d,u) JOIN public.inventory i ON i.id_registro='INV-'||lpad(s.n::text,3,'0');