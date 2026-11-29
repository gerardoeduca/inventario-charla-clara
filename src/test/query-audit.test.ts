import { describe, it, expect } from "vitest";
import { answer, type Row } from "@/lib/inventory";
import { queryAuditDetails, summarizeQueries, type DetailedAudit } from "@/lib/query-audit";
import { PLANS, SURVEY_URL } from "@/lib/brand";

const row: Row = { id_registro: "INV1", sku: "PRD-002-S", producto: "Chaqueta ligera", talla: "S", color: "Rojo", sucursal: "Cali Centro", unidades: 2, fecha: "2026-11-10T09:00:00-05:00", ts: Date.parse("2026-11-10T09:00:00-05:00"), estado: "bajo" };
const audit: DetailedAudit = { id: "1", occurred_at: "2026-11-29T01:00:00Z", actor_id: "vendor", intention: "consulta SKU", consulted_ids: ["INV1"], action: "lectura", result: "completed", query_text: "PRD-002-S", matched_skus: ["PRD-002-S"], matched_branches: ["Cali Centro"], availability: "bajo" };
describe("detailed query audit", () => {
  it("preserves the exact question and response snapshot with units", () => {
    const input = "¿Hay PRD-002-S en Cali?";
    const details = queryAuditDetails(input, answer(input, { rows: [row], status: "ok" }));
    expect(details.query_text).toBe(input);
    expect(details.response_text).toContain("2 unidades (bajo)");
    expect(details.matched_branches).toEqual(["Cali Centro"]);
    expect(details.response_payload).toHaveProperty("groups.0.chosen.unidades", 2);
  });
  it("keeps low stock separate from out of stock", () => {
    expect(queryAuditDetails("PRD-002-S", answer("PRD-002-S", { rows: [row], status: "ok" })).availability).toBe("bajo");
    expect(queryAuditDetails("PRD-002-S", answer("PRD-002-S", { rows: [{ ...row, unidades: 0, estado: "agotado" }], status: "ok" })).availability).toBe("agotado");
  });
  it("counts detailed questions across sellers without fabricating historical demand", () => {
    const metrics = summarizeQueries([audit, { ...audit, id: "2", actor_id: "vendor2", availability: "agotado" }, { ...audit, id: "3", query_text: null }]);
    expect(metrics.total).toBe(2);
    expect(metrics.products).toEqual([["PRD-002-S", 2]]);
    expect(metrics.unavailable).toBe(1);
    expect(metrics.vendors).toHaveLength(2);
  });
});
describe("commercial configuration", () => {
  it("uses the supplied external survey", () => expect(SURVEY_URL).toBe("https://docs.google.com/forms/d/e/1FAIpQLScnzKpzzzh-czwUClZpQOV3rxwgIca8TkKqRPSRFtH6tHGcwA/viewform"));
  it("keeps the proposed semestral price", () => expect(PLANS.find((p) => p.label === "Semestral")?.cop).toBe(900000));
  it("keeps the proposed annual price", () => expect(PLANS.find((p) => p.label === "Anual")?.cop).toBe(1440000));
});
import { transferSuggestions, whatsappConfirmation } from "@/lib/query-audit";
describe("transfer suggestions", () => {
  const empty: Row = { ...row, id_registro: "INV2", sucursal: "Norte Bogotá", unidades: 0, estado: "agotado" };
  const full: Row = { ...row, id_registro: "INV3", sucursal: "Cali Centro", unidades: 8, estado: "disponible" };
  const q: DetailedAudit = { ...audit, matched_branches: ["Norte Bogotá"] };
  it("suggests moving stock from the branch with most units to the consulted empty branch", () => {
    expect(transferSuggestions([q, { ...q, id: "2" }], [empty, full])).toEqual([{ sku: "PRD-002-S", producto: "Chaqueta ligera", to: "Norte Bogotá", queries: 2, from: "Cali Centro", units: 8 }]);
  });
  it("no suggestion when no other branch has stock", () => {
    expect(transferSuggestions([q], [empty])).toEqual([]);
  });
  it("builds the WhatsApp message with branch and units", () => {
    expect(whatsappConfirmation(full)).toContain("sede Cali Centro (8 unidades)");
  });
});
