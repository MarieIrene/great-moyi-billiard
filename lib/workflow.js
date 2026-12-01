// Statuses and totals shared by the server, the customer pages and the admin.
export const ORDER_STATUSES = [
  { id: "new", label: "New", customer: "Order received" },
  { id: "confirmed", label: "Confirmed", customer: "Confirmed" },
  { id: "preparing", label: "Preparing", customer: "Being prepared" },
  { id: "out", label: "On the way / ready", customer: "On the way or ready for pickup" },
  { id: "completed", label: "Completed", customer: "Completed" },
  { id: "cancelled", label: "Cancelled", customer: "Cancelled" },
];

export const BOOKING_STATUSES = [
  { id: "pending", label: "Pending", customer: "Waiting for confirmation" },
  { id: "confirmed", label: "Confirmed", customer: "Confirmed" },
  { id: "in_progress", label: "In progress", customer: "Work in progress" },
  { id: "completed", label: "Completed", customer: "Completed" },
  { id: "cancelled", label: "Cancelled", customer: "Cancelled" },
];

export const PAYMENT_STATUSES = [
  { id: "unpaid", label: "Unpaid" },
  { id: "submitted", label: "Check payment" },
  { id: "paid", label: "Paid" },
  { id: "refunded", label: "Refunded" },
];

export const MESSAGE_STATUSES = [
  { id: "new", label: "New" },
  { id: "contacted", label: "Contacted" },
  { id: "done", label: "Done" },
];

export const labelOf = (list, id, key = "label") => list.find((s) => s.id === id)?.[key] || id;

// `final` is false while any price or the delivery fee still needs confirming.
export function orderTotals(order) {
  const unpriced = order.items.filter((i) => i.unitPrice == null).length;
  const subtotal = order.items.reduce((sum, i) => sum + (i.unitPrice || 0) * i.qty, 0);
  const feePending = order.deliveryFee == null;
  const discount = order.discount || 0;
  return {
    subtotal,
    discount,
    unpriced,
    feePending,
    total: Math.max(0, subtotal - discount) + (order.deliveryFee || 0),
    final: unpriced === 0 && !feePending,
  };
}
