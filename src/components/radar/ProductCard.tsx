import { ArrowLeftRight, Copy, MessageCircle, Volume2 } from "lucide-react";
import { toast } from "sonner";
import { groupRows, isCoherentAlternative, type Group, type Row } from "@/lib/inventory";
import { whatsappConfirmation } from "@/lib/query-audit";
import { BRANCH_PHONES } from "@/lib/branches";
import { whatsappLink } from "@/lib/whatsapp";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { cardSpeech, speakSpanish } from "@/lib/speech";
import { apartadoWhatsapp, fulfillmentSteps } from "@/lib/fulfillment";
import { cn } from "@/lib/utils";
import { GroupCard, RecordsTable, fmtDate } from "./shared";

// Muestras del color real de la prenda (dato de producto, no del tema).
const SWATCH: Record<string, string> = { azul: "#1e3a8a", gris: "#9ca3af", negro: "#111111", rojo: "#b91c1c", verde: "#15803d", blanco: "#ffffff" };

export function ProductCard({ g, inventoryRows = [] }: { g: Group; inventoryRows?: Row[] }) {
  const c = g.chosen;
  if (!c) return <GroupCard g={g} />;
  const level = c.unidades === 0 ? "rojo" : c.unidades <= 2 ? "ambar" : "verde";
  const phone = BRANCH_PHONES[c.sucursal];
  const wa = phone ? whatsappLink(phone, whatsappConfirmation(c)) : null;
  const exactOptions = groupRows(inventoryRows.filter((row) => row.sku.toUpperCase() === c.sku.toUpperCase())).map((group) => ({ sucursal: group.sucursal, chosen: group.chosen }));
  const localOptions = groupRows(inventoryRows.filter((row) => row.producto === c.producto && row.sucursal === c.sucursal))
    .map((group) => ({ sucursal: group.sucursal, chosen: group.chosen }))
    .filter((option) => option.chosen && isCoherentAlternative(c, option.chosen));
  const plan = fulfillmentSteps(c, exactOptions, localOptions);
  const transferMessage = plan ? apartadoWhatsapp(c, plan.donor) : "";
  const transferPhone = plan ? BRANCH_PHONES[plan.donor.sucursal] : undefined;
  const transferLink = transferPhone && plan ? whatsappLink(transferPhone, transferMessage) : null;
  const copy = async () => {
    try { await navigator.clipboard.writeText(whatsappConfirmation(c)); toast.success("Mensaje copiado para WhatsApp"); }
    catch { toast.error("No se pudo copiar el mensaje."); }
  };
  const copyTransfer = async () => {
    try { await navigator.clipboard.writeText(transferMessage); toast.success("Mensaje de traslado copiado para WhatsApp"); }
    catch { toast.error("No se pudo copiar el mensaje de traslado."); }
  };
  return <article className="rounded-xl border bg-card p-3 text-xs">
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
      <div className="min-w-0">
        <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px]">{c.sku}</span>
        <div className="mt-1 flex items-center gap-1"><h3 className="truncate text-sm font-semibold">{c.producto}</h3><Button type="button" size="icon" variant="ghost" className="size-7 shrink-0" aria-label="Leer resumen en voz alta" title="Leer resumen en voz alta" onClick={() => speakSpanish(cardSpeech(c))}><Volume2 className="size-4" /></Button></div>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5"><span className="size-4 shrink-0 rounded-full border" style={{ backgroundColor: SWATCH[c.color.toLowerCase()] ?? "transparent" }} aria-hidden />{c.color}</span>
          <span className="rounded-full border px-2 py-0.5 font-semibold">Talla {c.talla}</span>
          <span className="text-muted-foreground">{c.sucursal}</span>
        </div>
      </div>
      <div className={cn("shrink-0 rounded-lg px-2.5 py-1.5 text-center font-semibold",
        level === "verde" && "bg-success text-success-foreground", level === "ambar" && "bg-warning text-warning-foreground", level === "rojo" && "bg-destructive/10 text-destructive")}>
        <span className="block font-mono text-lg leading-none">{c.unidades}</span>{level === "rojo" ? "agotado" : "unid."}
      </div>
    </div>
    {level === "ambar" && <p className="mt-2 text-warning-foreground">Pocas unidades: confirma en la bodega física antes de ofrecerlo.</p>}
    <p className="mt-2 text-muted-foreground">Fecha del dato: <span className="font-mono">{fmtDate(c)}</span> · Registro <span className="font-mono">{c.id_registro}</span></p>
    {(c.unidades > 0 || plan) && <div className="mt-2 flex flex-wrap gap-1">
      {c.unidades > 0 && <>
        <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => void copy()}><Copy className="size-3.5" /> Copiar confirmación para WhatsApp</Button>
        {wa && <Button asChild size="sm" variant="ghost" className="h-7 text-xs"><a href={wa} target="_blank" rel="noopener noreferrer" aria-label="Abrir WhatsApp de la sucursal"><MessageCircle className="size-3.5" /> WhatsApp sucursal</a></Button>}
      </>}
      {plan && <Dialog>
        <DialogTrigger asChild><Button type="button" size="sm" variant="outline" className="h-7 text-xs"><ArrowLeftRight className="size-3.5" /> Apartar / Traslado</Button></DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Apartar / Traslado · {c.sku}</DialogTitle>
            <DialogDescription>Opciones para atender la consulta de {c.producto} talla {c.talla}, {c.color}. Este panel solo prepara un mensaje: no genera ni confirma una reserva o traslado.</DialogDescription>
          </DialogHeader>
          <ol className="space-y-2 text-sm">
            {plan.steps.map((step) => <li key={step.priority} className="rounded-lg border p-3"><p className="font-medium">Prioridad {step.priority}: {step.title}</p><p className="mt-1 text-muted-foreground">{step.detail}</p></li>)}
          </ol>
          <DialogFooter className="flex-wrap">
            <Button type="button" variant="outline" onClick={() => void copyTransfer()}><Copy className="size-4" /> Copiar mensaje para WhatsApp</Button>
            {transferLink && <Button asChild><a href={transferLink} target="_blank" rel="noopener noreferrer"><MessageCircle className="size-4" /> Abrir WhatsApp</a></Button>}
          </DialogFooter>
        </DialogContent>
      </Dialog>}
    </div>}
    {g.duplicate && <details className="mt-1"><summary className="cursor-pointer text-warning-foreground">⚠ {g.records.length} registros para este SKU y sucursal — ver originales</summary><RecordsTable rows={g.records} highlight={c.id_registro} /></details>}
  </article>;
}
