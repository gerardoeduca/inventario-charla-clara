import { useState } from "react";
import { Printer } from "lucide-react";
import stock from "@/assets/ai-stock.png.asset.json";
import group from "@/assets/grupo5-transparente.png.asset.json";
import type { Row } from "@/lib/inventory";
import type { DetailedAudit } from "@/lib/query-audit";
import { DEFAULT_TICKET, executiveSummary, fmtCop } from "@/lib/executive-report";
import { fmtBogota } from "@/lib/inventory";
import { useStoreName } from "@/lib/store-name";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function ExecutiveReport({ audits, rows }: { audits: DetailedAudit[]; rows: Row[] }) {
  const [ticket, setTicket] = useState(DEFAULT_TICKET);
  const [store] = useStoreName();
  const s = executiveSummary(audits, rows, ticket);
  return <div className="space-y-3">
    <div className="flex flex-wrap items-end gap-3 print:hidden">
      <label className="text-xs">Ticket promedio (COP)<Input type="number" min={0} value={ticket} onChange={(e) => setTicket(Number(e.target.value) || 0)} className="mt-1 h-8 w-40" /></label>
      <Button onClick={() => window.print()}><Printer className="size-4" /> Imprimir o guardar PDF</Button>
    </div>
    <article className="print-area space-y-6 rounded-xl border bg-card p-6 text-sm">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b pb-4">
        <div className="flex items-center gap-4"><img src={group.url} alt="Grupo5" className="h-12 w-32 object-contain" /><img src={stock.url} alt="ai Stock®" className="h-14 w-20 object-contain" /></div>
        <div className="text-right"><h2 className="font-display text-xl font-semibold">Reporte Gerencial{store ? ` · ${store}` : ""}</h2><p className="text-xs text-muted-foreground">Generado {fmtBogota(new Date())} (Bogotá)</p></div>
      </header>
      <section><h3 className="mb-1 font-semibold">Dinero potencial rescatado</h3><p className="font-display text-3xl font-semibold text-primary">{fmtCop(s.rescuedValue)}</p>
        <p className="text-xs text-muted-foreground">{s.rescuedUnits} unidades sugeridas en traslados inter-sedes × ticket promedio de {fmtCop(ticket)}. Estimación potencial, no ventas confirmadas.</p>
        {s.transfers.length > 0 && <ul className="mt-2 space-y-1 text-xs">{s.transfers.slice(0, 8).map((t) => <li key={t.sku + t.to}>{t.sku} ({t.producto}): {t.from} → {t.to} · {t.queries} consultas, {t.units} u. disponibles</li>)}</ul>}
      </section>
      <section><h3 className="mb-2 font-semibold">Demanda insatisfecha · 5 prendas más pedidas en 0 unidades</h3>
        {s.topUnmet.length ? <ol className="list-decimal space-y-1 pl-5">{s.topUnmet.map((u) => <li key={u.sku}><span className="font-mono">{u.sku}</span> {u.producto} — {u.queries} {u.queries === 1 ? "consulta" : "consultas"}</li>)}</ol> : <p className="text-muted-foreground">Aún no hay consultas sobre prendas agotadas.</p>}
      </section>
      <footer className="border-t pt-3 text-xs text-muted-foreground">Basado en {audits.filter((a) => a.query_text).length} consultas detalladas visibles. ai Stock® · Grupo5 Soluciones Informáticas</footer>
    </article>
  </div>;
}
