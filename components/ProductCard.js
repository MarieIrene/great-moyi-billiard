"use client";
import Link from "next/link";
import ProductArt from "./ProductArt";
import { isAvailable, priceLabel } from "@/lib/format";
import { useT } from "./Prefs";

export default function ProductCard({ product }) {
  const t = useT();
  return (
    <Link href={`/products/${product.id}`} className="product-card">
      <div className="product-visual">
        <ProductArt product={product} />
        {!isAvailable(product) && <span className="tag">{t("Out of stock")}</span>}
      </div>
      <h3>{product.name}</h3>
      <p className="product-sizes">{product.sizes?.length ? product.sizes.join(", ") : product.summary}</p>
      <p className={product.price == null ? "price price-ask" : "price"}>{priceLabel(product, t)}</p>
    </Link>
  );
}
