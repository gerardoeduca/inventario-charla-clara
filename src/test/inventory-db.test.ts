import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { validateCsv } from "@/lib/inventory";
import {
  auditResultForAction,
  inventoryRowsToJson,
  mapInventoryRow,
} from "@/lib/inventory-db";

const csv = readFileSync("src/data/caso4-inventario.csv", "utf8");
const source = validateCsv(csv);

describe("database row mapping", () => {
  it("preserves all 100 source IDs and values through the JSON import mapping", () => {
    const mapped = inventoryRowsToJson(source.rows);
    expect(mapped).toHaveLength(100);
    expect(JSON.parse(JSON.stringify(mapped))).toEqual(
      source.rows.map((row) => ({
        id_registro: row.id_registro,
        sku: row.sku,
        producto: row.producto,
        talla: row.talla,
        color: row.color,
        sucursal: row.sucursal,
        unidades_disponibles: row.unidades,
        ultima_actualizacion: row.fecha,
        estado_inventario: row.estado,
      })),
    );
  });

  it("maps PRD-003-M's newer INV-002 record with quantity 1", () => {
    const row = mapInventoryRow({
      id_registro: "INV-002",
      sku: "PRD-003-M",
      producto: "Mochila viajera",
      talla: "M",
      color: "Verde",
      sucursal: "Centro Bogotá",
      unidades_disponibles: 1,
      ultima_actualizacion: "2026-11-11T10:00:00-05:00",
      estado_inventario: "bajo",
    });
    expect(row.id_registro).toBe("INV-002");
    expect(row.unidades).toBe(1);
    expect(row.ts).toBe(Date.parse("2026-11-11T10:00:00-05:00"));
  });
});

describe("audit result mapping", () => {
  it("marks reads and no-match reads completed", () => {
    expect(auditResultForAction("lectura; 1 resultado(s) mostrados, sin cambios")).toBe("completed");
    expect(auditResultForAction("sin coincidencias")).toBe("completed");
  });

  it("marks writes, out-of-scope requests, and failures distinctly", () => {
    expect(auditResultForAction("rechazada; sin cambios")).toBe("rejected");
    expect(auditResultForAction("rechazada")).toBe("rejected");
    expect(auditResultForAction("error de consulta; sin confirmar")).toBe("error");
  });
});
