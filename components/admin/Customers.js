"use client";
import { useState } from "react";
import { ContactButtons, ExportButton, Feedback, PageTitle, Panel, SearchBox, found, useAction } from "./ui";
import { formatRWF, formatWhen } from "@/lib/format";

const accountLabel = (c) => (!c.account ? "No account" : c.account.blocked ? "Blocked" : "Has account");

function AccountPanel({ account, onClose }) {
  const { run, busy, error, done } = useAction();
  const [password, setPassword] = useState("");
  const url = `/api/admin/accounts/${account.id}`;

  async function reset() {
    if (!window.confirm(`Give ${account.name} a new password? The old one will stop working.`)) return;
    const data = await run(url, "PATCH", { action: "password" }, "New password created");
    if (data) setPassword(data.password);
  }

  async function remove() {
    if (!window.confirm(`Delete ${account.name}'s account? Their orders and bookings are kept.`)) return;
    if (await run(url, "DELETE")) onClose();
  }

  return (
    <Panel title={account.name} onClose={onClose}>
      <dl className="facts">
        <div><dt>Phone</dt><dd>+{account.phone}</dd></div>
        {account.email && <div><dt>Email</dt><dd>{account.email}</dd></div>}
        <div><dt>Created</dt><dd>{formatWhen(account.createdAt)}</dd></div>
        <div><dt>Account</dt><dd>{account.blocked ? "Blocked: cannot log in" : "Active"}</dd></div>
      </dl>
      <div className="form">
        <h3>Forgotten password</h3>
        <p className="muted">Create a new password and send it only to the phone number above. Phone numbers are not checked when people sign up, so call first to confirm who you are speaking to.</p>
        {password && (
          <div className="notice notice-ok">
            <p>New password: <b className="new-password">{password}</b></p>
            <p className="small">It is shown only once. Ask the customer to change it after logging in.</p>
            <div className="actions"><ContactButtons phone={account.phone} label="Send on WhatsApp" text={`Hello ${account.name}, your new Great Moyi Billiards password is: ${password}\nPlease log in and change it in My account.`} /></div>
          </div>
        )}
        <div className="actions">
          <button className="btn btn-gold" disabled={busy} onClick={reset}>Create new password</button>
          <button className="btn btn-line" disabled={busy} onClick={() => run(url, "PATCH", { blocked: !account.blocked }, account.blocked ? "Account unblocked" : "Account blocked")}>
            {account.blocked ? "Unblock account" : "Block account"}
          </button>
          <button className="text-btn danger" disabled={busy} onClick={remove}>Delete account</button>
        </div>
        <Feedback error={error} done={done} />
      </div>
    </Panel>
  );
}

export default function Customers({ customers }) {
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState("");
  const shown = customers.filter((c) => found(query, c.name, c.phone, c.email, c.location, c.account?.name, c.account?.email));
  const open = customers.find((c) => c.account?.id === openId)?.account;
  const rows = shown.map((c) => ({
    Name: c.name, Phone: c.phone, Email: c.email, Location: c.location, Account: accountLabel(c),
    Orders: c.orders, Bookings: c.bookings, Messages: c.messages, "Total paid": c.paid, "Last contact": formatWhen(c.last),
  }));

  return (
    <>
      <PageTitle title="Customers"><ExportButton name="customers" rows={rows} /></PageTitle>
      <div className="admin-filters"><SearchBox value={query} onChange={setQuery} /></div>
      {shown.length === 0 ? <p className="card muted">No customers here. People appear after they create an account, order, book or send a message.</p> : (
        <table className="records">
          <thead><tr><th>Customer</th><th>Account</th><th>Orders</th><th>Bookings</th><th>Total paid</th><th>Last contact</th><th>Contact</th></tr></thead>
          <tbody>
            {shown.map((c) => (
              <tr key={c.id}>
                <td><b>{c.name}</b><span className="small muted">{[`+${c.phone}`, c.location].filter(Boolean).join(", ")}</span></td>
                <td data-label="Account">
                  {c.account ? <button className="row-open" onClick={() => setOpenId(c.account.id)} aria-label={`Manage ${c.account.name}'s account`}>{c.account.blocked ? "Blocked" : "Manage"}</button> : <span className="muted">No account</span>}
                </td>
                <td data-label="Orders">{c.orders}</td>
                <td data-label="Bookings">{c.bookings}</td>
                <td data-label="Total paid" className="num">{formatRWF(c.paid)}</td>
                <td data-label="Last contact">{formatWhen(c.last)}</td>
                <td><div className="actions"><ContactButtons phone={c.phone} /></div></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {open && <AccountPanel key={open.id} account={open} onClose={() => setOpenId("")} />}
    </>
  );
}
