import Link from "next/link";
import {
  FiAlertTriangle, FiCalendar, FiCreditCard, FiDollarSign, FiExternalLink, FiImage, FiMail, FiPackage, FiPlus, FiShoppingCart, FiTag, FiTrendingDown, FiTrendingUp, FiUserPlus, FiUsers,
} from "react-icons/fi";
import IncomeChart from "@/components/admin/IncomeChart";
import { Status } from "@/components/admin/ui";
import { getAccounts } from "@/lib/accounts";
import { adminPage, getCounts, income } from "@/lib/admin";
import { getBookings, getOrders, getProducts, getSettings } from "@/lib/db";
import { formatDay, formatRWF, formatWhen, kigaliDate } from "@/lib/format";
import { BOOKING_STATUSES, ORDER_STATUSES, orderTotals } from "@/lib/workflow";

export const metadata = { title: "Overview" };

const RANGES = [
  { days: 7, label: "7 days" },
  { days: 30, label: "30 days" },
  { days: 91, label: "13 weeks" },
];

const sum = (list) => list.reduce((n, x) => n + x, 0);
const dayOf = (iso) => kigaliDate(0, Date.parse(iso));

// "+25%" against the period before, or nothing when there is nothing to compare with.
function Change({ now, before }) {
  if (!before && !now) return <small className="kpi-note">No change</small>;
  if (!before) return <small className="kpi-note kpi-up"><FiTrendingUp aria-hidden="true" /> New this period</small>;
  const pct = Math.round(((now - before) / before) * 100);
  if (pct === 0) return <small className="kpi-note">Same as before</small>;
  const Icon = pct > 0 ? FiTrendingUp : FiTrendingDown;
  return <small className={`kpi-note ${pct > 0 ? "kpi-up" : "kpi-down"}`}><Icon aria-hidden="true" /> {pct > 0 ? "+" : ""}{pct}% vs period before</small>;
}

export default adminPage(async ({ searchParams }) => {
  const sp = await searchParams;
  const range = RANGES.find((r) => String(r.days) === sp.days) || RANGES[1];
  const [orders, bookings, products, settings, counts, accounts] = await Promise.all([
    getOrders(), getBookings(), getProducts(), getSettings(), getCounts(), getAccounts(),
  ]);

  const today = kigaliDate();
  const since = kigaliDate(-(range.days - 1));
  const before = kigaliDate(-(range.days * 2 - 1));
  const inNow = (iso) => iso && dayOf(iso) >= since;
  const inBefore = (iso) => iso && dayOf(iso) >= before && dayOf(iso) < since;

  const chart = income(orders, bookings, range.days);
  const moneyNow = sum(chart.map((b) => b.total));
  const moneyBefore = sum(income(orders, bookings, range.days * 2).map((b) => b.total)) - moneyNow;
  const paidOrders = orders.filter((o) => o.paymentStatus === "paid" && inNow(o.paidAt));
  const average = paidOrders.length ? Math.round(sum(paidOrders.map((o) => orderTotals(o).total)) / paidOrders.length) : 0;

  const kpis = [
    [FiDollarSign, "Money received", formatRWF(moneyNow), <Change key="m" now={moneyNow} before={moneyBefore} />],
    [FiShoppingCart, "Orders", orders.filter((o) => inNow(o.createdAt)).length, <Change key="o" now={orders.filter((o) => inNow(o.createdAt)).length} before={orders.filter((o) => inBefore(o.createdAt)).length} />],
    [FiCalendar, "Bookings", bookings.filter((b) => inNow(b.createdAt)).length, <Change key="b" now={bookings.filter((b) => inNow(b.createdAt)).length} before={bookings.filter((b) => inBefore(b.createdAt)).length} />],
    [FiUserPlus, "New customers", accounts.filter((a) => inNow(a.createdAt)).length, <Change key="c" now={accounts.filter((a) => inNow(a.createdAt)).length} before={accounts.filter((a) => inBefore(a.createdAt)).length} />],
    [FiCreditCard, "Average paid order", average ? formatRWF(average) : "–", <small key="a" className="kpi-note">{paidOrders.length} paid {paidOrders.length === 1 ? "order" : "orders"}</small>],
  ];

  const toCheck = [...orders, ...bookings].filter((r) => r.paymentStatus === "submitted").length;
  const todo = [
    [FiShoppingCart, orders.filter((o) => o.status === "new").length, "Orders to confirm", "/admin/orders?filter=new"],
    [FiCalendar, bookings.filter((b) => b.status === "pending").length, "Bookings to confirm", "/admin/bookings?filter=pending"],
    [FiCreditCard, toCheck, "Payments to check", "/admin/payments"],
    [FiMail, counts.messages, "Messages to answer", "/admin/messages"],
  ];
  const waiting = sum(todo.map(([, n]) => n));

  const missing = [
    !settings.phone && "phone number",
    !settings.whatsapp && "WhatsApp number",
    !settings.momoCode && "MoMo payment details",
  ].filter(Boolean);

  // Open orders at each step, so the team sees where work is piling up.
  const openOrders = orders.filter((o) => !["completed", "cancelled"].includes(o.status));
  const pipeline = ORDER_STATUSES.filter((s) => !["completed", "cancelled"].includes(s.id))
    .map((s) => ({ ...s, n: openOrders.filter((o) => o.status === s.id).length }));
  const pipelineMax = Math.max(1, ...pipeline.map((s) => s.n));

  // Best sellers in this period, by quantity ordered.
  const sold = new Map();
  for (const o of orders) {
    if (o.status === "cancelled" || !inNow(o.createdAt)) continue;
    for (const i of o.items) sold.set(i.name, (sold.get(i.name) || 0) + i.qty);
  }
  const top = [...sold].sort((a, b) => b[1] - a[1]).slice(0, 5);

  const upcoming = bookings
    .filter((b) => b.date >= today && !["cancelled", "completed"].includes(b.status))
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
    .slice(0, 5);
  const newest = [...accounts].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))).slice(0, 5);

  const shop = [
    [FiPackage, products.length, "products in the shop", "/admin/products"],
    [FiTag, products.filter((p) => p.price == null).length, "without a price yet", "/admin/products"],
    [FiImage, products.filter((p) => !p.image).length, "without a photo", "/admin/products"],
    [FiAlertTriangle, products.filter((p) => !p.inStock || (p.stockQty != null && p.stockQty <= 2)).length, "out of stock or low", "/admin/products"],
  ];


  return (
    <>
      <div className="ov-hello">
        <div>
          <h1>Overview</h1>
          <p className="muted">{waiting ? `${waiting} ${waiting === 1 ? "thing needs" : "things need"} your attention today.` : "Everything is up to date. Nothing is waiting for you."}</p>
        </div>
        <div className="actions">
          <Link href="/admin/products" className="btn btn-gold btn-sm"><FiPlus aria-hidden="true" /> Add a product</Link>
          <Link href="/" target="_blank" className="btn btn-line btn-sm"><FiExternalLink aria-hidden="true" /> View website</Link>
        </div>
      </div>

      {missing.length > 0 && (
        <p className="notice notice-warn">
          <b>Finish setting up:</b> add your {missing.join(", ")} so customers can reach and pay you.{" "}
          <Link href="/admin/settings" className="link">Open settings</Link>
        </p>
      )}

      <div className="todo">
        {todo.map(([Icon, n, label, href]) => (
          <Link key={label} href={href} className={n ? "todo-active" : ""}>
            <Icon aria-hidden="true" className="todo-icon" />
            <b>{n}</b><span>{label}</span>
          </Link>
        ))}
      </div>

      <div className="ov-period">
        <h2>Performance</h2>
        <div className="segments" role="navigation" aria-label="Period">
          {RANGES.map((r) => (
            <Link key={r.days} href={`/admin?days=${r.days}`} aria-current={r === range ? "true" : undefined}>{r.label}</Link>
          ))}
        </div>
      </div>

      <ul className="kpis">
        {kpis.map(([Icon, label, value, note]) => (
          <li key={label} className="kpi">
            <span className="kpi-icon"><Icon aria-hidden="true" /></span>
            <span className="kpi-label">{label}</span>
            <b className="kpi-value">{value}</b>
            {note}
          </li>
        ))}
      </ul>

      <div className="overview-grid">
        <section className="card">
          <div className="card-head"><h2>Money received</h2><span className="muted small">Last {range.label}</span></div>
          <p className="big-number">{formatRWF(moneyNow)}</p>
          <IncomeChart key={range.days} data={chart} />
        </section>
        <section className="card">
          <div className="card-head"><h2>Open orders by step</h2><Link href="/admin/orders" className="link">Orders</Link></div>
          {openOrders.length === 0 ? <p className="muted">No open orders right now.</p> : (
            <ul className="steps-bars">
              {pipeline.map((s) => (
                <li key={s.id}>
                  <span>{s.label}</span>
                  <b>{s.n}</b>
                  <i aria-hidden="true"><em style={{ width: `${(s.n / pipelineMax) * 100}%` }} /></i>
                </li>
              ))}
            </ul>
          )}
          <h2 className="ov-subhead">Best sellers</h2>
          {top.length === 0 ? <p className="muted">No products ordered in this period.</p> : (
            <ol className="ov-rank">
              {top.map(([name, qty]) => <li key={name}><span>{name}</span><b>{qty} sold</b></li>)}
            </ol>
          )}
        </section>
      </div>

      <div className="ov-three">
        <section className="card">
          <div className="card-head"><h2>Latest orders</h2><Link href="/admin/orders" className="link">All orders</Link></div>
          {orders.length === 0 && <p className="muted">No orders yet.</p>}
          <ul className="mini-list">
            {orders.slice(0, 5).map((o) => (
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
        <section className="card">
          <div className="card-head"><h2>New customers</h2><Link href="/admin/customers" className="link">All customers</Link></div>
          {newest.length === 0 && <p className="muted">No customer accounts yet.</p>}
          <ul className="mini-list">
            {newest.map((a) => (
              <li key={a.id}>
                <Link href="/admin/customers">
                  <span className="ov-person">
                    <span className="ov-avatar" aria-hidden="true">{(a.firstName || a.name || "?")[0].toUpperCase()}</span>
                    <span><b>{a.firstName ? `${a.firstName} ${a.lastName}` : a.name}</b><span className="small muted">+{a.phone}, joined {formatWhen(a.createdAt)}</span></span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="card">
        <div className="card-head"><h2>Shop at a glance</h2><Link href="/admin/products" className="link">Manage products</Link></div>
        <ul className="ov-shop">
          {shop.map(([Icon, n, label, href]) => (
            <li key={label}><Link href={href}><Icon aria-hidden="true" /><b>{n}</b><span>{label}</span></Link></li>
          ))}
          <li><Link href="/admin/customers"><FiUsers aria-hidden="true" /><b>{accounts.length}</b><span>customer accounts</span></Link></li>
        </ul>
      </section>
    </>
  );
});
