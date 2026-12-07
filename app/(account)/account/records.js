import Link from "next/link";
import { FiCalendar, FiShoppingBag } from "react-icons/fi";
import { formatDay, formatRWF, formatWhen } from "@/lib/format";
import { BOOKING_STATUSES, ORDER_STATUSES, labelOf, unseen } from "@/lib/workflow";

export const trackHref = (ref) => `/book?tab=track&ref=${ref}`;

function payment(r, t) {
  if (r.paymentStatus === "submitted") return t("We are checking your payment");
  return { paid: t("Paid"), refunded: t("Refunded") }[r.paymentStatus] || "";
}

export const titleOf = (r, t) => (r.kind === "order" ? r.items.map((i) => `${i.qty} × ${i.name}`).join(", ") : t(r.service));

function Record({ r, t, lang, seenAt }) {
  const fresh = seenAt !== undefined && unseen([r], seenAt) > 0;
  const isOrder = r.kind === "order";
  const total = isOrder ? (r.totals.final ? formatRWF(r.totals.total) : t("Total to be confirmed")) : r.price ? formatRWF(r.price) : "";
  const payNow = r.canPay && r.paymentStatus === "unpaid";
  const when = isOrder ? t("Ordered {when}", { when: formatWhen(r.createdAt, lang) }) : t("{day} at {time}", { day: formatDay(r.date, undefined, lang), time: r.time });
  const Icon = isOrder ? FiShoppingBag : FiCalendar;
  return (
    <li>
      <span className="acc-rec-icon" aria-hidden="true"><Icon /></span>
      <div>
        <h3>{titleOf(r, t)}{fresh && <span className="acc-new">{t("New update")}</span>}</h3>
        <p className="small muted">{[r.ref, when, total, payment(r, t)].filter(Boolean).join(" · ")}</p>
      </div>
      <span className={`status status-${r.status}`}>{t(labelOf(isOrder ? ORDER_STATUSES : BOOKING_STATUSES, r.status, "customer"))}</span>
      <Link href={trackHref(r.ref)} className={`btn btn-sm ${payNow ? "btn-gold" : "btn-line"}`} aria-label={`${payNow ? t("Pay now") : t("View")} ${r.ref}`}>
        {payNow ? t("Pay now") : t("View")}
      </Link>
    </li>
  );
}

// "seenAt": when the customer last opened this list. Records changed since then say "New update".
export default function RecordList({ list, t, lang, seenAt }) {
  return <ul className="account-records acc-records">{list.map((r) => <Record key={r.ref} r={r} t={t} lang={lang} seenAt={seenAt} />)}</ul>;
}
