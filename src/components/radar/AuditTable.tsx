import { useMemo, useState } from "react";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { fmtBogota } from "@/lib/inventory";

import type { DetailedAudit as Row } from "@/lib/query-audit";

const RESULT: Record<string, { label: string; cls: string }> = {
  completed: { label: "Completado", cls: "bg-success/15 text-success border-success/30" },
  rejected: { label: "Rechazado", cls: "bg-warning/15 text-warning border-warning/30" },
  error: { label: "Error", cls: "bg-destructive/15 text-destructive border-destructive/30" },
};

export function AuditTable({ rows, emails }: { rows: Row[]; emails: Record<string, string> }) {
  const [q, setQ] = useState("");
  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return rows;
    return rows.filter((r) => [emails[r.actor_id] ?? r.actor_id, r.intention, r.action, r.query_text ?? "", r.response_text ?? "", (r.matched_branches ?? []).join(" "), r.consulted_ids.join(" ")].join(" ").toLowerCase().includes(t));
  }, [rows, emails, q]);

  if (rows.length === 0) return <p className="text-xs text-muted-foreground">Aún no hay registros de auditoría visibles.</p>;
  return (
    <div className="space-y-3">
      <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por usuario, pregunta, respuesta o sucursal…" aria-label="Buscar en auditoría" />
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
