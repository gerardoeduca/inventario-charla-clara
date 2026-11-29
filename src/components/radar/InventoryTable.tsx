import { useMemo, useState } from "react";
import { groupRows, norm, type Row } from "@/lib/inventory";
import { Input } from "@/components/ui/input";
import { EstadoBadge, RecordsTable, fmtDate } from "./shared";

type K = "producto" | "talla" | "color" | "sucursal";
const LABELS: Record<K, string> = { producto: "Producto", talla: "Talla", color: "Color", sucursal: "Sucursal" };

export function InventoryTable({ rows }: { rows: Row[] }) {
  const [q, setQ] = useState("");
  const [f, setF] = useState<Record<K, string>>({ producto: "", talla: "", color: "", sucursal: "" });
  const opts = (k: K) => [...new Set(rows.map((r) => r[k]))].sort();
  const filtered = useMemo(() => rows.filter((r) => {
    const text = norm(`${r.sku} ${r.producto} ${r.talla} ${r.color} ${r.sucursal}`);
    return (!q || norm(q).split(/\s+/).every((t) => text.includes(t))) && (Object.keys(f) as K[]).every((k) => !f[k] || r[k] === f[k]);
  }), [rows, f, q]);
  const groups = useMemo(() => groupRows(filtered).sort((a, b) => a.sku.localeCompare(b.sku) || a.sucursal.localeCompare(b.sucursal)), [filtered]);
  const active = q || Object.values(f).some(Boolean);

  return (
    <section className="rounded-xl border bg-card shadow-soft">
      <header className="space-y-3 border-b p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-base font-semibold">Catálogo de inventario</h2>
          <p className="text-xs text-muted-foreground">{groups.length} combinaciones · {filtered.length} de {rows.length} registros</p>
        </div>
        <Input placeholder="Buscar por SKU, producto, talla, color o sucursal…" aria-label="Buscar en inventario" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {(Object.keys(LABELS) as K[]).map((k) => (
            <select key={k} aria-label={LABELS[k]} className="h-10 w-full min-w-0 rounded-md border border-input bg-background px-3 text-sm" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })}>
              <option value="">{LABELS[k]}: todos</option>{opts(k).map((o) => <option key={o}>{o}</option>)}
            </select>
          ))}
        </div>
        {active && <button className="text-xs text-primary underline" onClick={() => { setQ(""); setF({ producto: "", talla: "", color: "", sucursal: "" }); }}>Limpiar filtros</button>}
      </header>
      <div className="max-h-[70vh] overflow-auto">
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-muted text-left text-xs uppercase tracking-wide text-muted-foreground">
            <tr>{["SKU", "Producto", "Talla", "Color", "Sucursal", "Stock", "Estado"].map((h) => <th key={h} className={`whitespace-nowrap px-3 py-2 font-medium ${h === "Stock" ? "text-right" : ""}`}>{h}</th>)}</tr>
          </thead>
          <tbody>
            {groups.length === 0 ? (
              <tr><td colSpan={7} className="px-3 py-6 text-center text-muted-foreground">Ningún registro coincide con los filtros.</td></tr>
            ) : groups.map((g) => {
              const c = g.chosen;
              return c ? (
                <tr key={g.sku + g.sucursal} className="border-t align-top hover:bg-muted/50" title={`Actualizado: ${fmtDate(c)}`}>
                  <td className="whitespace-nowrap px-3 py-2 font-mono text-xs">{c.sku}</td>
                  <td className="px-3 py-2">{c.producto}
                    {g.duplicate && <details className="mt-1 text-xs"><summary className="cursor-pointer text-warning-foreground">⚠ {g.records.length} registros — ver</summary><RecordsTable rows={g.records} highlight={c.id_registro} /></details>}
                  </td>
                  <td className="px-3 py-2">{c.talla}</td>
                  <td className="px-3 py-2">{c.color}</td>
                  <td className="whitespace-nowrap px-3 py-2">{c.sucursal}</td>
                  <td className="px-3 py-2 text-right font-mono font-semibold">{c.unidades}</td>
                  <td className="px-3 py-2"><EstadoBadge unidades={c.unidades} /></td>
                </tr>
              ) : (
                <tr key={g.sku + g.sucursal} className="border-t"><td colSpan={7} className="px-3 py-2 text-xs text-destructive">{g.sku} · {g.sucursal}: no se puede determinar (empate temporal incompatible).</td></tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
