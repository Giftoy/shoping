/**
 * Order status machine. An order moves forward only; cancellation is allowed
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

/** Statuses an order can move to next, for the admin panel. */
export const nextStatuses = (from: OrderStatus): readonly OrderStatus[] => NEXT[from];

/** Stock goes back on the shelf when an order is cancelled or returned. */
export const restocks = (to: OrderStatus) => to === "cancelled" || to === "returned";
