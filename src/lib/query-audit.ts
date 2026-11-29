import type { Row } from "@/lib/inventory";
import { estadoFromUnits, type Answer } from "./inventory";

export function queryAuditDetails(input: string, result: Answer) {
  const states = new Set(result.groups.flatMap((g) => g.chosen ? [estadoFromUnits(g.chosen.unidades)] : []));
  const availability = result.action.includes("rechazada") ? "rechazada"
    : result.action === "sin coincidencias" ? "sin coincidencias"
    : result.groups.some((g) => g.indeterminate) || states.size === 0 ? "sin confirmar"
    : states.size > 1 ? "mixto" : [...states][0] ?? "sin confirmar";
  return {
    query_text: input,
    response_text: [...result.lines, ...result.groups.map((g) => {
      const c = g.chosen;
      return c ? `${c.sku} · ${c.producto} · talla ${c.talla} · ${c.color} · ${c.sucursal}: ${c.unidades} unidades (${estadoFromUnits(c.unidades)}). Fecha del dato: ${c.fecha}.` : `${g.sku} · ${g.sucursal}: disponibilidad sin confirmar.`;
    })].join("\n"),
    response_payload: JSON.parse(JSON.stringify(result)) as import("@/integrations/supabase/types").Json,
    matched_skus: [...new Set(result.groups.map((g) => g.sku))],
    matched_branches: [...new Set(result.groups.map((g) => g.sucursal))],
    availability,
  };
}

export type DetailedAudit = {
  id: string; occurred_at: string; actor_id: string; intention: string;
  consulted_ids: string[]; action: string; result: string;
  query_text?: string | null; response_text?: string | null;
  matched_skus?: string[]; matched_branches?: string[]; availability?: string | null;
};

export function summarizeQueries(rows: DetailedAudit[]) {
  // Only detailed queries count; historical imports and unknown questions cannot represent demand.
  const queries = rows.filter((r) => Boolean(r.query_text));
  const counts = (values: string[]) => {
    const map = new Map<string, number>();
    values.forEach((value) => map.set(value, (map.get(value) ?? 0) + 1));
    return [...map].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 5);
  };
  return {
    total: queries.length,
    unavailable: queries.filter((r) => r.availability === "agotado" || r.availability === "sin coincidencias").length,
    questions: counts(queries.map((r) => r.query_text?.trim().toLowerCase() ?? "")),
    products: counts(queries.flatMap((r) => [...new Set(r.matched_skus ?? [])])),
    branches: counts(queries.flatMap((r) => [...new Set(r.matched_branches ?? [])])),
    vendors: counts(queries.map((r) => r.actor_id)),
  };
}
export function whatsappConfirmation(r: Pick<Row, "sku" | "producto" | "talla" | "color" | "sucursal" | "unidades">) {
  return `Hola, te confirmo que la prenda ${r.producto} talla ${r.talla}, ${r.color} (${r.sku}) sí está disponible en nuestra sede ${r.sucursal} (${r.unidades} ${r.unidades === 1 ? "unidad" : "unidades"}). ¿Deseas que te la apartemos?`;
}

export type TransferSuggestion = { sku: string; producto: string; to: string; queries: number; from: string; units: number };

/** Branches consulted for a SKU that currently have 0 units, paired with the branch holding the most units of that SKU. */
export function transferSuggestions(audits: DetailedAudit[], rows: Row[]): TransferSuggestion[] {
  const stock = new Map<string, Map<string, Row>>();
  for (const r of rows) {
    const bySku = stock.get(r.sku) ?? new Map<string, Row>();
    const prev = bySku.get(r.sucursal);
    if (!prev || r.ts > prev.ts) bySku.set(r.sucursal, r);
    stock.set(r.sku, bySku);
  }
  const counts = new Map<string, number>();
  for (const a of audits) for (const sku of new Set(a.matched_skus ?? [])) for (const b of new Set(a.matched_branches ?? [])) {
    if (stock.get(sku)?.get(b)?.unidades === 0) counts.set(`${sku}|${b}`, (counts.get(`${sku}|${b}`) ?? 0) + 1);
  }
  const out: TransferSuggestion[] = [];
  for (const [key, queries] of counts) {
    const [sku, to] = key.split("|") as [string, string];
    const donor = [...stock.get(sku)!.values()].filter((r) => r.unidades > 0).sort((x, y) => y.unidades - x.unidades)[0];
    if (donor) out.push({ sku, producto: donor.producto, to, queries, from: donor.sucursal, units: donor.unidades });
  }
  return out.sort((x, y) => y.queries - x.queries);
}
