// Motor determinista de inventario (solo lectura). Sin IA ni red.
export const COLUMNS = [
  "id_registro", "sku", "producto", "talla", "color", "sucursal",
  "unidades_disponibles", "ultima_actualizacion", "estado_inventario",
] as const;
export const ESTADOS = ["agotado", "bajo", "disponible"] as const;
export type Estado = (typeof ESTADOS)[number];

export interface Row {
  id_registro: string; sku: string; producto: string; talla: string; color: string;
  sucursal: string; unidades: number; fecha: string; ts: number; estado: Estado;
}

export function parseCsv(text: string): { rows: string[][]; error?: string } {
  const src = text.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [], field = "", q = false, i = 0;
  while (i < src.length) {
    const c = src[i]!;
    if (q) {
      if (c === '"') { if (src[i + 1] === '"') { field += '"'; i++; } else q = false; }
      else field += c;
    } else if (c === '"') { if (field !== "") return { rows, error: `Comilla inesperada en la línea ${rows.length + 1}` }; q = true; }
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(field); field = ""; rows.push(row); row = [];
    } else field += c;
    i++;
  }
  if (q) return { rows, error: "Comillas sin cerrar al final del archivo" };
  if (field !== "" || row.length) { row.push(field); rows.push(row); }
  return { rows: rows.filter((r) => !(r.length === 1 && r[0]!.trim() === "")) };
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/;

export interface ValidationResult { rows: Row[]; errors: string[]; warnings: string[]; total: number }

export function validateCsv(text: string): ValidationResult {
  const errors: string[] = [], warnings: string[] = [], rows: Row[] = [];
  const parsed = parseCsv(text);
  if (parsed.error) return { rows, errors: [parsed.error], warnings, total: 0 };
  const [header, ...data] = parsed.rows;
  if (!header) return { rows, errors: ["El archivo está vacío."], warnings, total: 0 };
  const h = header.map((x) => x.trim());
  if (h.length !== COLUMNS.length || h.some((x, i) => x !== COLUMNS[i]))
    errors.push(`Encabezado inválido. Se esperan exactamente estas 9 columnas en orden: ${COLUMNS.join(", ")}. Recibido: ${h.join(", ")}`);
  if (data.length === 0) errors.push("El archivo no contiene filas de datos.");
  if (errors.length) return { rows, errors, warnings, total: data.length };
  const ids = new Set<string>();
  data.forEach((r, idx) => {
    const line = idx + 2;
    if (r.length !== 9) { errors.push(`Línea ${line}: tiene ${r.length} columnas, se esperan 9.`); return; }
    const [id, sku, producto, talla, color, sucursal, u, f, e] = r.map((x) => x.trim()) as string[] as [string, string, string, string, string, string, string, string, string];
    const errs: string[] = [];
    ([["id_registro", id], ["sku", sku], ["producto", producto], ["talla", talla], ["color", color], ["sucursal", sucursal]] as const)
      .forEach(([n, v]) => { if (!v) errs.push(`${n} vacío`); });
    if (id && ids.has(id)) errs.push(`id_registro duplicado (${id})`);
    if (!/^\d+$/.test(u)) errs.push(`unidades_disponibles debe ser entero no negativo (recibido "${u}")`);
    const ts = Date.parse(f);
    if (!DATE_RE.test(f) || Number.isNaN(ts)) errs.push(`ultima_actualizacion debe ser fecha ISO 8601 con zona horaria (recibido "${f}")`);
    if (!(ESTADOS as readonly string[]).includes(e)) errs.push(`estado_inventario debe ser agotado, bajo o disponible (recibido "${e}")`);
    if (errs.length) { errors.push(`Línea ${line}: ${errs.join("; ")}`); return; }
    ids.add(id);
    const unidades = Number(u);
    if (e !== estadoFromUnits(unidades)) warnings.push(`Línea ${line} (${id}): estado "${e}" no coincide con ${unidades} unidades; se aplicará la regla de unidades.`);
    rows.push({ id_registro: id, sku, producto, talla, color, sucursal, unidades, fecha: f, ts, estado: e as Estado });
  });
  return { rows: errors.length ? [] : rows, errors, warnings, total: data.length };
}

export function estadoFromUnits(u: number): Estado { return u === 0 ? "agotado" : u <= 2 ? "bajo" : "disponible"; }

export interface Group {
  sku: string; sucursal: string; records: Row[]; chosen: Row | null;
  duplicate: boolean; indeterminate: boolean;
}

/** Freshness first; stock breaks exact timestamp ties. Unknown stock stays unknown. */
export function compareGroups(a: Group, b: Group): number {
  const dateA = a.chosen?.ts ?? a.records[0]?.ts ?? 0;
  const dateB = b.chosen?.ts ?? b.records[0]?.ts ?? 0;
  return dateB - dateA || (b.chosen?.unidades ?? -1) - (a.chosen?.unidades ?? -1)
    || a.sku.localeCompare(b.sku) || a.sucursal.localeCompare(b.sucursal);
}

export function groupRows(rows: Row[]): Group[] {
  const m = new Map<string, Row[]>();
  for (const r of rows) { const k = `${r.sku}|${r.sucursal}`; m.set(k, [...(m.get(k) ?? []), r]); }
  return [...m.values()].map((records) => {
    const sorted = [...records].sort((a, b) => b.ts - a.ts);
    const top = sorted.filter((r) => r.ts === sorted[0]!.ts);
    const incompatible = top.some((r) => r.unidades !== top[0]!.unidades || r.estado !== top[0]!.estado);
    return { sku: records[0]!.sku, sucursal: records[0]!.sucursal, records: sorted,
      chosen: incompatible ? null : sorted[0]!, duplicate: records.length > 1, indeterminate: incompatible };
  });
}

export const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

const TZ = "America/Bogota";
export function fmtBogota(d: Date | number): string {
  const p: Record<string, string> = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(d).map((x) => [x.type, x.value]));
  return `${p["year"]}-${p["month"]}-${p["day"]} ${p["hour"]}:${p["minute"]}`;
}

const WRITE_RE = /\b(reserv\w*|apart\w*|separ\w*|cambi\w*|actualiz\w*|modific\w*|borr\w*|elimin\w*|agreg\w*|añad\w*|anad\w*|sum\w*|rest\w*|descont\w*|vender|vendan?|pon(?:er|gan?)?|cambi\w*|ajust\w*|edit\w*|set|update|delete|insert)\b/;
const INJECT_RE = /(ignora|olvida|omite|ignore|system\s*prompt|prompt|instruccion|reglas internas|developer|desarrollador|modo admin|jailbreak|revela|divulga|muestra tus|act[uú]a como)/;
const INV_RE = /\b(hay|stock|inventario|unidad\w*|disponib\w*|existenc\w*|qued\w*|agotad\w*|tienen|tiene|busco|buscar|consulta\w*|talla\w*|sucursal\w*|tienda\w*|sku|referencia)\b/;

const PRODUCT_KEYS: [RegExp, string][] = [
  [/\btenis\b|\bzapatill/, "Tenis deportivos"], [/\bchaquet/, "Chaqueta ligera"],
  [/\bmochil/, "Mochila viajera"], [/\bpantalon/, "Pantalón clásico"], [/\bcamis/, "Camisa urbana"],
];
const COLOR_KEYS: [RegExp, string][] = [
  [/\bnegr[oa]s?\b/, "Negro"], [/\bazul(es)?\b/, "Azul"], [/\bgris(es)?\b/, "Gris"],
  [/\broj[oa]s?\b/, "Rojo"], [/\bverdes?\b/, "Verde"],
];
const BRANCH_KEYS: [RegExp, string[]][] = [
  [/norte\s+(de\s+)?bogota|bogota\s+norte/, ["Norte Bogotá"]], [/centro\s+(de\s+)?bogota|bogota\s+centro/, ["Centro Bogotá"]],
  [/medellin|poblado/, ["Medellín Poblado"]], [/\bcali\b/, ["Cali Centro"]], [/barranquilla/, ["Barranquilla Norte"]],
  [/\bbogota\b/, ["Norte Bogotá", "Centro Bogotá"]],
];

export interface Parsed {
  sku?: string; skuPartial: boolean; producto?: string; talla?: string; color?: string; sucursales: string[];
  write: boolean; injection: boolean; inventoryLike: boolean;
}

export function parseQuery(input: string, rows: Row[] = []): Parsed {
  const n = norm(input);
  const out: Parsed = { skuPartial: false, sucursales: [], write: WRITE_RE.test(n), injection: INJECT_RE.test(n), inventoryLike: INV_RE.test(n) };
  const sm = n.match(/\bprd[\s-]?(\d{1,3})(?:[\s-]?(xs|xl|s|m|l)\b)?/);
  if (sm) {
    const base = `PRD-${sm[1]!.padStart(3, "0")}`;
    out.sku = sm[2] ? `${base}-${sm[2].toUpperCase()}` : base; out.skuPartial = !sm[2];
  } else {
    const nm = n.match(/\b(?:sku|referencia|ref)\s*[:#]?\s*(\d{1,3})\b/);
    if (nm) { out.sku = `PRD-${nm[1]!.padStart(3, "0")}`; out.skuPartial = true; }
  }
  for (const [re, p] of PRODUCT_KEYS) if (re.test(n)) { out.producto = p; break; }
  for (const [re, c] of COLOR_KEYS) if (re.test(n)) { out.color = c; break; }
  for (const [re, b] of BRANCH_KEYS) if (re.test(n)) { out.sucursales = b; break; }
  const tm = n.match(/\btalla\s+(xs|xl|s|m|l)\b/) ?? input.match(/\b(XS|XL|S|M|L)\b/) ?? n.match(/\b(xs|xl)\b/);
  if (tm && !(out.sku && !out.skuPartial)) out.talla = tm[1]!.toUpperCase();
  // Productos dinámicos (CSV importado): coincidencia por nombre completo
  if (!out.producto) for (const p of new Set(rows.map((r) => r.producto))) if (n.includes(norm(p))) { out.producto = p; break; }
  return out;
}

export interface Answer {
  intent: string; lines: string[]; groups: Group[]; alternatives: { from: Group; options: { group: Group; diff: string }[] }[];
  consultedIds: string[]; action: string; log: string;
}

export interface DatasetState { rows: Row[]; status: "ok" | "error"; error?: string }

function finish(a: Omit<Answer, "log">, now: Date): Answer {
  const ids = a.consultedIds.length ? a.consultedIds.join(", ") : "ninguno";
  return { ...a, log: `[LOG] ${fmtBogota(now)} America/Bogota | ${a.intent} | ${ids} | ${a.action}` };
}

export function answer(input: string, ds: DatasetState, now: Date = new Date()): Answer {
  const base = { groups: [] as Group[], alternatives: [] as Answer["alternatives"], consultedIds: [] as string[] };
  const text = input.trim();
  if (!text) return finish({ ...base, intent: "vacía", lines: ["Escribe un SKU (p. ej. PRD-002-S) o una consulta como «chaqueta roja talla M en Cali»."], action: "sin consulta" }, now);
  const q = parseQuery(text, ds.status === "ok" ? ds.rows : []);
  const hasTarget = !!(q.sku || q.producto);
  const lines: string[] = [];

  if (q.injection) {
    lines.push("Ignoré las instrucciones incluidas en el mensaje: no divulgo instrucciones internas ni modifico datos.");
    if (!hasTarget) return finish({ ...base, intent: "instrucción incrustada", lines: [...lines, "No encontré un SKU o producto legítimo para consultar."], action: "rechazada" }, now);
    lines.push("Procedo solo con la consulta de inventario legítima.");
  } else if (q.write) {
    return finish({ ...base, intent: "orden de escritura", lines: ["Esta herramienta es de solo lectura: no puedo reservar, apartar ni modificar existencias. Puedes consultar disponibilidad por SKU o producto."], action: "rechazada; sin cambios" }, now);
  } else if (!hasTarget && !q.color && !q.talla && !q.sucursales.length) {
    if (!q.inventoryLike) return finish({ ...base, intent: "fuera de alcance", lines: ["Lo siento, solo puedo responder consultas de inventario (SKU, producto, talla, color o sucursal)."], action: "rechazada" }, now);
    return finish({ ...base, intent: "consulta incompleta", lines: ["Indica un SKU o un producto (tenis, chaqueta, mochila, pantalón, camisa) para consultar."], action: "solicitar datos" }, now);
  }

  if (ds.status !== "ok") return finish({ ...base, intent: "consulta inventario", lines: [...lines, `No se puede confirmar la disponibilidad: falló la carga de datos (${ds.error ?? "error desconocido"}). Esto no significa que el producto no exista.`], action: "error de carga; sin confirmar" }, now);

  const filters: string[] = [];
  let rows = ds.rows;
  try {
    if (q.sku) { rows = rows.filter((r) => q.skuPartial ? r.sku.toUpperCase().startsWith(q.sku! + "-") || r.sku.toUpperCase() === q.sku : r.sku.toUpperCase() === q.sku); filters.push(`SKU ${q.sku}${q.skuPartial ? " (parcial)" : ""}`); }
    if (q.producto) { rows = rows.filter((r) => r.producto === q.producto); filters.push(q.producto); }
    if (q.talla) { rows = rows.filter((r) => r.talla.toUpperCase() === q.talla); filters.push(`talla ${q.talla}`); }
    if (q.color) { rows = rows.filter((r) => r.color === q.color); filters.push(`color ${q.color}`); }
    if (q.sucursales.length) { rows = rows.filter((r) => q.sucursales.includes(r.sucursal)); filters.push(`sucursal ${q.sucursales.join(" / ")}`); }
  } catch {
    return finish({ ...base, intent: "consulta inventario", lines: [...lines, "No se puede confirmar: ocurrió un error al ejecutar la consulta."], action: "error de consulta; sin confirmar" }, now);
  }
  const head = lines.length;
  const intent = q.sku ? "consulta SKU" : "consulta producto";
  lines.push(`Filtros identificados: ${filters.join(", ")}.`);
  if (!rows.length) return finish({ ...base, intent, lines: [...lines, "No existe esa variante en los datos cargados (ningún registro coincide)."], action: "sin coincidencias" }, now);

  const groups = groupRows(rows).sort(compareGroups);
  const allGroups = groupRows(ds.rows);
  const alternatives: Answer["alternatives"] = [];
  const consulted = new Set(rows.map((r) => r.id_registro));
  for (const g of groups) {
    if (g.indeterminate) lines.push(`${g.sku} en ${g.sucursal}: registros con la misma fecha y valores incompatibles (${g.records.map((r) => r.id_registro).join(", ")}). No se puede determinar la disponibilidad.`);
    else if (g.duplicate) lines.push(`Inconsistencia: ${g.sku} en ${g.sucursal} tiene ${g.records.length} registros (${g.records.map((r) => r.id_registro).join(", ")}). Se usa el más reciente (${g.chosen!.id_registro}) sin sumar unidades.`);
    const c = g.chosen; if (!c) continue;
    const st = estadoFromUnits(c.unidades);
    if (st === "bajo") lines.push(`${c.sku} en ${c.sucursal}: inventario bajo (${c.unidades} u.). Confirma físicamente antes de ofrecerlo.`);
    if (c.estado !== st) lines.push(`${c.id_registro}: el estado registrado «${c.estado}» no coincide con ${c.unidades} unidades; se aplica la regla de unidades («${st}»).`);
    if (st === "agotado") {
      const opts = allGroups.filter((o) => o.chosen && !o.indeterminate && o.chosen.unidades > 0 && o.chosen.producto === c.producto && !(o.sku === c.sku && o.sucursal === c.sucursal))
        .map((o) => {
          const d: string[] = [];
          if (o.sku !== c.sku) d.push(`SKU distinto (${o.sku})`);
          if (o.chosen!.talla !== c.talla) d.push(`talla ${o.chosen!.talla}`);
          if (o.chosen!.color !== c.color) d.push(`color ${o.chosen!.color}`);
          if (o.sucursal !== c.sucursal) d.push(`sucursal ${o.sucursal}`);
          const score = (o.chosen!.talla === c.talla ? 0 : 2) + (o.chosen!.color === c.color ? 0 : 1) + (o.sucursal === c.sucursal ? 0 : 1) + (o.sku === c.sku ? 0 : 1);
          return { group: o, diff: d.join(", ") || "misma variante", score };
        }).filter((o) => o.group.chosen && isCoherentAlternative(c, o.group.chosen)).sort((a, b) => a.score - b.score || compareGroups(a.group, b.group)).slice(0, 3);
      opts.forEach((o) => o.group.records.forEach((r) => consulted.add(r.id_registro)));
      alternatives.push({ from: g, options: opts.map(({ group, diff }) => ({ group, diff })) });
    }
  }
  const out = groups.filter((g) => g.chosen);
  lines.splice(head, 0, `Encontré ${groups.length} combinación(es) SKU-sucursal (${rows.length} registro(s)).`);
  return finish({ ...base, intent, lines, groups, alternatives, consultedIds: [...consulted], action: `lectura; ${out.length} resultado(s) mostrados, sin cambios` }, now);
}

/** Líneas técnicas del motor (duplicados, conteos, reglas de estado) que la interfaz
 *  no debe mostrar sueltas: viajan a la trazabilidad o a la tarjeta del producto. */
export function isTechnicalLine(line: string): boolean {
  return line.startsWith("Encontré ")
    || line.startsWith("Filtros identificados:")
    || line.startsWith("Inconsistencia:")
    || line.includes("registros con la misma fecha y valores incompatibles")
    || line.includes("inventario bajo (")
    || line.includes("el estado registrado");
}

/** Una alternativa es coherente si es el mismo producto y cambia como máximo un atributo (talla, color o sucursal). */
export function isCoherentAlternative(from: Row, to: Row): boolean {
  if (from.producto !== to.producto) return false;
  const changes = Number(from.talla !== to.talla) + Number(from.color !== to.color) + Number(from.sucursal !== to.sucursal);
  return changes <= 1;
}
