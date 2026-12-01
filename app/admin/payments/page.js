import Payments from "@/components/admin/Payments";
import { adminPage } from "@/lib/admin";
import { getBookings, getOrders } from "@/lib/db";
import { orderTotals } from "@/lib/workflow";

export const metadata = { title: "Payments" };

export default adminPage(async () => {
  const [orders, bookings] = await Promise.all([getOrders(), getBookings()]);
  const pick = (r, kind, amount) => ({
    id: r.id, kind, amount, ref: r.ref, name: r.name, txId: r.txId,
    paymentStatus: r.paymentStatus, at: r.paidAt || r.updatedAt || r.createdAt,
  });
  const payments = [
    ...orders.map((o) => pick(o, "orders", orderTotals(o).total)),
    ...bookings.map((b) => pick(b, "bookings", b.price || 0)),
  ].filter((p) => p.paymentStatus !== "unpaid").sort((a, b) => b.at.localeCompare(a.at));
  return <Payments payments={payments} />;
});
