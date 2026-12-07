"use client";
import { useCallback, useEffect, useState } from "react";
import { FiCheck, FiCopy, FiSmartphone } from "react-icons/fi";
import Link from "next/link";
import { useSettings, useUser } from "./Providers";
import Ball, { Shine } from "./Ball";
import ContactLink from "./ContactLink";
import { useLang, useT } from "./Prefs";
import { rememberRef, savedRefs, send } from "@/lib/client";
import { formatDay, formatRWF, formatWhen, momoDial } from "@/lib/format";
import { BOOKING_STATUSES, ORDER_STATUSES, labelOf } from "@/lib/workflow";

function Steps({ record }) {
  const t = useT();
  const list = record.kind === "order" ? ORDER_STATUSES : BOOKING_STATUSES;
  if (record.status === "cancelled") return <p className="notice notice-bad"><b>{t(record.kind === "order" ? "This order is cancelled." : "This booking is cancelled.")}</b></p>;
  const steps = list.filter((s) => s.id !== "cancelled");
  const current = steps.findIndex((s) => s.id === record.status);
  return (
    <ol className="progress">
      {steps.map((s, i) => (
        <li key={s.id} className={i <= current ? "done" : ""} aria-current={i === current ? "step" : undefined}>
          {i === current && <svg key={s.id} className="marker" viewBox="-20 -20 40 40" aria-hidden="true"><Ball n={8} /><Shine /></svg>}
          {t(s.customer)}
        </li>
      ))}
    </ol>
  );
}

function OrderDetails({ record }) {
  const t = useT();
  const { totals } = record;
  return (
    <>
      <table className="lines">
        <thead><tr><th>{t("Item")}</th><th>{t("Qty")}</th><th>{t("Price")}</th></tr></thead>
        <tbody>
          {record.items.map((i, n) => (
            <tr key={n}>
              <td>{i.name}{i.size && ` (${i.size})`}</td>
              <td>{i.qty}</td>
              <td>{i.unitPrice == null ? t("To be confirmed") : formatRWF(i.unitPrice * i.qty)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {totals.discount > 0 && <p className="sum-row"><span>{t("Discount")}</span><span>−{formatRWF(totals.discount)}</span></p>}
      <p className="sum-row">
        <span>{record.fulfilment === "pickup" ? t("Pickup") : t("Delivery to {place}", { place: record.location })}</span>
        <span>{record.deliveryFee == null ? t("To be confirmed") : record.deliveryFee ? formatRWF(record.deliveryFee) : t("Free")}</span>
      </p>
      <p className="sum-row sum-total"><span>{totals.final ? t("Total") : t("Total so far")}</span><b>{formatRWF(totals.total)}</b></p>
    </>
  );
}

function BookingDetails({ record }) {
  const t = useT();
  const lang = useLang();
  const rows = [
    [t("Service"), record.service],
    [t("Date"), t("{day} at {time}", { day: formatDay(record.date, undefined, lang), time: record.time })],
    [t("Place"), record.atShowroom ? t("Our showroom") : record.location],
    [t("Team member"), record.technician],
    [t("Price"), record.price == null ? t("To be confirmed") : record.price ? formatRWF(record.price) : t("Free")],
  ];
  return (
    <dl className="facts">
      {rows.filter(([, v]) => v).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
    </dl>
  );
}

function CopyButton({ text }) {
  const t = useT();
  const [copied, setCopied] = useState(false);
  const copy = () => navigator.clipboard?.writeText(text).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); });
  return (
    <button type="button" className="btn btn-line" onClick={copy}>
      {copied ? <><FiCheck aria-hidden="true" /> {t("Copied")}</> : <><FiCopy aria-hidden="true" /> {t("Copy the number")}</>}
    </button>
  );
}

function Payment({ record, onPay, busy }) {
  const t = useT();
  const settings = useSettings();
  if (record.paymentStatus === "paid") return <p className="notice notice-ok"><b>{t("Paid.")}</b> {t("Thank you, we have received your payment.")}</p>;
  if (record.paymentStatus === "refunded") return <p className="notice">{t("Your payment has been refunded.")}</p>;
  if (!record.canPay) return null;
  const amount = record.kind === "order" ? record.totals.total : record.price;
  const dial = momoDial(settings.momoCode, amount);
  return (
    <section className="pay">
      <h3>{t("Pay {amount} with MoMo", { amount: formatRWF(amount) })}</h3>
      {record.paymentStatus === "submitted" && <p className="notice notice-ok">{t("We are checking transaction")} <b>{record.txId}</b>. {t("If you made a mistake, send it again below.")}</p>}
      {settings.momoCode ? (
        <>
          <ol className="pay-steps">
            <li>
              <b>{t("Pay {amount} to {number}", { amount: formatRWF(amount), number: settings.momoCode })}</b>
              {settings.momoName && <span className="small muted"> ({settings.momoName})</span>}
              <div className="actions">
                {dial && (
                  <a className="btn btn-gold" href={`tel:${dial.replace(/#/g, "%23")}`}>
                    <FiSmartphone aria-hidden="true" /> {t("Pay now with MoMo")}
                  </a>
                )}
                <CopyButton text={settings.momoCode} />
              </div>
              {dial && <p className="small muted">{t("On your phone, this opens MTN MoMo with the number and amount filled in. You only enter your PIN. On a computer, dial {code} on your phone.", { code: dial })}</p>}
            </li>
            <li><b>{t("Send us the transaction ID")}</b> <span className="small muted">{t("It is in the MoMo message you receive after paying.")}</span></li>
          </ol>
          <form className="form" onSubmit={(e) => { e.preventDefault(); onPay(new FormData(e.currentTarget).get("txId")); }}>
            <label>{t("Transaction ID, from your MoMo message")}<input name="txId" required minLength={4} maxLength={60} autoComplete="off" /></label>
            <button className="btn btn-gold" disabled={busy}>{t("I have paid")}</button>
          </form>
        </>
      ) : (
        <>
          <p>{t("Our team will send you the payment details.")}</p>
          <ContactLink>{t("Ask for payment details")}</ContactLink>
        </>
      )}
    </section>
  );
}

export default function TrackClient({ initialRef = "", isNew = false }) {
  const t = useT();
  const lang = useLang();
  const isCustomer = useUser()?.role === "customer";
  const [ref, setRef] = useState(initialRef);
  const [phone, setPhone] = useState("");
  const [foundWith, setFoundWith] = useState(""); // the phone number that opened the record
  const [record, setRecord] = useState(null);
  const [saved, setSaved] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // Customers can open the orders in their own account without a phone number.
  const request = useCallback(async (body, quiet = false) => {
    setBusy(true);
    setError("");
    try {
      const { item } = await send("/api/track", body);
      setRecord(item);
      setRef(item.ref);
      setFoundWith(body.phone);
      if (body.phone) setPhone(body.phone);
      if (body.phone && !isCustomer) {
        rememberRef(item.ref, body.phone);
        setSaved(savedRefs());
      }
    } catch (err) {
      if (!quiet) setError(t(err.message));
      if (!body.action) setRecord(null);
    } finally {
      setBusy(false);
    }
  }, [isCustomer, t]);

  useEffect(() => {
    const list = savedRefs();
    setSaved(list);
    const match = list.find((r) => r.ref === initialRef);
    if (match) request(match);
    else if (initialRef && isCustomer) request({ ref: initialRef, phone: "" }, true);
  }, [initialRef, isCustomer, request]);

  const act = (action, extra) => request({ ref: record.ref, phone: foundWith, action, ...extra });

  return (
    <div className="track">
      {isNew && initialRef && (
        <div className="notice notice-ok" role="status">
          <h2>{t("Thank you, we have received your request.")}</h2>
          <p>{t("Your reference is")} <b className="ref">{initialRef}</b>. {isCustomer ? <>{t("You can find it at any time in")} <Link href="/account" className="link">{t("My dashboard")}</Link>.</> : t("Keep it: you need it with your phone number to come back to this page.")} {record?.canPay && record.paymentStatus === "unpaid" ? <b>{t("You can pay now, below.")}</b> : t("Our team will contact you to confirm.")}</p>
        </div>
      )}

      <form className="form track-form" onSubmit={(e) => { e.preventDefault(); request({ ref, phone }); }}>
        <label>{t("Reference")}<input value={ref} onChange={(e) => setRef(e.target.value)} required maxLength={20} placeholder="GMO-ABC234" autoComplete="off" /></label>
        <label>{t("Phone number")}<input value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" required maxLength={30} autoComplete="tel" /></label>
        <button className="btn btn-ink" disabled={busy}>{busy ? <><span className="btn-spinner" aria-hidden="true" />{t("Checking…")}</> : t("Check status")}</button>
      </form>
      {saved.length > 0 && (
        <p className="saved-refs">
          <span className="muted">{t("On this device:")}</span>
          {saved.map((r) => <button key={r.ref} className="text-btn" onClick={() => request(r)}>{r.ref}</button>)}
        </p>
      )}
      {error && <p className="form-error" role="alert">{error}</p>}

      {record && (
        <article className="record">
          <div className="record-head">
            <div>
              <h2>{record.kind === "order" ? t("Order") : t("Booking")} {record.ref}</h2>
              <p className="muted">{record.name}, {formatWhen(record.createdAt, lang)}</p>
            </div>
            <button className="btn btn-line btn-sm no-print" onClick={() => window.print()}>{t("Print")}</button>
          </div>
          <p className="sr-only" aria-live="polite">
            {t("Status")}: {t(labelOf(record.kind === "order" ? ORDER_STATUSES : BOOKING_STATUSES, record.status, "customer"))}
          </p>
          <Steps record={record} />
          <div className="two-col">
            <div>
              {record.kind === "order" ? <OrderDetails record={record} /> : <BookingDetails record={record} />}
              <Payment key={record.txId} record={record} busy={busy} onPay={(txId) => act("pay", { txId })} />
            </div>
            <div>
              <h3>{t("Updates")}</h3>
              <ul className="history">
                {[...record.history].reverse().map((h, n) => <li key={n}><b>{t(h.text)}</b><span className="small muted">{formatWhen(h.at, lang)}</span></li>)}
              </ul>
              <div className="actions no-print">
                <ContactLink className="btn btn-line btn-sm">{t(record.kind === "order" ? "Ask about this order" : "Ask about this booking")}</ContactLink>
                {record.canCancel && (
                  <button className="text-btn danger" disabled={busy} onClick={() => window.confirm(t("Cancel {ref}?", { ref: record.ref })) && act("cancel")}>{t(record.kind === "order" ? "Cancel this order" : "Cancel this booking")}</button>
                )}
              </div>
            </div>
          </div>
        </article>
      )}
    </div>
  );
}
