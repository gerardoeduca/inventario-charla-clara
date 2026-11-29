import { summarizeQueries, transferSuggestions, type DetailedAudit } from "@/lib/query-audit";
import type { Row } from "@/lib/inventory";

export function QueryMetrics({ rows, emails, inventory = [] }: { rows: DetailedAudit[]; emails: Record<string, string>; inventory?: Row[] }) {
  const metrics = summarizeQueries(rows);
  const transfers = transferSuggestions(rows, inventory).slice(0, 5);
  const lists = [
    { title: "Preguntas más frecuentes", rows: metrics.questions },
    { title: "Referencias más consultadas", rows: metrics.products },
    { title: "Sucursales consultadas", rows: metrics.branches },
    { title: "Consultas por usuario", rows: metrics.vendors.map(([id, count]) => [emails[id] ?? "Usuario sin correo disponible", count] as [string, number]) },
  ];
  return <section className="space-y-4 border-y py-5" aria-label="Arqueo de consultas">
    <div className="flex flex-wrap gap-8"><div><p className="text-2xl font-semibold">{metrics.total}</p><p className="text-sm text-muted-foreground">Consultas con detalle</p></div><div><p className="text-2xl font-semibold text-warning-foreground">{metrics.unavailable}</p><p className="text-sm text-muted-foreground">Sin stock o sin coincidencias</p></div></div>
    <p className="text-xs text-muted-foreground">Resumen de los últimos {rows.length} registros visibles; no representa ventas perdidas confirmadas. Las sucursales corresponden al inventario consultado, no a la ubicación del vendedor.</p>
    {transfers.length > 0 && <div className="space-y-2">{transfers.map((t) => <p key={t.sku + t.to} className="rounded-lg border border-warning bg-warning/20 p-3 text-sm"><b>Alerta logística:</b> {t.queries} {t.queries === 1 ? "consulta" : "consultas"} de {t.sku} ({t.producto}) en {t.to} (0 unidades). Hay {t.units} unidades en {t.from}. Sugerencia: solicitar traslado inter-sedes.</p>)}</div>}
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">{lists.map((list) => <div key={list.title} className="min-w-0"><h3 className="mb-3 text-sm font-semibold">{list.title}</h3>{list.rows.length ? <ol className="space-y-2">{list.rows.map(([label, count]) => <li key={label} className="flex items-start justify-between gap-3 text-xs"><span className="break-words">{label}</span><span className="font-mono text-primary">{count}</span></li>)}</ol> : <p className="text-xs text-muted-foreground">Sin consultas detalladas todavía.</p>}</div>)}</div>
  </section>;
}