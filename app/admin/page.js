import Link from "next/link";
import IncomeChart from "@/components/admin/IncomeChart";
import { PageTitle, Status } from "@/components/admin/ui";
import { adminPage, getCounts, income } from "@/lib/admin";
import { getBookings, getOrders, getProducts, getSettings } from "@/lib/db";
import { formatDay, formatRWF, formatWhen, kigaliDate } from "@/lib/format";
import { BOOKING_STATUSES, ORDER_STATUSES } from "@/lib/workflow";

export const metadata = { title: "Overview" };

const RANGES = [
  { days: 7, label: "7 days" },
  { days: 30, label: "30 days" },
  { days: 91, label: "13 weeks" },
];

export default adminPage(async ({ searchParams }) => {
  const sp = await searchParams;
  const range = RANGES.find((r) => String(r.days) === sp.days) || RANGES[1];
  const [orders, bookings, products, settings, counts] = await Promise.all([
    getOrders(), getBookings(), getProducts(), getSettings(), getCounts(),
  ]);

  const today = kigaliDate();
  const since = kigaliDate(-(range.days - 1));
  const recent = (r) => kigaliDate(0, Date.parse(r.createdAt)) >= since;
  const chart = income(orders, bookings, range.days);
  const toCheck = [...orders, ...bookings].filter((r) => r.paymentStatus === "submitted").length;
  const missing = [
    !settings.phone && "phone number",
    !settings.whatsapp && "WhatsApp number",
    !settings.momoCode && "MoMo payment details",
  ].filter(Boolean);
  const lowStock = products.filter((p) => p.stockQty != null && p.stockQty <= 2);
  const upcoming = bookings
    .filter((b) => b.date >= today && !["cancelled", "completed"].includes(b.status))
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
    .slice(0, 6);

  const todo = [
    [orders.filter((o) => o.status === "new").length, "to confirm", "Orders", "/admin/orders?filter=new"],
    [bookings.filter((b) => b.status === "pending").length, "to confirm", "Bookings", "/admin/bookings?filter=pending"],
    [toCheck, "to check", "Payments", "/admin/payments"],
    [counts.messages, "to answer", "Messages", "/admin/messages"],
  ];

  return (
    <>
      <PageTitle title="Overview" />
      {missing.length > 0 && (
        <p className="notice notice-warn">
          <b>Finish setting up:</b> add your {missing.join(", ")} so customers can reach and pay you.{" "}
          <Link href="/admin/settings" className="link">Open settings</Link>
        </p>
      )}

      <div className="todo">
        {todo.map(([n, what, label, href]) => (
          <Link key={label} href={href} className={n ? "todo-active" : ""}>
            <span>{label}</span><b>{n}</b><span>{what}</span>
          </Link>
        ))}
      </div>

      <div className="segments" role="navigation" aria-label="Period">
        {RANGES.map((r) => (
          <Link key={r.days} href={`/admin?days=${r.days}`} aria-current={r === range ? "true" : undefined}>{r.label}</Link>
        ))}
      </div>
      <div className="overview-grid">
        <section className="card">
          <h2>Money received</h2>
          <p className="big-number">{formatRWF(chart.reduce((sum, b) => sum + b.total, 0))}</p>
          <IncomeChart key={range.days} data={chart} />
        </section>
        <section className="card">
          <h2>Activity</h2>
          <dl className="facts">
            <div><dt>Orders</dt><dd>{orders.filter(recent).length}</dd></div>
            <div><dt>Bookings</dt><dd>{bookings.filter(recent).length}</dd></div>
            <div><dt>Cancelled</dt><dd>{[...orders, ...bookings].filter((r) => recent(r) && r.status === "cancelled").length}</dd></div>
          </dl>
          <h2>Low stock</h2>
          {lowStock.length === 0 && <p className="muted">Nothing is low. Only products with a stock quantity are counted.</p>}
          <dl className="facts">
            {lowStock.map((p) => <div key={p.id}><dt>{p.name}</dt><dd>{p.stockQty} left</dd></div>)}
          </dl>
        </section>
      </div>

      <div className="overview-grid overview-even">
        <section className="card">
          <div className="card-head"><h2>Latest orders</h2><Link href="/admin/orders" className="link">All orders</Link></div>
          {orders.length === 0 && <p className="muted">No orders yet.</p>}
          <ul className="mini-list">
            {orders.slice(0, 6).map((o) => (
              <li key={o.id}>
                <Link href={`/admin/orders?open=${o.id}`}>
                  <span><b>{o.name}</b><span className="small muted">{o.ref}, {formatWhen(o.createdAt)}</span></span>
                  <Status list={ORDER_STATUSES} id={o.status} />
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <section className="card">
          <div className="card-head"><h2>Next bookings</h2><Link href="/admin/bookings" className="link">All bookings</Link></div>
          {upcoming.length === 0 && <p className="muted">No upcoming bookings.</p>}
          <ul className="mini-list">
            {upcoming.map((b) => (
              <li key={b.id}>
                <Link href={`/admin/bookings?open=${b.id}`}>
                  <span><b>{b.service}</b><span className="small muted">{formatDay(b.date)} at {b.time}, {b.name}</span></span>
                  <Status list={BOOKING_STATUSES} id={b.status} />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
});
