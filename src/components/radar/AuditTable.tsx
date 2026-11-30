import { useMemo, useState } from "react";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { fmtBogota, type Row as InventoryRow } from "@/lib/inventory";
import { summarizeQueries, transferSuggestions, type DetailedAudit as Row } from "@/lib/query-audit";
import { HelpHint } from "./HelpHint";

const RESULT: Record<string, { label: string; cls: string }> = {
  completed: { label: "Completado", cls: "bg-success/15 text-success border-success/30" },
  rejected: { label: "Rechazado", cls: "bg-warning/15 text-warning border-warning/30" },
  error: { label: "Error", cls: "bg-destructive/15 text-destructive border-destructive/30" },
};

export function AuditTable({ rows, emails, inventory = [] }: { rows: Row[]; emails: Record<string, string>; inventory?: InventoryRow[] }) {
  const [q, setQ] = useState("");
  const metrics = useMemo(() => summarizeQueries(rows), [rows]);
  const transfers = useMemo(() => transferSuggestions(rows, inventory).slice(0, 5), [rows, inventory]);
  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return rows;
    return rows.filter((r) => [emails[r.actor_id] ?? r.actor_id, r.intention, r.action, r.query_text ?? "", r.response_text ?? "", (r.matched_branches ?? []).join(" "), r.consulted_ids.join(" ")].join(" ").toLowerCase().includes(t));
  }, [rows, emails, q]);
  const trends = [
    { title: "Preguntas más frecuentes", items: metrics.questions },
    { title: "Referencias más consultadas", items: metrics.products },
  ];

  if (rows.length === 0) return <p className="text-xs text-muted-foreground">Aún no hay registros de auditoría visibles.</p>;
  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <article className="space-y-3 rounded-xl border bg-card p-4">
          <div className="flex items-center gap-1"><h3 className="font-semibold">1. Consultas registradas</h3><HelpHint label="Ayuda sobre consultas registradas" text="Cuenta las consultas detalladas visibles guardadas en la auditoría. El resumen no representa ventas perdidas confirmadas." /></div>
          <p className="font-display text-3xl font-semibold">{metrics.total}</p>
          <p className="text-xs text-muted-foreground">{metrics.unavailable} sin stock o sin coincidencias. El resumen usa los últimos {rows.length} registros visibles y no representa ventas perdidas confirmadas.</p>
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por usuario, pregunta, respuesta o sucursal…" aria-label="Buscar en auditoría" />
        </article>
        <article className="space-y-3 rounded-xl border bg-card p-4">
          <div className="flex items-center gap-1"><h3 className="font-semibold">2. Oportunidades de traslado</h3><HelpHint label="Ayuda sobre oportunidades de traslado" text="Muestra referencias consultadas sin stock en una sede que sí tienen unidades disponibles en otra. Es una sugerencia logística, no una reserva." /></div>
          {transfers.length === 0 ? <p className="text-sm text-muted-foreground">No hay unidades en otra sede para las referencias consultadas en cero.</p> : transfers.map((t) => (
            <p key={t.sku + t.to} className="rounded-lg border border-warning bg-warning/20 p-3 text-sm"><b>Alerta logística:</b> {t.queries} {t.queries === 1 ? "consulta" : "consultas"} de {t.sku} ({t.producto}) en {t.to} (0 unidades). Hay {t.units} unidades en {t.from}. Sugerencia: solicitar traslado inter-sedes.</p>
          ))}
        </article>
        <article className="space-y-3 rounded-xl border bg-card p-4">
          <div className="flex items-center gap-1"><h3 className="font-semibold">3. Tendencias de búsqueda</h3><HelpHint label="Ayuda sobre tendencias de búsqueda" text="Resume las preguntas y referencias más frecuentes en los registros visibles; describe búsquedas, no ventas." /></div>
          <div className="grid gap-4 sm:grid-cols-2">
            {trends.map((list) => (
              <div key={list.title}>
                <h4 className="mb-2 text-sm font-medium">{list.title}</h4>
                {list.items.length ? <ol className="space-y-2">{list.items.map(([label, count]) => <li key={label} className="flex items-start justify-between gap-3 text-xs"><span className="break-words">{label}</span><span className="font-mono text-primary">{count}</span></li>)}</ol> : <p className="text-xs text-muted-foreground">Sin consultas detalladas todavía.</p>}
              </div>
            ))}
          </div>
        </article>
        <article className="space-y-3 rounded-xl border bg-card p-4">
          <div className="flex items-center gap-1"><h3 className="font-semibold">4. Trazabilidad y detalle</h3><HelpHint label="Ayuda sobre trazabilidad y detalle" text="Permite revisar quién consultó, cuándo, qué preguntó, la respuesta registrada y los identificadores. Las sucursales son las consultadas, no la ubicación del vendedor." /></div>
          <p className="text-xs text-muted-foreground">Cada fila conserva la hora de Colombia, el usuario, la pregunta, la respuesta registrada y los identificadores consultados. Las sucursales corresponden al inventario consultado, no a la ubicación del vendedor.</p>
          <p className="text-sm">{metrics.vendors.length} {metrics.vendors.length === 1 ? "usuario con consultas detalladas" : "usuarios con consultas detalladas"} · {metrics.branches.length} sucursales en el resumen.</p>
        </article>
      </div>
      <div className="max-h-[60vh] overflow-auto rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="whitespace-nowrap">Fecha y hora</TableHead>
              <TableHead>Usuario</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead>Pregunta y respuesta</TableHead>
              <TableHead>Sucursales consultadas</TableHead>
              <TableHead>IDs consultados</TableHead>
              <TableHead>Resultado</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((r) => {
              const res = RESULT[r.result] ?? { label: r.result, cls: "bg-muted text-muted-foreground border-border" };
              return (
                <TableRow key={r.id}>
                  <TableCell className="whitespace-nowrap font-mono text-xs">{fmtBogota(new Date(r.occurred_at))}</TableCell>
                  <TableCell className="text-xs">{emails[r.actor_id] ?? <span className="font-mono text-muted-foreground">{r.actor_id.slice(0, 8)}…</span>}</TableCell>
                  <TableCell className="text-xs capitalize">{r.intention}</TableCell>
                  <TableCell className="min-w-64 max-w-96 whitespace-normal text-xs"><p className="font-medium break-words">{r.query_text ?? "Registro anterior sin pregunta guardada"}</p><p className="mt-1 text-muted-foreground">{r.action}</p>{r.response_text && <details className="mt-2"><summary className="cursor-pointer text-primary">Ver respuesta registrada</summary><p className="mt-2 whitespace-pre-wrap break-words text-muted-foreground">{r.response_text}</p></details>}</TableCell>
                  <TableCell className="min-w-36 whitespace-normal text-xs">{r.matched_branches?.join(", ") || "—"}</TableCell>
                  <TableCell className="max-w-64 text-xs">
                    {r.consulted_ids.length === 0 ? <span className="text-muted-foreground">—</span> : (
                      <div className="flex flex-wrap gap-1">
                        {r.consulted_ids.slice(0, 6).map((id) => <span key={id} className="rounded border bg-muted px-1.5 py-0.5 font-mono text-[11px]">{id}</span>)}
                        {r.consulted_ids.length > 6 && <span className="text-muted-foreground">+{r.consulted_ids.length - 6}</span>}
                      </div>
                    )}
                  </TableCell>
                  <TableCell><span className={`whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-medium ${res.cls}`}>{r.availability ?? res.label}</span></TableCell>
                </TableRow>
              );
            })}
            {filtered.length === 0 && <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground">No hay registros que coincidan.</TableCell></TableRow>}
          </TableBody>
        </Table>
      </div>
      <p className="text-xs text-muted-foreground">{filtered.length} de {rows.length} registros</p>
    </div>
  );
}
