import { describe, expect, it } from "vitest";
import { executiveSummary } from "@/lib/executive-report";
import type { Row } from "@/lib/inventory";
import type { DetailedAudit } from "@/lib/query-audit";
import { FAQ_ITEMS } from "@/lib/faq";

const row = (sucursal: string, unidades: number, sku = "PRD-1"): Row => ({ id_registro: sucursal + sku, sku, producto: "Chaqueta", talla: "M", color: "Negro", sucursal, unidades, fecha: "", ts: 1, estado: unidades === 0 ? "agotado" : unidades <= 2 ? "bajo" : "disponible" });
const audit = (sku: string, branch: string): DetailedAudit => ({ id: Math.random().toString(), occurred_at: "", actor_id: "u", intention: "", consulted_ids: [], action: "", result: "", query_text: "q", matched_skus: [sku], matched_branches: [branch] });

describe("executiveSummary", () => {
  it("multiplica las unidades sugeridas por el ticket promedio de $85.000", () => {
    const s = executiveSummary([audit("PRD-1", "Cali"), audit("PRD-1", "Cali")], [row("Cali", 0), row("Medellín", 5)]);
    expect(s.rescuedUnits).toBe(2);
    expect(s.rescuedValue).toBe(170000);
  });
  it("no sugiere más unidades de las que tiene la sede donante", () => {
    const audits = [1, 2, 3].map(() => audit("PRD-1", "Cali"));
    expect(executiveSummary(audits, [row("Cali", 0), row("Medellín", 1)]).rescuedUnits).toBe(1);
  });
  it("lista como demanda insatisfecha prendas en 0 unidades aunque nadie tenga stock", () => {
    const s = executiveSummary([audit("PRD-1", "Cali")], [row("Cali", 0)]);
    expect(s.rescuedValue).toBe(0);
    expect(s.unmetQueries).toBe(1);
    expect(s.unmetDemandValue).toBe(85000);
    expect(s.topUnmet).toEqual([{ sku: "PRD-1", producto: "Chaqueta", queries: 1 }]);
  });
});

describe("FAQ de objeciones", () => {
  it("responde las 4 objeciones comerciales", () => {
    expect(FAQ_ITEMS).toHaveLength(4);
    expect(FAQ_ITEMS.map((i) => i.q).join(" ")).toMatch(/caja.*instalarse.*capacitación.*información/s);
    FAQ_ITEMS.forEach((i) => expect(i.a.length).toBeGreaterThan(10));
  });
});
