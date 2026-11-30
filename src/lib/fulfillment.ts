import type { Row } from "@/lib/inventory";

export type StockOption = { sucursal: string; chosen: Row | null };

export type FulfillmentStep = { priority: 1 | 2 | 3; title: string; detail: string };

/** Plan de apartado solo cuando hay unidades en una sede distinta a la consultada. */
export function fulfillmentSteps(from: Row, options: StockOption[]): { steps: FulfillmentStep[]; donor: Row } | null {
  const donors = options
    .filter((option): option is { sucursal: string; chosen: Row } => Boolean(option.chosen && option.chosen.unidades > 0 && option.sucursal !== from.sucursal))
    .sort((a, b) => b.chosen.unidades - a.chosen.unidades || a.sucursal.localeCompare(b.sucursal));
  const donor = donors[0]?.chosen;
  if (!donor) return null;
  const local = options.filter((option) => option.chosen && option.chosen.unidades > 0 && option.sucursal === from.sucursal);
  const immediate = local[0]?.chosen;
  const priorityOne = from.unidades > 0
    ? `Hay ${from.unidades} ${from.unidades === 1 ? "unidad" : "unidades"} en ${from.sucursal}. Puedes ofrecer esta sede de inmediato.`
    : immediate
      ? `Alternativa inmediata en ${immediate.sucursal}: ${immediate.producto} talla ${immediate.talla}, ${immediate.color} (${immediate.unidades} ${immediate.unidades === 1 ? "unidad" : "unidades"}).`
      : "No hay disponibilidad local ni alternativa inmediata en esta sede.";
  return {
    donor,
    steps: [
      { priority: 1, title: "Disponibilidad local o alternativa inmediata", detail: priorityOne },
      { priority: 2, title: "Retiro en Tienda Gratis (Click & Collect)", detail: `Traslado intersede desde ${donor.sucursal} (${donor.unidades} ${donor.unidades === 1 ? "unidad" : "unidades"}). Tiempo estimado: 4 a 6 días hábiles. El retiro no tiene costo de envío.` },
      { priority: 3, title: "Envío Express a Domicilio", detail: `Despacho desde ${donor.sucursal}. El flete lo asume el cliente.` },
    ],
  };
}

export function apartadoWhatsapp(from: Row, donor: Row) {
  return `Hola, confirmo el apartado de ${donor.producto} talla ${donor.talla}, ${donor.color} (${donor.sku}). Sede consultada: ${from.sucursal} (${from.unidades} ${from.unidades === 1 ? "unidad" : "unidades"}). Stock de origen: ${donor.sucursal} (${donor.unidades} ${donor.unidades === 1 ? "unidad" : "unidades"}). Prioridad 1: disponibilidad local o alternativa inmediata. Prioridad 2: Retiro en Tienda Gratis (Click & Collect), traslado intersede de 4 a 6 días hábiles. Prioridad 3: Envío Express a domicilio con flete asumido por el cliente.`;
}
