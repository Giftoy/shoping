/**
 * Order status machine. A shop order moves forward only; cancellation is allowed
 * until the courier picks it up, and "returned" only after delivery.
 */
export const ORDER_STATUSES = [
  "pending",
  "paid",
  "packing",
  "out_for_delivery",
  "delivered",
  "returned",
  "cancelled",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

const NEXT: Record<OrderStatus, readonly OrderStatus[]> = {
  pending: ["paid", "cancelled"],
  paid: ["packing", "cancelled"],
  packing: ["out_for_delivery", "cancelled"],
  out_for_delivery: ["delivered"],
  delivered: ["returned"],
  returned: [],
  cancelled: [],
};

export const canTransition = (from: OrderStatus, to: OrderStatus) => NEXT[from].includes(to);

/** Who may set which status: sellers run fulfilment, the platform handles payment and returns. */
export const SELLER_SETTABLE: readonly OrderStatus[] = [
  "packing",
  "out_for_delivery",
  "delivered",
  "cancelled",
];

/** Stock goes back on the shelf when an order is cancelled or returned. */
export const restocks = (to: OrderStatus) => to === "cancelled" || to === "returned";

/** Overall order status = least advanced of its shop orders (ignoring cancelled ones). */
export function aggregateStatus(statuses: readonly OrderStatus[]): OrderStatus {
  const active = statuses.filter((s) => s !== "cancelled");
  if (active.length === 0) return "cancelled";
  const rank = (s: OrderStatus) => ORDER_STATUSES.indexOf(s);
  return active.reduce((min, s) => (rank(s) < rank(min) ? s : min));
}
