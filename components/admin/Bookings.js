"use client";
import { useState } from "react";
import NextStep from "./NextStep";
import { ContactButtons, ExportButton, Feedback, Filters, History, PageTitle, Panel, Status, changedFields, found, useAction } from "./ui";
import { formatDay, formatRWF, normalizePhone } from "@/lib/format";
import { BOOKING_STATUSES, PAYMENT_STATUSES, labelOf } from "@/lib/workflow";

const toForm = (b) => ({
  status: b.status, paymentStatus: b.paymentStatus, date: b.date, time: b.time,
  technician: b.technician, price: b.price ?? "", adminNote: b.adminNote,
});

function BookingPanel({ booking, onClose }) {
  const [saved, setSaved] = useState(booking);
  const [form, setForm] = useState(toForm(booking));
  const { run, busy, error, done } = useAction();
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const url = `/api/admin/data/bookings/${booking.id}`;
  const locked = ["paid", "refunded"].includes(saved.paymentStatus);

  async function onSubmit(e) {
    e.preventDefault();
    const data = await run(url, "PATCH", changedFields(toForm(saved), form));
    if (data) {
      setSaved(data.item);
      setForm(toForm(data.item));
    }
  }

  async function onDelete() {
    if (window.confirm(`Delete ${saved.ref} for good?`) && (await run(url, "DELETE"))) onClose();
  }

  const update =
    `Hello ${saved.name}, an update on your Great Moyi Billiards booking ${saved.ref} (${saved.service}): ${labelOf(BOOKING_STATUSES, saved.status, "customer")}.` +
    (["pending", "confirmed"].includes(saved.status) ? ` Date: ${formatDay(saved.date)} at ${saved.time}.` : "") +
    (saved.price && saved.status !== "cancelled" ? ` Price: ${formatRWF(saved.price)}.` : "") +
    (typeof window === "undefined" ? "" : ` See it here: ${window.location.origin}/book?tab=track&ref=${saved.ref}`);

  return (
    <Panel title={`Booking ${saved.ref}`} onClose={onClose}>
      <dl className="facts">
        <div><dt>Service</dt><dd>{saved.service}</dd></div>
        <div><dt>Customer</dt><dd>{saved.name}<br />{saved.phone}{saved.email && <><br />{saved.email}</>}</dd></div>
        <div><dt>Place</dt><dd>{saved.atShowroom ? "Showroom" : saved.location}</dd></div>
        {saved.note && <div><dt>Customer note</dt><dd>{saved.note}</dd></div>}
        {saved.txId && <div><dt>MoMo transaction</dt><dd>{saved.txId}</dd></div>}
      </dl>
      <div className="actions"><ContactButtons phone={saved.phone} text={update} /></div>

      <NextStep kind="bookings" record={saved} onSaved={(item) => { setSaved(item); setForm(toForm(item)); }} />

      <form className="form panel-form" onSubmit={onSubmit}>
        <div className="form-row">
          <label>Date<input type="date" required value={form.date} onChange={set("date")} /></label>
          <label>Time<input type="time" required value={form.time} onChange={set("time")} /></label>
        </div>
        <div className="form-row">
          <label>Team member (shown to the customer)<input value={form.technician} onChange={set("technician")} maxLength={100} /></label>
          <label>Price in RWF (0 means free)<input type="number" min="0" value={form.price} onChange={set("price")} disabled={locked} placeholder="Not set" /></label>
        </div>
        <div className="form-row">
          <label>Booking status
            <select value={form.status} onChange={set("status")}>{BOOKING_STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select>
          </label>
          <label>Payment
            <select value={form.paymentStatus} onChange={set("paymentStatus")}>{PAYMENT_STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select>
          </label>
        </div>
        <label>Private note (customers never see this)<textarea rows={2} value={form.adminNote} onChange={set("adminNote")} maxLength={2000} /></label>
        <div className="actions">
          <button className="btn btn-gold" disabled={busy}>{busy ? "Saving…" : "Save changes"}</button>
          <Feedback error={error} done={done} />
        </div>
      </form>
      <History items={saved.history} />
      {saved.status === "cancelled" && saved.paymentStatus !== "paid" && <button className="text-btn danger" onClick={onDelete} disabled={busy}>Delete this booking</button>}
    </Panel>
  );
}

export default function Bookings({ bookings, today, initialOpen, initialFilter }) {
  const [filter, setFilter] = useState(initialFilter);
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState(initialOpen);
  const open = bookings.find((b) => b.id === openId);

  const inFilter = (b, id) => {
    if (id === "all") return true;
    if (id === "upcoming") return b.date >= today && !["completed", "cancelled"].includes(b.status);
    return b.status === id;
  };
  const options = [{ id: "upcoming", label: "Upcoming" }, ...BOOKING_STATUSES, { id: "all", label: "All" }].map((s) => ({
    ...s, count: bookings.filter((b) => inFilter(b, s.id)).length,
  }));
  // Upcoming visits show the next one first; other lists show the latest date first.
  const direction = filter === "upcoming" ? 1 : -1;
  const shown = bookings
    .filter((b) => inFilter(b, filter) && found(query, b.ref, b.name, b.phone, b.service, b.location, b.technician))
    .sort((a, b) => direction * (a.date + a.time).localeCompare(b.date + b.time));
  const rows = shown.map((b) => ({
    Reference: b.ref, Date: b.date, Time: b.time, Service: b.service, Customer: b.name, Phone: normalizePhone(b.phone),
    Place: b.atShowroom ? "Showroom" : b.location, "Team member": b.technician, Price: b.price ?? "",
    Status: labelOf(BOOKING_STATUSES, b.status), Payment: labelOf(PAYMENT_STATUSES, b.paymentStatus),
  }));

  return (
    <>
      <PageTitle title="Bookings"><ExportButton name="bookings" rows={rows} /></PageTitle>
      <Filters options={options} value={filter} onChange={setFilter} query={query} onQuery={setQuery} />
      {shown.length === 0 ? <p className="card muted">No bookings here.</p> : (
        <table className="records">
          <thead><tr><th>Booking</th><th>When</th><th>Service</th><th>Customer</th><th>Team member</th><th>Status</th></tr></thead>
          <tbody>
            {shown.map((b) => (
              <tr key={b.id}>
                <td><button className="row-open" onClick={() => setOpenId(b.id)}>{b.ref}</button></td>
                <td data-label="When">{formatDay(b.date)}, {b.time}</td>
                <td data-label="Service">{b.service}</td>
                <td data-label="Customer">{b.name}</td>
                <td data-label="Team member">{b.technician || <span className="muted">Not chosen</span>}</td>
                <td data-label="Status">
                  <Status list={BOOKING_STATUSES} id={b.status} />{" "}
                  {b.paymentStatus === "submitted" && <Status list={PAYMENT_STATUSES} id="submitted" />}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {open && <BookingPanel key={open.id} booking={open} onClose={() => setOpenId("")} />}
    </>
  );
}
