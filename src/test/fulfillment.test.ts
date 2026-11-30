import { describe, expect, it } from "vitest";
import { apartadoWhatsapp, fulfillmentSteps } from "@/lib/fulfillment";
import type { Row } from "@/lib/inventory";

const row = (sucursal: string, unidades: number): Row => ({
  id_registro: sucursal, sku: "PRD-002-S", producto: "Chaqueta ligera", talla: "S", color: "Rojo",
  sucursal, unidades, fecha: "", ts: 1, estado: unidades === 0 ? "agotado" : "disponible",
});

describe("fulfillmentSteps", () => {
  it("ordena disponibilidad local, retiro gratis y envío express cuando hay stock en otra ciudad", () => {
    const plan = fulfillmentSteps(row("Norte Bogotá", 0), [{ sucursal: "Cali Centro", chosen: row("Cali Centro", 8) }]);
    expect(plan?.steps.map((step) => step.priority)).toEqual([1, 2, 3]);
    expect(plan?.steps[1]?.title).toContain("Click & Collect");
    expect(plan?.steps[1]?.detail).toContain("4 a 6 días hábiles");
    expect(plan?.steps[1]?.detail).toContain("abono previo");
    expect(plan?.steps[2]?.detail).toContain("flete lo asume el cliente");
  });
  it("prioriza una alternativa local sin cambiar la sucursal de origen del traslado", () => {
    const from = row("Norte Bogotá", 0);
    const localAlternative = { ...row("Norte Bogotá", 3), sku: "PRD-002-M", talla: "M" };
    const donor = row("Cali Centro", 8);
    const plan = fulfillmentSteps(from, [{ sucursal: "Cali Centro", chosen: donor }], [{ sucursal: "Norte Bogotá", chosen: localAlternative }]);
    expect(plan?.donor).toEqual(donor);
    expect(plan?.steps[0]?.detail).toContain("Alternativa inmediata en tienda local");
    expect(plan?.steps[1]?.detail).toContain("Cali Centro");
  });
  it("no propone traslado si ninguna otra sede tiene unidades", () => {
    expect(fulfillmentSteps(row("Norte Bogotá", 0), [{ sucursal: "Norte Bogotá", chosen: row("Norte Bogotá", 0) }])).toBeNull();
  });
  it("arma el mensaje de WhatsApp con el origen del stock", () => {
    expect(apartadoWhatsapp(row("Norte Bogotá", 0), row("Cali Centro", 8))).toContain("Cali Centro (8 unidades)");
  });
});
