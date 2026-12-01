"use client";
import { useState } from "react";
import { formatDay, formatRWF } from "@/lib/format";

const compact = (n) => (n < 10000 ? n.toLocaleString("en-US") : new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(n));
const short = (d) => formatDay(d, { day: "numeric", month: "short" });
const labelFor = (b) => (b.from === b.to ? short(b.from) : `${short(b.from)} – ${short(b.to)}`);

// Rounds the top of the scale up to a clean number.
function niceMax(value) {
  if (!value) return 10000;
  const unit = 10 ** Math.floor(Math.log10(value));
  return [1, 2, 4, 5, 8, 10].map((n) => n * unit).find((n) => n >= value);
}

export default function IncomeChart({ data }) {
  const [active, setActive] = useState(null);
  const top = niceMax(Math.max(...data.map((d) => d.total)));
  const selected = active == null ? null : data[active];

  function onKeyDown(e) {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const step = e.key === "ArrowLeft" ? -1 : 1;
    setActive((i) => Math.max(0, Math.min(data.length - 1, (i ?? data.length - 1) + step)));
  }

  return (
    <>
      <div className="chart">
        <div className="chart-axis" aria-hidden="true"><span>{compact(top)}</span><span>{compact(top / 2)}</span><span>0</span></div>
        <div
          className="chart-plot"
          tabIndex={0}
          role="img"
          aria-label="Money received over time. Use the left and right arrows to read each bar, or open the table below."
          onKeyDown={onKeyDown}
          onFocus={() => setActive((i) => i ?? data.length - 1)}
          onBlur={() => setActive(null)}
          onPointerLeave={() => setActive(null)}
        >
          {data.map((d, i) => (
            <div key={d.from} className={active === i ? "chart-slot on" : "chart-slot"} onPointerEnter={() => setActive(i)} onPointerDown={() => setActive(i)}>
              {d.total > 0 && <span style={{ height: `max(3px, ${(d.total / top) * 100}%)` }} />}
            </div>
          ))}
          {selected && (
            <p className="chart-tip" style={{ left: `clamp(70px, ${((active + 0.5) / data.length) * 100}%, calc(100% - 70px))` }}>
              <b>{formatRWF(selected.total)}</b>
              <span>{labelFor(selected)}</span>
            </p>
          )}
        </div>
        <div className="chart-dates" aria-hidden="true">
          <span>{short(data[0].from)}</span>
          <span>{short(data[Math.floor(data.length / 2)].from)}</span>
          <span>{short(data.at(-1).to)}</span>
        </div>
      </div>
      <p className="sr-only" aria-live="polite">{selected && `${labelFor(selected)}: ${formatRWF(selected.total)}`}</p>
      <details className="chart-table">
        <summary>Show as a table</summary>
        <table className="lines">
          <thead><tr><th>Date</th><th>Received</th></tr></thead>
          <tbody>{data.map((d) => <tr key={d.from}><td>{labelFor(d)}</td><td>{formatRWF(d.total)}</td></tr>)}</tbody>
        </table>
      </details>
    </>
  );
}
