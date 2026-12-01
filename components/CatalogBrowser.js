"use client";
import { useMemo, useState } from "react";
import { FiSearch } from "react-icons/fi";
import ProductCard from "./ProductCard";
import ContactLink from "./ContactLink";
import { categories } from "@/lib/site";
import { bySize, isAvailable } from "@/lib/format";

export default function CatalogBrowser({ products, initialCategory = "all" }) {
  const [category, setCategory] = useState(initialCategory);
  const [q, setQ] = useState("");
  const [size, setSize] = useState("");
  const [sort, setSort] = useState("default");

  const sizes = useMemo(() => [...new Set(products.flatMap((p) => p.sizes || []))].sort(bySize), [products]);

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const items = products.filter(
      (p) =>
        (category === "all" || p.category === category) &&
        (!size || p.sizes?.includes(size)) &&
        (!needle || [p.name, p.summary, p.description, ...(p.sizes || [])].join(" ").toLowerCase().includes(needle))
    );
    // Products without a price always go last when sorting by price.
    const byPrice = (dir) => (a, b) => (a.price == null) - (b.price == null) || dir * ((a.price || 0) - (b.price || 0));
    if (sort === "low") items.sort(byPrice(1));
    else if (sort === "high") items.sort(byPrice(-1));
    else items.sort((a, b) => isAvailable(b) - isAvailable(a));
    return items;
  }, [products, category, q, size, sort]);

  return (
    <>
      <div className="filters">
        <div className="filter-tabs" role="group" aria-label="Category">
          {[{ id: "all", label: "Everything" }, ...categories].map((c) => (
            <button key={c.id} aria-pressed={category === c.id} onClick={() => setCategory(c.id)}>{c.label}</button>
          ))}
        </div>
        <div className="filter-tools">
          <label className="search">
            <FiSearch aria-hidden="true" />
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" aria-label="Search products" />
          </label>
          <select value={size} onChange={(e) => setSize(e.target.value)} aria-label="Size">
            <option value="">Any size</option>
            {sizes.map((s) => <option key={s}>{s}</option>)}
          </select>
          <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort by">
            <option value="default">Our order</option>
            <option value="low">Lowest price</option>
            <option value="high">Highest price</option>
          </select>
        </div>
      </div>
      <p className="small muted" aria-live="polite">{shown.length} {shown.length === 1 ? "product" : "products"}</p>
      {shown.length > 0 ? (
        <div className="product-grid">{shown.map((p) => <ProductCard key={p.id} product={p} />)}</div>
      ) : (
        <div className="empty">
          <p>Nothing matches these filters.</p>
          <div className="actions">
            <button className="btn btn-ink" onClick={() => { setCategory("all"); setQ(""); setSize(""); }}>Show everything</button>
            <ContactLink text="Hello, I am looking for a product I could not find on your website.">Ask us about it</ContactLink>
          </div>
        </div>
      )}
    </>
  );
}
