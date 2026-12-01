import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { listReservations, updateReservationStatus } from "@/lib/reservations.functions";
import { RESERVATION_STATUSES, STATUS_LABELS, type ReservationStatus } from "@/lib/reservations";

export const reservationsKey = ["reservations"] as const;

export function ReservationsPanel() {
  const list = useServerFn(listReservations);
  const update = useServerFn(updateReservationStatus);
  const qc = useQueryClient();
  const [msg, setMsg] = useState<string | null>(null);
  const { data = [], isLoading, refetch } = useQuery({ queryKey: reservationsKey, queryFn: () => list() });
  const m = useMutation({
    mutationFn: (v: { id: string; estado: ReservationStatus }) => update({ data: v }),
    onSuccess: async (r) => {
      setMsg(r.ok ? r.message : r.error);
      await Promise.all([qc.invalidateQueries({ queryKey: reservationsKey }), qc.invalidateQueries({ queryKey: ["inventory-workspace"] })]);
    },
  });

  return (
    <section className="space-y-4 py-4" aria-labelledby="res-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="res-title" className="font-display text-base font-semibold">Apartados y traslados</h2>
          <p className="text-xs text-muted-foreground">Bandeja compartida entre sedes. Al pasar a «Apartado en bodega» se descuenta 1 unidad de la sede de origen; si se cancela después, se devuelve.</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void refetch()}>Actualizar</Button>
      </div>
      {msg && <p role="status" className="text-sm text-muted-foreground">{msg}</p>}
      <div className="overflow-x-auto rounded-md border">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left text-xs">
            <tr>{["Radicado", "Fecha", "Prenda", "Origen → Destino", "Modalidad", "Cliente", "Estado"].map((h) => <th key={h} className="px-3 py-2 font-medium">{h}</th>)}</tr>
          </thead>
          <tbody>
            {data.map((r) => (
              <tr key={r.id} className="border-t">
                <td className="px-3 py-2 font-mono text-xs font-semibold">{r.code}</td>
                <td className="whitespace-nowrap px-3 py-2 text-xs text-muted-foreground">{new Date(r.created_at).toLocaleString("es-CO", { timeZone: "America/Bogota", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}</td>
                <td className="px-3 py-2"><div className="font-medium">{r.producto}</div><div className="text-xs text-muted-foreground">{r.talla} · {r.color} · {r.sku}</div></td>
                <td className="px-3 py-2 text-xs">{r.sucursal_origen} → {r.sucursal_destino}</td>
                <td className="px-3 py-2 text-xs">{r.modalidad === "retiro_gratis" ? "Retiro en tienda ($0)" : "Envío express"}</td>
                <td className="px-3 py-2 text-xs">{r.cliente || "—"}{r.telefono ? <div className="text-muted-foreground">{r.telefono}</div> : null}</td>
                <td className="px-3 py-2">
                  <Select value={r.estado} disabled={m.isPending} onValueChange={(v) => m.mutate({ id: r.id, estado: v as ReservationStatus })}>
                    <SelectTrigger className="h-8 w-44 text-xs" aria-label={`Estado de ${r.code}`}><SelectValue /></SelectTrigger>
                    <SelectContent>{RESERVATION_STATUSES.map((s) => <SelectItem key={s} value={s}>{STATUS_LABELS[s]}</SelectItem>)}</SelectContent>
                  </Select>
                </td>
              </tr>
            ))}
            {!isLoading && data.length === 0 && <tr><td colSpan={7} className="px-3 py-8 text-center text-muted-foreground">Aún no hay apartados. Regístralos desde la consulta rápida, en «Gestionar Apartado / Traslado».</td></tr>}
            {isLoading && <tr><td colSpan={7} className="px-3 py-6 text-center text-muted-foreground">Cargando apartados…</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}
