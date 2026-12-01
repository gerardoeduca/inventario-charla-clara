import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { MessageCircle } from "lucide-react";
import type { Row } from "@/lib/inventory";
import { apartadoWhatsapp, fulfillmentSteps, type StockOption } from "@/lib/fulfillment";
import { BRANCH_PHONES } from "@/lib/branches";
import { whatsappLink } from "@/lib/whatsapp";
import { createReservation } from "@/lib/reservations.functions";
import type { Modalidad } from "@/lib/reservations";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/** canRegister: only signed-in workspaces can save reservations (the public demo never writes). */
export function FulfillmentPanel({ from, options, canRegister = false }: { from: Row; options: StockOption[]; canRegister?: boolean }) {
  const plan = fulfillmentSteps(from, options);
  const create = useServerFn(createReservation);
  const qc = useQueryClient();
  const [cliente, setCliente] = useState("");
  const [telefono, setTelefono] = useState("");
  const [result, setResult] = useState<string | null>(null);
  const m = useMutation({
    mutationFn: (modalidad: Modalidad) => create({ data: { sku: plan!.donor.sku, producto: plan!.donor.producto, talla: plan!.donor.talla, color: plan!.donor.color, sucursal_origen: plan!.donor.sucursal, sucursal_destino: from.sucursal, modalidad, cliente: cliente || undefined, telefono: telefono || undefined } }),
    onSuccess: async (r) => { setResult(r.ok ? `Apartado registrado: ${r.code}. Síguelo en «Apartados y traslados».` : r.error); await qc.invalidateQueries({ queryKey: ["reservations"] }); },
  });
  if (!plan) return null;
  const phone = BRANCH_PHONES[plan.donor.sucursal];
  const link = phone ? whatsappLink(phone, apartadoWhatsapp(from, plan.donor)) : null;
  const done = Boolean(result?.startsWith("Apartado registrado"));
  return (
    <section className="space-y-2 rounded-xl border bg-card p-3 text-xs" aria-label="Gestionar Apartado / Traslado">
      <h3 className="text-sm font-semibold">Gestionar Apartado / Traslado</h3>
      <ol className="space-y-2">
        {plan.steps.map((step) => (
          <li key={step.priority} className="rounded-lg border p-2">
            <p className="font-medium">Prioridad {step.priority}: {step.title}</p>
            <p className="mt-1 text-muted-foreground">{step.detail}</p>
            {canRegister && !done && step.priority > 1 && (
              <Button size="sm" variant="outline" className="mt-2 h-7 text-xs" disabled={m.isPending} onClick={() => m.mutate(step.priority === 2 ? "retiro_gratis" : "envio_express")}>
                {step.priority === 2 ? "Registrar retiro en tienda" : "Registrar envío express"}
              </Button>
            )}
          </li>
        ))}
      </ol>
      {canRegister && !done && (
        <div className="grid gap-2 sm:grid-cols-2">
          <Input className="h-8 text-xs" placeholder="Nombre del cliente (opcional)" value={cliente} maxLength={120} onChange={(e) => setCliente(e.target.value)} aria-label="Nombre del cliente" />
          <Input className="h-8 text-xs" placeholder="Teléfono del cliente (opcional)" value={telefono} maxLength={30} onChange={(e) => setTelefono(e.target.value)} aria-label="Teléfono del cliente" />
        </div>
      )}
      {result && <p role="status" className="font-medium">{result}</p>}
      {link && (
        <Button asChild size="sm" className="h-8 text-xs">
          <a href={link} target="_blank" rel="noopener noreferrer"><MessageCircle className="size-3.5" /> Enviar confirmación por WhatsApp</a>
        </Button>
      )}
    </section>
  );
}
