"use client";
import { useState } from "react";
import { ContactButtons, ExportButton, Feedback, PageTitle, Panel, SearchBox, found, useAction } from "./ui";
import { formatRWF, formatWhen } from "@/lib/format";

const accountLabel = (c) => (!c.account ? "No account" : c.account.blocked ? "Blocked" : "Has account");

function AccountPanel({ account, onClose }) {
  const { run, busy, error, done } = useAction();
  const [link, setLink] = useState("");
  const [copied, setCopied] = useState(false);
  const url = `/api/admin/accounts/${account.id}`;

  async function makeLink() {
    const data = await run(url, "PATCH", { action: "resetLink" }, "Reset link created");
    if (data?.link) {
      setLink(data.link);
      setCopied(false);
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      window.prompt("Copy this link:", link);
    }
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
        {account.resetAskedAt && <div><dt>New password</dt><dd>Asked {formatWhen(account.resetAskedAt)}</dd></div>}
      </dl>
      <div className="form">
        <h3>Forgotten password</h3>
        <p className="muted">Create a one-time link that lets the customer choose a new password. Send it only to the phone number above: phone numbers are not checked at sign-up, so call first if you are unsure who asked.</p>
        {link && (
          <div className="notice notice-ok">
            <p>Reset link (works once, for 24 hours):</p>
            <p className="small reset-link">{link}</p>
            <div className="actions">
              <ContactButtons phone={account.phone} label="Send on WhatsApp" text={`Hello ${account.firstName || account.name}, open this link to choose a new Great Moyi Billiards password:\n${link}\n\nMuraho, fungura iyi link uhitemo ijambobanga rishya:\n${link}`} />
              <button type="button" className="btn btn-line btn-sm" onClick={copy}>{copied ? "Copied" : "Copy link"}</button>
            </div>
          </div>
        )}
        <div className="actions">
          <button className="btn btn-gold" disabled={busy} onClick={makeLink}>Create reset link</button>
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
      {shown.length === 0 ? <p className="card muted">No customers here. People appear after they sign up, order, book or send a message.</p> : (
        <table className="records">
          <thead><tr><th>Customer</th><th>Account</th><th>Orders</th><th>Bookings</th><th>Total paid</th><th>Last contact</th><th>Contact</th></tr></thead>
          <tbody>
            {shown.map((c) => (
              <tr key={c.id}>
                <td><b>{c.name}</b><span className="small muted">{[`+${c.phone}`, c.location].filter(Boolean).join(", ")}</span></td>
                <td data-label="Account">
                  {c.account ? <button className="row-open" onClick={() => setOpenId(c.account.id)} aria-label={`Manage ${c.account.name}'s account`}>{c.account.blocked ? "Blocked" : "Manage"}</button> : <span className="muted">No account</span>}
                  {c.account?.resetAskedAt && <span className="status status-new">Wants a new password</span>}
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
