export interface Sale {
  id: string; fecha: string; source_record: string; sku: string; producto: string;
  categoria: string; talla: string; color: string; sucursal: string;
  unidades: number; precio_unitario_cop: number; total_cop: number; is_simulated: boolean;
}
export type SalesPeriod = "2026-10" | "2026-11" | "all";
export interface ProductSales {
  sku: string; producto: string; categoria: string; precio: number;
  unidades: number; ingreso: number; share: number; octubre: number; noviembre: number;
}
export const money = (n: number) => new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 }).format(n);
export function growth(previous: number, current: number): number | null {
  return previous === 0 ? null : (current - previous) / previous * 100;
}
export function selectSales(sales: Sale[], period: SalesPeriod, branch = "all") {
  return sales.filter((s) => (period === "all" || s.fecha.startsWith(period)) && (branch === "all" || s.sucursal === branch));
}
/** Largest remainder rounding: displayed participation totals exactly 100.00%. */
export function participation(values: number[]): number[] {
  const total = values.reduce((a, b) => a + b, 0);
  if (total === 0) return values.map(() => 0);
  const raw = values.map((n) => n / total * 10000);
  const units = raw.map(Math.floor);
  const ranking = raw.map((n, i) => ({ i, fraction: n - Math.floor(n) })).sort((a, b) => b.fraction - a.fraction || a.i - b.i);
  const remaining = 10000 - units.reduce((a, b) => a + b, 0);
  for (const r of ranking.slice(0, remaining)) units[r.i] = (units[r.i] ?? 0) + 1;
  return units.map((n) => n / 100);
}
export function summarizeSales(sales: Sale[], period: SalesPeriod = "all", branch = "all") {
  const selected = selectSales(sales, period, branch);
  const map = new Map<string, ProductSales>();
  for (const sale of selected) {
    const p = map.get(sale.sku) ?? { sku: sale.sku, producto: sale.producto, categoria: sale.categoria, precio: sale.precio_unitario_cop, unidades: 0, ingreso: 0, share: 0, octubre: 0, noviembre: 0 };
    p.unidades += sale.unidades;
    p.ingreso += sale.total_cop;
    map.set(sale.sku, p);
  }
  for (const sale of selectSales(sales, "all", branch)) {
    const p = map.get(sale.sku);
    if (!p) continue;
    if (sale.fecha.startsWith("2026-10")) p.octubre += sale.total_cop;
    if (sale.fecha.startsWith("2026-11")) p.noviembre += sale.total_cop;
  }
  const products = [...map.values()].sort((a, b) => b.ingreso - a.ingreso || a.sku.localeCompare(b.sku));
  const shares = participation(products.map((p) => p.ingreso));
  products.forEach((p, i) => { p.share = shares[i] ?? 0; });
  const revenue = selected.reduce((a, s) => a + s.total_cop, 0);
  return { selected, products, revenue, units: selected.reduce((a, s) => a + s.unidades, 0), transactions: selected.length, average: selected.length ? revenue / selected.length : 0, star: products[0] ?? null };
}
export function categorySales(products: ProductSales[]) {
  const map = new Map<string, number>();
  for (const p of products) map.set(p.categoria, (map.get(p.categoria) ?? 0) + p.ingreso);
  const rows = [...map].map(([name, value]) => ({ name, value, share: 0 })).sort((a, b) => b.value - a.value);
  const shares = participation(rows.map((r) => r.value));
  return rows.map((r, i) => ({ ...r, share: shares[i] ?? 0 }));
}
export function dailySales(sales: Sale[]) {
  const map = new Map<string, number>();
  for (const s of sales) map.set(s.fecha, (map.get(s.fecha) ?? 0) + s.total_cop);
  return [...map].sort(([a], [b]) => a.localeCompare(b)).map(([fecha, ingreso]) => ({ fecha, ingreso }));
}
const cell = (s: string | number) => `"${String(s).replace(/^[=+@-]/, "'$&").replace(/"/g, '""')}"`;
const csv = (rows: (string | number)[][]) => "\uFEFF" + rows.map((r) => r.map(cell).join(";")).join("\r\n");
export function analysisCsv(products: ProductSales[], period: SalesPeriod) {
  return csv([["Tipo de datos", "Periodo", "SKU", "Producto", "Precio COP (ficticio)", "Unidades", "Ingresos COP", "% participación", "Octubre COP", "Noviembre COP"], ...products.map((p) => ["SIMULADO", period, p.sku, p.producto, p.precio, p.unidades, p.ingreso, p.share.toFixed(2).replace(".", ","), p.octubre, p.noviembre])]);
}
export function transactionsCsv(sales: Sale[]) {
  return csv([["Tipo de datos", "Venta", "Fecha", "Registro origen", "SKU", "Producto", "Categoría", "Talla", "Color", "Sucursal", "Unidades", "Precio unitario COP (ficticio)", "Total COP"], ...sales.map((s) => ["SIMULADO", s.id, s.fecha, s.source_record, s.sku, s.producto, s.categoria, s.talla, s.color, s.sucursal, s.unidades, s.precio_unitario_cop, s.total_cop])]);
}