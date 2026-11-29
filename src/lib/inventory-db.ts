import type { Json, Tables } from "@/integrations/supabase/types";
import { ESTADOS, type Row } from "@/lib/inventory";

export type InventoryDbRow = Tables<"inventory">;
export type AuditDbRow = Tables<"audit_log">;
export type AuditResult = "completed" | "rejected" | "error";

export function mapInventoryRow(row: InventoryDbRow): Row {
  const ts = Date.parse(row.ultima_actualizacion);
  if (!Number.isFinite(ts)) {
    throw new Error(`Fecha inválida en ${row.id_registro}`);
  }
  if (!(ESTADOS as readonly string[]).includes(row.estado_inventario)) {
    throw new Error(`Estado inválido en ${row.id_registro}`);
  }
  return {
    id_registro: row.id_registro,
    sku: row.sku,
    producto: row.producto,
    talla: row.talla,
    color: row.color,
    sucursal: row.sucursal,
    unidades: row.unidades_disponibles,
    fecha: row.ultima_actualizacion,
    ts,
    estado: row.estado_inventario as Row["estado"],
  };
}

export function inventoryRowsToJson(rows: Row[]): Json {
  return rows.map((row) => ({
    id_registro: row.id_registro,
    sku: row.sku,
    producto: row.producto,
    talla: row.talla,
    color: row.color,
    sucursal: row.sucursal,
    unidades_disponibles: row.unidades,
    ultima_actualizacion: row.fecha,
    estado_inventario: row.estado,
  }));
}

export function auditResultForAction(action: string): AuditResult {
  if (action.startsWith("error")) return "error";
  if (action.startsWith("lectura") || action === "sin coincidencias") {
    return "completed";
  }
  return "rejected";
}
