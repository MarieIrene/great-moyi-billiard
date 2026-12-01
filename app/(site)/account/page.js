import Link from "next/link";
import { redirect } from "next/navigation";
import AccountForms, { ClaimForm, LogoutButton } from "@/components/AccountForms";
import PageHead from "@/components/PageHead";
import { getUser } from "@/lib/accounts";
import { isAdmin } from "@/lib/auth";
import { getCustomerRecords } from "@/lib/db";
import { formatDay, formatRWF, formatWhen } from "@/lib/format";
import { BOOKING_STATUSES, ORDER_STATUSES, labelOf } from "@/lib/workflow";

export const metadata = { title: "My account", robots: { index: false } };

function payment(r) {
  if (r.paymentStatus === "submitted") return "We are checking your payment";
  return { paid: "Paid", refunded: "Refunded" }[r.paymentStatus] || "";
}

function Record({ r }) {
  const isOrder = r.kind === "order";
  const total = isOrder ? (r.totals.final ? formatRWF(r.totals.total) : "Total to be confirmed") : r.price ? formatRWF(r.price) : "";
  const payNow = r.canPay && r.paymentStatus === "unpaid";
  return (
    <li>
      <div>
        <h3>{isOrder ? r.items.map((i) => `${i.qty} × ${i.name}`).join(", ") : r.service}</h3>
        <p className="small muted">
          {[r.ref, isOrder ? `Ordered ${formatWhen(r.createdAt)}` : `${formatDay(r.date)} at ${r.time}`, total, payment(r)].filter(Boolean).join(" · ")}
        </p>
      </div>
      <span className={`status status-${r.status}`}>{labelOf(isOrder ? ORDER_STATUSES : BOOKING_STATUSES, r.status, "customer")}</span>
      <Link href={`/track?ref=${r.ref}`} className={`btn btn-sm ${payNow ? "btn-gold" : "btn-line"}`} aria-label={`${payNow ? "Pay now for" : "View"} ${r.ref}`}>
        {payNow ? "Pay now" : "View"}
      </Link>
    </li>
  );
}

export default async function AccountPage() {
  const user = await getUser();
  if (!user) redirect((await isAdmin()) ? "/admin" : "/login?next=/account");
  const records = await getCustomerRecords(user.id);
  const groups = [
    ["Orders", records.filter((r) => r.kind === "order"), "You have no orders yet.", "/products", "Browse the shop"],
    ["Bookings", records.filter((r) => r.kind === "booking"), "You have no bookings yet.", "/book", "Book a service"],
  ];

  return (
    <>
      <PageHead title={`Hello, ${user.name.split(" ")[0]}`} scene="rack">Your orders, bookings and details.</PageHead>
      <section className="section-tight container account">
        <div className="account-main">
          {groups.map(([title, list, empty, href, action]) => (
            <section key={title}>
              <div className="section-head"><h2>{title}</h2><Link href={href} className="link">{action}</Link></div>
              {list.length === 0 ? <p className="notice">{empty}</p> : <ul className="account-records">{list.map((r) => <Record key={r.ref} r={r} />)}</ul>}
            </section>
          ))}
          <ClaimForm />
        </div>
        <aside className="account-side">
          <AccountForms user={{ name: user.name, phone: user.phone, email: user.email }} />
          <LogoutButton />
        </aside>
      </section>
    </>
  );
}
