import Link from "next/link";
import { FaPhoneAlt } from "react-icons/fa";
import {
  FiAlertCircle, FiArrowRight, FiCalendar, FiCheckCircle, FiCreditCard, FiMail, FiMapPin, FiMessageCircle, FiPackage, FiSettings, FiShoppingBag, FiTool, FiUser,
} from "react-icons/fi";
import RecordList, { titleOf, trackHref } from "./records";
import { loadAccount } from "./data";
import { formatDay } from "@/lib/format";
import { getLang, getT } from "@/lib/i18n-server";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("My dashboard"), robots: { index: false } };
}

// The first page a customer sees: what needs doing, what is happening, and quick links.
export default async function AccountPage() {
  const [{ user, name, firstName, records, orders, bookings, isOpen, toPay }, t, lang] = await Promise.all([loadAccount(), getT(), getLang()]);
  const openOrders = orders.filter(isOpen);
  const nextBookings = bookings.filter(isOpen);
  const done = records.filter((r) => r.status === "completed").length;
  const waiting = records.filter((r) => r.paymentStatus === "submitted");
  const tiles = [
    [FiShoppingBag, t("Orders in progress"), openOrders.length, t("{n} in total", { n: orders.length }), "/account/orders"],
    [FiCalendar, t("Upcoming bookings"), nextBookings.length, t("{n} in total", { n: bookings.length }), "/account/bookings"],
    [FiCreditCard, t("To pay"), toPay.length, toPay.length ? t("Ready for payment") : t("Nothing to pay"), toPay.length ? trackHref(toPay[0].ref) : null, toPay.length > 0],
    [FiCheckCircle, t("Completed"), done, t("Orders and bookings"), null],
  ];
  const attention = [
    ...toPay.map((r) => [r, t("Ready for payment"), t("Pay now")]),
    ...waiting.map((r) => [r, t("We are checking your payment"), t("View")]),
  ];
  const next = nextBookings.filter((b) => b.date).sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))[0];
  const today = new Intl.DateTimeFormat(lang === "rw" ? "rw-RW" : "en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Kigali" }).format(new Date());

  return (
    <div className="acc-page">
      <div className="acc-hello">
        <div>
          <p className="acc-date">{today}</p>
          <h1>{t("Hello, {name}", { name: firstName })}</h1>
          <p>{t("Here is everything happening in your account.")}</p>
        </div>
        <div className="actions">
          <Link href="/products" className="btn btn-gold"><FiPackage aria-hidden="true" /> {t("Browse the shop")}</Link>
          <Link href="/book" className="btn btn-line"><FiTool aria-hidden="true" /> {t("Book a service")}</Link>
        </div>
      </div>

      <ul className="dash-tiles acc-tiles">
        {tiles.map(([Icon, label, n, note, href, on]) => {
          const body = <><Icon aria-hidden="true" /><span>{label}</span><b>{n}</b><small>{note}</small></>;
          return <li key={label}>{href ? <Link href={href} className={on ? "dash-tile dash-tile-on" : "dash-tile"}>{body}</Link> : <div className="dash-tile">{body}</div>}</li>;
        })}
      </ul>

      <div className="acc-grid">
        <div className="acc-col">
          <section className="acc-card">
            <div className="acc-card-head"><h2><FiAlertCircle aria-hidden="true" /> {t("Needs your attention")}</h2></div>
            {attention.length === 0 ? (
              <p className="acc-empty"><FiCheckCircle aria-hidden="true" /> {t("All good. Nothing needs your attention right now.")}</p>
            ) : (
              <ul className="acc-todo">
                {attention.map(([r, note, action]) => (
                  <li key={r.ref}>
                    <div><b>{titleOf(r, t)}</b><small>{r.ref} · {note}</small></div>
                    <Link href={trackHref(r.ref)} className="btn btn-gold btn-sm">{action}</Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="acc-card">
            <div className="acc-card-head">
              <h2>{t("Recent activity")}</h2>
              {records.length > 0 && <Link href="/account/orders" className="link">{t("See all")} <FiArrowRight aria-hidden="true" /></Link>}
            </div>
            {records.length === 0 ? (
              <div className="acc-empty acc-empty-big">
                <p>{t("You have no orders or bookings yet.")}</p>
                <div className="actions">
                  <Link href="/products" className="btn btn-gold btn-sm">{t("Browse the shop")}</Link>
                  <Link href="/book" className="btn btn-line btn-sm">{t("Book a service")}</Link>
                </div>
              </div>
            ) : (
              <RecordList list={records.slice(0, 5)} t={t} lang={lang} />
            )}
          </section>
        </div>

        <div className="acc-col">
          {next && (
            <section className="acc-card acc-next">
              <h2><FiCalendar aria-hidden="true" /> {t("Next visit")}</h2>
              <p className="acc-next-day">{formatDay(next.date, undefined, lang)} · {next.time}</p>
              <p>{t(next.service)}</p>
              <Link href={trackHref(next.ref)} className="link">{t("View")} {next.ref}</Link>
            </section>
          )}

          <section className="acc-card">
            <h2>{t("Quick actions")}</h2>
            <div className="acc-quick">
              <Link href="/products"><FiPackage aria-hidden="true" /> {t("Shop")}</Link>
              <Link href="/book"><FiTool aria-hidden="true" /> {t("Book a service")}</Link>
              <Link href="/book?tab=track"><FiMapPin aria-hidden="true" /> {t("Track an order")}</Link>
              <Link href="/contact"><FiMessageCircle aria-hidden="true" /> {t("Contact us")}</Link>
            </div>
          </section>

          <section className="acc-card">
            <div className="acc-card-head">
              <h2>{t("My details")}</h2>
              <Link href="/account/settings" className="link"><FiSettings aria-hidden="true" /> {t("Edit")}</Link>
            </div>
            <ul className="acc-facts">
              <li><FiUser aria-hidden="true" /> {name}</li>
              <li><FaPhoneAlt aria-hidden="true" className="ic-phone" /> +{user.phone}</li>
              <li><FiMail aria-hidden="true" /> {user.email || <span className="muted">{t("No email added")}</span>}</li>
            </ul>
          </section>

          <section className="acc-card acc-help">
            <h2>{t("Need help?")}</h2>
            <p>{t("Our team can help with orders, payments, delivery and repairs.")}</p>
            <Link href="/contact" className="btn btn-ink btn-sm">{t("Contact us")}</Link>
          </section>
        </div>
      </div>
    </div>
  );
}
