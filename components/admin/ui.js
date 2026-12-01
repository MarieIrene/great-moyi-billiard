"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { FiDownload, FiPhone, FiSearch, FiX } from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";
import { labelOf } from "@/lib/workflow";
import { normalizePhone } from "@/lib/format";
import { send } from "@/lib/client";

export function PageTitle({ title, children }) {
  return (
    <div className="page-title">
      <h1>{title}</h1>
      {children && <div className="actions">{children}</div>}
    </div>
  );
}

export function Status({ list, id }) {
  return <span className={`status status-${id}`}>{labelOf(list, id)}</span>;
}

export function Panel({ title, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog.open) dialog.showModal();
  }, []);
  return (
    <dialog ref={ref} className="panel" aria-label={title} onClose={(e) => e.target === ref.current && onClose()}>
      <div className="panel-head">
        <h2>{title}</h2>
        <button type="button" className="icon-btn" onClick={() => ref.current.close()} aria-label="Close"><FiX /></button>
      </div>
      <div className="panel-body">{children}</div>
    </dialog>
  );
}

export function Filters({ options, value, onChange, query, onQuery }) {
  return (
    <div className="admin-filters">
      <div className="segments" role="group" aria-label="Filter">
        {options.map((o) => (
          <button key={o.id} aria-pressed={value === o.id} onClick={() => onChange(o.id)}>
            {o.label}{o.count > 0 && <span className="small"> {o.count}</span>}
          </button>
        ))}
      </div>
      {onQuery && <SearchBox value={query} onChange={onQuery} />}
    </div>
  );
}

export function SearchBox({ value, onChange }) {
  return (
    <label className="admin-search">
      <FiSearch aria-hidden="true" />
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder="Search" aria-label="Search" />
    </label>
  );
}

export const found = (query, ...values) => {
  const needle = query.trim().toLowerCase();
  return !needle || values.filter(Boolean).join(" ").toLowerCase().includes(needle);
};

export function ContactButtons({ phone, text = "", label = text ? "Send update" : "WhatsApp" }) {
  const digits = normalizePhone(phone);
  return (
    <>
      <a className="btn btn-line btn-sm" href={`tel:+${digits}`}><FiPhone /> Call</a>
      <a className="btn btn-line btn-sm" href={`https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ""}`} target="_blank" rel="noreferrer">
        <FaWhatsapp /> {label}
      </a>
    </>
  );
}

// Runs admin actions: shows errors, blocks double clicks and refreshes the page data.
export function useAction() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  async function run(url, method, body, message = "Saved") {
    setBusy(true);
    setError("");
    setDone("");
    try {
      const data = await send(url, body, method);
      setDone(message);
      router.refresh();
      return data;
    } catch (err) {
      setError(err.message);
      return null;
    } finally {
      setBusy(false);
    }
  }
  return { run, busy, error, done, setError };
}

export function Feedback({ error, done }) {
  if (error) return <p className="form-error" role="alert">{error}</p>;
  return <p className="saved" role="status">{done}</p>;
}

// Returns only the fields that changed, so saving never undoes someone else's update.
export function changedFields(before, after) {
  return Object.fromEntries(Object.entries(after).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(before[k])));
}

export function ExportButton({ name, rows }) {
  function download() {
    // The leading ' stops spreadsheets from running customer text as a formula.
    const cell = (v) => {
      const text = String(v ?? "");
      return `"${(/^[=+\-@\t\r]/.test(text) ? `'${text}` : text).replace(/"/g, '""')}"`;
    };
    const csv = [Object.keys(rows[0]), ...rows.map(Object.values)].map((r) => r.map(cell).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["﻿", csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${name}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return <button className="btn btn-line btn-sm" onClick={download} disabled={!rows.length}><FiDownload /> Export to Excel (CSV)</button>;
}

export function History({ items }) {
  return (
    <>
      <h3>History</h3>
      <ul className="history">
        {[...items].reverse().map((h, n) => (
          <li key={n}><b>{h.text}</b><span className="small muted">{new Date(h.at).toLocaleString("en-GB", { timeZone: "Africa/Kigali" })}</span></li>
        ))}
      </ul>
    </>
  );
}
