"use client";
import { useState } from "react";
import { FaStar } from "react-icons/fa";
import { Feedback, Filters, PageTitle, Status, useAction } from "./ui";
import { formatWhen } from "@/lib/format";

const STATUSES = [
  { id: "pending", label: "To check" },
  { id: "approved", label: "On the website" },
  { id: "hidden", label: "Hidden" },
];

export default function ReviewsAdmin({ reviews }) {
  const [filter, setFilter] = useState("all");
  const { run, busy, error, done } = useAction();
  const shown = reviews.filter((r) => filter === "all" || r.status === filter);
  const options = [{ id: "all", label: "All" }, ...STATUSES].map((s) => ({
    ...s, count: reviews.filter((r) => s.id === "all" || r.status === s.id).length,
  }));
  const url = (r) => `/api/admin/data/reviews/${r.id}`;

  return (
    <>
      <PageTitle title="Reviews" />
      <Feedback error={error} done={done} />
      <Filters options={options} value={filter} onChange={setFilter} />
      {shown.length === 0 && <p className="card muted">No reviews here.</p>}
      <div className="cards">
        {shown.map((r) => (
          <article key={r.id} className="card">
            <div className="card-head">
              <div>
                <h2>{r.name}</h2>
                <p className="small muted"><FaStar className="star" aria-hidden="true" /> {r.rating} out of 5{r.productName && `, ${r.productName}`}, {formatWhen(r.createdAt)}</p>
              </div>
              <Status list={STATUSES} id={r.status} />
            </div>
            <p className="message-text">{r.text}</p>
            <div className="actions">
              {r.status !== "approved" && <button className="btn btn-ink btn-sm" disabled={busy} onClick={() => run(url(r), "PATCH", { status: "approved" }, "The review is on the website")}>Show on website</button>}
              {r.status !== "hidden" && <button className="btn btn-line btn-sm" disabled={busy} onClick={() => run(url(r), "PATCH", { status: "hidden" }, "The review is hidden")}>Hide</button>}
              <button className="text-btn danger" disabled={busy} onClick={() => window.confirm("Delete this review?") && run(url(r), "DELETE", null, "Review deleted")}>Delete</button>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
