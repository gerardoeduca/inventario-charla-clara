import { useMemo, useState } from "react";
import csv from "@/data/caso4-inventario.csv?raw";
import { answer, validateCsv, type Answer } from "@/lib/inventory";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ProductCard } from "./ProductCard";

const EXAMPLES = [["Consultar PRD-002-S", "PRD-002-S"], ["Chaqueta ligera en Medellín", "chaqueta ligera en Medellín"], ["Existencias de talla L", "talla L"]] as const;

export function DemoChat() {
  const rows = useMemo(() => validateCsv(csv).rows, []);
  const [msgs, setMsgs] = useState<{ q: string; a: Answer }[]>([]);
  const [q, setQ] = useState("");
  const send = (text: string) => {
    const input = text.trim();
    if (!input) return;
    setMsgs((m) => [{ q: input, a: answer(input, { rows, status: "ok" }) }, ...m]);
    setQ("");
  };
  return <section className="space-y-3">
    <p className="text-xs text-muted-foreground">{rows.length} registros de muestra · Solo lectura · Las consultas de la demostración no se guardan.</p>
    <div className="flex flex-wrap gap-1.5" aria-label="Consultas rápidas">{EXAMPLES.map(([label, query]) => <Button key={label} size="sm" variant="outline" className="h-7 rounded-full text-xs" onClick={() => send(query)}>{label}</Button>)}</div>
    <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); send(q); }}>
      <Input value={q} onChange={(e) => setQ(e.target.value)} className="min-w-0 flex-1 basis-64" placeholder="Referencia o producto, talla, color y ciudad" aria-label="Consulta" />
      <Button type="submit">Consultar</Button>
    </form>
    <div className="space-y-4">{msgs.map((m, i) => <div key={i} className="space-y-2">
      <div className="ml-auto w-fit max-w-[85%] rounded-xl bg-primary px-3 py-1.5 text-sm text-primary-foreground">{m.q}</div>
      {m.a.lines.filter((l) => !l.startsWith("Encontré ") && !l.startsWith("Filtros identificados:")).map((l, j) => <p key={j} className="text-sm">{l}</p>)}
      <div className="grid gap-2 sm:grid-cols-2">{m.a.groups.slice(0, 20).map((g) => <ProductCard key={g.sku + g.sucursal} g={g} />)}</div>
    </div>)}</div>
  </section>;
}
