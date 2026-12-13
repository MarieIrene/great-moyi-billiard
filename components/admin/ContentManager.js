"use client";
import { useState } from "react";
import { FiPlus } from "react-icons/fi";
import { Feedback, PageTitle, Panel, SearchBox, changedFields, found, useAction } from "./ui";
import ProductArt from "../ProductArt";
import ServiceIcon from "../ServiceIcon";
import { categories } from "@/lib/site";
import { formatRWF, isAvailable, priceLabel } from "@/lib/format";

function ImageField({ value, onChange, onBusy }) {
  const [state, setState] = useState("");

  async function upload(e) {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) return setState("The photo must be smaller than 4 MB");
    const body = new FormData();
    body.append("file", file);
    setState("Uploading…");
    onBusy(true);
    try {
      const res = await fetch("/api/admin/upload", { method: "POST", body });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "The upload failed. Please try again.");
      onChange(data.url);
      setState("");
    } catch (err) {
      setState(err.message);
    }
    onBusy(false);
  }

  return (
    <div className="image-field">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {value && <img src={value} alt="Current photo" />}
      <label>{value ? "Change the photo" : "Upload a photo"} (JPG, PNG or WebP, up to 4 MB)
        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={upload} />
      </label>
      {value && <button type="button" className="text-btn danger" onClick={() => onChange("")}>Remove the photo</button>}
      <p className="small" role="status">{state}</p>
    </div>
  );
}

function Field({ field, value, onChange, onBusy }) {
  const { key, label, type = "text", options, ...rest } = field;
  if (type === "image") return <ImageField value={value} onChange={onChange} onBusy={onBusy} />;
  if (type === "check") {
    return <label className="check"><input type="checkbox" checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} /> {label}</label>;
  }
  let input;
  if (type === "select") {
    input = <select value={value} onChange={(e) => onChange(e.target.value)}>{options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}</select>;
  } else if (type === "lines" || type === "textarea") {
    input = <textarea rows={4} value={value} onChange={(e) => onChange(e.target.value)} {...rest} />;
  } else {
    input = <input type={type} value={value} onChange={(e) => onChange(e.target.value)} min={type === "number" ? 0 : undefined} {...rest} />;
  }
  return <label>{label}{input}</label>;
}

// Lists use one item per line, so an item can contain a comma ("1, 2 or 3 coins").
const toForm = (fields, item) =>
  Object.fromEntries(fields.map((f) => {
    const value = item[f.key] ?? f.initial ?? "";
    return [f.key, f.type === "lines" ? [].concat(value || []).join("\n") : value];
  }));
const fromForm = (fields, form) =>
  Object.fromEntries(Object.entries(form).map(([k, v]) => [k, fields.find((f) => f.key === k).type === "lines" ? v.split("\n") : v]));

function Editor({ resource, fields, item, noun, onClose }) {
  const original = toForm(fields, item);
  const [start] = useState(original);
  const [form, setForm] = useState(original);
  const [uploading, setUploading] = useState(false);
  const { run, busy, error } = useAction();
  const base = `/api/admin/data/${resource}`;

  async function onSubmit(e) {
    e.preventDefault();
    const data = item.id
      ? await run(`${base}/${item.id}`, "PATCH", fromForm(fields, changedFields(start, form)))
      : await run(base, "POST", fromForm(fields, form));
    if (data) onClose();
  }

  async function onDelete() {
    if (window.confirm(`Delete this ${noun} for good?`) && (await run(`${base}/${item.id}`, "DELETE"))) onClose();
  }

  return (
    <Panel title={item.id ? `Edit ${noun}` : `Add ${noun}`} onClose={onClose}>
      <form className="form" onSubmit={onSubmit}>
        {fields.map((f) => (
          <Field key={f.key} field={f} value={form[f.key]} onBusy={setUploading} onChange={(v) => setForm((old) => ({ ...old, [f.key]: v }))} />
        ))}
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="actions">
          <button className="btn btn-gold" disabled={busy || uploading}>{busy ? "Saving…" : "Save"}</button>
          {item.id && <button type="button" className="text-btn danger" onClick={onDelete} disabled={busy}>Delete</button>}
        </div>
      </form>
    </Panel>
  );
}

function ContentManager({ title, noun, resource, items, fields, searchIn, row, intro }) {
  const [editing, setEditing] = useState(null);
  const [query, setQuery] = useState("");
  const shown = items.filter((i) => found(query, i[searchIn]));
  return (
    <>
      <PageTitle title={title}>
        <button className="btn btn-gold btn-sm" onClick={() => setEditing({})}><FiPlus /> Add {noun}</button>
      </PageTitle>
      {intro && <p className="muted">{intro}</p>}
      {items.length > 6 && <div className="admin-filters"><SearchBox value={query} onChange={setQuery} /></div>}
      {shown.length === 0 && <p className="card muted">Nothing here yet.</p>}
      <ul className="content-list">
        {shown.map((i) => {
          const { media, name, detail, tags } = row(i);
          return (
            <li key={i.id}>
              {media && <span className="content-media">{media}</span>}
              <span className="content-text"><b>{name}</b><span className="small muted">{detail}</span></span>
              <span className="content-tags">{tags?.filter(Boolean).map((t) => <span key={t} className="status">{t}</span>)}</span>
              <button className="btn btn-line btn-sm" onClick={() => setEditing(i)}>Edit<span className="sr-only"> {name}</span></button>
            </li>
          );
        })}
      </ul>
      {editing && <Editor key={editing.id || "new"} resource={resource} fields={fields} item={editing} noun={noun} onClose={() => setEditing(null)} />}
    </>
  );
}

const PRODUCT_FIELDS = [
  { key: "name", label: "Name", required: true, maxLength: 120 },
  { key: "category", label: "Category", type: "select", options: categories, initial: "tables" },
  { key: "image", type: "image" },
  { key: "price", label: "Price in RWF (leave empty until you know it: no price is shown)", type: "number" },
  { key: "priceMax", label: "Highest price (only for a price range)", type: "number" },
  { key: "stockQty", label: "Quantity in stock (leave empty if you do not count it)", type: "number" },
  { key: "summary", label: "Short summary", maxLength: 200 },
  { key: "description", label: "Full description", type: "textarea", maxLength: 2000 },
  { key: "sizes", label: "Sizes (one per line)", type: "lines", placeholder: "1.2m" },
  { key: "features", label: "Main features (one per line)", type: "lines" },
  { key: "inStock", label: "Customers can order this product", type: "check", initial: true },
  { key: "featured", label: "Show on the home page (the first 4 appear)", type: "check", initial: false },
];

export const ProductsManager = ({ items }) => (
  <ContentManager
    title="Products" noun="product" resource="products" items={items} fields={PRODUCT_FIELDS} searchIn="name"
    intro="If you enter a stock quantity, it goes down when you confirm an order and goes back up if you cancel it."
    row={(p) => ({
      media: <ProductArt product={p} sizes="80px" />,
      name: p.name,
      detail: priceLabel(p) || "No price yet",
      tags: [p.featured && "Home page", p.stockQty != null && `${p.stockQty} in stock`, !isAvailable(p) && "Out of stock"],
    })}
  />
);

const SERVICE_FIELDS = [
  { key: "name", label: "Name", required: true, maxLength: 100 },
  { key: "summary", label: "Short summary", required: true, maxLength: 200 },
  { key: "description", label: "Full description", type: "textarea", maxLength: 1000 },
  { key: "price", label: "Starting price in RWF (leave empty if it depends)", type: "number" },
  { key: "duration", label: "How long it takes, for example 2 hours", maxLength: 40 },
  {
    key: "icon", label: "Icon", type: "select", initial: "tool",
    options: [["tool", "Tool"], ["truck", "Truck"], ["settings", "Gear"], ["refresh", "Renew"], ["calendar", "Calendar"], ["edit", "Pencil"], ["pin", "Map pin"], ["shield", "Shield"]].map(([id, label]) => ({ id, label })),
  },
  { key: "atShowroom", label: "Happens at the showroom (no customer address needed)", type: "check", initial: false },
  { key: "active", label: "Customers can book this service", type: "check", initial: true },
];

export const ServicesManager = ({ items }) => (
  <ContentManager
    title="Services" noun="service" resource="services" items={items} fields={SERVICE_FIELDS} searchIn="name"
    intro="You can change the booking times and closed days in Settings."
    row={(s) => ({
      media: <ServiceIcon name={s.icon} />,
      name: s.name,
      detail: [s.price != null && `From ${formatRWF(s.price)}`, s.duration, s.summary].filter(Boolean).join(" · "),
      tags: [!s.active && "Hidden"],
    })}
  />
);

const FAQ_FIELDS = [
  { key: "question", label: "Question", required: true, maxLength: 200 },
  { key: "answer", label: "Answer", type: "textarea", required: true, maxLength: 1500 },
  { key: "active", label: "Show on the website", type: "check", initial: true },
];

export const FaqsManager = ({ items }) => (
  <ContentManager
    title="Questions and answers" noun="question" resource="faqs" items={items} fields={FAQ_FIELDS} searchIn="question"
    row={(f) => ({ name: f.question, detail: f.answer, tags: [!f.active && "Hidden"] })}
  />
);

const PHOTO_FIELDS = [
  { key: "image", type: "image" },
  { key: "caption", label: "What does the photo show?", required: true, maxLength: 160 },
];

export const GalleryManager = ({ items }) => (
  <ContentManager
    title="Gallery" noun="photo" resource="gallery" items={items} fields={PHOTO_FIELDS} searchIn="caption"
    intro="The gallery link appears at the bottom of the website after you add the first photo."
    // eslint-disable-next-line @next/next/no-img-element
    row={(p) => ({ media: <img src={p.image} alt="" className="product-photo" />, name: p.caption })}
  />
);
