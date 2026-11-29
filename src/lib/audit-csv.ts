import { fmtBogota } from "./inventory";

export type AuditRow = { occurred_at: string; actor_id: string; action: string; intention: string; result: string; consulted_ids: string[]; details: string | null; log_line: string; query_text?: string | null; response_text?: string | null; matched_skus?: string[]; matched_branches?: string[]; availability?: string | null };

const esc = (v: string) => (/[",\n\r;]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

export function auditToCsv(rows: AuditRow[], emails: Record<string, string> = {}): string {
  const head = ["fecha_hora_bogota", "usuario", "accion", "intencion", "resultado", "ids_consultados", "detalles", "linea_log", "pregunta", "respuesta", "referencias", "sucursales_consultadas", "disponibilidad"];
  const body = rows.map((r) => [fmtBogota(new Date(r.occurred_at)), emails[r.actor_id] ?? r.actor_id, r.action, r.intention, r.result, r.consulted_ids.join(" "), r.details ?? "", r.log_line, r.query_text ?? "", r.response_text ?? "", (r.matched_skus ?? []).join(" "), (r.matched_branches ?? []).join(" "), r.availability ?? ""].map(esc).join(","));
  return "\uFEFF" + [head.join(","), ...body].join("\r\n");
}
