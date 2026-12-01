"use client";
import { useState } from "react";
import { ContactButtons, Feedback, Filters, PageTitle, Status, found, useAction } from "./ui";
import { formatWhen } from "@/lib/format";
import { MESSAGE_STATUSES } from "@/lib/workflow";

const DESIGN = { model: "Model", size: "Size", felt: "Cloth", system: "Payment", token: "Token", logo: "Name on table" };
const TYPES = { quote: "Table design request", question: "Message", order: "Order request", service: "Service request" };

export default function Messages({ messages }) {
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const { run, busy, error, done } = useAction();
  const shown = messages.filter((m) => (filter === "all" || m.status === filter) && found(query, m.name, m.phone, m.message, m.location));
  const options = [{ id: "all", label: "All" }, ...MESSAGE_STATUSES].map((s) => ({
    ...s, count: messages.filter((m) => s.id === "all" || m.status === s.id).length,
  }));
  const url = (m) => `/api/admin/data/messages/${m.id}`;

  return (
    <>
      <PageTitle title="Messages" />
      <Feedback error={error} done={done} />
      <Filters options={options} value={filter} onChange={setFilter} query={query} onQuery={setQuery} />
      {shown.length === 0 && <p className="card muted">No messages here.</p>}
      <div className="cards">
        {shown.map((m) => (
          <article key={m.id} className="card">
            <div className="card-head">
              <div><h2>{m.name}</h2><p className="small muted">{TYPES[m.type]}, {formatWhen(m.createdAt)}</p></div>
              <Status list={MESSAGE_STATUSES} id={m.status} />
            </div>
            {m.design && (
              <dl className="facts">
                {Object.entries(DESIGN).filter(([k]) => m.design[k]).map(([k, label]) => (
                  <div key={k}>
                    <dt>{label}</dt>
                    <dd>{m.design[k]}</dd>
                  </div>
                ))}
              </dl>
            )}
            {[m.product, m.service, m.location].filter(Boolean).length > 0 && <p><b>{[m.product, m.service, m.location].filter(Boolean).join(", ")}</b></p>}
            {m.message && <p className="message-text">{m.message}</p>}
            <p className="small muted">{[m.phone, m.email].filter(Boolean).join(", ")}</p>
            <div className="actions">
              <ContactButtons phone={m.phone} />
              <select className="admin-select" aria-label={`Status of the message from ${m.name}`} value={m.status} disabled={busy} onChange={(e) => run(url(m), "PATCH", { status: e.target.value })}>
                {MESSAGE_STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
              </select>
              <button className="text-btn danger" disabled={busy} onClick={() => window.confirm("Delete this message?") && run(url(m), "DELETE", null, "Message deleted")}>Delete</button>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
