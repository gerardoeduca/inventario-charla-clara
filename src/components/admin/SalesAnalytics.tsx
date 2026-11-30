import { useMemo, useState } from "react";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, PieChart, Pie, Cell, LineChart, Line } from "recharts";
import { Download, Printer, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getSimulatedSales } from "@/lib/sales.functions";
import { analysisCsv, transactionsCsv, summarizeSales, categorySales, dailySales, money, growth, type SalesPeriod } from "@/lib/sales-analytics";
import { HelpHint } from "@/components/radar/HelpHint";

export const salesQuery = queryOptions({ queryKey: ["simulated-sales"], queryFn: () => getSimulatedSales() });
const colors = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];
const compact = (n: number) => new Intl.NumberFormat("es-CO", { notation: "compact", maximumFractionDigits: 1 }).format(n);
const pct = (n: number) => `${new Intl.NumberFormat("es-CO", { maximumFractionDigits: 2 }).format(n)}%`;
const periodLabel = (p: SalesPeriod) => p === "all" ? "Octubre y noviembre 2026" : p === "2026-10" ? "Octubre 2026" : "Noviembre 2026";
function download(text: string, name: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a"); a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function SalesAnalytics() {
  const { data: sales } = useSuspenseQuery(salesQuery);
  const [period, setPeriod] = useState<SalesPeriod>("all");
  const [branch, setBranch] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [distribution, setDistribution] = useState("category");
  const report = useMemo(() => summarizeSales(sales, period, branch), [sales, period, branch]);
  const oct = summarizeSales(sales, "2026-10", branch);
  const nov = summarizeSales(sales, "2026-11", branch);
  const change = growth(oct.revenue, nov.revenue);
  const categories = categorySales(report.products);
  const chartProducts = summarizeSales(sales, "all", branch).products.slice(0, 8);
  const top = report.products.slice(0, 7).map((p) => ({ name: p.sku, value: p.ingreso, share: p.share }));
  const other = report.products.slice(7).reduce((a, p) => a + p.ingreso, 0);
  if (other > 0) top.push({ name: "Otras referencias", value: other, share: report.products.slice(7).reduce((a, p) => a + p.share, 0) });
  const pieData = distribution === "category" ? categories : top;
  const filtered = report.products.filter((p) => `${p.sku} ${p.producto}`.toLocaleLowerCase("es").includes(search.toLocaleLowerCase("es")));
  const pages = Math.max(1, Math.ceil(filtered.length / 15));
  const current = Math.min(page, pages - 1);
  const timeline = dailySales(report.selected);
  return <section className="sales-report print-area space-y-6 py-3" aria-labelledby="sales-title">
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div><p className="font-mono text-xs uppercase text-primary">Inteligencia comercial · COP</p><div className="flex flex-wrap items-center gap-2"><h2 id="sales-title" className="font-display text-2xl font-semibold">Análisis de ventas</h2><HelpHint label="Ayuda del análisis de ventas" text="Estas cifras provienen de una simulación con precios ficticios. No descuentan inventario, no confirman ventas reales y no deben leerse como demanda perdida." /><span className="inline-flex max-w-xl rounded-full border border-admin/40 bg-admin/10 px-3 py-1 text-xs font-medium text-admin-foreground">Simulación de ventas con fines de análisis comercial y proyecciones (no altera el inventario real).</span></div><p className="mt-1 text-sm text-muted-foreground">{periodLabel(period)} · {branch === "all" ? "Todas las sucursales" : branch}</p></div>
      <div className="flex flex-wrap gap-2 print:hidden">
        <Button variant="outline" onClick={() => download(transactionsCsv(report.selected), `ventas-simuladas-${period}.csv`)} disabled={!report.transactions}><Download className="size-4" /> Ventas (CSV para Excel)</Button>
        <Button onClick={() => download(analysisCsv(report.products, period), `analisis-ventas-${period}.csv`)} disabled={!report.transactions}><Download className="size-4" /> Informe (CSV para Excel)</Button>
        <Button size="icon" variant="outline" aria-label="Imprimir o guardar informe PDF" title="Imprimir o guardar PDF" onClick={() => window.print()}><Printer className="size-4" /></Button>
      </div>
    </header>
    <p className="border-l-4 border-admin bg-admin/10 px-4 py-3 text-sm"><strong>Datos simulados · No son ventas reales.</strong> Precios ficticios por categoría, 200 transacciones fechadas de muestra sobre los 100 registros del catálogo original. No descuentan inventario ni prueban demanda real.</p>
    <div className="flex flex-wrap items-center gap-3 print:hidden">
      <Select value={period} onValueChange={(v) => { if (v === "all" || v === "2026-10" || v === "2026-11") { setPeriod(v); setPage(0); } }}><SelectTrigger className="w-60" aria-label="Periodo de ventas"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Consolidado bimestral</SelectItem><SelectItem value="2026-10">Octubre 2026</SelectItem><SelectItem value="2026-11">Noviembre 2026</SelectItem></SelectContent></Select>
      <Select value={branch} onValueChange={(v) => { setBranch(v); setPage(0); }}><SelectTrigger className="w-60" aria-label="Sucursal de ventas"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Todas las sucursales</SelectItem>{[...new Set(sales.map((s) => s.sucursal))].sort().map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent></Select>
    </div>
    {!report.transactions ? <p className="py-12 text-center text-muted-foreground">No hay ventas simuladas para este periodo y sucursal.</p> : <>
      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {[{ label: "Octubre · Ingresos", value: money(oct.revenue), detail: `${oct.units} unidades` }, { label: "Noviembre · Ingresos", value: money(nov.revenue), detail: `${nov.units} unidades` }, { label: "Variación noviembre / octubre", value: change === null ? "Sin base comparable" : `${change > 0 ? "+" : ""}${pct(change)}`, detail: "Misma sucursal seleccionada" }, { label: "Producto estrella · Periodo", value: report.star?.sku ?? "—", detail: `${report.star?.producto ?? ""} · ${pct(report.star?.share ?? 0)}` }, { label: "Ticket promedio · Periodo", value: money(report.average), detail: `${report.transactions} transacciones · ${report.units} unidades` }].map((k) => <div key={k.label} className="min-w-0 border-t-2 border-primary py-3"><dt className="text-xs text-muted-foreground">{k.label}</dt><dd className="mt-2 break-words font-display text-xl font-semibold">{k.value}</dd><p className="mt-1 text-xs text-muted-foreground">{k.detail}</p></div>)}
      </dl>
      <div className="grid min-w-0 gap-6 lg:grid-cols-2">
        <section className="min-w-0 border-t pt-4"><h3 className="font-display font-semibold">Ingresos por referencia · Comparativo mensual</h3><p className="mb-3 text-xs text-muted-foreground">8 principales SKU del bimestre · COP</p><div className="h-72 w-full" aria-label="Gráfico comparativo octubre y noviembre"><ResponsiveContainer width="100%" height="100%"><BarChart data={chartProducts}><CartesianGrid stroke="var(--border)" vertical={false} /><XAxis dataKey="sku" tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} interval={0} angle={-30} height={55} textAnchor="end" /><YAxis tickFormatter={compact} width={55} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} /><Tooltip formatter={(v: number) => money(v)} contentStyle={{ background: "var(--popover)", borderColor: "var(--border)", color: "var(--foreground)" }} /><Legend /><Bar dataKey="octubre" name="Octubre" fill="var(--chart-2)" isAnimationActive={false} /><Bar dataKey="noviembre" name="Noviembre" fill="var(--chart-4)" isAnimationActive={false} /></BarChart></ResponsiveContainer></div></section>
        <section className="min-w-0 border-t pt-4"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-display font-semibold">Participación en ingresos</h3><Select value={distribution} onValueChange={setDistribution}><SelectTrigger className="w-40 print:hidden" aria-label="Distribución de ventas"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="category">Por categoría</SelectItem><SelectItem value="product">Por SKU</SelectItem></SelectContent></Select></div><div className="h-60 w-full" aria-label="Gráfico de participación en ventas"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={pieData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} isAnimationActive={false}>{pieData.map((p, i) => <Cell key={p.name} fill={colors[i % colors.length]} />)}</Pie><Tooltip formatter={(v: number) => money(v)} contentStyle={{ background: "var(--popover)", borderColor: "var(--border)", color: "var(--foreground)" }} /></PieChart></ResponsiveContainer></div><ul className="grid gap-1 text-xs sm:grid-cols-2">{pieData.map((p) => <li key={p.name} className="flex justify-between gap-2"><span>{p.name}</span><strong>{pct(p.share)}</strong></li>)}</ul></section>
      </div>
      <section className="min-w-0 border-t pt-4"><h3 className="font-display font-semibold">Evolución diaria · Ingresos COP</h3><div className="h-64 w-full"><ResponsiveContainer width="100%" height="100%"><LineChart data={timeline}><CartesianGrid stroke="var(--border)" vertical={false} /><XAxis dataKey="fecha" tickFormatter={(v: string) => v.slice(5)} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} /><YAxis tickFormatter={compact} width={55} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} /><Tooltip formatter={(v: number) => money(v)} contentStyle={{ background: "var(--popover)", borderColor: "var(--border)", color: "var(--foreground)" }} /><Line type="monotone" dataKey="ingreso" name="Ingresos" stroke="var(--chart-2)" strokeWidth={2} dot={false} isAnimationActive={false} /></LineChart></ResponsiveContainer></div></section>
      <section className="space-y-3 border-t pt-4"><h3 className="font-display font-semibold">Lectura del periodo</h3><p className="text-sm leading-relaxed">En esta simulación, {periodLabel(period).toLocaleLowerCase("es")} registra <strong>{money(report.revenue)}</strong>. {report.star?.sku} ({report.star?.producto}) aporta {pct(report.star?.share ?? 0)} de los ingresos. {change === null ? "No existe base de octubre para calcular crecimiento." : `Noviembre presenta una variación de ${pct(change)} frente a octubre.`} Estos resultados describen la muestra; no permiten inferir rentabilidad, causas de variación ni ventas perdidas.</p></section>
      <section className="space-y-3 border-t pt-4"><div className="flex flex-wrap items-center justify-between gap-3"><h3 className="font-display font-semibold">Detalle por producto</h3><Input aria-label="Buscar producto en ventas" placeholder="SKU o producto" value={search} onChange={(e) => { setSearch(e.target.value); setPage(0); }} className="max-w-xs print:hidden" /></div><p className="text-xs text-muted-foreground">Participación sobre los ingresos del periodo y sucursal completos, no sobre la búsqueda. Porcentajes redondeados a dos decimales con ajuste a 100%.</p>
        <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="border-b bg-muted text-xs"><tr>{["SKU", "Producto", "Precio COP", "Unidades", "Ingresos COP", "% periodo", "Variación Nov/Oct"].map((h) => <th key={h} className="whitespace-nowrap p-3">{h}</th>)}</tr></thead><tbody>{filtered.slice(current * 15, current * 15 + 15).map((p) => { const g = growth(p.octubre, p.noviembre); return <tr key={p.sku} className="border-b"><td className="whitespace-nowrap p-3 font-mono text-xs">{p.sku}</td><td className="p-3">{p.producto}</td><td className="whitespace-nowrap p-3">{money(p.precio)}</td><td className="p-3 tabular-nums">{p.unidades}</td><td className="whitespace-nowrap p-3 tabular-nums">{money(p.ingreso)}</td><td className="p-3 tabular-nums">{pct(p.share)}</td><td className="p-3 tabular-nums">{g === null ? "Sin base" : pct(g)}</td></tr>; })}</tbody></table></div>
        {!filtered.length && <p className="text-sm text-muted-foreground">No hay productos que coincidan.</p>}
        <div className="flex items-center justify-between gap-2 print:hidden"><span className="text-xs text-muted-foreground">{filtered.length} productos · Página {current + 1} de {pages}</span><div className="flex gap-2"><Button size="icon" variant="outline" aria-label="Página anterior" disabled={current === 0} onClick={() => setPage(current - 1)}><ChevronLeft className="size-4" /></Button><Button size="icon" variant="outline" aria-label="Página siguiente" disabled={current + 1 >= pages} onClick={() => setPage(current + 1)}><ChevronRight className="size-4" /></Button></div></div>
      </section>
    </>}
  </section>;
}