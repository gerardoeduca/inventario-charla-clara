export const RESERVATION_STATUSES = ["pendiente_pago", "apartado_bodega", "en_traslado", "listo_retiro", "entregado", "cancelado"] as const;
export type ReservationStatus = (typeof RESERVATION_STATUSES)[number];
export type Modalidad = "retiro_gratis" | "envio_express";

export const STATUS_LABELS: Record<ReservationStatus, string> = {
  pendiente_pago: "Pendiente confirmación",
  apartado_bodega: "Apartado en bodega",
  en_traslado: "En traslado",
  listo_retiro: "Listo para retiro",
  entregado: "Entregado",
  cancelado: "Cancelado",
};

/** Discount one unit from the origin branch only when the item is physically set aside for the first time. */
export function shouldDiscount(prev: ReservationStatus, next: ReservationStatus): boolean {
  return prev === "pendiente_pago" && next === "apartado_bodega";
}

/** Return the unit to the origin branch when an already set-aside reservation is cancelled. */
export function shouldRestock(prev: ReservationStatus, next: ReservationStatus): boolean {
  return next === "cancelado" && ["apartado_bodega", "en_traslado", "listo_retiro"].includes(prev);
}
