import { useMemo, useState } from "react";
import rawBaseCsv from "@/data/caso4-inventario.csv?raw";
import { validateCsv, type Row } from "@/lib/inventory";
import { compareInventories, diffToCsv } from "@/lib/inventory-compare";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function InventoryComparator({ currentRows }: { currentRows: Row[] }) {
  const [filter, setFilter] = useState("");
  const [onlyChanged, setOnlyChanged] = useState(true);
  const diffs = useMemo(() => compareInventories(validateCsv(rawBaseCsv).rows, currentRows), [currentRows]);
  const changed = diffs.filter((d) => d.diferencia !== 0);
  const net = diffs.reduce((a, d) => a + d.diferencia, 0);
  const shown = useMemo(() => {
    const t = filter.trim().toLowerCase();
    return (onlyChanged ? changed : diffs).filter((d) => !t || [d.sku, d.producto, d.sucursal, d.color, d.talla].some((v) => v.toLowerCase().includes(t)));
  }, [diffs, changed, onlyChanged, filter]);

  const download = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\uFEFF" + diffToCsv(shown)], { type: "text/csv;charset=utf-8" }));
    a.download = `comparativo-inventario-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <section className="space-y-4 py-4" aria-labelledby="cmp-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="cmp-title" className="font-display text-base font-semibold">Comparador de inventario</h2>
          <p className="text-xs text-muted-foreground">Inventario inicial (archivo maestro) frente al inventario actual.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => setOnlyChanged((v) => !v)}>{onlyChanged ? "Ver todos" : `Ver solo con cambios (${changed.length})`}</Button>
          <Button size="sm" onClick={download} disabled={shown.length === 0}>Descargar diferencias (CSV)</Button>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-lg border bg-card p-3"><p className="text-xs text-muted-foreground">Referencias comparadas</p><p className="text-lg font-bold">{diffs.length}</p></div>
        <div className="rounded-lg border bg-card p-3"><p className="text-xs text-muted-foreground">Con variación de stock</p><p className="text-lg font-bold">{changed.length}</p></div>
        <div className="rounded-lg border bg-card p-3"><p className="text-xs text-muted-foreground">Balance neto de unidades</p><p className={`text-lg font-bold ${net < 0 ? "text-destructive" : ""}`}>{net > 0 ? `+${net}` : net}</p></div>
      </div>
      <Input placeholder="Filtrar por SKU, producto o sucursal…" value={filter} onChange={(e) => setFilter(e.target.value)} className="max-w-xs" aria-label="Filtrar comparador" />
      <div className="overflow-x-auto rounded-md border">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left text-xs">
            <tr>{["ID", "Prenda", "Sucursal", "Inicial", "Actual", "Variación", "Estado"].map((h) => <th key={h} className="px-3 py-2 font-medium">{h}</th>)}</tr>
          </thead>
          <tbody>
            {shown.map((d) => (
              <tr key={d.id_registro} className="border-t">
                <td className="px-3 py-2 font-mono text-xs">{d.id_registro}</td>
                <td className="px-3 py-2">{d.producto} <span className="text-xs text-muted-foreground">({d.talla} · {d.color} · {d.sku})</span></td>
                <td className="px-3 py-2">{d.sucursal}</td>
                <td className="px-3 py-2 tabular-nums">{d.stock_base}</td>
                <td className="px-3 py-2 tabular-nums font-semibold">{d.stock_actual}</td>
                <td className={`px-3 py-2 tabular-nums font-semibold ${d.diferencia < 0 ? "text-destructive" : d.diferencia > 0 ? "text-emerald-700" : "text-muted-foreground"}`}>{d.diferencia === 0 ? "Sin cambio" : d.diferencia > 0 ? `+${d.diferencia}` : d.diferencia}</td>
                <td className="px-3 py-2 text-xs">{d.estado_actual}</td>
              </tr>
            ))}
            {shown.length === 0 && <tr><td colSpan={7} className="px-3 py-6 text-center text-muted-foreground">{onlyChanged ? "No hay cambios frente al inventario inicial." : "Sin resultados."}</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}
