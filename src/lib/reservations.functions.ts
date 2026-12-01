import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { RESERVATION_STATUSES, shouldDiscount, shouldRestock, type ReservationStatus } from "@/lib/reservations";
import { estadoFromUnits } from "@/lib/inventory";

export const listReservations = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.from("reservations").select("*").order("created_at", { ascending: false }).limit(300);
    if (error) throw new Error("No se pudo cargar la bandeja de apartados");
    return data ?? [];
  });

export const createReservation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({
    sku: z.string().min(1).max(80), producto: z.string().min(1).max(200), talla: z.string().min(1).max(20), color: z.string().min(1).max(50),
    sucursal_origen: z.string().min(1).max(100), sucursal_destino: z.string().min(1).max(100),
    modalidad: z.enum(["retiro_gratis", "envio_express"]),
    cliente: z.string().trim().max(120).optional(), telefono: z.string().trim().max(30).optional(),
  }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase.from("reservations").insert({ ...data, cliente: data.cliente ?? null, telefono: data.telefono ?? null, created_by: context.userId }).select("code").single();
    if (error || !row) return { ok: false as const, error: "No se pudo registrar el apartado." };
    return { ok: true as const, code: row.code };
  });

export const updateReservationStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid(), estado: z.enum(RESERVATION_STATUSES) }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: current, error: readErr } = await context.supabase.from("reservations").select("*").eq("id", data.id).single();
    if (readErr || !current) return { ok: false as const, error: "Apartado no encontrado." };
    const prev = current.estado as ReservationStatus;
    const delta = shouldDiscount(prev, data.estado) ? -1 : shouldRestock(prev, data.estado) ? 1 : 0;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    let note = "";
    if (delta !== 0) {
      const { data: inv } = await supabaseAdmin.from("inventory").select("*").eq("sku", current.sku).eq("sucursal", current.sucursal_origen).limit(1).maybeSingle();
      if (!inv) return { ok: false as const, error: "No se encontró la prenda en la sede de origen." };
      if (delta < 0 && inv.unidades_disponibles < 1) return { ok: false as const, error: "La sede de origen ya no tiene unidades para apartar." };
      const units = inv.unidades_disponibles + delta;
      const upd = await supabaseAdmin.from("inventory").update({ unidades_disponibles: units, estado_inventario: estadoFromUnits(units), ultima_actualizacion: new Date().toISOString() }).eq("id_registro", inv.id_registro);
      if (upd.error) return { ok: false as const, error: "No se pudo actualizar el inventario." };
      note = delta < 0 ? ` Se descontó 1 unidad en ${current.sucursal_origen} (quedan ${units}).` : ` Se devolvió 1 unidad a ${current.sucursal_origen}.`;
      await supabaseAdmin.rpc("record_import_audit", { _actor_id: context.userId, _source_name: "apartados", _action: `${current.code}: ${prev} → ${data.estado}`, _result: "completed", _details: `${inv.id_registro} ${current.sku} unidades ${inv.unidades_disponibles} → ${units}` });
    }
    const { error } = await context.supabase.from("reservations").update({ estado: data.estado }).eq("id", data.id);
    if (error) return { ok: false as const, error: "No se pudo cambiar el estado." };
    return { ok: true as const, message: `Estado actualizado.${note}` };
  });
