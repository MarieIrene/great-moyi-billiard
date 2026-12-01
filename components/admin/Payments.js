"use client";
import { useState } from "react";
import Link from "next/link";
import { ExportButton, Feedback, Filters, PageTitle, Status, found, useAction } from "./ui";
import { formatRWF, formatWhen } from "@/lib/format";
import { PAYMENT_STATUSES, labelOf } from "@/lib/workflow";

export default function Payments({ payments }) {
  const statuses = PAYMENT_STATUSES.filter((s) => s.id !== "unpaid");
  const [filter, setFilter] = useState(payments.some((p) => p.paymentStatus === "submitted") ? "submitted" : "all");
  const [query, setQuery] = useState("");
  const { run, busy, error, done } = useAction();
  const shown = payments.filter((p) => (filter === "all" || p.paymentStatus === filter) && found(query, p.ref, p.name, p.txId));
  const options = [...statuses, { id: "all", label: "All" }].map((s) => ({
    ...s, count: payments.filter((p) => s.id === "all" || p.paymentStatus === s.id).length,
  }));
  const rows = shown.map((p) => ({
    Reference: p.ref, Date: formatWhen(p.at), Customer: p.name, Amount: p.amount, Transaction: p.txId, Status: labelOf(PAYMENT_STATUSES, p.paymentStatus),
  }));

  function confirmPaid(p) {
    if (window.confirm(`Did you receive ${formatRWF(p.amount)} from ${p.name} in MoMo (${p.txId})?`)) {
      run(`/api/admin/data/${p.kind}/${p.id}`, "PATCH", { paymentStatus: "paid" }, `${p.ref} is marked as paid`);
    }
  }

  return (
    <>
      <PageTitle title="Payments"><ExportButton name="payments" rows={rows} /></PageTitle>
      <p className="muted">Find each transaction ID in your MoMo messages before you mark a payment as received.</p>
      <Feedback error={error} done={done} />
      <Filters options={options} value={filter} onChange={setFilter} query={query} onQuery={setQuery} />
      {shown.length === 0 ? <p className="card muted">No payments here.</p> : (
        <table className="records">
          <thead><tr><th>Reference</th><th>Customer</th><th>Amount</th><th>Transaction ID</th><th>Status</th><th><span className="sr-only">Action</span></th></tr></thead>
          <tbody>
            {shown.map((p) => (
              <tr key={p.id}>
                <td><Link className="row-open" href={`/admin/${p.kind}?open=${p.id}`}>{p.ref}</Link><span className="small muted">{formatWhen(p.at)}</span></td>
                <td data-label="Customer">{p.name}</td>
                <td data-label="Amount" className="num">{formatRWF(p.amount)}</td>
                <td data-label="Transaction ID">{p.txId || <span className="muted">None</span>}</td>
                <td data-label="Status"><Status list={PAYMENT_STATUSES} id={p.paymentStatus} /></td>
                <td>{p.paymentStatus === "submitted" && <button className="btn btn-ink btn-sm" disabled={busy} onClick={() => confirmPaid(p)}>Mark as paid</button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
