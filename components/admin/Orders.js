"use client";
import { useState } from "react";
import Link from "next/link";
import NextStep from "./NextStep";
import { ContactButtons, ExportButton, Feedback, Filters, History, PageTitle, Panel, Status, changedFields, found, useAction } from "./ui";
import { formatRWF, formatWhen, normalizePhone } from "@/lib/format";
import { ORDER_STATUSES, PAYMENT_STATUSES, labelOf, orderTotals } from "@/lib/workflow";

const summary = (o) => o.items.map((i) => `${i.qty} × ${i.name}${i.size ? ` (${i.size})` : ""}`).join(", ");
const amount = (o) => {
  const t = orderTotals(o);
  return t.final ? formatRWF(t.total) : "To confirm";
};

const toForm = (o) => ({
  status: o.status,
  paymentStatus: o.paymentStatus,
  prices: o.items.map((i) => i.unitPrice ?? ""),
  deliveryFee: o.deliveryFee ?? "",
  discount: o.discount || "",
  adminNote: o.adminNote,
});

function OrderPanel({ order, onClose }) {
  // Keeps what is being typed, even when the page refreshes in the background.
  const [saved, setSaved] = useState(order);
  const [form, setForm] = useState(toForm(order));
  const { run, busy, error, done } = useAction();
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const url = `/api/admin/data/orders/${order.id}`;
  const locked = ["paid", "refunded"].includes(saved.paymentStatus);
  const preview = orderTotals({
    items: saved.items.map((i, n) => ({ ...i, unitPrice: form.prices[n] === "" ? null : Number(form.prices[n]) })),
    deliveryFee: form.deliveryFee === "" ? null : Number(form.deliveryFee),
    discount: Number(form.discount) || 0,
  });
  const totals = orderTotals(saved);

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
    `Hello ${saved.name}, an update on your Great Moyi Billiards order ${saved.ref}: ${labelOf(ORDER_STATUSES, saved.status, "customer")}.` +
    (totals.final && saved.status !== "cancelled" ? ` Total: ${formatRWF(totals.total)}.` : "") +
    (typeof window === "undefined" ? "" : ` See it here: ${window.location.origin}/book?tab=track&ref=${saved.ref}`);

  return (
    <Panel title={`Order ${saved.ref}`} onClose={onClose}>
      <dl className="facts">
        <div><dt>Customer</dt><dd>{saved.name}<br />{saved.phone}{saved.email && <><br />{saved.email}</>}</dd></div>
        <div><dt>{saved.fulfilment === "pickup" ? "Pickup" : "Deliver to"}</dt><dd>{saved.fulfilment === "pickup" ? "At the showroom" : saved.location}</dd></div>
        {saved.note && <div><dt>Customer note</dt><dd>{saved.note}</dd></div>}
        {saved.txId && <div><dt>MoMo transaction</dt><dd>{saved.txId}</dd></div>}
      </dl>
      <div className="actions">
        <ContactButtons phone={saved.phone} text={update} />
        <Link className="btn btn-line btn-sm" href={`/admin/orders/${saved.id}/print`}>Print</Link>
      </div>

      <NextStep kind="orders" record={saved} onSaved={(item) => { setSaved(item); setForm(toForm(item)); }} />

      <form className="form panel-form" onSubmit={onSubmit}>
        <h3>Prices</h3>
        {locked && <p className="muted">Prices are locked because this order has been paid.</p>}
        {saved.items.map((i, n) => (
          <label key={n}>
            {i.qty} × {i.name}{i.size && ` (${i.size})`}, price for one (RWF)
            <input type="number" min="0" value={form.prices[n]} disabled={locked} placeholder="Enter the price"
              onChange={(e) => setForm({ ...form, prices: form.prices.map((p, k) => (k === n ? e.target.value : p)) })} />
          </label>
        ))}
        <div className="form-row">
          <label>Delivery fee (0 means free)<input type="number" min="0" value={form.deliveryFee} onChange={set("deliveryFee")} disabled={locked} placeholder="Enter the fee" /></label>
          <label>Discount<input type="number" min="0" value={form.discount} onChange={set("discount")} disabled={locked} placeholder="0" /></label>
        </div>
        <p className="sum-row sum-total"><span>{preview.final ? "Total" : "Total so far"}</span><b>{formatRWF(preview.total)}</b></p>

        <h3>Change by hand</h3>
        <div className="form-row">
          <label>Order status
            <select value={form.status} onChange={set("status")}>{ORDER_STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select>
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
      {saved.status === "cancelled" && saved.paymentStatus !== "paid" && <button className="text-btn danger" onClick={onDelete} disabled={busy}>Delete this order</button>}
    </Panel>
  );
}

export default function Orders({ orders, initialOpen, initialFilter }) {
  const [filter, setFilter] = useState(initialFilter);
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState(initialOpen);
  const open = orders.find((o) => o.id === openId);
  const shown = orders.filter((o) => (filter === "all" || o.status === filter) && found(query, o.ref, o.name, o.phone, o.location, summary(o)));
  const options = [{ id: "all", label: "All" }, ...ORDER_STATUSES].map((s) => ({
    ...s, count: s.id === "all" ? orders.length : orders.filter((o) => o.status === s.id).length,
  }));
  const rows = shown.map((o) => ({
    Reference: o.ref, Date: formatWhen(o.createdAt), Customer: o.name, Phone: normalizePhone(o.phone), Items: summary(o),
    Delivery: o.fulfilment === "pickup" ? "Pickup" : o.location, Total: orderTotals(o).final ? orderTotals(o).total : "",
    Status: labelOf(ORDER_STATUSES, o.status), Payment: labelOf(PAYMENT_STATUSES, o.paymentStatus), Transaction: o.txId,
  }));

  return (
    <>
      <PageTitle title="Orders"><ExportButton name="orders" rows={rows} /></PageTitle>
      <Filters options={options} value={filter} onChange={setFilter} query={query} onQuery={setQuery} />
      {shown.length === 0 ? <p className="card muted">No orders here.</p> : (
        <table className="records">
          <thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th><th>Payment</th></tr></thead>
          <tbody>
            {shown.map((o) => (
              <tr key={o.id}>
                <td><button className="row-open" onClick={() => setOpenId(o.id)}>{o.ref}</button><span className="small muted">{formatWhen(o.createdAt)}</span></td>
                <td data-label="Customer">{o.name}</td>
                <td data-label="Items" className="clip">{summary(o)}</td>
                <td data-label="Total" className="num">{amount(o)}</td>
                <td data-label="Status"><Status list={ORDER_STATUSES} id={o.status} /></td>
                <td data-label="Payment"><Status list={PAYMENT_STATUSES} id={o.paymentStatus} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {open && <OrderPanel key={open.id} order={open} onClose={() => setOpenId("")} />}
    </>
  );
}
