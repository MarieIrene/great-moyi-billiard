import { isAdmin } from "./auth";
import { getBookings, getMessages, getOrders, getReviews } from "./db";
import { kigaliDate, normalizePhone } from "./format";
import { orderTotals } from "./workflow";

// Wraps every admin page. The layout shows the login form, but a layout alone
// does not protect a page's data, so each page checks the session too.
export function adminPage(render) {
  return async function AdminPage(props) {
    return (await isAdmin()) ? render(props) : null;
  };
}

export async function getCounts() {
  const [orders, bookings, messages, reviews] = await Promise.all([getOrders(), getBookings(), getMessages(), getReviews()]);
  return {
    orders: orders.filter((o) => o.status === "new" || o.paymentStatus === "submitted").length,
    bookings: bookings.filter((b) => b.status === "pending" || b.paymentStatus === "submitted").length,
    messages: messages.filter((m) => m.status === "new").length,
    reviews: reviews.filter((r) => r.status === "pending").length,
  };
}

// Money actually received, per day (or per week for long periods).
export function income(orders, bookings, days) {
  const size = days > 31 ? 7 : 1;
  const buckets = Array.from({ length: Math.ceil(days / size) }, (_, i) => ({
    from: kigaliDate(-(days - 1) + i * size),
    to: kigaliDate(-(days - 1) + i * size + size - 1),
    total: 0,
  }));
  const payments = [
    ...orders.map((o) => ({ record: o, amount: orderTotals(o).total })),
    ...bookings.map((b) => ({ record: b, amount: b.price || 0 })),
  ].filter(({ record }) => record.paymentStatus === "paid" && record.paidAt);

  for (const { record, amount } of payments) {
    const day = kigaliDate(0, Date.parse(record.paidAt));
    const bucket = buckets.find((b) => day >= b.from && day <= b.to);
    if (bucket) bucket.total += amount;
  }
  return buckets;
}

// Customers are recognised by phone number across accounts, orders, bookings and messages.
export function buildCustomers(orders, bookings, messages, accounts) {
  const map = new Map();
  const visit = (record, kind, paid = 0) => {
    const key = normalizePhone(record.phone);
    const c = map.get(key) || { id: key, name: record.name, phone: key, email: "", location: "", orders: 0, bookings: 0, messages: 0, paid: 0, last: "", account: null };
    if (record.createdAt > c.last) {
      c.last = record.createdAt;
      c.name = record.name;
      c.email = record.email || c.email;
      c.location = record.location || c.location;
    } else {
      c.email ||= record.email || "";
      c.location ||= record.location || "";
    }
    if (kind === "account") c.account = record;
    else c[kind] += 1;
    c.paid += paid;
    map.set(key, c);
  };
  orders.forEach((o) => visit(o, "orders", o.paymentStatus === "paid" ? orderTotals(o).total : 0));
  bookings.forEach((b) => visit(b, "bookings", b.paymentStatus === "paid" ? b.price || 0 : 0));
  messages.forEach((m) => visit(m, "messages"));
  accounts.forEach((a) => visit(a, "account"));
  return [...map.values()].sort((a, b) => b.last.localeCompare(a.last));
}
