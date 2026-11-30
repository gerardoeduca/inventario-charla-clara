import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const getSimulatedSales = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const role = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (role.error || !role.data) throw new Error("Acceso exclusivo para administradores.");
    const { data, error } = await context.supabase.from("simulated_sales").select("*").order("fecha").order("id").limit(1000);
    if (error) throw new Error("No se pudieron cargar las ventas simuladas.");
    return (data ?? []).map((sale) => ({
      ...sale,
      total_cop: sale.total_cop ?? sale.unidades * sale.precio_unitario_cop,
    }));
  });