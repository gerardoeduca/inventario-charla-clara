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
    expect(plan?.steps[2]?.detail).toContain("flete lo asume el cliente");
  });
  it("no propone traslado si ninguna otra sede tiene unidades", () => {
    expect(fulfillmentSteps(row("Norte Bogotá", 0), [{ sucursal: "Norte Bogotá", chosen: row("Norte Bogotá", 0) }])).toBeNull();
  });
  it("arma el mensaje de WhatsApp con el origen del stock", () => {
    expect(apartadoWhatsapp(row("Norte Bogotá", 0), row("Cali Centro", 8))).toContain("Cali Centro (8 unidades)");
  });
});
