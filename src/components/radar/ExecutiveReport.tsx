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
import { HelpHint } from "./HelpHint";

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
        <div className="text-right"><div className="flex items-center justify-end gap-1"><h2 className="font-display text-xl font-semibold">Reporte Gerencial{store ? ` · ${store}` : ""}</h2><HelpHint label="Ayuda del reporte gerencial" text="El dinero potencial rescatado estima unidades que existen en otra sede y podrían trasladarse. La demanda estimada no atendida suma consultas de referencias con stock 0, valoradas con el ticket promedio. Ninguna cifra confirma una venta perdida." /></div><p className="text-xs text-muted-foreground">Generado {fmtBogota(new Date())} (Bogotá)</p></div>
      </header>
      <div className="grid gap-4 sm:grid-cols-2">
        <section className="rounded-xl border p-4">
          <div className="mb-1 flex items-center gap-1"><h3 className="font-semibold">Dinero potencial rescatado</h3><HelpHint label="Ayuda sobre dinero potencial rescatado" text="Estimación del valor de las unidades disponibles en otras sedes que podrían trasladarse, calculada con el ticket promedio. No representa ventas realizadas." /></div>
          <p className="font-display text-3xl font-semibold text-primary">{fmtCop(s.rescuedValue)}</p>
          {s.rescuedValue === 0 && <p role="status" className="mt-3 rounded-lg border border-warning bg-warning/20 p-3 text-sm font-medium">No hay unidades disponibles en otras tiendas para trasladar las referencias consultadas.</p>}
          <p className="mt-2 text-xs text-muted-foreground">{s.rescuedUnits} unidades sugeridas en traslados inter-sedes × ticket promedio de {fmtCop(ticket)}. Estimación potencial, no ventas confirmadas.</p>
          {s.transfers.length > 0 && <ul className="mt-2 space-y-1 text-xs">{s.transfers.slice(0, 8).map((t) => <li key={t.sku + t.to}>{t.sku} ({t.producto}): {t.from} → {t.to} · {t.queries} consultas, {t.units} u. disponibles</li>)}</ul>}
        </section>
        <section className="rounded-xl border p-4">
          <div className="mb-1 flex items-center gap-1"><h3 className="font-semibold">Demanda estimada no atendida</h3><HelpHint label="Ayuda sobre demanda estimada no atendida" text="Suma consultas de prendas agotadas y las valora con el ticket promedio. Es un indicador de interés comercial; no confirma que se hubiera realizado una venta." /></div>
          <p className="font-display text-3xl font-semibold">{fmtCop(s.unmetDemandValue)}</p>
          <p className="mt-2 text-sm font-medium">Interés comercial estimado en prendas agotadas (no constituye venta perdida confirmada).</p>
          <p className="mt-1 text-xs text-muted-foreground">{s.unmetQueries} {s.unmetQueries === 1 ? "consulta" : "consultas"} de referencias con stock 0 × ticket promedio de {fmtCop(ticket)}.</p>
          {s.topUnmet.length ? <ol className="mt-3 list-decimal space-y-1 pl-5 text-xs">{s.topUnmet.map((u) => <li key={u.sku}><span className="font-mono">{u.sku}</span> {u.producto} — {u.queries} {u.queries === 1 ? "consulta" : "consultas"}</li>)}</ol> : <p className="mt-3 text-xs text-muted-foreground">Aún no hay consultas sobre prendas agotadas.</p>}
        </section>
      </div>
      <footer className="border-t pt-3 text-xs text-muted-foreground">Basado en {audits.filter((a) => a.query_text).length} consultas detalladas visibles. ai Stock® · Grupo5 Soluciones Informáticas</footer>
    </article>
  </div>;
}
