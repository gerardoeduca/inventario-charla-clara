import type { Row } from "@/lib/inventory";
import { transferSuggestions, type DetailedAudit } from "@/lib/query-audit";

export const DEFAULT_TICKET = 85000;

/** Each query on a SKU at a branch with 0 units counts as one unit of demand, capped by the donor branch's stock. */
export function executiveSummary(audits: DetailedAudit[], rows: Row[], ticket = DEFAULT_TICKET) {
  const transfers = transferSuggestions(audits, rows);
  const rescuedUnits = transfers.reduce((sum, t) => sum + Math.min(t.queries, t.units), 0);
  const latest = new Map<string, Row>();
  for (const r of rows) { const k = `${r.sku}|${r.sucursal}`; const p = latest.get(k); if (!p || r.ts > p.ts) latest.set(k, r); }
  const unmet = new Map<string, { sku: string; producto: string; queries: number }>();
  for (const a of audits) {
    if (!a.query_text) continue;
    for (const sku of new Set(a.matched_skus ?? [])) for (const b of new Set(a.matched_branches ?? [])) {
      const r = latest.get(`${sku}|${b}`);
      if (r?.unidades !== 0) continue;
      const item = unmet.get(sku) ?? { sku, producto: r.producto, queries: 0 };
      item.queries += 1;
      unmet.set(sku, item);
    }
  }
  const ranked = [...unmet.values()].sort((x, y) => y.queries - x.queries || x.sku.localeCompare(y.sku));
  const topUnmet = ranked.slice(0, 5);
  const unmetQueries = ranked.reduce((sum, item) => sum + item.queries, 0);
  const price = Math.max(0, ticket);
  const unmetDemandValue = unmetQueries * price;
  return { transfers, rescuedUnits, rescuedValue: rescuedUnits * price, topUnmet, unmetQueries, unmetDemandValue, unmetValue: unmetDemandValue };
}

export const fmtCop = (n: number) => `$${n.toLocaleString("es-CO")} COP`;
