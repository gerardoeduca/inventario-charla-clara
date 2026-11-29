import { estadoFromUnits, fmtBogota, type Group, type Row } from "@/lib/inventory";
import { cn } from "@/lib/utils";

export function EstadoBadge({ unidades }: { unidades: number }) {
  const e = estadoFromUnits(unidades);
  return (
    <span className={cn("inline-block rounded px-1.5 py-0.5 text-xs font-medium",
      e === "agotado" && "bg-destructive/10 text-destructive",
      e === "bajo" && "bg-warning text-warning-foreground",
      e === "disponible" && "bg-success text-success-foreground")}>
      {e}{e === "bajo" ? " · confirmar" : ""}
    </span>
  );
}

export const fmtDate = (r: Row) => `${fmtBogota(r.ts)} (Bogotá)`;

export function RecordsTable({ rows, highlight }: { rows: Row[]; highlight?: string | undefined }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-xs">
        <thead className="text-left text-muted-foreground">
          <tr>{["id_registro", "SKU", "Producto", "Talla", "Color", "Sucursal", "Unid.", "Estado reg.", "Actualización"].map((h) => <th key={h} className="px-2 py-1 font-medium whitespace-nowrap">{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id_registro} className={cn("border-t", highlight === r.id_registro && "bg-accent")}>
              <td className="px-2 py-1 font-mono">{r.id_registro}</td><td className="px-2 py-1 font-mono whitespace-nowrap">{r.sku}</td>
              <td className="px-2 py-1 whitespace-nowrap">{r.producto}</td><td className="px-2 py-1">{r.talla}</td><td className="px-2 py-1">{r.color}</td>
              <td className="px-2 py-1 whitespace-nowrap">{r.sucursal}</td><td className="px-2 py-1 font-mono">{r.unidades}</td>
              <td className="px-2 py-1">{r.estado}</td><td className="px-2 py-1 whitespace-nowrap font-mono">{fmtDate(r)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function GroupCard({ g }: { g: Group }) {
  const c = g.chosen;
  return (
    <div className="rounded border bg-card p-2 text-xs">
      {c ? (
        <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 sm:grid-cols-3">
          <div><span className="text-muted-foreground">SKU </span><span className="font-mono">{c.sku}</span></div>
          <div><span className="text-muted-foreground">Registro </span><span className="font-mono">{c.id_registro}</span></div>
          <div>{c.producto}</div>
          <div><span className="text-muted-foreground">Talla </span>{c.talla} · <span className="text-muted-foreground">Color </span>{c.color}</div>
          <div>{c.sucursal}</div>
          <div><span className="font-mono font-semibold">{c.unidades}</span> u. <EstadoBadge unidades={c.unidades} /></div>
          <div className="col-span-full text-muted-foreground">Fecha del dato: <span className="font-mono">{fmtDate(c)}</span></div>
          {c.unidades > 0 && c.unidades <= 2 && <p className="col-span-full mt-2 text-warning-foreground">Confirma con la sucursal antes de ofrecerlo.</p>}
        </div>
      ) : (
        <div className="text-destructive">{g.sku} · {g.sucursal}: no se puede determinar (empate temporal incompatible).</div>
      )}
      {g.duplicate && (
        <details className="mt-1">
          <summary className="cursor-pointer text-warning-foreground">⚠ {g.records.length} registros para este SKU y sucursal — ver originales</summary>
          <RecordsTable rows={g.records} highlight={c?.id_registro} />
        </details>
      )}
    </div>
  );
}
