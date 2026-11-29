import { createServerFn } from "@tanstack/react-start";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import { answer, validateCsv } from "@/lib/inventory";
import { queryAuditDetails } from "@/lib/query-audit";
import {
  auditResultForAction,
  inventoryRowsToJson,
  mapInventoryRow,
} from "@/lib/inventory-db";

type AppRole = Database["public"]["Enums"]["app_role"];
type AuthContext = {
  supabase: SupabaseClient<Database>;
  userId: string;
};

async function requireRole(context: AuthContext, allowed: AppRole[]) {
  const { data, error } = await context.supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", context.userId);
  if (error) throw new Error("No se pudo verificar el rol del usuario");
  const roles = (data ?? []).map((row) => row.role);
  if (!roles.some((role) => allowed.includes(role))) {
    throw new Error("Forbidden");
  }
  return roles;
}

export const getInventoryWorkspace = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const roles = await requireRole(context, ["vendor", "admin"]);
    const [inventoryResult, auditResult] = await Promise.all([
      context.supabase.from("inventory").select("*").order("id_registro"),
      context.supabase
        .from("audit_log")
        .select("*")
        .order("occurred_at", { ascending: false })
        .limit(500),
    ]);
    if (inventoryResult.error || auditResult.error) {
      throw new Error("No se pudo cargar el espacio compartido de inventario");
    }
    const emails: Record<string, string> = {};
    if (roles.includes("admin")) {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: list } = await supabaseAdmin.auth.admin.listUsers({ perPage: 200 });
      for (const u of list?.users ?? []) if (u.email) emails[u.id] = u.email;
    }
    return {
      roles,
      rows: (inventoryResult.data ?? []).map(mapInventoryRow),
      audit: auditResult.data ?? [],
      emails,
    };
  });

export const queryInventory = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z.object({ input: z.string().trim().min(1).max(500) }).parse(input),
  )
  .handler(async ({ data, context }) => {
    await requireRole(context, ["vendor", "admin"]);
    const inventoryResult = await context.supabase
      .from("inventory")
      .select("*")
      .order("id_registro");
    if (inventoryResult.error) {
      throw new Error("No se pudo cargar el inventario compartido");
    }

    const result = answer(data.input, {
      rows: (inventoryResult.data ?? []).map(mapInventoryRow),
      status: "ok",
    });
    const { supabaseAdmin } = await import(
      "@/integrations/supabase/client.server"
    );
    const detail = queryAuditDetails(data.input, result);
    const audit = await supabaseAdmin.rpc("record_query_audit_detailed", {
      _actor_id: context.userId,
      _intention: result.intent,
      _consulted_ids: result.consultedIds,
      _action: result.action,
      _result: auditResultForAction(result.action),
      _query_text: detail.query_text,
      _response_text: detail.response_text,
      _response_payload: detail.response_payload,
      _matched_skus: detail.matched_skus,
      _matched_branches: detail.matched_branches,
      _availability: detail.availability,
    });
    if (audit.error || !audit.data) {
      return {
        ok: false as const,
        error:
          "La consulta terminó, pero no se pudo guardar su línea en la auditoría compartida. No se afirma que haya quedado registrada.",
      };
    }
    return { ok: true as const, answer: { ...result, log: audit.data } };
  });

export const importInventory = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z
      .object({
        csv: z.string().min(1).max(2_000_000),
        name: z.string().trim().min(1).max(255),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    await requireRole(context, ["admin"]);
    const validated = validateCsv(data.csv);
    const { supabaseAdmin } = await import(
      "@/integrations/supabase/client.server"
    );

    if (validated.errors.length > 0) {
      const details = validated.errors.join("\n").slice(0, 4000);
      const audit = await supabaseAdmin.rpc("record_import_audit", {
        _actor_id: context.userId,
        _source_name: data.name,
        _action: "importación rechazada; inventario sin cambios",
        _result: "rejected",
        _details: details,
      });
      return {
        ok: false as const,
        errors: validated.errors,
        warnings: validated.warnings,
        auditSaved: !audit.error,
        auditError: audit.error
          ? "El archivo fue rechazado, pero tampoco se pudo guardar el rechazo en auditoría."
          : null,
      };
    }

    const replacement = await supabaseAdmin.rpc("replace_inventory", {
      _actor_id: context.userId,
      _rows: inventoryRowsToJson(validated.rows),
      _source_name: data.name,
    });
    if (replacement.error) {
      const audit = await supabaseAdmin.rpc("record_import_audit", {
        _actor_id: context.userId,
        _source_name: data.name,
        _action: "importación fallida; reemplazo revertido por completo",
        _result: "error",
        _details: "La función de reemplazo atómico devolvió un error.",
      });
      return {
        ok: false as const,
        errors: [
          "No se pudo completar el reemplazo. La operación se revirtió por completo y el inventario anterior no cambió.",
        ],
        warnings: validated.warnings,
        auditSaved: !audit.error,
        auditError: audit.error
          ? "La importación falló y tampoco se pudo guardar el fallo en auditoría."
          : null,
      };
    }

    return {
      ok: true as const,
      count: replacement.data,
      warnings: validated.warnings,
    };
  });


const itemSchema = z.object({
  id_registro: z.string().trim().min(1).max(50),
  sku: z.string().trim().min(1).max(80),
  producto: z.string().trim().min(1).max(200),
  talla: z.string().trim().min(1).max(20),
  color: z.string().trim().min(1).max(50),
  sucursal: z.string().trim().min(1).max(100),
  unidades_disponibles: z.number().int().min(0).max(1_000_000),
  estado_inventario: z.enum(["disponible", "bajo", "agotado"]),
});

async function auditCrud(actorId: string, action: string, details: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  await supabaseAdmin.rpc("record_import_audit", {
    _actor_id: actorId,
    _source_name: "edición manual",
    _action: action,
    _result: "completed",
    _details: details.slice(0, 4000),
  });
}

/** Admin-only create (isNew) or update of one inventory record. */
export const saveInventoryItem = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ item: itemSchema, isNew: z.boolean() }).parse(input))
  .handler(async ({ data, context }) => {
    await requireRole(context, ["admin"]);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const row = { ...data.item, ultima_actualizacion: new Date().toISOString() };
    const res = data.isNew
      ? await supabaseAdmin.from("inventory").insert(row)
      : await supabaseAdmin.from("inventory").update(row).eq("id_registro", row.id_registro);
    if (res.error) {
      return { ok: false as const, error: data.isNew ? "No se pudo crear. Puede que ese ID ya exista." : "No se pudo guardar el cambio." };
    }
    await auditCrud(context.userId, `${data.isNew ? "registro creado" : "registro editado"} ${row.id_registro}`, JSON.stringify(row));
    return { ok: true as const };
  });

/** Admin-only delete of one inventory record. */
export const deleteInventoryItem = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ id: z.string().min(1).max(50) }).parse(input))
  .handler(async ({ data, context }) => {
    await requireRole(context, ["admin"]);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const res = await supabaseAdmin.from("inventory").delete().eq("id_registro", data.id);
    if (res.error) return { ok: false as const, error: "No se pudo eliminar el registro." };
    await auditCrud(context.userId, `registro eliminado ${data.id}`, data.id);
    return { ok: true as const };
  });
