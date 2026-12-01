import { describe, it, expect } from "vitest";
import { shouldDiscount, shouldRestock } from "@/lib/reservations";
import { compareInventories, diffToCsv } from "@/lib/inventory-compare";
import type { Row } from "@/lib/inventory";

describe("apartados e inventario", () => {
  it("descuenta solo al pasar de pendiente a apartado en bodega", () => {
    expect(shouldDiscount("pendiente_pago", "apartado_bodega")).toBe(true);
    expect(shouldDiscount("apartado_bodega", "en_traslado")).toBe(false);
  });
  it("devuelve la unidad al cancelar algo ya apartado, no si estaba pendiente", () => {
    expect(shouldRestock("en_traslado", "cancelado")).toBe(true);
    expect(shouldRestock("pendiente_pago", "cancelado")).toBe(false);
  });
});

const r1: Row = { id_registro: "INV-1", sku: "A", producto: "Camisa", talla: "M", color: "Azul", sucursal: "Norte", unidades: 5, fecha: "", ts: 0, estado: "disponible" };
const r2: Row = { id_registro: "INV-2", sku: "B", producto: "Pantalón", talla: "32", color: "Negro", sucursal: "Sur", unidades: 2, fecha: "", ts: 0, estado: "bajo" };
const base: Row[] = [r1, r2];
const _legacy: Row[] = [
  { id_registro: "INV-1", sku: "A", producto: "Camisa", talla: "M", color: "Azul", sucursal: "Norte", unidades: 5, fecha: "", ts: 0, estado: "disponible" },
  { id_registro: "INV-2", sku: "B", producto: "Pantalón", talla: "32", color: "Negro", sucursal: "Sur", unidades: 2, fecha: "", ts: 0, estado: "bajo" },
];
void _legacy;
describe("comparador de inventario", () => {
  it("calcula variaciones y marca eliminados", () => {
    const d = compareInventories(base, [{ ...r1, unidades: 3 }]);
    expect(d[0]?.diferencia).toBe(-2);
    expect(d[1]?.estado_actual).toBe("eliminado");
  });
  it("exporta CSV con variación firmada", () => {
    expect(diffToCsv(compareInventories(base, [{ ...r1, unidades: 7 }, r2]))).toContain('"+2"');
  });
});
