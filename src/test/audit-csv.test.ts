import { describe, expect, it } from "vitest";
import { auditToCsv } from "@/lib/audit-csv";

describe("auditToCsv", () => {
  it("exports the seller email and exact question and response", () => {
    const csv = auditToCsv([{ occurred_at: "2026-01-01T15:00:00Z", actor_id: "u1", action: "consulta", intention: "stock", result: "completed", consulted_ids: ["a"], details: null, log_line: "[LOG]", query_text: "¿Hay chaqueta?", response_text: "2 unidades", matched_branches: ["Cali Centro"] }], { u1: "vendedor@grupo5.com" });
    expect(csv).toContain("vendedor@grupo5.com");
    expect(csv).toContain("¿Hay chaqueta?");
    expect(csv).toContain("2 unidades");
    expect(csv).toContain("Cali Centro");
  });
  it("exports one header plus one line per audit row, escaping commas", () => {
    const csv = auditToCsv([{ occurred_at: "2026-01-01T15:00:00Z", actor_id: "u1", action: "consulta", intention: "stock", result: "ok", consulted_ids: ["a", "b"], details: "x, y", log_line: "[LOG]" }]);
    const lines = csv.replace("\uFEFF", "").split("\r\n");
    expect(lines).toHaveLength(2);
    expect(lines[1]).toContain('"x, y"');
    expect(lines[1]).toContain("u1");
  });
});
