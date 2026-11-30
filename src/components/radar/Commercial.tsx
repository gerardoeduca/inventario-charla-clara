import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { PLANS } from "@/lib/brand";
import { computeRoi } from "@/lib/roi";

const cop = (n: number) => new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 }).format(n);

export function Plans() {
  return <div className="grid gap-5 sm:grid-cols-2">{PLANS.map((plan) => <article key={plan.label} className={`relative rounded-lg border p-5 ${plan.badge ? "border-primary" : ""}`}>
    {plan.badge && <span className="absolute -top-3 right-4 rounded-full bg-primary px-3 py-0.5 text-xs font-semibold text-primary-foreground">{plan.badge}</span>}
    <h3 className="font-medium">Plan {plan.label}</h3>
    <p className="mt-3 text-4xl font-semibold">{cop(plan.monthly)} <span className="text-sm font-normal text-muted-foreground">COP / mes</span></p>
    <p className="text-xs text-muted-foreground">por punto de venta</p>
    <p className="mt-3 text-sm text-muted-foreground">{plan.billing}: {cop(plan.cop)} COP · Propuesta sujeta a validación de alcance y condiciones.</p>
  </article>)}</div>;
}

export function RoiCalculator() {
  const [price, setPrice] = useState(85000);
  const [items, setItems] = useState(4);
  const roi = computeRoi(price, items);
  return <Collapsible className="rounded-lg border">
    <CollapsibleTrigger className="group flex w-full items-center justify-between gap-3 p-4 text-left text-sm font-medium">Calcula el retorno para tu tienda <ChevronDown className="size-4 shrink-0 transition-transform group-data-[state=open]:rotate-180" /></CollapsibleTrigger>
    <CollapsibleContent className="space-y-5 border-t p-4">
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="space-y-2 text-sm"><span>Precio promedio de la prenda (COP)</span><Input type="number" min={0} step={1000} value={price} onChange={(e) => setPrice(Number(e.target.value))} /></label>
        <div className="space-y-3 text-sm"><span id="roi-items">Prendas no vendidas al mes por falta de stock: <b>{items}</b></span><Slider aria-labelledby="roi-items" min={1} max={15} step={1} value={[items]} onValueChange={([v]) => setItems(v ?? 4)} /></div>
      </div>
      <dl className="grid gap-4 sm:grid-cols-3">
        <div><dt className="text-xs text-muted-foreground">Venta mensual recuperable</dt><dd className="text-xl font-semibold">{cop(roi.recovered)}</dd></div>
        <div><dt className="text-xs text-muted-foreground">Inversión en ai Stock</dt><dd className="text-xl font-semibold">{cop(roi.planCost)}</dd></div>
        <div><dt className="text-xs text-muted-foreground">Balance neto a favor</dt><dd className={`text-xl font-semibold ${roi.net >= 0 ? "text-primary" : "text-destructive"}`}>{cop(roi.net)}</dd></div>
      </dl>
      {roi.breakEvenItems !== null && <p className="text-sm text-muted-foreground">Con recuperar solo {roi.breakEvenItems} {roi.breakEvenItems === 1 ? "prenda" : "prendas"} al mes, la plataforma se financia sola.</p>}
    </CollapsibleContent>
  </Collapsible>;
}

export function RetailSources() {
  return <section className="space-y-5 border-b py-10" aria-labelledby="retail-title">
    <p className="font-mono text-xs uppercase text-primary">Contexto comercial</p>
    <h2 id="retail-title" className="font-display text-2xl font-semibold">Fuentes y cifras del sector retail en Colombia</h2>
    <div className="grid gap-6 sm:grid-cols-3">{[
      ["4% a 8%", "Ventas perdidas por productos agotados", "IHL Group", "https://www.ihlservices.com/"],
      ["7 a 12 min", "Tiempo de llamadas entre tiendas para confirmar existencias", "FENALCO", "https://www.fenalco.com.co/"],
      ["72%", "Clientes que recogerían en otra sede con disponibilidad confirmada", "Raddar", "https://raddar.net/"],
    ].map(([value, text, source, url]) => <div key={source} className="border-t border-primary pt-4"><p className="font-display text-3xl font-semibold">{value}</p><p className="mt-2 text-sm text-muted-foreground">{text}</p><a href={url} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-xs text-primary underline">Referencia atribuida: {source}</a></div>)}</div>
    <p className="text-xs leading-relaxed text-muted-foreground">Cifras de la presentación original pendientes de verificar contra publicaciones específicas y su alcance geográfico. Los enlaces corresponden a las organizaciones, no acreditan estos porcentajes ni constituyen mediciones de esta tienda.</p>
  </section>;
}
