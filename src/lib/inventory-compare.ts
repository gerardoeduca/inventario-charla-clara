import type { Row } from "@/lib/inventory";

export type InventoryDiff = {
  id_registro: string; sku: string; producto: string; sucursal: string; talla: string; color: string;
  stock_base: number; stock_actual: number; diferencia: number; estado_actual: Row["estado"] | "eliminado";
};

export function compareInventories(base: Row[], current: Row[]): InventoryDiff[] {
  const map = new Map(current.map((r) => [r.id_registro, r]));
  return base.map((b) => {
    const c = map.get(b.id_registro);
    const actual = c ? c.unidades : 0;
    return { id_registro: b.id_registro, sku: b.sku, producto: b.producto, sucursal: b.sucursal, talla: b.talla, color: b.color,
      stock_base: b.unidades, stock_actual: actual, diferencia: actual - b.unidades, estado_actual: c ? c.estado : "eliminado" };
  });
}

const q = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
export function diffToCsv(diffs: InventoryDiff[]): string {
  const head = ["ID", "SKU", "Producto", "Sucursal", "Talla", "Color", "Stock base", "Stock actual", "Variación", "Estado actual"];
  const rows = diffs.map((d) => [d.id_registro, d.sku, d.producto, d.sucursal, d.talla, d.color, d.stock_base, d.stock_actual, d.diferencia > 0 ? `+${d.diferencia}` : d.diferencia, d.estado_actual].map(q).join(","));
  return [head.map(q).join(","), ...rows].join("\r\n");
}
