import { MessageCircle } from "lucide-react";
import type { Row } from "@/lib/inventory";
import { apartadoWhatsapp, fulfillmentSteps, type StockOption } from "@/lib/fulfillment";
import { BRANCH_PHONES } from "@/lib/branches";
import { whatsappLink } from "@/lib/whatsapp";
import { Button } from "@/components/ui/button";

export function FulfillmentPanel({ from, options }: { from: Row; options: StockOption[] }) {
  const plan = fulfillmentSteps(from, options);
  if (!plan) return null;
  const phone = BRANCH_PHONES[plan.donor.sucursal];
  const link = phone ? whatsappLink(phone, apartadoWhatsapp(from, plan.donor)) : null;
  return (
    <section className="space-y-2 rounded-xl border bg-card p-3 text-xs" aria-label="Gestionar Apartado / Traslado">
      <h3 className="text-sm font-semibold">Gestionar Apartado / Traslado</h3>
      <ol className="space-y-2">
        {plan.steps.map((step) => (
          <li key={step.priority} className="rounded-lg border p-2">
            <p className="font-medium">Prioridad {step.priority}: {step.title}</p>
            <p className="mt-1 text-muted-foreground">{step.detail}</p>
          </li>
        ))}
      </ol>
      {link && (
        <Button asChild size="sm" className="h-8 text-xs">
          <a href={link} target="_blank" rel="noopener noreferrer">
            <MessageCircle className="size-3.5" /> Enviar confirmación por WhatsApp
          </a>
        </Button>
      )}
    </section>
  );
}
